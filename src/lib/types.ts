export type ChatMode = "video" | "text";

export type ConnectionStatus = "idle" | "searching" | "connected" | "disconnected";

export interface ChatMessage {
  id: string;
  sender: "me" | "stranger" | "system";
  text: string;
  timestamp: number;
}

export interface MatchedEventData {
  roomId: string;
  partnerId: string;
  isInitiator: boolean;
  mode: ChatMode;
  partnerNickname: string;
  sharedInterests: string[];
}

export interface OnlineStats {
  count: number;
  realCount: number;
  waitingCount: number;
}
