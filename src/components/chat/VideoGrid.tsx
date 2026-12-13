"use client";

import React, { useState, useEffect } from "react";
import { 
  Users, 
  Maximize2, 
  Rows2, 
  Ghost,
  Repeat,
  VolumeX
} from "lucide-react";
import { ConnectionStatus } from "@/lib/types";
import { ControlsBar } from "./ControlsBar";

interface VideoGridProps {
  remoteVideoRef: React.RefObject<HTMLVideoElement | null>;
  localVideoRef: React.RefObject<HTMLVideoElement | null>;
  status: ConnectionStatus;
  partnerNickname: string;
  sharedInterests: string[];
  interestsParam: string[];
  nicknameParam: string;
  isMuted: boolean;
  toggleMute: () => void;
  isFakeSkip: boolean;
  toggleFakeSkip: () => void;
  isPartnerFakeSkip: boolean;
  isChatActive: boolean;
  unreadCount: number;
  onToggleChat: () => void;
  onNextStranger: () => void;
  onDisconnect: () => void;
  isMobileChatOpen: boolean;
  renderMobileChat: () => React.ReactNode;
  isSidebarCollapsed: boolean;
  isRemoteAudioBlocked?: boolean;
  onUnmuteRemote?: () => void;
  remoteFallbackFrame?: string | null;
  hasNativeRemoteVideo?: boolean;
  floatingMessage?: { id: string; senderName: string; text: string } | null;
  onOpenChatFromToast?: () => void;
}

export const VideoGrid: React.FC<VideoGridProps> = ({
  remoteVideoRef,
  localVideoRef,
  status,
  partnerNickname,
  sharedInterests,
  interestsParam,
  nicknameParam,
  isMuted,
  toggleMute,
  isFakeSkip,
  toggleFakeSkip,
  isPartnerFakeSkip,
  isChatActive,
  unreadCount,
  onToggleChat,
  onNextStranger,
  onDisconnect,
  isMobileChatOpen,
  renderMobileChat,
  isSidebarCollapsed,
  isRemoteAudioBlocked = false,
  onUnmuteRemote,
  remoteFallbackFrame = null,
  hasNativeRemoteVideo = false,
  floatingMessage = null,
  onOpenChatFromToast,
}) => {
  // Zoom mode: "50_50" (default split), "stranger" (full stranger + corner user), "user" (full user + corner stranger)
  const [zoomView, setZoomView] = useState<"50_50" | "stranger" | "user">("50_50");

  const isStrangerMaximized = zoomView === "stranger";
  const isUserMaximized = zoomView === "user";
  const isSplitView = zoomView === "50_50";

  // When mobile chat opens, automatically restore 50/50 so stranger stays visible in upper 50%
  useEffect(() => {
    if (isMobileChatOpen && zoomView !== "50_50") {
      setZoomView("50_50");
    }
  }, [isMobileChatOpen, zoomView]);

  return (
    <div
      className={`flex flex-col h-full bg-dark-950 relative overflow-hidden transition-all duration-300 ${
        isSidebarCollapsed ? "w-full flex-1" : "flex-1 md:w-[65%]"
      }`}
    >
      {/* 1. STRANGER'S VIDEO CONTAINER */}
      <div
        onClick={() => {
          // If in corner PiP mode, clicking it swaps to stranger full screen
          if (isUserMaximized) setZoomView("stranger");
        }}
        className={`bg-[#080b12] overflow-hidden transition-all duration-300 ${
          isSplitView
            ? "relative flex-1 h-1/2 min-h-0 border-b-2 border-white/10 flex items-center justify-center"
            : isStrangerMaximized
            ? "absolute inset-0 w-full h-full z-0 flex items-center justify-center"
            : "absolute bottom-16 right-3 sm:bottom-6 sm:right-6 w-36 h-24 sm:w-56 sm:h-36 z-20 rounded-2xl border-2 border-purple-500/80 shadow-2xl flex items-center justify-center cursor-pointer hover:scale-105 group"
        }`}
      >
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className={`w-full h-full object-contain bg-[#080b12] transition-opacity duration-200 ${
            status === "connected" && !isPartnerFakeSkip && (hasNativeRemoteVideo || !remoteFallbackFrame)
              ? "opacity-100 relative z-0"
              : "opacity-0 absolute inset-0 pointer-events-none"
          }`}
        />

        {/* Pure Socket.IO Video Relay Fallback (when NAT/firewall blocks direct WebRTC UDP) */}
        {status === "connected" && !isPartnerFakeSkip && !hasNativeRemoteVideo && remoteFallbackFrame && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={remoteFallbackFrame}
            alt="Stranger video"
            className="w-full h-full object-contain bg-[#080b12] relative z-0"
          />
        )}

        {/* Autoplay Audio Unblock Pill (shown only if browser blocked unmuted autoplay) */}
        {isRemoteAudioBlocked && status === "connected" && !isPartnerFakeSkip && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onUnmuteRemote?.();
            }}
            className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold shadow-lg z-20 animate-pulse"
          >
            <VolumeX size={14} />
            <span>Tap to Unmute</span>
          </button>
        )}

        {/* Searching Status Overlay (Radar Scanner) OR Partner Fake Skip */}
        {(status !== "connected" || isPartnerFakeSkip) && (
          <div className="flex flex-col items-center justify-center p-2 text-center z-10 w-full h-full">
            <div className={`radar-scanner ${isUserMaximized ? "scale-50 mb-1" : "mb-3"}`}>
              <Users size={isUserMaximized ? 22 : 36} className="text-cyan-400" />
            </div>
            {!isUserMaximized && (
              <>
                <h3 className="text-base sm:text-lg font-bold text-white mb-1 font-display">
                  Looking for a stranger...
                </h3>
                <p className="text-xs text-slate-400 max-w-xs leading-relaxed hidden sm:block">
                  Auto-matching you with the next online stranger. Please wait...
                </p>
                {interestsParam.length > 0 && !isPartnerFakeSkip && (
                  <div className="flex flex-wrap gap-1.5 mt-2 justify-center">
                    {interestsParam.map((i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-full text-xs font-medium bg-cyan-950/60 border border-cyan-500/30 text-cyan-300"
                      >
                        #{i}
                      </span>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Stranger Name Badge */}
        <div className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur-md border border-white/10 flex items-center gap-1.5 z-20">
          <div
            className={`w-2 h-2 rounded-full ${
              status === "connected" && !isPartnerFakeSkip
                ? "bg-emerald-400"
                : "bg-amber-400"
            }`}
          />
          <span className="text-[11px] sm:text-xs font-semibold text-white truncate max-w-[100px] sm:max-w-none">
            {status === "connected" && !isPartnerFakeSkip
              ? isUserMaximized ? `${partnerNickname} (Corner)` : partnerNickname
              : "Searching..."}
          </span>
          {sharedInterests.length > 0 && !isUserMaximized && (
            <span className="text-[10px] text-cyan-400 hidden sm:inline">
              (#{sharedInterests[0]})
            </span>
          )}
        </div>

        {/* Corner PiP Tap-to-Swap Hint */}
        {isUserMaximized && (
          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1 text-white text-[11px] font-bold transition-opacity z-20">
            <Repeat size={14} />
            <span>Click to Swap</span>
          </div>
        )}

        {/* Maximize / Restore Button for Stranger */}
        <div className="absolute top-2 right-2 flex items-center gap-1.5 z-20">
          {isStrangerMaximized ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setZoomView("50_50");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cyan-500/25 hover:bg-cyan-500/35 text-cyan-300 border border-cyan-500/50 text-xs font-bold transition-all shadow-xl backdrop-blur-md"
              title="Return to 50/50 Split View"
            >
              <Rows2 size={13} />
              <span>50/50 Layout</span>
            </button>
          ) : isSplitView ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setZoomView("stranger");
              }}
              className="p-1.5 rounded-lg bg-black/60 hover:bg-white/20 text-white/90 hover:text-white border border-white/15 transition-colors"
              title="Full Screen Stranger Video (User moves to corner)"
            >
              <Maximize2 size={14} />
            </button>
          ) : null}
        </div>
      </div>

      {/* 2. USER'S VIDEO CONTAINER OR MOBILE CHAT */}
      <div
        onClick={() => {
          // If in corner PiP mode, clicking it swaps to user full screen
          if (isStrangerMaximized) setZoomView("user");
        }}
        className={`bg-[#05070c] overflow-hidden transition-all duration-300 ${
          isMobileChatOpen
            ? "flex-1 h-1/2 min-h-0 relative flex flex-col"
            : isSplitView
            ? "relative flex-1 h-1/2 min-h-0 flex items-center justify-center"
            : isUserMaximized
            ? "absolute inset-0 w-full h-full z-0 flex items-center justify-center"
            : "absolute bottom-16 right-3 sm:bottom-6 sm:right-6 w-36 h-24 sm:w-56 sm:h-36 z-20 rounded-2xl border-2 border-cyan-400/80 shadow-2xl flex items-center justify-center cursor-pointer hover:scale-105 group"
        }`}
      >
        {isMobileChatOpen && (
          /* ON MOBILE: CHAT REPLACES USER'S VIDEO IN LOWER 50% */
          <div className="w-full h-full flex flex-col overflow-hidden relative z-10">
            {renderMobileChat()}
          </div>
        )}

        {/* USER LOCAL VIDEO - keep mounted and decoding while mobile chat is open */}
        <div
          className={`w-full h-full flex items-center justify-center bg-[#05070c] overflow-hidden ${
            isMobileChatOpen
              ? "opacity-0 pointer-events-none absolute inset-0 z-0"
              : "relative"
          }`}
        >
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-contain -scale-x-100 bg-[#05070c]"
          />

          {/* Fake Skip Active Banner over User Video */}
          {isFakeSkip && (
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-2 text-center z-10">
              <Ghost size={isStrangerMaximized ? 20 : 26} className="text-amber-300 mb-1 animate-pulse" />
              <h4 className="text-xs font-bold text-white mb-0.5">
                Fake Skip Active
              </h4>
              {!isStrangerMaximized && (
                <>
                  <p className="text-[11px] text-amber-300/90 max-w-xs leading-tight mb-2">
                    Stranger sees &quot;Looking for stranger...&quot;
                  </p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFakeSkip();
                    }}
                    className="px-3 py-1 rounded-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-[11px] transition-all shadow-md"
                  >
                    Show Video
                  </button>
                </>
              )}
            </div>
          )}

          {/* User Name Badge */}
          <div className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur-md border border-white/10 flex items-center gap-1.5 z-20">
            <span className="text-[11px] sm:text-xs font-semibold text-white">
              {isStrangerMaximized ? "You (Corner)" : nicknameParam ? `${nicknameParam} (You)` : "You"}
            </span>
            {isMuted && (
              <span className="px-1.5 py-0.2 rounded bg-rose-500/80 text-[10px] text-white">
                Muted
              </span>
            )}
          </div>

          {/* Corner PiP Tap-to-Swap Hint */}
          {isStrangerMaximized && (
            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1 text-white text-[11px] font-bold transition-opacity z-20">
              <Repeat size={14} />
              <span>Click to Swap</span>
            </div>
          )}

          {/* Maximize / Restore Button for User */}
          <div className="absolute top-2 right-2 flex items-center gap-1.5 z-20">
            {isUserMaximized ? (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setZoomView("50_50");
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cyan-500/25 hover:bg-cyan-500/35 text-cyan-300 border border-cyan-500/50 text-xs font-bold transition-all shadow-xl backdrop-blur-md"
                title="Return to 50/50 Split View"
              >
                <Rows2 size={13} />
                <span>50/50 Layout</span>
              </button>
            ) : isSplitView ? (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setZoomView("user");
                }}
                className="p-1.5 rounded-lg bg-black/60 hover:bg-white/20 text-white/90 hover:text-white border border-white/15 transition-colors"
                title="Full Screen My Video (Stranger moves to corner)"
              >
                <Maximize2 size={14} />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* 3. FLOATING MESSAGE TOAST (5s preview when chat is closed) */}
      {floatingMessage && !isMobileChatOpen && (
        <button
          onClick={() => onOpenChatFromToast?.()}
          className="absolute bottom-16 sm:bottom-20 left-1/2 -translate-x-1/2 z-30 max-w-[90%] sm:max-w-md px-4 py-2.5 rounded-2xl bg-dark-900/90 backdrop-blur-xl border border-cyan-500/40 shadow-2xl shadow-cyan-500/15 text-left animate-fade-in hover:border-cyan-400/70 transition-all"
          title="Click to open chat"
        >
          <div className="flex items-center justify-between gap-3 mb-0.5">
            <span className="text-[11px] font-bold text-cyan-400">
              {floatingMessage.senderName}
            </span>
            <span className="text-[10px] text-slate-400">Tap to reply</span>
          </div>
          <p className="text-xs sm:text-sm text-white line-clamp-2 break-words">
            {floatingMessage.text}
          </p>
        </button>
      )}

      {/* 4. OPEN/CLOSE COLLAPSIBLE CONTROLS BAR */}
      <ControlsBar
        isMuted={isMuted}
        toggleMute={toggleMute}
        isFakeSkip={isFakeSkip}
        toggleFakeSkip={toggleFakeSkip}
        onToggleChat={onToggleChat}
        isChatActive={isChatActive}
        unreadCount={unreadCount}
        onNextStranger={onNextStranger}
        onDisconnect={onDisconnect}
        isMobileChatOpen={isMobileChatOpen}
      />
    </div>
  );
};
