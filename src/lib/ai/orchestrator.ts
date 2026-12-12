import { getLanguageMeta } from "@/lib/i18n/languages";
import type { SessionContext } from "@/lib/auth/session";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import {
  AiProviderNotConfiguredError,
  getAiModels,
  getAiProviderKeys,
} from "./config";
import { detectScriptLocale } from "./language";
import { getGeminiClient, runStructuredJsonPrompt } from "./provider";
import {
  AI_TOOL_DECLARATIONS,
  executeAiTool,
  type ArtisanSummary,
  type ClientUiAction,
  type ProductCardSummary,
  type ProductDraftPayload,
  type ToolExecutionAccumulator,
} from "./tools";

export interface AssistantChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface OrchestrationResult {
  reply: string;
  locale: string;
  provider: string;
  interactionId?: string;
  products: ProductCardSummary[];
  artisans: ArtisanSummary[];
  clientActions: ClientUiAction[];
  toolsUsed: string[];
  draftListing: ProductDraftPayload | null;
}

function buildSystemPrompt(
  localeCode: string,
  sessionCtx: SessionContext,
  currentRoute?: string
): string {
  const langMeta = getLanguageMeta(localeCode);
  const roleLabel = sessionCtx.isAdmin
    ? "admin"
    : sessionCtx.artisanProfile?.application_status === "approved"
    ? "approved artisan seller"
    : sessionCtx.user
    ? "authenticated customer"
    : "guest shopper";

  return (
    `You are HASTKALA AI, the warm, trustworthy multilingual shopping and artisan assistant for HASTKALA ("Every craft has a story."), an authentic Indian handicrafts marketplace.\n` +
    `Respond in ${langMeta.name} (${langMeta.nativeName}, ${langMeta.script} script) by default, OR match the user's detected Indian language/dialect naturally.\n` +
    `Current user status: ${roleLabel}${sessionCtx.artisanProfile ? ` (Studio: ${sessionCtx.artisanProfile.studio_name})` : ""}.\n` +
    `Current page: ${currentRoute || "/"}.\n\n` +
    `Core rules:\n` +
    `1. Always use the provided tools to search real products, categories, artisans, orders, or draft listings. NEVER invent product titles, prices, stock, or order statuses.\n` +
    `2. Respect authentication & privacy: NEVER claim to access another customer's orders. If an unauthenticated user asks for private orders or seller inventory, call get_my_orders/get_seller_inventory_and_orders or explain clearly that they should sign in at /auth.\n` +
    `3. NEVER place an order, manipulate prices, or publish a product listing automatically. Adding/removing cart items and creating product drafts require user confirmation via the UI action cards.\n` +
    `4. When an artisan speaks or writes product details (e.g., clay vase for ₹450), call draft_product_listing with an accurate title, description, craft story, materials, category_slug, and extracted price_inr, then ask the artisan to review the draft.\n` +
    `5. Keep replies concise, practical, respectful, and easy to read aloud for voice users.`
  );
}

export async function runHastkalaAssistant(params: {
  message: string;
  history?: AssistantChatMessage[];
  locale?: string;
  previousInteractionId?: string;
  currentRoute?: string;
  sessionCtx: SessionContext;
}): Promise<OrchestrationResult> {
  const detected = detectScriptLocale(params.message, params.locale ?? "en");
  const effectiveLocale = detected.locale;
  const systemInstruction = buildSystemPrompt(
    effectiveLocale,
    params.sessionCtx,
    params.currentRoute
  );

  const acc: ToolExecutionAccumulator = {
    products: [],
    artisans: [],
    clientActions: [],
    toolsUsed: [],
    draftListing: null,
  };

  const client = getGeminiClient();
  const { chatFallbackModels, gatewayModel } = getAiModels();

  // 1. Primary: Google Gemini Interactions API with stateful/tool-calling loop & fast model failover
  if (client) {
    const recentHistory = (params.history ?? []).slice(-6);
    const historyPrefix =
      !params.previousInteractionId && recentHistory.length > 0
        ? `Conversation so far:\n${recentHistory
            .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
            .join("\n")}\n\nLatest user message: `
        : "";

    let lastError: unknown = null;
    for (const activeModel of chatFallbackModels) {
      try {
        let interaction = await client.interactions.create(
          {
            model: activeModel,
            system_instruction: systemInstruction,
            input: `${historyPrefix}${params.message}`,
            tools: AI_TOOL_DECLARATIONS,
            previous_interaction_id: params.previousInteractionId || undefined,
            store: true,
          },
          { maxRetries: 0, timeout: 20000 }
        );

        for (let stepIdx = 0; stepIdx < 4; stepIdx++) {
          const steps = (interaction.steps ?? []) as Array<{
            type?: string;
            id?: string;
            name?: string;
            arguments?: Record<string, unknown>;
          }>;
          const functionCalls = steps.filter(
            (s) => s.type === "function_call" && s.id && s.name
          );
          if (functionCalls.length === 0) {
            break;
          }

          const functionResults = await Promise.all(
            functionCalls.map(async (fc) => {
              const result = await executeAiTool(
                fc.name!,
                (fc.arguments ?? {}) as Record<string, unknown>,
                params.sessionCtx,
                acc,
                params.currentRoute
              );
              return {
                type: "function_result" as const,
                call_id: fc.id!,
                name: fc.name!,
                result: JSON.stringify(result),
              };
            })
          );

          interaction = await client.interactions.create(
            {
              model: activeModel,
              system_instruction: systemInstruction,
              tools: AI_TOOL_DECLARATIONS,
              previous_interaction_id: interaction.id,
              input: functionResults,
              store: true,
            },
            { maxRetries: 0, timeout: 20000 }
          );
        }

        const fallbackReply =
          effectiveLocale === "hi"
            ? "मैंने बाज़ार में खोज की है। कृपया नीचे दिए गए परिणाम देखें।"
            : "I checked the marketplace for you. Please review the details below.";

        const reply = interaction.output_text?.trim() || fallbackReply;

        return {
          reply,
          locale: effectiveLocale,
          provider: "hastkala",
          interactionId: interaction.id,
          ...acc,
        };
      } catch (err) {
        lastError = err;
        // Reset partial tool state before trying next fallback model if initial turn failed
        if (acc.toolsUsed.length > 0) {
          throw err;
        }
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error("HASTKALA AI models are temporarily busy. Please try again.");
  }

  // 2. Fallback: Vercel AI Gateway (OpenAI-compatible tool calling)
  const { aiGatewayKey } = getAiProviderKeys();
  if (aiGatewayKey) {
    const gatewayTools = AI_TOOL_DECLARATIONS.map((t) => ({
      type: "function",
      function: {
        name: t.name,
        description: t.description,
        parameters: t.parameters,
      },
    }));

    const messages: Array<Record<string, unknown>> = [
      { role: "system", content: systemInstruction },
      ...(params.history ?? []).slice(-6).map((m) => ({
        role: m.role,
        content: m.content,
      })),
      { role: "user", content: params.message },
    ];

    for (let turn = 0; turn < 4; turn++) {
      const res = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${aiGatewayKey}`,
        },
        body: JSON.stringify({
          model: gatewayModel,
          messages,
          tools: gatewayTools,
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new Error(`AI Gateway error (${res.status}): ${errText || res.statusText}`);
      }

      const payload = (await res.json()) as {
        choices?: Array<{
          message?: {
            content?: string | null;
            tool_calls?: Array<{
              id: string;
              function: { name: string; arguments: string };
            }>;
          };
        }>;
      };

      const msg = payload.choices?.[0]?.message;
      const toolCalls = msg?.tool_calls ?? [];

      if (toolCalls.length === 0) {
        const fallbackReply =
          effectiveLocale === "hi"
            ? "मैंने बाज़ार में खोज की है। कृपया नीचे दिए गए परिणाम देखें।"
            : "I checked the marketplace for you. Please review the details below.";
        return {
          reply: msg?.content?.trim() || fallbackReply,
          locale: effectiveLocale,
          provider: "hastkala",
          ...acc,
        };
      }

      messages.push({
        role: "assistant",
        content: msg?.content ?? null,
        tool_calls: toolCalls,
      });

      for (const tc of toolCalls) {
        let parsedArgs: Record<string, unknown> = {};
        try {
          parsedArgs = JSON.parse(tc.function.arguments || "{}") as Record<string, unknown>;
        } catch {
          parsedArgs = {};
        }
        const toolResult = await executeAiTool(
          tc.function.name,
          parsedArgs,
          params.sessionCtx,
          acc,
          params.currentRoute
        );
        messages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify(toolResult),
        });
      }
    }
  }

  throw new AiProviderNotConfiguredError();
}

export async function draftProductFromSellerInput(params: {
  notes: string;
  locale?: string;
}): Promise<{ draft: ProductDraftPayload; provider: string }> {
  const publicClient = createPublicSupabaseClient();
  const { data: categories } = publicClient
    ? await publicClient
        .from("categories")
        .select("id, name, slug")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
    : { data: [] };

  const catList = (categories ?? []) as Array<{
    id: string;
    name: string;
    slug: string;
  }>;

  const { data, provider } = await runStructuredJsonPrompt<{
    title: string;
    title_hi: string | null;
    category_slug: string;
    short_description: string;
    description: string;
    craft_story: string;
    materials: string;
    origin_region: string;
    dimensions: string | null;
    care_instructions: string | null;
    price_inr: number | null;
  }>({
    systemInstruction:
      "You help Indian artisans turn short spoken or typed product notes into a clean HASTKALA marketplace product draft. " +
      "Available category_slug options: " +
      catList.map((c) => `${c.slug} (${c.name})`).join(", ") +
      ". Rules: Extract stated INR price accurately; write clear English title/description plus Hindi title_hi when helpful; NEVER invent fake certifications or materials not implied by the artisan's craft description.",
    prompt: `Artisan input (${params.locale ?? "auto"}):\n${params.notes}`,
    schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        title_hi: { type: ["string", "null"] },
        category_slug: { type: "string" },
        short_description: { type: "string" },
        description: { type: "string" },
        craft_story: { type: "string" },
        materials: { type: "string" },
        origin_region: { type: "string" },
        dimensions: { type: ["string", "null"] },
        care_instructions: { type: ["string", "null"] },
        price_inr: { type: ["number", "null"] },
      },
      required: [
        "title",
        "title_hi",
        "category_slug",
        "short_description",
        "description",
        "craft_story",
        "materials",
        "origin_region",
        "dimensions",
        "care_instructions",
        "price_inr",
      ],
      additionalProperties: false,
    },
  });

  const matchedCat =
    catList.find((c) => c.slug === data.category_slug) ??
    catList[0] ?? {
      id: "",
      name: "Handicraft",
      slug: "pottery-ceramics",
    };

  return {
    provider,
    draft: {
      title: data.title,
      title_hi: data.title_hi ?? undefined,
      category_id: matchedCat.id,
      category_name: matchedCat.name,
      short_description: data.short_description,
      description: data.description,
      craft_story: data.craft_story,
      materials: data.materials,
      origin_region: data.origin_region,
      dimensions: data.dimensions ?? undefined,
      care_instructions: data.care_instructions ?? undefined,
      price_inr:
        data.price_inr && data.price_inr > 0 ? Math.round(data.price_inr) : null,
      stock_quantity: 5,
    },
  };
}
