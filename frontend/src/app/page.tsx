"use client";

import React, { useState, useEffect, useRef } from "react";
import { Brain, Database, Sliders, Volume2, ShieldCheck, HelpCircle } from "lucide-react";

import MascotCanvas from "../components/MascotCanvas";
import ChatWindow from "../components/ChatWindow";
import DebugPanel from "../components/DebugPanel";
import MemoryBoard from "../components/MemoryBoard";
import MascotController from "../components/MascotController";
import { playEmotionTone } from "../components/EridianSynth";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function Home() {
  // ── 1. Conversation & Agent State ──────────────────────────────────────────
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [agentState, setAgentState] = useState({
    history: [] as any[],
    message_count: 0,
    human_facts: [] as string[],
  });
  
  // Model and step-by-step reasoning captured from the last API call
  const [activeModel, setActiveModel] = useState("llama-3.3-70b-versatile");
  const [debugSteps, setDebugSteps] = useState<string[]>([]);
  
  // Custom API endpoint URL configuration
  const [apiUrl, setApiUrl] = useState("http://localhost:7860");

  // Load backend URL from localStorage if set
  useEffect(() => {
    const savedUrl = localStorage.getItem("ROCKY_BACKEND_URL");
    if (savedUrl) setApiUrl(savedUrl);
  }, []);

  // ── 2. UI Panel Toggles ───────────────────────────────────────────────────
  const [isDebugOpen, setIsDebugOpen] = useState(false);
  const [isMemoryOpen, setIsMemoryOpen] = useState(false);
  const [isControllerOpen, setIsControllerOpen] = useState(false);

  // ── 3. Mascot Settings State ──────────────────────────────────────────────
  const [mascotScale, setMascotScale] = useState(1.1);
  const [mascotSpeed, setMascotSpeed] = useState(1.0);
  const [synthVolume, setSynthVolume] = useState(0.25);
  const [autoRoam, setAutoRoam] = useState(true);

  // Mascot active physical animation states
  const [mascotState, setMascotState] = useState<"idle" | "thinking" | "talking">("idle");
  const [currentEmotion, setCurrentEmotion] = useState("[curious-ping]");

  // ── 4. Layout: Roaming & Docking Physics ──────────────────────────────────
  const [isDocked, setIsDocked] = useState(false);
  const [floatPos, setFloatPos] = useState({ x: 75, y: 35 }); // viewport percentage coordinates
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const dragPosStart = useRef({ x: 0, y: 0 });

  // Reset mascot emotion/state timer
  const emotionTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-roaming timer
  useEffect(() => {
    if (!autoRoam || isDocked || isDragging || mascotState === "thinking") return;

    const interval = setInterval(() => {
      // Periodic drift to a random safe spot on screen
      const randomX = Math.floor(Math.random() * 60) + 15; // 15% to 75%
      const randomY = Math.floor(Math.random() * 50) + 15; // 15% to 65%
      setFloatPos({ x: randomX, y: randomY });
    }, 7000);

    return () => clearInterval(interval);
  }, [autoRoam, isDocked, isDragging, mascotState]);

  // ── 5. Mouse Drag Handlers ────────────────────────────────────────────────
  const handleDragStart = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDocked) return;
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    
    // Calculate initial pixel positions into percentage
    const el = e.currentTarget.getBoundingClientRect();
    const parentW = window.innerWidth;
    const parentH = window.innerHeight;
    
    dragPosStart.current = {
      x: (el.left / parentW) * 100,
      y: (el.top / parentH) * 100,
    };
    
    e.preventDefault();
  };

  useEffect(() => {
    const handleDragMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const deltaX = e.clientX - dragStart.current.x;
      const deltaY = e.clientY - dragStart.current.y;
      
      const parentW = window.innerWidth;
      const parentH = window.innerHeight;
      
      const newX = dragPosStart.current.x + (deltaX / parentW) * 100;
      const newY = dragPosStart.current.y + (deltaY / parentH) * 100;
      
      // Clamp within safe viewport borders
      setFloatPos({
        x: Math.max(2, Math.min(88, newX)),
        y: Math.max(2, Math.min(80, newY)),
      });
    };

    const handleDragEnd = () => {
      if (isDragging) setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener("mousemove", handleDragMove);
      window.addEventListener("mouseup", handleDragEnd);
    }

    return () => {
      window.removeEventListener("mousemove", handleDragMove);
      window.removeEventListener("mouseup", handleDragEnd);
    };
  }, [isDragging]);

  // ── 6. Trigger Physical Reaction Helper ────────────────────────────────────
  const triggerMascotReaction = (emotionTag: string, talkDurationMs: number = 4000) => {
    if (emotionTimeoutRef.current) {
      clearTimeout(emotionTimeoutRef.current);
    }

    // Set animation pose to active emoting speech
    setMascotState("talking");
    setCurrentEmotion(emotionTag);

    // Fade out and return to idle state after conversational pause
    emotionTimeoutRef.current = setTimeout(() => {
      setMascotState("idle");
      setCurrentEmotion("");
    }, talkDurationMs);
  };

  // ── 7. REST API Handlers ───────────────────────────────────────────────────
  
  // POST /api/chat
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    
    // Add user message to UI chat instantly
    const updatedMessages = [...messages, { role: "user", content: userMessage } as Message];
    setMessages(updatedMessages);
    setIsLoading(true);
    setMascotState("thinking");

    try {
      const response = await fetch(`${apiUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage,
          history: agentState.history,
          message_count: agentState.message_count,
          human_facts: agentState.human_facts,
        }),
      });

      if (!response.ok) {
        throw new Error(`Agent API responded with status ${response.status}`);
      }

      const data = await response.json();

      // Add Rocky's response to the conversation log
      setMessages([...updatedMessages, { role: "assistant", content: data.response }]);
      
      // Update persistent agent session states
      setAgentState({
        history: data.history,
        message_count: data.message_count,
        human_facts: data.human_facts,
      });

      // Cache telemetry
      setActiveModel(data.model);
      setDebugSteps(data.steps);

      // Trigger 3D movement reactions and synthesiser audio
      triggerMascotReaction(data.emotion, 5000);
      playEmotionTone(data.emotion, synthVolume);

    } catch (err: any) {
      console.error(err);
      setMessages([
        ...updatedMessages,
        {
          role: "assistant",
          content: `[danger-alarm] Rocky communication-pattern failed! Error details: ${err.message}. Question? Check backend server console or settings.`,
        },
      ]);
      setMascotState("idle");
    } finally {
      setIsLoading(false);
    }
  };

  // POST /api/reset
  const handleResetConversation = async () => {
    if (window.confirm("Are you sure you want to wipe Rocky's memory? This clears your chat logs and facts.")) {
      try {
        await fetch(`${apiUrl}/api/reset`, { method: "POST" });
      } catch (e) {
        console.warn("Wiping local memory only, backend reset endpoint unreachable");
      }
      
      setMessages([]);
      setAgentState({ history: [], message_count: 0, human_facts: [] });
      setDebugSteps([]);
      setMascotState("idle");
      setCurrentEmotion("[happy-trill]");
      playEmotionTone("[happy-trill]", synthVolume);
    }
  };

  // Config custom HF backend URL
  const handleUpdateBackendUrl = (url: string) => {
    let clean = url.trim();
    if (clean.endsWith("/")) clean = clean.slice(0, -1);
    setApiUrl(clean);
    localStorage.setItem("ROCKY_BACKEND_URL", clean);
  };

  return (
    <main className="min-height-100vh w-screen flex flex-col relative bg-gradient-to-b from-[#070709] via-[#0b0b0e] to-[#121217] text-white p-4 overflow-hidden">
      
      {/* ── Background Starry Sky Canvas overlay ────────────────────────────── */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.02),transparent)] pointer-events-none"></div>

      {/* ── Top Dashboard Header ────────────────────────────────────────────── */}
      <header className="w-full flex flex-col sm:flex-row items-center justify-between pb-4 border-b border-white/5 mb-4 shrink-0">
        <div className="flex items-center space-x-3.5 mb-3 sm:mb-0">
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2 flex items-center justify-center shrink-0">
            <span className="text-emerald-400 font-bold eridian-font text-lg tracking-wider">🪨</span>
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-base font-extrabold tracking-widest uppercase">ROCKY</h1>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/20">V1.0-SOFT</span>
            </div>
            <p className="text-[10px] text-gray-500 font-mono">
              Eridian science officer conversational terminal
            </p>
          </div>
        </div>

        {/* Backend API Configuration */}
        <div className="flex items-center space-x-2 bg-black/40 border border-white/5 rounded-lg px-3 py-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider hidden md:inline">
            FastAPI:
          </span>
          <input
            type="text"
            value={apiUrl}
            onChange={(e) => handleUpdateBackendUrl(e.target.value)}
            placeholder="http://localhost:7860"
            className="bg-transparent border-none text-[10px] font-mono text-emerald-400 w-44 focus:outline-none placeholder-emerald-800"
          />
        </div>
      </header>

      {/* ── Main workspace layout ────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-row space-x-4 min-h-0 w-full relative">
        
        {/* A. Left static 3D Mascot Panel (renders ONLY when docked) */}
        {isDocked && (
          <div className="w-80 lg:w-96 glass-panel flex flex-col border border-white/5 overflow-hidden shadow-lg animate-fadeIn relative shrink-0">
            <div className="p-3 border-b border-white/5 bg-black/30 flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold tracking-wider text-emerald-400 uppercase">
                3D SECURE_DOCK
              </span>
              <button 
                onClick={() => setIsDocked(false)}
                className="text-[9px] font-mono text-gray-400 hover:text-white px-2 py-0.5 rounded bg-white/5"
              >
                UNDOCK
              </button>
            </div>
            
            {/* 3D Canvas element */}
            <div className="flex-1 min-h-[350px] relative">
              <MascotCanvas
                state={mascotState}
                emotion={currentEmotion}
                scale={mascotScale}
                speed={mascotSpeed}
              />
              
              {/* Overlay emotion chime label */}
              {currentEmotion && (
                <div className="absolute bottom-4 left-4 right-4 bg-black/75 border border-emerald-500/20 px-3 py-2 rounded-lg text-center backdrop-blur-md">
                  <div className="text-[8px] text-emerald-500 font-mono uppercase tracking-widest mb-0.5">
                    CHORD ACTIVE:
                  </div>
                  <div className="text-xs font-mono eridian-font font-bold text-gray-200">
                    {currentEmotion}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* B. Chat Window Core (Always occupies the remaining center grid space) */}
        <div className="flex-1 flex flex-col min-w-0">
          <ChatWindow
            messages={messages}
            input={input}
            onInputChange={setInput}
            onSubmit={handleSendMessage}
            onReset={handleResetConversation}
            isLoading={isLoading}
            isDocked={isDocked}
            onToggleDock={() => setIsDocked(!isDocked)}
            onOpenDebug={() => {
              setIsDebugOpen(!isDebugOpen);
              setIsMemoryOpen(false);
              setIsControllerOpen(false);
            }}
            onOpenMemory={() => {
              setIsMemoryOpen(!isMemoryOpen);
              setIsDebugOpen(false);
              setIsControllerOpen(false);
            }}
            onOpenController={() => {
              setIsControllerOpen(!isControllerOpen);
              setIsDebugOpen(false);
              setIsMemoryOpen(false);
            }}
          />
        </div>

        {/* C. Collapsible Drawer panels (Slide-in overlays on the right side) */}
        <DebugPanel
          isOpen={isDebugOpen}
          onClose={() => setIsDebugOpen(false)}
          steps={debugSteps}
          model={activeModel}
          messageCount={agentState.message_count}
        />

        <MemoryBoard
          isOpen={isMemoryOpen}
          onClose={() => setIsMemoryOpen(false)}
          facts={agentState.human_facts}
        />

        <MascotController
          isOpen={isControllerOpen}
          onClose={() => setIsControllerOpen(false)}
          scale={mascotScale}
          onScaleChange={setMascotScale}
          speed={mascotSpeed}
          onSpeedChange={setMascotSpeed}
          volume={synthVolume}
          onVolumeChange={setSynthVolume}
          autoRoam={autoRoam}
          onAutoRoamToggle={() => setAutoRoam(!autoRoam)}
          onTriggerEmotion={(tag) => triggerMascotReaction(tag, 3500)}
        />
      </div>

      {/* ── 8. Floating 3D Companion Canvas (Renders ONLY when isDocked is false) ──────────────── */}
      {!isDocked && (
        <div
          onMouseDown={handleDragStart}
          className="absolute z-40 floating-companion group"
          style={{
            left: `${floatPos.x}%`,
            top: `${floatPos.y}%`,
            width: `${190 * mascotScale}px`,
            height: `${190 * mascotScale}px`,
            transition: isDragging ? "none" : "all 3.5s cubic-bezier(0.25, 1, 0.5, 1)",
            transform: isDragging ? "scale(1.05)" : "none",
          }}
        >
          {/* Border Glow representing drag handles */}
          <div className="absolute inset-0 rounded-full border border-dashed border-emerald-500/0 group-hover:border-emerald-500/25 transition duration-300 pointer-events-none">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 bg-emerald-950/75 border border-emerald-500/30 text-[7px] text-emerald-400 font-mono uppercase px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition duration-300">
              DRAG_TO_MOVE
            </div>
          </div>

          <MascotCanvas
            state={mascotState}
            emotion={currentEmotion}
            scale={0.9} // Slight compression inside absolute circle
            speed={mascotSpeed}
          />

          {/* Floating emotion bubble (appears when emoted in free roaming) */}
          {currentEmotion && (
            <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-black/85 border border-emerald-500/25 px-2 py-1 rounded text-center shadow-lg pointer-events-none whitespace-nowrap animate-bounce">
              <span className="text-[9px] font-mono text-emerald-400 font-bold eridian-font">
                {currentEmotion}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Subtle Bottom Footer */}
      <footer className="w-full text-center text-[9px] font-mono text-gray-600 pt-3 border-t border-white/5 mt-4 shrink-0 flex flex-row items-center justify-between">
        <span>ROCKY ERIDIAN AGENT &bull; PROJECT HAIL MARY EXPERIMENT NODE</span>
        <span className="flex items-center space-x-1 text-emerald-600">
          <Brain className="w-3 h-3 text-emerald-500" />
          <span>Agent Loop Calibrated</span>
        </span>
      </footer>
    </main>
  );
}
