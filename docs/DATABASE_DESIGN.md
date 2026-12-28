# Monsoon Mitra — Database Design

The schema runs seamlessly on **PostgreSQL (+ PostGIS optional in production)** and **SQLite (local development / automated tests)** using SQLAlchemy 2.0 ORM.

---

## 1. Entity Relationship Overview

```mermaid
erDiagram
    ROLES ||--o{ USERS : assigns
    USERS ||--o{ USER_LOCATIONS : saves
    USERS ||--o{ REFRESH_TOKENS : owns
    USERS ||--o| NOTIFICATION_PREFERENCES : configures
    USERS ||--o{ AUDIT_LOGS : generates
    STATES ||--o{ DISTRICTS : contains
    DISTRICTS ||--o{ BLOCKS : contains
    BLOCKS ||--o{ VILLAGES : contains
    BLOCKS ||--o{ WEATHER_OBSERVATIONS : records
    BLOCKS ||--o{ RAINFALL_RECORDS : records
    BLOCKS ||--o{ FORECASTS : forecasts
    BLOCKS ||--o{ ONSET_PREDICTIONS : predicts
    BLOCKS ||--o{ BREAK_PREDICTIONS : predicts
    BLOCKS ||--o{ ADVISORY_RECORDS : advises
    BLOCKS ||--o{ NOTIFICATIONS : alerts
    ML_MODEL_VERSIONS ||--o{ ONSET_PREDICTIONS : produces
    ML_MODEL_VERSIONS ||--o{ BREAK_PREDICTIONS : produces
    ML_MODEL_VERSIONS ||--o{ PREDICTION_EVALUATIONS : evaluates
```

---

## 2. Normalized Tables

1. **`roles`** — `id`, `name` (`farmer`, `researcher`, `admin`), `description`, `created_at`.
2. **`users`** — `id`, `full_name`, `email` (unique, nullable), `phone` (unique, indexed), `password_hash` (bcrypt cost-12), `role_id` (FK `roles.id`), `preferred_language` (`en`/`hi`), `location_id` (FK `locations.id` legacy compat), `is_active`, `created_at`, `updated_at`.
3. **`refresh_tokens`** — `id`, `user_id` (FK), `token_jti` (unique, indexed), `token_hash` (SHA-256), `expires_at`, `revoked_at`, `created_at`. Enables secure rotation and logout revocation.
4. **`states`** — `id`, `name` (unique, indexed), `code`.
5. **`districts`** — `id`, `state_id` (FK), `name`, unique(`state_id`, `name`).
6. **`blocks`** — `id`, `district_id` (FK), `block_code` (unique, indexed — e.g. `BLK_00001`), `name`, `latitude`, `longitude`, `elevation_m`, `source_dataset`.
7. **`villages`** — `id`, `block_id` (FK), `name`, `latitude`, `longitude`, `legacy_location_id` (unique, indexed).
8. **`locations`** *(retained for backward compatibility)* — `id`, `state`, `district`, `block`, `panchayat`, `block_id`, `lat`, `lon`.
9. **`user_locations`** — `id`, `user_id` (FK), `block_id` (FK `blocks.id`), `village_id` (FK `villages.id`), `label`, `is_primary`, `created_at`.
10. **`weather_observations`** — `id`, `block_id` (FK), `observed_at`, `temperature_c`, `humidity_pct`, `pressure_hpa`, `wind_speed_kmh`, `wind_dir_deg`, `source`, `created_at`.
11. **`rainfall_records`** — `id`, `block_id` (FK), `record_date`, `rainfall_mm`, `record_type` (`observed`/`reanalysis`/`forecast`), `source`, unique(`block_id`, `record_date`, `record_type`).
12. **`forecasts`** — `id`, `block_id` (FK), `model_version_id` (FK), `issued_at`, `horizon_days`, `expected_rain_mm`, `heavy_rain_risk`, `data_availability`, `data_source`.
13. **`onset_predictions`** — `id`, `block_id` (FK), `model_version_id` (FK), `issued_at`, `horizon_days` (4/7/14), `raw_score`, `calibrated_probability`, `threshold`, `alert_triggered`, `calibration_status`, `uncertainty_note`.
14. **`break_predictions`** — `id`, `block_id` (FK), `model_version_id` (FK), `issued_at`, `horizon_days` (7/14), `raw_score`, `calibrated_probability`, `expected_dry_days`, `expected_deficit_mm`, `calibration_status`, `uncertainty_note`.
15. **`advisory_records`** — `id`, `block_id` (FK), `crop`, `growth_stage`, `risk_level`, `language`, `summary`, `actions_json`, `avoid_json`, `model_version`, `generated_at`.
16. **`notification_preferences`** — `id`, `user_id` (FK, unique), `in_app_enabled`, `sms_enabled`, `onset_alerts`, `heavy_rain_alerts`, `break_alerts`, `thermal_alerts`, `preferred_language`, `updated_at`.
17. **`notifications`** — `id`, `user_id` (FK, nullable), `block_id` (FK, nullable), `dedup_key` (unique, indexed — prevents duplicate spam), `severity`, `category`, `title_en`, `title_hi`, `message_en`, `message_hi`, `channel`, `delivery_status`, `is_read`, `acknowledged_at`, `created_at`.
18. **`alert_subscriptions`** *(retained for backward compatibility)* — `id`, `phone`, `block_id`, `name`, `language`, `is_active`, `created_at`.
19. **`ml_model_versions`** — `id`, `model_key` (unique — e.g. `onset_7d`), `version_tag`, `base_algorithm`, `training_period`, `calibration_year`, `threshold_year`, `test_year`, `decision_threshold`, `feature_count`, `status`, `created_at`.
20. **`prediction_evaluations`** — `id`, `model_version_id` (FK), `evaluation_year`, `roc_auc`, `pr_auc`, `brier_score`, `precision`, `recall`, `f1_score`, `accuracy`, `mae_mm`, `rmse_mm`, `bias_mm`, `notes`, `evaluated_at`.
21. **`audit_logs`** — `id`, `actor_user_id` (FK, nullable), `action`, `resource`, `ip_address`, `status`, `details_json`, `created_at`. Never stores passwords, tokens, or secrets.

---

## 3. Indexing & PostGIS Strategy

- Composite B-tree indexes on `(block_id, issued_at DESC)`, `(block_id, record_date)`, `(user_id, is_read)`, `(action, created_at DESC)`.
- On PostgreSQL deployments with PostGIS installed, add `geom geometry(Point, 4326)` on `blocks` and `villages` with `GIST` indexes, and a `block_boundaries` polygon table loaded from validated LGD/Bhuvan shapefiles once `block_mapping.json` / `clean_locations.json` / GeoJSON ID misalignment is resolved.

## 4. Non-Destructive Bootstrap Policy

`services/db_bootstrap.py` runs `Base.metadata.create_all(bind=engine)` and uses idempotent `INSERT IF MISSING` logic for roles, administrative hierarchy, legacy locations, and `ml_model_versions` / `prediction_evaluations` from `final_model_registry.json`. Existing user and alert rows are never truncated or overwritten.
