"""
Unit tests for AgroGuard Agronomic Chatbot Service
Ensuring assistant answers ONLY the particular question asked, with zero extra unasked content.
"""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from backend.chatbot_service import AgronomicChatbotService

class TestAgronomicChatbotService(unittest.TestCase):

    def setUp(self):
        self.chatbot = AgronomicChatbotService()

    def test_what_is_pesticide(self):
        """When asking 'what is pesticide', it gives only the simple definition, not farming advice."""
        reply = self.chatbot.answer_query("what is pesticide")
        self.assertIn("What is a Pesticide?", reply)
        self.assertIn("protect crops", reply)
        self.assertNotIn("Weather Relief", reply)
        self.assertNotIn("Step 1: Inspect", reply)

    def test_train_tomato_plants(self):
        """When asking how to train tomato plants, answers only the 3 steps to train/stake."""
        reply = self.chatbot.answer_query("how to train tomato plants")
        self.assertIn("How to Train & Stake Tomato Plants", reply)
        self.assertIn("Put Support Poles", reply)
        self.assertIn("Pinch Off Side Suckers", reply)
        self.assertIn("Tie Loosely", reply)
        self.assertNotIn("Cotton", reply)
        self.assertNotIn("Weather Relief", reply)

    def test_pink_bollworm_dosage(self):
        """Answers only treatment for Pink Bollworm."""
        reply = self.chatbot.answer_query("pink bollworm spray dosage")
        self.assertIn("Pink Bollworm", reply)
        self.assertIn("Emamectin", reply)
        self.assertIn("15-Liter spray pump", reply)

    def test_rice_fertilizer_only_answers_rice(self):
        """When asking rice fertilizer, answers only rice, does not dump other crops."""
        reply = self.chatbot.answer_query("rice fertilizer schedule")
        self.assertIn("Rice (Paddy) Fertilizer Schedule", reply)
        self.assertIn("DAP", reply)
        self.assertIn("Urea", reply)
        self.assertNotIn("Cotton Fertilizer Schedule", reply)
        self.assertNotIn("Tomato Fertilizer Schedule", reply)

    def test_jeevamrut_recipe(self):
        """Answers only Jeevamrut recipe."""
        reply = self.chatbot.answer_query("how to make jeevamrut")
        self.assertIn("How to Make Jeevamrut", reply)
        self.assertIn("cow dung", reply.lower())
        self.assertIn("48 hours", reply)

    def test_why_leaves_yellow(self):
        """Answers direct diagnosis for yellow leaves."""
        reply = self.chatbot.answer_query("why are my leaves yellow")
        self.assertIn("Why Leaves Turn Yellow", reply)
        self.assertIn("Nitrogen deficiency", reply)
        self.assertIn("Zinc deficiency", reply)

    def test_pm_kisan(self):
        """Answers only PM-KISAN."""
        reply = self.chatbot.answer_query("what is pm kisan scheme")
        self.assertIn("PM-KISAN", reply)
        self.assertIn("6,000", reply)
        self.assertNotIn("Weather Relief", reply)

    def test_rice_spray_typo(self):
        """User asks 'suggest sppray for the rice' with typo, gets specific Rice spray."""
        reply = self.chatbot.answer_query("suggest sppray for the rice")
        self.assertIn("Recommended Sprays for Rice (Paddy)", reply)
        self.assertIn("Chlorantraniliprole", reply)
        self.assertIn("Tricyclazole", reply)

    def test_offtopic_rejection(self):
        """Non-agricultural queries like 'kl rahul' are politely refused with scope explanation."""
        reply = self.chatbot.answer_query("kl rahul")
        self.assertIn("only in agriculture and farming", reply)
        self.assertNotIn("Immediate Action", reply)

if __name__ == "__main__":
    unittest.main()
