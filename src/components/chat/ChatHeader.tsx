"use client";

import React from "react";
import { 
  Home, 
  Video, 
  MessageSquare, 
  RefreshCw, 
  Volume2, 
  VolumeX 
} from "lucide-react";
import { ConnectionStatus } from "@/lib/types";
import { StrangeLinkLogo } from "@/components/StrangeLinkLogo";

interface ChatHeaderProps {
  chatMode: "video" | "text";
  onlineCount: number;
  status: ConnectionStatus;
  statusMessage: string;
  soundEnabled: boolean;
  toggleSound: () => void;
  onHome: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  chatMode,
  onlineCount,
  status,
  statusMessage,
  soundEnabled,
  toggleSound,
  onHome,
}) => {
  return (
    <header className="sticky top-0 z-40 flex items-center justify-between px-3.5 py-2.5 bg-dark-950/95 backdrop-blur-md border-b border-white/10 gap-2.5">
      {/* Brand & Mode */}
      <div className="flex items-center gap-2.5">
        <button
          onClick={onHome}
          className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          title="Return to Home"
        >
          <Home size={17} />
        </button>

        <StrangeLinkLogo size="sm" onClick={onHome} />

        <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-white/5 border border-white/10 text-slate-300 capitalize">
          {chatMode === "video" ? (
            <Video size={13} className="text-cyan-400" />
          ) : (
            <MessageSquare size={13} className="text-purple-400" />
          )}
          <span>{chatMode} Mode</span>
        </div>
      </div>

      {/* Center: Live Users & Match Status */}
      <div className="flex items-center gap-2">
        {/* Real Live Counter Pill */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/40 border border-cyan-500/30 text-cyan-300">
          <div className="relative flex items-center justify-center w-2 h-2">
            <span className="absolute w-full h-full rounded-full bg-emerald-400 animate-ping opacity-75" />
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          </div>
          <span className="font-bold text-white text-xs sm:text-sm">
            {onlineCount.toLocaleString()}
          </span>
          <span className="text-xs text-slate-400 hidden sm:inline">Live Online</span>
        </div>

        {/* Status Pill */}
        <div
          className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
            status === "connected"
              ? "bg-emerald-950/40 border border-emerald-500/30 text-emerald-400"
              : "bg-cyan-950/40 border border-cyan-500/30 text-cyan-400"
          }`}
        >
          {status === "searching" && (
            <RefreshCw size={12} className="animate-spin" />
          )}
          {status === "connected" && (
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          )}
          <span>{statusMessage}</span>
        </div>
      </div>

      {/* Right: Sound Toggle Only (Next, Disconnect, Chat removed from Navbar as requested) */}
      <div className="flex items-center gap-2">
        <button
          onClick={toggleSound}
          className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          title={soundEnabled ? "Mute Sound Effects" : "Unmute Sound Effects"}
        >
          {soundEnabled ? (
            <Volume2 size={17} className="text-cyan-400" />
          ) : (
            <VolumeX size={17} className="text-slate-400" />
          )}
        </button>
      </div>
    </header>
  );
};
