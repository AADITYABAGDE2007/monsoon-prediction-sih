# Monsoon Mitra (SIH26086)
## Hyperlocal Monsoon Onset & Break Prediction System (Block & Village Scale)

A unified, role-aware Hyperlocal Monsoon Intelligence Platform built with **FastAPI**, **React 19**, **XGBoost**, **Isotonic Calibration**, **Live SHAP Explainability**, and **Open-Meteo / MET Norway** atmospheric feeds.

Live Frontend: https://monsoonmitra-frontend.onrender.com/  
Live Backend API: https://monsoonmitra-backend.onrender.com/docs

---

## Two Experiences, One Centralized Backend

1. **Farmer Experience (EN / HI)**
   - Home Dashboard with live weather & daily irrigation/sowing guidance
   - Administrative Location Selection (`State → District → Block → Village/Panchayat`)
   - Dedicated **Monsoon Onset** outlook (4-day forecast proxy, 7-day & 14-day calibrated XGBoost)
   - **Rainfall Forecast** (daily/weekly outlook vs reference normal)
   - **Monsoon Break** & dry-spell analysis (break probability, dry run duration, rainfall deficit)
   - Weather-aware **6 × 6 Farming Advisory** with browser Voice TTS & WhatsApp share
   - DB-backed **Alerts & Preferences** with daily duplicate suppression (optional Twilio SMS)
   - Canvas-accelerated **Hyperlocal Block Map** (real 2025 calibrated snapshots)

2. **Researcher / Government Monitoring Console (RBAC Protected)**
   - Spatial Monsoon Overview & paginated Block Explorer
   - Verified 2024 Hold-Out **Model Performance** (`ROC-AUC`, `PR-AUC`, `Brier`, `Precision`, `Recall`, `F1`, `Accuracy`)
   - Calibration-domain & prediction uncertainty monitoring across snapshots
   - Global & real-time local **SHAP TreeExplainer** attribution
   - **Data Coverage & Quality Audit** (including transparent `block_id` alignment findings)
   - Security & operational **Audit Trail**

---

## Architecture & Audit Documentation

- [docs/PROJECT_AUDIT.md](docs/PROJECT_AUDIT.md)
- [docs/SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md)
- [docs/TECHNICAL_ARCHITECTURE.md](docs/TECHNICAL_ARCHITECTURE.md)
- [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md)
- [docs/API_DESIGN.md](docs/API_DESIGN.md)
- [docs/SECURITY_DESIGN.md](docs/SECURITY_DESIGN.md)
- [docs/IMPLEMENTATION_ROADMAP.md](docs/IMPLEMENTATION_ROADMAP.md)

---

## Security Highlights

- Direct **`bcrypt` (cost 12)** password hashing for Farmer & Researcher accounts
- Short-lived JWT access tokens (`60 min`) + rotating SHA-256-hashed **refresh tokens** (`14 days`) with revocation on logout
- Server-enforced **RBAC** (`farmer`, `researcher`, `admin`) on monitoring, audit, SMS trigger, and batch inference endpoints
- Explicit `CORS_ORIGINS`, security headers (FastAPI + Nginx + Render), sliding-window rate limiting, strict Pydantic validation, generic error handler, and sanitized audit logs
- Demo OTP strictly gated behind `ENABLE_DEMO_OTP` and server-validated code (never accepts arbitrary inputs)

---

## Local Development

Copy environment templates (never commit real `.env` files):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### 1. Backend
```bash
cd backend
.venv\Scripts\activate
python -m uvicorn app.main:app --reload --port 8000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

### 3. Run Tests & Build
```bash
# Backend unit, DB, auth, RBAC, security & ML tests
backend\.venv\Scripts\python.exe backend\tests\test_suite.py

# Frontend strict TypeScript check + production build
cd frontend && npm run build
```

---

## Production Render Environment Variables

- `APP_ENV=production`
- `DATABASE_URL` (PostgreSQL connection URL)
- `JWT_SECRET` (random 32+ char secret)
- `CORS_ORIGINS=https://monsoonmitra-frontend.onrender.com`
- `ENABLE_DEMO_OTP=false` (recommended once SMS OTP provider is integrated)
- Optional: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`
