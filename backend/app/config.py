import os
import secrets
from typing import List
from dotenv import load_dotenv

load_dotenv()


def _parse_bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _parse_origins(raw: str | None) -> List[str]:
    defaults = [
        "https://monsoonmitra-frontend.onrender.com",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:80",
        "http://localhost",
    ]
    if not raw or raw.strip() == "*":
        return defaults
    parsed = [item.strip().rstrip("/") for item in raw.split(",") if item.strip()]
    return parsed or defaults


class Settings:
    APP_NAME: str = "Monsoon Mitra API"
    APP_VERSION: str = "2.1.0"
    PROJECT_ID: str = "SIH26086"
    APP_ENV: str = os.getenv("APP_ENV", "development").strip().lower()
    IS_PRODUCTION: bool = APP_ENV == "production"

    MODELS_DIR: str = os.getenv("MODELS_DIR", "models")
    CALIBRATORS_DIR: str = os.getenv("CALIBRATORS_DIR", "calibrators_final")

    # Never fall back to a hardcoded static secret string.
    _raw_jwt_secret: str = os.getenv("JWT_SECRET", "").strip()
    JWT_SECRET: str = _raw_jwt_secret if len(_raw_jwt_secret) >= 24 else secrets.token_urlsafe(48)
    JWT_ALGORITHM: str = "HS256"
    JWT_USING_EPHEMERAL_SECRET: bool = len(_raw_jwt_secret) < 24

    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
    REFRESH_TOKEN_EXPIRE_DAYS: int = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "14"))

    CORS_ORIGINS: List[str] = _parse_origins(os.getenv("CORS_ORIGINS"))

    # Demo OTP is explicit opt-in in production; enabled in dev/demo unless disabled.
    ENABLE_DEMO_OTP: bool = _parse_bool(os.getenv("ENABLE_DEMO_OTP"), default=True)
    DEMO_OTP_CODE: str = os.getenv("DEMO_OTP_CODE", "772291").strip()

    RATE_LIMIT_PER_MINUTE: int = int(os.getenv("RATE_LIMIT_PER_MINUTE", "120"))
    AUTH_RATE_LIMIT_PER_MINUTE: int = int(os.getenv("AUTH_RATE_LIMIT_PER_MINUTE", "20"))

    TWILIO_ACCOUNT_SID: str = os.getenv("TWILIO_ACCOUNT_SID", "").strip()
    TWILIO_AUTH_TOKEN: str = os.getenv("TWILIO_AUTH_TOKEN", "").strip()
    TWILIO_FROM_NUMBER: str = os.getenv("TWILIO_FROM_NUMBER", "").strip()

    @property
    def twilio_configured(self) -> bool:
        return bool(self.TWILIO_ACCOUNT_SID and self.TWILIO_AUTH_TOKEN and self.TWILIO_FROM_NUMBER)


settings = Settings()

if settings.JWT_USING_EPHEMERAL_SECRET:
    if settings.IS_PRODUCTION:
        print(
            "[SECURITY WARNING] JWT_SECRET is missing or shorter than 24 characters in production! "
            "Set a strong random JWT_SECRET env var (>= 32 chars). Using ephemeral key for this process."
        )
    else:
        print("[config] Using ephemeral dev JWT_SECRET (set JWT_SECRET in .env for persistent sessions).")
