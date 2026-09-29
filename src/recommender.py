"""
AgroGuard - Phase 4: Pesticide Recommendation Module
=====================================================
Rule-based lookup module mapping detected pest labels and confidence scores
to actionable pesticide advice, organic alternatives, and confidence threshold guardrails.
"""

import json
import os
from pathlib import Path

class PesticideRecommender:
    """
    Rule-based recommendation engine for crop pest management.
    """
    def __init__(self, db_path: str = None):
        if db_path is None:
            db_path = Path(__file__).parent / "pesticide_database.json"
        
        self.db_path = Path(db_path)
        self.database = self._load_database()
        
    def _load_database(self) -> dict:
        """Load pesticide database from JSON file."""
        if not self.db_path.exists():
            raise FileNotFoundError(f"Pesticide database not found at: {self.db_path}")
            
        with open(self.db_path, "r", encoding="utf-8") as f:
            return json.load(f)

    def recommend(self, pest_label: str, confidence: float) -> dict:
        """
        Recommend pesticide treatment based on detected pest label and confidence score.
        
        Parameters:
            pest_label (str): Class label detected by YOLO model (e.g., 'rice_brown_planthopper').
            confidence (float): Bounding box detection confidence score (0.0 to 1.0).
            
        Returns:
            dict: Structured recommendation payload with verification status and agronomic guidelines.
        """
        pests_db = self.database.get("pests", {})
        default_thresh = self.database.get("default_confidence_threshold", 0.50)
        
        # 1. Unknown pest label handling
        if pest_label not in pests_db:
            return {
                "status": "UNKNOWN_PEST",
                "pest_label": pest_label,
                "confidence": confidence,
                "message": f"Pest label '{pest_label}' not recognized in agricultural database.",
                "recommendation": "Consult local Krishi Vigyan Kendra (KVK) or Agriculture Department extension officer for physical leaf sample analysis."
            }
            
        pest_info = pests_db[pest_label]
        thresh = pest_info.get("confidence_threshold", default_thresh)
        
        # 2. Confidence threshold guardrail check
        if confidence < thresh:
            return {
                "status": "LOW_CONFIDENCE",
                "pest_label": pest_label,
                "crop": pest_info.get("crop", "Unknown"),
                "pest_name": pest_info.get("pest_name", pest_label),
                "confidence": confidence,
                "required_threshold": thresh,
                "message": f"Detection confidence ({confidence*100:.1f}%) is below the safety threshold ({thresh*100:.1f}%).",
                "recommendation": "DO NOT APPLY CHEMICAL PESTICIDES AUTOMATICALLY. Manual physical verification by an agronomic expert is required.",
                "organic_alternative": pest_info.get("organic_alternative", "N/A"),
                "primary_cure": pest_info.get("primary_cure", pest_info.get("organic_alternative", "N/A")),
                "economic_threshold": pest_info.get("economic_threshold", "N/A")
            }
            
        # 3. High-confidence recommendation payload (Tiered IPM Protocol: Eco-Friendly Cure First + Minimal Chemical Dosage)
        return {
            "status": "RECOMMENDED",
            "pest_label": pest_label,
            "crop": pest_info.get("crop", "Unknown"),
            "pest_name": pest_info.get("pest_name", pest_label),
            "confidence": confidence,
            "required_threshold": thresh,
            "primary_cure": pest_info.get("primary_cure", pest_info.get("organic_alternative")),
            "organic_alternative": pest_info.get("organic_alternative"),
            "pesticide_name": pest_info.get("pesticide_name"),
            "minimal_chemical_dosage": pest_info.get("minimal_chemical_dosage", pest_info.get("dosage")),
            "dosage": pest_info.get("dosage"),
            "application_method": pest_info.get("application_method"),
            "economic_threshold": pest_info.get("economic_threshold", "Apply chemical only if damage exceeds economic threshold level (ETL > 10%)."),
            "pre_harvest_interval": pest_info.get("pre_harvest_interval", "14 days before harvest."),
            "disclaimer": self.database.get("disclaimer", "VERIFY WITH ICAR/AGRICULTURE DEPT GUIDELINES")
        }


# Global helper function matching spec: recommend(pest_label, confidence)
_default_recommender = None

def recommend(pest_label: str, confidence: float, db_path: str = None) -> dict:
    """
    Standalone function interface: recommend(pest_label, confidence)
    """
    global _default_recommender
    if _default_recommender is None or db_path is not None:
        _default_recommender = PesticideRecommender(db_path=db_path)
    return _default_recommender.recommend(pest_label, confidence)


if __name__ == "__main__":
    # Quick test demo
    print("--- AgroGuard Phase 4 Recommendation Test ---")
    rec1 = recommend("rice_brown_planthopper", 0.85)
    print("\nHigh Confidence Case (85%):")
    print(json.dumps(rec1, indent=2))
    
    rec2 = recommend("rice_brown_planthopper", 0.35)
    print("\nLow Confidence Case (35%):")
    print(json.dumps(rec2, indent=2))
