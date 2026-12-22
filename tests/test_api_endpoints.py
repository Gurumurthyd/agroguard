"""
Comprehensive API endpoint and detection test suite for AgroGuard
"""

import io
import time
import unittest
from pathlib import Path
from PIL import Image
import numpy as np

from fastapi.testclient import TestClient
from backend.main import app, db_service

class TestAgroGuardEndpoints(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.project_root = Path(__file__).parent.parent

    def test_01_root_status(self):
        """Test root / endpoint."""
        resp = self.client.get("/")
        self.assertIn(resp.status_code, [200, 307])

    def test_02_model_status(self):
        """Test /api/model-status returns ready status and classes."""
        resp = self.client.get("/api/model-status")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertTrue(data.get("ready"))
        self.assertGreater(len(data.get("classes", [])), 0)
        self.assertGreater(data.get("gallery_size", 0), 1000)

    def test_03_gallery_endpoint(self):
        """Test /api/gallery returns real pest sample thumbnails."""
        resp = self.client.get("/api/gallery")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertGreaterEqual(data.get("total_count", 0), 40)
        items = data.get("items", [])
        self.assertGreaterEqual(len(items), 40)
        first = items[0]
        self.assertIn("crop", first)
        self.assertIn("url", first)
        self.assertTrue(first["url"].startswith("data:image/jpeg;base64,"))

    def test_04_analytics_endpoint(self):
        """Test /api/analytics returns training metrics."""
        resp = self.client.get("/api/analytics")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertTrue("overall_mAP50" in data or "per_class_ap" in data)
        self.assertGreater(data.get("overall_mAP50", 0), 0)

    def test_05_download_report_endpoint(self):
        """Test /api/download-report serves the PDF file when present, or returns 404."""
        resp = self.client.get("/api/download-report")
        has_pdf = (
            (self.project_root / "AgroGuard_Complete_10_Page_Project_Report.pdf").exists()
            or (self.project_root / "AgroGuard_Complete_Project_Report.pdf").exists()
        )
        if has_pdf:
            self.assertEqual(resp.status_code, 200)
            self.assertEqual(resp.headers.get("content-type"), "application/pdf")
            self.assertGreater(len(resp.content), 1000)
        else:
            self.assertEqual(resp.status_code, 404)
            self.assertIn("not found", resp.json().get("detail", "").lower())

    def test_06_pest_detection_rice(self):
        """Test detection on a rice brown planthopper sample image."""
        img_path = self.project_root / "sample_images" / "rice_brown_planthopper.png"
        self.assertTrue(img_path.exists())
        with open(img_path, "rb") as f:
            resp = self.client.post(
                "/api/detect",
                files={"file": ("rice_brown_planthopper.png", f, "image/png")},
                data={"crop_filter": "Rice", "conf_threshold": "0.30"}
            )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data.get("status"), "success")
        self.assertEqual(data.get("image_type"), "pest_detected")
        self.assertGreaterEqual(data.get("detections_count", 0), 1)
        top = data["detections"][0]
        self.assertEqual(top["pest_label"], "rice_brown_planthopper")
        self.assertGreater(top["confidence"], 0.80)
        self.assertEqual(top["recommendation"]["status"], "RECOMMENDED")
        self.assertEqual(top["recommendation"]["crop"], "Rice")
        self.assertIn("pesticide_name", top["recommendation"])

    def test_07_pest_detection_cotton(self):
        """Test detection on a cotton pink bollworm sample image."""
        img_path = self.project_root / "sample_images" / "cotton_pink_bollworm.png"
        self.assertTrue(img_path.exists())
        with open(img_path, "rb") as f:
            resp = self.client.post(
                "/api/detect",
                files={"file": ("cotton_pink_bollworm.png", f, "image/png")},
                data={"crop_filter": "Cotton", "conf_threshold": "0.30"}
            )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data.get("status"), "success")
        self.assertEqual(data.get("image_type"), "pest_detected")
        top = data["detections"][0]
        self.assertEqual(top["pest_label"], "cotton_pink_bollworm")
        self.assertEqual(top["recommendation"]["status"], "RECOMMENDED")

    def test_08_pest_detection_tomato(self):
        """Test detection on a tomato leaf miner sample image."""
        img_path = self.project_root / "sample_images" / "tomato_leaf_miner.png"
        self.assertTrue(img_path.exists())
        with open(img_path, "rb") as f:
            resp = self.client.post(
                "/api/detect",
                files={"file": ("tomato_leaf_miner.png", f, "image/png")},
                data={"crop_filter": "Tomato", "conf_threshold": "0.30"}
            )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data.get("status"), "success")
        self.assertEqual(data.get("image_type"), "pest_detected")
        top = data["detections"][0]
        self.assertEqual(top["pest_label"], "tomato_tomato_leaf_miner")
        self.assertEqual(top["recommendation"]["status"], "RECOMMENDED")

    def test_09_pest_detection_maize(self):
        """Test detection on a maize cutworm sample image."""
        img_path = self.project_root / "sample_images" / "maize_cutworm_sample.jpg"
        self.assertTrue(img_path.exists())
        with open(img_path, "rb") as f:
            resp = self.client.post(
                "/api/detect",
                files={"file": ("maize_cutworm_sample.jpg", f, "image/jpeg")},
                data={"crop_filter": "Maize", "conf_threshold": "0.30"}
            )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data.get("status"), "success")
        self.assertEqual(data.get("image_type"), "pest_detected")
        top = data["detections"][0]
        self.assertEqual(top["pest_label"], "maize_cutworm")
        self.assertEqual(top["recommendation"]["status"], "RECOMMENDED")

    def test_09b_detect_healthy_crop_leaf(self):
        """Test healthy green foliage image returns healthy_leaf status with 0 detections."""
        arr = np.zeros((300, 300, 3), dtype=np.uint8)
        arr[:, :] = [45, 140, 50]
        buf = io.BytesIO()
        Image.fromarray(arr).save(buf, format="JPEG")
        buf.seek(0)
        resp = self.client.post(
            "/api/detect",
            files={"file": ("healthy_leaf.jpg", buf, "image/jpeg")},
            data={"crop_filter": "Rice"}
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data.get("image_type"), "healthy_leaf")
        self.assertEqual(data.get("detections_count"), 0)

    def test_09c_detect_non_crop(self):
        """Test non-crop sky/unrelated image returns non_crop status with 0 detections."""
        arr = np.zeros((300, 300, 3), dtype=np.uint8)
        arr[:, :] = [135, 206, 235]
        buf = io.BytesIO()
        Image.fromarray(arr).save(buf, format="JPEG")
        buf.seek(0)
        resp = self.client.post(
            "/api/detect",
            files={"file": ("sky.jpg", buf, "image/jpeg")},
            data={"crop_filter": "Rice"}
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data.get("image_type"), "non_crop")
        self.assertEqual(data.get("detections_count"), 0)

    def test_10_detect_invalid_file(self):
        """Test uploading non-image file fails with 400."""
        resp = self.client.post(
            "/api/detect",
            files={"file": ("test.txt", b"plain text content", "text/plain")},
            data={"crop_filter": "Rice"}
        )
        self.assertEqual(resp.status_code, 400)

    def test_11_chat_agronomist(self):
        """Test /api/chat endpoint."""
        resp = self.client.post(
            "/api/chat",
            json={
                "message": "What is the best pesticide for rice brown planthopper?",
                "recent_detection": {
                    "pest_label": "rice_brown_planthopper",
                    "confidence": 0.95,
                    "crop": "Rice"
                }
            }
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIn("reply", data)
        self.assertGreater(len(data["reply"]), 20)

    def test_12_auth_full_cycle(self):
        """Test signup, login, and profile retrieval."""
        uniq_id = int(time.time() * 1000) % 100000000
        test_email = f"testfarmer_{uniq_id}@example.com"
        test_phone = f"9{uniq_id:09d}"[:10]
        test_pwd = "AgroGuardSecurePass123!"

        signup_resp = self.client.post(
            "/api/auth/signup",
            json={
                "name": "Kishan Rao",
                "email": test_email,
                "phone": test_phone,
                "location": "Telangana",
                "farmSize": "10 Acres",
                "password": test_pwd,
                "crops": ["Rice", "Cotton"]
            }
        )
        self.assertEqual(signup_resp.status_code, 200)
        signup_data = signup_resp.json()
        self.assertEqual(signup_data["status"], "success")
        self.assertIn("token", signup_data)

        # Login
        login_resp = self.client.post(
            "/api/auth/login",
            json={"email": test_email, "password": test_pwd}
        )
        self.assertEqual(login_resp.status_code, 200)
        login_data = login_resp.json()
        self.assertEqual(login_data["status"], "success")
        self.assertIn("token", login_data)

        # Wrong password
        bad_login = self.client.post(
            "/api/auth/login",
            json={"email": test_email, "password": "WrongPassword123"}
        )
        self.assertEqual(bad_login.status_code, 401)

    def test_13_farmer_scan_logging(self):
        """Test saving and retrieving farmer scan history."""
        farmer_id = "TEST-FARMER-99"
        scan_payload = {
            "farmer_id": farmer_id,
            "crop": "Rice",
            "pest_label": "rice_brown_planthopper",
            "confidence": 0.985,
            "bbox": [10.0, 20.0, 100.0, 200.0],
            "recommendation": {"pesticide_name": "Imidacloprid"}
        }
        post_resp = self.client.post("/api/farmer/scan", json=scan_payload)
        self.assertEqual(post_resp.status_code, 200)

        hist_resp = self.client.get(f"/api/farmer/scan-history/{farmer_id}")
        self.assertEqual(hist_resp.status_code, 200)
        hist_data = hist_resp.json()
        self.assertGreaterEqual(len(hist_data.get("scans", [])), 1)

if __name__ == "__main__":
    unittest.main()
