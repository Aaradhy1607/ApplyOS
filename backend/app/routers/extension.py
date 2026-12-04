from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.routers.profile import get_or_create_profile

router = APIRouter(prefix="/api/extension", tags=["Chrome Extension"])


@router.get("/autofill-payload")
def get_autofill_payload(db: Session = Depends(get_db)) -> dict:
    """Return normalized profile fields and Q&A pairs optimized for Chrome Extension auto-fill."""
    profile = get_or_create_profile(db)
    full_name = profile.full_name or f"{profile.first_name} {profile.last_name}".strip()
    first_name = profile.first_name or (full_name.split()[0] if full_name else "")
    last_name = profile.last_name or (full_name.split(None, 1)[1] if " " in full_name else "")
    latest_exp = (profile.experiences or [{}])[0]
    latest_edu = (profile.education or [{}])[0]

    return {
        "fields": {
            "first_name": first_name,
            "last_name": last_name,
            "full_name": full_name,
            "email": profile.email,
            "phone": profile.phone,
            "location": profile.location,
            "city": profile.city,
            "state": profile.state,
            "country": profile.country,
            "postal_code": profile.postal_code,
            "linkedin_url": profile.linkedin_url,
            "github_url": profile.github_url,
            "portfolio_url": profile.portfolio_url,
            "current_company": latest_exp.get("company", ""),
            "current_title": latest_exp.get("title", profile.headline),
            "school": latest_edu.get("institution", ""),
            "degree": latest_edu.get("degree", ""),
            "work_authorization": profile.work_authorization,
            "requires_sponsorship": "Yes" if profile.requires_sponsorship else "No",
            "willing_to_relocate": "Yes" if profile.willing_to_relocate else "No",
            "desired_salary": profile.desired_salary,
            "notice_period": profile.notice_period,
            "years_of_experience": str(profile.years_of_experience),
            "summary": profile.summary,
        },
        "skills": profile.skills or [],
        "custom_qa": profile.custom_qa or [],
        "updated_at": profile.updated_at.isoformat(),
    }
