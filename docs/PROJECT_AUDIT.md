# Monsoon Mitra (SIH26086) — Complete Project Audit

**Audit Date:** 2026-12-28  
**Repository:** `https://github.com/AADITYABAGDE2007/monsoon-prediction-sih`  
**Live Frontend:** `https://monsoonmitra-frontend.onrender.com/`  
**Live Backend:** `https://monsoonmitra-backend.onrender.com/`

---

## 1. Executive Summary

Monsoon Mitra already contains valuable, verified ML artifacts (4 frozen XGBoost boosters trained on 2009–2021, isotonic calibrators fitted on 2022, thresholds selected on 2023, hold-out metrics evaluated on 2024, 863k-row block-level production forecast parquet for Jun–Sep 2025, and simplified GeoJSON polygons for 7,081 blocks). However, the application layer had critical gaps across **security**, **data integrity**, **role separation**, **database usage**, and **UX polish**.

---

## 2. Inventory & Status Assessment

| Area | Path(s) | Status | Audit Finding |
|---|---|---|---|
| **ML Models (Frozen)** | `backend/models/*.json` | **Retain** | 4 XGBoost models (`onset_7d`, `onset_14d`, `break_7d`, `break_14d`) matching exact 34-feature contract. |
| **Probability Calibrators** | `backend/calibrators_final/*.json` | **Retain** | Piecewise isotonic calibrators fitted on 2022; preserved unchanged. |
| **Model Registry** | `backend/models/final_model_registry.json` | **Retain** | Verified 2024 hold-out metrics (ROC-AUC 0.872–0.915, Brier 0.008–0.060). |
| **Production Forecast Artifacts** | `backend/forecast/risk/*.parquet`, `backend/forecast/reports/*` | **Retain** | 863,882 rows (122 dates × 7,081 blocks). **Important:** `2025-09-30` (end of monsoon) is all `0.0` (`ZERO_REGION` calibration warning); peak variation dates are `2025-06-21` (onset) and `2025-06-27` (break). |
| **Geospatial Boundaries** | `backend/forecast/geojson/block_forecast_map_simplified_2025-09-30.geojson` | **Retain (Caveat)** | 34.9 MB simplified polygons for 7,081 blocks. Too heavy to send raw on every page load; must remain compact/filtered or backed by PostGIS/centroids. |
| **Training Scripts & Notebooks** | `scripts/`, `notebooks/` | **Missing** | Both directories exist but are empty in this checkout; frozen model artifacts are present, so training scripts cannot be re-run without restoring them. |
| **Location Datasets** | `backend/app/clean_locations.json`, `backend/data/block_mapping.json`, `backend/data/states_districts.json` | **Misaligned (Refactor)** | **Critical data integrity defect discovered:** `BLK_00001` refers to *Anantapur, AP* in `clean_locations.json` (1,646 rows, 36 states/UTs, 188 districts), *Chhindwara Nagar, MP* in `block_mapping.json` (7,081 blocks, 35 states, 722 districts), and a polygon at `(74.89°E, 16.77°N)` in the simplified GeoJSON! Documented honestly and exposed in Researcher Data Quality monitoring. |
| **Live Weather Ingestion** | `backend/app/services/weather_sync.py` | **Retain & Upgrade** | Open-Meteo primary + MET Norway failover + 15-min TTL cache + 10-year ERA5 archive (2016–2025). Needs clear `data_availability` and uncertainty metadata. |
| **Live ML Inference** | `backend/app/services/live_inference.py` | **Retain & Harden** | Runs frozen XGBoost models on live 34-feature vectors. Must clearly flag static teleconnection baselines (`oni`, `dmi`, `RMM1/2`) and surface `onset_4d` honestly as a forecast-window proxy (not a trained model). |
| **Database Layer** | `backend/app/database.py`, `backend/app/models.py` | **Incomplete (Rebuild)** | Only 3 tables existed (`locations`, `users`, `alert_subscriptions`), `create_all()` was never called at startup, no roles, no refresh tokens, no forecasts/predictions/evaluations/audit logs, no migrations. |
| **Authentication & RBAC** | `backend/app/routes/auth.py` | **Critical Vulnerabilities (Rebuild)** | Hardcoded fallback `JWT_SECRET`, `verify-otp` accepted any 4+ char string, no password hashing (Argon2id/bcrypt), no refresh tokens, no revocation, no brute-force rate limiting, no `farmer`/`researcher`/`admin` RBAC. |
| **CORS & Security Headers** | `backend/app/main.py`, `frontend/nginx.conf` | **Broken (Fix)** | `allow_origins=["*"]` ignored `CORS_ORIGINS`; zero HTTP security headers; no rate limiting; no safe global exception handler; `POST /api/alerts/trigger` and `/acknowledge` had zero auth. |
| **Alerts System** | `backend/app/routes/alerts.py` | **Partial (Refactor)** | Used flat `subscribers.json` file, no phone validation, no preference model, no duplicate alert suppression, unprotected trigger route. |
| **SHAP Explainability** | `backend/app/routes/explainability.py`, `frontend/public/data/*.csv` | **Retain & Expose** | Fixed earlier Render OOM (245 MB parquet replaced with live TreeExplainer). `combined_shap_importance.csv` shows `monsoon_day` (5.60) and `day_of_year` (2.83) dominate global importance — surfaced transparently in Researcher view. |
| **Frontend UI** | `frontend/src/*` | **Redesign Required** | Had only a single Farmer-oriented layout using cobalt blue theme; lacked the dedicated **Researcher / Government / Meteorological Monitoring Experience** and the requested **Forest Green (`#174B37`) / Natural Mint (`#EAF4ED`) / Rain Blue (`#3478B9`) / Warm Amber (`#E5A33D`) / Soft Off-white (`#F7F9F6`)** design system. |
| **Frontend Code Splitting** | `frontend/src/App.tsx` | **Missing** | Bundle exceeded 1 MB in a single chunk; route-level `React.lazy` needed. |
| **Automated Tests** | `backend/test_*.py` | **Missing** | Only manual latency scripts (`test_perf.py`, `test_batch_perf.py`) existed; zero unit, API, auth, RBAC, ML, or frontend test suites. |
| **Deployment Config** | `render.yaml`, `backend/Dockerfile`, `docker-compose.yml` | **Harden** | `backend/Dockerfile` ran 4 Gunicorn workers (OOM risk on 512 MB free tier), no `backend/.env.example` or `frontend/.env.example`, no healthcheck directive in Dockerfile. |

---

## 3. Summary of Key Decisions

- **Retain:** Frozen XGBoost models, isotonic calibrators, model registry, parquet snapshots, `map_snapshots.json`, Open-Meteo + MET Norway failover, live SHAP TreeExplainer, bilingual EN/HI advisory engine.
- **Refactor:** `backend/app/config.py`, `database.py`, `models.py`, `main.py`, `routes/auth.py`, `routes/alerts.py`, `routes/monsoonmitra.py`, `routes/production.py`, `routes/explainability.py`, `services/live_inference.py`, `services/weather_sync.py`.
- **Add:** Versioned `/api/v1` API layer (while keeping existing `/api/*` paths backwards compatible!), normalized relational DB schema with safe idempotent table creation & seeding, RBAC (`farmer`, `researcher`, `admin`), secure auth (direct `bcrypt` cost-12 password hashing, JWT access + rotating refresh tokens, demo OTP properly gated behind env flag), rate limiting, security headers, audit logging, notification preferences & deduplication, complete Farmer & Researcher dashboards, route-level code splitting, backend & ML automated test suite, `.env.example` files.
- **Never Do:** Never commit `.env`, never delete model checkpoints or datasets, never fabricate forecasts when APIs fail, never silently hide calibration warnings or dataset misalignment.
