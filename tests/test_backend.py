"""
Unit tests for AgroGuard Backend Services (DatabaseService & Recommender integration)
"""

import sys
import tempfile
import os
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from backend.db_service import AgroGuardDatabaseService
from backend.recommender import recommend, PesticideRecommender

class TestBackendServices(unittest.TestCase):

    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.db_service = AgroGuardDatabaseService()

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_farmer_profile_and_password(self):
        """Test saving farmer profile and password update."""
        farmer_data = {
            "name": "Ramesh Kumar",
            "email": "ramesh@example.com",
            "phone": "+919876543210",
            "location": "Punjab",
            "farmSize": "5 Acres"
        }
        res = self.db_service.save_farmer_profile(farmer_data)
        self.assertEqual(res["name"], "Ramesh Kumar")

        fetched = self.db_service.get_farmer_profile("ramesh@example.com")
        self.assertIsNotNone(fetched)
        self.assertEqual(fetched["email"], "ramesh@example.com")

        # Password update
        updated = self.db_service.update_farmer_password("ramesh@example.com", "hash123", "salt123")
        self.assertTrue(updated)

    def test_detection_history_saving(self):
        """Test saving and retrieving detection scan records for a farmer."""
        farmer_res = self.db_service.save_farmer_profile({
            "name": "Suresh",
            "email": "suresh@example.com",
            "phone": "+919999999999"
        })
        farmer_id = farmer_res["id"]

        scan_data = {
            "farmer_id": farmer_id,
            "crop": "Rice",
            "pest_label": "rice_brown_planthopper",
            "confidence": 0.92,
            "status": "RECOMMENDED"
        }

        save_res = self.db_service.save_scan_log(scan_data)
        self.assertIsNotNone(save_res)

        history = self.db_service.get_farmer_scans(farmer_id)
        self.assertEqual(len(history), 1)
        self.assertEqual(history[0]["pest_label"], "rice_brown_planthopper")

    def test_backend_recommender_delegation(self):
        """Verify backend recommender returns valid recommendations."""
        res = recommend("rice_brown_planthopper", 0.85)
        self.assertEqual(res["status"], "RECOMMENDED")
        self.assertEqual(res["crop"], "Rice")

if __name__ == "__main__":
    unittest.main()
