# House Digital Tax Collection

Academic CSP demonstration, **not an official municipal portal**. No real payment or messaging occurs; use synthetic data only. React + Bootstrap + Chart.js, FastAPI, SQLite, scikit-learn. Rates are illustrative, not government rates. AI risk estimates prioritise helpful reminders only and are not for decisions, penalties or denials.

## Run locally
Requires Python 3.10–3.13 and Node 20. In separate terminals:

```bash
cd backend
python -m venv .venv
# Linux/macOS: source .venv/bin/activate
# Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env    # edit demo credentials and SECRET_KEY before starting
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. The development Vite server proxies `/api` to FastAPI on port 8000. API documentation: http://localhost:8000/docs. Initial startup seeds synthetic records only if the database is empty and trains/loads the ML models. Change credentials in `.env` before first seed; editing `.env` later does not change existing hashed passwords. See `.env.example` for development-only defaults. Admin credentials are intentionally not embedded in the frontend. Delete the database only when you intend to reset all demo data.

## Demonstration
1. Show the public pages and community methodology; explain that field research is not fabricated.
2. Log in as the seeded citizen (see `.env.example`). Show dashboard, properties, calculator (1200, A, residential, 3 overdue months, no rebate → ₹3,816), dues, simulated payment and PDF receipt. No actual card details are collected.
3. Open FAQ assistant, ask a suggested question and an unrelated question; show fallback.
4. Use separate admin login with credentials from your local `.env`. Explore overview, collections charts, searchable properties, records, reminders, synthetic risk predictions, metrics/confusion matrix, analytics, settings and reports. Admin generates tax records for newly registered properties.
5. Explain synthetic test accuracy is not validation in the field, and AI recommendations cannot determine penalties or service access. Notifications are in-app records, not SMS/WhatsApp.

## Data and backup
SQLite file: `backend/instance/tax_platform.db`; tables are defined in `backend/app/models.py`. Run `python scripts/backup.py` for an online SQLite backup, optionally supply a destination path. Payments are uniquely constrained per successful tax record; changing to paid manually is rejected. Use a fresh backup before experiments. Synthetic training CSV and metrics live in `backend/ml/models/` (generated on first run if missing).

## Architecture and limitations
See `docs/ARCHITECTURE.md` and `docs/TESTING.md`. This is a local prototype, **not production ready**. Token storage uses browser localStorage, no refresh/revocation system, no production security review, and no cookie-based CSRF mechanism. Login throttling, full audit logging, verified delivery, session-duration measurement, query-resolution tracking, accessible browser testing and real deployments are not implemented. It does not integrate with a municipality. Query response and payment session KPIs are explicitly not measured. Secure production deployment would require HTTPS, secrets management, stricter origin policy, token lifecycle, backups, monitoring, security review and official authorisation before any integration. Never deploy with demo passwords or synthetic model treated as a validated model.

## Single-port preview
To serve the complete app on port 8000, first run `cd frontend && npm install && npm run build`, then start FastAPI as above and open `http://localhost:8000`. Rebuild the frontend after changes. The `frontend/dist` directory is generated and not included in the source archive.
