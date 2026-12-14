"""AI/ML API routes: FAQ chatbot + late-payment risk prediction (admin only)."""
import json
import os
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Property, User
from ..security import require_admin, require_citizen
from ..config import METRICS_PATH, ML_DIR
from ml.faq_bot import FAQBot
from ml import risk as risk_service

router = APIRouter(prefix="/api/ml", tags=["ml"])

_bot: FAQBot | None = None


def get_bot() -> FAQBot:
    global _bot
    if _bot is None:
        _bot = FAQBot.load()
    return _bot


class AskIn(BaseModel):
    question: str


@router.post("/ask")
def ask_faq(data: AskIn, user: dict = Depends(require_citizen)):
    """TF-IDF + cosine similarity FAQ assistant (verified answers only)."""
    if not data.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty")
    result = get_bot().ask(data.question)
    return result


@router.get("/suggestions")
def suggestions(user: dict = Depends(require_citizen)):
    return {"suggestions": get_bot().suggested(8)}


@router.get("/model-metrics")
def model_metrics(admin: dict = Depends(require_admin)):
    """Model accuracy, precision/recall, confusion matrix (synthetic data)."""
    return risk_service.get_metrics()


@router.get("/risk/predictions")
def risk_predictions(admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    """Risk level for every property -> admin risk dashboard table."""
    props = db.query(Property).order_by(Property.id).all()
    rows = []
    for p in props:
        r = risk_service.predict_for_property(p, db)
        owner = db.get(User, p.owner_id)
        rows.append({
            "property_id": p.property_id,
            "owner_name": owner.name if owner else "-",
            "zone": p.zone,
            "risk_level": r["risk_level"],
            "confidence": r["confidence"],
            "suggested_action": r["suggested_action"],
            "features": r["features"],
        })
    order = {"High": 0, "Medium": 1, "Low": 2}
    rows.sort(key=lambda x: order.get(x["risk_level"], 3))
    return {"predictions": rows,
            "disclaimer": risk_service.predict_for_property.__doc__ or
                          "Model trained on synthetic demo data; advisory only."}


@router.get("/risk/property/{property_id}")
def risk_one(property_id: str, admin: dict = Depends(require_admin),
             db: Session = Depends(get_db)):
    p = db.query(Property).filter(Property.property_id == property_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Property not found")
    return risk_service.predict_for_property(p, db)


@router.get("/risk/distribution")
def risk_distribution(admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    props = db.query(Property).all()
    dist = {"Low": 0, "Medium": 0, "High": 0}
    for p in props:
        dist[risk_service.predict_for_property(p, db)["risk_level"]] += 1
    return {"distribution": dist}
