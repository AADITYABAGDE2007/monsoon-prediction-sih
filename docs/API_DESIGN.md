# Monsoon Mitra — API Design

## 1. Versioning & Conventions

- Primary versioned prefix: **`/api/v1/*`**
- Backward-compatible legacy aliases preserved: **`/api/*`**, `/health`, `/model-info`, `/predict`, `/predict/batch`
- Standard forecast payload envelope includes:
  - `prediction` / KPIs
  - `time_window` / `horizon_days`
  - `location` (state, district, block, panchayat, coordinates, block_id)
  - `probability` (calibrated where ML-backed)
  - `uncertainty` (`calibration_status`, `note`, `band`)
  - `generated_at` (ISO-8601 UTC timestamp)
  - `model_version`
  - `data_availability` (`live` | `snapshot` | `unavailable`)
  - `data_source`

---

## 2. Authentication & Session Endpoints (`/api/v1/auth` & `/api/auth`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public (rate-limited) | Create Farmer or Researcher account (bcrypt password hash, strict validation) |
| `POST` | `/auth/login` | Public (rate-limited) | Authenticate with phone or email + password; returns access JWT + refresh JWT |
| `POST` | `/auth/refresh` | Public (refresh token) | Rotates refresh token and issues new access token |
| `POST` | `/auth/logout` | Bearer | Revokes refresh token and records audit event |
| `GET` | `/auth/me` | Bearer | Returns active user profile, role, primary location & notification preferences |
| `POST` | `/auth/send-otp` | Public (env-gated) | Prototype OTP step — active only when `ENABLE_DEMO_OTP=true` |
| `POST` | `/auth/verify-otp` | Public (env-gated) | Verifies server-issued OTP or explicit demo OTP only when enabled; never accepts arbitrary 4+ char input |

---

## 3. Farmer & Shared Forecast Endpoints (`/api/v1` & `/api`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/locations/stats` | Public | Mapped hierarchy counts (states, districts, blocks, villages) |
| `GET` | `/locations/states` | Public | Sorted states/UTs |
| `GET` | `/locations/districts?state=` | Public | Districts within state |
| `GET` | `/locations/blocks?district=` | Public | Blocks within district |
| `GET` | `/locations/panchayats?block=` | Public | Panchayats/villages with exact lat/lon |
| `GET` | `/locations/search?q=` | Public | Sanitized search (max 15 results) |
| `GET` | `/dashboard?location_id=` | Public | Aggregated farmer dashboard (live weather, onset/rain/break summary, advisory, alerts) |
| `GET` | `/weather/live?location_id=` | Public | Live Open-Meteo / MET Norway observation + 16d forecast |
| `GET` | `/onset?location_id=` | Public | Dedicated Monsoon Onset view (4d forecast proxy clearly labeled + 7d & 14d calibrated XGBoost + uncertainty) |
| `GET` | `/forecast?location_id=&days=` | Public | Daily & weekly rainfall forecast + historical normal comparison |
| `GET` | `/break?location_id=` | Public | Dedicated Monsoon Break / Dry-Spell analysis (probability, expected dry days, rainfall deficit, uncertainty) |
| `GET` | `/advisory?crop=&growth_stage=&location_id=` | Public | Dynamic 6×6 bilingual agronomic advisory tied to live weather |
| `GET` | `/history?location_id=` | Public | Real 10-year ERA5 JJAS monsoon series for exact coordinates |
| `GET` | `/climate-signals` | Public | Live Central India OLR proxy + labeled ENSO/IOD/MJO reference baselines |
| `GET` | `/alerts?location_id=` | Public | Live deduplicated threshold alerts + delivery channel status |
| `POST` | `/alerts/acknowledge` | Bearer | Mark alert acknowledged in database with user audit |
| `POST` | `/alerts/subscribe` | Public (validated) | Subscribe phone to block alerts in DB (deduplicated) |
| `GET/PUT` | `/alerts/preferences` | Bearer | Read/update authenticated user's notification preferences |
| `POST` | `/alerts/trigger` | **Researcher / Admin** | Trigger optional Twilio SMS broadcast for high-risk blocks |
| `GET` | `/map/data?date=&state=&risk=` | Public | Real calibrated snapshot nodes (zero random values) |

---

## 4. Researcher / Government Monitoring Endpoints (`/api/v1/research` — RBAC Protected)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/research/overview` | `researcher` / `admin` | Snapshot summaries, block risk distribution, upstream health, data quality alert summary |
| `GET` | `/research/model-performance` | `researcher` / `admin` | 2024 hold-out metrics (`ROC-AUC`, `PR-AUC`, `Brier`, `Precision`, `Recall`, `F1`, `Accuracy`), calibration warnings, global SHAP importance (`combined_shap_importance.csv`) |
| `GET` | `/research/spatial-blocks?date=&state=&risk=&search=&page=&page_size=` | `researcher` / `admin` | Paginated block-level forecast table with probabilities, operational risk scores, and alert levels |
| `GET` | `/research/uncertainty` | `researcher` / `admin` | Calibration-domain status breakdown (`ZERO_REGION`, `WARNING`, `NORMAL`) across snapshots & live model policy |
| `GET` | `/research/data-quality` | `researcher` / `admin` | Honest audit of coverage, missing values, upstream feed status, and `clean_locations.json` vs `block_mapping.json` vs GeoJSON `block_id` alignment |
| `GET` | `/research/audit-logs?limit=` | `admin` / `researcher` | Security & operational audit log viewer (sanitized, no secrets) |
| `POST` | `/predict` | Public (validated) | Single 34-feature calibrated XGBoost inference |
| `POST` | `/predict/batch` | `researcher` / `admin` | Batch 34-feature inference |
| `GET` | `/production/block/{block_id}/explainability?model=&location_id=` | Public | Live native XGBoost TreeExplainer SHAP values |
