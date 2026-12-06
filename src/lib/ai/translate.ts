import { getLanguageMeta } from "@/lib/i18n/languages";
import { runStructuredJsonPrompt } from "./provider";

export interface ProductTranslationInput {
  title: string;
  short_description: string;
  description: string;
  craft_story: string;
  materials?: string | null;
  care_instructions?: string | null;
}

export interface TranslatedProductOutput {
  title: string;
  short_description: string;
  description: string;
  craft_story: string;
  materials: string | null;
  care_instructions: string | null;
  ai_provider: string;
}

export async function translateText(params: {
  text: string;
  targetLocale: string;
  sourceLocale?: string;
  context?: string;
}): Promise<{ translatedText: string; targetLocale: string; provider: string }> {
  const targetMeta = getLanguageMeta(params.targetLocale);
  const sourceMeta = getLanguageMeta(params.sourceLocale ?? "en");

  const { data, provider } = await runStructuredJsonPrompt<{
    translated_text: string;
  }>({
    systemInstruction:
      "You are an expert translator for HASTKALA, an authentic Indian handicrafts marketplace. " +
      `Translate accurately from ${sourceMeta.name} into ${targetMeta.name} (${targetMeta.nativeName}, ${targetMeta.script} script). ` +
      "Strict fidelity rules: preserve all prices (₹), measurements, weights, numbers, SKUs, brand names (HASTKALA), and factual materials/origin. Never invent new materials, origins, discounts, or claims.",
    prompt: `${params.context ? `Context: ${params.context}\n\n` : ""}Text to translate:\n${params.text}`,
    schema: {
      type: "object",
      properties: {
        translated_text: { type: "string" },
      },
      required: ["translated_text"],
      additionalProperties: false,
    },
  });

  return {
    translatedText: data.translated_text,
    targetLocale: targetMeta.code,
    provider,
  };
}

export async function translateProductContent(params: {
  fields: ProductTranslationInput;
  targetLocale: string;
  sourceLocale?: string;
}): Promise<TranslatedProductOutput> {
  const targetMeta = getLanguageMeta(params.targetLocale);
  const sourceMeta = getLanguageMeta(params.sourceLocale ?? "en");

  const { data, provider } = await runStructuredJsonPrompt<{
    title: string;
    short_description: string;
    description: string;
    craft_story: string;
    materials: string | null;
    care_instructions: string | null;
  }>({
    systemInstruction:
      "You translate artisan handicraft listings for HASTKALA. " +
      `Translate faithfully into ${targetMeta.name} (${targetMeta.nativeName}, ${targetMeta.script} script) from ${sourceMeta.name}. ` +
      "Strict rules: 1) Preserve all numbers, dimensions, weights, currencies (₹), and heritage technique names accurately. " +
      "2) Do NOT invent product materials, origin cities/states, certifications, or pricing not present in the source fields. " +
      "3) Respect cultural handicraft context naturally.",
    prompt: JSON.stringify(params.fields),
    schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        short_description: { type: "string" },
        description: { type: "string" },
        craft_story: { type: "string" },
        materials: { type: ["string", "null"] },
        care_instructions: { type: ["string", "null"] },
      },
      required: [
        "title",
        "short_description",
        "description",
        "craft_story",
        "materials",
        "care_instructions",
      ],
      additionalProperties: false,
    },
  });

  return {
    ...data,
    ai_provider: provider,
  };
}
