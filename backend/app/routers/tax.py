"""Tax records + calculator routes."""
from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Property, TaxRecord, User
from ..schemas import TaxCalcInput
from ..security import require_citizen, require_admin
from ..tax_engine import calculate_for_inputs, get_settings, months_between, parse_json

router = APIRouter(prefix="/api/tax", tags=["tax"])


@router.post("/calculate")
def calculate(data: TaxCalcInput, db: Session = Depends(get_db)):
    """Digital tax calculator - full breakdown from configurable TAX_SETTINGS."""
    result = calculate_for_inputs(
        db, area=data.area, zone=data.zone, usage_type=data.usage_type,
        overdue_months=data.overdue_months, previous_dues=data.previous_dues,
        early_payment=data.early_payment,
    )
    result["disclaimer"] = (
        "Illustrative academic demo calculation. Rates are sample values from the "
        "project proposal and NOT verified official municipal tax rates."
    )
    return result


@router.get("/settings")
def tax_settings(db: Session = Depends(get_db)):
    s = get_settings(db)
    return {
        "rate_per_sqft": s.rate_per_sqft,
        "rebate_percentage": s.rebate_percentage,
        "monthly_penalty_percentage": s.monthly_penalty_percentage,
        "penalty_cap_months": s.penalty_cap_months,
        "zone_factors": parse_json(s.zone_factors, {}),
        "usage_factors": parse_json(s.usage_factors, {}),
    }


@router.get("/records")
def my_tax_records(user: dict = Depends(require_citizen), db: Session = Depends(get_db)):
    rows = (db.query(TaxRecord, Property, User)
            .join(Property, TaxRecord.property_id == Property.id)
            .join(User, Property.owner_id == User.id)
            .filter(Property.owner_id == user["user_id"])
            .order_by(TaxRecord.due_date.desc()).all())
    today = date.today()
    out = []
    for r, p, _u in rows:
        overdue_months = 0 if r.payment_status == "Paid" else months_between(r.due_date, today)
        out.append({
            "id": r.id, "property_id": p.property_id, "property_address": p.address,
            "tax_year": r.tax_year, "base_tax": r.base_tax, "rebate": r.rebate,
            "penalty": r.penalty, "previous_dues": r.previous_dues,
            "total_amount": r.total_amount, "due_date": str(r.due_date),
            "payment_status": r.payment_status, "overdue_months": overdue_months,
        })
    return out


@router.get("/dues")
def my_dues(user: dict = Depends(require_citizen), db: Session = Depends(get_db)):
    """Current outstanding dues with live penalty computation."""
    today = date.today()
    rows = (db.query(TaxRecord, Property)
            .join(Property, TaxRecord.property_id == Property.id)
            .filter(Property.owner_id == user["user_id"], TaxRecord.payment_status != "Paid")
            .order_by(TaxRecord.due_date.asc()).all())
    settings = get_settings(db)
    dues = []
    total_pending = 0.0
    for r, p in rows:
        overdue_months = months_between(r.due_date, today)
        # Live recomputation of penalty from settings (stored values updated at payment)
        zone_factors = parse_json(settings.zone_factors, {})
        usage_factors = parse_json(settings.usage_factors, {})
        zf = float(zone_factors.get(p.zone, 1.0))
        uf = float(usage_factors.get(p.usage_type, 1.0))
        live = calculate_for_inputs(
            db, area=p.area, zone=p.zone, usage_type=p.usage_type,
            overdue_months=overdue_months, previous_dues=r.previous_dues,
            early_payment=today <= r.due_date,
        )
        if r.payment_status != "Paid" and r.due_date < today:
            r.payment_status = "Overdue"
        total_pending += live["total_amount"]
        dues.append({
            "record_id": r.id, "property_id": p.property_id, "address": p.address,
            "tax_year": r.tax_year, "due_date": str(r.due_date),
            "status": r.payment_status, "overdue_months": overdue_months,
            "base_tax": live["base_tax"], "penalty": live["penalty"], "rebate": live["rebate"],
            "rebate_if_early": live["rebate"] if False else round(
                live["base_tax"] * settings.rebate_percentage / 100, 2),
            "previous_dues": r.previous_dues,
            "payable_now": live["total_amount"],
            "payable_before_due": round(live["base_tax"] - live["rebate"] + r.previous_dues, 2),
        })
    db.commit()
    return {"dues": dues, "total_pending": round(total_pending, 2),
            "due_count": len(dues)}


@router.get("/summary")
def tax_summary(user: dict = Depends(require_citizen), db: Session = Depends(get_db)):
    """Dashboard statistic cards - values straight from the database."""
    props = db.query(Property).filter(Property.owner_id == user["user_id"]).all()
    prop_ids = [p.id for p in props]
    records = db.query(TaxRecord).filter(TaxRecord.property_id.in_(prop_ids)).all() if prop_ids else []
    paid = [r for r in records if r.payment_status == "Paid"]
    pending = [r for r in records if r.payment_status != "Paid"]
    from ..models import Payment
    payments = db.query(Payment).filter(Payment.owner_id == user["user_id"]).all()
    total_paid = round(sum(p.amount for p in payments), 2)
    by_id = {p.id: p for p in props}
    today = date.today()
    total_pending = round(sum(calculate_for_inputs(db, area=by_id[r.property_id].area, zone=by_id[r.property_id].zone, usage_type=by_id[r.property_id].usage_type, overdue_months=months_between(r.due_date, today), previous_dues=r.previous_dues or 0, early_payment=today <= r.due_date)["total_amount"] for r in pending), 2)
    upcoming = sorted([r for r in pending], key=lambda r: r.due_date)
    return {
        "total_properties": len(props),
        "total_records": len(records),
        "paid_records": len(paid),
        "pending_records": len(pending),
        "total_paid": total_paid,
        "total_pending": total_pending,
        "next_due_date": str(upcoming[0].due_date) if upcoming else None,
        "recent_payments": [{
            "id": p.id, "amount": p.amount, "receipt_number": p.receipt_number,
            "payment_mode": p.payment_mode, "payment_date": str(p.payment_date.date()),
        } for p in sorted(payments, key=lambda x: x.payment_date, reverse=True)[:5]],
    }
