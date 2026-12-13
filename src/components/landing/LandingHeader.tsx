"use client";

import React from "react";
import { HelpCircle } from "lucide-react";
import { StrangeLinkLogo } from "@/components/StrangeLinkLogo";

interface LandingHeaderProps {
  onlineCount: number;
  onOpenGuidelines: () => void;
  onHome: () => void;
}

export const LandingHeader: React.FC<LandingHeaderProps> = ({
  onlineCount,
  onOpenGuidelines,
  onHome,
}) => {
  return (
    <header className="sticky top-0 z-50 bg-dark-950/85 backdrop-blur-md border-b border-white/10 px-4 sm:px-6 py-3.5">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        {/* Logo */}
        <StrangeLinkLogo size="md" showSubtitle onClick={onHome} />

        {/* Right Nav */}
        <div className="flex items-center gap-3">
          {/* Live Counter Pill */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-950/40 border border-cyan-500/30 text-cyan-300">
            <div className="relative flex items-center justify-center w-2 h-2">
              <span className="absolute w-full h-full rounded-full bg-emerald-400 animate-ping opacity-75" />
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            </div>
            <span className="font-bold text-white text-xs sm:text-sm">
              {onlineCount.toLocaleString()}
            </span>
            <span className="text-xs text-slate-400 hidden sm:inline">people online</span>
          </div>

          <button
            onClick={onOpenGuidelines}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10 hover:border-white/20 transition-all"
            aria-label="Community Rules"
          >
            <HelpCircle size={15} />
            <span className="hidden sm:inline">Safety & Rules</span>
          </button>
        </div>
      </div>
    </header>
  );
};
