from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import UserProfile
from app.schemas import ProfileBase, ProfileResponse

router = APIRouter(prefix="/api/profile", tags=["Profile Vault"])


def get_or_create_profile(db: Session) -> UserProfile:
    profile = db.query(UserProfile).first()
    if not profile:
        profile = UserProfile()
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


@router.get("", response_model=ProfileResponse)
def read_profile(db: Session = Depends(get_db)) -> UserProfile:
    return get_or_create_profile(db)


@router.put("", response_model=ProfileResponse)
def update_profile(payload: ProfileBase, db: Session = Depends(get_db)) -> UserProfile:
    profile = get_or_create_profile(db)
    data = payload.model_dump()
    if not data.get("full_name") and (data.get("first_name") or data.get("last_name")):
        data["full_name"] = f"{data.get('first_name', '')} {data.get('last_name', '')}".strip()
    elif data.get("full_name") and not data.get("first_name"):
        parts = data["full_name"].split(None, 1)
        data["first_name"] = parts[0]
        data["last_name"] = parts[1] if len(parts) > 1 else ""

    for key, value in data.items():
        setattr(profile, key, value)

    db.commit()
    db.refresh(profile)
    return profile
