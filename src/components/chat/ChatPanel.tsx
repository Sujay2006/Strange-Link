"use client";

import React from "react";
import { MessageSquare, Video, X, PanelRightClose, Sparkles, Smile, Send, RefreshCw, PhoneOff } from "lucide-react";
import { ChatMessage, ConnectionStatus } from "@/lib/types";

const ICEBREAKERS = [
  "👋 Hey! Where are you from?",
  "🎮 What games are you playing lately?",
  "🎵 Listening to any good music right now?",
  "🍕 Best food in your city?",
  "✨ Tell me a cool random fact!"
];

const QUICK_EMOJIS = ["👋", "😂", "🔥", "❤️", "😮", "💀", "🚀", "👍"];

interface ChatPanelProps {
  messages: ChatMessage[];
  partnerNickname: string;
  partnerTyping: boolean;
  status: ConnectionStatus;
  nicknameParam: string;
  inputText: string;
  setInputText: (val: string) => void;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  sendMessage: (textToSend?: string) => void;
  showEmojiPicker: boolean;
  setShowEmojiPicker: (show: boolean) => void;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  chatMode?: "video" | "text";
  isMobileDrawer?: boolean;
  onCloseMobile?: () => void;
  onCollapseDesktop?: () => void;
  onNextStranger?: () => void;
  onDisconnect?: () => void;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  partnerNickname,
  partnerTyping,
  status,
  nicknameParam,
  inputText,
  handleInputChange,
  sendMessage,
  showEmojiPicker,
  setShowEmojiPicker,
  messagesEndRef,
  chatMode = "video",
  isMobileDrawer = false,
  onCloseMobile,
  onCollapseDesktop,
  onNextStranger,
  onDisconnect,
}) => {
  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-dark-900 border-l border-white/5">
      {/* Chat Sub-Header */}
      <div className="flex items-center justify-between px-3.5 py-2.5 bg-dark-950/95 border-b border-white/10 z-10">
        <div className="flex items-center gap-2">
          <MessageSquare size={16} className="text-cyan-400" />
          <span className="text-sm font-bold text-white truncate max-w-[130px] sm:max-w-none">
            {status === "connected" ? `Chat with ${partnerNickname}` : "Live Chat"}
          </span>
          {status === "connected" && (
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          )}
        </div>

        {isMobileDrawer ? (
          <div className="flex items-center gap-1.5">
            {onNextStranger && (
              <button
                onClick={onNextStranger}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:brightness-110 shadow-sm"
                title="Skip to Next Stranger (ESC)"
              >
                <RefreshCw size={12} />
                <span>Next</span>
              </button>
            )}
            <button
              onClick={onCloseMobile}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/30 transition-colors"
              title="Close chat and show your video"
            >
              <Video size={13} />
              <span>Video</span>
              <X size={13} />
            </button>
          </div>
        ) : chatMode === "text" ? (
          <div className="flex items-center gap-1.5">
            {onNextStranger && (
              <button
                onClick={onNextStranger}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:brightness-110 shadow-sm transition-all active:scale-95"
                title="Skip to Next Stranger (ESC)"
              >
                <RefreshCw size={12} />
                <span>Next</span>
              </button>
            )}
            {onDisconnect && (
              <button
                onClick={onDisconnect}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold text-rose-300 bg-rose-500/15 border border-rose-500/30 hover:bg-rose-500/25 hover:text-white transition-all active:scale-95"
                title="End Chat and return to home page"
              >
                <PhoneOff size={12} />
                <span className="hidden sm:inline">End Call</span>
                <span className="sm:hidden">End</span>
              </button>
            )}
          </div>
        ) : (
          <button
            onClick={onCollapseDesktop}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 transition-colors"
            title="Collapse chat sidebar to make video full width"
          >
            <PanelRightClose size={14} />
            <span>Hide</span>
          </button>
        )}
      </div>

      {/* Messages Timeline */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-4 flex flex-col gap-2.5">
        {messages.map((msg) => {
          if (msg.sender === "system") {
            return (
              <div
                key={msg.id}
                className="self-center px-3.5 py-1.5 rounded-full text-xs font-medium bg-white/5 border border-white/10 text-slate-300 text-center max-w-[90%]"
              >
                {msg.text}
              </div>
            );
          }

          const isMe = msg.sender === "me";
          const timeString = new Date(msg.timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          });

          return (
            <div
              key={msg.id}
              className={`flex flex-col max-w-[85%] ${
                isMe ? "self-end items-end" : "self-start items-start"
              }`}
            >
              <span className="text-[10px] text-slate-400 mb-0.5 px-1">
                {isMe ? (nicknameParam ? `${nicknameParam} (You)` : "You") : partnerNickname} • {timeString}
              </span>
              <div
                className={`px-3.5 py-2 text-sm leading-relaxed rounded-2xl break-words ${
                  isMe
                    ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-br-none shadow-md shadow-cyan-600/20"
                    : "bg-slate-800/90 text-slate-100 border border-white/10 rounded-bl-none shadow-md"
                }`}
              >
                {msg.text}
              </div>
            </div>
          );
        })}

        {/* Partner Typing Indicator */}
        {partnerTyping && status === "connected" && (
          <div className="self-start inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800/60 border border-white/10 text-xs text-slate-300">
            <span>{partnerNickname} is typing</span>
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce [animation-delay:0.2s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce [animation-delay:0.4s]" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Icebreakers Starters */}
      {status === "connected" && messages.length <= 4 && (
        <div className="px-3.5 py-1.5 bg-white/[0.02] border-t border-white/5 flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-none">
          <span className="text-xs text-cyan-400 flex items-center gap-1 shrink-0 font-medium">
            <Sparkles size={12} /> Starters:
          </span>
          {ICEBREAKERS.map((text, idx) => (
            <button
              key={idx}
              onClick={() => sendMessage(text)}
              className="px-2.5 py-1 rounded-full text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-slate-300 hover:text-white transition-colors"
            >
              {text}
            </button>
          ))}
        </div>
      )}

      {/* Emoji Reaction Palette */}
      {showEmojiPicker && status === "connected" && (
        <div className="px-3.5 py-2 bg-dark-950/98 border-t border-white/10 flex items-center justify-around gap-2">
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => sendMessage(emoji)}
              className="text-xl hover:scale-125 transition-transform"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Message Input Form */}
      <div className="p-2.5 sm:p-3 bg-dark-950/95 border-t border-white/10 flex items-center gap-2">
        <button
          onClick={() => setShowEmojiPicker(!showEmojiPicker)}
          disabled={status !== "connected"}
          className={`p-1.5 rounded-lg transition-colors ${
            showEmojiPicker ? "text-cyan-400 bg-white/10" : "text-slate-400 hover:text-white"
          } ${status !== "connected" ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}
          title="Quick Reactions"
        >
          <Smile size={19} />
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex-1 flex items-center gap-2"
        >
          <input
            type="text"
            placeholder={
              status === "connected"
                ? "Type a message... (Enter to send)"
                : "Looking for a stranger..."
            }
            value={inputText}
            onChange={handleInputChange}
            disabled={status !== "connected"}
            className="flex-1 bg-white/5 border border-white/10 focus:border-cyan-500/50 rounded-full px-4 py-2 text-sm text-white placeholder-slate-500 outline-none transition-colors disabled:opacity-50"
          />

          <button
            type="submit"
            disabled={status !== "connected" || !inputText.trim()}
            className="w-9 h-9 rounded-full flex items-center justify-center bg-gradient-to-r from-cyan-500 to-blue-600 text-white disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-cyan-500/20 hover:brightness-110 active:scale-95 transition-all"
          >
            <Send size={15} />
          </button>
        </form>
      </div>
    </div>
  );
};
