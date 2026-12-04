from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import GmailConnection, OutreachEmail, SyncedJobEmail
from app.schemas import (
    GmailStatusResponse,
    OutreachCreate,
    OutreachResponse,
    OutreachUpdate,
    SendEmailRequest,
    SyncedJobEmailResponse,
)
from app.services import gmail_service

router = APIRouter(prefix="/api/outreach", tags=["Outreach & Gmail"])


@router.get("/gmail/status", response_model=GmailStatusResponse)
def gmail_status(db: Session = Depends(get_db)) -> GmailStatusResponse:
    settings = get_settings()
    conn = gmail_service.get_gmail_connection(db)
    synced_count = db.query(SyncedJobEmail).count()
    return GmailStatusResponse(
        oauth_configured=settings.has_google_oauth,
        connected=bool(conn and conn.connected),
        email=conn.email if conn else "",
        synced_count=synced_count,
    )


@router.get("/gmail/auth-url")
def gmail_auth_url() -> dict[str, str]:
    try:
        url = gmail_service.get_oauth_authorization_url()
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"auth_url": url}


@router.get("/gmail/callback")
def gmail_callback(
    code: str | None = None,
    error: str | None = None,
    db: Session = Depends(get_db),
):
    settings = get_settings()
    target_base = f"{settings.frontend_url.rstrip('/')}/outreach"
    if error or not code:
        return RedirectResponse(url=f"{target_base}?gmail=error")

    try:
        gmail_service.exchange_code_and_save(db, code)
        return RedirectResponse(url=f"{target_base}?gmail=connected")
    except Exception:
        return RedirectResponse(url=f"{target_base}?gmail=error")


@router.post("/gmail/disconnect")
def gmail_disconnect(db: Session = Depends(get_db)) -> dict[str, bool]:
    conn = db.query(GmailConnection).first()
    if conn:
        conn.connected = False
        conn.access_token = ""
        conn.refresh_token = ""
        db.commit()
    return {"disconnected": True}


@router.get("/gmail/emails", response_model=list[SyncedJobEmailResponse])
def list_synced_emails(db: Session = Depends(get_db)) -> list[SyncedJobEmail]:
    return db.query(SyncedJobEmail).order_by(SyncedJobEmail.id.desc()).limit(30).all()


@router.post("/gmail/sync", response_model=list[SyncedJobEmailResponse])
def sync_gmail_inbox(db: Session = Depends(get_db)) -> list[SyncedJobEmail]:
    conn = gmail_service.get_gmail_connection(db)
    if not conn:
        raise HTTPException(
            status_code=400,
            detail="Gmail is not connected. Connect your Google account first.",
        )
    try:
        return gmail_service.sync_job_emails(db, conn)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Gmail sync failed: {exc}") from exc


@router.get("/drafts", response_model=list[OutreachResponse])
def list_outreach_drafts(
    status: str | None = Query(default=None),
    application_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[OutreachEmail]:
    query = db.query(OutreachEmail)
    if status:
        query = query.filter(OutreachEmail.status == status)
    if application_id is not None:
        query = query.filter(OutreachEmail.application_id == application_id)
    return query.order_by(OutreachEmail.updated_at.desc()).all()


@router.post("/drafts", response_model=OutreachResponse, status_code=201)
def create_outreach_draft(payload: OutreachCreate, db: Session = Depends(get_db)) -> OutreachEmail:
    draft = OutreachEmail(**payload.model_dump())
    db.add(draft)
    db.commit()
    db.refresh(draft)
    return draft


@router.patch("/drafts/{draft_id}", response_model=OutreachResponse)
def update_outreach_draft(
    draft_id: int,
    payload: OutreachUpdate,
    db: Session = Depends(get_db),
) -> OutreachEmail:
    draft = db.get(OutreachEmail, draft_id)
    if not draft:
        raise HTTPException(status_code=404, detail="Outreach draft not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(draft, key, value)
    db.commit()
    db.refresh(draft)
    return draft


@router.delete("/drafts/{draft_id}", status_code=204)
def delete_outreach_draft(draft_id: int, db: Session = Depends(get_db)) -> None:
    draft = db.get(OutreachEmail, draft_id)
    if not draft:
        raise HTTPException(status_code=404, detail="Outreach draft not found")
    db.delete(draft)
    db.commit()


@router.post("/send-email", response_model=OutreachResponse)
def send_verified_email(
    payload: SendEmailRequest,
    db: Session = Depends(get_db),
) -> OutreachEmail:
    conn = gmail_service.get_gmail_connection(db)
    if not conn:
        raise HTTPException(
            status_code=400,
            detail="Gmail is not connected. Connect your Gmail account via OAuth2 before sending.",
        )

    draft: OutreachEmail | None = None
    if payload.draft_id is not None:
        draft = db.get(OutreachEmail, payload.draft_id)
        if not draft:
            raise HTTPException(status_code=404, detail="Outreach draft not found")
    else:
        draft = OutreachEmail(
            application_id=payload.application_id,
            company=payload.company,
            role_title=payload.role_title,
        )
        db.add(draft)

    draft.recipient_name = payload.recipient_name or draft.recipient_name
    draft.recipient_email = payload.recipient_email.strip()
    draft.subject = payload.subject.strip()
    draft.body = payload.body.strip()

    try:
        message_id = gmail_service.send_gmail_message(
            db=db,
            conn=conn,
            to_email=draft.recipient_email,
            subject=draft.subject,
            body=draft.body,
        )
    except Exception as exc:
        draft.status = "failed"
        db.commit()
        raise HTTPException(status_code=502, detail=f"Gmail send failed: {exc}") from exc

    draft.gmail_message_id = message_id
    draft.status = "sent"
    draft.sent_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(draft)
    return draft
