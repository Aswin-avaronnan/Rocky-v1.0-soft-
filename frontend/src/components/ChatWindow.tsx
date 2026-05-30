"use client";

import React, { useRef, useEffect } from "react";
import { Send, Trash2, Compass, Anchor, Disc } from "lucide-react";
const EMOTION_TAGS = [
  "[happy-trill]",
  "[excited-shriek]",
  "[confused-chord]",
  "[sad-low]",
  "[thinking-hum]",
  "[curious-ping]",
  "[danger-alarm]",
  "[love-chord]",
];

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface ChatWindowProps {
  messages: Message[];
  input: string;
  onInputChange: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onReset: () => void;
  isLoading: boolean;
  isDocked: boolean;
  onToggleDock: () => void;
  onOpenDebug: () => void;
  onOpenMemory: () => void;
  onOpenController: () => void;
}

export default function ChatWindow({
  messages = [],
  input = "",
  onInputChange,
  onSubmit,
  onReset,
  isLoading,
  isDocked,
  onToggleDock,
  onOpenDebug,
  onOpenMemory,
  onOpenController,
}: ChatWindowProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom when new messages arrive or loading states toggle
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading]);

  // Strip emotion tags out of the readable text for Rocky's balloon, returning the emotion and text
  const parseRockySpeech = (content: string) => {
    let emotion = "[curious-ping]";
    let cleanText = content;

    for (const tag of EMOTION_TAGS) {
      if (content.includes(tag)) {
        emotion = tag;
        cleanText = content.replace(tag, "").trim();
        break;
      }
    }

    return { emotion, cleanText };
  };

  const getEmotionBadgeColor = (emotion: string) => {
    const e = emotion.toLowerCase();
    if (e.includes("happy-trill")) return "text-emerald-400 border-emerald-500/20 bg-emerald-950/20";
    if (e.includes("excited-shriek")) return "text-amber-400 border-amber-500/20 bg-amber-950/20";
    if (e.includes("confused-chord")) return "text-orange-400 border-orange-500/20 bg-orange-950/20";
    if (e.includes("sad-low")) return "text-blue-400 border-blue-500/20 bg-blue-950/20";
    if (e.includes("thinking-hum")) return "text-indigo-400 border-indigo-500/20 bg-indigo-950/20";
    if (e.includes("curious-ping")) return "text-lime-400 border-lime-500/20 bg-lime-950/20";
    if (e.includes("danger-alarm")) return "text-red-400 border-red-500/20 bg-red-950/20";
    if (e.includes("love-chord")) return "text-pink-400 border-pink-500/20 bg-pink-950/20";
    return "text-emerald-400 border-emerald-500/20 bg-emerald-950/20";
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-black/10 rounded-xl border border-white/5 overflow-hidden">
      
      {/* Upper Chat Header */}
      <div className="p-4 border-b border-white/5 bg-black/30 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <div>
            <h1 className="text-sm font-bold tracking-wider text-gray-200">
              ROCKY_V1.0_PROT
            </h1>
            <p className="text-[10px] text-gray-400 font-mono">
              Eridian Science Officer Node
            </p>
          </div>
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center space-x-1.5 md:space-x-2">
          {/* Dock / Float Toggle */}
          <button
            onClick={onToggleDock}
            className="text-xs font-mono text-gray-400 hover:text-white px-2 py-1.5 rounded bg-white/5 hover:bg-white/10 transition flex items-center space-x-1 border border-white/5"
            title={isDocked ? "Release Rocky to wander screen" : "Dock Rocky neatly in sidebar"}
          >
            {isDocked ? (
              <>
                <Compass className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">FLOAT</span>
              </>
            ) : (
              <>
                <Anchor className="w-3.5 h-3.5 text-indigo-400" />
                <span className="hidden sm:inline">DOCK</span>
              </>
            )}
          </button>

          {/* Dashboards */}
          <button
            onClick={onOpenController}
            className="text-[10px] md:text-xs font-mono text-gray-400 hover:text-white px-2 py-1.5 rounded bg-white/5 hover:bg-white/10 transition border border-white/5"
          >
            MASCOT
          </button>
          
          <button
            onClick={onOpenMemory}
            className="text-[10px] md:text-xs font-mono text-gray-400 hover:text-white px-2 py-1.5 rounded bg-white/5 hover:bg-white/10 transition border border-white/5"
          >
            ARCHIVE
          </button>

          <button
            onClick={onOpenDebug}
            className="text-[10px] md:text-xs font-mono text-gray-400 hover:text-white px-2 py-1.5 rounded bg-white/5 hover:bg-white/10 transition border border-white/5"
          >
            DEBUG
          </button>

          {/* Reset */}
          <button
            onClick={onReset}
            className="text-gray-400 hover:text-red-400 p-1.5 rounded hover:bg-white/5 transition"
            title="Wipe conversation logs"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Message History Viewport */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 custom-scrollbar">
        {messages.length === 0 ? (
          /* Empty State - Eridian Introduction Card */
          <div className="h-full flex items-center justify-center p-4">
            <div className="max-w-md bg-black/40 rounded-xl border border-white/5 p-6 space-y-4 text-center glass-panel">
              <div className="w-12 h-12 rounded-full bg-emerald-950/50 border border-emerald-500/20 flex items-center justify-center mx-auto">
                <Disc className="w-6 h-6 text-emerald-400 animate-spin" style={{ animationDuration: '4s' }} />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-bold tracking-widest text-emerald-400 font-mono">
                  ERIDIAN CONTACT INITIATED
                </h3>
                <p className="text-[11px] text-gray-400 font-mono">
                  Star system: 40 Eridani A / Sub-sector: Science
                </p>
              </div>
              
              <div className="border-t border-b border-white/5 py-4 text-left space-y-2 text-xs text-gray-300 font-mono leading-relaxed bg-black/20 px-4 rounded-lg">
                <p className="text-emerald-400 font-bold mb-1">Eridian Protocol:</p>
                <p>&bull; Speaks broken English with short sentences.</p>
                <p>&bull; invents logical compound terms (e.g. computer = <b>think-box</b>).</p>
                <p>&bull; Always communicates with auditory emotion chords.</p>
                <p>&bull; Eats copper, breathes hot atmosphere, cannot see light.</p>
              </div>

              <p className="text-xs text-gray-400 font-mono italic">
                Type a greeting below. Rocky is waiting to examine human biological anomalies.
              </p>
            </div>
          </div>
        ) : (
          /* Conversation Logs */
          <div className="space-y-4">
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              
              if (isUser) {
                // User Message
                return (
                  <div key={idx} className="flex justify-end w-full">
                    <div className="max-w-[80%] bg-white/[0.03] border border-white/5 rounded-2xl rounded-tr-sm px-4 py-3 shadow-md">
                      <div className="text-[8px] text-gray-500 font-mono uppercase tracking-wider mb-1">
                        HUMAN_BIOLOGY
                      </div>
                      <p className="text-xs text-gray-200 leading-relaxed break-words font-sans">
                        {msg.content}
                      </p>
                    </div>
                  </div>
                );
              } else {
                // Rocky Message
                const { emotion, cleanText } = parseRockySpeech(msg.content);
                return (
                  <div key={idx} className="flex justify-start w-full">
                    <div className="max-w-[85%] bg-emerald-950/[0.06] border border-emerald-500/10 rounded-2xl rounded-tl-sm px-4 py-3 shadow-lg relative overflow-hidden">
                      {/* Subtle green ambient background glow */}
                      <div className="absolute -top-12 -left-12 w-24 h-24 rounded-full bg-emerald-500/5 blur-2xl pointer-events-none"></div>

                      <div className="flex items-center space-x-2 mb-1.5">
                        <span className="text-[8px] text-emerald-500/70 font-mono uppercase tracking-wider font-bold">
                          ERIDIAN_SPEECH
                        </span>
                        <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full border eridian-font ${getEmotionBadgeColor(emotion)}`}>
                          {emotion.toUpperCase()}
                        </span>
                      </div>
                      
                      <p className="text-xs text-emerald-100 font-mono leading-relaxed break-words eridian-font">
                        {cleanText}
                      </p>
                    </div>
                  </div>
                );
              }
            })}
          </div>
        )}

        {/* Eridian Thinking Indicator */}
        {isLoading && (
          <div className="flex justify-start w-full animate-pulse">
            <div className="bg-emerald-950/[0.04] border border-emerald-500/5 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm flex items-center space-x-2">
              <div className="flex space-x-1">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: "0ms" }} />
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: "150ms" }} />
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
              <span className="text-[10px] text-gray-500 font-mono">
                Rocky is vibrating communication-patterns...
              </span>
            </div>
          </div>
        )}

        {/* Scroll Anchor */}
        <div ref={scrollRef} />
      </div>

      {/* Input Message Form */}
      <form onSubmit={onSubmit} className="p-4 border-t border-white/5 bg-black/20 flex items-center space-x-2">
        <input
          type="text"
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          disabled={isLoading}
          placeholder={isLoading ? "Rocky is thinking..." : "Signal communication-patterns to Rocky..."}
          className="flex-1 bg-black/40 border border-white/10 rounded-lg px-4 py-3 text-xs text-gray-200 focus:outline-none focus:border-emerald-500/60 font-mono transition duration-200 placeholder-gray-600 disabled:opacity-55"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-800 disabled:opacity-40 text-black p-3 rounded-lg transition duration-200 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
