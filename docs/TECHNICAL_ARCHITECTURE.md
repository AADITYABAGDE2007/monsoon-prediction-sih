# Monsoon Mitra — Technical Architecture

## 1. Technology Stack (Preserved & Hardened)

| Layer | Technology | Notes |
|---|---|---|
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4 | Single SPA with route-level `React.lazy` code splitting |
| **Charts** | Recharts 3 | Accessible, light-theme meteorological charts |
| **Maps** | Leaflet / React-Leaflet (`preferCanvas={true}`) + CARTO Light Positron | Renders 1,631+ block nodes smoothly on mobile & desktop |
| **Backend** | Python 3.13, FastAPI, Pydantic v2 | Modular routers, versioned under `/api/v1` + legacy `/api` aliases |
| **Database** | SQLAlchemy 2.0 (PostgreSQL/PostGIS in prod, SQLite fallback in dev/tests) | Idempotent schema bootstrap + normalized relational models |
| **Security** | Direct `bcrypt` (cost 12), PyJWT (HS256 access + refresh tokens), DB token revocation, custom rate limiter, security headers middleware | Zero hardcoded secret defaults in production |
| **ML Inference** | XGBoost 3.4, NumPy, Pandas, PyArrow, JSON Isotonic Calibrators | Exact 34-feature contract verified on startup |
| **External Weather** | Open-Meteo Forecast + ERA5 Archive, MET Norway Locationforecast failover | Cached in-memory with TTL (15m live, 24h archive) |
| **Deployment** | Render (Python Web Service + Static Site) & Docker Compose | Single uvicorn worker for 512 MB RAM safety |

---

## 2. Backend Module Layout

```text
backend/app/
  config.py                 # Env-driven strict settings (secrets, CORS, flags)
  database.py               # SQLAlchemy engine (Postgres pool / SQLite safe args)
  models.py                 # Normalized ORM models (18 tables)
  security.py               # Password hashing, JWT access/refresh, RBAC deps, rate limiter, audit logger
  main.py                   # Lifespan bootstrap, security middleware, CORS, error handler, routers
  schemas.py                # Pydantic request/response validation schemas
  calibration.py            # Isotonic interpolation utility
  risk.py                   # Operational risk categorization helper
  services/
    db_bootstrap.py         # Idempotent schema creation + role/location/model-registry seeding
    model_service.py        # Singleton frozen XGBoost + calibrator loader & batch predictor
    weather_sync.py         # Open-Meteo + MET Norway failover + ERA5 archive + TTL cache
    live_inference.py       # 34-feature builder, uncertainty metadata, onset 4d/7d/14d & break outputs
    advisory_engine.py      # Dynamic 6x6 bilingual crop advisory engine
    research_service.py     # Spatial aggregations, model registry metrics, SHAP csv, data quality audit
    notification_service.py # Preference-aware, deduplicated in-app & optional Twilio SMS dispatcher
  routes/
    health.py               # /health, /ready, /api/v1/health
    auth.py                 # Register, login (password), refresh, logout, /me, demo OTP (env-gated)
    model_info.py           # /model-info, /api/v1/models/info
    forecast.py             # /predict, /predict/batch (RBAC researcher/admin for batch)
    production.py           # /api/production/* (summary, blocks, block detail, geojson)
    explainability.py       # Live native XGBoost TreeExplainer SHAP
    alerts.py               # Subscribe, preferences, acknowledge, researcher/admin trigger
    monsoonmitra.py         # Core unified farmer/public APIs (locations, dashboard, forecast, onset, break, advisory, history, climate-signals, map)
    research.py             # RBAC-protected Researcher/Admin analytics, evaluations, coverage & audit logs
```

---

## 3. Frontend Architecture

```text
frontend/src/
  index.css                 # Design tokens (#174B37, #EAF4ED, #3478B9, #E5A33D, #F7F9F6)
  context/AppContext.tsx    # Auth session (access/refresh), role, language (en/hi), selected location
  services/api.ts           # Axios instance with Bearer auth, silent refresh, typed API helpers
  components/
    auth/ProtectedRoute.tsx # Route guard with optional allowedRoles enforcement
    layout/TopNavbar.tsx    # Minimal header with experience switcher, location chip, lang toggle, alerts, profile
    layout/AppSidebar.tsx   # Role-aware navigation (Farmer Workspace / Researcher Console)
    layout/Footer.tsx       # Clean compact footer with transparent attribution
    ui/                     # Reusable StatCard, SectionHeader, StatusBadge, StatePanel (loading/empty/error)
  pages/
    LandingPage.tsx         # Product-grade public entry explaining problem, workflow, live preview & dual portals
    auth/Login.tsx          # Password login (Farmer & Researcher) + optional gated Demo OTP
    auth/Register.tsx       # Role-aware registration (Farmer or Researcher) with exact block selection
    Dashboard.tsx           # Farmer Home Dashboard (location, live weather, onset/rain/break summary, advisory, alerts)
    LocationSelection.tsx   # State → District → Block → Panchayat hierarchy + search
    OnsetPage.tsx           # Dedicated Monsoon Onset outlook (4d forecast proxy, 7d & 14d calibrated ML, uncertainty)
    ForecastPage.tsx        # Dedicated Rainfall Forecast (daily/weekly, historical comparison, anomaly)
    BreakPage.tsx           # Dedicated Monsoon Break / Dry-Spell analysis (duration, deficit, probability)
    CropAdvisoryPage.tsx    # 6×6 dynamic crop advisory with Hindi voice TTS & WhatsApp share
    AlertsCenter.tsx        # In-app notifications, preferences, duplicate suppression status, optional SMS
    HyperlocalMap.tsx       # Interactive Leaflet/CARTO map with layers, search, filters, block drawer
    HistoricalAnalysis.tsx  # 10-year ERA5 monsoon series per exact block coordinates
    ClimateSignalsPage.tsx  # Live OLR proxy + labeled ENSO/IOD/MJO reference indices
    Explainability.tsx      # Real-time SHAP local attribution
    MethodologyPage.tsx     # Scientific transparency, calibration & 2024 hold-out metrics
    SettingsPage.tsx        # Language, notification preferences, account security, gateway status
    researcher/
      ResearchOverview.tsx  # Executive monitoring overview, spatial KPIs, data quality & audit summary
      ModelPerformance.tsx  # 2024 hold-out metrics, calibration warnings, reliability notes, global SHAP chart
      DataQualityPage.tsx   # Explicit coverage counts, dataset misalignment audit, live upstream health
```

---

## 4. Performance Optimizations

- **Frontend:** Route-level `React.lazy` + `Suspense` splitting; `preferCanvas={true}` on Leaflet for smooth rendering of 1,631+ markers; reusable memoized charts.
- **Backend:** Model artifacts loaded once in lifespan; TTL caching for live weather (15 min) and ERA5 archive (24 h); column-projected parquet reads to stay well under Render's 512 MB RAM cap; indexed database lookups.
- **Startup Safety:** Idempotent DB seeding populates roles, 1,646 locations, and 4 model-version registry rows without destroying existing records.
