"""Authentication routes: registration, login, profile, password change."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User
from ..schemas import RegisterIn, LoginIn, ProfileIn, ChangePasswordIn
from ..security import (
    hash_password, verify_password, create_access_token,
    get_current_user, require_citizen,
)

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register")
def register(data: RegisterIn, db: Session = Depends(get_db)):
    """Citizen registration with duplicate-account prevention."""
    exists = db.query(User).filter(
        (User.email == data.email.lower()) | (User.mobile == data.mobile)
    ).first()
    if exists:
        field = "email" if exists.email == data.email.lower() else "mobile number"
        raise HTTPException(status_code=409, detail=f"An account with this {field} already exists")

    user = User(
        name=data.name.strip(),
        mobile=data.mobile,
        email=data.email.lower(),
        password_hash=hash_password(data.password),
        role="citizen",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, user.role)
    return {
        "message": "Registration successful",
        "token": token,
        "user": {"id": user.id, "name": user.name, "role": user.role,
                 "email": user.email, "mobile": user.mobile},
    }


@router.post("/login")
def login(data: LoginIn, db: Session = Depends(get_db)):
    """Login with mobile number or email."""
    ident = data.identifier.strip().lower()
    user = db.query(User).filter(
        (User.email == ident) | (User.mobile == data.identifier.strip())
    ).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials. Please check and try again.")
    token = create_access_token(user.id, user.role)
    return {
        "message": "Login successful",
        "token": token,
        "user": {"id": user.id, "name": user.name, "role": user.role,
                 "email": user.email, "mobile": user.mobile},
    }


@router.get("/me")
def me(user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    u = db.get(User, user["user_id"])
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    return {"id": u.id, "name": u.name, "mobile": u.mobile, "email": u.email,
            "role": u.role, "address": u.address or "", "created_at": u.created_at}


@router.put("/profile")
def update_profile(data: ProfileIn, user: dict = Depends(require_citizen),
                   db: Session = Depends(get_db)):
    u = db.get(User, user["user_id"])
    dup = db.query(User).filter(
        ((User.email == data.email.lower()) | (User.mobile == data.mobile)) & (User.id != u.id)
    ).first()
    if dup:
        raise HTTPException(status_code=409, detail="Mobile or email already in use by another account")
    u.name = data.name.strip()
    u.mobile = data.mobile
    u.email = data.email.lower()
    u.address = data.address
    db.commit()
    return {"message": "Profile updated successfully"}


@router.post("/change-password")
def change_password(data: ChangePasswordIn, user: dict = Depends(require_citizen),
                    db: Session = Depends(get_db)):
    u = db.get(User, user["user_id"])
    if not verify_password(data.current_password, u.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    u.password_hash = hash_password(data.new_password)
    db.commit()
    return {"message": "Password changed successfully"}
