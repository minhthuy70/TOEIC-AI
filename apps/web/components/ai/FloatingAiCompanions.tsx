"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  getMascotTips,
  sendAiChat,
  type AiChatMessage,
  type AiSuggestionLink,
  type MascotSnapshot,
  type MascotTip,
} from "@/services/ai";
import {
  ArrowRight,
  ChevronDown,
  MessageCircleHeart,
  Minimize2,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
} from "lucide-react";

function BellaMascotSvg({ happy }: { happy?: boolean }) {
  return (
    <svg viewBox="0 0 80 86" className="w-14 h-14 drop-shadow-[0_6px_12px_rgba(239,68,68,0.35)]">
      {/* Ground shadow */}
      <ellipse cx="40" cy="80" rx="18" ry="4" fill="rgba(0,0,0,0.45)" />

      {/* Running Legs */}
      <g className="ai-leg-a">
        <rect x="29" y="61" width="7" height="14" rx="3.5" fill="#dc2626" />
        <ellipse cx="32" cy="75" rx="5" ry="3" fill="#fecdd3" />
      </g>
      <g className="ai-leg-b">
        <rect x="44" y="61" width="7" height="14" rx="3.5" fill="#b91c1c" />
        <ellipse cx="48" cy="75" rx="5" ry="3" fill="#fecdd3" />
      </g>

      {/* Cute Antenna with glowing heart/star */}
      <g className="ai-ear-wiggle">
        <line x1="40" y1="15" x2="40" y2="5" stroke="#fda4af" strokeWidth="3" strokeLinecap="round" />
        <circle cx="40" cy="5" r="4.5" fill="#fb7185" />
        <circle cx="39" cy="4" r="1.5" fill="#fff1f2" />
      </g>

      {/* Little Arms */}
      <g className="ai-leg-b">
        <rect x="13" y="45" width="9" height="6" rx="3" fill="#f43f5e" />
      </g>
      <g className="ai-leg-a">
        <rect x="58" y="45" width="9" height="6" rx="3" fill="#f43f5e" />
      </g>

      {/* Body */}
      <rect x="23" y="43" width="34" height="22" rx="10" fill="#e11d48" stroke="#fda4af" strokeWidth="1.5" />
      <circle cx="40" cy="54" r="6" fill="#fff1f2" opacity="0.92" />
      <text x="40" y="56.5" textAnchor="middle" fontSize="6.5" fontWeight="bold" fill="#e11d48">
        AI
      </text>

      {/* Head */}
      <rect x="18" y="14" width="44" height="33" rx="15" fill="#fff1f2" stroke="#fb7185" strokeWidth="2" />
      {/* Headphones / Cute Ears */}
      <rect x="13" y="23" width="6" height="14" rx="3" fill="#ef4444" />
      <rect x="61" y="23" width="6" height="14" rx="3" fill="#ef4444" />

      {/* Visor Face */}
      <rect x="23" y="20" width="34" height="21" rx="9" fill="#18181b" />

      {/* Blinking Eyes */}
      <g className="ai-eye-blink">
        {happy ? (
          <>
            <path d="M29 30 Q32 26 35 30" stroke="#38bdf8" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M45 30 Q48 26 51 30" stroke="#38bdf8" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="32" cy="29.5" r="3.4" fill="#38bdf8" />
            <circle cx="48" cy="29.5" r="3.4" fill="#38bdf8" />
            <circle cx="33" cy="28.3" r="1.2" fill="#ffffff" />
            <circle cx="49" cy="28.3" r="1.2" fill="#ffffff" />
          </>
        )}
      </g>

      {/* Blush Cheeks + Smile */}
      <ellipse cx="27" cy="34.5" rx="2.6" ry="1.4" fill="#fb7185" opacity="0.7" />
      <ellipse cx="53" cy="34.5" rx="2.6" ry="1.4" fill="#fb7185" opacity="0.7" />
      <path d="M36 34 Q40 37.5 44 34" stroke="#fda4af" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function MochiMascotSvg({ happy }: { happy?: boolean }) {
  return (
    <svg viewBox="0 0 80 86" className="w-12 h-12 drop-shadow-[0_6px_12px_rgba(245,158,11,0.3)]">
      {/* Ground shadow */}
      <ellipse cx="40" cy="80" rx="17" ry="4" fill="rgba(0,0,0,0.45)" />

      {/* Wagging Tail */}
      <g className="ai-ear-wiggle">
        <path
          d="M56 58 Q68 50 64 40"
          stroke="#fbbf24"
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
        />
      </g>

      {/* Running Paws */}
      <g className="ai-leg-a">
        <ellipse cx="32" cy="70" rx="5" ry="6" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.5" />
      </g>
      <g className="ai-leg-b">
        <ellipse cx="48" cy="70" rx="5" ry="6" fill="#fde68a" stroke="#f59e0b" strokeWidth="1.5" />
      </g>

      {/* Cute Kitty Ears */}
      <g className="ai-ear-wiggle">
        <polygon points="21,26 17,8 34,18" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="22,22 20,12 30,18" fill="#fda4af" />
        <polygon points="59,26 63,8 46,18" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="58,22 60,12 50,18" fill="#fda4af" />
      </g>

      {/* Chubby Body + Head */}
      <ellipse cx="40" cy="54" rx="17" ry="15" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.8" />
      {/* Little Scarf */}
      <path d="M25 44 Q40 49 55 44" stroke="#ef4444" strokeWidth="4.5" strokeLinecap="round" fill="none" />
      <circle cx="40" cy="48" r="3" fill="#fbbf24" />

      <ellipse cx="40" cy="31" rx="21" ry="17" fill="#fffbeb" stroke="#f59e0b" strokeWidth="1.8" />

      {/* Eyes */}
      <g className="ai-eye-blink">
        {happy ? (
          <>
            <path d="M28 31 Q31 27 34 31" stroke="#27272a" strokeWidth="2.3" fill="none" strokeLinecap="round" />
            <path d="M46 31 Q49 27 52 31" stroke="#27272a" strokeWidth="2.3" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="31" cy="30" r="3.1" fill="#18181b" />
            <circle cx="49" cy="30" r="3.1" fill="#18181b" />
            <circle cx="32" cy="28.8" r="1.1" fill="#ffffff" />
            <circle cx="50" cy="28.8" r="1.1" fill="#ffffff" />
          </>
        )}
      </g>

      {/* Blush & Kitty Mouth */}
      <ellipse cx="25" cy="35" rx="3" ry="1.6" fill="#fda4af" opacity="0.85" />
      <ellipse cx="55" cy="35" rx="3" ry="1.6" fill="#fda4af" opacity="0.85" />
      <path
        d="M35 34.5 Q37.5 37 40 34.5 Q42.5 37 45 34.5"
        stroke="#78350f"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface ChatItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  companion?: "bella" | "mochi";
  suggestions?: AiSuggestionLink[];
}

function renderSimpleMarkdown(text: string) {
  return text.split("\n").map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*|_[^_]+_|`[^`]+`)/g);
    return (
      <p key={i} className={i > 0 ? "mt-1.5" : ""}>
        {parts.map((part, idx) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return (
              <strong key={idx} className="font-semibold text-white">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith("_") && part.endsWith("_")) {
            return (
              <em key={idx} className="italic text-amber-200/90">
                {part.slice(1, -1)}
              </em>
            );
          }
          if (part.startsWith("`") && part.endsWith("`")) {
            return (
              <code key={idx} className="px-1 py-0.5 rounded bg-zinc-800 text-red-300 text-[11px]">
                {part.slice(1, -1)}
              </code>
            );
          }
          return <span key={idx}>{part}</span>;
        })}
      </p>
    );
  });
}

export default function FloatingAiCompanions() {
  const pathname = usePathname();
  const [chatOpen, setChatOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [activeCompanion, setActiveCompanion] = useState<"bella" | "mochi">("bella");

  const [tips, setTips] = useState<MascotTip[]>([
    {
      companion: "bella",
      text: "Chào bạn! Cần giải thích ngữ pháp hay tra từ vựng cứ bấm vào mình nhé! 🤖",
    },
    {
      companion: "mochi",
      text: "Meo~ Mochi đang chạy cổ vũ bạn chinh phục TOEIC nè! 🐾✨",
    },
  ]);
  const [tipIndex, setTipIndex] = useState(0);
  const [showBubble, setShowBubble] = useState(true);
  const [snapshot, setSnapshot] = useState<MascotSnapshot | null>(null);

  const WELCOME_MESSAGE: ChatItem = {
    id: "welcome-1",
    role: "assistant",
    companion: "bella",
    content:
      "Xin chào! Mình là **BELLA AI** cùng bạn đồng hành **Mochi** 🐾. Hỏi mình bất kỳ điều gì về từ vựng TOEIC, ngữ pháp Part 5–6, mẹo Listening/Reading hoặc lộ trình học nhé!",
  };

  const [messages, setMessages] = useState<ChatItem[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Quick prompts tailored to current page
  const quickPrompts = useMemo(() => {
    if (pathname?.includes("vocabulary")) {
      return ["Tra từ negotiate", "Mẹo nhớ từ vựng SRS", "Gợi ý học gì hôm nay?"];
    }
    if (pathname?.includes("grammar")) {
      return ["Mẹo chọn từ loại Part 5", "Phân biệt các thì TOEIC", "Gợi ý ôn tập ngữ pháp"];
    }
    if (pathname?.includes("listening")) {
      return ["Mẹo nghe Part 2 tránh bẫy", "Chiến thuật Part 3 & 4", "Luyện nghe hiệu quả"];
    }
    if (pathname?.includes("reading")) {
      return ["Mẹo đọc nhanh Part 7", "Chiến thuật làm Part 5 & 6", "Phân bổ thời gian đọc"];
    }
    return ["Gợi ý lộ trình hôm nay", "Mẹo ngữ pháp Part 5", "Tra từ deadline", "Bí quyết nghe Part 2"];
  }, [pathname]);

  // Load live mascot tips on mount / route change
  useEffect(() => {
    let mounted = true;
    getMascotTips(pathname || "/")
      .then((res) => {
        if (mounted && res?.success && Array.isArray(res.tips) && res.tips.length > 0) {
          setTips(res.tips);
          setTipIndex(0);
        }
        if (mounted && res?.snapshot) {
          setSnapshot(res.snapshot);
        }
      })
      .catch(() => {
        // Keep friendly local tips if offline/API unavailable
      });
    return () => {
      mounted = false;
    };
  }, [pathname]);

  // Rotate speech bubble periodically
  useEffect(() => {
    if (chatOpen || minimized) return;
    const interval = setInterval(() => {
      setShowBubble(false);
      setTimeout(() => {
        setTipIndex((prev) => (prev + 1) % Math.max(1, tips.length));
        setShowBubble(true);
      }, 250);
    }, 9000);
    return () => clearInterval(interval);
  }, [tips.length, chatOpen, minimized]);

  // Scroll to bottom when new chat messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending, chatOpen]);

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || sending) return;

    const userMsg: ChatItem = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };

    const nextHistory: AiChatMessage[] = messages.slice(-6).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInput("");
    setSending(true);

    try {
      const res = await sendAiChat({
        message: text,
        history: nextHistory,
        companion: activeCompanion,
        context: { path: pathname || "/" },
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          companion: res.companion || activeCompanion,
          content: res.reply,
          suggestions: res.suggestions || [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-err-${Date.now()}`,
          role: "assistant",
          companion: activeCompanion,
          content:
            "Ops! Kết nối tới máy chủ AI hơi chập chờn một chút, bạn thử gửi lại câu hỏi hoặc kiểm tra API server đang chạy nhé!",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const speakMessage = (raw: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const plain = raw.replace(/\*\*|_|`/g, "").slice(0, 260);
      const utter = new SpeechSynthesisUtterance(plain);
      utter.lang = /^[a-zA-Z0-9\s.,!?'-]+$/.test(plain) ? "en-US" : "vi-VN";
      utter.rate = 0.98;
      window.speechSynthesis.speak(utter);
    } catch {}
  };

  const handleResetChat = () => {
    setMessages([{ ...WELCOME_MESSAGE, id: `welcome-${Date.now()}` }]);
  };

  const currentTip = tips[tipIndex] || tips[0];

  if (minimized) {
    return (
      <div className="fixed bottom-4 right-4 z-50 print:hidden">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="flex items-center gap-2 rounded-full bg-zinc-900/95 border border-red-500/40 px-3.5 py-2 text-xs font-semibold text-white shadow-xl shadow-red-950/30 hover:border-red-400 hover:scale-105 transition"
          title="Hiện BELLA & Mochi AI"
        >
          <Sparkles className="w-4 h-4 text-red-400 animate-pulse" />
          <span>BELLA & Mochi AI</span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-5 z-50 flex flex-col items-end gap-2.5 print:hidden pointer-events-none">
      {/* ── AI CHAT PANEL ── */}
      {chatOpen && (
        <div className="pointer-events-auto w-[calc(100vw-24px)] sm:w-[370px] rounded-3xl border border-red-500/30 bg-[#111118]/95 backdrop-blur-xl shadow-2xl shadow-black/70 overflow-hidden flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-red-600/20 via-zinc-900 to-amber-500/15 border-b border-zinc-800/80">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-zinc-900/90 border border-zinc-700/80 flex items-center justify-center overflow-hidden">
                {activeCompanion === "bella" ? (
                  <BellaMascotSvg happy />
                ) : (
                  <MochiMascotSvg happy />
                )}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-white">
                    {activeCompanion === "bella" ? "BELLA AI" : "Mochi AI"}
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <p className="text-[11px] text-zinc-400">
                  {activeCompanion === "bella"
                    ? "Gia sư TOEIC & Ngữ pháp"
                    : "Mèo Từ Vựng & Mẹo Thi"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {/* Switch character */}
              <div className="flex rounded-xl bg-zinc-900 border border-zinc-800 p-0.5 mr-1">
                <button
                  type="button"
                  onClick={() => setActiveCompanion("bella")}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
                    activeCompanion === "bella"
                      ? "bg-red-600 text-white"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  BELLA
                </button>
                <button
                  type="button"
                  onClick={() => setActiveCompanion("mochi")}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
                    activeCompanion === "mochi"
                      ? "bg-amber-500 text-zinc-950"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Mochi
                </button>
              </div>

              <button
                type="button"
                onClick={handleResetChat}
                className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
                title="Cuộc trò chuyện mới"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
                title="Đóng hộp chat"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {snapshot && (
            <div className="flex items-center justify-between gap-2 px-4 py-1.5 bg-zinc-950/70 border-b border-zinc-800/70 text-[10px] text-zinc-400">
              <span>🔥 Streak: <strong className="text-orange-400">{snapshot.streak ?? 0}d</strong></span>
              <span>📚 Cần ôn: <strong className="text-amber-400">{snapshot.dueVocabCount ?? 0} từ</strong></span>
              <span>🎯 {snapshot.currentScore ?? 0}/{snapshot.targetScore ?? 650}</span>
            </div>
          )}

          {/* Messages */}
          <div
            ref={scrollRef}
            className="h-72 overflow-y-auto px-3.5 py-3 space-y-3 text-xs admin-sidebar-scroll"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    m.role === "user"
                      ? "bg-red-600 text-white rounded-br-sm"
                      : "bg-zinc-900/95 border border-zinc-800 text-zinc-200 rounded-bl-sm"
                  }`}
                >
                  {m.role === "assistant" && (
                    <div className="flex items-center justify-between gap-2 mb-1 text-[10px] font-bold text-amber-300">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        <span>{m.companion === "mochi" ? "Mochi 🐾" : "BELLA 🤖"}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => speakMessage(m.content)}
                        className="text-zinc-400 hover:text-white p-0.5 rounded transition"
                        title="Nghe đọc nội dung"
                      >
                        <Volume2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                  <div>{renderSimpleMarkdown(m.content)}</div>
                </div>

                {m.suggestions && m.suggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {m.suggestions.map((s) => (
                      <Link
                        key={s.href}
                        href={s.href}
                        onClick={() => setChatOpen(false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-600/15 hover:bg-red-600/25 border border-red-500/30 text-[11px] font-medium text-red-300 transition"
                      >
                        <span>{s.label}</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-2 text-zinc-400 px-2">
                <div className="flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce [animation-delay:0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-400 animate-bounce [animation-delay:0.3s]" />
                </div>
                <span className="text-[11px]">
                  {activeCompanion === "mochi" ? "Mochi đang suy nghĩ..." : "BELLA đang trả lời..."}
                </span>
              </div>
            )}
          </div>

          {/* Quick Prompt Chips */}
          <div className="px-3 pb-2 flex items-center gap-1.5 overflow-x-auto admin-sidebar-scroll">
            {quickPrompts.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleSend(chip)}
                disabled={sending}
                className="shrink-0 px-2.5 py-1 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] text-zinc-300 hover:text-white transition"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 p-2.5 border-t border-zinc-800/80 bg-zinc-950/60"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi từ vựng, ngữ pháp, mẹo TOEIC..."
              className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-red-500/60"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="p-2 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-40 text-white transition shrink-0"
              title="Gửi"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* ── SPEECH BUBBLE ── */}
      {!chatOpen && showBubble && currentTip && (
        <div className="pointer-events-auto relative max-w-[230px] sm:max-w-[260px] rounded-2xl border border-red-500/30 bg-[#14141d]/95 backdrop-blur-md px-3 py-2 text-[11px] text-zinc-200 shadow-xl ai-speech-pop">
          <button
            type="button"
            onClick={() => setShowBubble(false)}
            className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center text-[10px]"
            aria-label="Ẩn gợi ý"
          >
            ×
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveCompanion(currentTip.companion);
              setChatOpen(true);
            }}
            className="text-left leading-snug hover:text-white transition block"
          >
            <span className="font-bold text-red-400 mr-1">
              {currentTip.companion === "mochi" ? "Mochi:" : "BELLA:"}
            </span>
            <span>{currentTip.text}</span>
          </button>
        </div>
      )}

      {/* ── RUNNING MASCOTS STAGE (Bottom-Right Corner) ── */}
      <div
        className="ai-stage pointer-events-auto relative flex items-end justify-end pr-1 pt-2 pb-1 px-2 rounded-2xl bg-zinc-950/55 border border-zinc-800/70 backdrop-blur-md shadow-xl"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {/* Minimize button */}
        <button
          type="button"
          onClick={() => {
            setChatOpen(false);
            setMinimized(true);
          }}
          className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center shadow transition"
          title="Thu gọn linh vật AI"
        >
          <Minimize2 className="w-2.5 h-2.5" />
        </button>

          {/* Track */}
        <div className="relative flex items-end justify-end w-[195px] h-[58px] overflow-visible">
          {/* Sparkling Hover Heart */}
          {hovered && (
            <div className="absolute -top-3 right-12 flex items-center gap-1 text-[10px] font-bold text-pink-300 bg-pink-500/15 border border-pink-500/30 px-2 py-0.5 rounded-full animate-bounce pointer-events-none">
              <MessageCircleHeart className="w-3 h-3 text-pink-400" />
              <span>Chat với tụi mình nha!</span>
            </div>
          )}

          {/* Mochi running happily beside BELLA */}
          <button
            type="button"
            onClick={() => {
              setActiveCompanion("mochi");
              setChatOpen((v) => !v);
            }}
            className="ai-patrol-mochi mr-2 cursor-pointer focus:outline-none"
            title="Mochi AI — Bấm để trò chuyện!"
          >
            <div className="ai-run-hop">
              <MochiMascotSvg happy={hovered || chatOpen} />
            </div>
          </button>

          {/* BELLA running on right of track */}
          <button
            type="button"
            onClick={() => {
              setActiveCompanion("bella");
              setChatOpen((v) => !v);
            }}
            className="ai-patrol-bella cursor-pointer focus:outline-none"
            title="BELLA AI — Bấm để trò chuyện!"
          >
            <div className="ai-run-hop">
              <BellaMascotSvg happy={hovered || chatOpen} />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
