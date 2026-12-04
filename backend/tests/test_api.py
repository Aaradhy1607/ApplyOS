import os
import tempfile

import pytest
from fastapi.testclient import TestClient

# Point tests at an isolated temporary SQLite database before importing app
_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"
os.environ["GEMINI_API_KEY"] = ""

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


def test_health(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["database"] == "connected"


@pytest.mark.parametrize(
    "origin",
    [
        "https://apply-os-black.vercel.app",
        "https://apply-os-git-preview-yashita72.vercel.app",
        "http://localhost:3000",
    ],
)
def test_cors_allows_frontend_origins(client: TestClient, origin: str):
    res = client.options(
        "/health",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "GET",
        },
    )
    assert res.status_code == 200
    assert res.headers["access-control-allow-origin"] == origin


def test_profile_get_and_update(client: TestClient):
    res = client.get("/api/profile")
    assert res.status_code == 200
    profile = res.json()
    assert profile["email"] == "alex.morgan@applyos.dev"

    profile["headline"] = "Staff Full-Stack & AI Engineer"
    profile["skills"] = ["Python", "FastAPI", "Next.js", "TypeScript", "PostgreSQL"]
    put_res = client.put("/api/profile", json=profile)
    assert put_res.status_code == 200
    assert put_res.json()["headline"] == "Staff Full-Stack & AI Engineer"


def test_applications_crud_and_analytics(client: TestClient):
    create_res = client.post(
        "/api/applications",
        json={
            "company": "Anthropic",
            "role_title": "Software Engineer, Product",
            "location": "San Francisco, CA",
            "work_mode": "Hybrid",
            "status": "saved",
            "job_description": "Build TypeScript, Next.js, Python, FastAPI, and PostgreSQL tools.",
        },
    )
    assert create_res.status_code == 201
    app_id = create_res.json()["id"]

    patch_res = client.patch(f"/api/applications/{app_id}", json={"status": "applied"})
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "applied"
    assert patch_res.json()["applied_at"] is not None

    analytics_res = client.get("/api/applications/analytics")
    assert analytics_res.status_code == 200
    assert analytics_res.json()["total_applications"] >= 4

    # Tailor resume for this application
    tailor_res = client.post("/api/ai/tailor-resume", json={"application_id": app_id})
    assert tailor_res.status_code == 200
    tailor_data = tailor_res.json()
    assert 0 <= tailor_data["match_score"] <= 100
    assert "Python" in tailor_data["matched_keywords"]

    # Generate cover letter
    cl_res = client.post("/api/ai/cover-letter", json={"application_id": app_id, "tone": "concise"})
    assert cl_res.status_code == 200
    assert "Anthropic" in cl_res.json()["cover_letter_text"]

    # Download resume PDF
    resume_pdf = client.get(f"/api/pdf/resume/{app_id}")
    assert resume_pdf.status_code == 200
    assert resume_pdf.headers["content-type"] == "application/pdf"
    assert resume_pdf.content.startswith(b"%PDF")

    # Download cover letter PDF
    cl_pdf = client.get(f"/api/pdf/cover-letter/{app_id}")
    assert cl_pdf.status_code == 200
    assert cl_pdf.headers["content-type"] == "application/pdf"
    assert cl_pdf.content.startswith(b"%PDF")

    # Delete test application
    del_res = client.delete(f"/api/applications/{app_id}")
    assert del_res.status_code == 204


def test_ai_answer_and_extension_payload(client: TestClient):
    ans_res = client.post(
        "/api/ai/answer-question",
        json={"question": "Will you require visa sponsorship in the future?"},
    )
    assert ans_res.status_code == 200
    assert ans_res.json()["ai_mode"] == "vault_match"
    assert "sponsorship" in ans_res.json()["answer"].lower()

    ext_res = client.get("/api/extension/autofill-payload")
    assert ext_res.status_code == 200
    payload = ext_res.json()
    assert payload["fields"]["email"] == "alex.morgan@applyos.dev"
    assert len(payload["custom_qa"]) >= 1


def test_cold_email_and_outreach_queue(client: TestClient, monkeypatch):
    # 1. Generate cold email (saves draft in verification queue)
    gen_res = client.post(
        "/api/ai/generate-cold-email",
        json={
            "company": "Stripe",
            "role_title": "Software Engineer",
            "job_description": "Python, FastAPI, PostgreSQL, TypeScript",
            "recipient_name": "Jordan",
            "recipient_email": "jordan@stripe.example",
            "tone": "concise",
            "save_draft": True,
        },
    )
    assert gen_res.status_code == 200
    gen_data = gen_res.json()
    assert "Stripe" in gen_data["subject"]
    assert "Jordan" in gen_data["body"]
    draft_id = gen_data["draft_id"]
    assert draft_id is not None

    # 2. Gmail status starts disconnected
    status_res = client.get("/api/outreach/gmail/status")
    assert status_res.status_code == 200
    assert status_res.json()["connected"] is False

    # 3. Sending without connected Gmail returns 400
    fail_send = client.post(
        "/api/outreach/send-email",
        json={
            "draft_id": draft_id,
            "recipient_email": "jordan@stripe.example",
            "subject": gen_data["subject"],
            "body": gen_data["body"],
        },
    )
    assert fail_send.status_code == 400

    # 4. Mock Gmail connection + send_gmail_message + sync_job_emails
    from app.models import GmailConnection, SyncedJobEmail
    from app.services import gmail_service

    class FakeConn:
        email = "alex.morgan@gmail.com"
        connected = True

    monkeypatch.setattr(gmail_service, "get_gmail_connection", lambda db: FakeConn())
    monkeypatch.setattr(
        gmail_service,
        "send_gmail_message",
        lambda db, conn, to_email, subject, body: "msg-12345",
    )

    def fake_sync(db, conn):
        row = SyncedJobEmail(
            gmail_message_id="gmail-sync-1",
            sender="recruiter@stripe.example",
            subject="Interview invitation at Stripe",
            snippet="We would love to schedule a 30-minute technical screen.",
            category="interview",
            received_at="2026-12-04T10:00:00Z",
        )
        db.add(row)
        db.commit()
        return [row]

    monkeypatch.setattr(gmail_service, "sync_job_emails", fake_sync)

    send_res = client.post(
        "/api/outreach/send-email",
        json={
            "draft_id": draft_id,
            "recipient_email": "jordan@stripe.example",
            "subject": "Updated Subject @ Stripe",
            "body": gen_data["body"],
        },
    )
    assert send_res.status_code == 200
    sent_data = send_res.json()
    assert sent_data["status"] == "sent"
    assert sent_data["gmail_message_id"] == "msg-12345"

    sync_res = client.post("/api/outreach/gmail/sync")
    assert sync_res.status_code == 200
    assert sync_res.json()[0]["category"] == "interview"

    # Cleanup draft
    del_res = client.delete(f"/api/outreach/drafts/{draft_id}")
    assert del_res.status_code == 204
