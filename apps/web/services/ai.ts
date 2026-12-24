import { apiFetch } from "@/lib/api";

export interface AiChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AiSuggestionLink {
  label: string;
  href: string;
}

export interface AiChatResponse {
  success: boolean;
  reply: string;
  companion: "bella" | "mochi";
  provider: string;
  suggestions: AiSuggestionLink[];
}

export interface MascotTip {
  companion: "bella" | "mochi";
  text: string;
  actionHref?: string;
}

export interface MascotSnapshot {
  name?: string;
  streak?: number;
  dueVocabCount?: number;
  activeErrorCount?: number;
  currentScore?: number;
  targetScore?: number;
}

export interface MascotTipsResponse {
  success: boolean;
  tips: MascotTip[];
  snapshot?: MascotSnapshot | null;
}

export async function sendAiChat(payload: {
  message: string;
  history?: AiChatMessage[];
  companion?: "bella" | "mochi";
  context?: { path?: string };
}): Promise<AiChatResponse> {
  return apiFetch<AiChatResponse>("/ai/chat", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getMascotTips(path?: string): Promise<MascotTipsResponse> {
  const qs = path ? `?path=${encodeURIComponent(path)}` : "";
  return apiFetch<MascotTipsResponse>(`/ai/mascot-tips${qs}`);
}
