"use client";

import React from "react";
import { Zap, ShieldCheck, Globe2 } from "lucide-react";

export const FeatureCards: React.FC = () => {
  const features = [
    {
      icon: Zap,
      title: "Instant Matchmaking",
      desc: "Our high-speed queue connects you to an available random stranger in under a second. No waiting rooms.",
      color: "text-cyan-400",
      bg: "bg-cyan-500/10 border-cyan-500/20",
    },
    {
      icon: ShieldCheck,
      title: "Pure Anonymity",
      desc: "No accounts, passwords, or personal data collected. 100% ephemeral peer-to-peer conversations.",
      color: "text-purple-400",
      bg: "bg-purple-500/10 border-purple-500/20",
    },
    {
      icon: Globe2,
      title: "Global Community",
      desc: "Connect with people across 180+ countries. Practice languages, exchange cultures, or enjoy friendly chats.",
      color: "text-emerald-400",
      bg: "bg-emerald-500/10 border-emerald-500/20",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-16">
      {features.map((feat) => {
        const Icon = feat.icon;
        return (
          <div
            key={feat.title}
            className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 backdrop-blur-md hover:border-white/20 transition-all hover:-translate-y-0.5"
          >
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 border ${feat.bg} ${feat.color}`}
            >
              <Icon size={24} />
            </div>
            <h3 className="text-base font-bold text-white font-display mb-2">
              {feat.title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              {feat.desc}
            </p>
          </div>
        );
      })}
    </div>
  );
};
