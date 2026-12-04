import re
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import JobApplication
from app.routers.profile import get_or_create_profile
from app.schemas import CoverLetterPdfRequest, ResumePdfRequest
from app.services.pdf_service import generate_cover_letter_pdf, generate_resume_pdf

router = APIRouter(prefix="/api/pdf", tags=["PDF Generation"])


def _slug(value: str, default: str = "applyos") -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "-", value or "").strip("-").lower()
    return cleaned or default


@router.get("/resume/{application_id}")
def download_application_resume_pdf(application_id: int, db: Session = Depends(get_db)) -> Response:
    profile = get_or_create_profile(db)
    app = db.get(JobApplication, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Job application not found")

    pdf_bytes = generate_resume_pdf(profile, app.tailored_resume)
    filename = f"resume-{_slug(profile.full_name)}-{_slug(app.company)}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/resume")
def render_resume_pdf(payload: ResumePdfRequest, db: Session = Depends(get_db)) -> Response:
    profile = get_or_create_profile(db)
    tailored = payload.tailored_resume
    company = "general"

    if payload.application_id is not None:
        app = db.get(JobApplication, payload.application_id)
        if not app:
            raise HTTPException(status_code=404, detail="Job application not found")
        tailored = tailored or app.tailored_resume
        company = app.company

    pdf_bytes = generate_resume_pdf(profile, tailored)
    filename = f"resume-{_slug(profile.full_name)}-{_slug(company)}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/cover-letter/{application_id}")
def download_application_cover_letter_pdf(
    application_id: int, db: Session = Depends(get_db)
) -> Response:
    profile = get_or_create_profile(db)
    app = db.get(JobApplication, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Job application not found")
    if not app.cover_letter_text.strip():
        raise HTTPException(status_code=400, detail="Cover letter has not been generated yet")

    pdf_bytes = generate_cover_letter_pdf(profile, app.company, app.role_title, app.cover_letter_text)
    filename = f"cover-letter-{_slug(profile.full_name)}-{_slug(app.company)}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/cover-letter")
def render_cover_letter_pdf(payload: CoverLetterPdfRequest, db: Session = Depends(get_db)) -> Response:
    profile = get_or_create_profile(db)
    company = payload.company
    role_title = payload.role_title
    text = payload.cover_letter_text

    if payload.application_id is not None:
        app = db.get(JobApplication, payload.application_id)
        if not app:
            raise HTTPException(status_code=404, detail="Job application not found")
        company = company or app.company
        role_title = role_title or app.role_title
        text = text or app.cover_letter_text

    if not text.strip():
        raise HTTPException(status_code=400, detail="Cover letter text is required")

    pdf_bytes = generate_cover_letter_pdf(profile, company, role_title, text)
    filename = f"cover-letter-{_slug(profile.full_name)}-{_slug(company)}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
