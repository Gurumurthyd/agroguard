"""
Unit Tests for AgroGuard Phase 4 Pesticide Recommendation Module
(Uses built-in unittest module for zero external dependency execution)
"""

import sys
import unittest
from pathlib import Path

# Add project root to sys.path
sys.path.insert(0, str(Path(__file__).parent.parent))

from src.recommender import recommend, PesticideRecommender


class TestPesticideRecommender(unittest.TestCase):

    def test_high_confidence_recommendation(self):
        """Test recommendation payload when confidence is above threshold."""
        result = recommend("rice_brown_planthopper", 0.85)
        self.assertEqual(result["status"], "RECOMMENDED")
        self.assertEqual(result["crop"], "Rice")
        self.assertIn("pesticide_name", result)
        self.assertIn("disclaimer", result)
        self.assertIn("organic_alternative", result)

    def test_low_confidence_fallback(self):
        """Test safety fallback when confidence is below threshold."""
        result = recommend("cotton_pink_bollworm", 0.10)
        self.assertEqual(result["status"], "LOW_CONFIDENCE")
        self.assertIn("DO NOT APPLY CHEMICAL PESTICIDES", result["recommendation"])
        self.assertIn("Manual physical verification", result["recommendation"])

    def test_unknown_pest_handling(self):
        """Test handling of unknown pest class labels."""
        result = recommend("unknown_super_pest", 0.95)
        self.assertEqual(result["status"], "UNKNOWN_PEST")
        self.assertIn("not recognized", result["message"])

    def test_all_12_pest_classes_exist(self):
        """Verify that all 12 target crop pests are present in database."""
        recommender = PesticideRecommender()
        expected_classes = [
            "rice_brown_planthopper", "rice_rice_leaf_folder", "rice_stem_borer",
            "cotton_pink_bollworm", "cotton_cotton_aphid", "cotton_whitefly",
            "tomato_tomato_leaf_miner", "tomato_early_blight_pest", "tomato_fruit_borer",
            "maize_fall_armyworm", "maize_maize_stem_borer", "maize_corn_earworm"
        ]
        db_pests = recommender.database.get("pests", {})
        for cls in expected_classes:
            self.assertIn(cls, db_pests, f"Missing class in database: {cls}")


if __name__ == "__main__":
    unittest.main()
