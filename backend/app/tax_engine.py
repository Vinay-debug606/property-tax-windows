"""Tax calculation engine.

Formula (as specified in the project proposal - ILLUSTRATIVE ACADEMIC DEMO VALUES):

    Base Tax    = Area x Rate per sq ft x Zone Factor x Usage Factor
    Rebate      = Base Tax x Rebate Percentage        (applied for early payment)
    Penalty     = Base Tax x Monthly Penalty % x Overdue Months   (capped)
    Previous Dues = outstanding amount carried forward
    Total Tax   = Base Tax - Rebate + Penalty + Previous Dues

IMPORTANT: These rates are illustrative academic demo assumptions from the project
proposal, NOT verified official municipal tax rates. All rates are configurable
in the TAX_SETTINGS database table.
"""
import json
from datetime import date
from .models import TaxSetting


def get_settings(db) -> TaxSetting:
    s = db.query(TaxSetting).first()
    if not s:
        s = TaxSetting()
        db.add(s)
        db.commit()
        db.refresh(s)
    return s


def parse_json(text: str, fallback: dict) -> dict:
    try:
        return json.loads(text)
    except Exception:
        return fallback


def months_between(d1: date, d2: date) -> int:
    """Whole months from d1 (due date) to d2 (payment/today date)."""
    if d2 <= d1:
        return 0
    months = (d2.year - d1.year) * 12 + (d2.month - d1.month)
    if d2.day < d1.day:
        months -= 1
    return max(0, months)


def compute_tax(
    area: float,
    rate_per_sqft: float,
    zone_factor: float,
    usage_factor: float,
    rebate_percentage: float,
    monthly_penalty_percentage: float,
    penalty_cap_months: int,
    overdue_months: int = 0,
    previous_dues: float = 0.0,
    early_payment: bool = True,
) -> dict:
    """Pure calculation function returning the full tax breakdown."""
    base_tax = round(area * rate_per_sqft * zone_factor * usage_factor, 2)

    # Rebate only when paid on or before due date (early payment)
    rebate = round(base_tax * (rebate_percentage / 100.0), 2) if early_payment else 0.0

    # Penalty: base x monthly% x overdue months, capped at penalty_cap_months
    effective_months = min(max(0, overdue_months), penalty_cap_months)
    penalty = round(base_tax * (monthly_penalty_percentage / 100.0) * effective_months, 2)

    previous_dues = round(float(previous_dues or 0), 2)
    total_tax = round(base_tax - rebate + penalty + previous_dues, 2)

    return {
        "area": area,
        "rate_per_sqft": rate_per_sqft,
        "zone_factor": zone_factor,
        "usage_factor": usage_factor,
        "base_tax": base_tax,
        "rebate_percentage": rebate_percentage if early_payment else 0.0,
        "rebate": rebate,
        "monthly_penalty_percentage": monthly_penalty_percentage,
        "penalty_months": effective_months,
        "penalty": penalty,
        "previous_dues": previous_dues,
        "total_amount": total_tax,
        "early_payment": early_payment,
    }


def calculate_for_inputs(db, area: float, zone: str, usage_type: str,
                         overdue_months: int, previous_dues: float,
                         early_payment: bool) -> dict:
    """Calculator endpoint helper using current TAX_SETTINGS from the database."""
    s = get_settings(db)
    zone_factors = parse_json(s.zone_factors, {"A": 1.5, "B": 1.2, "C": 1.0, "D": 0.8})
    usage_factors = parse_json(s.usage_factors, {"Residential": 1.0, "Commercial": 1.6, "Mixed": 1.3})
    zone_factor = float(zone_factors.get(zone.upper(), 1.0))
    usage_factor = float(usage_factors.get(usage_type, 1.0))
    result = compute_tax(
        area=area,
        rate_per_sqft=s.rate_per_sqft,
        zone_factor=zone_factor,
        usage_factor=usage_factor,
        rebate_percentage=s.rebate_percentage,
        monthly_penalty_percentage=s.monthly_penalty_percentage,
        penalty_cap_months=s.penalty_cap_months,
        overdue_months=overdue_months,
        previous_dues=previous_dues,
        early_payment=early_payment,
    )
    result["zone"] = zone.upper()
    result["usage_type"] = usage_type
    result["zone_factor_source"] = zone.upper()
    return result
