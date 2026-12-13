"use client";

import React from "react";
import { Video, MessageSquare, Check } from "lucide-react";

interface ModeSelectorProps {
  mode: "video" | "text";
  setMode: (mode: "video" | "text") => void;
}

export const ModeSelector: React.FC<ModeSelectorProps> = ({ mode, setMode }) => {
  return (
    <div className="mb-6">
      <label className="block font-display font-bold text-sm sm:text-base text-white mb-3">
        1. Choose Chat Mode
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* Video Mode Card */}
        <div
          onClick={() => setMode("video")}
          className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-3.5 ${
            mode === "video"
              ? "border-cyan-500 bg-cyan-950/25 shadow-lg shadow-cyan-500/10 ring-1 ring-cyan-500/50"
              : "border-white/10 bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/20"
          }`}
        >
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              mode === "video"
                ? "bg-cyan-500 text-black shadow-md shadow-cyan-500/30"
                : "bg-white/5 text-slate-400"
            }`}
          >
            <Video size={22} />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <h3 className="text-sm sm:text-base font-bold text-white font-display">
                Video Chat
              </h3>
              {mode === "video" && (
                <span className="w-5 h-5 rounded-full bg-cyan-500 text-black flex items-center justify-center">
                  <Check size={13} strokeWidth={3} />
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              50/50 split face-to-face video & audio with strangers.
            </p>
          </div>
        </div>

        {/* Text Mode Card */}
        <div
          onClick={() => setMode("text")}
          className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-3.5 ${
            mode === "text"
              ? "border-purple-500 bg-purple-950/25 shadow-lg shadow-purple-500/10 ring-1 ring-purple-500/50"
              : "border-white/10 bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/20"
          }`}
        >
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              mode === "text"
                ? "bg-purple-500 text-white shadow-md shadow-purple-500/30"
                : "bg-white/5 text-slate-400"
            }`}
          >
            <MessageSquare size={22} />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <h3 className="text-sm sm:text-base font-bold text-white font-display">
                Text Chat
              </h3>
              {mode === "text" && (
                <span className="w-5 h-5 rounded-full bg-purple-500 text-white flex items-center justify-center">
                  <Check size={13} strokeWidth={3} />
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Instant anonymous messaging only. No camera or microphone needed.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
