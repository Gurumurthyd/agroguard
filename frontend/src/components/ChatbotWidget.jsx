import React, { useState, useEffect, useRef } from 'react';
import { Bot, User, Sparkles, Send, X, GripVertical, Zap, RotateCcw, RefreshCw } from 'lucide-react';

/**
 * Lightweight Rich Formatted Markdown Renderer for Agronomic Chat Advice
 */
function FormattedMessage({ text, isStreaming }) {
  if (!text) return null;

  const lines = text.split('\n');
  const elements = [];
  let currentList = [];
  let listType = null; // 'ul' | 'ol'

  const flushList = () => {
    if (currentList.length > 0) {
      if (listType === 'ol') {
        elements.push(
          <ol key={`ol-${elements.length}`} className="my-1.5 space-y-1 list-decimal list-inside pl-1 text-slate-800 dark:text-slate-200 font-medium">
            {currentList.map((item, i) => (
              <li key={i} className="leading-relaxed">{formatInline(item)}</li>
            ))}
          </ol>
        );
      } else {
        elements.push(
          <ul key={`ul-${elements.length}`} className="my-1.5 space-y-1.5 text-slate-800 dark:text-slate-200 font-medium">
            {currentList.map((item, i) => (
              <li key={i} className="flex items-start gap-2 leading-relaxed">
                <span className="text-emerald-600 dark:text-emerald-400 font-extrabold shrink-0 text-xs mt-0.5">•</span>
                <span className="flex-1">{formatInline(item)}</span>
              </li>
            ))}
          </ul>
        );
      }
      currentList = [];
      listType = null;
    }
  };

  function formatInline(str) {
    if (!str) return null;
    // Split by **bold**, `code`, and *italic*
    const regex = /(\*\*.*?\*\*|`.*?`|\*.*?\*)/g;
    const splitArr = str.split(regex);

    return splitArr.map((seg, idx) => {
      if (seg.startsWith('**') && seg.endsWith('**') && seg.length >= 4) {
        return (
          <strong key={idx} className="font-extrabold text-emerald-700 dark:text-emerald-300">
            {seg.slice(2, -2)}
          </strong>
        );
      }
      if (seg.startsWith('`') && seg.endsWith('`') && seg.length >= 2) {
        return (
          <code key={idx} className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-950 text-emerald-800 dark:text-emerald-300 font-mono text-[11px] border border-slate-300 dark:border-white/10 font-bold">
            {seg.slice(1, -1)}
          </code>
        );
      }
      if (seg.startsWith('*') && seg.endsWith('*') && seg.length >= 2) {
        return (
          <em key={idx} className="italic text-slate-700 dark:text-slate-300">
            {seg.slice(1, -1)}
          </em>
        );
      }
      return seg;
    });
  }

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flushList();
      continue;
    }

    // Horizontal rule
    if (trimmed === '---' || trimmed === '***') {
      flushList();
      elements.push(<hr key={`hr-${i}`} className="border-slate-300 dark:border-white/10 my-2.5" />);
      continue;
    }

    // Headers
    if (trimmed.startsWith('### ')) {
      flushList();
      elements.push(
        <h4 key={`h4-${i}`} className="font-extrabold text-xs uppercase tracking-wider mt-2.5 mb-1 text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
          {formatInline(trimmed.slice(4))}
        </h4>
      );
      continue;
    }

    if (trimmed.startsWith('## ')) {
      flushList();
      elements.push(
        <h3 key={`h3-${i}`} className="font-extrabold text-sm text-slate-900 dark:text-white mt-3 mb-1.5 flex items-center gap-1.5">
          {formatInline(trimmed.slice(3))}
        </h3>
      );
      continue;
    }

    // Warning / ICAR alert callout card
    if (
      trimmed.startsWith('⚠️') ||
      trimmed.toLowerCase().startsWith('> [!warning]') ||
      trimmed.toLowerCase().startsWith('> [!note]') ||
      trimmed.toLowerCase().startsWith('> note:')
    ) {
      flushList();
      const alertContent = trimmed
        .replace(/^>\s*(\[!warning\]|\[!note\])?/i, '')
        .trim();
      elements.push(
        <div
          key={`alert-${i}`}
          className="my-2 p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-[11px] leading-relaxed flex items-start gap-2 shadow-sm font-medium"
        >
          <span className="shrink-0 mt-0.5 text-sm">⚠️</span>
          <div className="flex-1">{formatInline(alertContent.replace(/^⚠️\s*/, ''))}</div>
        </div>
      );
      continue;
    }

    // Bullet items
    const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      if (listType !== 'ul') {
        flushList();
        listType = 'ul';
      }
      currentList.push(bulletMatch[1]);
      continue;
    }

    // Numbered items
    const numMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
    if (numMatch) {
      if (listType !== 'ol') {
        flushList();
        listType = 'ol';
      }
      currentList.push(numMatch[2]);
      continue;
    }

    // Regular paragraph
    flushList();
    elements.push(
      <p key={`p-${i}`} className="my-1 text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
        {formatInline(trimmed)}
      </p>
    );
  }
  flushList();

  return (
    <div className="space-y-0.5 text-xs">
      {elements}
      {isStreaming && (
        <span className="inline-block w-1.5 h-3 ml-1 bg-emerald-500 dark:bg-emerald-400 animate-pulse align-middle rounded-sm" />
      )}
    </div>
  );
}

function getLocalAnswer(rawMsg) {
  const msg = (rawMsg || '').toLowerCase().trim();

  // 1. Greetings
  if (/\b(hi|hello|hey|namaste|hola|yo|good morning|good afternoon|good evening)\b/.test(msg) || /\b(who are you|what can you do)\b/.test(msg)) {
    return "👋 **Namaste! Hello!**\n\nI am your **AgroGuard AI Assistant**. How can I help you today?\n\nAsk me any question like:\n• *Suggest spray for rice*\n• *How to train tomato plants?*\n• *Why are my leaves yellow?*\n• *Pink Bollworm spray dosage?*\n• *How to make Jeevamrut?*";
  }

  // 2. Filter Non-Agricultural / Off-Topic Queries (e.g. "kl rahul", sports, celebrities, movies)
  const AGRI_CHECK = /\b(rice|paddy|cotton|tomato|maize|corn|wheat|chili|chilli|chilly|sugarcane|potato|onion|pulse|pulses|crop|crops|plant|plants|leaf|leaves|seed|seeds|soil|farm|farmer|farming|field|agriculture|spray|sppray|sray|sprey|spry|spraying|medicine|treatment|remedy|chemical|pesticide|herbicide|fungicide|insecticide|pest|pests|worm|worms|bug|bugs|insect|insects|fungus|fungal|disease|blight|blast|rot|wilt|curl|rust|mildew|yellow|yellowing|pale|spot|spots|holes|chlorosis|fertilizer|fertilizers|npk|urea|dap|potash|mop|zinc|boron|calcium|fym|manure|compost|vermicompost|train|training|stake|staking|trellis|trellising|sucker|suckers|prune|pruning|water|watering|irrigate|irrigation|drip|flood|waterlog|waterlogging|sow|sowing|nursery|transplant|seed rate|germination|jeevamrut|jeevamrutha|neem|panchagavya|organic|bio|trap|traps|pheromone|pm-kisan|pm kisan|kcc|kisan|subsidy|scheme|pmfby|mandi|harvest|grain|yield|flower drop|fruit drop)\b/i;
  if (!AGRI_CHECK.test(msg)) {
    return "🌾 **AgroGuard Agricultural Assistant:**\n\nI am an AI assistant specialized **only in agriculture and farming**!\n\nI cannot answer questions about sports, celebrities, or general topics. Please ask me about:\n• **Crops** (Rice, Cotton, Tomato, Maize, Wheat, Chili, etc.)\n• **Pests & Diseases** (symptoms, spray medicines, dosages)\n• **Fertilizers & Soil Health** (NPK schedules, Urea, DAP)\n• **Plant Care** (training/staking, pruning, irrigation)\n• **Organic Farming** (Jeevamrut, Neem oil, traps)";
  }

  // 3. Crop-Specific Spray Recommendations (Handles typos like "sppray", "sray", "sprey")
  if (/\b(spray|sppray|sray|sprey|spry|spraying|medicine|treatment|remedy|chemical|pesticide)\b/.test(msg)) {
    if (/\b(rice|paddy)\b/.test(msg)) {
      return "🌾 **Recommended Sprays for Rice (Paddy):**\n\n• **For Leaf Folder & Stem Borer (Worms)**: Spray **Chlorantraniliprole 18.5% SC @ 0.3 ml/L** (Add **4.5 ml** in a 15L spray pump).\n• **For Blast & Leaf Spot (Fungus)**: Spray **Tricyclazole 75% WP @ 0.6 g/L** (Add **9 grams** in a 15L pump).\n• **For Brown Planthopper (BPH)**: Spray **Pymetrozine 50% WG @ 0.6 g/L** directed at stem bases.\n• **Organic Spray**: Spray **Neem oil (3000 ppm) @ 3 ml/L**.\n\n⏰ Spray early morning (7–10 AM) or late evening. Always wear a mask!";
    }
    if (/\b(cotton)\b/.test(msg)) {
      return "☁️ **Recommended Sprays for Cotton:**\n\n• **For Pink Bollworm**: Spray **Emamectin Benzoate 5% SG @ 0.5 g/L** (Add **7.5 g** in a 15L spray pump).\n• **For Whiteflies & Aphids**: Spray **Acetamiprid 20% SP @ 0.3 g/L** or Imidacloprid @ 0.5 ml/L.\n• **Organic**: Install 5–8 pheromone traps/acre and spray **Neem oil 3000 ppm @ 3 ml/L**.";
    }
    if (/\b(tomato)\b/.test(msg)) {
      return "🍅 **Recommended Sprays for Tomato:**\n\n• **For Fruit Borer & Leaf Miner**: Spray **Chlorantraniliprole 18.5% SC @ 0.3 ml/L** (Add **4.5 ml** in a 15L pump).\n• **For Early/Late Blight**: Spray **Mancozeb 75% WP @ 2.5 g/L** (Add **35-40 grams** in a 15L pump).\n• **For Whiteflies & Leaf Curl**: Spray **Acetamiprid 20% SP @ 0.3 g/L** + install yellow sticky traps.";
    }
    if (/\b(maize|corn)\b/.test(msg)) {
      return "🌽 **Recommended Sprays for Maize (Corn):**\n\n• **For Fall Armyworm & Stem Borer**: Spray **Chlorantraniliprole 18.5% SC @ 0.4 ml/L** (Add **6 ml** in a 15L pump) directed directly into the central leaf whorl.";
    }
    if (/\b(chili|chilli|chilly)\b/.test(msg)) {
      return "🌶️ **Recommended Sprays for Chili:**\n\n• **For Thrips & Mites**: Spray **Fipronil 5% SC @ 2 ml/L** (30 ml in 15L pump).\n• **For Anthracnose / Fruit Rot**: Spray **Azoxystrobin 23% SC @ 1 ml/L** (15 ml in 15L pump).";
    }
  }

  // 4. What is pesticide / herbicide / fungicide / fertilizer
  if (/\bwhat is (a |an )?pesticide\b/.test(msg)) {
    return "🧪 **What is a Pesticide?**\n\nA **pesticide** is a medicine or chemical used to protect crops by killing or controlling harmful pests (insects, fungus, or weeds) that damage plants.\n\n• **Insecticide**: Kills harmful insects (caterpillars, aphids)\n• **Fungicide**: Cures fungal diseases (blight, rot, rust)\n• **Herbicide**: Destroys unwanted wild grass and weeds";
  }
  if (/\bwhat is (a |an )?herbicide\b/.test(msg)) {
    return "🌿 **What is a Herbicide?**\n\nA **herbicide** (weed killer) is a spray chemical used to kill unwanted weeds and wild grasses in your crop fields.";
  }
  if (/\bwhat is (a |an )?fungicide\b/.test(msg)) {
    return "🛡️ **What is a Fungicide?**\n\nA **fungicide** is a spray medicine that stops and prevents fungal plant diseases like leaf spots, mildew, and root rot.";
  }
  if (/\bwhat is (a |an )?fertilizer\b/.test(msg)) {
    return "🌱 **What is a Fertilizer?**\n\nA **fertilizer** is plant food added to soil to give crops essential nutrients like Nitrogen (N), Phosphorus (P), and Potassium (K) for healthy growth and better yield.";
  }

  // 5. How to train & stake plants
  if (/\b(train|training|stake|staking|trellis|trellising|sucker|suckers)\b/.test(msg)) {
    const crop = msg.includes("tomato") ? "Tomato" : "Creeper / Vine";
    return `🌿 **How to Train & Stake ${crop} Plants (Simple 3 Steps):**\n\n1. **Put Support Poles**: Drive a 6-foot wooden or bamboo pole 1 foot deep into the ground next to each plant.\n2. **Pinch Off Side Suckers**: Use your fingers to pinch off small side shoots that grow between the main stem and leaf branches. Keep 1 or 2 main stems.\n3. **Tie Loosely**: Tie the stem to the pole with soft twine in a loose **Figure-8 shape** so the stem has room to grow thicker.\n\n👉 *Why do this?* It keeps fruits off wet soil, stops rot, and gives you **30–40% more yield**.`;
  }

  // 6. Mixing in 15L spray tank
  if (/\b(how to spray|mix pesticide|mixing|spray pump|15 liter|16 liter|15l|16l|knapsack)\b/.test(msg)) {
    return "🧪 **How to Mix Pesticide in a 15-Liter Spray Pump:**\n\n1. **Pre-Mix First**: Take 2 liters of clean water in a small bucket, add your measured chemical dose, and stir well with a stick.\n2. **Fill Half Tank**: Fill your 15L pump half full (about 7 liters) with clean water.\n3. **Add & Fill Up**: Pour in the bucket mixture through the pump filter, then fill with water up to the 15L mark.\n4. **Spray Timing**: Spray early morning (7–10 AM) or late evening (4–6 PM). Always wear a mask and gloves!";
  }

  // 7. Why leaves are yellow
  if (/\b(yellow|yellowing|leaf turning yellow|leaves are yellow|pale leaf)\b/.test(msg)) {
    return "🍃 **Why Leaves Turn Yellow & What to Do:**\n\n• **Bottom leaves yellow?** ➡️ **Nitrogen deficiency**. Apply **Urea @ 25 kg/acre** or spray 1% Urea (150g in 15L pump).\n• **Brown rusty patches with yellow?** ➡️ **Zinc deficiency**. Spray **Zinc Sulfate (21%) @ 5 g/L** (75g in 15L pump).\n• **Top young leaves yellow with green veins?** ➡️ **Iron deficiency**. Spray **Ferrous Sulfate @ 5 g/L**.\n• **Curled yellow leaves with tiny bugs?** ➡️ **Sucking pests (whiteflies/aphids)**. Spray **Imidacloprid 17.8% SL @ 0.5 ml/L** (7.5 ml in 15L pump) or Neem oil.\n• **Yellowing after heavy rain?** ➡️ **Waterlogged roots**. Drain standing water immediately.";
  }

  // 8. Pink Bollworm
  if (/\b(pink bollworm|bollworm)\b/.test(msg)) {
    return "🐛 **Treatment for Pink Bollworm (Cotton):**\n\n• **Chemical Medicine**: **Emamectin Benzoate 5% SG**\n• **Exact Dosage**: **0.5 g per liter of water** (👉 Add **7.5 g** in a standard 15-Liter spray pump)\n• **How to Apply**: Spray thoroughly on squares, flowers, and young bolls.\n• **Organic Alternative**: Install pheromone traps (5–8/acre) or spray Neem oil (3 ml/L).\n\n⏰ **Best Timing**: Spray early morning (7–10 AM) or late evening (4–6 PM). Wear mask and gloves.";
  }

  // 9. Rice Leaf Folder / Stem Borer
  if (/\b(leaf folder|stem borer|brown planthopper|bph)\b/.test(msg)) {
    return "🌾 **Treatment for Rice Pests (Leaf Folder / Stem Borer):**\n\n• **Chemical Medicine**: **Chlorantraniliprole 18.5% SC** or **Cartap Hydrochloride 50% SP**\n• **Exact Dosage**: **0.3 ml per liter of water** (👉 Add **4.5 ml** in a 15-Liter spray pump)\n• **Organic**: Spray Neem oil 3000 ppm @ 3 ml/L or release Trichogramma egg cards.\n• **When to spray**: Early morning or late afternoon.";
  }

  // 10. How to make Jeevamrut
  if (/\b(jeevamrut|jeevamrutha)\b/.test(msg)) {
    return "🌿 **How to Make Jeevamrut (For 1 Acre):**\n\n• **Ingredients**: 10 kg cow dung + 10 Liters cow urine + 2 kg Jaggery (Gur) + 2 kg Besan (gram flour) + a handful of fertile soil + 200 L water.\n• **Steps**:\n  1. Mix everything in a 200L plastic drum kept in shade.\n  2. Stir clockwise with a stick for 2 minutes every morning and evening.\n  3. Cover with a jute sack and ferment for **48 hours (2 days)**.\n• **Application**: Pour 200 L/acre with irrigation water, or filter and spray on leaves diluted 1:10 with water.";
  }

  // 11. Fertilizers
  if (/\b(fertilizer|npk|urea|dap)\b/.test(msg)) {
    if (/\b(rice|paddy)\b/.test(msg)) {
      return "🌾 **Rice (Paddy) Fertilizer Schedule (Per Acre):**\n\n1. **At Sowing/Transplanting (Basal)**: 1 bag DAP (50 kg) + 25 kg Potash (MOP) + 10 kg Zinc Sulfate.\n2. **At 25-30 Days (Tillering)**: Top-dress **25 kg Urea**.\n3. **At 50-60 Days (Panicle emergence)**: Top-dress **25 kg Urea** + 15 kg Potash.";
    }
    if (/\b(cotton)\b/.test(msg)) {
      return "☁️ **Cotton Fertilizer Schedule (Per Acre):**\n\n1. **At Sowing**: 1 bag DAP (50 kg) + 25 kg Potash + 10 kg Magnesium Sulfate.\n2. **At 35 Days**: Top-dress **30 kg Urea**.\n3. **At 65 Days**: Top-dress **25 kg Urea**; foliar spray 0:52:34 (5 g/L) + Boron (1 g/L).";
    }
    if (/\b(tomato)\b/.test(msg)) {
      return "🍅 **Tomato Fertilizer Schedule (Per Acre):**\n\n1. **At Planting**: 5 tons manure + 50 kg DAP + 25 kg Potash.\n2. **At 30 Days**: Top-dress 25 kg Urea.\n3. **At Flowering**: Spray **Borax (1 g/L)** to stop flower drop.";
    }
    if (/\b(maize|corn)\b/.test(msg)) {
      return "🌽 **Maize Fertilizer Schedule (Per Acre):**\n\n1. **At Sowing**: 50 kg DAP + 25 kg Potash + 20 kg Urea.\n2. **At Knee-High Stage (30 days)**: Top-dress **40 kg Urea**.\n3. **At Tasseling**: Top-dress **20 kg Urea**.";
    }
    return "🌱 **General Fertilizer Advice:**\n\n• Apply full Phosphorus (DAP) at sowing time.\n• Split Nitrogen (Urea) into 2 or 3 doses during active plant growth.\n👉 *Tell me your crop (Rice, Cotton, Tomato, Maize) for exact bags per acre!*";
  }

  // 12. Flower drop
  if (/\b(flower drop|fruit drop|stop flower|drop flower)\b/.test(msg)) {
    return "🌸 **How to Stop Flower & Fruit Drop:**\n\n1. **Spray Planofix (NAA)**: Mix **1 ml in 4.5 Liters of water** (approx. 3.5 ml in a 15L spray pump). Spray at the start of flowering.\n2. **Spray Boron**: Mix **Boron 20% @ 1 gram per Liter** (15g in 15L pump) to improve pollination and fruit setting.\n3. **Watering Tip**: Keep soil evenly moist; do not let the field go completely dry during flowering.";
  }

  // 13. Government schemes
  if (/\b(pm-kisan|pm kisan)\b/.test(msg)) {
    return "🏛️ **PM-KISAN Scheme:**\n\n• **Benefit**: **₹6,000 per year** sent directly to the farmer's bank account in 3 installments of ₹2,000.\n• **Who can apply**: All land-owning farmer families.\n• **How to Apply**: Register at **pmkisan.gov.in** or visit your nearest CSC center with your Aadhaar, land passbook, and bank account.";
  }

  // 14. Default Simple Direct Answer for ANY other agricultural question
  return `🚜 **AgroGuard Farming Advice for:** *"${rawMsg.trim()}"*\n\n1. **Direct Action**: Check plant leaves and soil moisture carefully before taking action.\n2. **If Spraying**: Mix 1 to 2 ml (or grams) per Liter of water (15–30 ml in a standard 15L backpack pump) during early morning (7–10 AM) or evening.\n3. **Organic Care**: Spray **Neem oil (3 ml/L)** or **Jeevamrut** for safe natural crop protection.`;
}

const INITIAL_MESSAGE = {
  sender: 'bot',
  text: '👋 Namaste! I am your **AgroGuard AI Agronomic Assistant**.\n\nAsk me any question about your crops, pests, or fertilizers for a **simple, direct answer**!'
};

export default function ChatbotWidget({ recentDetection }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [position, setPosition] = useState({ x: null, y: null });
  const [isDragging, setIsDragging] = useState(false);
  const [hasDragged, setHasDragged] = useState(false);
  
  const chatBottomRef = useRef(null);
  const widgetRef = useRef(null);
  const dragInfoRef = useRef({ startX: 0, startY: 0, initialPosX: 0, initialPosY: 0, isTracking: false, hasMoved: false });

  // Auto scroll to bottom smoothly
  useEffect(() => {
    if (isOpen) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Keep within bounds on window resize
  useEffect(() => {
    const handleResize = () => {
      if (!hasDragged) return;
      const w = isOpen ? Math.min(390, window.innerWidth - 32) : 220;
      const h = isOpen ? Math.min(540, window.innerHeight - 32) : 56;
      
      setPosition(prev => {
        if (prev.x === null || prev.y === null) return prev;
        const clampedX = Math.min(Math.max(16, prev.x), Math.max(16, window.innerWidth - w - 16));
        const clampedY = Math.min(Math.max(16, prev.y), Math.max(16, window.innerHeight - h - 16));
        return { x: clampedX, y: clampedY };
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [hasDragged, isOpen]);

  // Drag start handler (specifically attached to drag handle or modal header)
  const startDragging = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const clientX = e.clientX ?? e.touches?.[0]?.clientX;
    const clientY = e.clientY ?? e.touches?.[0]?.clientY;
    if (clientX === undefined || clientY === undefined) return;

    const rect = widgetRef.current?.getBoundingClientRect();
    const currentX = rect ? rect.left : (position.x ?? window.innerWidth - (isOpen ? 400 : 230));
    const currentY = rect ? rect.top : (position.y ?? window.innerHeight - (isOpen ? 550 : 80));

    dragInfoRef.current = {
      startX: clientX,
      startY: clientY,
      initialPosX: currentX,
      initialPosY: currentY,
      isTracking: true,
      hasMoved: false
    };

    const handlePointerMove = (moveEvent) => {
      if (!dragInfoRef.current.isTracking) return;
      const moveX = moveEvent.clientX ?? moveEvent.touches?.[0]?.clientX;
      const moveY = moveEvent.clientY ?? moveEvent.touches?.[0]?.clientY;
      if (moveX === undefined || moveY === undefined) return;

      const deltaX = moveX - dragInfoRef.current.startX;
      const deltaY = moveY - dragInfoRef.current.startY;

      // Require 5px movement threshold to consider as drag
      if (!dragInfoRef.current.hasMoved && Math.hypot(deltaX, deltaY) < 5) {
        return;
      }

      dragInfoRef.current.hasMoved = true;
      setIsDragging(true);
      setHasDragged(true);

      const w = isOpen ? Math.min(390, window.innerWidth - 32) : 220;
      const h = isOpen ? Math.min(540, window.innerHeight - 32) : 56;

      const newX = dragInfoRef.current.initialPosX + deltaX;
      const newY = dragInfoRef.current.initialPosY + deltaY;

      const safeX = Math.min(Math.max(16, newX), Math.max(16, window.innerWidth - w - 16));
      const safeY = Math.min(Math.max(16, newY), Math.max(16, window.innerHeight - h - 16));

      setPosition({ x: safeX, y: safeY });
    };

    const handlePointerUp = () => {
      dragInfoRef.current.isTracking = false;
      setIsDragging(false);
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
      window.removeEventListener('touchmove', handlePointerMove);
      window.removeEventListener('touchend', handlePointerUp);
    };

    window.addEventListener('mousemove', handlePointerMove, { passive: false });
    window.addEventListener('mouseup', handlePointerUp);
    window.addEventListener('touchmove', handlePointerMove, { passive: false });
    window.addEventListener('touchend', handlePointerUp);
  };

  // Toggle open and ensure modal is completely in-bounds
  const handleToggleOpen = (e) => {
    e?.stopPropagation();
    // If just finished dragging, ignore click
    if (dragInfoRef.current.hasMoved) {
      dragInfoRef.current.hasMoved = false;
      return;
    }

    if (!isOpen) {
      // Opening: ensure width and height fit safely in viewport
      const modalW = Math.min(390, window.innerWidth - 32);
      const modalH = Math.min(540, window.innerHeight - 32);

      if (hasDragged && position.x !== null && position.y !== null) {
        const safeX = Math.min(Math.max(16, position.x), Math.max(16, window.innerWidth - modalW - 16));
        const safeY = Math.min(Math.max(16, position.y), Math.max(16, window.innerHeight - modalH - 16));
        setPosition({ x: safeX, y: safeY });
      }
    }
    setIsOpen(prev => !prev);
  };

  const handleResetPosition = (e) => {
    e?.stopPropagation();
    setHasDragged(false);
    setPosition({ x: null, y: null });
  };

  const handleClearChat = (e) => {
    e?.stopPropagation();
    setMessages([INITIAL_MESSAGE]);
  };

  const handleSend = async (messageText) => {
    const userMsg = (messageText || input).trim();
    if (!userMsg || loading) return;

    if (userMsg.length > 1000) {
      setMessages(prev => [
        ...prev,
        { sender: 'user', text: userMsg.slice(0, 100) + '...' },
        { sender: 'bot', text: '⚠️ Message exceeds 1,000 characters limit.' }
      ]);
      return;
    }

    setInput('');
    setMessages(prev => [
      ...prev,
      { sender: 'user', text: userMsg },
      { sender: 'bot', text: '', isStreaming: true }
    ]);
    setLoading(true);

    let accumulatedText = '';
    let streamSucceeded = false;

    // 1. Try Streaming Endpoint First
    try {
      const controller = new AbortController();
      const streamTimeout = setTimeout(() => controller.abort(), 6000);

      const res = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg, recent_detection: recentDetection || null }),
        signal: controller.signal
      });
      clearTimeout(streamTimeout);

      if (res.ok && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('data: ')) {
              try {
                const parsed = JSON.parse(trimmed.slice(6));
                if (parsed.chunk) {
                  accumulatedText += parsed.chunk;
                  streamSucceeded = true;
                  setMessages(prev => {
                    const next = [...prev];
                    next[next.length - 1] = { sender: 'bot', text: accumulatedText, isStreaming: true };
                    return next;
                  });
                }
              } catch (e) {}
            }
          }
        }

        if (buffer.trim().startsWith('data: ')) {
          try {
            const parsed = JSON.parse(buffer.trim().slice(6));
            if (parsed.chunk) {
              accumulatedText += parsed.chunk;
              streamSucceeded = true;
            }
          } catch (e) {}
        }
      }
    } catch (streamErr) {
      console.warn('Realtime chat stream interrupted, falling back to direct query:', streamErr);
    }

    // 2. Direct REST Fallback if streaming did not return text
    if (!streamSucceeded || !accumulatedText.trim()) {
      try {
        const fallbackRes = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: userMsg, recent_detection: recentDetection || null })
        });
        if (fallbackRes.ok) {
          const fallbackData = await fallbackRes.json();
          accumulatedText = fallbackData.reply || '';
        }
      } catch (restErr) {
        console.error('Chat fallback request error:', restErr);
      }
    }

    // 3. Finalize message state
    setMessages(prev => {
      const next = [...prev];
      next[next.length - 1] = {
        sender: 'bot',
        text: accumulatedText.trim() || getLocalAnswer(userMsg),
        isStreaming: false
      };
      return next;
    });
    setLoading(false);
  };

  // Computed style for container
  const containerStyle = hasDragged && position.x !== null && position.y !== null
    ? { left: `${position.x}px`, top: `${position.y}px`, bottom: 'auto', right: 'auto' }
    : {};

  return (
    <div
      ref={widgetRef}
      style={containerStyle}
      className={`fixed z-50 select-none ${
        !hasDragged ? 'bottom-5 right-5 sm:bottom-6 sm:right-6' : ''
      }`}
    >
      {/* Minimized Pill Button */}
      {!isOpen && (
        <div
          className={`flex items-center gap-1.5 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white rounded-full shadow-2xl hover:shadow-emerald-900/40 hover:scale-105 active:scale-95 transition-all duration-200 border border-white/25 overflow-hidden backdrop-blur-md p-1 ${
            isDragging ? 'opacity-90 ring-2 ring-emerald-400' : ''
          }`}
        >
          {/* Drag Handle Area */}
          <div
            onMouseDown={startDragging}
            onTouchStart={startDragging}
            className="pl-2 pr-1 py-2 cursor-grab active:cursor-grabbing text-emerald-200/80 hover:text-white transition-colors shrink-0"
            title="Drag to reposition widget"
          >
            <GripVertical className="w-4 h-4" />
          </div>

          {/* Main Clickable Button Area */}
          <button
            type="button"
            onClick={handleToggleOpen}
            className="flex items-center gap-2 pr-4 py-2 cursor-pointer focus:outline-none"
            title="Click to open AgroGuard AI Agronomist"
          >
            <div className="relative shrink-0 w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
              <Bot className="w-4 h-4 text-white" />
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-amber-400 rounded-full animate-ping" />
            </div>
            <span className="font-bold text-xs sm:text-[13px] whitespace-nowrap flex items-center gap-1.5 tracking-tight">
              AgroGuard AI Advisor
              <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300 shrink-0" />
            </span>
          </button>
        </div>
      )}

      {/* Expanded Chatbot Modal */}
      {isOpen && (
        <div className="w-[calc(100vw-32px)] sm:w-[390px] max-w-[390px] h-[520px] max-h-[calc(100vh-80px)] bg-white dark:bg-[#111A2E] border border-slate-300 dark:border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-200">
          {/* Header Bar */}
          <div
            className={`bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 p-3.5 text-white flex items-center justify-between border-b border-emerald-600/30 ${
              isDragging ? 'cursor-grabbing' : ''
            }`}
          >
            <div 
              onMouseDown={startDragging}
              onTouchStart={startDragging}
              className="flex items-center gap-2.5 flex-1 cursor-grab active:cursor-grabbing"
              title="Drag to move chat window"
            >
              <GripVertical className="w-4 h-4 text-emerald-200/70 shrink-0" />
              <div className="w-8 h-8 rounded-xl bg-emerald-950/80 border border-emerald-400/30 flex items-center justify-center shrink-0 shadow-inner">
                <Bot className="w-4.5 h-4.5 text-emerald-300" />
              </div>
              <div className="truncate">
                <h3 className="font-extrabold text-xs flex items-center gap-1 text-white truncate">
                  AgroGuard AI Agronomist <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                </h3>
                <p className="text-[10px] text-emerald-100 flex items-center gap-1 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse inline-block" />
                  ICAR Certified Advisory • Live
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {hasDragged && (
                <button
                  onClick={handleResetPosition}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-white/70 hover:text-white transition-colors"
                  title="Reset window position to corner"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={handleClearChat}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white/70 hover:text-white transition-colors"
                title="Clear chat history"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition-colors"
                title="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active Detection Banner */}
          {recentDetection && (
            <div className="bg-amber-500/15 border-b border-amber-500/25 px-3.5 py-1.5 text-[11px] text-amber-800 dark:text-amber-300 flex items-center justify-between gap-2 font-semibold">
              <div className="flex items-center gap-2 truncate">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
                <span className="truncate">
                  Active Scan: <b>{recentDetection.pest_label}</b> ({Math.round(recentDetection.confidence * 100)}% conf)
                </span>
              </div>
              <span className="text-[10px] uppercase font-bold text-amber-700 dark:text-amber-400 shrink-0">Context Loaded</span>
            </div>
          )}

          {/* Messages Conversation Area */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-slate-50 dark:bg-[#0A0F1D]/50 text-xs">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'bot' && (
                  <div className="w-7 h-7 rounded-lg bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 shadow-sm">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                )}
                <div
                  className={`max-w-[85%] p-3.5 rounded-2xl ${
                    msg.sender === 'user'
                      ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 text-white font-medium rounded-tr-none shadow-md'
                      : 'bg-white dark:bg-[#162238] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/10 rounded-tl-none shadow-md'
                  }`}
                >
                  {msg.sender === 'user' ? (
                    <div className="leading-relaxed whitespace-pre-wrap font-medium">{msg.text}</div>
                  ) : (
                    <FormattedMessage text={msg.text} isStreaming={msg.isStreaming} />
                  )}
                </div>
                {msg.sender === 'user' && (
                  <div className="w-7 h-7 rounded-lg bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-300 shrink-0 mt-0.5 shadow-sm">
                    <User className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            ))}

            {loading && !messages[messages.length - 1]?.text && (
              <div className="flex gap-2.5 items-center text-xs text-slate-600 dark:text-slate-400 italic py-1 font-medium">
                <Bot className="w-3.5 h-3.5 animate-spin text-emerald-600 dark:text-emerald-400" />
                <span>Consulting AgroGuard AI Agronomist...</span>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>


          {/* Input Form */}
          <div className="bg-white dark:bg-[#111A2E] border-t border-slate-200 dark:border-white/10 p-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                maxLength={1000}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about pest, spray dosage, organic remedy..."
                disabled={loading}
                className="flex-1 bg-slate-50 dark:bg-[#0A0F1D] border border-slate-300 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 disabled:opacity-50 transition-colors font-medium"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="p-2.5 btn-primary rounded-xl disabled:opacity-40 hover:scale-105 transition-all shadow-md"
                title="Send query"
              >
                <Send className="w-3.5 h-3.5 text-white" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
