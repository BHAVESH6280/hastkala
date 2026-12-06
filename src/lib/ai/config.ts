/**
 * Server-only AI provider configuration for HASTKALA.
 * Never import this module from client components.
 */

export class AiProviderNotConfiguredError extends Error {
  public readonly statusCode = 503;
  public readonly errorCode = "AI_PROVIDER_NOT_CONFIGURED";

  constructor(message?: string) {
    super(
      message ??
        "No server-side AI provider API key is configured. Add GEMINI_API_KEY (or SARVAM_API_KEY / AI_GATEWAY_API_KEY) to your server environment variables."
    );
    this.name = "AiProviderNotConfiguredError";
  }
}

export function getAiProviderKeys() {
  if (typeof window !== "undefined") {
    throw new Error("AI provider keys must never be accessed in browser code.");
  }

  const geminiApiKey = (
    process.env.GEMINI_API_KEY ??
    process.env.GOOGLE_GENAI_API_KEY ??
    ""
  ).trim();
  const sarvamApiKey = (process.env.SARVAM_API_KEY ?? "").trim();
  const aiGatewayKey = (
    process.env.AI_GATEWAY_API_KEY ??
    process.env.VERCEL_OIDC_TOKEN ??
    ""
  ).trim();

  return {
    geminiApiKey,
    sarvamApiKey,
    aiGatewayKey,
  };
}

export function getAiModels() {
  return {
    chatModel: process.env.GEMINI_CHAT_MODEL?.trim() || "gemini-3.5-flash-lite",
    chatFallbackModels: Array.from(
      new Set([
        process.env.GEMINI_CHAT_MODEL?.trim() || "gemini-3.5-flash-lite",
        "gemini-3.5-flash-lite",
        "gemini-3.1-flash-lite",
        "gemini-4-hydrogen",
      ])
    ),
    fastModel: process.env.GEMINI_FAST_MODEL?.trim() || "gemini-3.5-flash-lite",
    transcribeModel:
      process.env.GEMINI_TRANSCRIBE_MODEL?.trim() || "gemini-3.5-transcribe",
    ttsModel:
      process.env.GEMINI_TTS_MODEL?.trim() || "gemini-3.8-flash-lite-tts",
    gatewayModel:
      process.env.AI_GATEWAY_CHAT_MODEL?.trim() || "google/gemini-2.5-flash",
  };
}

export function getAiCapabilities() {
  const { geminiApiKey, sarvamApiKey, aiGatewayKey } = getAiProviderKeys();
  const hasGemini = Boolean(geminiApiKey);
  const hasSarvam = Boolean(sarvamApiKey);
  const hasGateway = Boolean(aiGatewayKey);

  return {
    chatReady: hasGemini || hasGateway,
    translationReady: hasGemini || hasGateway,
    sttReady: hasSarvam || hasGemini,
    ttsReady: hasSarvam || hasGemini,
    providers: {
      gemini: hasGemini,
      sarvam: hasSarvam,
      vercelAiGateway: hasGateway,
    },
    missingKeysNotice:
      hasGemini || hasSarvam || hasGateway
        ? null
        : "Configure GEMINI_API_KEY (Google AI Studio free tier) and/or SARVAM_API_KEY in .env.local and Vercel environment variables to enable live AI assistant, translation, and regional voice.",
  };
}
