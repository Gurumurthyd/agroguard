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
          <ol key={`ol-${elements.length}`} className="my-1.5 space-y-1 list-decimal list-inside pl-1 text-slate-200">
            {currentList.map((item, i) => (
              <li key={i} className="leading-relaxed">{formatInline(item)}</li>
            ))}
          </ol>
        );
      } else {
        elements.push(
          <ul key={`ul-${elements.length}`} className="my-1.5 space-y-1.5 text-slate-200">
            {currentList.map((item, i) => (
              <li key={i} className="flex items-start gap-2 leading-relaxed">
                <span className="text-emerald-400 font-bold shrink-0 text-xs mt-0.5">•</span>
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
          <strong key={idx} className="font-semibold text-emerald-300">
            {seg.slice(2, -2)}
          </strong>
        );
      }
      if (seg.startsWith('`') && seg.endsWith('`') && seg.length >= 2) {
        return (
          <code key={idx} className="px-1.5 py-0.5 rounded bg-black/40 text-emerald-300 font-mono text-[11px] border border-white/5">
            {seg.slice(1, -1)}
          </code>
        );
      }
      if (seg.startsWith('*') && seg.endsWith('*') && seg.length >= 2) {
        return (
          <em key={idx} className="italic text-slate-300">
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
      elements.push(<hr key={`hr-${i}`} className="border-white/10 my-2.5" />);
      continue;
    }

    // Headers
    if (trimmed.startsWith('### ')) {
      flushList();
      elements.push(
        <h4 key={`h4-${i}`} className="font-bold text-xs text-white uppercase tracking-wider mt-2.5 mb-1 text-emerald-300 flex items-center gap-1.5">
          {formatInline(trimmed.slice(4))}
        </h4>
      );
      continue;
    }

    if (trimmed.startsWith('## ')) {
      flushList();
      elements.push(
        <h3 key={`h3-${i}`} className="font-bold text-sm text-white mt-3 mb-1.5 flex items-center gap-1.5">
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
          className="my-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-[11px] leading-relaxed flex items-start gap-2 shadow-inner"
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
      <p key={`p-${i}`} className="my-1 text-slate-200 leading-relaxed">
        {formatInline(trimmed)}
      </p>
    );
  }
  flushList();

  return (
    <div className="space-y-0.5 text-xs">
      {elements}
      {isStreaming && (
        <span className="inline-block w-1.5 h-3 ml-1 bg-emerald-400 animate-pulse align-middle rounded-sm" />
      )}
    </div>
  );
}

const INITIAL_MESSAGE = {
  sender: 'bot',
  text: '👋 Namaste! I am your **AgroGuard AI Agronomic Assistant**, powered by Gemini 3.6 & ICAR guidelines.\n\nAsk me anything about pest identification, chemical spray dosages per acre, or organic bio-remedies for **Rice, Cotton, Tomato, and Maize**!'
};

export default function ChatbotWidget({ recentDetection }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [position, setPosition] = useState({ x: null, y: null });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [hasDragged, setHasDragged] = useState(false);
  const chatBottomRef = useRef(null);
  const widgetRef = useRef(null);

  const quickPrompts = [
    "Pink Bollworm spray dosage?",
    "Brown Planthopper organic remedy?",
    "Tomato leaf miner treatment?",
    "Rice NPK fertilizer schedule?"
  ];

  // Auto scroll to bottom smoothly
  useEffect(() => {
    if (isOpen) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Pointer down handler for dragging
  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const rect = widgetRef.current?.getBoundingClientRect();
    const currentX = rect ? rect.left : (position.x ?? window.innerWidth - (isOpen ? 400 : 200));
    const currentY = rect ? rect.top : (position.y ?? window.innerHeight - (isOpen ? 540 : 70));

    const clientX = e.clientX || e.touches?.[0]?.clientX;
    const clientY = e.clientY || e.touches?.[0]?.clientY;
    if (clientX === undefined || clientY === undefined) return;

    setIsDragging(true);
    setDragOffset({ x: clientX - currentX, y: clientY - currentY });
  };

  // Pointer move / up listener for dragging
  useEffect(() => {
    const handleMove = (e) => {
      if (!isDragging) return;
      const clientX = e.clientX || e.touches?.[0]?.clientX;
      const clientY = e.clientY || e.touches?.[0]?.clientY;
      if (clientX === undefined || clientY === undefined) return;

      setHasDragged(true);
      const w = isOpen ? 390 : 190;
      const h = isOpen ? 520 : 55;

      const safeX = Math.min(Math.max(12, clientX - dragOffset.x), window.innerWidth - w - 12);
      const safeY = Math.min(Math.max(12, clientY - dragOffset.y), window.innerHeight - h - 12);

      setPosition({ x: safeX, y: safeY });
    };

    const handleUp = () => setIsDragging(false);

    if (isDragging) {
      window.addEventListener('mousemove', handleMove);
      window.addEventListener('mouseup', handleUp);
      window.addEventListener('touchmove', handleMove);
      window.addEventListener('touchend', handleUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleUp);
    };
  }, [isDragging, dragOffset, isOpen]);

  // Toggle open and ensure it stays inside viewport
  const handleToggleOpen = () => {
    if (hasDragged && !isOpen) {
      // If expanding after drag, ensure it does not overflow screen bottom
      const modalHeight = 520;
      if (position.y !== null && position.y + modalHeight > window.innerHeight - 16) {
        setPosition(prev => ({
          ...prev,
          y: Math.max(16, window.innerHeight - modalHeight - 16)
        }));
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
      const streamTimeout = setTimeout(() => controller.abort(), 20000);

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
        text: accumulatedText.trim() || '⚠️ I am currently unable to reach the agronomic server. Please check your connection and ask again.',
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
      className={`fixed z-50 select-none transition-all duration-200 ${
        !hasDragged ? 'bottom-6 right-6' : ''
      }`}
    >
      {/* Minimized Pill Button */}
      {!isOpen && (
        <div
          onMouseDown={handlePointerDown}
          onTouchStart={handlePointerDown}
          onClick={handleToggleOpen}
          className={`flex items-center gap-2.5 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white px-4 py-3 rounded-full shadow-2xl hover:scale-105 transition-transform duration-200 border border-white/20 relative overflow-hidden backdrop-blur-md cursor-pointer ${
            isDragging ? 'cursor-grabbing opacity-90 scale-105' : 'cursor-grab'
          }`}
          title="Click to open AgroGuard AI Advisor • Drag to reposition"
        >
          <GripVertical className="w-4 h-4 text-emerald-200/80 shrink-0" />
          <div className="relative shrink-0">
            <Bot className="w-5 h-5 text-white" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-400 rounded-full animate-ping" />
          </div>
          <span className="font-semibold text-xs whitespace-nowrap flex items-center gap-1.5">
            Gemini AI Advisor
            <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
          </span>
        </div>
      )}

      {/* Expanded Chatbot Modal */}
      {isOpen && (
        <div className="w-[360px] sm:w-[390px] h-[520px] bg-[#111A2E] border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-200">
          {/* Header Bar */}
          <div
            onMouseDown={handlePointerDown}
            onTouchStart={handlePointerDown}
            className={`bg-gradient-to-r from-emerald-700 via-teal-700 to-[#111A2E] p-3.5 text-white flex items-center justify-between border-b border-white/10 ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <GripVertical className="w-4 h-4 text-emerald-200/70 shrink-0" title="Drag to move chat window" />
              <div className="w-8 h-8 rounded-xl bg-emerald-950/80 border border-emerald-400/30 flex items-center justify-center shrink-0 shadow-inner">
                <Bot className="w-4.5 h-4.5 text-emerald-300" />
              </div>
              <div>
                <h3 className="font-bold text-xs flex items-center gap-1 text-white">
                  Gemini AI Agronomist <Sparkles className="w-3 h-3 text-amber-300" />
                </h3>
                <p className="text-[10px] text-emerald-200/80 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse inline-block" />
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
            <div className="bg-amber-500/10 border-b border-amber-500/20 px-3.5 py-1.5 text-[11px] text-amber-300 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 truncate">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
                <span className="truncate">
                  Active Scan: <b>{recentDetection.pest_label}</b> ({Math.round(recentDetection.confidence * 100)}% conf)
                </span>
              </div>
              <span className="text-[10px] uppercase font-bold text-amber-400/80 shrink-0">Context Loaded</span>
            </div>
          )}

          {/* Messages Conversation Area */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-[#0A0F1D]/50 text-xs">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'bot' && (
                  <div className="w-7 h-7 rounded-lg bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5 shadow-sm">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                )}
                <div
                  className={`max-w-[85%] p-3 rounded-2xl ${
                    msg.sender === 'user'
                      ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 text-white rounded-tr-none shadow-md'
                      : 'bg-[#162238] text-slate-200 border border-white/10 rounded-tl-none shadow-md'
                  }`}
                >
                  {msg.sender === 'user' ? (
                    <div className="leading-relaxed whitespace-pre-wrap">{msg.text}</div>
                  ) : (
                    <FormattedMessage text={msg.text} isStreaming={msg.isStreaming} />
                  )}
                </div>
                {msg.sender === 'user' && (
                  <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 shrink-0 mt-0.5 shadow-sm">
                    <User className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            ))}

            {loading && !messages[messages.length - 1]?.text && (
              <div className="flex gap-2.5 items-center text-xs text-slate-400 italic py-1">
                <Bot className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                <span>Consulting Gemini 3.6 AI Agronomist...</span>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Quick Prompts Chips */}
          <div className="px-3 py-2 bg-[#111A2E] border-t border-white/5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider shrink-0 font-semibold">
              Suggested:
            </span>
            {quickPrompts.map((q, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSend(q)}
                disabled={loading}
                className="text-[11px] px-2.5 py-1 rounded-full bg-white/5 hover:bg-emerald-500/20 border border-white/10 text-slate-300 hover:text-emerald-300 whitespace-nowrap transition-all duration-150 disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Form */}
          <div className="bg-[#111A2E] border-t border-white/10 p-3">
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
                className="flex-1 bg-[#0A0F1D] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 disabled:opacity-50 transition-colors"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="p-2.5 btn-primary rounded-xl disabled:opacity-40 hover:scale-105 transition-all shadow-md shadow-emerald-950/50"
                title="Send query"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
