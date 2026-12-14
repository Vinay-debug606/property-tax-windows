# Architecture, database and deployment

```mermaid
flowchart LR
  U[Citizen / administrator] --> R[React + Bootstrap + Chart.js]
  R -->|HTTPS /api| F[FastAPI: authentication, RBAC, business logic]
  F --> D[(SQLite: users, properties, tax records, payments, reminders, tax settings, contact messages)]
  F --> M[scikit-learn: TF-IDF FAQ and synthetic risk model]
  F --> P[ReportLab PDF receipts / Excel reports]
```

```mermaid
flowchart TD
 A[Register / sign in] --> B[Add property]
 B --> C[Admin creates tax record]
 C --> D[Review calculated dues]
 D --> E[Choose simulated payment method]
 E --> F[Backend verifies ownership, computes tax and commits unique payment]
 F --> G[View or download demo receipt]
```

Relationships: users own properties; properties have tax records; successful payments refer to a tax record and owner; reminders refer to owner and property. Tax settings contain configurable rates and factors. IDs, indexes and constraints are defined in `backend/app/models.py`; an additional partial unique payment index is established at startup. Contact messages are recorded separately. SQLite persistence is local to the backend.

Development: Vite proxies the API. For production-style deployment, build with `npm run build`, serve frontend assets behind an HTTPS reverse proxy and proxy `/api` to the backend. Provide persistent SQLite storage and perform tested backups. Configure a random secret and allowed origins. This project has not been hardened, penetration-tested or verified for public deployment; do not use real data or collect real payments.
