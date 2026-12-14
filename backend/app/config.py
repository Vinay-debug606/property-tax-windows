"""Application configuration via environment variables."""
import os
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

# Secrets (development defaults ONLY - override via .env in production)
SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-change-me-in-production-9f8a7b6c")
TOKEN_EXPIRE_HOURS = int(os.getenv("TOKEN_EXPIRE_HOURS", "24"))

# Database
DATABASE_PATH = os.getenv(
    "DATABASE_PATH",
    os.path.join(os.path.dirname(__file__), "..", "instance", "tax_platform.db"),
)

# Demo admin credentials - development-only, seeded from environment variables.
# NEVER hardcode real administrator credentials in frontend code.
DEMO_ADMIN_NAME = os.getenv("DEMO_ADMIN_NAME", "Demo Administrator")
DEMO_ADMIN_MOBILE = os.getenv("DEMO_ADMIN_MOBILE", "9000000001")
DEMO_ADMIN_EMAIL = os.getenv("DEMO_ADMIN_EMAIL", "admin@demo.ac.in")
DEMO_ADMIN_PASSWORD = os.getenv("DEMO_ADMIN_PASSWORD", "Admin@123")

# Demo citizen credentials (synthetic sample data only)
DEMO_CITIZEN_EMAIL = os.getenv("DEMO_CITIZEN_EMAIL", "citizen@demo.ac.in")
DEMO_CITIZEN_PASSWORD = os.getenv("DEMO_CITIZEN_PASSWORD", "Citizen@123")

# ML model paths
ML_DIR = os.path.join(os.path.dirname(__file__), "..", "ml")
MODEL_PATH = os.path.join(ML_DIR, "models", "risk_model.joblib")
METRICS_PATH = os.path.join(ML_DIR, "models", "risk_metrics.json")
FAQ_BOT_PATH = os.path.join(ML_DIR, "models", "faq_bot.joblib")

# CORS (frontend dev server)
ALLOWED_ORIGINS = os.getenv(
    "ALLOWED_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
).split(",")

APP_NAME = "House Digital Tax Collection"
COLLEGE_NAME = "Government Engineering College (CSP Demonstration)"
