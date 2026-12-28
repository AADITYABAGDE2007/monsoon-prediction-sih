# Monsoon Mitra — Security Design & Checklist

## 1. Threat Model & Mitigations

| Category | Vulnerability Found in Audit | Remediation Implemented |
|---|---|---|
| **Secrets** | Hardcoded `JWT_SECRET` fallback in `auth.py` | Env-driven `JWT_SECRET` in `config.py`; strong CSPRNG ephemeral fallback only in dev/test with startup warning (never static string), required explicit secret in production (`APP_ENV=production`). Real `.env` gitignored; `.env.example` added. |
| **Authentication** | `verify-otp` accepted any 4+ character string; no passwords | Proper `POST /auth/register` & `POST /auth/login` with direct **`bcrypt` (cost 12)** hashing (avoiding `passlib` 1.7.4 / `bcrypt` 5.0 incompatibility; `argon2-cffi` documented as optional upgrade). Short-lived access tokens (`60 min`) + rotating refresh tokens (`14 days`) stored hashed in `refresh_tokens` DB table with revocation on logout. Demo OTP strictly gated behind `ENABLE_DEMO_OTP` (disabled automatically if unset in strict prod unless explicitly opted in for demo). |
| **Authorization (RBAC)** | Zero server-side role enforcement; `POST /alerts/trigger` unauthenticated | `require_roles("researcher", "admin")` FastAPI dependencies enforce RBAC on `/api/v1/research/*`, `/predict/batch`, and `/api/alerts/trigger`. Authenticated users can only modify their own preferences and profile. |
| **Brute-Force / Abuse** | No rate limiting on auth or API endpoints | In-memory sliding-window rate limiter middleware (per IP + stricter limits on `/auth/*` and `/alerts/subscribe`). |
| **CORS** | `allow_origins=["*"]` hardcoded | Uses explicit `CORS_ORIGINS` list from config (includes Render frontend URL + localhost dev ports). Wildcard disabled when credentials enabled. |
| **Security Headers** | Zero HTTP security headers | FastAPI middleware & Nginx config set `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-XSS-Protection: 0`, and `Strict-Transport-Security` (when HTTPS/prod). |
| **SQL Injection / IDOR** | Raw/unchecked inputs | 100% SQLAlchemy parameterized queries; strict Pydantic field validation (regex for phone, email format, bounded pagination, enum roles/crops/stages). Ownership checks on user-scoped resources. |
| **Error Handling** | Potential stack traces leaking | Global unhandled-exception handler returns safe generic JSON error with correlation ID; logs details server-side without secrets/tokens. |
| **Audit Logging** | No security event trail | `audit_logs` table records registrations, logins, failed logins, logouts, alert triggers, and preference updates — strictly excluding passwords, OTPs, and JWTs. |
| **XSS / Frontend Safety** | Unescaped strings / external links | React auto-escaping everywhere (zero `dangerouslySetInnerHTML`), `rel="noopener noreferrer"` on all external links, tokens cleared cleanly on logout or refresh failure. |

---

## 2. Security Checklist

- [x] `.env` excluded from Git (`.gitignore` verified: `backend/.env` untracked).
- [x] `.env.example` created with placeholders only (no real secrets).
- [x] No hardcoded JWT secret string anywhere in backend code.
- [x] Password hashing with `bcrypt` cost 12 (salted, constant-time verify).
- [x] Access token expiry (60m) + rotating hashed refresh tokens (14d) + revocation.
- [x] Server-side RBAC enforced on researcher/admin/trigger routes.
- [x] Rate limiting on auth, subscribe, and API endpoints.
- [x] Explicit CORS trusted origins (no blind `*` override).
- [x] Security headers on FastAPI and Nginx.
- [x] Generic error handler prevents stack-trace leakage.
- [x] Audit log records sensitive actions without logging credentials.
- [x] Input validation on phone, email, password strength, pagination, crops, stages, block IDs.
- [x] Automated security tests (unauthorized access, RBAC denial, invalid OTP/password, invalid input, CORS/headers).
- [ ] **Production Operator Action Required:** Set `JWT_SECRET` (32+ random bytes), `APP_ENV=production`, `CORS_ORIGINS=https://monsoonmitra-frontend.onrender.com`, optional `DATABASE_URL` (PostgreSQL/PostGIS), optional `TWILIO_*` credentials, and consider setting `ENABLE_DEMO_OTP=false` once real SMS OTP provider is connected.
- [ ] **Known Limitation:** In-memory rate limiter is per-process (sufficient for single Render worker; switch to Redis if scaling horizontally).
