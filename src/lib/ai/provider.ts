import { GoogleGenAI } from "@google/genai";
import {
  AiProviderNotConfiguredError,
  getAiModels,
  getAiProviderKeys,
} from "./config";

export function getGeminiClient(): GoogleGenAI | null {
  const { geminiApiKey } = getAiProviderKeys();
  if (!geminiApiKey) return null;
  return new GoogleGenAI({
    apiKey: geminiApiKey,
    apiVersion: "v1beta",
    httpOptions: { timeout: 20000 },
  });
}

export async function runStructuredJsonPrompt<T>(params: {
  systemInstruction: string;
  prompt: string;
  schema: Record<string, unknown>;
}): Promise<{ data: T; provider: string }> {
  const client = getGeminiClient();
  const { fastModel, gatewayModel } = getAiModels();

  if (client) {
    const modelsToTry = Array.from(
      new Set([fastModel, "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"])
    );
    let lastError: unknown = null;

    for (const model of modelsToTry) {
      try {
        const interaction = await client.interactions.create(
          {
            model,
            system_instruction: params.systemInstruction,
            input: params.prompt,
            response_mime_type: "application/json",
            response_format: params.schema as never,
            store: false,
          },
          { maxRetries: 0, timeout: 20000 }
        );
        const text = interaction.output_text?.trim() || "";
        if (text) {
          return {
            data: JSON.parse(text) as T,
            provider: `gemini:${model}`,
          };
        }
      } catch (err) {
        lastError = err;
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error("Gemini failed to return a structured response.");
  }

  const { aiGatewayKey } = getAiProviderKeys();
  if (aiGatewayKey) {
    const res = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${aiGatewayKey}`,
      },
      body: JSON.stringify({
        model: gatewayModel,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: `${params.systemInstruction}\nReturn valid JSON matching this schema: ${JSON.stringify(
              params.schema
            )}`,
          },
          { role: "user", content: params.prompt },
        ],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`AI Gateway error (${res.status}): ${errText || res.statusText}`);
    }

    const payload = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = payload.choices?.[0]?.message?.content?.trim() || "";
    if (!raw) {
      throw new Error("AI Gateway returned an empty structured response.");
    }
    return {
      data: JSON.parse(raw) as T,
      provider: `vercel-ai-gateway:${gatewayModel}`,
    };
  }

  throw new AiProviderNotConfiguredError();
}
