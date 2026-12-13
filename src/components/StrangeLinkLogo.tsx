"use client";

import React, { useId } from "react";

interface StrangeLinkLogoProps {
  size?: "sm" | "md";
  showSubtitle?: boolean;
  onClick?: () => void;
}

export const StrangeLinkLogo: React.FC<StrangeLinkLogoProps> = ({
  size = "md",
  showSubtitle = false,
  onClick,
}) => {
  const uid = useId().replace(/:/g, "");
  const isSmall = size === "sm";

  return (
    <div
      className="flex items-center gap-2.5 cursor-pointer group select-none"
      onClick={onClick}
    >
      {/* Custom Interlocking Link Emblem */}
      <div
        className={`relative shrink-0 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-105 ${
          isSmall
            ? "w-8 h-8 shadow-md shadow-cyan-500/20"
            : "w-10 h-10 shadow-lg shadow-cyan-500/25"
        }`}
      >
        <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-cyan-500/25 to-purple-600/25 blur-sm opacity-75 group-hover:opacity-100 transition-opacity" />
        <svg
          viewBox="0 0 48 48"
          fill="none"
          className="relative w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id={`${uid}-bg`}
              x1="0"
              y1="0"
              x2="48"
              y2="48"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#0d1526" />
              <stop offset="100%" stopColor="#14102b" />
            </linearGradient>
            <linearGradient
              id={`${uid}-border`}
              x1="2"
              y1="2"
              x2="46"
              y2="46"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#a855f7" stopOpacity="0.75" />
            </linearGradient>
            <linearGradient
              id={`${uid}-cyan`}
              x1="9"
              y1="12"
              x2="29"
              y2="30"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#67e8f9" />
              <stop offset="100%" stopColor="#06b6d4" />
            </linearGradient>
            <linearGradient
              id={`${uid}-purple`}
              x1="19"
              y1="18"
              x2="39"
              y2="36"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#c084fc" />
            </linearGradient>
          </defs>

          <rect
            x="2"
            y="2"
            width="44"
            height="44"
            rx="13"
            fill={`url(#${uid}-bg)`}
            stroke={`url(#${uid}-border)`}
            strokeWidth="2"
          />

          {/* Left/Top Link */}
          <rect
            x="9.5"
            y="15.5"
            width="20"
            height="12"
            rx="6"
            transform="rotate(-35 19.5 21.5)"
            stroke={`url(#${uid}-cyan)`}
            strokeWidth="3.6"
            strokeLinecap="round"
          />

          {/* Right/Bottom Link */}
          <rect
            x="18.5"
            y="20.5"
            width="20"
            height="12"
            rx="6"
            transform="rotate(-35 28.5 26.5)"
            stroke={`url(#${uid}-purple)`}
            strokeWidth="3.6"
            strokeLinecap="round"
          />

          {/* Connection Spark & Nodes */}
          <circle cx="24" cy="24" r="2.6" fill="#ffffff" />
          <circle cx="13" cy="14" r="2" fill="#22d3ee" />
          <circle cx="35" cy="34" r="2" fill="#c084fc" />
        </svg>
      </div>

      {/* Wordmark */}
      <div className="leading-none">
        <span
          className={`font-display font-extrabold tracking-tight text-white ${
            isSmall ? "text-base sm:text-lg" : "text-xl"
          }`}
        >
          strange
          <span className="bg-gradient-to-r from-cyan-400 via-sky-400 to-purple-400 bg-clip-text text-transparent">
            Link
          </span>
        </span>
        {showSubtitle && (
          <span className="block text-[10px] text-slate-400 tracking-wider uppercase font-semibold mt-0.5">
            Random Stranger Chat
          </span>
        )}
      </div>
    </div>
  );
};
