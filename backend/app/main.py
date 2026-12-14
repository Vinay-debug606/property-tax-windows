"""FastAPI application entry point (APPLICATION LAYER).

Three-tier architecture: Presentation (React) -> Application (FastAPI) -> Data (SQLite)
+ AI layer (scikit-learn models) served through the same backend API.
"""
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import APP_NAME, ALLOWED_ORIGINS
from .database import Base, engine, SessionLocal


def _bootstrap():
    """Create tables, seed demo data, train/load ML models on first run."""
    from . import models  # noqa: F401 - register tables
    Base.metadata.create_all(bind=engine)
    from sqlalchemy import text
    with engine.begin() as conn:
        conn.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS uq_success_payment_record ON payments(tax_record_id) WHERE payment_status = 'Success'"))

    from .seed import seed_if_empty
    db = SessionLocal()
    try:
        seed_if_empty(db)
    finally:
        db.close()

    # Train AI models if missing (risk model + FAQ bot)
    try:
        from ml.train_risk_model import train
        from ml.faq_bot import FAQBot
        if not os.path.exists(os.path.join(os.path.dirname(__file__), "..", "ml",
                                           "models", "risk_model.joblib")):
            train()
        FAQBot.load()
    except Exception as e:  # pragma: no cover
        print(f"[bootstrap] ML init warning: {e}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    _bootstrap()
    print(f"[{APP_NAME}] backend ready.")
    yield


app = FastAPI(
    title="House Digital Tax Collection API",
    description="AI-powered digital property tax management platform "
                "(ACADEMIC CSP DEMONSTRATION - NOT an official government portal).",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    """Basic security headers; this is not a complete security policy."""
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    if request.url.path.startswith("/api/"):
        response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    return response


@app.exception_handler(Exception)
async def global_error(request: Request, exc: Exception):
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


# ---- Routers (all DB access goes through these API routes) ----
from .routers import auth_routes, properties, tax, payments, receipts, reminders, admin, ml, public  # noqa

app.include_router(auth_routes.router)
app.include_router(properties.router)
app.include_router(tax.router)
app.include_router(payments.router)
app.include_router(receipts.router)
app.include_router(reminders.router)
app.include_router(admin.router)
app.include_router(ml.router)
app.include_router(public.router)


@app.get("/api/health")
def health():
    return {"status": "ok", "app": APP_NAME,
            "notice": "Academic demonstration platform - not an official government portal."}


# Serve the compiled React frontend on the same origin as the API.
# Build it with `cd frontend && npm install && npm run build` first.
from pathlib import Path
from fastapi.responses import FileResponse
from fastapi import HTTPException

FRONTEND_DIST = (Path(__file__).resolve().parents[2] / "frontend" / "dist").resolve()

@app.get("/{frontend_path:path}", include_in_schema=False)
def frontend(frontend_path: str):
    if frontend_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="Not found")
    root = FRONTEND_DIST
    requested = (root / frontend_path).resolve()
    if root not in requested.parents and requested != root:
        raise HTTPException(status_code=404, detail="Not found")
    if requested.is_file():
        return FileResponse(requested)
    if frontend_path.startswith("assets/"):
        raise HTTPException(status_code=404, detail="Asset not found")
    index = root / "index.html"
    if not index.is_file():
        raise HTTPException(status_code=503, detail="Frontend build missing. Run npm install and npm run build in frontend/.")
    return FileResponse(index)
