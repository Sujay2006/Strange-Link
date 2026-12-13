"use client";

import { Suspense, useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { CameraOff } from "lucide-react";
import { getSocket } from "@/lib/socket";
import { soundManager } from "@/lib/audio";
import { ChatMessage, ConnectionStatus, MatchedEventData } from "@/lib/types";

// Modular Components
import { ChatHeader } from "@/components/chat/ChatHeader";
import { VideoGrid } from "@/components/chat/VideoGrid";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { TextModeView } from "@/components/chat/TextModeView";

// Pure WebRTC public STUN servers for NAT traversal (zero third-party REST APIs)
const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
  iceCandidatePoolSize: 2,
};

interface ChatRoomContentProps {
  chatMode: "video" | "text";
  nicknameParam: string;
  interestsParam: string[];
}

function ChatRoomContent({
  chatMode,
  nicknameParam,
  interestsParam,
}: ChatRoomContentProps) {
  const router = useRouter();
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [statusMessage, setStatusMessage] = useState<string>("Connecting to server...");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState<string>("");
  const [partnerNickname, setPartnerNickname] = useState<string>("Stranger");
  const [partnerTyping, setPartnerTyping] = useState<boolean>(false);
  const [sharedInterests, setSharedInterests] = useState<string[]>([]);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Layout & Responsive UI States
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isMobileChatOpen, setIsMobileChatOpen] = useState<boolean>(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  // Audio & Fake Skip states
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isFakeSkip, setIsFakeSkip] = useState<boolean>(false);
  const [isPartnerFakeSkip, setIsPartnerFakeSkip] = useState<boolean>(false);

  // Camera enforcement, autoplay & Socket.IO fallback states
  const [cameraWarningCountdown, setCameraWarningCountdown] = useState<number | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState<boolean>(false);
  const [isRemoteAudioBlocked, setIsRemoteAudioBlocked] = useState<boolean>(false);
  const [hasNativeRemoteVideo, setHasNativeRemoteVideo] = useState<boolean>(false);
  const [remoteFallbackFrame, setRemoteFallbackFrame] = useState<string | null>(null);
  const [floatingMessage, setFloatingMessage] = useState<{
    id: string;
    senderName: string;
    text: string;
  } | null>(null);

  // Refs
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const pendingOfferRef = useRef<{ from: string; offer: RTCSessionDescriptionInit } | null>(null);
  const wasSocketDisconnectedRef = useRef<boolean>(false);
  const hasNativeRemoteVideoRef = useRef<boolean>(false);
  const isFakeSkipRef = useRef<boolean>(false);
  const isMutedRef = useRef<boolean>(false);
  const relaySendIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const fallbackCheckTimerRef = useRef<NodeJS.Timeout | null>(null);
  const relayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sendAudioCtxRef = useRef<AudioContext | null>(null);
  const sendAudioSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const sendAudioProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const recvAudioCtxRef = useRef<AudioContext | null>(null);
  const nextAudioTimeRef = useRef<number>(0);
  const floatingMsgTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isMobileChatOpenRef = useRef<boolean>(false);
  const isSidebarCollapsedRef = useRef<boolean>(false);
  const partnerNicknameRef = useRef<string>("Stranger");

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const currentRoomIdRef = useRef<string | null>(null);
  const currentPartnerIdRef = useRef<string | null>(null);
  const isInitiatorRef = useRef<boolean>(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-scroll chat to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, partnerTyping, isMobileChatOpen]);

  useEffect(() => {
    isMobileChatOpenRef.current = isMobileChatOpen;
  }, [isMobileChatOpen]);

  useEffect(() => {
    isSidebarCollapsedRef.current = isSidebarCollapsed;
  }, [isSidebarCollapsed]);

  useEffect(() => {
    partnerNicknameRef.current = partnerNickname;
  }, [partnerNickname]);

  // Handle sound settings toggle
  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundManager.enabled = next;
  };

  // Camera warning countdown effect: Redirects to landing page if camera is not enabled
  useEffect(() => {
    if (cameraWarningCountdown === null) return;
    if (cameraWarningCountdown <= 0) {
      router.push("/?error=camera_required");
      return;
    }
    const timer = setTimeout(() => {
      setCameraWarningCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [cameraWarningCountdown, router]);

  const isMediaInitializedRef = useRef<boolean>(false);
  const isRoomActiveRef = useRef<boolean>(false);
  const [isLocalStreamReady, setIsLocalStreamReady] = useState<boolean>(false);

  // Initialize Local Media Stream for Video Mode: Strictly requires camera permissions
  const initLocalMedia = useCallback(async (): Promise<boolean> => {
    if (chatMode !== "video") return true;
    if (isMediaInitializedRef.current && localStreamRef.current) return true;

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              width: { ideal: 1280 },
              height: { ideal: 720 },
              facingMode: "user",
            },
            audio: true,
          });
        } catch {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: "user" },
              audio: true,
            });
          } catch {
            // Fallback to video-only if mic permissions/hardware fail
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: false,
            });
          }
        }

        // If user already left or switched to text while permission prompt was open, stop tracks immediately
        if (!isRoomActiveRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return false;
        }

        // Verify camera track exists
        const videoTracks = stream.getVideoTracks();
        if (videoTracks.length === 0) {
          throw new Error("No active camera track detected");
        }

        localStreamRef.current = stream;
        isMediaInitializedRef.current = true;
        setCameraWarningCountdown(null);
        setIsLocalStreamReady(true);

        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
          localVideoRef.current.play().catch(() => {});
        }
        return true;
      } else {
        throw new Error("getUserMedia not supported");
      }
    } catch {
      if (isRoomActiveRef.current) {
        // Trigger warning and countdown redirect if camera is not allowed
        setCameraWarningCountdown(8);
      }
      return false;
    }
  }, [chatMode]);

  // Attempt to play remote video; fall back to muted playback if browser autoplay policy blocks sound
  const playRemoteVideo = useCallback(async () => {
    const videoEl = remoteVideoRef.current;
    if (!videoEl || !videoEl.srcObject) return;
    try {
      await videoEl.play();
      setIsRemoteAudioBlocked(false);
    } catch {
      videoEl.muted = true;
      setIsRemoteAudioBlocked(true);
      try {
        await videoEl.play();
      } catch {
        // Ignore secondary play errors
      }
    }
  }, []);

  const handleUnmuteRemote = useCallback(() => {
    const videoEl = remoteVideoRef.current;
    if (videoEl) {
      videoEl.muted = false;
      videoEl.play().catch(() => {});
    }
    if (recvAudioCtxRef.current && recvAudioCtxRef.current.state === "suspended") {
      recvAudioCtxRef.current.resume().catch(() => {});
    }
    setIsRemoteAudioBlocked(false);
  }, []);

  // Re-attach and resume local video when returning from mobile chat drawer
  useEffect(() => {
    if (chatMode !== "video" || isMobileChatOpen) return;
    const videoEl = localVideoRef.current;
    const stream = localStreamRef.current;
    if (videoEl && stream) {
      if (videoEl.srcObject !== stream) {
        videoEl.srcObject = stream;
      }
      videoEl.play().catch(() => {});
    }
  }, [chatMode, isMobileChatOpen, isLocalStreamReady]);

  // Ensure remote video plays once connected & visible
  useEffect(() => {
    if (chatMode !== "video" || status !== "connected" || isPartnerFakeSkip) return;
    const videoEl = remoteVideoRef.current;
    if (!videoEl || !videoEl.srcObject) return;
    videoEl
      .play()
      .then(() => setIsRemoteAudioBlocked(false))
      .catch(() => {
        videoEl.muted = true;
        setIsRemoteAudioBlocked(true);
        videoEl.play().catch(() => {});
      });
  }, [chatMode, status, isPartnerFakeSkip]);

  const stopVideoRelaySender = useCallback(() => {
    if (relaySendIntervalRef.current) {
      clearInterval(relaySendIntervalRef.current);
      relaySendIntervalRef.current = null;
    }
    if (sendAudioProcessorRef.current) {
      sendAudioProcessorRef.current.onaudioprocess = null;
      sendAudioProcessorRef.current.disconnect();
      sendAudioProcessorRef.current = null;
    }
    if (sendAudioSourceRef.current) {
      sendAudioSourceRef.current.disconnect();
      sendAudioSourceRef.current = null;
    }
    if (sendAudioCtxRef.current) {
      sendAudioCtxRef.current.close().catch(() => {});
      sendAudioCtxRef.current = null;
    }
  }, []);

  const startVideoRelaySender = useCallback((partnerId: string) => {
    stopVideoRelaySender();
    if (chatMode !== "video" || !partnerId) return;

    if (!relayCanvasRef.current && typeof document !== "undefined") {
      relayCanvasRef.current = document.createElement("canvas");
    }

    const sendFrame = () => {
      if (!isRoomActiveRef.current || isFakeSkipRef.current) return;
      if (typeof document !== "undefined" && document.hidden) return;
      if (currentPartnerIdRef.current !== partnerId) return;

      const videoEl = localVideoRef.current;
      const canvas = relayCanvasRef.current;
      if (!videoEl || !canvas || videoEl.readyState < 2 || videoEl.videoWidth === 0) return;

      const targetWidth = 240;
      const aspect = videoEl.videoHeight / videoEl.videoWidth || 0.75;
      const targetHeight = Math.max(120, Math.round(targetWidth * aspect));
      if (canvas.width !== targetWidth) canvas.width = targetWidth;
      if (canvas.height !== targetHeight) canvas.height = targetHeight;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(videoEl, 0, 0, targetWidth, targetHeight);
      const frame = canvas.toDataURL("image/jpeg", 0.45);
      if (frame.length <= 60000) {
        getSocket().emit("video_frame", { to: partnerId, frame });
      }
    };

    // Send first frame immediately, then stream at ~8 FPS
    sendFrame();
    relaySendIntervalRef.current = setInterval(sendFrame, 125);

    // Start PCM 16-bit audio relay if microphone track is available
    const stream = localStreamRef.current;
    if (stream && stream.getAudioTracks().length > 0 && typeof window !== "undefined") {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          if (ctx.state === "suspended") {
            ctx.resume().catch(() => {});
          }
          sendAudioCtxRef.current = ctx;

          const audioOnlyStream = new MediaStream(stream.getAudioTracks());
          const source = ctx.createMediaStreamSource(audioOnlyStream);
          const processor = ctx.createScriptProcessor(2048, 1, 1);
          const silentGain = ctx.createGain();
          silentGain.gain.value = 0;

          sendAudioSourceRef.current = source;
          sendAudioProcessorRef.current = processor;

          const targetRate = 16000;
          processor.onaudioprocess = (e) => {
            if (!isRoomActiveRef.current || isMutedRef.current || isFakeSkipRef.current) return;
            if (currentPartnerIdRef.current !== partnerId) return;

            const input = e.inputBuffer.getChannelData(0);
            const ratio = ctx.sampleRate / targetRate;
            const outLength = Math.max(1, Math.floor(input.length / ratio));
            const int16 = new Int16Array(outLength);

            for (let i = 0; i < outLength; i++) {
              const sample = input[Math.min(input.length - 1, Math.floor(i * ratio))];
              const clamped = Math.max(-1, Math.min(1, sample));
              int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
            }

            getSocket().emit("audio_chunk", {
              to: partnerId,
              sampleRate: targetRate,
              pcm: int16.buffer,
            });
          };

          source.connect(processor);
          processor.connect(silentGain);
          silentGain.connect(ctx.destination);
        }
      } catch (err) {
        console.error("Failed starting Socket.IO audio relay:", err);
      }
    }
  }, [chatMode, stopVideoRelaySender]);

  // Clean up peer connection
  const cleanupPeerConnection = useCallback((clearRoom = true) => {
    if (fallbackCheckTimerRef.current) {
      clearTimeout(fallbackCheckTimerRef.current);
      fallbackCheckTimerRef.current = null;
    }
    stopVideoRelaySender();

    if (peerConnectionRef.current) {
      peerConnectionRef.current.ontrack = null;
      peerConnectionRef.current.onicecandidate = null;
      peerConnectionRef.current.oniceconnectionstatechange = null;
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.onloadeddata = null;
      remoteVideoRef.current.onplaying = null;
      remoteVideoRef.current.onresize = null;
      remoteVideoRef.current.srcObject = null;
      remoteVideoRef.current.muted = false;
    }
    if (recvAudioCtxRef.current) {
      recvAudioCtxRef.current.close().catch(() => {});
      recvAudioCtxRef.current = null;
    }
    if (floatingMsgTimerRef.current) {
      clearTimeout(floatingMsgTimerRef.current);
      floatingMsgTimerRef.current = null;
    }
    setFloatingMessage(null);
    nextAudioTimeRef.current = 0;
    hasNativeRemoteVideoRef.current = false;
    setHasNativeRemoteVideo(false);
    setRemoteFallbackFrame(null);
    setIsRemoteAudioBlocked(false);
    remoteStreamRef.current = null;
    pendingCandidatesRef.current = [];
    pendingOfferRef.current = null;
    if (clearRoom) {
      currentRoomIdRef.current = null;
      currentPartnerIdRef.current = null;
    }
  }, [stopVideoRelaySender]);

  // Send message helper
  const sendMessage = useCallback((textToSend?: string) => {
    const text = (textToSend !== undefined ? textToSend : inputText).trim();
    if (!text || status !== "connected") return;

    const socket = getSocket();
    socket.emit("send_message", { text });

    socket.emit("typing", { isTyping: false });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    if (textToSend === undefined) {
      setInputText("");
    }
    setShowEmojiPicker(false);
  }, [inputText, status]);

  // Start Search / Next Stranger
  const startMatchmaking = useCallback(() => {
    cleanupPeerConnection();

    setStatus("searching");
    setStatusMessage("Looking for a stranger...");
    setPartnerTyping(false);
    setSharedInterests([]);
    setPartnerNickname("Stranger");
    setUnreadCount(0);
    setIsFakeSkip(false);
    setIsPartnerFakeSkip(false);

    // Ensure camera video is enabled when starting next
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach((t) => {
        t.enabled = true;
      });
    }

    setMessages([
      {
        id: `sys_${Date.now()}`,
        sender: "system",
        text: interestsParam.length > 0 
          ? `Searching for strangers interested in: ${interestsParam.map((i) => `#${i}`).join(", ")}...`
          : "Looking for a random stranger to chat with...",
        timestamp: Date.now(),
      },
    ]);

    const socket = getSocket();
    socket.emit("next_partner", {
      mode: chatMode,
      interests: interestsParam,
      nickname: nicknameParam || "Stranger",
    });
  }, [chatMode, interestsParam, nicknameParam, cleanupPeerConnection]);

  // Disconnect / Leave Chat -> Return to Home page
  const handleDisconnect = useCallback(() => {
    cleanupPeerConnection();
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    const socket = getSocket();
    socket.emit("leave_chat");

    soundManager.playDisconnected();
    router.push("/");
  }, [cleanupPeerConnection, router]);

  // Toggle Fake Skip: stranger sees "Looking for stranger...", video resumes when turned OFF
  const toggleFakeSkip = useCallback(() => {
    setIsFakeSkip((prev) => {
      const nextVal = !prev;
      isFakeSkipRef.current = nextVal;
      if (localStreamRef.current) {
        localStreamRef.current.getVideoTracks().forEach((track) => {
          track.enabled = !nextVal;
        });
      }
      const socket = getSocket();
      socket.emit("fake_skip", { isFake: nextVal });
      return nextVal;
    });
  }, []);

  // Toggle Audio track
  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTracks = localStreamRef.current.getAudioTracks();
      if (audioTracks.length > 0) {
        const nextState = !isMuted;
        audioTracks[0].enabled = !nextState;
        isMutedRef.current = nextState;
        setIsMuted(nextState);
      }
    }
  };

  // Setup WebRTC Peer Connection when matched
  const setupWebRTC = useCallback(async (partnerId: string, isInitiator: boolean) => {
    if (chatMode !== "video") return;

    cleanupPeerConnection(false);

    const pc = new RTCPeerConnection(ICE_SERVERS);
    peerConnectionRef.current = pc;

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        if (localStreamRef.current) {
          pc.addTrack(track, localStreamRef.current);
        }
      });
    }

    const markNativeVideoActive = () => {
      const videoEl = remoteVideoRef.current;
      if (!videoEl || videoEl.videoWidth === 0) return;
      if (!hasNativeRemoteVideoRef.current) {
        hasNativeRemoteVideoRef.current = true;
        setHasNativeRemoteVideo(true);
        setRemoteFallbackFrame(null);
        setStatusMessage("Connected with stranger");
        if (currentPartnerIdRef.current) {
          getSocket().emit("stop_video_relay", { to: currentPartnerIdRef.current });
        }
      }
    };

    pc.ontrack = (event) => {
      let stream: MediaStream;
      if (event.streams && event.streams[0]) {
        stream = event.streams[0];
      } else {
        if (!remoteStreamRef.current) {
          remoteStreamRef.current = new MediaStream();
        }
        remoteStreamRef.current.addTrack(event.track);
        stream = remoteStreamRef.current;
      }

      if (remoteVideoRef.current) {
        if (remoteVideoRef.current.srcObject !== stream) {
          remoteVideoRef.current.srcObject = stream;
        }
        remoteVideoRef.current.onloadeddata = markNativeVideoActive;
        remoteVideoRef.current.onplaying = markNativeVideoActive;
        remoteVideoRef.current.onresize = markNativeVideoActive;
        playRemoteVideo();
        markNativeVideoActive();
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        const socket = getSocket();
        socket.emit("signal", {
          to: partnerId,
          signalData: {
            type: "candidate",
            candidate: event.candidate.toJSON ? event.candidate.toJSON() : event.candidate,
          },
        });
      }
    };

    const triggerFallbackRelay = () => {
      if (!isRoomActiveRef.current || currentPartnerIdRef.current !== partnerId) return;
      const videoEl = remoteVideoRef.current;
      if (videoEl && videoEl.videoWidth > 0) {
        markNativeVideoActive();
        return;
      }
      if (hasNativeRemoteVideoRef.current) return;
      getSocket().emit("request_video_relay", { to: partnerId });
    };

    // If direct P2P video hasn't delivered frames within 2s, start Socket.IO video relay right away
    fallbackCheckTimerRef.current = setTimeout(triggerFallbackRelay, 2000);

    pc.oniceconnectionstatechange = async () => {
      const state = pc.iceConnectionState;
      if (state === "connected" || state === "completed") {
        setStatusMessage("Connected with stranger");
        playRemoteVideo();
        markNativeVideoActive();
      } else if (state === "disconnected") {
        setStatusMessage("Video connection unstable...");
      } else if (state === "failed") {
        triggerFallbackRelay();
        if (isInitiator && pc.signalingState === "stable") {
          try {
            const restartOffer = await pc.createOffer({ iceRestart: true });
            await pc.setLocalDescription(restartOffer);
            getSocket().emit("signal", {
              to: partnerId,
              signalData: { type: "offer", offer: restartOffer },
            });
          } catch (err) {
            console.error("ICE restart failed:", err);
          }
        }
      }
    };

    if (isInitiator) {
      try {
        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: true,
        });
        await pc.setLocalDescription(offer);

        const socket = getSocket();
        socket.emit("signal", {
          to: partnerId,
          signalData: {
            type: "offer",
            offer,
          },
        });
      } catch (err) {
        console.error("Failed to create offer:", err);
      }
    } else if (pendingOfferRef.current && pendingOfferRef.current.from === partnerId) {
      const queued = pendingOfferRef.current;
      pendingOfferRef.current = null;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(queued.offer));
        while (pendingCandidatesRef.current.length > 0) {
          const cand = pendingCandidatesRef.current.shift();
          if (cand) {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          }
        }
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        getSocket().emit("signal", {
          to: queued.from,
          signalData: { type: "answer", answer },
        });
      } catch (err) {
        console.error("Failed processing queued offer:", err);
      }
    }
  }, [chatMode, cleanupPeerConnection, playRemoteVideo]);

  // Keep stable refs to avoid stale closures in socket handlers
  const setupWebRTCRef = useRef(setupWebRTC);
  useEffect(() => {
    setupWebRTCRef.current = setupWebRTC;
  }, [setupWebRTC]);

  const cleanupPeerConnectionRef = useRef(cleanupPeerConnection);
  useEffect(() => {
    cleanupPeerConnectionRef.current = cleanupPeerConnection;
  }, [cleanupPeerConnection]);

  const startMatchmakingRef = useRef(startMatchmaking);
  useEffect(() => {
    startMatchmakingRef.current = startMatchmaking;
  }, [startMatchmaking]);

  const initLocalMediaRef = useRef(initLocalMedia);
  useEffect(() => {
    initLocalMediaRef.current = initLocalMedia;
  }, [initLocalMedia]);

  const startVideoRelaySenderRef = useRef(startVideoRelaySender);
  useEffect(() => {
    startVideoRelaySenderRef.current = startVideoRelaySender;
  }, [startVideoRelaySender]);

  const stopVideoRelaySenderRef = useRef(stopVideoRelaySender);
  useEffect(() => {
    stopVideoRelaySenderRef.current = stopVideoRelaySender;
  }, [stopVideoRelaySender]);

  // Main Socket.io Lifecycle
  useEffect(() => {
    const socket = getSocket();

    const onOnlineCount = ({ count }: { count: number }) => {
      if (typeof count === "number") {
        setOnlineCount(count);
      }
    };

    const onSearching = ({ message }: { message: string }) => {
      setStatus("searching");
      setStatusMessage(message || "Looking for a stranger...");
    };

    const onMatched = (data: MatchedEventData) => {
      currentRoomIdRef.current = data.roomId;
      currentPartnerIdRef.current = data.partnerId;
      isInitiatorRef.current = data.isInitiator;

      setStatus("connected");
      setStatusMessage("Connected with stranger");
      setPartnerNickname(data.partnerNickname || "Stranger");
      setSharedInterests(data.sharedInterests || []);
      setPartnerTyping(false);
      isFakeSkipRef.current = false;
      setIsFakeSkip(false);
      setIsPartnerFakeSkip(false);

      soundManager.playConnected();

      const interestNotice = data.sharedInterests && data.sharedInterests.length > 0
        ? ` You both like: ${data.sharedInterests.map((i) => `#${i}`).join(", ")}!`
        : "";

      setMessages([
        {
          id: `sys_start_${Date.now()}`,
          sender: "system",
          text: `Connected to ${data.partnerNickname || "Stranger"}! Say hello.${interestNotice}`,
          timestamp: Date.now(),
        },
      ]);

      if (chatMode === "video") {
        setupWebRTCRef.current(data.partnerId, data.isInitiator);
      }
    };

    const flushPendingCandidates = async (pc: RTCPeerConnection) => {
      while (pendingCandidatesRef.current.length > 0) {
        const candidate = pendingCandidatesRef.current.shift();
        if (candidate) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          } catch (err) {
            console.error("Failed adding queued ICE candidate:", err);
          }
        }
      }
    };

    const onSignal = async ({ from, signalData }: { from: string; signalData: { type: string; offer?: RTCSessionDescriptionInit; answer?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit } }) => {
      if (currentPartnerIdRef.current && from !== currentPartnerIdRef.current) return;

      const pc = peerConnectionRef.current;
      if (!pc) {
        if (signalData.type === "offer" && signalData.offer) {
          pendingOfferRef.current = { from, offer: signalData.offer };
        } else if (signalData.type === "candidate" && signalData.candidate) {
          pendingCandidatesRef.current.push(signalData.candidate);
        }
        return;
      }

      try {
        if (signalData.type === "offer" && signalData.offer) {
          await pc.setRemoteDescription(new RTCSessionDescription(signalData.offer));
          await flushPendingCandidates(pc);

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);

          socket.emit("signal", {
            to: from,
            signalData: {
              type: "answer",
              answer,
            },
          });
        } else if (signalData.type === "answer" && signalData.answer) {
          await pc.setRemoteDescription(new RTCSessionDescription(signalData.answer));
          await flushPendingCandidates(pc);
        } else if (signalData.type === "candidate" && signalData.candidate) {
          if (!pc.remoteDescription) {
            pendingCandidatesRef.current.push(signalData.candidate);
          } else {
            await pc.addIceCandidate(new RTCIceCandidate(signalData.candidate));
          }
        }
      } catch (err) {
        console.error("WebRTC signaling error:", err);
      }
    };

    const onChatMessage = (msg: { id: string; senderId: string; text: string; timestamp: number }) => {
      const isMe = msg.senderId === socket.id;
      setMessages((prev) => [
        ...prev,
        {
          id: msg.id,
          sender: isMe ? "me" : "stranger",
          text: msg.text,
          timestamp: msg.timestamp,
        },
      ]);

      if (isMe) {
        soundManager.playMessageSent();
      } else {
        soundManager.playMessageReceived();
        setUnreadCount((prev) => prev + 1);

        const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
        const isChatHidden = isMobile
          ? !isMobileChatOpenRef.current
          : isSidebarCollapsedRef.current;

        if (isChatHidden) {
          if (floatingMsgTimerRef.current) {
            clearTimeout(floatingMsgTimerRef.current);
          }
          setFloatingMessage({
            id: msg.id,
            senderName: partnerNicknameRef.current || "Stranger",
            text: msg.text,
          });
          floatingMsgTimerRef.current = setTimeout(() => {
            setFloatingMessage(null);
            floatingMsgTimerRef.current = null;
          }, 5000);
        }
      }
    };

    const onPartnerTyping = ({ isTyping }: { isTyping: boolean }) => {
      setPartnerTyping(!!isTyping);
    };

    const onPartnerFakeSkip = (data: { isFake: boolean }) => {
      setIsPartnerFakeSkip(!!data?.isFake);
    };

    // Auto-reconnect on disconnect: automatically begins searching for next stranger!
    const onStrangerDisconnected = () => {
      cleanupPeerConnectionRef.current();
      setStatus("searching");
      setStatusMessage("Stranger disconnected. Searching for next stranger...");
      setPartnerTyping(false);
      isFakeSkipRef.current = false;
      setIsFakeSkip(false);
      setIsPartnerFakeSkip(false);
      soundManager.playDisconnected();

      setMessages((prev) => [
        ...prev,
        {
          id: `sys_${Date.now()}`,
          sender: "system",
          text: "Stranger has disconnected. Automatically searching for next stranger...",
          timestamp: Date.now(),
        },
      ]);

      // Automatically search for next stranger immediately!
      startMatchmakingRef.current();
    };

    const onSocketDisconnect = () => {
      wasSocketDisconnectedRef.current = true;
      setStatus("searching");
      setStatusMessage("Reconnecting to server...");
    };

    const onSocketConnect = () => {
      if (wasSocketDisconnectedRef.current && isRoomActiveRef.current) {
        wasSocketDisconnectedRef.current = false;
        if (chatMode === "text" || localStreamRef.current) {
          startMatchmakingRef.current();
        }
      }
    };

    const onPartnerNeedsVideoRelay = ({ from }: { from: string }) => {
      if (currentPartnerIdRef.current === from) {
        startVideoRelaySenderRef.current(from);
      }
    };

    const onPartnerStopVideoRelay = ({ from }: { from: string }) => {
      if (currentPartnerIdRef.current === from) {
        stopVideoRelaySenderRef.current();
      }
    };

    const onVideoFrame = ({ from, frame }: { from: string; frame: string }) => {
      if (currentPartnerIdRef.current !== from) return;
      if (!hasNativeRemoteVideoRef.current && typeof frame === "string") {
        setRemoteFallbackFrame(frame);
      }
    };

    const onAudioChunk = ({
      from,
      sampleRate,
      pcm,
    }: {
      from: string;
      sampleRate?: number;
      pcm: ArrayBuffer | Uint8Array;
    }) => {
      if (currentPartnerIdRef.current !== from) return;
      if (hasNativeRemoteVideoRef.current || !pcm) return;

      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;

        if (!recvAudioCtxRef.current) {
          recvAudioCtxRef.current = new AudioCtx();
          nextAudioTimeRef.current = recvAudioCtxRef.current.currentTime;
        }
        const ctx = recvAudioCtxRef.current;

        if (ctx.state === "suspended") {
          ctx.resume().catch(() => {
            setIsRemoteAudioBlocked(true);
          });
          if (ctx.state === "suspended") {
            setIsRemoteAudioBlocked(true);
          }
        }

        const int16 =
          pcm instanceof ArrayBuffer
            ? new Int16Array(pcm)
            : new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.byteLength / 2));
        if (int16.length === 0) return;

        const rate = typeof sampleRate === "number" && sampleRate > 0 ? sampleRate : 16000;
        const audioBuffer = ctx.createBuffer(1, int16.length, rate);
        const channel = audioBuffer.getChannelData(0);
        for (let i = 0; i < int16.length; i++) {
          channel[i] = int16[i] / 32768;
        }

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);

        const now = ctx.currentTime;
        if (nextAudioTimeRef.current < now || nextAudioTimeRef.current - now > 0.5) {
          nextAudioTimeRef.current = now + 0.04;
        }
        source.start(nextAudioTimeRef.current);
        nextAudioTimeRef.current += audioBuffer.duration;
      } catch {
        // Ignore malformed audio chunks
      }
    };

    socket.on("disconnect", onSocketDisconnect);
    socket.on("connect", onSocketConnect);
    socket.on("online_count", onOnlineCount);
    socket.on("searching", onSearching);
    socket.on("matched", onMatched);
    socket.on("signal", onSignal);
    socket.on("partner_needs_video_relay", onPartnerNeedsVideoRelay);
    socket.on("partner_stop_video_relay", onPartnerStopVideoRelay);
    socket.on("video_frame", onVideoFrame);
    socket.on("audio_chunk", onAudioChunk);
    socket.on("chat_message", onChatMessage);
    socket.on("partner_typing", onPartnerTyping);
    socket.on("partner_fake_skip", onPartnerFakeSkip);
    socket.on("stranger_disconnected", onStrangerDisconnected);

    isRoomActiveRef.current = true;

    initLocalMediaRef.current().then((mediaReady) => {
      if (isRoomActiveRef.current && (chatMode === "text" || mediaReady)) {
        startMatchmakingRef.current();
      }
    });

    return () => {
      isRoomActiveRef.current = false;

      socket.off("disconnect", onSocketDisconnect);
      socket.off("connect", onSocketConnect);
      socket.off("online_count", onOnlineCount);
      socket.off("searching", onSearching);
      socket.off("matched", onMatched);
      socket.off("signal", onSignal);
      socket.off("partner_needs_video_relay", onPartnerNeedsVideoRelay);
      socket.off("partner_stop_video_relay", onPartnerStopVideoRelay);
      socket.off("video_frame", onVideoFrame);
      socket.off("audio_chunk", onAudioChunk);
      socket.off("chat_message", onChatMessage);
      socket.off("partner_typing", onPartnerTyping);
      socket.off("partner_fake_skip", onPartnerFakeSkip);
      socket.off("stranger_disconnected", onStrangerDisconnected);

      socket.emit("leave_chat");
      cleanupPeerConnectionRef.current();

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      isMediaInitializedRef.current = false;
      isFakeSkipRef.current = false;
      isMutedRef.current = false;
      setIsLocalStreamReady(false);
      setIsMobileChatOpen(false);
      setIsSidebarCollapsed(false);
      setIsMuted(false);
      setIsFakeSkip(false);
      setIsPartnerFakeSkip(false);
      setCameraWarningCountdown(null);
      setUnreadCount(0);
    };
  }, [chatMode]);

  // Global ESC shortcut to trigger "Next Stranger"
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        startMatchmaking();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [startMatchmaking]);

  // Handle typing input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputText(val);

    const socket = getSocket();
    if (val.trim()) {
      socket.emit("typing", { isTyping: true });
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit("typing", { isTyping: false });
      }, 1500);
    } else {
      socket.emit("typing", { isTyping: false });
    }
  };

  // Toggle chat function (works on both mobile drawer and desktop sidebar)
  const handleToggleChat = () => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setIsMobileChatOpen(!isMobileChatOpen);
    } else {
      setIsSidebarCollapsed(!isSidebarCollapsed);
    }
    if (floatingMsgTimerRef.current) {
      clearTimeout(floatingMsgTimerRef.current);
      floatingMsgTimerRef.current = null;
    }
    setFloatingMessage(null);
    setUnreadCount(0);
  };

  return (
    <div className="flex flex-col h-dvh overflow-hidden bg-dark-950 text-slate-100 font-sans">
      {/* 1. Clean Header Bar */}
      <ChatHeader
        chatMode={chatMode}
        onlineCount={onlineCount}
        status={status}
        statusMessage={statusMessage}
        soundEnabled={soundEnabled}
        toggleSound={toggleSound}
        onHome={handleDisconnect}
      />

      {/* 2. Main Workspace Layout */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative min-h-0">
        {chatMode === "video" ? (
          <>
            {/* VIDEO CALLING 50/50 LAYOUT WITH ZOOM TOGGLES & DRAGGABLE CONTROLS BAR */}
            <VideoGrid
              remoteVideoRef={remoteVideoRef}
              localVideoRef={localVideoRef}
              status={status}
              partnerNickname={partnerNickname}
              sharedInterests={sharedInterests}
              interestsParam={interestsParam}
              nicknameParam={nicknameParam}
              isMuted={isMuted}
              toggleMute={toggleMute}
              isFakeSkip={isFakeSkip}
              toggleFakeSkip={toggleFakeSkip}
              isPartnerFakeSkip={isPartnerFakeSkip}
              isChatActive={!isSidebarCollapsed || isMobileChatOpen}
              unreadCount={unreadCount}
              onToggleChat={handleToggleChat}
              onNextStranger={startMatchmaking}
              onDisconnect={handleDisconnect}
              isMobileChatOpen={isMobileChatOpen}
              isSidebarCollapsed={isSidebarCollapsed}
              isRemoteAudioBlocked={isRemoteAudioBlocked}
              onUnmuteRemote={handleUnmuteRemote}
              remoteFallbackFrame={remoteFallbackFrame}
              hasNativeRemoteVideo={hasNativeRemoteVideo}
              floatingMessage={floatingMessage}
              onOpenChatFromToast={handleToggleChat}
              renderMobileChat={() => (
                <ChatPanel
                  messages={messages}
                  partnerNickname={partnerNickname}
                  partnerTyping={partnerTyping}
                  status={status}
                  nicknameParam={nicknameParam}
                  inputText={inputText}
                  setInputText={setInputText}
                  handleInputChange={handleInputChange}
                  sendMessage={sendMessage}
                  showEmojiPicker={showEmojiPicker}
                  setShowEmojiPicker={setShowEmojiPicker}
                  messagesEndRef={messagesEndRef}
                  chatMode="video"
                  isMobileDrawer={true}
                  onCloseMobile={() => setIsMobileChatOpen(false)}
                  onNextStranger={startMatchmaking}
                />
              )}
            />

            {/* 3. DESKTOP CHAT SIDEBAR (shown unless collapsed on desktop) */}
            {!isSidebarCollapsed && (
              <div className="hidden md:flex flex-1 md:w-[35%] h-full min-h-0">
                <ChatPanel
                  messages={messages}
                  partnerNickname={partnerNickname}
                  partnerTyping={partnerTyping}
                  status={status}
                  nicknameParam={nicknameParam}
                  inputText={inputText}
                  setInputText={setInputText}
                  handleInputChange={handleInputChange}
                  sendMessage={sendMessage}
                  showEmojiPicker={showEmojiPicker}
                  setShowEmojiPicker={setShowEmojiPicker}
                  messagesEndRef={messagesEndRef}
                  chatMode="video"
                  isMobileDrawer={false}
                  onCollapseDesktop={() => setIsSidebarCollapsed(true)}
                />
              </div>
            )}
          </>
        ) : (
          <>
            {/* TEXT CHAT MODE VIEW (desktop info sidebar + always-visible chat workspace on mobile & desktop) */}
            <TextModeView interestsParam={interestsParam} />
            <div className="flex flex-1 h-full w-full min-h-0">
              <ChatPanel
                messages={messages}
                partnerNickname={partnerNickname}
                partnerTyping={partnerTyping}
                status={status}
                nicknameParam={nicknameParam}
                inputText={inputText}
                setInputText={setInputText}
                handleInputChange={handleInputChange}
                sendMessage={sendMessage}
                showEmojiPicker={showEmojiPicker}
                setShowEmojiPicker={setShowEmojiPicker}
                messagesEndRef={messagesEndRef}
                chatMode="text"
                isMobileDrawer={false}
                onNextStranger={startMatchmaking}
                onDisconnect={handleDisconnect}
              />
            </div>
          </>
        )}
      </div>

      {/* 4. CAMERA ACCESS REQUIRED WARNING MODAL (with redirect countdown) */}
      {cameraWarningCountdown !== null && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative max-w-md w-full p-6 sm:p-8 rounded-2xl bg-dark-900 border border-rose-500/30 shadow-2xl text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 mx-auto mb-4">
              <CameraOff size={28} />
            </div>
            <h2 className="text-xl font-bold text-white font-display mb-2">
              Camera Access Required
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              Camera must be turned on to enter video chat to ensure community safety. Please allow camera permissions in your browser.
            </p>
            <div className="text-xs text-amber-400 mb-6 bg-amber-500/10 border border-amber-500/25 py-2 px-3 rounded-lg">
              Redirecting to landing page in {cameraWarningCountdown}s...
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={async () => {
                  isMediaInitializedRef.current = false;
                  const ready = await initLocalMedia();
                  if (ready && isRoomActiveRef.current) {
                    startMatchmaking();
                  }
                }}
                className="flex-1 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-sm transition-all"
              >
                Allow / Retry Camera
              </button>
              <button
                onClick={() => router.push("/?error=camera_required")}
                className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm transition-all"
              >
                Return to Home
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ChatRoomLoader() {
  const searchParams = useSearchParams();

  const modeParam: "video" | "text" =
    searchParams.get("mode") === "text" ? "text" : "video";
  const nicknameParam = searchParams.get("nickname")?.trim() || "";
  const rawInterests = searchParams.get("interests") || "";
  const interestsParam = useMemo(() => {
    return rawInterests
      ? rawInterests
          .split(",")
          .map((i) => i.trim())
          .filter(Boolean)
      : [];
  }, [rawInterests]);

  return (
    <ChatRoomContent
      key={`${modeParam}|${nicknameParam}|${rawInterests}`}
      chatMode={modeParam}
      nicknameParam={nicknameParam}
      interestsParam={interestsParam}
    />
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-dark-950 text-cyan-400">
          <div className="radar-scanner" />
          <h2 className="text-lg font-semibold font-display">Loading strangeLink...</h2>
        </div>
      }
    >
      <ChatRoomLoader />
    </Suspense>
  );
}
