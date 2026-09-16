"""
AgroGuard Backend - Realtime AI Agronomic Chatbot Assistant Service
Powered by Google Gemini 3.6 Flash
"""

import os
import json
import urllib.request
import urllib.error
import logging

logger = logging.getLogger("AgroGuardChatbot")
logger.setLevel(logging.INFO)

PREFERRED_MODELS = [
    "gemini-3.6-flash",
    "gemini-3.1-flash-lite",
    "gemini-3-flash-preview"
]

class AgronomicChatbotService:
    def __init__(self):
        self._pesticide_db = None
        self._load_pesticide_db()

    def _load_pesticide_db(self):
        try:
            db_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "src", "pesticide_database.json")
            if os.path.exists(db_path):
                with open(db_path, "r", encoding="utf-8") as f:
                    self._pesticide_db = json.load(f)
        except Exception as e:
            logger.warning(f"Could not load pesticide_database.json: {e}")

    def get_api_key(self) -> str:
        """Dynamically retrieve Gemini API key from environment."""
        key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
        if key:
            return key.strip()
        # Fallback: re-check .env file directly if needed
        env_file = os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env")
        if os.path.exists(env_file):
            try:
                with open(env_file, "r", encoding="utf-8") as f:
                    for line in f:
                        line = line.strip()
                        if line.startswith("GEMINI_API_KEY="):
                            return line.split("=", 1)[1].strip()
            except Exception:
                pass
        return ""

    def _build_prompt(self, user_message: str, recent_detection: dict = None) -> str:
        context_str = ""
        if recent_detection and isinstance(recent_detection, dict):
            pest = recent_detection.get("pest_label", recent_detection.get("label", "Unknown Pest"))
            crop = recent_detection.get("crop", "Crop")
            conf = recent_detection.get("confidence", 0.0)
            context_str = f"\n[Active Leaf Scan Context: Crop = {crop}, Detected Pest = {pest}, Severity/Confidence = {conf*100:.0f}%]"

        system_prompt = (
            "You are AgroGuard's Realtime AI Agronomic Advisor, an expert agricultural consultant specializing in crop health, "
            "pest identification, ICAR (Indian Council of Agricultural Research) pesticide guidelines, dosage calculations, "
            "and organic farming remedies for Rice, Cotton, Tomato, and Maize in India.\n"
            "Guidelines for response:\n"
            "1. Give direct, actionable, friendly, and structured advice using bold bullet points and clear emojis.\n"
            "2. Include exact chemical pesticide names, recommended dosage per liter/acre, and organic biopesticide alternatives when asking about pests.\n"
            "3. Remind farmers to verify spray dosages with local Krishi Vigyan Kendra (KVK) officers."
        )
        return f"{system_prompt}\n{context_str}\n\nUser Question: {user_message}"

    def answer_query(self, user_message: str, recent_detection: dict = None) -> str:
        """
        Generate contextual agronomic advice based on user question and recent detection context.
        Uses Gemini API via REST if GEMINI_API_KEY is present, or falls back to rule engine.
        """
        api_key = self.get_api_key()
        full_prompt = self._build_prompt(user_message, recent_detection)

        if api_key:
            for model_name in PREFERRED_MODELS:
                try:
                    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={api_key}"
                    payload = {
                        "contents": [{"parts": [{"text": full_prompt}]}]
                    }
                    req = urllib.request.Request(
                        url,
                        data=json.dumps(payload).encode("utf-8"),
                        headers={"Content-Type": "application/json"}
                    )
                    with urllib.request.urlopen(req, timeout=12) as response:
                        res_data = json.loads(response.read().decode("utf-8"))
                        candidates = res_data.get("candidates", [])
                        if candidates and "content" in candidates[0]:
                            parts = candidates[0]["content"].get("parts", [])
                            if parts and "text" in parts[0]:
                                return parts[0]["text"]
                except urllib.error.HTTPError as e:
                    err_body = e.read().decode("utf-8", errors="ignore")
                    logger.warning(f"Gemini API model {model_name} HTTP {e.code}: {err_body[:120]}")
                    if e.code in (400, 403):
                        logger.error(f"Gemini API Auth or format error on {model_name}: {err_body[:150]}")
                        break
                    # For 404, 429, 500, 503, continue to next model
                    continue
                except Exception as ex:
                    logger.warning(f"Error calling Gemini model {model_name}: {ex}")
                    continue

        return self._fallback_knowledge_engine(user_message, recent_detection)

    def stream_answer_query(self, user_message: str, recent_detection: dict = None):
        """
        Stream realtime response tokens chunk by chunk (SSE generator).
        """
        api_key = self.get_api_key()
        full_prompt = self._build_prompt(user_message, recent_detection)

        if api_key:
            for model_name in PREFERRED_MODELS:
                try:
                    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:streamGenerateContent?alt=sse&key={api_key}"
                    payload = {
                        "contents": [{"parts": [{"text": full_prompt}]}]
                    }
                    req = urllib.request.Request(
                        url,
                        data=json.dumps(payload).encode("utf-8"),
                        headers={"Content-Type": "application/json"}
                    )
                    has_yielded = False
                    with urllib.request.urlopen(req, timeout=12) as response:
                        for line in response:
                            line_str = line.decode("utf-8").strip()
                            if line_str.startswith("data: "):
                                data_json = json.loads(line_str[6:])
                                candidates = data_json.get("candidates", [])
                                if candidates and "content" in candidates[0]:
                                    parts = candidates[0]["content"].get("parts", [])
                                    for p in parts:
                                        if "text" in p and p["text"]:
                                            has_yielded = True
                                            yield f"data: {json.dumps({'chunk': p['text']})}\n\n"
                        if has_yielded:
                            yield f"data: {json.dumps({'done': True})}\n\n"
                            return
                except urllib.error.HTTPError as e:
                    err_body = e.read().decode("utf-8", errors="ignore")
                    logger.warning(f"Gemini Stream model {model_name} HTTP {e.code}: {err_body[:120]}")
                    if e.code in (400, 403):
                        break
                    continue
                except Exception as ex:
                    logger.warning(f"Stream error with Gemini {model_name}: {ex}")
                    continue

        # Fallback non-streaming chunked generator
        fallback_text = self._fallback_knowledge_engine(user_message, recent_detection)
        words = fallback_text.split(" ")
        for i in range(0, len(words), 3):
            chunk = " ".join(words[i:i+3]) + (" " if i+3 < len(words) else "")
            yield f"data: {json.dumps({'chunk': chunk})}\n\n"
        yield f"data: {json.dumps({'done': True})}\n\n"

    def _fallback_knowledge_engine(self, user_message: str, recent_detection: dict = None) -> str:
        context_str = ""
        target_pest_key = None
        if recent_detection and isinstance(recent_detection, dict):
            pest = recent_detection.get("pest_label", recent_detection.get("label", "Unknown Pest"))
            crop = recent_detection.get("crop", "Crop")
            conf = recent_detection.get("confidence", 0.0)
            context_str = f" [Active Scan: {crop} - {pest} at {conf*100:.0f}% confidence]"
            target_pest_key = pest.lower().replace(" ", "_")

        msg = user_message.lower().strip()

        # Greetings
        if msg in ["hi", "hello", "hey", "namaste", "good morning", "good evening", "help"]:
            return (f"👋 Namaste! Welcome to **AgroGuard AI Agronomic Support**!{context_str}\n\n"
                    "I am your ICAR-calibrated digital agronomist for **Rice, Cotton, Tomato, and Maize**.\n\n"
                    "Ask me about:\n"
                    "• **Pest Identification & Treatment** (Brown Planthopper, Pink Bollworm, Leaf Miner, Fall Armyworm, etc.)\n"
                    "• **Chemical Pesticides & Safe Dosage per Acre**\n"
                    "• **Bio-Pesticides & Organic Remedies** (Neem extract, Trichogramma, pheromone traps)\n"
                    "• **Balanced NPK Fertilizers & Irrigation Schedules**")

        # Fertilizer guidance
        if any(w in msg for w in ["fertilizer", "npk", "urea", "potash", "dap"]):
            return ("🌱 **ICAR Scientific Fertilizer Recommendations**:\n\n"
                    "• **🌾 Rice (Paddy)**: Recommended N:P:K is **120:60:60 kg/ha**. Apply full P & K as basal; split Nitrogen into 3 equal doses at basal, active tillering, and panicle initiation.\n"
                    "• **☁️ Cotton**: Recommended N:P:K is **120:60:60 kg/ha**. Top dress Urea at 30 and 60 DAS along with 0.5% Zinc Sulfate foliar spray.\n"
                    "• **🍅 Tomato**: Recommended N:P:K is **150:100:100 kg/ha** with 25 t/ha Farmyard Manure (FYM). Provide Boron (0.1%) spray during fruit set.\n"
                    "• **🌽 Maize**: Recommended N:P:K is **120:60:40 kg/ha**. Apply Nitrogen in 3 splits (basal, knee-high, and tasseling stages).\n\n"
                    "⚠️ *Always verify soil nutrient test values before final chemical application.*")

        # Search the offline ICAR database
        if self._pesticide_db and "pests" in self._pesticide_db:
            pests_dict = self._pesticide_db["pests"]

            # 1. Match active scan pest if query asks generic treatment question
            if target_pest_key:
                for k, info in pests_dict.items():
                    if target_pest_key in k or k in target_pest_key:
                        if any(w in msg for w in ["treat", "cure", "spray", "dose", "dosage", "chemical", "organic", "control", "remedy", "what to do"]):
                            return self._format_pest_advisory(k, info, context_str)

            # 2. Match pest names mentioned in query
            for k, info in pests_dict.items():
                pest_name_clean = info.get("pest_name", "").lower()
                clean_key = k.replace("_", " ").lower()
                # Check for key tokens in query
                tokens = clean_key.split()
                # If key phrase or specific pest token matches
                if (clean_key in msg or
                    (len(tokens) >= 2 and f"{tokens[-2]} {tokens[-1]}" in msg) or
                    (len(tokens) >= 1 and len(tokens[-1]) > 4 and tokens[-1] in msg)):
                    return self._format_pest_advisory(k, info, context_str)

        return (f"🤖 **AgroGuard AI Agronomic Advisory**{context_str}\n\n"
                "I specialize in ICAR-verified pest diagnosis, spray dosages, and organic remedies for:\n"
                "• **🌾 Rice**: Brown Planthopper, Stem Borer, Leaf Folder, Hispa, Blast\n"
                "• **☁️ Cotton**: Pink Bollworm, American Bollworm, Whitefly, Aphids, Jassids\n"
                "• **🍅 Tomato**: Leaf Miner (Tuta), Early Blight, Late Blight, Spider Mites\n"
                "• **🌽 Maize**: Fall Armyworm, Stem Borer, Leaf Blight\n\n"
                "👉 *Please specify your crop and pest name (e.g., 'How to treat Pink Bollworm in Cotton?') for exact spray dosage.*")

    def _format_pest_advisory(self, pest_key: str, info: dict, context_str: str) -> str:
        crop = info.get("crop", "Crop")
        pest_name = info.get("pest_name", pest_key.replace("_", " ").title())
        pesticide = info.get("pesticide_name", "Consult ICAR package of practices")
        dosage = info.get("dosage", "Follow product label instructions")
        method = info.get("application_method", "Foliar spray during early infestation stage")
        organic = info.get("organic_alternative", "Neem-based organic formulation (NSKE 5%)")

        crop_emoji = "🌾" if crop.lower() == "rice" else "☁️" if crop.lower() == "cotton" else "🍅" if crop.lower() == "tomato" else "🌽"

        return (
            f"{crop_emoji} **ICAR Advisory: {pest_name} in {crop}**{context_str}\n\n"
            f"• **Recommended Chemical**: {pesticide}\n"
            f"• **Safe Dosage**: {dosage}\n"
            f"• **Application Method**: {method}\n"
            f"• **Organic / Biological Alternative**: {organic}\n\n"
            f"⚠️ **Agronomist Safety Notice**: *Always wear protective mask and gloves. Verify exact regional chemical compatibility with your local Krishi Vigyan Kendra (KVK) officer.*"
        )
