"""
Sentinel UBA — Automated Test Suite
Covers:
  - User profile lookup (valid and invalid)
  - Canonical identifier handling (U102 vs 3)
  - Telemetry event ingestion (login, page_view, file_access, sensitive_resource)
  - Behavioral feature aggregation & Isolation Forest scoring
  - Risk Fusion Engine & dynamic alert generation
  - Session tracking, duration, and status
  - AI Risk Intelligence report generation
  - Complete End-to-End team member flow
"""

import unittest
import time
import httpx

BASE_URL = "http://127.0.0.1:8000/api/v1"

class SentinelLiveTestSuite(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        try:
            live_client = httpx.Client(base_url=BASE_URL, timeout=1.0)
            res = live_client.get("/health")
            if res.status_code == 200:
                cls.client = live_client
                cls.is_testclient = False
                return
            live_client.close()
        except Exception:
            pass

        import sys
        import os
        sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
        from fastapi.testclient import TestClient
        from app.main import app
        from app.database.init_db import create_demo_data
        create_demo_data()
        cls.client = TestClient(app, base_url="http://testserver/api/v1")
        cls.is_testclient = True

    @classmethod
    def tearDownClass(cls):
        if not getattr(cls, 'is_testclient', False):
            cls.client.close()

    def test_01_user_profile_lookup_valid(self):
        """Phase 2 & 20: Test profile lookup using canonical user ID 'U102'."""
        resp = self.client.get("/users/U102/profile")
        self.assertEqual(resp.status_code, 200, f"Expected 200, got {resp.status_code}")
        data = resp.json()

        # Verify full required structure
        self.assertIn("user", data)
        self.assertIn("profile", data)
        self.assertIn("risk", data)
        self.assertIn("baseline", data)
        self.assertIn("recent_activity", data)
        self.assertIn("alerts", data)
        self.assertIn("sessions", data)
        self.assertIn("risk_factors", data)

        self.assertEqual(data["user"]["username"], "U102")
        self.assertIn("current_score", data["risk"])
        self.assertIn("typical_login_time", data["baseline"])

    def test_02_user_profile_lookup_invalid(self):
        """Phase 2 & 21: Test invalid user returns 404 with helpful error message."""
        resp = self.client.get("/users/NON_EXISTENT_XYZ/profile")
        self.assertEqual(resp.status_code, 404)
        data = resp.json()
        self.assertIn("detail", data)
        self.assertIn("NON_EXISTENT_XYZ", data["detail"])

    def test_03_login_telemetry(self):
        """Phase 3 & 5: Test login telemetry and session creation."""
        payload = {
            "user_id": "U104",
            "session_id": "test-sess-104",
            "ip_address": "192.168.1.55",
            "user_agent": "TestHarness/1.0",
        }
        resp = self.client.post("/session/login", json=payload)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["status"], "success")
        self.assertEqual(data["user_id"], "U104")

    def test_04_page_view_telemetry(self):
        """Phase 3 & 6: Test page view event emission."""
        payload = {
            "user_id": "U104",
            "session_id": "test-sess-104",
            "event_type": "PAGE_VIEW",
            "resource": "/portal/documents",
            "sensitivity": "low",
        }
        resp = self.client.post("/telemetry/event", json=payload)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["status"], "success")

    def test_05_file_access_telemetry(self):
        """Phase 3 & 6: Test standard document access telemetry."""
        payload = {
            "user_id": "U104",
            "session_id": "test-sess-104",
            "event_type": "FILE_ACCESS",
            "resource": "Company_Policies.pdf",
            "sensitivity": "low",
            "action": "read",
        }
        resp = self.client.post("/telemetry/event", json=payload)
        self.assertEqual(resp.status_code, 200)

    def test_06_sensitive_resource_and_risk_escalation(self):
        """Phase 8, 9, 10, 11: Test sensitive file access triggers risk calculation and alerts."""
        payload = {
            "user_id": "U104",
            "session_id": "test-sess-104",
            "event_type": "SENSITIVE_RESOURCE_ACCESS",
            "resource": "Project_Zenith_Confidential.docx",
            "sensitivity": "critical",
            "action": "read",
        }
        resp = self.client.post("/telemetry/event", json=payload)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()

        # Risk score must be calculated
        self.assertGreater(data["risk_score"], 0)
        self.assertIn("anomaly_score", data)
        self.assertIn("behavioral_drift", data)

    def test_07_session_duration_on_logout(self):
        """Phase 5: Test logout finalizes session duration."""
        time.sleep(1)  # small delta for duration
        payload = {
            "user_id": "U104",
            "session_id": "test-sess-104",
        }
        resp = self.client.post("/session/logout", json=payload)
        self.assertEqual(resp.status_code, 200)

        # Verify session in profile reflects duration
        prof_resp = self.client.get("/users/U104/profile")
        self.assertEqual(prof_resp.status_code, 200)
        prof_data = prof_resp.json()
        matching_sess = [s for s in prof_data["sessions"] if s["session_id"] == "test-sess-104"]
        self.assertTrue(len(matching_sess) > 0)
        self.assertEqual(matching_sess[0]["status"], "closed")

    def test_08_ai_report_generation(self):
        """Phase 13: Test AI risk report endpoint produces explainable security assessment."""
        resp = self.client.post("/ai/risk-report/U102")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()

        self.assertIn("report", data)
        rep = data["report"]
        self.assertIn("executive_summary", rep)
        self.assertIn("behavioral_changes", rep)
        self.assertIn("risk_indicators", rep)
        self.assertIn("security_interpretation", rep)
        self.assertIn("investigation_steps", rep)
        self.assertIn("mitigation_actions", rep)
        self.assertIn("confidence_statement", rep)

    def test_09_complete_end_to_end_flow(self):
        """Final Acceptance Test: Full flow from login to classified exfiltration, risk escalation, and alert verification."""
        test_user = "U105"
        sess = f"e2e-session-{int(time.time())}"

        # 1. Login
        r1 = self.client.post("/session/login", json={"user_id": test_user, "session_id": sess})
        self.assertEqual(r1.status_code, 200)

        # 2. Browse documents
        r2 = self.client.post("/telemetry/event", json={
            "user_id": test_user,
            "session_id": sess,
            "event_type": "PAGE_VIEW",
            "resource": "/documents",
        })
        self.assertEqual(r2.status_code, 200)

        # 3. Access sensitive resource
        r3 = self.client.post("/telemetry/event", json={
            "user_id": test_user,
            "session_id": sess,
            "event_type": "SENSITIVE_RESOURCE_ACCESS",
            "resource": "Customer_Financial_Records_Q4.xlsx",
            "sensitivity": "critical",
        })
        self.assertEqual(r3.status_code, 200)

        # 4. Large download
        r4 = self.client.post("/telemetry/event", json={
            "user_id": test_user,
            "session_id": sess,
            "event_type": "FILE_DOWNLOAD",
            "resource": "Customer_Financial_Records_Q4.xlsx",
            "sensitivity": "critical",
            "metadata": {"size_mb": 500.0, "destination": "External Drive"},
        })
        self.assertEqual(r4.status_code, 200)
        e2e_result = r4.json()

        # Risk score must be calculated and elevated
        self.assertGreaterEqual(e2e_result["risk_score"], 40.0)

        # 5. Logout
        r5 = self.client.post("/session/logout", json={"user_id": test_user, "session_id": sess})
        self.assertEqual(r5.status_code, 200)

        # 6. Verify User Profile shows the complete updated picture
        r6 = self.client.get(f"/users/{test_user}/profile")
        self.assertEqual(r6.status_code, 200)
        profile = r6.json()
        self.assertGreaterEqual(len(profile["recent_activity"]), 4)
        self.assertGreaterEqual(len(profile["sessions"]), 1)

    def test_10_employee_auth_and_token(self):
        """Test employee login and role verification."""
        resp = self.client.post("/auth/login", data={"username": "U102", "password": "EmployeePass123"})
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIn("access_token", data)
        self.assertEqual(data["user_type"], "ROLE_EMPLOYEE")
        self.assertEqual(data["username"], "U102")

    def test_11_employee_profile_and_isolation(self):
        """Test employee profile endpoint derives identity from token."""
        login_resp = self.client.post("/auth/login", data={"username": "U102", "password": "EmployeePass123"})
        token = login_resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        resp = self.client.get("/employee/profile", headers=headers)
        self.assertEqual(resp.status_code, 200)
        profile = resp.json()
        self.assertEqual(profile["employee_id"], "U102")
        self.assertEqual(profile["user_type"], "ROLE_EMPLOYEE")

    def test_12_employee_documents_and_resources(self):
        """Test employee documents and resources endpoints."""
        login_resp = self.client.post("/auth/login", data={"username": "U102", "password": "EmployeePass123"})
        token = login_resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        docs_resp = self.client.get("/employee/documents", headers=headers)
        self.assertEqual(docs_resp.status_code, 200)
        self.assertGreaterEqual(len(docs_resp.json()), 1)

        res_resp = self.client.get("/employee/resources", headers=headers)
        self.assertEqual(res_resp.status_code, 200)
        self.assertGreaterEqual(len(res_resp.json()), 1)

    def test_13_employee_telemetry_identity_enforcement(self):
        """Test employee telemetry overrides spoofed user_id with token identity."""
        login_resp = self.client.post("/auth/login", data={"username": "U102", "password": "EmployeePass123"})
        token = login_resp.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Attempt to impersonate U103 while authenticated as U102
        payload = {
            "user_id": "U103",
            "session_id": "test-spoof-sess",
            "event_type": "DOCUMENT_VIEW",
            "resource": "Company_Holiday_Schedule_2026.pdf",
            "sensitivity": "low"
        }
        resp = self.client.post("/employee/telemetry/event", json=payload, headers=headers)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        # Identity MUST be forced to U102 (from token)
        self.assertEqual(data["user_id"], "U102")

if __name__ == "__main__":
    unittest.main()
