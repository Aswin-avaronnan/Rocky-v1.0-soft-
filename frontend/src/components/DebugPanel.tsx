"use client";

import React from "react";
import { Terminal, ShieldCheck, RefreshCw, Cpu, Brain, X } from "lucide-react";

interface DebugPanelProps {
  isOpen: boolean;
  onClose: () => void;
  steps: string[];
  model: string;
  messageCount: number;
}

export default function DebugPanel({
  isOpen,
  onClose,
  steps = [],
  model = "llama-3.3-70b-versatile",
  messageCount = 0,
}: DebugPanelProps) {
  if (!isOpen) return null;

  // Helper to parse steps and apply distinct styling
  const formatStep = (step: string) => {
    const lower = step.toLowerCase();
    let label = "PROCESS";
    let colorClass = "text-gray-400 border-gray-700 bg-gray-900/60";

    if (lower.startsWith("observe")) {
      label = "OBSERVE";
      colorClass = "text-emerald-400 border-emerald-500/30 bg-emerald-950/40";
    } else if (lower.startsWith("context")) {
      label = "CONTEXT";
      colorClass = "text-sky-400 border-sky-500/30 bg-sky-950/40";
    } else if (lower.startsWith("generated")) {
      label = "GENERATE";
      colorClass = "text-indigo-400 border-indigo-500/30 bg-indigo-950/40";
    } else if (lower.startsWith("critique")) {
      label = "CRITIQUE";
      colorClass = "text-amber-400 border-amber-500/30 bg-amber-950/40";
    } else if (lower.startsWith("improved")) {
      label = "IMPROVE";
      colorClass = "text-lime-400 border-lime-500/30 bg-lime-950/40";
    }

    return (
      <div className="mb-4 border-l-2 border-slate-700 pl-4 py-1" key={step}>
        <div className="flex items-center space-x-2 mb-1.5">
          <span className={`eridian-font text-[10px] font-bold px-2 py-0.5 rounded border ${colorClass}`}>
            {label}
          </span>
          <span className="text-[10px] text-gray-500 eridian-font">SYSTEM_TICK</span>
        </div>
        <p className="text-xs text-gray-300 eridian-font font-mono leading-relaxed break-words whitespace-pre-wrap">
          {step}
        </p>
      </div>
    );
  };

  return (
    <div className="fixed inset-y-0 right-0 w-80 md:w-96 glass-panel z-50 shadow-2xl flex flex-col border-l border-white/10 transition-transform duration-300">
      
      {/* Panel Header */}
      <div className="p-4 border-b border-white/5 flex items-center justify-between bg-black/20">
        <div className="flex items-center space-x-2">
          <Brain className="w-5 h-5 text-emerald-400 animate-pulse" />
          <h2 className="text-sm font-semibold tracking-wider text-emerald-400 uppercase">
            Eridian Cogitator
          </h2>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-white p-1 rounded-md hover:bg-white/5 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Stats Summary */}
      <div className="p-4 bg-white/[0.02] border-b border-white/5 grid grid-cols-2 gap-2 text-xs">
        <div className="bg-black/35 rounded-lg p-2.5 border border-white/5 flex items-center space-x-2">
          <Cpu className="w-3.5 h-3.5 text-indigo-400" />
          <div>
            <div className="text-[9px] text-gray-500 font-medium tracking-wider uppercase">Active Engine</div>
            <div className="font-semibold text-gray-200 eridian-font text-[10px] truncate max-w-[120px]" title={model}>
              {model.split("-")[0].toUpperCase()} ({model.includes("70b") ? "70B" : "8B"})
            </div>
          </div>
        </div>

        <div className="bg-black/35 rounded-lg p-2.5 border border-white/5 flex items-center space-x-2">
          <Terminal className="w-3.5 h-3.5 text-emerald-400" />
          <div>
            <div className="text-[9px] text-gray-500 font-medium tracking-wider uppercase">Ticks / Count</div>
            <div className="font-semibold text-gray-200 eridian-font text-[10px]">
              {messageCount} CYCLES
            </div>
          </div>
        </div>
      </div>

      {/* Reasoning Loop Log */}
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {steps.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 opacity-40">
            <ShieldCheck className="w-8 h-8 text-gray-500 mb-2" />
            <p className="text-xs text-gray-400 font-mono">
              Waiting for neural telemetry... Send a message to capture agent logic.
            </p>
          </div>
        ) : (
          <div>
            <div className="flex items-center space-x-2 mb-4 text-emerald-400/80">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span className="text-[10px] uppercase font-bold tracking-wider font-mono">
                TELEMETRY CAPTURED:
              </span>
            </div>
            {steps.map(formatStep)}
          </div>
        )}
      </div>

      {/* Footer Details */}
      <div className="p-3 bg-black/40 border-t border-white/5 text-[9px] text-center font-mono text-gray-600">
        Rocky Agentic Loop v1.0.0 (Observe &gt; Think &gt; Generate &gt; Critique &gt; Improve)
      </div>
    </div>
  );
}
