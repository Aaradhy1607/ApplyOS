# ApplyOS

**ApplyOS** is an AI-powered job application operating system featuring a **Profile Vault**, **Gemini AI Resume & Cover Letter Studio**, **ATS-friendly PDF Generation**, **Application Tracker & Analytics**, and a **Chrome Extension (Manifest V3) Form Auto-Filler**.

## Project Structure

```text
applyos/
├── frontend/          # Next.js (App Router) + Tailwind CSS (Clean White/Blue UI)
├── backend/           # FastAPI (Python) + Gemini API + PDF Generation
├── extension/         # Chrome Extension (Manifest V3 - Form Auto-Filler)
└── docker-compose.yml # PostgreSQL + Redis + Backend setup
```

---

## 1. Quick Start with Docker Compose (PostgreSQL + Redis + Backend)

1. Copy `.env.example` to `.env` and add your `GEMINI_API_KEY`:
   ```bash
   cp .env.example .env
   ```
2. Start PostgreSQL, Redis, and the FastAPI backend:
   ```bash
   docker compose up --build
   ```
   - Backend API & Swagger docs: `http://localhost:8000/docs`
   - Health check: `http://localhost:8000/health`

---

## 2. Running Backend Locally (without Docker)

When `DATABASE_URL` is unset or points to SQLite (`sqlite:///./applyos.db`), the backend runs cleanly with SQLite and an automatic in-memory fallback for Redis:

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Run backend tests:
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

> **Note:** If `GEMINI_API_KEY` is not set, AI endpoints transparently run in `template_fallback` mode so every workflow and PDF export remains testable out of the box.

---

## 3. Running Frontend (Next.js App Router)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`:
- `/` — Dashboard & Pipeline Analytics (+ Synced Gmail Job Feed)
- `/applications` — Job Application Tracker (with JD Auto-Parser)
- `/studio` — AI Resume, Cover Letter & Cold Email Studio + PDF Downloads
- `/outreach` — Cold Email Verification Queue & Gmail OAuth2 Integration
- `/profile` — Profile Vault (Personal Info, Experience, Education, Skills, Q&A)
- `/extension` — Chrome Extension Setup & Live Payload Inspector

---

## 4. Loading the Chrome Extension (Manifest V3)

1. Open `chrome://extensions` in Google Chrome.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select `applyos/extension`.
4. Pin **ApplyOS** and click **Sync** in the popup to connect to `http://localhost:8000`.
5. Navigate to any job application form and click **Auto-Fill This Page**, generate AI answers for screening questions, or click **Save Current Page** to add the job to your tracker.
