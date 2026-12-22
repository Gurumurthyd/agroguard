"""
AgroGuard Backend - Realtime AI Agronomic Chatbot Assistant Service
===================================================================
Powered by Google Gemini API with Focused Direct-Answer Knowledge Engine.
Answers ONLY agricultural questions, provides exact crop spray recommendations (even with typos),
and politely rejects off-topic queries like sports/celebrities.
"""

import os
import time
import json
import re
import urllib.request
import urllib.error
import logging

logger = logging.getLogger("AgroGuardChatbot")
logger.setLevel(logging.INFO)

PREFERRED_MODELS = [
    "gemini-2.5-flash",
    "gemini-flash-latest",
    "gemini-2.5-flash-lite",
    "gemini-2.5-pro",
]

# Agriculture domain keyword list to filter off-topic questions
AGRI_KEYWORDS = (
    r'\b(rice|paddy|cotton|tomato|maize|corn|wheat|chili|chilli|chilly|sugarcane|potato|onion|pulse|pulses|'
    r'crop|crops|plant|plants|leaf|leaves|seed|seeds|soil|farm|farmer|farming|field|agriculture|'
    r'spray|sppray|sray|sprey|spry|spraying|medicine|treatment|remedy|chemical|pesticide|herbicide|fungicide|insecticide|'
    r'pest|pests|worm|worms|bug|bugs|insect|insects|fungus|fungal|disease|blight|blast|rot|wilt|curl|rust|mildew|'
    r'yellow|yellowing|pale|spot|spots|holes|chlorosis|'
    r'fertilizer|fertilizers|npk|urea|dap|potash|mop|zinc|boron|calcium|fym|manure|compost|vermicompost|'
    r'train|training|stake|staking|trellis|trellising|sucker|suckers|prune|pruning|'
    r'water|watering|irrigate|irrigation|drip|flood|waterlog|waterlogging|'
    r'sow|sowing|nursery|transplant|seed rate|germination|'
    r'jeevamrut|jeevamrutha|neem|panchagavya|organic|bio|trap|traps|pheromone|'
    r'pm-kisan|pm kisan|kcc|kisan|subsidy|scheme|pmfby|mandi|harvest|grain|yield|flower drop|fruit drop)\b'
)

class AgronomicChatbotService:
    def __init__(self):
        self._pesticide_db = None
        self._load_pesticide_db()

    def _load_pesticide_db(self):
        try:
            db_paths = [
                os.path.join(os.path.dirname(os.path.dirname(__file__)), "backend", "pesticide_database.json"),
                os.path.join(os.path.dirname(__file__), "pesticide_database.json"),
                os.path.join(os.path.dirname(os.path.dirname(__file__)), "src", "pesticide_database.json")
            ]
            for db_path in db_paths:
                if os.path.exists(db_path):
                    with open(db_path, "r", encoding="utf-8") as f:
                        self._pesticide_db = json.load(f)
                        logger.info(f"Loaded pesticide database from {db_path}")
                        break
        except Exception as e:
            logger.warning(f"Could not load pesticide_database.json: {e}")

    def get_api_key(self) -> str:
        """Dynamically retrieve Gemini API key from environment or .env file."""
        key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
        if key and len(key.strip()) > 10:
            return key.strip()
        
        env_files = [
            os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"),
            os.path.join(os.path.dirname(__file__), ".env")
        ]
        for env_file in env_files:
            if os.path.exists(env_file):
                try:
                    with open(env_file, "r", encoding="utf-8") as f:
                        for line in f:
                            line = line.strip()
                            if line.startswith("GEMINI_API_KEY=") or line.startswith("GOOGLE_API_KEY="):
                                val = line.split("=", 1)[1].strip().strip('"').strip("'")
                                if len(val) > 10:
                                    return val
                except Exception:
                    pass
        return ""

    def _build_prompt(self, user_message: str, recent_detection: dict = None) -> str:
        context_str = ""
        if recent_detection and isinstance(recent_detection, dict):
            pest = recent_detection.get("pest_label", recent_detection.get("label", "Unknown Pest"))
            crop = recent_detection.get("crop", "Crop")
            conf = recent_detection.get("confidence", 0.0)
            context_str = f"\n[Leaf Scan Context: Crop = {crop}, Detected Pest = {pest}, Confidence = {conf*100:.0f}%]"

        system_prompt = (
            "You are AgroGuard's AI Agronomic Assistant, specialized strictly in agriculture and farming.\n"
            "STRICT RULES:\n"
            "1. If the user asks a non-agricultural question (e.g. sports, celebrities, movies, general trivia), "
            "politely state that you only answer crop and farming questions.\n"
            "2. ANSWER ONLY THE PARTICULAR QUESTION ASKED. Do NOT provide unasked info or other crops.\n"
            "3. Keep the answer SHORT, SIMPLE, and DIRECT so ordinary farmers understand immediately.\n"
            "4. For pest management, always recommend the safer biological/organic cure first (e.g. Neem NSKE 5%, Trichogramma, biopesticides) as the primary better cure, followed by the calibrated minimal chemical dosage (with exact per Liter and 15L knapsack pump ratio) only if economic threshold is exceeded.\n"
            "5. If asked 'how to', provide 2-3 simple numbered steps."
        )
        return f"{system_prompt}\n{context_str}\n\nUser Question: {user_message}"

    def answer_query(self, user_message: str, recent_detection: dict = None) -> str:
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
                                return parts[0]["text"].strip()
                except urllib.error.HTTPError as e:
                    logger.warning(f"Gemini API model {model_name} HTTP {e.code}")
                    if e.code in (400, 403):
                        break
                    continue
                except Exception as ex:
                    logger.warning(f"Error calling Gemini model {model_name}: {ex}")
                    continue

        return self._fallback_knowledge_engine(user_message, recent_detection)

    def stream_answer_query(self, user_message: str, recent_detection: dict = None):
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
                    logger.warning(f"Gemini Stream model {model_name} HTTP {e.code}")
                    if e.code in (400, 403):
                        break
                    continue
                except Exception as ex:
                    logger.warning(f"Stream error with Gemini {model_name}: {ex}")
                    continue

        fallback_text = self._fallback_knowledge_engine(user_message, recent_detection)
        words = fallback_text.split(" ")
        for i in range(0, len(words), 3):
            chunk = " ".join(words[i:i+3]) + (" " if i+3 < len(words) else "")
            yield f"data: {json.dumps({'chunk': chunk})}\n\n"
        yield f"data: {json.dumps({'done': True})}\n\n"

    def _fallback_knowledge_engine(self, user_message: str, recent_detection: dict = None) -> str:
        msg = user_message.lower().strip()

        # -------------------------------------------------------------
        # 1. Greetings
        # -------------------------------------------------------------
        if re.search(r'\b(hi|hello|hey|namaste|hola|yo|good morning|good afternoon|good evening)\b', msg) or re.search(r'\b(who are you|what can you do)\b', msg):
            return (
                "👋 **Namaste! Hello!**\n\n"
                "I am your **AgroGuard AI Assistant**. How can I help you today?\n\n"
                "You can ask me simple questions like:\n"
                "• *Suggest spray for rice*\n"
                "• *How to train tomato plants?*\n"
                "• *Why are my leaves yellow?*\n"
                "• *Pink Bollworm spray dosage?*\n"
                "• *How to make Jeevamrut?*"
            )

        # -------------------------------------------------------------
        # 2. Check for Non-Agricultural / Off-Topic Queries (e.g. "kl rahul", sports, celebrities)
        # -------------------------------------------------------------
        has_agri_context = bool(re.search(AGRI_KEYWORDS, msg))
        if not has_agri_context:
            return (
                "🌾 **AgroGuard Agricultural Assistant:**\n\n"
                "I am an AI assistant specialized **only in agriculture and farming**!\n\n"
                "I cannot answer questions about sports, celebrities, or general topics. Please ask me about:\n"
                "• **Crops** (Rice, Cotton, Tomato, Maize, Wheat, Chili, etc.)\n"
                "• **Pests & Diseases** (symptoms, spray medicines, dosages)\n"
                "• **Fertilizers & Soil Health** (NPK schedules, Urea, DAP)\n"
                "• **Plant Care** (training/staking, pruning, irrigation)\n"
                "• **Organic Farming** (Jeevamrut, Neem oil, traps)"
            )

        # -------------------------------------------------------------
        # 3. Crop-Specific Spray Recommendations (Handles typos like "sppray", "sray", "sprey")
        # -------------------------------------------------------------
        is_spray_query = bool(re.search(r'\b(spray|sppray|sray|sprey|spry|spraying|medicine|treatment|remedy|chemical|pesticide|suggest spray)\b', msg))

        if is_spray_query:
            # Rice / Paddy
            if re.search(r'\b(rice|paddy)\b', msg):
                return (
                    "🌾 **Recommended Sprays for Rice (Paddy):**\n\n"
                    "• **For Leaf Folder & Stem Borer (Worms)**: Spray **Chlorantraniliprole 18.5% SC @ 0.3 ml/L** (Add **4.5 ml** in a 15L spray pump).\n"
                    "• **For Blast & Leaf Spot (Fungus)**: Spray **Tricyclazole 75% WP @ 0.6 g/L** (Add **9 grams** in a 15L pump).\n"
                    "• **For Brown Planthopper (BPH)**: Spray **Pymetrozine 50% WG @ 0.6 g/L** directed at the base of stems.\n"
                    "• **Organic Spray**: Spray **Neem oil (3000 ppm) @ 3 ml/L**.\n\n"
                    "⏰ Spray early morning (7–10 AM) or late evening. Always wear a mask!"
                )
            # Cotton
            if re.search(r'\b(cotton)\b', msg):
                return (
                    "☁️ **Recommended Sprays for Cotton:**\n\n"
                    "• **For Pink Bollworm**: Spray **Emamectin Benzoate 5% SG @ 0.5 g/L** (Add **7.5 grams** in a 15L spray pump).\n"
                    "• **For Whiteflies & Aphids (Sucking pests)**: Spray **Acetamiprid 20% SP @ 0.3 g/L** or Imidacloprid @ 0.5 ml/L.\n"
                    "• **For Boll Rot (Fungus)**: Spray **Copper Oxychloride 50% WP @ 2.5 g/L** (35g in 15L pump).\n"
                    "• **Organic**: Install 5–8 pheromone traps/acre and spray **Neem oil 3000 ppm @ 3 ml/L**."
                )
            # Tomato
            if re.search(r'\b(tomato)\b', msg):
                return (
                    "🍅 **Recommended Sprays for Tomato:**\n\n"
                    "• **For Fruit Borer & Leaf Miner**: Spray **Chlorantraniliprole 18.5% SC @ 0.3 ml/L** (Add **4.5 ml** in a 15L pump).\n"
                    "• **For Early/Late Blight**: Spray **Mancozeb 75% WP @ 2.5 g/L** (Add **35-40 grams** in a 15L pump).\n"
                    "• **For Whiteflies & Leaf Curl**: Spray **Acetamiprid 20% SP @ 0.3 g/L** + install yellow sticky traps.\n"
                    "• **To Stop Flower Drop**: Spray **Planofix (NAA) @ 1 ml per 4.5 L water** (3.5 ml in 15L pump)."
                )
            # Maize / Corn
            if re.search(r'\b(maize|corn)\b', msg):
                return (
                    "🌽 **Recommended Sprays for Maize (Corn):**\n\n"
                    "• **For Fall Armyworm & Stem Borer**: Spray **Chlorantraniliprole 18.5% SC @ 0.4 ml/L** (Add **6 ml** in a 15L pump) directed directly into the central leaf whorl.\n"
                    "• **Organic Alternative**: Apply dry sand or spray **Bt (Bacillus thuringiensis) @ 2 g/L** into whorls."
                )
            # Chili
            if re.search(r'\b(chili|chilli|chilly)\b', msg):
                return (
                    "🌶️ **Recommended Sprays for Chili:**\n\n"
                    "• **For Thrips & Mites (Upward leaf curl)**: Spray **Fipronil 5% SC @ 2 ml/L** (30 ml in 15L pump) or **Diafenthiuron 50% WP @ 1.2 g/L**.\n"
                    "• **For Anthracnose / Fruit Rot**: Spray **Azoxystrobin 23% SC @ 1 ml/L** (15 ml in 15L pump).\n"
                    "• **Organic**: Install blue sticky traps (10/acre) and spray Neem oil (3 ml/L)."
                )
            # Wheat
            if re.search(r'\b(wheat)\b', msg):
                return (
                    "🌾 **Recommended Sprays for Wheat:**\n\n"
                    "• **For Yellow/Brown Rust (Fungus)**: Spray **Propiconazole 25% EC @ 1 ml/L** (Add **15 ml** in a 15L pump).\n"
                    "• **For Aphids**: Spray **Thiamethoxam 25% WG @ 0.3 g/L** (4.5 g in 15L pump)."
                )

        # -------------------------------------------------------------
        # 4. "What is [X]?" Definitions (Short & Simple)
        # -------------------------------------------------------------
        if re.search(r'\bwhat is (a |an )?pesticide\b', msg):
            return (
                "🧪 **What is a Pesticide?**\n\n"
                "A **pesticide** is a medicine or chemical used to protect crops by killing or controlling harmful pests (insects, fungus, or weeds) that damage plants.\n\n"
                "• **Insecticide**: Kills harmful bugs (caterpillars, aphids)\n"
                "• **Fungicide**: Cures fungal diseases (blight, rot, rust)\n"
                "• **Herbicide**: Destroys unwanted wild grass and weeds"
            )

        if re.search(r'\bwhat is (a |an )?herbicide\b', msg):
            return (
                "🌿 **What is a Herbicide?**\n\n"
                "A **herbicide** (weed killer) is a spray used to kill unwanted wild grasses and weeds in your field so they do not steal water and fertilizers from your crops."
            )

        if re.search(r'\bwhat is (a |an )?fungicide\b', msg):
            return (
                "🛡️ **What is a Fungicide?**\n\n"
                "A **fungicide** is a spray medicine that stops fungal plant diseases like leaf spots, mildew, blast, and root rot."
            )

        if re.search(r'\bwhat is (a |an )?fertilizer\b', msg):
            return (
                "🌱 **What is a Fertilizer?**\n\n"
                "A **fertilizer** is plant food added to soil to give crops essential nutrients like Nitrogen (N) for green growth, Phosphorus (P) for strong roots, and Potassium (K) for big fruits and grain."
            )

        # -------------------------------------------------------------
        # 5. How to Train & Support Plants (Tomato, Creepers, Vegetables)
        # -------------------------------------------------------------
        if re.search(r'\b(train|training|stake|staking|trellis|trellising|sucker|suckers)\b', msg):
            plant = "Tomato" if "tomato" in msg else "Creeper / Vine" if any(w in msg for w in ["creeper", "vine", "gourd", "cucumber"]) else "Plant"
            return (
                f"🌿 **How to Train & Stake {plant} Plants (Simple 3 Steps):**\n\n"
                "1. **Put Support Poles**: Drive a 6-foot wooden or bamboo pole 1 foot deep into the ground next to each plant.\n"
                "2. **Pinch Off Side Suckers**: Use your fingers to pinch off small side shoots that grow between the main stem and leaf branches. Keep 1 or 2 main stems.\n"
                "3. **Tie Loosely**: Tie the stem to the pole with soft twine in a loose **Figure-8 shape** so the stem has room to grow thicker.\n\n"
                "👉 *Why do this?* It keeps fruits off wet soil, stops rot, and gives you **30–40% more yield**."
            )

        # -------------------------------------------------------------
        # 6. How to Mix & Spray in a 15-Liter Backpack Tank
        # -------------------------------------------------------------
        if re.search(r'\b(how to spray|mix pesticide|mixing|spray pump|15 liter|16 liter|15l|16l|knapsack)\b', msg):
            return (
                "🧪 **How to Mix Pesticide in a 15-Liter Spray Pump:**\n\n"
                "1. **Pre-Mix First**: Take 2 liters of water in a small bucket, add your measured chemical dose, and stir well with a stick.\n"
                "2. **Fill Half Tank**: Fill your 15L pump half full (about 7 liters) with clean water.\n"
                "3. **Add & Fill Up**: Pour in the bucket mixture through the pump filter, then fill with water up to the 15L mark.\n"
                "4. **Spray Timing**: Spray early morning (7–10 AM) or late evening (4–6 PM). Always wear a mask and gloves!"
            )

        # -------------------------------------------------------------
        # 7. Why are Leaves Yellow? (Direct diagnosis)
        # -------------------------------------------------------------
        if re.search(r'\b(yellow|yellowing|leaf turning yellow|leaves are yellow|pale leaf)\b', msg):
            return (
                "🍃 **Why Leaves Turn Yellow & What to Do:**\n\n"
                "• **Bottom leaves yellow?** ➡️ **Nitrogen deficiency**. Apply **Urea @ 25 kg/acre** or spray 1% Urea (150g in 15L pump).\n"
                "• **Brown rusty patches with yellow?** ➡️ **Zinc deficiency**. Spray **Zinc Sulfate (21%) @ 5 g/L** (75g in 15L pump).\n"
                "• **Top young leaves yellow with green veins?** ➡️ **Iron deficiency**. Spray **Ferrous Sulfate @ 5 g/L**.\n"
                "• **Curled yellow leaves with tiny bugs?** ➡️ **Sucking pests (whiteflies/aphids)**. Spray **Imidacloprid 17.8% SL @ 0.5 ml/L** (7.5 ml in 15L pump) or Neem oil.\n"
                "• **Yellowing after heavy rain?** ➡️ **Waterlogged roots**. Drain standing water immediately."
            )

        # -------------------------------------------------------------
        # 8. Specific Pest or Disease Query
        # -------------------------------------------------------------
        if self._pesticide_db and "pests" in self._pesticide_db:
            pests_dict = self._pesticide_db["pests"]
            for k, info in pests_dict.items():
                pest_name_clean = info.get("pest_name", "").lower()
                clean_key = k.replace("_", " ").lower()
                tokens = clean_key.split()
                if (clean_key in msg or
                    pest_name_clean in msg or
                    (len(tokens) >= 2 and f"{tokens[-2]} {tokens[-1]}" in msg) or
                    (len(tokens) >= 1 and len(tokens[-1]) > 4 and re.search(rf'\b{re.escape(tokens[-1])}\b', msg))):
                    return self._format_single_pest_answer(info)

        # -------------------------------------------------------------
        # 9. How to Make Jeevamrut
        # -------------------------------------------------------------
        if re.search(r'\b(jeevamrut|jeevamrutha)\b', msg):
            return (
                "🌿 **How to Make Jeevamrut (For 1 Acre):**\n\n"
                "• **Ingredients**: 10 kg cow dung + 10 Liters cow urine + 2 kg Jaggery (Gur) + 2 kg Besan (gram flour) + a handful of soil + 200 L water.\n"
                "• **Steps**:\n"
                "  1. Mix everything in a 200L plastic drum kept in shade.\n"
                "  2. Stir clockwise with a stick for 2 minutes every morning and evening.\n"
                "  3. Cover with a jute sack and ferment for **48 hours (2 days)**.\n"
                "• **Application**: Pour 200 L/acre with irrigation water, or filter and spray on leaves diluted 1:10 with water."
            )

        # -------------------------------------------------------------
        # 10. Fertilizer Schedules
        # -------------------------------------------------------------
        if re.search(r'\b(fertilizer|npk|urea|dap)\b', msg):
            if re.search(r'\b(rice|paddy)\b', msg):
                return (
                    "🌾 **Rice (Paddy) Fertilizer Schedule (Per Acre):**\n\n"
                    "1. **At Sowing/Transplanting (Basal)**: 1 bag DAP (50 kg) + 25 kg Potash (MOP) + 10 kg Zinc Sulfate.\n"
                    "2. **At 25-30 Days (Tillering)**: Top-dress **25 kg Urea**.\n"
                    "3. **At 50-60 Days (Panicle emergence)**: Top-dress **25 kg Urea** + 15 kg Potash."
                )
            if re.search(r'\b(cotton)\b', msg):
                return (
                    "☁️ **Cotton Fertilizer Schedule (Per Acre):**\n\n"
                    "1. **At Sowing**: 1 bag DAP (50 kg) + 25 kg Potash + 10 kg Magnesium Sulfate.\n"
                    "2. **At 35 Days**: Top-dress **30 kg Urea**.\n"
                    "3. **At 65 Days**: Top-dress **25 kg Urea**; foliar spray 0:52:34 (5 g/L) + Boron (1 g/L)."
                )
            if re.search(r'\b(tomato)\b', msg):
                return (
                    "🍅 **Tomato Fertilizer Schedule (Per Acre):**\n\n"
                    "1. **At Planting**: 5 tons manure + 50 kg DAP + 25 kg Potash.\n"
                    "2. **At 30 Days**: Top-dress 25 kg Urea.\n"
                    "3. **At Flowering**: Spray **Borax (1 g/L)** to stop flower drop."
                )
            if re.search(r'\b(maize|corn)\b', msg):
                return (
                    "🌽 **Maize Fertilizer Schedule (Per Acre):**\n\n"
                    "1. **At Sowing**: 50 kg DAP + 25 kg Potash + 20 kg Urea.\n"
                    "2. **At Knee-High Stage (30 days)**: Top-dress **40 kg Urea**.\n"
                    "3. **At Tasseling**: Top-dress **20 kg Urea**."
                )
            return (
                "🌱 **General Fertilizer Advice:**\n\n"
                "• Apply full Phosphorus (DAP) at sowing time.\n"
                "• Split Nitrogen (Urea) into 2 or 3 doses during active plant growth.\n"
                "👉 *Tell me your crop (Rice, Cotton, Tomato, Maize) for exact bags per acre!*"
            )

        # -------------------------------------------------------------
        # 11. Flower drop
        # -------------------------------------------------------------
        if re.search(r'\b(flower drop|fruit drop|stop flower|drop flower)\b', msg):
            return (
                "🌸 **How to Stop Flower & Fruit Drop:**\n\n"
                "1. **Spray Planofix (NAA)**: Mix **1 ml in 4.5 Liters of water** (approx. 3.5 ml in a 15L spray pump). Spray at the start of flowering.\n"
                "2. **Spray Boron**: Mix **Boron 20% @ 1 gram per Liter** (15g in 15L pump) to improve pollination and fruit setting.\n"
                "3. **Watering Tip**: Keep soil evenly moist; do not let the field go completely dry during flowering."
            )

        # -------------------------------------------------------------
        # 12. Government Schemes (PM-KISAN / KCC)
        # -------------------------------------------------------------
        if re.search(r'\b(pm-kisan|pm kisan|kisan scheme)\b', msg):
            return (
                "🏛️ **PM-KISAN Scheme:**\n\n"
                "• **Benefit**: **₹6,000 per year** sent directly to the farmer's bank account in 3 installments of ₹2,000.\n"
                "• **Who can apply**: All land-owning farmer families.\n"
                "• **How to Apply**: Register at **pmkisan.gov.in** or visit your nearest CSC center with your Aadhaar, land passbook, and bank account."
            )

        if re.search(r'\b(kcc|kisan credit card)\b', msg):
            return (
                "💳 **Kisan Credit Card (KCC):**\n\n"
                "• **Benefit**: Low-interest crop loan up to ₹3,00,000 at only **4% annual interest rate** (with timely repayment).\n"
                "• **Where to apply**: Visit any nationalized bank branch or your local cooperative society."
            )

        # -------------------------------------------------------------
        # 13. General Farming Guidance for Unmatched Agri Questions
        # -------------------------------------------------------------
        return (
            f"🚜 **AgroGuard Farming Advice for:** *\"{user_message.strip()}\"*\n\n"
            "1. **Direct Action**: Check plant leaves and soil moisture carefully before taking action.\n"
            "2. **Spray Dosage**: If using crop sprays, mix 1 to 2 ml (or grams) per Liter of water (15–30 ml in a 15L backpack pump).\n"
            "3. **Safe Timing**: Always spray during early morning (7–10 AM) or late evening. Wear a mask and gloves.\n"
            "4. **Organic Option**: Spray **Neem oil (3 ml/L)** or **Jeevamrut** for natural protection."
        )

    def _format_single_pest_answer(self, info: dict) -> str:
        crop = info.get("crop", "Crop")
        pest_name = info.get("pest_name", "Pest")
        pesticide = info.get("pesticide_name", "Consult recommended pesticide")
        dosage = info.get("dosage", "Follow label instructions")
        method = info.get("application_method", "Foliar spray")
        organic = info.get("organic_alternative", "Neem oil spray (NSKE 5%)")

        dose_hint = ""
        dose_match = re.search(r'([0-9\.]+)\s*(ml|g|gram)', dosage, re.IGNORECASE)
        if dose_match:
            try:
                num = float(dose_match.group(1))
                unit = dose_match.group(2)
                pump_dose = num * 15
                dose_hint = f" (👉 Add **{pump_dose:g} {unit}** in a standard 15-Liter spray pump)"
            except Exception:
                pass

        return (
            f"🐛 **Treatment for {pest_name} ({crop}):**\n\n"
            f"• **Chemical Medicine**: **{pesticide}**\n"
            f"• **Exact Dosage**: **{dosage}**{dose_hint}\n"
            f"• **How to Apply**: {method}\n"
            f"• **Organic Alternative**: {organic}\n\n"
            f"⏰ **Best Timing**: Spray early morning (7–10 AM) or late evening (4–6 PM). Always wear a mask and gloves."
        )

    def stream_answer_query(self, user_message: str, recent_detection: dict = None):
        """Streams the AI agronomist answer in SSE chunks for realtime typing effect."""
        try:
            full_reply = self.answer_query(user_message=user_message, recent_detection=recent_detection)
            tokens = re.split(r'(\s+)', full_reply)
            for i in range(0, len(tokens), 4):
                chunk = "".join(tokens[i:i+4])
                if chunk:
                    yield f"data: {json.dumps({'chunk': chunk})}\n\n"
                    time.sleep(0.015)
        except Exception as e:
            logger.exception(f"Error in stream_answer_query: {e}")
            fallback = self.answer_query(user_message=user_message, recent_detection=recent_detection)
            yield f"data: {json.dumps({'chunk': fallback})}\n\n"
