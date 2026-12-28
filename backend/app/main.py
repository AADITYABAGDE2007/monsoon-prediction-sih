import asyncio
import uuid
from contextlib import asynccontextmanager

from apscheduler.schedulers.background import BackgroundScheduler
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import settings
from .security import rate_limiter, get_client_ip
from .services.db_bootstrap import init_db
from .services.model_service import model_service
from .services.weather_sync import fetch_live_atmospheric_data
from .routes import (
    health,
    forecast,
    model_info,
    production,
    alerts,
    explainability,
    monsoonmitra,
    auth,
    research,
)


def scheduled_weather_sync():
    try:
        asyncio.run(fetch_live_atmospheric_data(21.90, 77.90))
    except Exception as e:
        print(f"[cron] Weather sync error: {type(e).__name__}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("[startup] Initializing database schema & seed metadata...")
    init_db()

    print("[startup] Loading frozen XGBoost models and isotonic calibrators...")
    loaded = model_service.load_artifacts()
    if not loaded:
        print("[startup] WARNING: Some model artifacts are missing.")
    else:
        print("[startup] Models loaded successfully.")

    scheduler = BackgroundScheduler()
    scheduler.add_job(scheduled_weather_sync, "interval", hours=6)
    scheduler.start()
    yield
    scheduler.shutdown(wait=False)


app = FastAPI(
    title=settings.APP_NAME,
    description="Hyperlocal Monsoon Onset & Break Prediction System (SIH26086) — Unified Farmer & Researcher Platform.",
    version=settings.APP_VERSION,
    lifespan=lifespan,
)


@app.middleware("http")
async def security_and_rate_limit_middleware(request: Request, call_next):
    path = request.url.path

    # Skip rate limit on lightweight health probes and CORS preflights
    if request.method != "OPTIONS" and path not in ("/health", "/ready", "/api/v1/health"):
        ip = get_client_ip(request)
        is_auth_sensitive = "/auth/" in path or path.endswith("/alerts/subscribe")
        limit = settings.AUTH_RATE_LIMIT_PER_MINUTE if is_auth_sensitive else settings.RATE_LIMIT_PER_MINUTE
        bucket = f"{ip}:{'auth' if is_auth_sensitive else 'api'}"
        allowed, retry_after = rate_limiter.check(bucket, limit=limit, window_seconds=60)
        if not allowed:
            return JSONResponse(
                status_code=429,
                content={"detail": "Too many requests. Please slow down and try again shortly."},
                headers={"Retry-After": str(retry_after)},
            )

    response = await call_next(request)

    # Hardened security headers
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(), camera=(), microphone=()"
    response.headers["X-XSS-Protection"] = "0"
    if settings.IS_PRODUCTION:
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response


@app.exception_handler(Exception)
async def safe_global_exception_handler(request: Request, exc: Exception):
    req_id = uuid.uuid4().hex[:10]
    print(f"[error:{req_id}] Unhandled {type(exc).__name__} on {request.method} {request.url.path}")
    return JSONResponse(
        status_code=500,
        content={
            "detail": "An unexpected server error occurred. Please try again.",
            "error_id": req_id,
        },
    )


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)

# Root & legacy compatibility routers
app.include_router(health.router, tags=["Health"])
app.include_router(model_info.router, tags=["Model Info"])
app.include_router(forecast.router, tags=["ML Inference"])
app.include_router(production.router, prefix="/api/production", tags=["Production Forecast"])
app.include_router(explainability.router, prefix="/api/production", tags=["Explainability"])
app.include_router(alerts.router, prefix="/api/alerts", tags=["Alerts"])
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(monsoonmitra.router, prefix="/api", tags=["Monsoon Mitra"])
app.include_router(research.router, prefix="/api/research", tags=["Research Monitoring"])

# Versioned /api/v1 routers (preferred contract)
app.include_router(health.router, prefix="/api/v1", tags=["v1 Health"])
app.include_router(model_info.router, prefix="/api/v1", tags=["v1 Model Info"])
app.include_router(forecast.router, prefix="/api/v1", tags=["v1 ML Inference"])
app.include_router(production.router, prefix="/api/v1/production", tags=["v1 Production"])
app.include_router(explainability.router, prefix="/api/v1/production", tags=["v1 Explainability"])
app.include_router(alerts.router, prefix="/api/v1/alerts", tags=["v1 Alerts"])
app.include_router(auth.router, prefix="/api/v1/auth", tags=["v1 Authentication"])
app.include_router(monsoonmitra.router, prefix="/api/v1", tags=["v1 Monsoon Mitra"])
app.include_router(research.router, prefix="/api/v1/research", tags=["v1 Research Monitoring"])

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
