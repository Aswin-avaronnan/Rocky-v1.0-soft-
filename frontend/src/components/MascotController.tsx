"use client";

import React from "react";
import { Sliders, Volume2, Move, Smile, Play, X } from "lucide-react";
import { playEmotionTone } from "./EridianSynth";

interface MascotControllerProps {
  isOpen: boolean;
  onClose: () => void;
  scale: number;
  onScaleChange: (s: number) => void;
  speed: number;
  onSpeedChange: (s: number) => void;
  volume: number;
  onVolumeChange: (v: number) => void;
  autoRoam: boolean;
  onAutoRoamToggle: () => void;
  onTriggerEmotion: (emotion: string) => void;
}

const EMOTIONS = [
  { tag: "[happy-trill]", name: "Happy Trill", color: "border-emerald-500 text-emerald-400 hover:bg-emerald-950/20" },
  { tag: "[excited-shriek]", name: "Excited Shriek", color: "border-amber-500 text-amber-400 hover:bg-amber-950/20" },
  { tag: "[confused-chord]", name: "Confused Chord", color: "border-orange-500 text-orange-400 hover:bg-orange-950/20" },
  { tag: "[sad-low]", name: "Sad Low", color: "border-blue-500 text-blue-400 hover:bg-blue-950/20" },
  { tag: "[thinking-hum]", name: "Thinking Hum", color: "border-indigo-500 text-indigo-400 hover:bg-indigo-950/20" },
  { tag: "[curious-ping]", name: "Curious Ping", color: "border-lime-500 text-lime-400 hover:bg-lime-950/20" },
  { tag: "[danger-alarm]", name: "Danger Alarm", color: "border-red-500 text-red-400 hover:bg-red-950/20" },
  { tag: "[love-chord]", name: "Love Chord", color: "border-pink-500 text-pink-400 hover:bg-pink-950/20" },
];

export default function MascotController({
  isOpen,
  onClose,
  scale,
  onScaleChange,
  speed,
  onSpeedChange,
  volume,
  onVolumeChange,
  autoRoam,
  onAutoRoamToggle,
  onTriggerEmotion,
}: MascotControllerProps) {
  if (!isOpen) return null;

  const handleTestEmotion = (tag: string) => {
    // 1. Trigger the visual animation
    onTriggerEmotion(tag);
    // 2. Play the synthesized audio
    playEmotionTone(tag, volume);
  };

  return (
    <div className="fixed inset-y-0 right-0 w-80 md:w-96 glass-panel z-50 shadow-2xl flex flex-col border-l border-white/10 transition-transform duration-300">
      
      {/* Header */}
      <div className="p-4 border-b border-white/5 flex items-center justify-between bg-black/20">
        <div className="flex items-center space-x-2">
          <Sliders className="w-5 h-5 text-emerald-400" />
          <h2 className="text-sm font-semibold tracking-wider text-emerald-400 uppercase">
            Mascot Dashboard
          </h2>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-white p-1 rounded-md hover:bg-white/5 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar">
        
        {/* Core Settings: Scale & Speed */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2 text-emerald-400/80 text-[10px] uppercase font-bold tracking-wider font-mono">
            <Move className="w-3.5 h-3.5" />
            <span>Telemetry & Movement</span>
          </div>

          <div className="space-y-3 bg-black/30 p-3.5 rounded-lg border border-white/5">
            {/* Scale */}
            <div>
              <div className="flex justify-between text-xs font-mono text-gray-400 mb-1">
                <span>Mascot Size</span>
                <span className="text-emerald-400 font-bold">{scale.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={scale}
                onChange={(e) => onScaleChange(parseFloat(e.target.value))}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
            </div>

            {/* Animation Speed */}
            <div>
              <div className="flex justify-between text-xs font-mono text-gray-400 mb-1">
                <span>Wiggle / Anim Speed</span>
                <span className="text-emerald-400 font-bold">{speed.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="3.0"
                step="0.1"
                value={speed}
                onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
            </div>

            {/* Auto Roam toggle */}
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-mono text-gray-400">Enable Screen Roaming</span>
              <button
                onClick={onAutoRoamToggle}
                className={`w-9 h-5 rounded-full p-0.5 transition-colors ${
                  autoRoam ? "bg-emerald-500" : "bg-slate-800"
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    autoRoam ? "transform translate-x-4" : ""
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Audio Synthesis Settings */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2 text-emerald-400/80 text-[10px] uppercase font-bold tracking-wider font-mono">
            <Volume2 className="w-3.5 h-3.5" />
            <span>Web Audio Synth Mixer</span>
          </div>

          <div className="bg-black/30 p-3.5 rounded-lg border border-white/5 space-y-2">
            <div className="flex justify-between text-xs font-mono text-gray-400 mb-1">
              <span>Synthesizer Chime Volume</span>
              <span className="text-emerald-400 font-bold">{(volume * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min="0.0"
              max="1.0"
              step="0.05"
              value={volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
            <p className="text-[9px] text-gray-500 font-mono leading-relaxed mt-1">
              Controls procedural sound volume generated via real-time Web Audio API oscillators. Set to 0% to mute.
            </p>
          </div>
        </div>

        {/* Emotion / Sound Trigger Board */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2 text-emerald-400/80 text-[10px] uppercase font-bold tracking-wider font-mono">
            <Smile className="w-3.5 h-3.5" />
            <span>Manual Emotion Signals</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {EMOTIONS.map((emo) => (
              <button
                key={emo.tag}
                onClick={() => handleTestEmotion(emo.tag)}
                className={`p-2.5 rounded-lg border text-left flex flex-col justify-between h-20 transition-all font-mono shadow-sm shrink-0 border-white/5 ${emo.color}`}
              >
                <span className="text-[10px] uppercase font-bold tracking-wide leading-tight">
                  {emo.name}
                </span>
                <div className="flex items-center justify-between w-full pt-1">
                  <span className="text-[8px] text-gray-500 truncate max-w-[100px]">{emo.tag}</span>
                  <Play className="w-2.5 h-2.5 fill-current opacity-70" />
                </div>
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Footer */}
      <div className="p-3 bg-black/40 border-t border-white/5 text-[9px] text-center font-mono text-gray-600">
        Engine calibration: Active / Hardware control: Simulated
      </div>
    </div>
  );
}
