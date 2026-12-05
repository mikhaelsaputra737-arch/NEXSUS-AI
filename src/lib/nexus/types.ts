export type NexusModule =
  | "llm"
  | "research"
  | "code"
  | "vision"
  | "image"
  | "audio"
  | "data"
  | "writing";

export type NexusAgent =
  | "general"
  | "researcher"
  | "coder"
  | "analyst"
  | "writer"
  | "educator"
  | "creative";

export type NexusRoute = {
  module: NexusModule;
  agent: NexusAgent;
  reason: string;
};

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type ProviderConfig = {
  endpoint: string;
  apiKey: string;
  provider: string;
  model: string;
  fallbackModel?: string;
};
