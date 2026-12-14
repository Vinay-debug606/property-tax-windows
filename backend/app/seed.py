"""Database seeding script - creates SYNTHETIC demo data only.

Demo accounts (development-only, from environment variables):
  Admin   : admin@demo.ac.in   / Admin@123     (role=admin)
  Citizen : citizen@demo.ac.in / Citizen@123   (role=citizen)

NO real citizen information is used anywhere in this sample data.
"""
from datetime import date, datetime, timedelta
import random

from .models import (User, Property, TaxRecord, Payment, Reminder,
                     TaxSetting, ContactMessage)
from .security import hash_password
from .config import (DEMO_ADMIN_NAME, DEMO_ADMIN_MOBILE, DEMO_ADMIN_EMAIL,
                     DEMO_ADMIN_PASSWORD, DEMO_CITIZEN_EMAIL, DEMO_CITIZEN_PASSWORD)
from .tax_engine import compute_tax

ZONES = {"A": 1.5, "B": 1.2, "C": 1.0, "D": 0.8}
USAGE = {"Residential": 1.0, "Commercial": 1.6, "Mixed": 1.3}
TYPES = ["Individual House", "Apartment", "Residential Building", "Commercial Property"]
MODES = ["UPI", "Debit Card", "Credit Card", "Net Banking"]


def _synth_name(i: int) -> tuple[str, str]:
    """Clearly synthetic names for demo accounts."""
    first = ["Aarav", "Deepa", "Ravi", "Suresh", "Meena", "Kiran", "Anitha", "Rahul",
             "Priya", "Manoj", "Lakshmi", "Vikram", "Sneha", "Arjun", "Divya", "Kumar"]
    last = ["Sharma", "Reddy", "Patil", "Nair", "Iyer", "Rao", "Kulkarni", "Gowda",
            "Naidu", "Menon", "Joshi", "Prasad"]
    return first[i % len(first)], last[(i * 7) % len(last)]


def seed_if_empty(db) -> None:
    if db.query(User).first():
        return  # already seeded

    rng = random.Random(42)

    # ---- Admin (from environment variables, dev-only) ----
    admin = User(name=DEMO_ADMIN_NAME, mobile=DEMO_ADMIN_MOBILE,
                 email=DEMO_ADMIN_EMAIL, password_hash=hash_password(DEMO_ADMIN_PASSWORD),
                 role="admin", address="Administration Office")
    db.add(admin)

    # ---- Demo citizen (from environment variables) ----
    citizen = User(name="Demo Citizen", mobile="9000000002",
                   email=DEMO_CITIZEN_EMAIL,
                   password_hash=hash_password(DEMO_CITIZEN_PASSWORD),
                   role="citizen", address="12, Green Park Layout, Bengaluru")
    db.add(citizen)
    db.flush()

    # ---- Tax settings (configurable in DB) ----
    settings = TaxSetting(
        rate_per_sqft=2.0, rebate_percentage=5.0, monthly_penalty_percentage=2.0,
        penalty_cap_months=24,
        zone_factors='{"A": 1.5, "B": 1.2, "C": 1.0, "D": 0.8}',
        usage_factors='{"Residential": 1.0, "Commercial": 1.6, "Mixed": 1.3}',
    )
    db.add(settings)

    # ---- Synthetic citizens + properties ----
    citizens = [citizen]
    for i in range(14):
        first, last = _synth_name(i)
        u = User(
            name=f"{first} {last} (Demo)",
            mobile=f"98{i:08d}",
            email=f"demo.user{i+1}@example.ac.in",
            password_hash=hash_password("Demo@123"),
            role="citizen",
            address=f"{rng.randint(1,200)}, {rng.choice(['MG Road','Park Layout','Station Road','Temple Street'])}",
        )
        db.add(u)
        citizens.append(u)
    db.flush()

    # ---- Properties ----
    streets = ["12, Green Park Layout", "45, Temple Street", "7, Station Road",
               "88, Lake View Apartments", "23, MG Road", "9, Nehru Nagar",
               "101, Rose Villa", "66, Gandhi Bazaar", "31, Nehru Colony",
               "19, Shivaji Nagar", "54, Malleshwaram", "3, Jayanagar 4th Block",
               "77, Basavanagudi", "40, Rajajinagar", "15, Yeshwanthpur",
               "62, Hebbal", "28, Banashankari", "90, Kalyan Nagar"]
    cities = ["Bengaluru", "Bengaluru", "Bengaluru", "Mysuru", "Tumakuru"]
    props = []
    pid = 0
    for ci, u in enumerate(citizens):
        for _ in range(rng.choice([1, 1, 1, 2, 2, 3])):
            pid += 1
            ptype = rng.choice(TYPES)
            usage = "Commercial" if ptype == "Commercial Property" else rng.choice(
                ["Residential", "Residential", "Residential", "Mixed"])
            zone = rng.choice(list(ZONES.keys()))
            area = float(rng.choice([950, 1100, 1200, 1450, 1600, 1800, 2100, 2400]))
            p = Property(
                property_id=f"KA-{pid:03d}", owner_id=u.id,
                address=rng.choice(streets), city=rng.choice(cities), zone=zone,
                area=area, property_type=ptype, usage_type=usage,
                registration_date=date(2023, rng.randint(1, 12), rng.randint(1, 28)),
            )
            db.add(p)
            props.append(p)
    db.flush()

    # ---- Tax records + payments ----
    today = date.today()
    years = ["2024-25", "2025-26"]
    payment_count = 0
    for p in props:
        zf, uf = ZONES[p.zone], USAGE[p.usage_type]
        carry = 0.0
        for yi, year in enumerate(years):
            base = round(p.area * 2.0 * zf * uf, 2)
            if yi == 0:
                # previous year: mostly paid
                paid_late = rng.random() < 0.35
                overdue_m = rng.randint(1, 6) if paid_late else 0
                bt = compute_tax(p.area, 2.0, zf, uf, 5.0, 2.0, 24,
                                 overdue_m, 0, early_payment=not paid_late)
                rec = TaxRecord(property_id=p.id, tax_year=year,
                                base_tax=bt["base_tax"], rebate=bt["rebate"],
                                penalty=bt["penalty"], previous_dues=0,
                                total_amount=bt["total_amount"],
                                due_date=date(2025, 3, 31), payment_status="Paid")
                db.add(rec)
                db.flush()
                if rng.random() < 0.92:  # some still unpaid from last year
                    pay_date = datetime(2025, 3, 31) + timedelta(
                        days=overdue_m * 30 + rng.randint(0, 15)) if paid_late else \
                        datetime(2025, rng.randint(1, 3), rng.randint(1, 28))
                    pay = Payment(
                        tax_record_id=rec.id, owner_id=p.owner_id,
                        amount=bt["total_amount"],
                        transaction_reference=f"TXN-SEED-{payment_count:05d}",
                        payment_mode=rng.choice(MODES), payment_status="Success",
                        receipt_number=f"RCP-2025-SEED{payment_count:04d}",
                        payment_date=pay_date,
                        paid_by_due_date=0 if paid_late else 1,
                    )
                    db.add(pay)
                    payment_count += 1
                else:
                    rec.payment_status = "Paid"
                    carry += 0
            else:
                # current year: mix of paid / pending / overdue
                roll = rng.random()
                overdue_m = 0
                if roll < 0.45:
                    status = "Paid"
                    paid_late = rng.random() < 0.3
                    overdue_m = rng.randint(1, 4) if paid_late else 0
                elif roll < 0.75:
                    status = "Pending"
                    paid_late = True
                else:
                    status = "Overdue"
                    paid_late = True
                    overdue_m = rng.randint(1, 5)
                bt = compute_tax(p.area, 2.0, zf, uf, 5.0, 2.0, 24,
                                 overdue_m, carry,
                                 early_payment=(status == "Paid" and not paid_late))
                due = date(2026, 3, 31)
                rec = TaxRecord(property_id=p.id, tax_year=year,
                                base_tax=bt["base_tax"], rebate=0, penalty=0,
                                previous_dues=carry,
                                total_amount=round(bt["base_tax"] + carry, 2),
                                due_date=due, payment_status=status)
                db.add(rec)
                db.flush()
                if status == "Paid":
                    pay_dt = datetime(2026, 3, 31) + timedelta(
                        days=overdue_m * 30) if paid_late else \
                        datetime(2026, rng.randint(1, 3), rng.randint(1, 28))
                    if pay_dt > datetime.utcnow():
                        pay_dt = datetime.utcnow() - timedelta(days=rng.randint(1, 30))
                    pay = Payment(
                        tax_record_id=rec.id, owner_id=p.owner_id,
                        amount=round(bt["base_tax"] - bt["rebate"] + bt["penalty"] + carry, 2),
                        transaction_reference=f"TXN-SEED-{payment_count:05d}",
                        payment_mode=rng.choice(MODES), payment_status="Success",
                        receipt_number=f"RCP-2026-SEED{payment_count:04d}",
                        payment_date=pay_dt,
                        paid_by_due_date=0 if paid_late else 1,
                    )
                    db.add(pay)
                    payment_count += 1

    # ---- Sample reminders ----
    db.flush()
    for p in props[:8]:
        db.add(Reminder(
            owner_id=p.owner_id, property_id=p.id,
            reminder_type="Upcoming tax due", risk_level="Medium",
            priority="Standard",
            message=f"Tax for {p.property_id} (2025-26) is due soon. Please review your dues.",
            status="Unread",
        ))

    # ---- Sample feedback message ----
    db.add(ContactMessage(
        name="Demo Feedback User", email="feedback@example.ac.in",
        subject="CSP usability feedback",
        message="Synthetic sample message created by the seeding script for demonstration."))

    db.commit()
    print("[seed] Synthetic demo data created "
          f"({db.query(User).count()} users, {db.query(Property).count()} properties, "
          f"{db.query(Payment).count()} payments).")
