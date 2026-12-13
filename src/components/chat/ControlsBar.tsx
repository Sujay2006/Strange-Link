"use client";

import React, { useState } from "react";
import { 
  Mic, 
  MicOff, 
  Ghost, 
  MessageCircle, 
  RefreshCw, 
  PhoneOff, 
  ChevronDown, 
  ChevronUp, 
  SlidersHorizontal 
} from "lucide-react";

interface ControlsBarProps {
  isMuted: boolean;
  toggleMute: () => void;
  isFakeSkip: boolean;
  toggleFakeSkip: () => void;
  onToggleChat: () => void;
  isChatActive: boolean;
  unreadCount: number;
  onNextStranger: () => void;
  onDisconnect: () => void;
}

export const ControlsBar: React.FC<ControlsBarProps> = ({
  isMuted,
  toggleMute,
  isFakeSkip,
  toggleFakeSkip,
  onToggleChat,
  isChatActive,
  unreadCount,
  onNextStranger,
  onDisconnect,
}) => {
  // Open / Close state for the floating controls bar
  const [isOpen, setIsOpen] = useState<boolean>(true);

  if (!isOpen) {
    // COLLAPSED / CLOSED MODE: Minimal pill that never blocks video
    return (
      <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 p-1 bg-dark-950/90 backdrop-blur-xl border border-white/20 rounded-full shadow-2xl z-30 animate-fade-in select-none">
        <button
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold text-white bg-white/10 hover:bg-white/20 transition-all hover:scale-105 active:scale-95"
          title="Open Controls Bar"
        >
          <SlidersHorizontal size={13} className="text-cyan-400" />
          <span>Controls</span>
          {unreadCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-rose-500 text-white animate-pulse">
              {unreadCount}
            </span>
          )}
          <ChevronUp size={14} className="text-slate-400" />
        </button>

        {/* Quick Next Button even when controls are closed */}
        <button
          onClick={onNextStranger}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:brightness-110 shadow-md transition-all active:scale-95"
          title="Next Stranger (ESC)"
        >
          <RefreshCw size={12} />
          <span>Next</span>
        </button>
      </div>
    );
  }

  // EXPANDED / OPEN MODE: Full controls with Close / Hide button
  return (
    <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 bg-dark-900/95 backdrop-blur-xl border border-white/15 rounded-full shadow-2xl z-30 max-w-[96%] select-none animate-fade-in">
      {/* Mic Mute / Unmute */}
      <button
        onClick={toggleMute}
        className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
          isMuted
            ? "bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/30"
            : "bg-white/5 text-slate-200 border border-white/10 hover:bg-white/10"
        }`}
        title={isMuted ? "Unmute Microphone" : "Mute Microphone"}
      >
        {isMuted ? <MicOff size={14} /> : <Mic size={14} />}
        <span>{isMuted ? "Unmute" : "Mute"}</span>
      </button>

      {/* Fake Skip Button */}
      <button
        onClick={toggleFakeSkip}
        className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
          isFakeSkip
            ? "bg-amber-500/25 text-amber-300 border border-amber-500/50 shadow-md shadow-amber-500/20 ring-1 ring-amber-500/40"
            : "bg-white/5 text-slate-200 border border-white/10 hover:bg-white/10"
        }`}
        title={
          isFakeSkip
            ? "Fake Skip is Active! Click to reveal your camera"
            : "Fake Skip: Stranger will see 'Finding stranger...' without skipping"
        }
      >
        <Ghost size={14} className={isFakeSkip ? "animate-pulse" : ""} />
        <span>{isFakeSkip ? "Fake Skip: ON" : "Fake Skip"}</span>
      </button>

      {/* Chat Button (With Unread Badge) */}
      <button
        onClick={onToggleChat}
        className={`relative inline-flex items-center gap-1 sm:gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
          isChatActive
            ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/30"
            : "bg-white/10 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/20"
        }`}
        title="Toggle Chat"
      >
        <MessageCircle size={14} />
        <span>Chat</span>
        {unreadCount > 0 && (
          <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-rose-500 text-white animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Next Stranger Button */}
      <button
        onClick={onNextStranger}
        className="inline-flex items-center gap-1 sm:gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:brightness-110 shadow-lg shadow-purple-500/20 transition-all active:scale-95"
        title="Skip to Next Stranger (ESC)"
      >
        <RefreshCw size={13} />
        <span>Next</span>
      </button>

      {/* End Call / Disconnect Button */}
      <button
        onClick={onDisconnect}
        className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-bold text-rose-300 bg-rose-500/15 border border-rose-500/30 hover:bg-rose-500/25 hover:text-white transition-all active:scale-95"
        title="End Call and return to home page"
      >
        <PhoneOff size={13} />
        <span className="hidden sm:inline">End Call</span>
      </button>

      {/* Close / Hide Controls Button */}
      <button
        onClick={() => setIsOpen(false)}
        className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-full text-xs font-medium text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-all"
        title="Hide controls bar (Close)"
      >
        <ChevronDown size={14} />
        <span className="hidden sm:inline">Close</span>
      </button>
    </div>
  );
};
