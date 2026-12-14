"""Risk prediction service: loads the trained model and scores properties/users.

Features used (NO sensitive personal characteristics):
  - late_payment_history : count of previously late payments
  - tax_amount           : current tax amount
  - property_type        : categorical
  - zone                 : categorical
  - online_payment_ratio : share of payments made online (0-1)
"""
import json
import os
import joblib
import pandas as pd

from .train_risk_model import CATEGORIES  # reuse label order

MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "risk_model.joblib")
METRICS_PATH = os.path.join(os.path.dirname(__file__), "models", "risk_metrics.json")

SUGGESTED_ACTION = {
    "High": "Priority reminder",
    "Medium": "Standard reminder",
    "Low": "Routine reminder",
}

_model = None


def get_model():
    global _model
    if _model is None:
        if not os.path.exists(MODEL_PATH):
            from .train_risk_model import train
            train()
        _model = joblib.load(MODEL_PATH)
    return _model


def get_metrics() -> dict:
    if os.path.exists(METRICS_PATH):
        with open(METRICS_PATH) as f:
            return json.load(f)
    return {"accuracy": None, "note": "Model not trained yet."}


def predict(features: dict) -> dict:
    model = get_model()
    df = pd.DataFrame([features])[[
        "late_payment_history", "tax_amount", "property_type", "zone",
        "online_payment_ratio",
    ]]
    label = str(model.predict(df)[0])
    try:
        proba = model.predict_proba(df)[0]
        confidence = round(float(max(proba)), 3)
    except Exception:
        confidence = None
    return {
        "risk_level": label,
        "confidence": confidence,
        "suggested_action": SUGGESTED_ACTION.get(label, "Routine reminder"),
    }


def features_for_property(prop, db) -> dict:
    """Derive model features from actual DB records for one property."""
    from app.models import Payment, TaxRecord
    from datetime import date

    records = db.query(TaxRecord).filter(TaxRecord.property_id == prop.id).all()
    payments = (db.query(Payment)
                .join(TaxRecord, Payment.tax_record_id == TaxRecord.id)
                .filter(TaxRecord.property_id == prop.id).all())
    late = sum(1 for p in payments if not p.paid_by_due_date)
    # also count records currently overdue
    today = date.today()
    late += sum(1 for r in records
                if r.payment_status != "Paid" and r.due_date < today)
    online = sum(1 for p in payments if p.payment_mode in ("UPI", "Net Banking"))
    ratio = (online / len(payments)) if payments else 0.5  # neutral default
    tax_amount = records[-1].total_amount if records else 0.0
    return {
        "late_payment_history": int(late),
        "tax_amount": float(tax_amount),
        "property_type": prop.property_type,
        "zone": prop.zone,
        "online_payment_ratio": float(ratio),
    }


def predict_for_property(prop, db) -> dict:
    feats = features_for_property(prop, db)
    result = predict(feats)
    result.update({
        "property_id": prop.property_id,
        "features": feats,
        "disclaimer": "Predicted from a model trained on synthetic demo data. "
                      "Advisory only - used to prioritise helpful reminders.",
    })
    return result


def predict_risk_for_owner(db, owner_id: int) -> dict:
    """Aggregate risk for a citizen (max risk across their properties)."""
    from app.models import Property
    props = db.query(Property).filter(Property.owner_id == owner_id).all()
    if not props:
        return {"risk_level": "Low", "suggested_action": "Routine reminder"}
    levels = [predict_for_property(p, db)["risk_level"] for p in props]
    order = {"Low": 0, "Medium": 1, "High": 2}
    top = max(levels, key=lambda x: order.get(x, 0))
    return {"risk_level": top, "suggested_action": SUGGESTED_ACTION[top]}
