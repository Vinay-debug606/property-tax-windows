"""Pydantic request/response schemas (APPLICATION LAYER validation)."""
from datetime import date, datetime
from pydantic import BaseModel, EmailStr, Field, field_validator


# ---------- Auth ----------
class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    mobile: str = Field(min_length=10, max_length=15)
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)
    confirm_password: str

    @field_validator("mobile")
    @classmethod
    def mobile_digits(cls, v: str) -> str:
        v = v.strip()
        if not v.isdigit() or not (10 <= len(v) <= 13):
            raise ValueError("Mobile number must be 10-13 digits")
        return v

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, v, info):
        if "password" in info.data and v != info.data["password"]:
            raise ValueError("Passwords do not match")
        return v


class LoginIn(BaseModel):
    identifier: str = Field(min_length=3, max_length=160)  # mobile or email
    password: str = Field(min_length=1, max_length=72)


class ProfileIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    mobile: str = Field(min_length=10, max_length=15)
    email: EmailStr
    address: str = ""


class ChangePasswordIn(BaseModel):
    current_password: str
    new_password: str = Field(min_length=6, max_length=72)


# ---------- Property ----------
class PropertyIn(BaseModel):
    address: str = Field(min_length=3, max_length=255)
    city: str = Field(min_length=2, max_length=80)
    zone: str = Field(min_length=1, max_length=30)
    area: float = Field(gt=0, le=1000000)
    property_type: str
    usage_type: str = "Residential"
    registration_date: date | None = None


class PropertyUpdateIn(PropertyIn):
    pass


# ---------- Tax ----------
class TaxCalcInput(BaseModel):
    area: float = Field(gt=0, le=1000000)
    zone: str
    usage_type: str
    overdue_months: int = Field(default=0, ge=0, le=60)
    previous_dues: float = Field(default=0, ge=0)
    early_payment: bool = True


# ---------- Payment ----------
class PaymentIn(BaseModel):
    tax_record_id: int
    payment_mode: str  # UPI | Debit Card | Credit Card | Net Banking


# ---------- Admin ----------
class TaxRecordUpdateIn(BaseModel):
    due_date: date | None = None
    payment_status: str | None = None
    previous_dues: float | None = Field(default=None, ge=0)


class SettingsIn(BaseModel):
    rate_per_sqft: float = Field(gt=0, le=1000)
    rebate_percentage: float = Field(ge=0, le=100)
    monthly_penalty_percentage: float = Field(ge=0, le=100)
    penalty_cap_months: int = Field(ge=0, le=120)
    zone_factors: dict
    usage_factors: dict


class ReminderIn(BaseModel):
    owner_id: int
    property_id: int
    reminder_type: str
    message: str


class ContactIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    subject: str = ""
    message: str = Field(min_length=5, max_length=4000)
