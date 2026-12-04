# Contributing to ApplyOS

Thank you for considering a contribution. Whether you are fixing a bug, improving documentation, or building a feature, your help is welcome.

## Before you begin

- Check existing issues and pull requests so effort is not duplicated.
- For a larger change, open an issue first to discuss the approach.
- Keep contributions focused and avoid including unrelated changes.

## Local development

ApplyOS has a FastAPI backend, a Next.js frontend, and a Chrome Extension (Manifest V3). The root [README](README.md) contains the full setup guide, including environment variables and Google OAuth configuration.

### Backend

Requires Python 3.12 or newer. From the repository root:

```powershell
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload --port 8000
```

Run the test suite:

```powershell
backend\.venv\Scripts\python.exe -m pytest -v backend
```

### Frontend

In a separate terminal:

```powershell
cd frontend
npm install
npm run dev
npm run build
```

The frontend is available at `http://localhost:3000` and the API at `http://localhost:8000`.

### Chrome Extension

1. Start the backend and frontend.
2. In Chrome, visit `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the repository's `extension` directory.
4. Test changes on suitable job application pages. Reload the extension from the extensions page after editing its files.

## Branch naming

Create a short, descriptive branch from the default branch. Use one of these prefixes:

- `feat/` for a feature, for example `feat/docx-export`
- `fix/` for a bug fix, for example `fix/profile-autofill`
- `docs/` for documentation, for example `docs/oauth-setup`
- `test/` for test-only changes, for example `test/profile-api`

Use lowercase words separated by hyphens.

## Code and pull request guidelines

- Keep changes readable, focused, and consistent with existing patterns.
- Add or update tests when behavior changes; run `pytest` for backend changes and `npm run build` for frontend changes.
- Do not commit credentials, `.env` files, generated databases, build output, or unrelated formatting changes.
- Avoid decorative emojis in the UI and in code comments.
- Ensure user-facing text is clear and accessible.
- Open a pull request against the default branch, describe the problem and solution, and link related issues.
- Include the tests and checks you ran, note any follow-up work, and add screenshots for visual changes when useful.
- Keep the pull request small enough to review, and respond constructively to review feedback.

The pull request template provides a checklist to help prepare your submission.
