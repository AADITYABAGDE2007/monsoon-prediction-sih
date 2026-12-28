from fastapi import APIRouter
from sqlalchemy import text
from ..config import settings
from ..database import engine
from ..services.model_service import model_service, FEATURES

router = APIRouter()


@router.get("/health")
def health_check():
    return {
        "status": "ok",
        "version": settings.APP_VERSION,
        "models_loaded": model_service.models_loaded,
        "feature_count": len(FEATURES),
    }


@router.get("/ready")
def readiness_check():
    db_ok = False
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False

    ready = model_service.models_loaded and db_ok
    return {
        "status": "ready" if ready else "degraded",
        "models_loaded": model_service.models_loaded,
        "database_connected": db_ok,
        "twilio_configured": settings.twilio_configured,
        "feature_count": len(FEATURES),
    }
