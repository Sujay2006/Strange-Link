"use client";

import React from "react";

interface LandingFooterProps {
  onOpenGuidelines: () => void;
}

export const LandingFooter: React.FC<LandingFooterProps> = ({ onOpenGuidelines }) => {
  return (
    <footer className="border-t border-white/10 bg-dark-950/90 py-7 px-4 sm:px-6 text-slate-400 text-xs">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div>
          © 2026 <strong className="text-white">strangeLink</strong>. Anonymous random video & text chat.
        </div>
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={onOpenGuidelines}
            className="hover:text-slate-200 transition-colors"
          >
            Terms of Service
          </button>
          <button
            type="button"
            onClick={onOpenGuidelines}
            className="hover:text-slate-200 transition-colors"
          >
            Community Rules
          </button>
          <button
            type="button"
            onClick={onOpenGuidelines}
            className="hover:text-slate-200 transition-colors"
          >
            Safety Tips
          </button>
        </div>
      </div>
    </footer>
  );
};
