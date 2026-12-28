from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from ..models import Notification, NotificationPreference, Block


def get_or_create_preferences(db: Session, user_id: int) -> NotificationPreference:
    pref = db.query(NotificationPreference).filter(NotificationPreference.user_id == user_id).first()
    if pref:
        return pref
    pref = NotificationPreference(user_id=user_id)
    db.add(pref)
    db.commit()
    db.refresh(pref)
    return pref


def sync_block_notifications(
    db: Session,
    block_code: str,
    alerts_list: List[Dict[str, Any]],
    user_id: Optional[int] = None,
) -> List[Dict[str, Any]]:
    """
    Persists generated threshold alerts with duplicate suppression (`dedup_key`)
    and reflects persisted acknowledgement status from the database.
    """
    today_tag = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    blk = db.query(Block).filter(Block.block_code == block_code).first()
    blk_pk = blk.id if blk else None

    out: List[Dict[str, Any]] = []
    for alt in alerts_list:
        aid = str(alt.get("id", "ALT-GEN"))
        dedup_key = f"{aid}:{today_tag}"

        existing = db.query(Notification).filter(Notification.dedup_key == dedup_key).first()
        if not existing:
            try:
                existing = Notification(
                    user_id=user_id,
                    block_id=blk_pk,
                    dedup_key=dedup_key,
                    severity=alt.get("severity", "LOW"),
                    category=alt.get("category", "weather"),
                    title_en=alt.get("type", "Weather Alert")[:200],
                    title_hi=alt.get("type_hi", "मौसम चेतावनी")[:200],
                    message_en=alt.get("description_en", ""),
                    message_hi=alt.get("description_hi", ""),
                    channel="in_app",
                    delivery_status="delivered",
                )
                db.add(existing)
                db.commit()
                db.refresh(existing)
            except Exception:
                db.rollback()
                existing = db.query(Notification).filter(Notification.dedup_key == dedup_key).first()

        enriched = dict(alt)
        if existing and existing.acknowledged_at is not None:
            enriched["status"] = "Acknowledged"
        enriched["dedup_key"] = dedup_key
        enriched["persisted"] = existing is not None
        out.append(enriched)

    return out


def acknowledge_notification(db: Session, alert_id: str) -> bool:
    today_tag = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    candidates = [alert_id, f"{alert_id}:{today_tag}"]
    row = (
        db.query(Notification)
        .filter((Notification.dedup_key.in_(candidates)) | (Notification.dedup_key.like(f"{alert_id}:%")))
        .order_by(Notification.id.desc())
        .first()
    )
    if not row:
        return False
    row.is_read = True
    row.acknowledged_at = datetime.now(timezone.utc)
    db.commit()
    return True
