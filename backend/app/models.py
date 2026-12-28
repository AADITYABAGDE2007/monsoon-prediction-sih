from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Boolean,
    DateTime,
    Date,
    Text,
    ForeignKey,
    UniqueConstraint,
    Index,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from .database import Base


class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(40), unique=True, index=True, nullable=False)
    description = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    users = relationship("User", back_populates="role")


class Location(Base):
    """Legacy flat location table retained for backward compatibility."""
    __tablename__ = "locations"

    id = Column(Integer, primary_key=True, index=True)
    state = Column(String(100), index=True, nullable=False)
    district = Column(String(100), index=True, nullable=False)
    block = Column(String(100), index=True, nullable=False)
    panchayat = Column(String(100), index=True, nullable=False)
    block_id = Column(String(50), index=True, nullable=False)
    lat = Column(Float, nullable=False)
    lon = Column(Float, nullable=False)


class State(Base):
    __tablename__ = "states"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), unique=True, index=True, nullable=False)
    code = Column(String(16), nullable=True)

    districts = relationship("District", back_populates="state", cascade="all, delete-orphan")


class District(Base):
    __tablename__ = "districts"
    __table_args__ = (UniqueConstraint("state_id", "name", name="uq_district_state_name"),)

    id = Column(Integer, primary_key=True, index=True)
    state_id = Column(Integer, ForeignKey("states.id"), nullable=False, index=True)
    name = Column(String(120), index=True, nullable=False)

    state = relationship("State", back_populates="districts")
    blocks = relationship("Block", back_populates="district", cascade="all, delete-orphan")


class Block(Base):
    __tablename__ = "blocks"

    id = Column(Integer, primary_key=True, index=True)
    district_id = Column(Integer, ForeignKey("districts.id"), nullable=False, index=True)
    block_code = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(140), index=True, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    elevation_m = Column(Float, nullable=True)
    source_dataset = Column(String(64), default="clean_locations.json")

    district = relationship("District", back_populates="blocks")
    villages = relationship("Village", back_populates="block", cascade="all, delete-orphan")


class Village(Base):
    __tablename__ = "villages"

    id = Column(Integer, primary_key=True, index=True)
    block_id = Column(Integer, ForeignKey("blocks.id"), nullable=False, index=True)
    name = Column(String(160), index=True, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    legacy_location_id = Column(Integer, unique=True, index=True, nullable=True)

    block = relationship("Block", back_populates="villages")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    phone = Column(String(20), unique=True, index=True, nullable=False)
    email = Column(String(180), unique=True, index=True, nullable=True)
    name = Column(String(120), nullable=True)
    password_hash = Column(String(255), nullable=True)
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=True, index=True)
    preferred_language = Column(String(8), default="en", nullable=False)
    location_id = Column(Integer, ForeignKey("locations.id"), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    role = relationship("Role", back_populates="users")
    refresh_tokens = relationship("RefreshToken", back_populates="user", cascade="all, delete-orphan")
    saved_locations = relationship("UserLocation", back_populates="user", cascade="all, delete-orphan")
    notification_preferences = relationship(
        "NotificationPreference", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )


class RefreshToken(Base):
    __tablename__ = "refresh_tokens"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    token_jti = Column(String(80), unique=True, index=True, nullable=False)
    token_hash = Column(String(128), nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    revoked_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="refresh_tokens")


class UserLocation(Base):
    __tablename__ = "user_locations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    block_id = Column(Integer, ForeignKey("blocks.id"), nullable=True, index=True)
    village_id = Column(Integer, ForeignKey("villages.id"), nullable=True)
    label = Column(String(120), nullable=True)
    is_primary = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="saved_locations")


class MLModelVersion(Base):
    __tablename__ = "ml_model_versions"

    id = Column(Integer, primary_key=True, index=True)
    model_key = Column(String(64), unique=True, index=True, nullable=False)
    version_tag = Column(String(64), nullable=False)
    base_algorithm = Column(String(64), default="XGBoost", nullable=False)
    training_period = Column(String(64), nullable=False)
    calibration_year = Column(Integer, nullable=True)
    threshold_year = Column(Integer, nullable=True)
    test_year = Column(Integer, nullable=True)
    decision_threshold = Column(Float, nullable=False)
    feature_count = Column(Integer, nullable=False, default=34)
    status = Column(String(32), default="active", nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    evaluations = relationship("PredictionEvaluation", back_populates="model_version")


class PredictionEvaluation(Base):
    __tablename__ = "prediction_evaluations"
    __table_args__ = (UniqueConstraint("model_version_id", "evaluation_year", name="uq_eval_model_year"),)

    id = Column(Integer, primary_key=True, index=True)
    model_version_id = Column(Integer, ForeignKey("ml_model_versions.id"), nullable=False, index=True)
    evaluation_year = Column(Integer, nullable=False)
    roc_auc = Column(Float, nullable=True)
    pr_auc = Column(Float, nullable=True)
    brier_score = Column(Float, nullable=True)
    precision = Column(Float, nullable=True)
    recall = Column(Float, nullable=True)
    f1_score = Column(Float, nullable=True)
    accuracy = Column(Float, nullable=True)
    mae_mm = Column(Float, nullable=True)
    rmse_mm = Column(Float, nullable=True)
    bias_mm = Column(Float, nullable=True)
    notes = Column(Text, nullable=True)
    evaluated_at = Column(DateTime(timezone=True), server_default=func.now())

    model_version = relationship("MLModelVersion", back_populates="evaluations")


class WeatherObservation(Base):
    __tablename__ = "weather_observations"
    __table_args__ = (Index("ix_weather_block_time", "block_id", "observed_at"),)

    id = Column(Integer, primary_key=True, index=True)
    block_id = Column(Integer, ForeignKey("blocks.id"), nullable=False, index=True)
    observed_at = Column(DateTime(timezone=True), nullable=False)
    temperature_c = Column(Float, nullable=True)
    humidity_pct = Column(Float, nullable=True)
    pressure_hpa = Column(Float, nullable=True)
    wind_speed_kmh = Column(Float, nullable=True)
    wind_dir_deg = Column(Float, nullable=True)
    source = Column(String(120), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class RainfallRecord(Base):
    __tablename__ = "rainfall_records"
    __table_args__ = (
        UniqueConstraint("block_id", "record_date", "record_type", name="uq_rain_block_date_type"),
        Index("ix_rain_block_date", "block_id", "record_date"),
    )

    id = Column(Integer, primary_key=True, index=True)
    block_id = Column(Integer, ForeignKey("blocks.id"), nullable=False, index=True)
    record_date = Column(Date, nullable=False)
    rainfall_mm = Column(Float, nullable=False)
    record_type = Column(String(24), nullable=False)  # observed | reanalysis | forecast
    source = Column(String(120), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Forecast(Base):
    __tablename__ = "forecasts"
    __table_args__ = (Index("ix_forecast_block_issued", "block_id", "issued_at"),)

    id = Column(Integer, primary_key=True, index=True)
    block_id = Column(Integer, ForeignKey("blocks.id"), nullable=False, index=True)
    model_version_id = Column(Integer, ForeignKey("ml_model_versions.id"), nullable=True)
    issued_at = Column(DateTime(timezone=True), server_default=func.now())
    horizon_days = Column(Integer, nullable=False)
    expected_rain_mm = Column(Float, nullable=True)
    heavy_rain_risk = Column(Float, nullable=True)
    data_availability = Column(String(24), default="live", nullable=False)
    data_source = Column(String(120), nullable=False)


class OnsetPrediction(Base):
    __tablename__ = "onset_predictions"
    __table_args__ = (Index("ix_onset_block_issued", "block_id", "issued_at"),)

    id = Column(Integer, primary_key=True, index=True)
    block_id = Column(Integer, ForeignKey("blocks.id"), nullable=False, index=True)
    model_version_id = Column(Integer, ForeignKey("ml_model_versions.id"), nullable=True)
    issued_at = Column(DateTime(timezone=True), server_default=func.now())
    horizon_days = Column(Integer, nullable=False)
    raw_score = Column(Float, nullable=True)
    calibrated_probability = Column(Float, nullable=False)
    threshold = Column(Float, nullable=True)
    alert_triggered = Column(Boolean, default=False, nullable=False)
    calibration_status = Column(String(32), default="MONITORED", nullable=False)
    uncertainty_note = Column(Text, nullable=True)


class BreakPrediction(Base):
    __tablename__ = "break_predictions"
    __table_args__ = (Index("ix_break_block_issued", "block_id", "issued_at"),)

    id = Column(Integer, primary_key=True, index=True)
    block_id = Column(Integer, ForeignKey("blocks.id"), nullable=False, index=True)
    model_version_id = Column(Integer, ForeignKey("ml_model_versions.id"), nullable=True)
    issued_at = Column(DateTime(timezone=True), server_default=func.now())
    horizon_days = Column(Integer, nullable=False)
    raw_score = Column(Float, nullable=True)
    calibrated_probability = Column(Float, nullable=False)
    expected_dry_days = Column(Integer, nullable=True)
    expected_deficit_mm = Column(Float, nullable=True)
    calibration_status = Column(String(32), default="MONITORED", nullable=False)
    uncertainty_note = Column(Text, nullable=True)


class AdvisoryRecord(Base):
    __tablename__ = "advisory_records"

    id = Column(Integer, primary_key=True, index=True)
    block_id = Column(Integer, ForeignKey("blocks.id"), nullable=False, index=True)
    crop = Column(String(64), nullable=False)
    growth_stage = Column(String(64), nullable=False)
    risk_level = Column(String(24), nullable=False)
    language = Column(String(8), default="en", nullable=False)
    summary = Column(Text, nullable=False)
    actions_json = Column(Text, nullable=False)
    avoid_json = Column(Text, nullable=False)
    model_version = Column(String(64), nullable=False)
    generated_at = Column(DateTime(timezone=True), server_default=func.now())


class NotificationPreference(Base):
    __tablename__ = "notification_preferences"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False, index=True)
    in_app_enabled = Column(Boolean, default=True, nullable=False)
    sms_enabled = Column(Boolean, default=False, nullable=False)
    onset_alerts = Column(Boolean, default=True, nullable=False)
    heavy_rain_alerts = Column(Boolean, default=True, nullable=False)
    break_alerts = Column(Boolean, default=True, nullable=False)
    thermal_alerts = Column(Boolean, default=True, nullable=False)
    preferred_language = Column(String(8), default="en", nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    user = relationship("User", back_populates="notification_preferences")


class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = (Index("ix_notif_user_read", "user_id", "is_read"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    block_id = Column(Integer, ForeignKey("blocks.id"), nullable=True, index=True)
    dedup_key = Column(String(160), unique=True, index=True, nullable=True)
    severity = Column(String(20), nullable=False)
    category = Column(String(40), nullable=False)
    title_en = Column(String(200), nullable=False)
    title_hi = Column(String(200), nullable=False)
    message_en = Column(Text, nullable=False)
    message_hi = Column(Text, nullable=False)
    channel = Column(String(24), default="in_app", nullable=False)
    delivery_status = Column(String(24), default="delivered", nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    acknowledged_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class AlertSubscription(Base):
    __tablename__ = "alert_subscriptions"
    __table_args__ = (UniqueConstraint("phone", "block_id", name="uq_sub_phone_block"),)

    id = Column(Integer, primary_key=True, index=True)
    phone = Column(String(20), index=True, nullable=False)
    block_id = Column(String(50), index=True, nullable=False)
    name = Column(String(120), default="Farmer", nullable=True)
    language = Column(String(8), default="en", nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class AuditLog(Base):
    __tablename__ = "audit_logs"
    __table_args__ = (Index("ix_audit_action_time", "action", "created_at"),)

    id = Column(Integer, primary_key=True, index=True)
    actor_user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    action = Column(String(80), nullable=False, index=True)
    resource = Column(String(160), nullable=True)
    ip_address = Column(String(64), nullable=True)
    status = Column(String(24), nullable=False, default="success")
    details_json = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
