"use client";

import React from "react";
import { MessageSquare } from "lucide-react";

interface TextModeViewProps {
  interestsParam: string[];
}

export const TextModeView: React.FC<TextModeViewProps> = ({ interestsParam }) => {
  return (
    <div className="hidden md:flex flex-col items-center justify-center w-[35%] bg-dark-900/60 border-r border-white/10 p-6 text-center">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500/20 to-cyan-500/20 border border-purple-500/40 flex items-center justify-center mb-4 shadow-lg shadow-purple-500/10">
        <MessageSquare size={32} className="text-purple-400" />
      </div>

      <h2 className="text-xl font-bold text-white mb-2 font-display">
        Text Chat Mode
      </h2>
      <p className="text-xs text-slate-400 leading-relaxed max-w-[260px] mb-5">
        100% anonymous random messaging. Pure stealth, low bandwidth, instant connection.
      </p>

      {interestsParam.length > 0 && (
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-3.5 w-full max-w-[280px]">
          <span className="text-[11px] text-slate-400 block mb-2 font-medium">
            Filter Interests:
          </span>
          <div className="flex flex-wrap gap-1.5 justify-center">
            {interestsParam.map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-950/50 border border-cyan-500/30 text-cyan-300"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
