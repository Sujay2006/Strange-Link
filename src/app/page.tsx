"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, ArrowRight, Video, MessageSquare, CameraOff, X } from "lucide-react";
import { getSocket } from "@/lib/socket";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { ModeSelector } from "@/components/landing/ModeSelector";
import { InterestTags } from "@/components/landing/InterestTags";
import { FeatureCards } from "@/components/landing/FeatureCards";
import { SafetyModal } from "@/components/landing/SafetyModal";
import { LandingFooter } from "@/components/landing/LandingFooter";

const SUGGESTED_INTERESTS = [
  "Gaming",
  "Anime",
  "Music",
  "Tech",
  "Movies",
  "Coding",
  "Deep Talks",
  "Just Chatting",
];

export default function LandingPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"video" | "text">("video");
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [nickname, setNickname] = useState<string>("");
  const [tagInput, setTagInput] = useState<string>("");
  const [interests, setInterests] = useState<string[]>([]);
  const [agreedToTerms, setAgreedToTerms] = useState<boolean>(true);
  const [showGuidelines, setShowGuidelines] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [cameraRequiredBanner, setCameraRequiredBanner] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("error") === "camera_required") {
        setCameraRequiredBanner(true);
      }
    }
  }, []);

  useEffect(() => {
    const socket = getSocket();

    const handleCount = (data: { count: number }) => {
      if (data && typeof data.count === "number") {
        setOnlineCount(data.count);
      }
    };

    socket.on("online_count", handleCount);

    return () => {
      socket.off("online_count", handleCount);
    };
  }, []);

  const addInterest = (tag: string) => {
    const cleanTag = tag.trim().replace(/^#/, "");
    if (!cleanTag) return;
    if (interests.length >= 8) {
      setErrorMsg("You can add up to 8 interests.");
      return;
    }
    if (!interests.some((i) => i.toLowerCase() === cleanTag.toLowerCase())) {
      setInterests([...interests, cleanTag]);
    }
    setTagInput("");
    setErrorMsg("");
  };

  const removeInterest = (tagToRemove: string) => {
    setInterests(interests.filter((i) => i !== tagToRemove));
  };

  const handleStartChat = () => {
    if (!agreedToTerms) {
      setErrorMsg("Please confirm that you agree to the community terms to proceed.");
      return;
    }

    const params = new URLSearchParams();
    params.set("mode", mode);
    if (nickname.trim()) {
      params.set("nickname", nickname.trim());
    }
    if (interests.length > 0) {
      params.set("interests", interests.join(","));
    }

    router.push(`/chat?${params.toString()}`);
  };

  return (
    <div className="flex flex-col min-h-screen bg-dark-950 text-slate-100 font-sans selection:bg-cyan-500 selection:text-black">
      {/* Top Navbar Component */}
      <LandingHeader
        onlineCount={onlineCount}
        onOpenGuidelines={() => setShowGuidelines(true)}
        onHome={() => router.push("/")}
      />

      {/* Main Hero Container */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-10 sm:py-14">
        {/* Top Tagline */}
        <div className="text-center mb-9 sm:mb-12">
          <div className="inline-flex items-center gap-2 bg-purple-500/10 border border-purple-500/25 px-4 py-1.5 rounded-full mb-4">
            <Sparkles size={15} className="text-purple-400" />
            <span className="text-xs sm:text-sm font-semibold text-purple-300">
              100% Free • Pure Anonymity • No Login Needed
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold font-display tracking-tight text-white leading-tight mb-4">
            Meet Random Strangers <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-cyan-400 via-teal-300 to-purple-400 bg-clip-text text-transparent">
              Anytime, Anywhere.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Instantly pair with random people across the globe for 1-on-1 conversations.
            Choose between face-to-face HD video or lightning-fast stealth text chat.
          </p>
        </div>

        {/* Central Setup Card */}
        <div className="relative max-w-2xl mx-auto p-6 sm:p-10 rounded-3xl bg-white/[0.03] border border-white/10 backdrop-blur-xl shadow-2xl mb-14 overflow-hidden">
          {/* Subtle Corner Glow */}
          <div className="absolute -top-20 -right-20 w-52 h-52 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-52 h-52 rounded-full bg-purple-500/15 blur-3xl pointer-events-none" />

          {/* Camera Required Warning Banner (from video chat redirect) */}
          {cameraRequiredBanner && (
            <div className="mb-6 p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 flex items-start gap-3 shadow-lg shadow-rose-500/10">
              <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center shrink-0 text-rose-400 mt-0.5">
                <CameraOff size={18} />
              </div>
              <div className="flex-1 text-xs sm:text-sm">
                <strong className="block text-white font-bold mb-0.5">
                  Camera Must Be On For Video Chatting
                </strong>
                Video chat requires active camera permissions to ensure community safety. Please allow camera permissions in your browser, or select Text Chat mode below.
              </div>
              <button
                onClick={() => setCameraRequiredBanner(false)}
                className="text-rose-400 hover:text-white transition-colors p-1"
                aria-label="Dismiss"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Section 1: Choose Chat Mode Component */}
          <ModeSelector mode={mode} setMode={setMode} />

          {/* Section 2: Shared Interests Component */}
          <InterestTags
            interests={interests}
            tagInput={tagInput}
            setTagInput={setTagInput}
            onAddInterest={addInterest}
            onRemoveInterest={removeInterest}
            onClearAll={() => setInterests([])}
            suggestedInterests={SUGGESTED_INTERESTS}
          />

          {/* Section 3: Optional Display Name */}
          <div className="mb-6">
            <label className="block font-display font-bold text-sm sm:text-base text-white mb-2">
              3. Display Nickname{" "}
              <span className="text-xs font-normal text-slate-400">
                (Optional - Defaults to &quot;Stranger&quot;)
              </span>
            </label>
            <input
              type="text"
              placeholder="e.g. CyberNinja, Wanderer, or leave blank"
              value={nickname}
              maxLength={20}
              onChange={(e) => setNickname(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/50 placeholder:text-slate-500 transition-all"
            />
          </div>

          {/* Agreement Checkbox */}
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white/[0.02] border border-white/10 mb-6">
            <input
              type="checkbox"
              id="termsCheckbox"
              checked={agreedToTerms}
              onChange={(e) => {
                setAgreedToTerms(e.target.checked);
                if (e.target.checked) setErrorMsg("");
              }}
              className="mt-0.5 w-4 h-4 rounded text-cyan-500 focus:ring-cyan-500 accent-cyan-500 cursor-pointer"
            />
            <label
              htmlFor="termsCheckbox"
              className="text-xs sm:text-sm text-slate-300 cursor-pointer leading-relaxed select-none"
            >
              I confirm that I am at least 18 years old and agree to follow the community safety guidelines. No nudity, harassment, or unlawful content.
            </label>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs sm:text-sm">
              {errorMsg}
            </div>
          )}

          {/* Primary CTA Button */}
          <button
            onClick={handleStartChat}
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white font-display font-bold text-base sm:text-lg flex items-center justify-center gap-3 shadow-xl shadow-cyan-500/20 hover:shadow-cyan-500/35 active:scale-[0.99] transition-all"
          >
            {mode === "video" ? <Video size={22} /> : <MessageSquare size={22} />}
            <span>Start Chatting Now</span>
            <ArrowRight size={20} />
          </button>

          <p className="text-center text-xs text-slate-500 mt-4">
            🔒 Peer-to-peer encrypted • Instant match • Leave anytime by pressing Esc
          </p>
        </div>

        {/* Feature Highlights Grid Component */}
        <FeatureCards />
      </main>

      {/* Safety Modal Component */}
      <SafetyModal
        isOpen={showGuidelines}
        onClose={() => setShowGuidelines(false)}
      />

      {/* Footer Component */}
      <LandingFooter onOpenGuidelines={() => setShowGuidelines(true)} />
    </div>
  );
}
