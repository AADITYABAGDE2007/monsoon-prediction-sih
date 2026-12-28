from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..models import User, Location, RefreshToken, NotificationPreference
from ..security import (
    hash_password,
    verify_password,
    hash_token,
    normalize_phone,
    validate_email,
    validate_password_strength,
    create_access_token,
    create_refresh_token,
    decode_token,
    get_current_user,
    get_or_create_role,
    get_role_name,
    get_client_ip,
    record_audit_log,
)

router = APIRouter()


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(..., min_length=10, max_length=20)
    email: Optional[str] = Field(None, max_length=180)
    password: str = Field(..., min_length=8, max_length=72)
    role: str = Field("farmer", pattern="^(farmer|researcher)$")
    preferred_language: str = Field("en", pattern="^(en|hi)$")
    location_id: int = 1


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=4, max_length=180)  # phone or email
    password: str = Field(..., min_length=1, max_length=72)


class RefreshRequest(BaseModel):
    refresh_token: str = Field(..., min_length=10)


class SendOtpRequest(BaseModel):
    phone: str


class VerifyOtpRequest(BaseModel):
    phone: str
    otp: str
    name: str = ""
    role: str = Field("farmer", pattern="^(farmer|researcher)$")
    location_id: int = 1


def _serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "phone": user.phone,
        "email": user.email,
        "name": user.name or "Monsoon Mitra User",
        "role": get_role_name(user),
        "preferred_language": user.preferred_language or "en",
        "location_id": user.location_id or 1,
    }


def _issue_tokens(db: Session, user: User) -> dict:
    access_token = create_access_token(user)
    refresh_token, jti, expires_at = create_refresh_token(user)
    db.add(
        RefreshToken(
            user_id=user.id,
            token_jti=jti,
            token_hash=hash_token(refresh_token),
            expires_at=expires_at,
        )
    )
    db.commit()
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "expires_in_seconds": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": _serialize_user(user),
    }


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_user(req: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    ip = get_client_ip(request)
    phone = normalize_phone(req.phone)
    email = validate_email(req.email)
    validate_password_strength(req.password)

    if db.query(User).filter(User.phone == phone).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Mobile number is already registered.")
    if email and db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email address is already registered.")

    # Public signup may only create farmer or researcher — never admin.
    safe_role_name = req.role.lower() if req.role.lower() in {"farmer", "researcher"} else "farmer"
    role = get_or_create_role(db, safe_role_name)

    valid_loc = db.query(Location.id).filter(Location.id == req.location_id).first()
    safe_loc_id = req.location_id if valid_loc else 1 if db.query(Location.id).filter(Location.id == 1).first() else None

    user = User(
        name=req.name.strip(),
        phone=phone,
        email=email,
        password_hash=hash_password(req.password),
        role_id=role.id,
        preferred_language=req.preferred_language,
        location_id=safe_loc_id,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    db.add(NotificationPreference(user_id=user.id, preferred_language=req.preferred_language))
    db.commit()

    record_audit_log(
        db,
        action="auth.register",
        status_value="success",
        actor_user_id=user.id,
        resource=f"user:{user.id}",
        ip_address=ip,
        details={"role": safe_role_name},
    )

    tokens = _issue_tokens(db, user)
    return {"status": "success", **tokens}


@router.post("/login")
def login_user(req: LoginRequest, request: Request, db: Session = Depends(get_db)):
    ip = get_client_ip(request)
    ident = req.identifier.strip()
    if "@" in ident:
        email = validate_email(ident)
        user = db.query(User).filter(User.email == email).first()
    else:
        phone = normalize_phone(ident)
        user = db.query(User).filter(User.phone == phone).first()

    if not user or not user.is_active or not verify_password(req.password, user.password_hash):
        record_audit_log(
            db,
            action="auth.login",
            status_value="failed",
            actor_user_id=user.id if user else None,
            ip_address=ip,
            details={"reason": "invalid_credentials"},
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid mobile/email or password.",
        )

    record_audit_log(
        db,
        action="auth.login",
        status_value="success",
        actor_user_id=user.id,
        resource=f"user:{user.id}",
        ip_address=ip,
    )
    tokens = _issue_tokens(db, user)
    return {"status": "success", **tokens}


@router.post("/refresh")
def refresh_session(req: RefreshRequest, request: Request, db: Session = Depends(get_db)):
    ip = get_client_ip(request)
    payload = decode_token(req.refresh_token, expected_type="refresh")
    jti = payload.get("jti")
    user_id = payload.get("user_id")
    if not jti or not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token.")

    stored = db.query(RefreshToken).filter(RefreshToken.token_jti == jti).first()
    if not stored or stored.revoked_at is not None or stored.token_hash != hash_token(req.refresh_token):
        record_audit_log(
            db,
            action="auth.refresh",
            status_value="denied",
            actor_user_id=int(user_id),
            ip_address=ip,
            details={"reason": "revoked_or_mismatch"},
        )
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token is invalid or revoked.")

    exp = stored.expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token expired.")

    user = db.query(User).filter(User.id == int(user_id), User.is_active.is_(True)).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Account unavailable.")

    # Rotate refresh token
    stored.revoked_at = datetime.now(timezone.utc)
    db.commit()

    tokens = _issue_tokens(db, user)
    return {"status": "success", **tokens}


@router.post("/logout")
def logout_user(
    request: Request,
    payload: Optional[RefreshRequest] = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ip = get_client_ip(request)
    if payload and payload.refresh_token:
        try:
            decoded = decode_token(payload.refresh_token, expected_type="refresh")
            jti = decoded.get("jti")
            if jti:
                row = db.query(RefreshToken).filter(
                    RefreshToken.token_jti == jti, RefreshToken.user_id == user.id
                ).first()
                if row and row.revoked_at is None:
                    row.revoked_at = datetime.now(timezone.utc)
                    db.commit()
        except HTTPException:
            pass
    else:
        db.query(RefreshToken).filter(
            RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None)
        ).update({"revoked_at": datetime.now(timezone.utc)})
        db.commit()

    record_audit_log(
        db,
        action="auth.logout",
        status_value="success",
        actor_user_id=user.id,
        resource=f"user:{user.id}",
        ip_address=ip,
    )
    return {"status": "success", "message": "Logged out successfully."}


@router.get("/me")
def get_me(user: User = Depends(get_current_user)):
    return {"status": "success", "user": _serialize_user(user)}


@router.post("/send-otp")
def send_otp(req: SendOtpRequest, request: Request, db: Session = Depends(get_db)):
    if not settings.ENABLE_DEMO_OTP:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="SMS OTP gateway is disabled. Please sign in with your password.",
        )
    phone = normalize_phone(req.phone)
    record_audit_log(
        db,
        action="auth.send_demo_otp",
        status_value="success",
        ip_address=get_client_ip(request),
        details={"mode": "demo_otp"},
    )
    return {
        "status": "success",
        "message": f"Prototype demo OTP mode active for {phone}. No real SMS was sent.",
        "demo_otp_enabled": True,
        "test_otp": settings.DEMO_OTP_CODE,
    }


@router.post("/verify-otp")
def verify_otp(req: VerifyOtpRequest, request: Request, db: Session = Depends(get_db)):
    ip = get_client_ip(request)
    if not settings.ENABLE_DEMO_OTP:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Demo OTP authentication is disabled on this server.",
        )

    phone = normalize_phone(req.phone)
    otp = req.otp.strip()
    allowed_demo_otps = {settings.DEMO_OTP_CODE}
    if otp not in allowed_demo_otps:
        record_audit_log(
            db,
            action="auth.verify_demo_otp",
            status_value="failed",
            ip_address=ip,
            details={"reason": "invalid_otp"},
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid OTP code.",
        )

    user = db.query(User).filter(User.phone == phone).first()
    if not user:
        safe_role = req.role.lower() if req.role.lower() in {"farmer", "researcher"} else "farmer"
        role = get_or_create_role(db, safe_role)
        valid_loc = db.query(Location.id).filter(Location.id == req.location_id).first()
        user = User(
            phone=phone,
            name=(req.name.strip() or "Kisan User")[:120],
            role_id=role.id,
            location_id=req.location_id if valid_loc else None,
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        db.add(NotificationPreference(user_id=user.id))
        db.commit()
    elif req.location_id:
        valid_loc = db.query(Location.id).filter(Location.id == req.location_id).first()
        if valid_loc:
            user.location_id = req.location_id
            db.commit()

    record_audit_log(
        db,
        action="auth.verify_demo_otp",
        status_value="success",
        actor_user_id=user.id,
        resource=f"user:{user.id}",
        ip_address=ip,
    )
    tokens = _issue_tokens(db, user)
    return {"status": "success", **tokens}
