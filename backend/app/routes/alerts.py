import os
from typing import Optional

import pandas as pd
from fastapi import APIRouter, HTTPException, BackgroundTasks, Depends, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from twilio.rest import Client

from ..config import settings
from ..database import get_db
from ..models import AlertSubscription, User
from ..security import (
    normalize_phone,
    sanitize_safe_id,
    require_roles,
    get_current_user,
    get_client_ip,
    record_audit_log,
)
from ..services.notification_service import get_or_create_preferences

router = APIRouter()


class Subscriber(BaseModel):
    phone_number: str = Field(..., min_length=10, max_length=20)
    block_id: str = Field(..., min_length=3, max_length=50)
    name: Optional[str] = Field("Farmer", max_length=120)
    language: Optional[str] = Field("en", pattern="^(en|hi)$")


class TriggerRequest(BaseModel):
    date: str = Field("2025-06-27", pattern=r"^\d{4}-\d{2}-\d{2}$")


class PreferencesUpdateRequest(BaseModel):
    in_app_enabled: Optional[bool] = None
    sms_enabled: Optional[bool] = None
    onset_alerts: Optional[bool] = None
    heavy_rain_alerts: Optional[bool] = None
    break_alerts: Optional[bool] = None
    thermal_alerts: Optional[bool] = None
    preferred_language: Optional[str] = Field(None, pattern="^(en|hi)$")


@router.post("/subscribe")
def subscribe(sub: Subscriber, request: Request, db: Session = Depends(get_db)):
    phone = normalize_phone(sub.phone_number)
    block_id = sanitize_safe_id(sub.block_id, "block_id")

    existing = (
        db.query(AlertSubscription)
        .filter(AlertSubscription.phone == phone, AlertSubscription.block_id == block_id)
        .first()
    )
    if existing:
        existing.is_active = True
        existing.language = sub.language or existing.language
        db.commit()
        return {"status": "ok", "message": "Already subscribed to alerts for this block.", "duplicate": True}

    db.add(
        AlertSubscription(
            phone=phone,
            block_id=block_id,
            name=(sub.name or "Farmer").strip()[:120],
            language=sub.language or "en",
            is_active=True,
        )
    )
    db.commit()
    record_audit_log(
        db,
        action="alerts.subscribe",
        status_value="success",
        resource=f"block:{block_id}",
        ip_address=get_client_ip(request),
    )
    return {"status": "ok", "message": "Successfully subscribed to block weather alerts.", "duplicate": False}


@router.get("/preferences")
def read_preferences(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    pref = get_or_create_preferences(db, user.id)
    return {
        "in_app_enabled": pref.in_app_enabled,
        "sms_enabled": pref.sms_enabled,
        "onset_alerts": pref.onset_alerts,
        "heavy_rain_alerts": pref.heavy_rain_alerts,
        "break_alerts": pref.break_alerts,
        "thermal_alerts": pref.thermal_alerts,
        "preferred_language": pref.preferred_language,
        "twilio_configured": settings.twilio_configured,
    }


@router.put("/preferences")
def update_preferences(
    body: PreferencesUpdateRequest,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    pref = get_or_create_preferences(db, user.id)
    for field in [
        "in_app_enabled",
        "sms_enabled",
        "onset_alerts",
        "heavy_rain_alerts",
        "break_alerts",
        "thermal_alerts",
        "preferred_language",
    ]:
        val = getattr(body, field)
        if val is not None:
            setattr(pref, field, val)
    db.commit()
    db.refresh(pref)
    record_audit_log(
        db,
        action="alerts.preferences_update",
        status_value="success",
        actor_user_id=user.id,
        ip_address=get_client_ip(request),
    )
    return {
        "status": "success",
        "in_app_enabled": pref.in_app_enabled,
        "sms_enabled": pref.sms_enabled,
        "onset_alerts": pref.onset_alerts,
        "heavy_rain_alerts": pref.heavy_rain_alerts,
        "break_alerts": pref.break_alerts,
        "thermal_alerts": pref.thermal_alerts,
        "preferred_language": pref.preferred_language,
    }


def _get_production_df(target_date: str):
    base_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
    parquet_path = os.path.join(base_dir, "forecast", "risk", "risk_alert_forecast_2025-09-30.parquet")
    if not os.path.exists(parquet_path):
        return None
    df = pd.read_parquet(parquet_path, columns=["date", "block_id", "alert_level", "advisory_action"])
    df["date"] = df["date"].astype(str)
    return df[df["date"].str.startswith(target_date)]


def send_twilio_sms(phone: str, message_body: str) -> bool:
    if not settings.twilio_configured:
        return False
    try:
        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        client.messages.create(body=message_body, from_=settings.TWILIO_FROM_NUMBER, to=phone)
        return True
    except Exception as e:
        print(f"[alerts] Twilio send failed: {type(e).__name__}")
        return False


@router.post("/trigger")
def trigger_alerts(
    req: TriggerRequest,
    request: Request,
    background_tasks: BackgroundTasks,
    actor: User = Depends(require_roles("researcher", "admin")),
    db: Session = Depends(get_db),
):
    if not settings.twilio_configured:
        raise HTTPException(
            status_code=503,
            detail="SMS delivery is not configured (missing TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_FROM_NUMBER).",
        )

    df = _get_production_df(req.date)
    if df is None or df.empty:
        raise HTTPException(status_code=404, detail="Production forecast not found for requested date.")

    high_risk_blocks = df[df["alert_level"].isin(["RED", "ORANGE"])]
    if high_risk_blocks.empty:
        return {"status": "ok", "message": "No high risk blocks found. No alerts sent.", "queued": 0}

    high_risk_dict = {row["block_id"]: row for _, row in high_risk_blocks.iterrows()}
    subs = db.query(AlertSubscription).filter(AlertSubscription.is_active.is_(True)).all()
    sent_count = 0

    for sub in subs:
        if sub.block_id in high_risk_dict:
            row = high_risk_dict[sub.block_id]
            alert_level = row["alert_level"]
            risk_desc = str(row.get("advisory_action", "")).replace("_", " ")
            msg = f"Monsoon Mitra Alert ({alert_level}): Block {sub.block_id}. Advisory: {risk_desc}."
            background_tasks.add_task(send_twilio_sms, sub.phone, msg)
            sent_count += 1

    record_audit_log(
        db,
        action="alerts.trigger_sms",
        status_value="success",
        actor_user_id=actor.id,
        resource=f"date:{req.date}",
        ip_address=get_client_ip(request),
        details={"queued": sent_count},
    )
    return {"status": "ok", "message": f"Alert dispatch queued for {sent_count} subscribers.", "queued": sent_count}
