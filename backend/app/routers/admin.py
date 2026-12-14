"""ADMIN dashboard routes: stats, charts, management tables, KPI analytics, reports.

Every route is protected by backend role verification (require_admin).
All values are computed from the SQLite database - nothing hardcoded.
"""
import csv
import io
from datetime import date, datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import func, extract
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import (User, Property, TaxRecord, Payment, Reminder,
                      TaxSetting, ContactMessage)
from ..schemas import TaxRecordUpdateIn, SettingsIn, ProfileIn
from ..security import require_admin, hash_password
from ..tax_engine import get_settings, parse_json, months_between, calculate_for_inputs
from ml import risk as risk_service

router = APIRouter(prefix="/api/admin", tags=["admin"])


# ---------------- Overview summary cards ----------------
@router.get("/overview")
def overview(admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    today = date.today()
    total_citizens = db.query(User).filter(User.role == "citizen").count()
    total_properties = db.query(Property).count()
    total_collected = db.query(func.coalesce(func.sum(Payment.amount), 0)).filter(
        Payment.payment_status == "Success").scalar()
    pending_rows = (db.query(TaxRecord, Property)
                    .join(Property, TaxRecord.property_id == Property.id)
                    .filter(TaxRecord.payment_status != "Paid").all())
    total_pending = 0.0
    overdue_count = 0
    for r, p in pending_rows:
        live = calculate_for_inputs(
            db, area=p.area, zone=p.zone, usage_type=p.usage_type,
            overdue_months=months_between(r.due_date, today),
            previous_dues=r.previous_dues or 0, early_payment=today <= r.due_date)
        total_pending += live["total_amount"]
        if r.due_date < today:
            overdue_count += 1

    total_payments = db.query(Payment).filter(Payment.payment_status == "Success").count()
    on_time = db.query(Payment).filter(Payment.payment_status == "Success",
                                       Payment.paid_by_due_date == 1).count()
    on_time_rate = round(100.0 * on_time / total_payments, 1) if total_payments else 0.0
    unread_reminders = db.query(Reminder).filter(Reminder.status == "Unread").count()

    return {
        "total_citizens": total_citizens,
        "total_properties": total_properties,
        "total_collected": round(float(total_collected), 2),
        "total_pending": round(total_pending, 2),
        "on_time_rate": on_time_rate,
        "overdue_properties": overdue_count,
        "total_payments": total_payments,
        "unread_reminders": unread_reminders,
        "pending_records": len(pending_rows),
    }


# ---------------- Chart endpoints (Chart.js data) ----------------
def _month_key(d: datetime | date) -> str:
    return f"{d.year}-{d.month:02d}"


def _last_n_months(n: int) -> list[str]:
    out, y, m = [], date.today().year, date.today().month
    for _ in range(n):
        out.append(f"{y}-{m:02d}")
        m -= 1
        if m == 0:
            m, y = 12, y - 1
    return list(reversed(out))


@router.get("/charts/monthly-collections")
def chart_monthly_collections(admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    """A. Monthly Collection Chart (last 12 months)."""
    months = _last_n_months(12)
    rows = db.query(Payment).filter(Payment.payment_status == "Success").all()
    buckets = {m: 0.0 for m in months}
    for p in rows:
        k = _month_key(p.payment_date)
        if k in buckets:
            buckets[k] += p.amount
    return {"labels": months, "values": [round(buckets[m], 2) for m in months]}


@router.get("/charts/paid-vs-pending")
def chart_paid_vs_pending(admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    """B. Paid vs Pending Tax Chart."""
    paid = float(db.query(func.coalesce(func.sum(Payment.amount), 0)).filter(
        Payment.payment_status == "Success").scalar())
    pending = 0.0
    today = date.today()
    for r, p in (db.query(TaxRecord, Property)
                 .join(Property, TaxRecord.property_id == Property.id)
                 .filter(TaxRecord.payment_status != "Paid").all()):
        live = calculate_for_inputs(db, area=p.area, zone=p.zone, usage_type=p.usage_type,
                                    overdue_months=months_between(r.due_date, today),
                                    previous_dues=r.previous_dues or 0, early_payment=False)
        pending += live["total_amount"]
    return {"labels": ["Paid", "Pending"], "values": [round(paid, 2), round(pending, 2)]}


@router.get("/charts/ontime-vs-late")
def chart_ontime_vs_late(admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    """C. On-Time vs Late Payment Chart."""
    ontime = db.query(Payment).filter(Payment.payment_status == "Success",
                                      Payment.paid_by_due_date == 1).count()
    late = db.query(Payment).filter(Payment.payment_status == "Success",
                                    Payment.paid_by_due_date == 0).count()
    return {"labels": ["On-Time", "Late"], "values": [ontime, late]}


@router.get("/charts/property-types")
def chart_property_types(admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    """D. Property Type Distribution."""
    rows = db.query(Property.property_type, func.count(Property.id)).group_by(
        Property.property_type).all()
    return {"labels": [r[0] for r in rows], "values": [r[1] for r in rows]}


@router.get("/charts/zone-collection")
def chart_zone_collection(admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    """E. Zone-Wise Tax Collection."""
    rows = (db.query(Property.zone, func.coalesce(func.sum(Payment.amount), 0))
            .join(TaxRecord, TaxRecord.property_id == Property.id)
            .join(Payment, Payment.tax_record_id == TaxRecord.id)
            .filter(Payment.payment_status == "Success")
            .group_by(Property.zone).order_by(Property.zone).all())
    if not rows:
        all_zones = db.query(Property.zone).distinct().all()
        return {"labels": [z[0] for z in all_zones], "values": [0] * len(all_zones)}
    return {"labels": [r[0] for r in rows], "values": [round(float(r[1]), 2) for r in rows]}


@router.get("/charts/monthly-trends")
def chart_monthly_trends(admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    """F. Monthly Payment Trends (count + amount, last 12 months)."""
    months = _last_n_months(12)
    rows = db.query(Payment).filter(Payment.payment_status == "Success").all()
    amt = {m: 0.0 for m in months}
    cnt = {m: 0 for m in months}
    for p in rows:
        k = _month_key(p.payment_date)
        if k in amt:
            amt[k] += p.amount
            cnt[k] += 1
    return {"labels": months,
            "amounts": [round(amt[m], 2) for m in months],
            "counts": [cnt[m] for m in months]}


# ---------------- KPI analytics ----------------
@router.get("/kpi")
def kpi(admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    """KPI values computed from the database (demo statistics clearly labelled)."""
    total_payments = db.query(Payment).filter(Payment.payment_status == "Success").count()
    on_time = db.query(Payment).filter(Payment.payment_status == "Success",
                                       Payment.paid_by_due_date == 1).count()
    online_modes = ("UPI", "Net Banking", "Debit Card", "Credit Card")
    online = db.query(Payment).filter(Payment.payment_status == "Success",
                                      Payment.payment_mode.in_(online_modes)).count()

    # Average time to pay: days between tax record creation and payment
    rows = db.query(Payment, TaxRecord).join(
        TaxRecord, Payment.tax_record_id == TaxRecord.id).filter(
        Payment.payment_status == "Success").all()
    total_days = sum(max(0, (pay.payment_date.date() - rec.created_at.date()).days)
                     for pay, rec in rows)
    avg_time = round(total_days / len(rows), 1) if rows else 0.0

    # Query response time: simulated from contact messages (response recorded as read)
    resolved = 0
    query_rt = None  # resolution timestamps are not recorded

    return {
        "on_time_payment_rate": round(100.0 * on_time / total_payments, 1) if total_payments else 0.0,
        "online_payment_share": round(100.0 * online / total_payments, 1) if total_payments else 0.0,
        "average_time_to_pay_days": avg_time,
        "query_response_time_hours": query_rt,
        "total_payments": total_payments,
        "resolved_queries": resolved,
        "note": "Simulated demo statistics computed from synthetic demonstration data. "
                "Baseline/target values are shown only when real survey evidence exists.",
    }


# ---------------- Property table (search / filter / pagination) ----------------
@router.get("/properties")
def admin_properties(
    admin: dict = Depends(require_admin), db: Session = Depends(get_db),
    q: str = Query(""), status: str = Query(""), zone: str = Query(""),
    page: int = Query(1, ge=1), size: int = Query(10, ge=1, le=100),
):
    today = date.today()
    query = (db.query(Property, User, TaxRecord)
             .join(User, Property.owner_id == User.id)
             .outerjoin(TaxRecord, TaxRecord.property_id == Property.id))
    if q:
        like = f"%{q}%"
        query = query.filter(Property.property_id.ilike(like) |
                             Property.address.ilike(like) |
                             User.name.ilike(like) |
                             User.mobile.ilike(like))
    if zone:
        query = query.filter(Property.zone == zone.upper())
    if status:
        query = query.filter(TaxRecord.payment_status == status)

    rows = query.order_by(Property.id.desc()).all()
    # aggregate per property
    agg = {}
    for p, u, r in rows:
        key = p.id
        if key not in agg:
            agg[key] = {"property": p, "owner": u, "records": []}
        if r:
            agg[key]["records"].append(r)

    total = len(agg)
    items = []
    for key, v in list(agg.items()):
        p, u = v["property"], v["owner"]
        recs = v["records"]
        open_recs = [r for r in recs if r.payment_status != "Paid"]
        tax_amt = sum(r.total_amount for r in recs)
        due = min([r.due_date for r in open_recs], default=None)
        st = "Paid" if recs and not open_recs else ("Pending" if open_recs else "No Record")
        overdue_days = max(0, (today - due).days) if due and due < today else 0
        items.append({
            "id": p.id, "property_id": p.property_id, "owner": u.name,
            "owner_id": u.id, "owner_mobile": u.mobile, "zone": p.zone,
            "property_type": p.property_type, "address": p.address,
            "tax_amount": round(tax_amt, 2),
            "due_date": str(due) if due else "-",
            "payment_status": st, "overdue_days": overdue_days,
            "record_count": len(recs),
        })

    start = (page - 1) * size
    page_items = items[start:start + size]
    return {"items": page_items, "total": total, "page": page,
            "pages": max(1, (total + size - 1) // size)}


# ---------------- Citizens ----------------
@router.get("/citizens")
def admin_citizens(admin: dict = Depends(require_admin), db: Session = Depends(get_db),
                   q: str = Query("")):
    query = db.query(User).filter(User.role == "citizen")
    if q:
        like = f"%{q}%"
        query = query.filter(User.name.ilike(like) | User.email.ilike(like) |
                             User.mobile.ilike(like))
    users = query.order_by(User.created_at.desc()).all()
    out = []
    for u in users:
        props = db.query(Property).filter(Property.owner_id == u.id).count()
        paid = (db.query(func.coalesce(func.sum(Payment.amount), 0))
                .filter(Payment.owner_id == u.id, Payment.payment_status == "Success").scalar())
        out.append({"id": u.id, "name": u.name, "mobile": u.mobile, "email": u.email,
                    "created_at": str(u.created_at.date()), "properties": props,
                    "total_paid": round(float(paid), 2)})
    return out


@router.put("/citizens/{user_id}")
def update_citizen(user_id: int, data: ProfileIn, admin: dict = Depends(require_admin),
                   db: Session = Depends(get_db)):
    u = db.get(User, user_id)
    if not u or u.role != "citizen":
        raise HTTPException(status_code=404, detail="Citizen not found")
    u.name = data.name
    u.mobile = data.mobile
    u.email = data.email.lower()
    db.commit()
    return {"message": "Citizen updated"}


@router.delete("/citizens/{user_id}")
def delete_citizen(user_id: int, admin: dict = Depends(require_admin),
                   db: Session = Depends(get_db)):
    u = db.get(User, user_id)
    if not u or u.role != "citizen":
        raise HTTPException(status_code=404, detail="Citizen not found")
    if u.id == admin["user_id"]:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
    if db.query(Payment).filter(Payment.owner_id == u.id).first():
        raise HTTPException(status_code=409, detail="Cannot delete an account with payment history")
    db.delete(u)
    db.commit()
    return {"message": "Citizen and related records removed"}


# ---------------- Tax record management ----------------
@router.get("/tax-records")
def admin_tax_records(admin: dict = Depends(require_admin), db: Session = Depends(get_db),
                      status: str = Query("")):
    query = (db.query(TaxRecord, Property, User)
             .join(Property, TaxRecord.property_id == Property.id)
             .join(User, Property.owner_id == User.id))
    if status:
        query = query.filter(TaxRecord.payment_status == status)
    rows = query.order_by(TaxRecord.due_date.desc()).limit(300).all()
    return [{
        "id": r.id, "property_id": p.property_id, "owner": u.name,
        "tax_year": r.tax_year, "base_tax": r.base_tax, "rebate": r.rebate,
        "penalty": r.penalty, "previous_dues": r.previous_dues,
        "total_amount": r.total_amount, "due_date": str(r.due_date),
        "payment_status": r.payment_status,
    } for r, p, u in rows]


@router.put("/tax-records/{record_id}")
def update_tax_record(record_id: int, data: TaxRecordUpdateIn,
                      admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    r = db.get(TaxRecord, record_id)
    if not r:
        raise HTTPException(status_code=404, detail="Tax record not found")
    if r.payment_status == "Paid":
        raise HTTPException(status_code=409, detail="Paid tax records cannot be edited; receipt history must remain unchanged")
    if data.due_date:
        r.due_date = data.due_date
    if data.payment_status:
        if data.payment_status not in ("Pending", "Overdue") or r.payment_status == "Paid":
            raise HTTPException(status_code=400, detail="Paid records can only be created by verified payment and cannot be changed")
        r.payment_status = data.payment_status
    if data.previous_dues is not None:
        r.previous_dues = data.previous_dues
    db.commit()
    return {"message": "Tax record updated"}


@router.post("/tax-records/generate/{property_id}")
def generate_tax_record(property_id: str, admin: dict = Depends(require_admin),
                        db: Session = Depends(get_db)):
    """Create a new-year tax record for a property from current settings."""
    p = db.query(Property).filter(Property.property_id == property_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Property not found")
    year = f"{date.today().year}-{str(date.today().year + 1)[2:]}"
    exists = db.query(TaxRecord).filter(TaxRecord.property_id == p.id,
                                        TaxRecord.tax_year == year).first()
    if exists:
        raise HTTPException(status_code=409, detail="Record for this tax year already exists")
    today = date.today()
    overdue_prev = (db.query(TaxRecord).filter(TaxRecord.property_id == p.id,
                                                TaxRecord.payment_status != "Paid")
                    .all())
    if overdue_prev:
        raise HTTPException(status_code=409, detail="Clear existing open tax records before generating another year to avoid double counting")
    prev_dues = 0
    live = calculate_for_inputs(db, area=p.area, zone=p.zone, usage_type=p.usage_type,
                                overdue_months=0, previous_dues=prev_dues, early_payment=True)
    rec = TaxRecord(
        property_id=p.id, tax_year=year, base_tax=live["base_tax"],
        rebate=0, penalty=0, previous_dues=prev_dues,
        total_amount=live["base_tax"] + prev_dues,
        due_date=date(today.year, 12, 31), payment_status="Pending",
    )
    db.add(rec)
    db.commit()
    return {"message": f"Tax record {year} generated for {property_id}"}


# ---------------- Payment management ----------------
@router.get("/payments")
def admin_payments(admin: dict = Depends(require_admin), db: Session = Depends(get_db),
                   q: str = Query("")):
    query = (db.query(Payment, TaxRecord, Property, User)
             .join(TaxRecord, Payment.tax_record_id == TaxRecord.id)
             .join(Property, TaxRecord.property_id == Property.id)
             .join(User, Payment.owner_id == User.id))
    if q:
        like = f"%{q}%"
        query = query.filter(Payment.receipt_number.ilike(like) |
                             Payment.transaction_reference.ilike(like) |
                             User.name.ilike(like) |
                             Property.property_id.ilike(like))
    rows = query.order_by(Payment.payment_date.desc()).limit(300).all()
    return [{
        "id": pay.id, "receipt_number": pay.receipt_number,
        "transaction_reference": pay.transaction_reference,
        "owner": u.name, "property_id": prop.property_id,
        "tax_year": rec.tax_year, "amount": pay.amount,
        "payment_mode": pay.payment_mode, "payment_status": pay.payment_status,
        "payment_date": str(pay.payment_date.date()),
        "on_time": bool(pay.paid_by_due_date),
    } for pay, rec, prop, u in rows]


# ---------------- Tax settings (admin) ----------------
@router.get("/settings")
def get_admin_settings(admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    s = get_settings(db)
    return {"rate_per_sqft": s.rate_per_sqft, "rebate_percentage": s.rebate_percentage,
            "monthly_penalty_percentage": s.monthly_penalty_percentage,
            "penalty_cap_months": s.penalty_cap_months,
            "zone_factors": parse_json(s.zone_factors, {}),
            "usage_factors": parse_json(s.usage_factors, {})}


@router.put("/settings")
def update_admin_settings(data: SettingsIn, admin: dict = Depends(require_admin),
                          db: Session = Depends(get_db)):
    s = get_settings(db)
    s.rate_per_sqft = data.rate_per_sqft
    s.rebate_percentage = data.rebate_percentage
    s.monthly_penalty_percentage = data.monthly_penalty_percentage
    s.penalty_cap_months = data.penalty_cap_months
    import json as _json
    s.zone_factors = _json.dumps({k.upper(): float(v) for k, v in data.zone_factors.items()})
    s.usage_factors = _json.dumps({k: float(v) for k, v in data.usage_factors.items()})
    db.commit()
    return {"message": "Tax settings updated. New calculations use these values."}


# ---------------- Reports (CSV / Excel export) ----------------
@router.get("/reports/{kind}")
def generate_report(kind: str, admin: dict = Depends(require_admin),
                    db: Session = Depends(get_db)):
    """Export reports: payments | properties | collections (CSV or XLSX)."""
    if kind == "payments":
        rows = (db.query(Payment, TaxRecord, Property, User)
                .join(TaxRecord, Payment.tax_record_id == TaxRecord.id)
                .join(Property, TaxRecord.property_id == Property.id)
                .join(User, Payment.owner_id == User.id)
                .order_by(Payment.payment_date.desc()).all())
        headers = ["Receipt No", "Transaction Ref", "Property ID", "Owner", "Tax Year",
                   "Amount", "Mode", "Status", "On-Time", "Date"]
        data = [[p.receipt_number, p.transaction_reference, pr.property_id, u.name,
                 r.tax_year, p.amount, p.payment_mode, p.payment_status,
                 "Yes" if p.paid_by_due_date else "No", str(p.payment_date.date())]
                for p, r, pr, u in rows]
    elif kind == "properties":
        rows = (db.query(Property, User).join(User, Property.owner_id == User.id)
                .order_by(Property.id).all())
        headers = ["Property ID", "Owner", "Address", "City", "Zone", "Area (sqft)",
                   "Type", "Usage", "Registered"]
        data = [[p.property_id, u.name, p.address, p.city, p.zone, p.area,
                 p.property_type, p.usage_type, str(p.registration_date)]
                for p, u in rows]
    elif kind == "collections":
        rows = (db.query(Property.zone, func.count(func.distinct(Property.id)),
                         func.coalesce(func.sum(Payment.amount), 0))
                .join(TaxRecord, TaxRecord.property_id == Property.id)
                .join(Payment, Payment.tax_record_id == TaxRecord.id)
                .filter(Payment.payment_status == "Success")
                .group_by(Property.zone).all())
        headers = ["Zone", "Properties Paid", "Collection Amount"]
        data = [[r[0], r[1], round(float(r[2]), 2)] for r in rows]
    else:
        raise HTTPException(status_code=404, detail="Unknown report type")

    # CSV
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([f"ACADEMIC DEMONSTRATION REPORT - {kind.upper()}"])
    writer.writerow([f"Generated: {datetime.utcnow().isoformat()} UTC"])
    writer.writerow([])
    writer.writerow(headers)
    writer.writerows(data)
    csv_bytes = buf.getvalue().encode("utf-8")

    # Also produce XLSX via openpyxl when available
    try:
        from openpyxl import Workbook
        wb = Workbook()
        ws = wb.active
        ws.title = kind.title()
        ws.append(headers)
        for row in data:
            ws.append(row)
        xbuf = io.BytesIO()
        wb.save(xbuf)
        xbuf.seek(0)
        return StreamingResponse(
            xbuf,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f'attachment; filename="{kind}_report.xlsx"'},
        )
    except Exception:
        return StreamingResponse(
            io.BytesIO(csv_bytes), media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="{kind}_report.csv"'},
        )


# ---------------- Feedback / contact inbox ----------------
@router.get("/messages")
def admin_messages(admin: dict = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.query(ContactMessage).order_by(ContactMessage.created_at.desc()).limit(100).all()
    return [{"id": m.id, "name": m.name, "email": m.email, "subject": m.subject,
             "message": m.message, "created_at": str(m.created_at)} for m in rows]
