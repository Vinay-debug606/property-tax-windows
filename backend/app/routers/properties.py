"""Property management routes (citizen owns only their own records)."""
from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Property, TaxRecord, User
from ..schemas import PropertyIn, PropertyUpdateIn
from ..security import require_citizen

router = APIRouter(prefix="/api/properties", tags=["properties"])

VALID_TYPES = ["Individual House", "Apartment", "Residential Building", "Commercial Property"]
VALID_USAGE = ["Residential", "Commercial", "Mixed"]


def _next_property_id(db: Session) -> str:
    count = db.query(Property).count() + 1
    while True:
        pid = f"KA-{count:03d}"
        if not db.query(Property).filter(Property.property_id == pid).first():
            return pid
        count += 1


def serialize(p: Property) -> dict:
    return {
        "id": p.id, "property_id": p.property_id, "owner_id": p.owner_id,
        "address": p.address, "city": p.city, "zone": p.zone, "area": p.area,
        "property_type": p.property_type, "usage_type": p.usage_type,
        "registration_date": str(p.registration_date) if p.registration_date else None,
        "created_at": p.created_at,
    }


def _validate(data: PropertyIn):
    if data.property_type not in VALID_TYPES:
        raise HTTPException(status_code=400, detail=f"property_type must be one of {VALID_TYPES}")
    if data.usage_type not in VALID_USAGE:
        raise HTTPException(status_code=400, detail=f"usage_type must be one of {VALID_USAGE}")


@router.get("")
def list_my_properties(user: dict = Depends(require_citizen), db: Session = Depends(get_db)):
    props = db.query(Property).filter(Property.owner_id == user["user_id"]) \
             .order_by(Property.id.desc()).all()
    return [serialize(p) for p in props]


@router.post("", status_code=201)
def add_property(data: PropertyIn, user: dict = Depends(require_citizen),
                 db: Session = Depends(get_db)):
    _validate(data)
    prop = Property(
        property_id=_next_property_id(db),
        owner_id=user["user_id"],
        address=data.address.strip(),
        city=data.city.strip(),
        zone=data.zone.strip().upper(),
        area=data.area,
        property_type=data.property_type,
        usage_type=data.usage_type,
        registration_date=data.registration_date or date.today(),
    )
    db.add(prop)
    db.commit()
    db.refresh(prop)
    return {"message": "Property added successfully", "property": serialize(prop)}


def _get_owned(prop_id: int, user: dict, db: Session) -> Property:
    p = db.get(Property, prop_id)
    if not p:
        raise HTTPException(status_code=404, detail="Property not found")
    # Ownership check: citizens can access ONLY their own property records
    if p.owner_id != user["user_id"]:
        raise HTTPException(status_code=403, detail="You do not own this property")
    return p


@router.get("/{prop_id}")
def get_property(prop_id: int, user: dict = Depends(require_citizen),
                 db: Session = Depends(get_db)):
    p = _get_owned(prop_id, user, db)
    records = db.query(TaxRecord).filter(TaxRecord.property_id == p.id) \
                .order_by(TaxRecord.tax_year.desc()).all()
    return {
        "property": serialize(p),
        "tax_records": [{
            "id": r.id, "tax_year": r.tax_year, "base_tax": r.base_tax,
            "rebate": r.rebate, "penalty": r.penalty, "previous_dues": r.previous_dues,
            "total_amount": r.total_amount, "due_date": str(r.due_date),
            "payment_status": r.payment_status,
        } for r in records],
    }


@router.put("/{prop_id}")
def update_property(prop_id: int, data: PropertyUpdateIn, user: dict = Depends(require_citizen),
                    db: Session = Depends(get_db)):
    p = _get_owned(prop_id, user, db)
    _validate(data)
    p.address = data.address.strip()
    p.city = data.city.strip()
    p.zone = data.zone.strip().upper()
    p.area = data.area
    p.property_type = data.property_type
    p.usage_type = data.usage_type
    if data.registration_date:
        p.registration_date = data.registration_date
    db.commit()
    return {"message": "Property updated successfully", "property": serialize(p)}
