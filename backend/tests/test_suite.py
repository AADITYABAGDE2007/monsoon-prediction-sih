"""
Comprehensive backend, database, authentication, RBAC, security, and ML test suite.
Runs with Python stdlib unittest (no extra dependencies required).
"""
import os
import sys
import tempfile
import unittest

# Isolate tests on a fresh temporary SQLite database before importing app modules
_TMP_DIR = tempfile.TemporaryDirectory()
os.environ["DATABASE_URL"] = f"sqlite:///{os.path.join(_TMP_DIR.name, 'test_mm.db')}"
os.environ["APP_ENV"] = "testing"
os.environ["JWT_SECRET"] = "test-secret-key-with-sufficient-entropy-1234567890"
os.environ["ENABLE_DEMO_OTP"] = "true"
os.environ["DEMO_OTP_CODE"] = "772291"
os.environ["RATE_LIMIT_PER_MINUTE"] = "1000"
os.environ["AUTH_RATE_LIMIT_PER_MINUTE"] = "100"

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402
from app.security import hash_password, verify_password, rate_limiter  # noqa: E402
from app.services.model_service import FEATURES, model_service  # noqa: E402


SAMPLE_FEATURES = {f: 0.0 for f in FEATURES}
SAMPLE_FEATURES.update({
    "rainfall_mm": 14.0,
    "rain_3d": 32.0,
    "rain_5d": 48.0,
    "rain_7d": 65.0,
    "rain_15d": 120.0,
    "rain_30d": 220.0,
    "rain_days_7d": 4.0,
    "dry_days_7d": 3.0,
    "rain_days_15d": 8.0,
    "dry_days_15d": 7.0,
    "consecutive_dry_days": 0.0,
    "u925": 4.5,
    "v925": 2.1,
    "speed925": 4.96,
    "u850": 6.2,
    "v850": 2.8,
    "speed850": 6.8,
    "wind_shear": 1.84,
    "rh925": 84.0,
    "rh850": 78.0,
    "dmi": 0.42,
    "RMM1": 0.85,
    "RMM2": -0.45,
    "phase": 3.0,
    "amplitude": 0.96,
    "oni": -0.2,
    "day_of_year": 168.0,
    "month": 6.0,
    "monsoon_day": 17.0,
    "olr": 205.0,
    "olr_3d_mean": 210.0,
    "olr_5d_mean": 212.0,
    "olr_climatology": 225.0,
    "olr_anomaly": -20.0,
})


class MonsoonMitraBackendTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        rate_limiter.reset()
        cls.client_ctx = TestClient(app)
        cls.client = cls.client_ctx.__enter__()

        # Register a farmer and a researcher account for RBAC tests
        r_f = cls.client.post("/api/v1/auth/register", json={
            "name": "Test Farmer",
            "phone": "9000000001",
            "email": "farmer@test.local",
            "password": "StrongPassword123",
            "role": "farmer",
            "preferred_language": "en",
            "location_id": 1,
        })
        assert r_f.status_code == 201, r_f.text
        cls.farmer_tokens = r_f.json()

        r_r = cls.client.post("/api/v1/auth/register", json={
            "name": "Test Researcher",
            "phone": "9000000002",
            "email": "researcher@test.local",
            "password": "ResearchPassword456",
            "role": "researcher",
            "preferred_language": "en",
            "location_id": 1,
        })
        assert r_r.status_code == 201, r_r.text
        cls.researcher_tokens = r_r.json()

    @classmethod
    def tearDownClass(cls):
        cls.client_ctx.__exit__(None, None, None)
        from app.database import engine
        engine.dispose()

    def _headers(self, token: str):
        return {"Authorization": f"Bearer {token}"}

    # --- 1. Health & Security Headers ---
    def test_health_ready_and_security_headers(self):
        r = self.client.get("/health")
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.json()["models_loaded"])
        self.assertEqual(r.json()["feature_count"], 34)
        self.assertEqual(r.headers.get("X-Content-Type-Options"), "nosniff")
        self.assertEqual(r.headers.get("X-Frame-Options"), "DENY")
        self.assertIn("strict-origin-when-cross-origin", r.headers.get("Referrer-Policy", ""))

        r2 = self.client.get("/ready")
        self.assertEqual(r2.status_code, 200)
        self.assertTrue(r2.json()["database_connected"])

    # --- 2. Password Hashing ---
    def test_password_hashing_bcrypt(self):
        hashed = hash_password("MySecurePass99")
        self.assertNotEqual(hashed, "MySecurePass99")
        self.assertTrue(hashed.startswith("$2"))
        self.assertTrue(verify_password("MySecurePass99", hashed))
        self.assertFalse(verify_password("WrongPass99", hashed))

    # --- 3. Auth, Refresh Rotation & Logout ---
    def test_login_refresh_and_logout_flow(self):
        r = self.client.post("/api/v1/auth/login", json={
            "identifier": "9000000001",
            "password": "WrongPassword1",
        })
        self.assertEqual(r.status_code, 401)

        r_ok = self.client.post("/api/v1/auth/login", json={
            "identifier": "farmer@test.local",
            "password": "StrongPassword123",
        })
        self.assertEqual(r_ok.status_code, 200)
        access = r_ok.json()["access_token"]
        refresh = r_ok.json()["refresh_token"]

        me = self.client.get("/api/v1/auth/me", headers=self._headers(access))
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.json()["user"]["role"], "farmer")

        # Rotate refresh token
        ref = self.client.post("/api/v1/auth/refresh", json={"refresh_token": refresh})
        self.assertEqual(ref.status_code, 200)
        new_refresh = ref.json()["refresh_token"]
        self.assertNotEqual(refresh, new_refresh)

        # Old refresh token must be rejected
        ref_reuse = self.client.post("/api/v1/auth/refresh", json={"refresh_token": refresh})
        self.assertEqual(ref_reuse.status_code, 401)

        # Logout revokes current refresh token
        lo = self.client.post(
            "/api/v1/auth/logout",
            json={"refresh_token": new_refresh},
            headers=self._headers(ref.json()["access_token"]),
        )
        self.assertEqual(lo.status_code, 200)
        ref_after = self.client.post("/api/v1/auth/refresh", json={"refresh_token": new_refresh})
        self.assertEqual(ref_after.status_code, 401)

    # --- 4. Demo OTP Security (No Arbitrary 4+ Char Bypass!) ---
    def test_otp_rejects_arbitrary_codes(self):
        bad = self.client.post("/api/v1/auth/verify-otp", json={
            "phone": "9888888888",
            "otp": "9999",
            "name": "Attacker",
        })
        self.assertEqual(bad.status_code, 401)

        good = self.client.post("/api/v1/auth/verify-otp", json={
            "phone": "9888888888",
            "otp": "772291",
            "name": "Demo Farmer",
        })
        self.assertEqual(good.status_code, 200)
        self.assertEqual(good.json()["user"]["role"], "farmer")

    # --- 5. RBAC Enforcement ---
    def test_rbac_blocks_unauthenticated_and_farmer_on_research_endpoints(self):
        protected_get = [
            "/api/v1/research/overview",
            "/api/v1/research/model-performance",
            "/api/v1/research/spatial-blocks",
            "/api/v1/research/uncertainty",
            "/api/v1/research/data-quality",
            "/api/v1/research/audit-logs",
        ]
        for path in protected_get:
            self.assertEqual(self.client.get(path).status_code, 401, path)
            self.assertEqual(
                self.client.get(path, headers=self._headers(self.farmer_tokens["access_token"])).status_code,
                403,
                path,
            )
            ok = self.client.get(path, headers=self._headers(self.researcher_tokens["access_token"]))
            self.assertEqual(ok.status_code, 200, f"{path}: {ok.text}")

        # Farmer cannot trigger SMS alerts or batch ML inference
        self.assertEqual(
            self.client.post("/api/v1/alerts/trigger", json={"date": "2025-06-27"}).status_code, 401
        )
        self.assertEqual(
            self.client.post(
                "/api/v1/alerts/trigger",
                json={"date": "2025-06-27"},
                headers=self._headers(self.farmer_tokens["access_token"]),
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.post(
                "/api/v1/predict/batch",
                json={"block_ids": ["BLK_00001"], "features": [SAMPLE_FEATURES]},
                headers=self._headers(self.farmer_tokens["access_token"]),
            ).status_code,
            403,
        )

    # --- 6. Input Validation & Admin Signup Blocked ---
    def test_input_validation_and_role_escalation_blocked(self):
        # Cannot self-register as admin
        r_admin = self.client.post("/api/v1/auth/register", json={
            "name": "Fake Admin",
            "phone": "9000000099",
            "password": "StrongPassword1",
            "role": "admin",
        })
        self.assertEqual(r_admin.status_code, 422)

        # Weak password rejected
        r_weak = self.client.post("/api/v1/auth/register", json={
            "name": "Weak User",
            "phone": "9000000098",
            "password": "short",
            "role": "farmer",
        })
        self.assertEqual(r_weak.status_code, 422)

        # Invalid crop rejected
        self.assertEqual(
            self.client.get("/api/v1/advisory?crop=InvalidCrop&growth_stage=Sowing").status_code, 422
        )

        # Path traversal / invalid block_id in subscribe rejected
        r_sub = self.client.post("/api/v1/alerts/subscribe", json={
            "phone_number": "9123456789",
            "block_id": "../../etc/passwd",
        })
        self.assertEqual(r_sub.status_code, 400)

    # --- 7. Alert Subscriptions & Preferences (DB-backed, deduplicated) ---
    def test_alert_subscription_dedup_and_preferences(self):
        s1 = self.client.post("/api/v1/alerts/subscribe", json={
            "phone_number": "9111111111",
            "block_id": "BLK_00001",
            "name": "Ramesh",
            "language": "hi",
        })
        self.assertEqual(s1.status_code, 200)
        self.assertFalse(s1.json()["duplicate"])

        s2 = self.client.post("/api/v1/alerts/subscribe", json={
            "phone_number": "9111111111",
            "block_id": "BLK_00001",
            "name": "Ramesh",
            "language": "hi",
        })
        self.assertEqual(s2.status_code, 200)
        self.assertTrue(s2.json()["duplicate"])

        # Preferences require auth
        self.assertEqual(self.client.get("/api/v1/alerts/preferences").status_code, 401)
        p_upd = self.client.put(
            "/api/v1/alerts/preferences",
            json={"break_alerts": False, "preferred_language": "hi"},
            headers=self._headers(self.farmer_tokens["access_token"]),
        )
        self.assertEqual(p_upd.status_code, 200)
        self.assertFalse(p_upd.json()["break_alerts"])
        self.assertEqual(p_upd.json()["preferred_language"], "hi")

    # --- 8. ML Model Contract, Inference & Batch ---
    def test_ml_inference_and_batch_contract(self):
        self.assertTrue(model_service.models_loaded)
        self.assertEqual(len(FEATURES), 34)

        r = self.client.post("/api/v1/predict", json=SAMPLE_FEATURES)
        self.assertEqual(r.status_code, 200)
        body = r.json()
        for key in ["onset_7d", "onset_14d", "break_7d", "break_14d"]:
            self.assertIn(key, body)
            score = body[key]["calibrated_score"]
            self.assertGreaterEqual(score, 0.0)
            self.assertLessEqual(score, 1.0)

        rb = self.client.post(
            "/api/v1/predict/batch",
            json={"block_ids": ["BLK_00001", "BLK_00002"], "features": [SAMPLE_FEATURES, SAMPLE_FEATURES]},
            headers=self._headers(self.researcher_tokens["access_token"]),
        )
        self.assertEqual(rb.status_code, 200)
        self.assertEqual(len(rb.json()["batch_results"]), 2)

    # --- 9. Locations, Map Snapshot & Research Data Quality Audit ---
    def test_locations_map_and_research_payloads(self):
        stats = self.client.get("/api/v1/locations/stats").json()
        self.assertEqual(stats["total_locations"], 1646)

        nearest = self.client.get("/api/v1/locations/nearest?lat=21.90&lon=77.90")
        self.assertEqual(nearest.status_code, 200)
        self.assertIn("location", nearest.json())
        self.assertIn("distance_km", nearest.json())
        self.assertGreaterEqual(nearest.json()["distance_km"], 0.0)
        self.assertEqual(self.client.get("/api/v1/locations/nearest?lat=200&lon=77").status_code, 422)

        # Exact village coordinates, geocode/reverse validation, and safe block_id format
        from app.services.geocoding import make_geo_block_id
        from app.security import sanitize_safe_id
        from app.routes.monsoonmitra import resolve_location

        slug = make_geo_block_id(21.7434, 78.6299)
        self.assertEqual(sanitize_safe_id(slug), slug)
        exact = resolve_location(
            lat=21.7434,
            lon=78.6299,
            name="Sawajpani",
            block="Pandhurna",
            district="Pandhurna",
            state="Madhya Pradesh",
        )
        self.assertEqual(exact["panchayat"], "Sawajpani")
        self.assertEqual(exact["district"], "Pandhurna")
        self.assertAlmostEqual(exact["lat"], 21.7434, places=4)
        self.assertAlmostEqual(exact["lon"], 78.6299, places=4)

        self.assertEqual(self.client.get("/api/v1/locations/geocode?q=a").status_code, 422)
        self.assertEqual(self.client.get("/api/v1/locations/reverse?lat=200&lon=78").status_code, 422)
        rev = self.client.get("/api/v1/locations/reverse?lat=21.7434&lon=78.6299")
        self.assertEqual(rev.status_code, 200)
        self.assertAlmostEqual(rev.json()["location"]["lat"], 21.7434, places=4)

        mp = self.client.get("/api/v1/map/data?date=2025-06-27")
        self.assertEqual(mp.status_code, 200)
        self.assertEqual(len(mp.json()["features"]), 1631)

        dq = self.client.get(
            "/api/v1/research/data-quality",
            headers=self._headers(self.researcher_tokens["access_token"]),
        )
        self.assertEqual(dq.status_code, 200)
        self.assertGreater(len(dq.json()["critical_findings"]), 0)

        mp_perf = self.client.get(
            "/api/v1/research/model-performance",
            headers=self._headers(self.researcher_tokens["access_token"]),
        )
        self.assertEqual(mp_perf.status_code, 200)
        self.assertEqual(len(mp_perf.json()["models"]), 4)
        self.assertEqual(len(mp_perf.json()["global_shap_importance"]), 34)


if __name__ == "__main__":
    unittest.main(verbosity=2)
