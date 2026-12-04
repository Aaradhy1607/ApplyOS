import base64
from datetime import datetime, timezone
from email.message import EmailMessage
from typing import Any

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import GmailConnection, SyncedJobEmail

GMAIL_SCOPES = [
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/userinfo.email",
    "openid",
]


def _client_config() -> dict[str, Any]:
    settings = get_settings()
    if not settings.has_google_oauth:
        raise ValueError(
            "Google OAuth2 is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env."
        )
    return {
        "web": {
            "client_id": settings.google_client_id,
            "client_secret": settings.google_client_secret,
            "auth_uri": "https://accounts.google.com/o/oauth2/auth",
            "token_uri": "https://oauth2.googleapis.com/token",
            "redirect_uris": [settings.google_redirect_uri],
        }
    }


def get_gmail_connection(db: Session) -> GmailConnection | None:
    return db.query(GmailConnection).filter(GmailConnection.connected.is_(True)).first()


def create_oauth_flow(state: str | None = None) -> Flow:
    settings = get_settings()
    flow = Flow.from_client_config(
        _client_config(),
        scopes=GMAIL_SCOPES,
        state=state,
    )
    flow.redirect_uri = settings.google_redirect_uri
    return flow


def get_oauth_authorization_url(state: str = "applyos-gmail") -> str:
    flow = create_oauth_flow(state=state)
    auth_url, _ = flow.authorization_url(
        access_type="offline",
        include_granted_scopes="true",
        prompt="consent",
    )
    return auth_url


def exchange_code_and_save(db: Session, code: str) -> GmailConnection:
    flow = create_oauth_flow()
    flow.fetch_token(code=code)
    creds = flow.credentials

    service = build("gmail", "v1", credentials=creds, cache_discovery=False)
    profile = service.users().getProfile(userId="me").execute()
    email_addr = profile.get("emailAddress", "")

    conn = db.query(GmailConnection).first()
    if not conn:
        conn = GmailConnection()
        db.add(conn)

    conn.email = email_addr
    conn.access_token = creds.token or ""
    if creds.refresh_token:
        conn.refresh_token = creds.refresh_token
    conn.token_uri = creds.token_uri or "https://oauth2.googleapis.com/token"
    conn.scopes = list(creds.scopes or GMAIL_SCOPES)
    conn.expiry = creds.expiry
    conn.connected = True
    db.commit()
    db.refresh(conn)
    return conn


def _build_credentials(db: Session, conn: GmailConnection) -> Credentials:
    settings = get_settings()
    creds = Credentials(
        token=conn.access_token,
        refresh_token=conn.refresh_token or None,
        token_uri=conn.token_uri or "https://oauth2.googleapis.com/token",
        client_id=settings.google_client_id,
        client_secret=settings.google_client_secret,
        scopes=conn.scopes or GMAIL_SCOPES,
    )
    if creds.expired and creds.refresh_token:
        creds.refresh(Request())
        conn.access_token = creds.token or ""
        conn.expiry = creds.expiry
        db.commit()
    return creds


def send_gmail_message(
    db: Session,
    conn: GmailConnection,
    to_email: str,
    subject: str,
    body: str,
) -> str:
    creds = _build_credentials(db, conn)
    service = build("gmail", "v1", credentials=creds, cache_discovery=False)

    msg = EmailMessage()
    msg["To"] = to_email
    if conn.email:
        msg["From"] = conn.email
    msg["Subject"] = subject
    msg.set_content(body)

    encoded = base64.urlsafe_b64encode(msg.as_bytes()).decode("utf-8")
    sent = (
        service.users()
        .messages()
        .send(userId="me", body={"raw": encoded})
        .execute()
    )
    return str(sent.get("id", ""))


def _classify_email(subject: str, snippet: str) -> str:
    text = f"{subject} {snippet}".lower()
    if any(k in text for k in ("offer", "compensation package", "congratulations")):
        return "offer"
    if any(k in text for k in ("interview", "schedule", "technical screen", "calendar", "meet")):
        return "interview"
    if any(k in text for k in ("recruiter", "talent", "reaching out", "opportunity")):
        return "recruiter"
    return "application_update"


def sync_job_emails(
    db: Session,
    conn: GmailConnection,
    max_results: int = 15,
) -> list[SyncedJobEmail]:
    creds = _build_credentials(db, conn)
    service = build("gmail", "v1", credentials=creds, cache_discovery=False)

    query = "subject:(application OR interview OR recruiter OR career OR offer OR opportunity)"
    list_res = (
        service.users()
        .messages()
        .list(userId="me", q=query, maxResults=max_results)
        .execute()
    )
    messages = list_res.get("messages", [])

    for item in messages:
        msg_id = item["id"]
        existing = (
            db.query(SyncedJobEmail)
            .filter(SyncedJobEmail.gmail_message_id == msg_id)
            .first()
        )
        if existing:
            continue

        detail = (
            service.users()
            .messages()
            .get(
                userId="me",
                id=msg_id,
                format="metadata",
                metadataHeaders=["From", "Subject", "Date"],
            )
            .execute()
        )
        headers = {
            h["name"].lower(): h["value"]
            for h in detail.get("payload", {}).get("headers", [])
        }
        subject = headers.get("subject", "(No Subject)")
        sender = headers.get("from", "Unknown Sender")
        received_at = headers.get("date", datetime.now(timezone.utc).isoformat())
        snippet = detail.get("snippet", "")

        db.add(
            SyncedJobEmail(
                gmail_message_id=msg_id,
                sender=sender[:255],
                subject=subject[:400],
                snippet=snippet,
                category=_classify_email(subject, snippet),
                received_at=received_at[:120],
            )
        )

    db.commit()
    return db.query(SyncedJobEmail).order_by(SyncedJobEmail.id.desc()).limit(30).all()
