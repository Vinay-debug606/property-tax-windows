"""Digital receipt generation (view + PDF download via ReportLab).

Receipts are generated ONLY from verified database records and clearly marked
as academic demonstration receipts, not official government receipts.
"""
from io import BytesIO
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Payment, TaxRecord, Property, User
from ..security import require_citizen, get_current_user
from ..config import APP_NAME

router = APIRouter(prefix="/api/receipts", tags=["receipts"])

DEMO_MARK = "ACADEMIC DEMONSTRATION - NOT AN OFFICIAL GOVERNMENT RECEIPT"


def _get_receipt(receipt_number: str, user: dict, db: Session) -> tuple:
    row = (db.query(Payment, TaxRecord, Property, User)
           .join(TaxRecord, Payment.tax_record_id == TaxRecord.id)
           .join(Property, TaxRecord.property_id == Property.id)
           .join(User, Property.owner_id == User.id)
           .filter(Payment.receipt_number == receipt_number).first())
    if not row:
        raise HTTPException(status_code=404, detail="Receipt not found")
    pay, rec, prop, owner = row
    if user["role"] != "admin" and pay.owner_id != user["user_id"]:
        raise HTTPException(status_code=403, detail="Not your receipt")
    return pay, rec, prop, owner


def _receipt_data(pay, rec, prop, owner) -> dict:
    return {
        "platform": APP_NAME,
        "receipt_number": pay.receipt_number,
        "transaction_reference": pay.transaction_reference,
        "property_id": prop.property_id,
        "owner_name": owner.name,
        "property_address": f"{prop.address}, {prop.city} - Zone {prop.zone}",
        "tax_year": rec.tax_year,
        "base_tax": rec.base_tax,
        "rebate": rec.rebate,
        "penalty": rec.penalty,
        "previous_dues": rec.previous_dues,
        "total_amount": pay.amount,
        "payment_date": str(pay.payment_date.date()),
        "payment_mode": pay.payment_mode,
        "payment_status": pay.payment_status,
        "demo_notice": DEMO_MARK,
    }


@router.get("")
def list_receipts(user: dict = Depends(require_citizen), db: Session = Depends(get_db)):
    rows = (db.query(Payment, TaxRecord, Property)
            .join(TaxRecord, Payment.tax_record_id == TaxRecord.id)
            .join(Property, TaxRecord.property_id == Property.id)
            .filter(Payment.owner_id == user["user_id"])
            .order_by(Payment.payment_date.desc()).all())
    return [{
        "receipt_number": pay.receipt_number, "amount": pay.amount,
        "payment_mode": pay.payment_mode, "payment_date": str(pay.payment_date.date()),
        "tax_year": rec.tax_year, "property_id": prop.property_id,
        "address": prop.address, "status": pay.payment_status,
    } for pay, rec, prop in rows]


@router.get("/{receipt_number}")
def view_receipt(receipt_number: str, user: dict = Depends(get_current_user),
                 db: Session = Depends(get_db)):
    pay, rec, prop, owner = _get_receipt(receipt_number, user, db)
    return _receipt_data(pay, rec, prop, owner)


@router.get("/{receipt_number}/pdf")
def download_receipt_pdf(receipt_number: str, user: dict = Depends(get_current_user),
                         db: Session = Depends(get_db)):
    """Generate PDF receipt with ReportLab from verified DB records."""
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import mm
    from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Table,
                                    TableStyle, HRFlowable)

    pay, rec, prop, owner = _get_receipt(receipt_number, user, db)
    d = _receipt_data(pay, rec, prop, owner)

    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, topMargin=18*mm, bottomMargin=18*mm,
                            leftMargin=18*mm, rightMargin=18*mm,
                            title=f"Receipt {d['receipt_number']}")
    styles = getSampleStyleSheet()
    navy = colors.HexColor("#102A43")
    blue = colors.HexColor("#2563EB")
    red = colors.HexColor("#B91C1C")
    grey = colors.HexColor("#64748B")

    title = ParagraphStyle("t", parent=styles["Title"], textColor=navy, fontSize=17, spaceAfter=2)
    sub = ParagraphStyle("s", parent=styles["Normal"], textColor=grey, fontSize=9, alignment=1)
    warn = ParagraphStyle("w", parent=styles["Normal"], textColor=red, fontSize=9.5,
                          alignment=1, fontName="Helvetica-Bold")
    h2 = ParagraphStyle("h2", parent=styles["Heading2"], textColor=navy, fontSize=12,
                        spaceBefore=10, spaceAfter=4)
    normal = ParagraphStyle("n", parent=styles["Normal"], fontSize=10)

    story = [
        Paragraph("House Digital Tax Collection", title),
        Paragraph("Digital Property Tax Payment Receipt", sub),
        Spacer(1, 6),
        HRFlowable(width="100%", thickness=1.4, color=blue),
        Spacer(1, 4),
        Paragraph(d["demo_notice"], warn),
        Spacer(1, 10),
        Paragraph("Receipt Information", h2),
    ]

    info = [
        ["Receipt Number", d["receipt_number"], "Transaction Ref", d["transaction_reference"]],
        ["Property ID", d["property_id"], "Tax Year", d["tax_year"]],
        ["Owner", d["owner_name"], "Payment Date", d["payment_date"]],
        ["Address", d["property_address"], "Payment Mode", d["payment_mode"]],
        ["Payment Status", d["payment_status"], "Generated", "System (verified DB record)"],
    ]
    t = Table(info, colWidths=[32*mm, 62*mm, 32*mm, 48*mm])
    t.setStyle(TableStyle([
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("TEXTCOLOR", (0, 0), (0, -1), navy),
        ("TEXTCOLOR", (2, 0), (2, -1), navy),
        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
        ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#F4F7FB")),
        ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#F4F7FB")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    story += [t, Paragraph("Tax Breakdown", h2)]

    money = lambda v: f"Rs. {float(v):,.2f}"
    calc = [
        ["Component", "Amount"],
        ["Base Tax", money(d["base_tax"])],
        ["Less: Rebate", f"(-) {money(d['rebate'])}"],
        ["Add: Late Payment Penalty", f"(+) {money(d['penalty'])}"],
        ["Add: Previous Dues", f"(+) {money(d['previous_dues'])}"],
        ["TOTAL AMOUNT PAID", money(d["total_amount"])],
    ]
    t2 = Table(calc, colWidths=[110*mm, 64*mm])
    t2.setStyle(TableStyle([
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("BACKGROUND", (0, 0), (-1, 0), navy),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
        ("BACKGROUND", (0, -1), (-1, -1), colors.HexColor("#ECFDF5")),
        ("TEXTCOLOR", (0, -1), (-1, -1), colors.HexColor("#065F46")),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
        ("ALIGN", (1, 0), (1, -1), "RIGHT"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    story += [t2, Spacer(1, 14),
              HRFlowable(width="100%", thickness=0.8, color=colors.HexColor("#94A3B8")),
              Spacer(1, 6),
              Paragraph(
                  "This receipt was generated automatically from verified database records of an "
                  "academic Community Social Project demonstration platform. It is NOT an official "
                  "government receipt and carries no legal value for municipal tax purposes.",
                  ParagraphStyle("foot", parent=normal, fontSize=8.5, textColor=grey, alignment=1))]
    doc.build(story)
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="receipt_{d["receipt_number"]}.pdf"'},
    )
