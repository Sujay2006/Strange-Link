"use client";

import React from "react";
import { X, Sparkles } from "lucide-react";

interface InterestTagsProps {
  interests: string[];
  tagInput: string;
  setTagInput: (val: string) => void;
  onAddInterest: (tag: string) => void;
  onRemoveInterest: (tag: string) => void;
  onClearAll: () => void;
  suggestedInterests: string[];
}

export const InterestTags: React.FC<InterestTagsProps> = ({
  interests,
  tagInput,
  setTagInput,
  onAddInterest,
  onRemoveInterest,
  onClearAll,
  suggestedInterests,
}) => {
  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-2">
        <label className="font-display font-bold text-sm sm:text-base text-white">
          2. Match by Interests{" "}
          <span className="text-xs font-normal text-slate-400">(Optional)</span>
        </label>
        {interests.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs text-rose-400 hover:text-rose-300 transition-colors"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Selected Tags */}
      {interests.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {interests.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-950/60 border border-cyan-500/40 text-cyan-300"
            >
              #{tag}
              <button
                type="button"
                onClick={() => onRemoveInterest(tag)}
                className="hover:text-white transition-colors"
                aria-label={`Remove ${tag}`}
              >
                <X size={13} />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Input to type custom tag */}
      <div className="flex gap-2.5 mb-3">
        <input
          type="text"
          placeholder="Type an interest (e.g. music, coding, gaming) and press Enter"
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onAddInterest(tagInput);
            }
          }}
          className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/50 placeholder:text-slate-500 transition-all"
        />
        <button
          type="button"
          onClick={() => onAddInterest(tagInput)}
          className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-semibold transition-all shrink-0"
        >
          Add
        </button>
      </div>

      {/* Suggested chips */}
      <div className="flex items-center flex-wrap gap-2">
        <span className="text-xs text-slate-400 flex items-center gap-1 mr-1">
          <Sparkles size={12} className="text-amber-400" /> Popular:
        </span>
        {suggestedInterests.map((tag) => {
          const isSelected = interests.some(
            (i) => i.toLowerCase() === tag.toLowerCase()
          );
          return (
            <button
              key={tag}
              type="button"
              onClick={() =>
                isSelected ? onRemoveInterest(tag) : onAddInterest(tag)
              }
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${
                isSelected
                  ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-300"
                  : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:border-white/20"
              }`}
            >
              #{tag}
            </button>
          );
        })}
      </div>
    </div>
  );
};
