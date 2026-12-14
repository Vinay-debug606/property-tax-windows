"""Simulated payment module.

SECURITY NOTES:
- This is a SIMULATED payment system for academic demonstration only.
- No real card numbers, CVVs or banking passwords are ever collected or stored.
- Payment status is verified on the backend; DB transactions prevent duplicates.
- Tax record is marked Paid only after successful payment verification.
"""
import uuid
from datetime import date, datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Property, TaxRecord, Payment, User
from ..schemas import PaymentIn
from ..security import require_citizen
from ..tax_engine import get_settings, months_between, compute_tax, parse_json

router = APIRouter(prefix="/api/payments", tags=["payments"])

VALID_MODES = ["UPI", "Debit Card", "Credit Card", "Net Banking"]


def _generate_receipt_number(db: Session) -> str:
    while True:
        rn = f"RCP-{datetime.utcnow().year}-{uuid.uuid4().hex[:6].upper()}"
        if not db.query(Payment).filter(Payment.receipt_number == rn).first():
            return rn


def _generate_txn_ref() -> str:
    return f"TXN-{uuid.uuid4().hex[:10].upper()}"


@router.post("/pay")
def make_payment(data: PaymentIn, user: dict = Depends(require_citizen),
                 db: Session = Depends(get_db)):
    """Execute a simulated payment with backend verification + duplicate prevention."""
    if data.payment_mode not in VALID_MODES:
        raise HTTPException(status_code=400, detail=f"payment_mode must be one of {VALID_MODES}")

    record = db.get(TaxRecord, data.tax_record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Tax record not found")
    prop = db.get(Property, record.property_id)
    if not prop or prop.owner_id != user["user_id"]:
        raise HTTPException(status_code=403, detail="You can only pay for your own properties")

    # Duplicate payment prevention (inside transaction)
    existing = db.query(Payment).filter(
        Payment.tax_record_id == record.id, Payment.payment_status == "Success"
    ).first()
    if existing or record.payment_status == "Paid":
        raise HTTPException(status_code=409,
                            detail="This tax record has already been paid")

    try:
        today = date.today()
        settings = get_settings(db)
        zone_factors = parse_json(settings.zone_factors, {})
        usage_factors = parse_json(settings.usage_factors, {})
        zf = float(zone_factors.get(prop.zone, 1.0))
        uf = float(usage_factors.get(prop.usage_type, 1.0))

        overdue_months = months_between(record.due_date, today)
        early = today <= record.due_date

        # Final verified amount computed on the backend at payment time
        breakdown = compute_tax(
            area=prop.area,
            rate_per_sqft=settings.rate_per_sqft,
            zone_factor=zf,
            usage_factor=uf,
            rebate_percentage=settings.rebate_percentage,
            monthly_penalty_percentage=settings.monthly_penalty_percentage,
            penalty_cap_months=settings.penalty_cap_months,
            overdue_months=overdue_months,
            previous_dues=record.previous_dues or 0,
            early_payment=early,
        )

        # Persist verified breakdown onto the tax record
        record.base_tax = breakdown["base_tax"]
        record.rebate = breakdown["rebate"]
        record.penalty = breakdown["penalty"]
        record.total_amount = breakdown["total_amount"]

        payment = Payment(
            tax_record_id=record.id,
            owner_id=user["user_id"],
            amount=breakdown["total_amount"],
            transaction_reference=_generate_txn_ref(),
            payment_mode=data.payment_mode,
            payment_status="Success",
            receipt_number=_generate_receipt_number(db),
            payment_date=datetime.utcnow(),
            paid_by_due_date=1 if early else 0,
        )
        record.payment_status = "Paid"
        db.add(payment)
        db.commit()
        db.refresh(payment)
    except HTTPException:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        from sqlalchemy.exc import IntegrityError
        if isinstance(exc, IntegrityError):
            raise HTTPException(status_code=409, detail="This tax record has already been paid")
        raise HTTPException(status_code=500, detail="Payment failed. Please try again.")

    return {
        "message": "Payment successful (simulated)",
        "payment": {
            "id": payment.id,
            "amount": payment.amount,
            "transaction_reference": payment.transaction_reference,
            "receipt_number": payment.receipt_number,
            "payment_mode": payment.payment_mode,
            "payment_status": payment.payment_status,
            "payment_date": str(payment.payment_date.date()),
            "tax_record_id": record.id,
            "tax_year": record.tax_year,
            "property_id": prop.property_id,
        },
        "breakdown": breakdown,
        "demo_notice": "SIMULATED ACADEMIC PAYMENT - no real money was transferred.",
    }


@router.get("/history")
def payment_history(user: dict = Depends(require_citizen), db: Session = Depends(get_db)):
    rows = (db.query(Payment, TaxRecord, Property)
            .join(TaxRecord, Payment.tax_record_id == TaxRecord.id)
            .join(Property, TaxRecord.property_id == Property.id)
            .filter(Payment.owner_id == user["user_id"])
            .order_by(Payment.payment_date.desc()).all())
    return [{
        "id": pay.id, "amount": pay.amount,
        "transaction_reference": pay.transaction_reference,
        "payment_mode": pay.payment_mode, "payment_status": pay.payment_status,
        "receipt_number": pay.receipt_number,
        "payment_date": str(pay.payment_date.date()),
        "paid_by_due_date": bool(pay.paid_by_due_date),
        "tax_year": rec.tax_year, "property_id": prop.property_id,
        "address": prop.address,
    } for pay, rec, prop in rows]
