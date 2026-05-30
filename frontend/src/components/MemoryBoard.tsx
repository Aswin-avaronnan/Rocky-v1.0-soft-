"use client";

import React from "react";
import { Database, Bookmark, PlusCircle, Sparkles, X } from "lucide-react";

interface MemoryBoardProps {
  isOpen: boolean;
  onClose: () => void;
  facts: string[];
}

export default function MemoryBoard({ isOpen, onClose, facts = [] }: MemoryBoardProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-80 md:w-96 glass-panel z-50 shadow-2xl flex flex-col border-l border-white/10 transition-transform duration-300">
      
      {/* Header */}
      <div className="p-4 border-b border-white/5 flex items-center justify-between bg-black/20">
        <div className="flex items-center space-x-2">
          <Database className="w-5 h-5 text-emerald-400" />
          <h2 className="text-sm font-semibold tracking-wider text-emerald-400 uppercase">
            Eridian Archive
          </h2>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-white p-1 rounded-md hover:bg-white/5 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Info Header */}
      <div className="p-3 bg-emerald-950/20 border-b border-emerald-500/10 px-4 flex items-start space-x-2.5">
        <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <p className="text-[10px] text-gray-400 leading-relaxed font-mono">
          Rocky extracts details from your statements using heuristic pattern extractors and stores them as persistent facts. This memory is injected into his system prompt dynamically.
        </p>
      </div>

      {/* Facts Archive Grid */}
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {facts.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 opacity-40">
            <PlusCircle className="w-8 h-8 text-gray-500 mb-2" />
            <p className="text-xs text-gray-400 font-mono">
              Archive empty. Tell Rocky facts like &quot;I work on science&quot; or &quot;My name is Andy&quot; to build Eridian records.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-gray-500 text-[10px] uppercase font-bold tracking-wider font-mono px-1">
              <span>Extracted Core Data:</span>
              <span className="text-emerald-400">{facts.length} RECORDS</span>
            </div>
            
            {facts.map((fact, index) => (
              <div 
                key={index} 
                className="bg-black/35 rounded-lg p-3 border border-emerald-500/10 hover:border-emerald-500/30 transition-all shadow-sm flex items-start space-x-3 group relative overflow-hidden"
              >
                {/* Glowing bottom line */}
                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                
                <div className="bg-emerald-950/50 rounded-md p-1.5 border border-emerald-500/20 shrink-0 mt-0.5">
                  <Bookmark className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="text-[8px] text-emerald-500/70 font-mono uppercase tracking-wider mb-0.5">
                    RECORD_ID_{index.toString().padStart(3, "0")}
                  </div>
                  <p className="text-xs text-gray-200 leading-relaxed font-mono break-words">
                    {fact}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 bg-black/40 border-t border-white/5 text-[9px] text-center font-mono text-gray-600">
        Eridian Memory Matrix - Sync Status: Local Active
      </div>
    </div>
  );
}
