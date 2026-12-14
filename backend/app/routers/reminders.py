"""AI reminder system: simulated notifications recorded in the database.

Priority is suggested from the AI risk level:
  High Risk   -> Priority reminder
  Medium Risk -> Standard reminder
  Low Risk    -> Routine reminder
SMS/WhatsApp delivery is NOT claimed - only in-app simulated notifications.
"""
from datetime import date, datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Reminder, Property, TaxRecord, User
from ..schemas import ReminderIn
from ..security import require_citizen, require_admin

router = APIRouter(prefix="/api/reminders", tags=["reminders"])

PRIORITY_MAP = {"High": "Priority", "Medium": "Standard", "Low": "Routine"}


@router.get("/mine")
def my_reminders(user: dict = Depends(require_citizen), db: Session = Depends(get_db)):
    rows = (db.query(Reminder, Property)
            .join(Property, Reminder.property_id == Property.id)
            .filter(Reminder.owner_id == user["user_id"])
            .order_by(Reminder.created_at.desc()).limit(50).all())
    return [{
        "id": r.id, "property_id": p.property_id, "reminder_type": r.reminder_type,
        "risk_level": r.risk_level, "priority": r.priority, "message": r.message,
        "status": r.status, "created_at": str(r.created_at),
    } for r, p in rows]


@router.post("/{reminder_id}/read")
def mark_read(reminder_id: int, user: dict = Depends(require_citizen),
              db: Session = Depends(get_db)):
    r = db.get(Reminder, reminder_id)
    if not r or r.owner_id != user["user_id"]:
        raise HTTPException(status_code=404, detail="Reminder not found")
    r.status = "Read"
    db.commit()
    return {"message": "Marked as read"}


@router.post("/generate")
def generate_reminders(user: dict = Depends(require_citizen), db: Session = Depends(get_db)):
    """Simulated: create due-date reminders for the citizen's open tax records."""
    from ml.risk import predict_risk_for_owner
    today = date.today()
    created = []
    props = db.query(Property).filter(Property.owner_id == user["user_id"]).all()
    for p in props:
        records = db.query(TaxRecord).filter(
            TaxRecord.property_id == p.id, TaxRecord.payment_status != "Paid").all()
        risk = predict_risk_for_owner(db, user["user_id"])["risk_level"]
        for rec in records:
            days = (rec.due_date - today).days
            if rec.due_date < today:
                rtype, msg = "Overdue payment", (
                    f"Payment for {p.property_id} ({rec.tax_year}) is overdue since "
                    f"{rec.due_date}. Please pay to avoid further penalty.")
            elif days == 0:
                rtype, msg = "Tax due today", (
                    f"Tax for {p.property_id} ({rec.tax_year}) is due TODAY. "
                    f"Amount: Rs. {rec.total_amount:,.2f}")
            elif days <= 30:
                rtype, msg = "Upcoming tax due", (
                    f"Tax for {p.property_id} ({rec.tax_year}) is due on {rec.due_date} "
                    f"({days} days left). Amount: Rs. {rec.total_amount:,.2f}")
            else:
                rtype, msg = "Pending payment", (
                    f"Pending tax record for {p.property_id} ({rec.tax_year}): "
                    f"Rs. {rec.total_amount:,.2f} due {rec.due_date}.")
            exists = db.query(Reminder).filter(
                Reminder.property_id == p.id, Reminder.reminder_type == rtype,
                Reminder.created_at >= datetime.utcnow().replace(hour=0, minute=0, second=0),
            ).first()
            if not exists:
                rem = Reminder(
                    owner_id=user["user_id"], property_id=p.id, reminder_type=rtype,
                    risk_level=risk, priority=PRIORITY_MAP.get(risk, "Routine"),
                    message=msg, status="Unread",
                )
                db.add(rem)
                created.append(msg)
    db.commit()
    return {"created": len(created), "messages": created,
            "notice": "Simulated in-app reminders recorded in the database. "
                      "No SMS/WhatsApp delivery is claimed."}


# ---------------- Admin side ----------------

@router.get("/all")
def all_reminders(admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    rows = (db.query(Reminder, Property, User)
            .join(Property, Reminder.property_id == Property.id)
            .join(User, Reminder.owner_id == User.id)
            .order_by(Reminder.created_at.desc()).limit(200).all())
    return [{
        "id": r.id, "owner_name": u.name, "owner_mobile": u.mobile,
        "property_id": p.property_id, "reminder_type": r.reminder_type,
        "risk_level": r.risk_level, "priority": r.priority, "message": r.message,
        "status": r.status, "created_at": str(r.created_at),
    } for r, p, u in rows]


@router.post("", status_code=201)
def create_reminder(data: ReminderIn, admin: dict = Depends(require_admin),
                    db: Session = Depends(get_db)):
    prop = db.get(Property, data.property_id)
    if not prop:
        # allow lookup by property_id string too
        prop = db.query(Property).filter(Property.property_id == str(data.property_id)).first()
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    from ml.risk import predict_for_property
    risk = predict_for_property(prop, db)["risk_level"]
    rem = Reminder(
        owner_id=prop.owner_id, property_id=prop.id,
        reminder_type=data.reminder_type, risk_level=risk,
        priority=PRIORITY_MAP[risk], message=data.message, status="Unread",
    )
    db.add(rem)
    db.commit()
    db.refresh(rem)
    return {"message": "Reminder recorded", "id": rem.id}


@router.post("/{reminder_id}/sent")
def mark_sent(reminder_id: int, admin: dict = Depends(require_admin),
              db: Session = Depends(get_db)):
    r = db.get(Reminder, reminder_id)
    if not r:
        raise HTTPException(status_code=404, detail="Reminder not found")
    r.status = "Sent"
    db.commit()
    return {"message": "Reminder marked as sent (simulated delivery)"}
