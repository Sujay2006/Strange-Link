"use client";

import React from "react";
import { ShieldCheck, X } from "lucide-react";

interface SafetyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SafetyModal: React.FC<SafetyModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="relative max-w-lg w-full p-6 sm:p-8 rounded-2xl bg-dark-900/95 border border-white/15 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-white transition-colors"
          aria-label="Close"
        >
          <X size={20} />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <ShieldCheck size={22} />
          </div>
          <h2 className="text-xl font-bold text-white font-display">
            Community Rules & Safety
          </h2>
        </div>

        <p className="text-slate-300 text-sm mb-4 leading-relaxed">
          strangeLink is built for fun, friendly, and respectful random conversations.
          Please observe the following standards:
        </p>

        <ul className="text-slate-300 text-xs sm:text-sm space-y-2.5 list-disc list-inside mb-6 leading-relaxed">
          <li>
            <strong className="text-white">Be Respectful:</strong> Treat everyone with kindness and courtesy.
          </li>
          <li>
            <strong className="text-white">Zero Tolerance for Inappropriate Behavior:</strong> Nudity, sexual acts, hate speech, or harassment lead to permanent bans.
          </li>
          <li>
            <strong className="text-white">Protect Personal Info:</strong> Never disclose phone numbers, home addresses, or financial data.
          </li>
          <li>
            <strong className="text-white">Skip Anytime:</strong> If you feel uncomfortable, press the Next button or Esc key to immediately switch.
          </li>
          <li>
            <strong className="text-white">Age Requirement:</strong> You must be 18+ to use strangeLink.
          </li>
        </ul>

        <button
          onClick={onClose}
          className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-sm shadow-lg shadow-cyan-500/25 transition-all"
        >
          I Understand & Agree
        </button>
      </div>
    </div>
  );
};
