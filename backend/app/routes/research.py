from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User, AuditLog
from ..security import require_roles
from ..services.research_service import (
    get_research_overview_payload,
    get_model_performance_payload,
    get_spatial_blocks_paginated,
    get_uncertainty_payload,
    get_data_quality_payload,
)

router = APIRouter()


@router.get("/overview")
def research_overview(
    date: str = Query("2025-06-27", pattern=r"^\d{4}-\d{2}-\d{2}$"),
    _user: User = Depends(require_roles("researcher", "admin")),
):
    return get_research_overview_payload(snapshot_date=date)


@router.get("/model-performance")
def research_model_performance(
    _user: User = Depends(require_roles("researcher", "admin")),
):
    return get_model_performance_payload()


@router.get("/spatial-blocks")
def research_spatial_blocks(
    date: str = Query("2025-06-27", pattern=r"^\d{4}-\d{2}-\d{2}$"),
    state: Optional[str] = Query(None, max_length=100),
    risk: Optional[str] = Query(None, max_length=20),
    search: Optional[str] = Query(None, max_length=80),
    page: int = Query(1, ge=1, le=500),
    page_size: int = Query(25, ge=5, le=100),
    _user: User = Depends(require_roles("researcher", "admin")),
):
    return get_spatial_blocks_paginated(
        date=date, state=state, risk=risk, search=search, page=page, page_size=page_size
    )


@router.get("/uncertainty")
def research_uncertainty(
    _user: User = Depends(require_roles("researcher", "admin")),
):
    return get_uncertainty_payload()


@router.get("/data-quality")
def research_data_quality(
    _user: User = Depends(require_roles("researcher", "admin")),
):
    return get_data_quality_payload()


@router.get("/audit-logs")
def research_audit_logs(
    limit: int = Query(30, ge=1, le=100),
    _user: User = Depends(require_roles("researcher", "admin")),
    db: Session = Depends(get_db),
):
    rows = db.query(AuditLog).order_by(AuditLog.id.desc()).limit(limit).all()
    return {
        "logs": [
            {
                "id": r.id,
                "actor_user_id": r.actor_user_id,
                "action": r.action,
                "resource": r.resource,
                "status": r.status,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ]
    }
