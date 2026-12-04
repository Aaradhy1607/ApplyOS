from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import JobApplication
from app.schemas import (
    AnalyticsResponse,
    ApplicationCreate,
    ApplicationResponse,
    ApplicationUpdate,
)

router = APIRouter(prefix="/api/applications", tags=["Job Applications"])

ALL_STATUSES = ("saved", "applied", "interviewing", "offer", "rejected")


@router.get("/analytics", response_model=AnalyticsResponse)
def get_analytics(db: Session = Depends(get_db)) -> AnalyticsResponse:
    apps = db.query(JobApplication).order_by(JobApplication.updated_at.desc()).all()
    by_status = {status: 0 for status in ALL_STATUSES}
    scores: list[int] = []
    submitted_count = 0
    responded_count = 0

    for app in apps:
        if app.status in by_status:
            by_status[app.status] += 1
        if app.match_score is not None:
            scores.append(app.match_score)
        if app.status in ("applied", "interviewing", "offer", "rejected"):
            submitted_count += 1
        if app.status in ("interviewing", "offer"):
            responded_count += 1

    response_rate = round((responded_count / submitted_count) * 100, 1) if submitted_count else 0.0
    avg_match_score = round(sum(scores) / len(scores), 1) if scores else None

    return AnalyticsResponse(
        total_applications=len(apps),
        by_status=by_status,
        response_rate=response_rate,
        avg_match_score=avg_match_score,
        recent_applications=apps[:5],
    )


@router.get("", response_model=list[ApplicationResponse])
def list_applications(
    status: str | None = Query(default=None),
    q: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[JobApplication]:
    query = db.query(JobApplication)
    if status and status in ALL_STATUSES:
        query = query.filter(JobApplication.status == status)
    if q:
        like = f"%{q.strip()}%"
        query = query.filter(
            (JobApplication.company.ilike(like)) | (JobApplication.role_title.ilike(like))
        )
    return query.order_by(JobApplication.updated_at.desc()).all()


@router.post("", response_model=ApplicationResponse, status_code=201)
def create_application(payload: ApplicationCreate, db: Session = Depends(get_db)) -> JobApplication:
    applied_at = datetime.now(timezone.utc) if payload.status == "applied" else None
    app = JobApplication(**payload.model_dump(), applied_at=applied_at)
    db.add(app)
    db.commit()
    db.refresh(app)
    return app


@router.get("/{application_id}", response_model=ApplicationResponse)
def get_application(application_id: int, db: Session = Depends(get_db)) -> JobApplication:
    app = db.get(JobApplication, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Job application not found")
    return app


@router.patch("/{application_id}", response_model=ApplicationResponse)
def update_application(
    application_id: int,
    payload: ApplicationUpdate,
    db: Session = Depends(get_db),
) -> JobApplication:
    app = db.get(JobApplication, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Job application not found")

    updates = payload.model_dump(exclude_unset=True)
    if updates.get("status") == "applied" and app.applied_at is None:
        app.applied_at = datetime.now(timezone.utc)

    for key, value in updates.items():
        setattr(app, key, value)

    db.commit()
    db.refresh(app)
    return app


@router.delete("/{application_id}", status_code=204)
def delete_application(application_id: int, db: Session = Depends(get_db)) -> None:
    app = db.get(JobApplication, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Job application not found")
    db.delete(app)
    db.commit()
