"""Public routes: contact/feedback submission + public platform info."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import ContactMessage
from ..schemas import ContactIn

router = APIRouter(prefix="/api/public", tags=["public"])


@router.post("/contact", status_code=201)
def submit_contact(data: ContactIn, db: Session = Depends(get_db)):
    msg = ContactMessage(name=data.name.strip(), email=data.email.lower(),
                         subject=data.subject.strip(), message=data.message.strip())
    db.add(msg)
    db.commit()
    return {"message": "Thank you! Your message has been recorded. "
                       "Our team will get back to you."}


@router.get("/stats")
def public_stats(db: Session = Depends(get_db)):
    """Anonymous platform statistics for the landing page."""
    from ..models import User, Property, Payment
    return {
        "citizens": db.query(User).filter(User.role == "citizen").count(),
        "properties": db.query(Property).count(),
        "payments": db.query(Payment).filter(Payment.payment_status == "Success").count(),
    }
