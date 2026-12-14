"""Database models: USERS, PROPERTIES, TAX_RECORDS, PAYMENTS, REMINDERS, TAX_SETTINGS."""
from datetime import datetime, date
from sqlalchemy import (
    Column, Integer, String, Float, Text, DateTime, Date, ForeignKey, CheckConstraint
)
from sqlalchemy.orm import relationship
from .database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    mobile = Column(String(15), unique=True, nullable=False, index=True)
    email = Column(String(160), unique=True, nullable=False, index=True)
    password_hash = Column(String(512), nullable=False)
    role = Column(String(10), nullable=False, default="citizen")  # citizen | admin
    address = Column(String(255), default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    properties = relationship("Property", back_populates="owner", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="owner", cascade="all, delete-orphan")
    reminders = relationship("Reminder", back_populates="owner", cascade="all, delete-orphan")


class Property(Base):
    __tablename__ = "properties"

    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(String(20), unique=True, nullable=False, index=True)  # e. KA-014
    owner_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    address = Column(String(255), nullable=False)
    city = Column(String(80), nullable=False)
    zone = Column(String(30), nullable=False, index=True)  # ward / zone
    area = Column(Float, nullable=False)  # square feet
    property_type = Column(String(40), nullable=False)
    usage_type = Column(String(20), nullable=False, default="Residential")
    registration_date = Column(Date, default=date.today)
    created_at = Column(DateTime, default=datetime.utcnow)

    owner = relationship("User", back_populates="properties")
    tax_records = relationship("TaxRecord", back_populates="property", cascade="all, delete-orphan")


class TaxRecord(Base):
    __tablename__ = "tax_records"

    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id", ondelete="CASCADE"), nullable=False, index=True)
    tax_year = Column(String(9), nullable=False, index=True)  # e. 2025-26
    base_tax = Column(Float, nullable=False, default=0)
    rebate = Column(Float, nullable=False, default=0)
    penalty = Column(Float, nullable=False, default=0)
    previous_dues = Column(Float, nullable=False, default=0)
    total_amount = Column(Float, nullable=False, default=0)
    due_date = Column(Date, nullable=False)
    payment_status = Column(String(15), nullable=False, default="Pending", index=True)  # Pending | Paid | Overdue
    created_at = Column(DateTime, default=datetime.utcnow)

    property = relationship("Property", back_populates="tax_records")
    payments = relationship("Payment", back_populates="tax_record", cascade="all, delete-orphan")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    tax_record_id = Column(Integer, ForeignKey("tax_records.id", ondelete="CASCADE"), nullable=False, index=True)
    owner_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    amount = Column(Float, nullable=False)
    transaction_reference = Column(String(40), unique=True, nullable=False)
    payment_mode = Column(String(20), nullable=False)  # UPI | Debit Card | Credit Card | Net Banking
    payment_status = Column(String(15), nullable=False, default="Success")
    receipt_number = Column(String(30), unique=True, nullable=False, index=True)
    payment_date = Column(DateTime, default=datetime.utcnow)
    paid_by_due_date = Column(Integer, default=1)  # 1 = on time, 0 = late (for KPI)

    tax_record = relationship("TaxRecord", back_populates="payments")
    owner = relationship("User", back_populates="payments")


class Reminder(Base):
    __tablename__ = "reminders"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    property_id = Column(Integer, ForeignKey("properties.id", ondelete="CASCADE"), nullable=False, index=True)
    reminder_type = Column(String(30), nullable=False)  # Upcoming due | Due today | Overdue | Pending payment
    risk_level = Column(String(12), default="Low")  # Low | Medium | High
    priority = Column(String(12), default="Routine")  # Routine | Standard | Priority
    message = Column(Text, nullable=False)
    status = Column(String(15), default="Unread", index=True)  # Unread | Read | Sent
    created_at = Column(DateTime, default=datetime.utcnow)

    owner = relationship("User", back_populates="reminders")
    property = relationship("Property")


class TaxSetting(Base):
    __tablename__ = "tax_settings"

    id = Column(Integer, primary_key=True, index=True)
    rate_per_sqft = Column(Float, nullable=False, default=2.0)
    rebate_percentage = Column(Float, nullable=False, default=5.0)
    monthly_penalty_percentage = Column(Float, nullable=False, default=2.0)
    penalty_cap_months = Column(Integer, nullable=False, default=24)
    zone_factors = Column(Text, nullable=False, default='{"A": 1.5, "B": 1.2, "C": 1.0, "D": 0.8}')  # JSON
    usage_factors = Column(Text, nullable=False, default='{"Residential": 1.0, "Commercial": 1.6, "Mixed": 1.3}')  # JSON
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ContactMessage(Base):
    __tablename__ = "contact_messages"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(160), nullable=False)
    subject = Column(String(200), default="")
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
