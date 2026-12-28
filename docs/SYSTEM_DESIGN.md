# Monsoon Mitra — System Design

## 1. Architectural Vision

Monsoon Mitra is a single centralized Hyperlocal Monsoon Intelligence Platform serving **two distinct experiences** from one FastAPI backend, one normalized database, and one frozen-artifact ML inference layer:

- **Farmer Experience (`/farmer/*` & primary workspace):** Simple, bilingual (English / Hindi), decision-first interface answering *when monsoon arrives*, *how much rain is expected*, *when dry spells may occur*, and *what sowing/irrigation action to take*.
- **Researcher / Government / Meteorological Experience (`/researcher/*`):** Analytical monitoring console providing spatial block intelligence, rainfall distribution maps, onset & break diagnostics, historical comparisons, 2024 hold-out model evaluation & calibration warnings, real-time SHAP attribution, prediction uncertainty, and data-coverage/quality audits.

---

## 2. Layered System Architecture

```mermaid
flowchart TD
    subgraph UI["User Interfaces (Single React + Vite SPA)"]
        F["Farmer Experience (EN/HI, Mobile-First)"]
        R["Researcher / MoES-Style Monitoring Console"]
        PUB["Public Landing & Auth (Role-Aware)"]
    end

    subgraph APP["Application Layer (FastAPI — Modular Monolith)"]
        MW["Security Headers + Trusted CORS + Rate Limiter + Error Sanitizer"]
        AUTH["Auth & RBAC (bcrypt + JWT Access/Refresh + Audit Log)"]
        LOC["Location Hierarchy & Geo Search"]
        FC["Forecast, Onset (4d proxy/7d/14d) & Break Orchestrator"]
        ADV["Agronomic Advisory Engine (Rule-Based 6x6 Matrix)"]
        ALT["Alerts, Preferences & Deduplicated Notifications"]
        RES["Research Analytics, Model Eval & Data Quality"]
    end

    subgraph PRED["Prediction Layer (Frozen Artifacts + Live Inputs)"]
        WS["Weather Sync (Open-Meteo -> MET Norway -> Honest Fallback)"]
        FE["34-Feature Contract Builder"]
        XGB["4 Frozen XGBoost Boosters (onset_7d/14d, break_7d/14d)"]
        CAL["Isotonic Probability Calibrators + Uncertainty Flags"]
        SHAP["Live Native TreeExplainer SHAP"]
    end

    subgraph DATA["Data Layer"]
        DB["PostgreSQL (+PostGIS Ready) / SQLite Dev Fallback"]
        ART["Frozen Artifacts: models/, calibrators_final/, forecast/"]
        ERA["Open-Meteo ERA5 Reanalysis Archive (2016–2025)"]
    end

    UI --> MW --> AUTH & LOC & FC & ADV & ALT & RES
    FC & ADV & ALT & RES --> WS --> FE --> XGB --> CAL --> SHAP
    AUTH & LOC & ALT & RES --> DB
    XGB & CAL & RES --> ART
    FC & RES --> ERA
```

---

## 3. Core Design Principles

1. **Zero Fabricated Predictions:** Every probability shown comes from either the frozen calibrated XGBoost models on live inputs or the frozen 2025 production forecast snapshots. Unavailable upstream data triggers explicit `data_availability: "unavailable"` states.
2. **Explicit Uncertainty & Calibration Transparency:** Every response includes `model_version`, `generated_at`, `data_source`, `data_availability`, and `calibration_status` / `uncertainty_band`. No invented confidence numbers.
3. **Training vs. Inference Separation:** Models are never trained during HTTP requests. Boosters and calibrators load once in application lifespan.
4. **Backend-Enforced RBAC:** Researcher analytics, global evaluation, data quality reports, and alert triggers enforce role checks on the server—never only in React menus.
5. **Modular Monolith for Render:** Single deployable FastAPI service + static Vite SPA matches Render free/starter resource limits cleanly without microservice sprawl.
