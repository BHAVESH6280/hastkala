import { getLanguageMeta } from "@/lib/i18n/languages";
import {
  AiProviderNotConfiguredError,
  getAiModels,
  getAiProviderKeys,
} from "./config";
import { detectScriptLocale } from "./language";
import { getGeminiClient } from "./provider";

export class TtsUnavailableError extends Error {
  public readonly statusCode = 422;
  constructor(message: string) {
    super(message);
    this.name = "TtsUnavailableError";
  }
}

function getAudioExtension(mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes("mp4") || lower.includes("m4a") || lower.includes("aac")) {
    return "mp4";
  }
  if (lower.includes("ogg") || lower.includes("opus")) {
    return "ogg";
  }
  if (lower.includes("wav")) {
    return "wav";
  }
  if (lower.includes("mpeg") || lower.includes("mp3")) {
    return "mp3";
  }
  return "webm";
}

function prepareSpeechText(raw: string, maxChars: number): string {
  const cleaned = raw
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/₹\s?(\d[\d,]*)/g, "$1 rupees")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length <= maxChars) return cleaned;

  const sliced = cleaned.slice(0, maxChars);
  const lastSentenceEnd = Math.max(
    sliced.lastIndexOf("।"),
    sliced.lastIndexOf("."),
    sliced.lastIndexOf("!"),
    sliced.lastIndexOf("?")
  );
  if (lastSentenceEnd > Math.floor(maxChars * 0.45)) {
    return sliced.slice(0, lastSentenceEnd + 1).trim();
  }
  const lastSpace = sliced.lastIndexOf(" ");
  return (lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced).trim();
}

export async function transcribeSpeechAudio(params: {
  audioBuffer: Buffer;
  mimeType: string;
  localeHint?: string;
}): Promise<{
  transcript: string;
  detectedLocale: string;
  provider: string;
}> {
  const hintMeta = getLanguageMeta(params.localeHint ?? "hi");
  const { sarvamApiKey } = getAiProviderKeys();
  const baseMime = params.mimeType.split(";")[0].trim() || "audio/webm";
  const ext = getAudioExtension(baseMime);

  // 1. Prefer Sarvam AI (saaras:v3 with auto language detection so users can speak any Indian language freely)
  if (sarvamApiKey) {
    try {
      const form = new FormData();
      const blob = new Blob([new Uint8Array(params.audioBuffer)], {
        type: baseMime,
      });
      form.append("file", blob, `voice.${ext}`);
      form.append("model", "saaras:v3");
      form.append("language_code", "unknown");

      const res = await fetch("https://api.sarvam.ai/speech-to-text", {
        method: "POST",
        headers: {
          "api-subscription-key": sarvamApiKey,
        },
        body: form,
      });

      if (res.ok) {
        const data = (await res.json()) as {
          transcript?: string;
          language_code?: string;
        };
        const transcript = (data.transcript ?? "").trim();
        if (transcript) {
          const detected = detectScriptLocale(
            transcript,
            data.language_code?.split("-")[0] || hintMeta.code
          );
          return {
            transcript,
            detectedLocale: detected.locale,
            provider: "hastkala",
          };
        }
      }
    } catch {
      // Fall through to Gemini if configured
    }
  }

  // 2. Gemini Multimodal / Transcribe model fallback
  const client = getGeminiClient();
  const { transcribeModel, fastModel } = getAiModels();

  if (client) {
    const base64Audio = params.audioBuffer.toString("base64");
    const modelsToTry = Array.from(new Set([transcribeModel, fastModel]));

    let lastError: unknown = null;
    for (const model of modelsToTry) {
      try {
        const interaction = await client.interactions.create(
          {
            model,
            input: [
              {
                type: "audio",
                data: base64Audio,
                mime_type: baseMime,
              },
              {
                type: "text",
                text:
                  `Transcribe this Indian marketplace voice command verbatim in its spoken language and native script. ` +
                  `User's current UI language hint: ${hintMeta.name} (${hintMeta.code}, ${hintMeta.script}). ` +
                  `Also detect the spoken ISO/BCP-47 language code (e.g. hi, gu, ta, bn, mr, pa, te, kn, ml, or, as, ur, en, mai, ne, kok, sa, doi, brx, ks, mni, sat, sd). ` +
                  `Return strict JSON with keys "transcript" and "detected_locale".`,
              },
            ],
            response_mime_type: "application/json",
            response_format: {
              type: "object",
              properties: {
                transcript: { type: "string" },
                detected_locale: { type: "string" },
              },
              required: ["transcript", "detected_locale"],
            } as never,
            store: false,
          },
          { maxRetries: 0, timeout: 20000 }
        );

        const rawText = interaction.output_text?.trim() || "";
        if (rawText) {
          const parsed = JSON.parse(rawText) as {
            transcript?: string;
            detected_locale?: string;
          };
          const transcript = (parsed.transcript ?? "").trim();
          const detected = detectScriptLocale(
            transcript,
            parsed.detected_locale || hintMeta.code
          );
          return {
            transcript,
            detectedLocale: detected.locale,
            provider: "hastkala",
          };
        }
      } catch (err) {
        lastError = err;
      }
    }

    throw new Error(
      lastError instanceof Error
        ? lastError.message
        : "Speech transcription failed."
    );
  }

  throw new AiProviderNotConfiguredError(
    "Speech recognition requires GEMINI_API_KEY or SARVAM_API_KEY on the server (or use browser voice/text input)."
  );
}

export async function synthesizeSpeechAudio(params: {
  text: string;
  locale: string;
  speed?: number;
}): Promise<{
  audioBase64: string;
  mimeType: string;
  provider: string;
}> {
  const meta = getLanguageMeta(params.locale);
  // Sarvam bulbul:v3 enforces a 500-character limit per input string
  const sarvamText = prepareSpeechText(params.text, 480);
  const geminiText = prepareSpeechText(params.text, 750);
  if (!sarvamText) {
    throw new TtsUnavailableError("Nothing to speak.");
  }

  const pace = Math.min(1.5, Math.max(0.7, params.speed ?? 1.0));
  const { sarvamApiKey } = getAiProviderKeys();

  // 1. Prefer Sarvam Bulbul TTS for supported Indian languages
  if (sarvamApiKey && meta.sarvamCode) {
    try {
      const res = await fetch("https://api.sarvam.ai/text-to-speech", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-subscription-key": sarvamApiKey,
        },
        body: JSON.stringify({
          inputs: [sarvamText],
          target_language_code: meta.sarvamCode,
          speaker: "kavya",
          model: "bulbul:v3",
          pace,
          speech_sample_rate: 22050,
          enable_preprocessing: true,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as { audios?: string[] };
        const audio = data.audios?.[0];
        if (audio) {
          return {
            audioBase64: audio,
            mimeType: "audio/wav",
            provider: "hastkala",
          };
        }
      }
    } catch {
      // Fall through to Gemini TTS
    }
  }

  // 2. Gemini 3.8 Flash Lite TTS fallback
  const client = getGeminiClient();
  const { ttsModel } = getAiModels();

  if (client) {
    if (meta.capabilities.speechSynthesisGemini === "unavailable") {
      throw new TtsUnavailableError(
        `Natural server voice synthesis is not currently supported for ${meta.name} (${meta.nativeName}). Showing written response instead.`
      );
    }

    const ttsCandidates = Array.from(
      new Set([ttsModel, "gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"])
    );
    for (const activeTtsModel of ttsCandidates) {
      try {
        const interaction = await client.interactions.create(
          {
            model: activeTtsModel,
            input: geminiText,
            response_modalities: ["audio"],
            generation_config: {
              speech_config: [
                {
                  language: meta.bcp47,
                  voice: "Aoede",
                },
              ],
            },
            store: false,
          },
          { maxRetries: 0, timeout: 20000 }
        );

        if (interaction.output_audio?.data) {
          return {
            audioBase64: interaction.output_audio.data,
            mimeType: interaction.output_audio.mime_type || "audio/wav",
            provider: "hastkala",
          };
        }
      } catch {
        // Try next TTS candidate
      }
    }

    throw new TtsUnavailableError(
      `Speech synthesis did not return audio for ${meta.name}.`
    );
  }

  throw new AiProviderNotConfiguredError(
    "Server voice output requires GEMINI_API_KEY or SARVAM_API_KEY. Trying browser speech fallback when available."
  );
}
