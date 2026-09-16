"""
AgroGuard Backend - Phase 4 Pesticide Recommendation Module (Delegates to src.recommender)
"""

from pathlib import Path
from src.recommender import PesticideRecommender as BaseRecommender, recommend as base_recommend

class PesticideRecommender(BaseRecommender):
    def __init__(self, db_path: str = None):
        if db_path is None:
            backend_db = Path(__file__).parent / "pesticide_database.json"
            db_path = str(backend_db) if backend_db.exists() else None
        super().__init__(db_path=db_path)

_recommender = None
def recommend(pest_label: str, confidence: float) -> dict:
    global _recommender
    if _recommender is None:
        _recommender = PesticideRecommender()
    return _recommender.recommend(pest_label, confidence)
