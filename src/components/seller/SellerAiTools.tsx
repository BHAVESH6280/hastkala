"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Mic,
  MicOff,
  Languages,
  Check,
  AlertCircle,
} from "lucide-react";
import { EIGHTH_SCHEDULE_LANGUAGES } from "@/lib/i18n/languages";
import { useLocale } from "@/lib/i18n/context";
import { useToast } from "@/components/ui/ToastProvider";
import type { ProductDraftPayload } from "@/lib/ai/tools";
import type { ProductTranslation } from "@/types/database";

export interface QueuedTranslationEntry {
  locale: string;
  sourceLocale: string;
  title: string;
  short_description: string;
  description: string;
  craft_story: string;
  materials: string;
  care_instructions: string;
  isAiGenerated: boolean;
  aiProvider: string | null;
  isEditedBySeller: boolean;
}

export function SellerVoiceDraftPanel({
  onApplyDraft,
}: {
  onApplyDraft: (draft: ProductDraftPayload) => void;
}) {
  const { locale } = useLocale();
  const { showToast } = useToast();

  const [notes, setNotes] = useState("");
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [pendingDraft, setPendingDraft] = useState<ProductDraftPayload | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setRecording(false);
  };

  const startRecording = async () => {
    setErrorMsg(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setErrorMsg("Microphone capture is unavailable in this browser. Type your craft description below.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setRecording(false);
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size === 0) return;
        setTranscribing(true);
        try {
          const fd = new FormData();
          fd.append("audio", blob, "seller-draft.webm");
          fd.append("locale", locale);
          const res = await fetch("/api/ai/transcribe", { method: "POST", body: fd });
          const data = (await res.json()) as { transcript?: string; error?: string };
          if (!res.ok) {
            setErrorMsg(data.error || "Could not transcribe voice input.");
            return;
          }
          if (data.transcript) {
            setNotes((prev) => (prev ? `${prev} ${data.transcript}` : data.transcript!));
          }
        } catch {
          setErrorMsg("Network error while transcribing voice.");
        } finally {
          setTranscribing(false);
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setErrorMsg("Microphone access denied. You can still type your craft notes in any Indian language.");
    }
  };

  const generateDraft = async () => {
    if (!notes.trim()) {
      showToast("Speak or describe your product first.", "error");
      return;
    }
    setErrorMsg(null);
    setDrafting(true);
    try {
      const res = await fetch("/api/ai/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "draft_listing",
          notes: notes.trim(),
          sourceLocale: locale,
        }),
      });
      const data = (await res.json()) as {
        draft?: ProductDraftPayload;
        error?: string;
      };
      if (!res.ok || !data.draft) {
        setErrorMsg(data.error || "Could not generate listing draft.");
        return;
      }
      setPendingDraft(data.draft);
    } catch {
      setErrorMsg("Network error while generating product draft.");
    } finally {
      setDrafting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-ochre/40 bg-terracotta-soft/30 p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-terracotta-dark">
            <Sparkles className="h-3.5 w-3.5" />
            AI &amp; Voice Listing Assistant (Never Auto-Publishes)
          </p>
          <p className="text-xs text-clay mt-0.5">
            Speak or type in Hindi, Gujarati, Tamil, Bengali, or any Indian language (e.g.
            &quot;यह हाथ से बना नीला मिट्टी का फूलदान है, इसकी कीमत 450 रुपये है&quot;).
          </p>
        </div>

        <button
          type="button"
          onClick={() => (recording ? stopRecording() : void startRecording())}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            recording
              ? "bg-rose-600 text-white animate-pulse"
              : "bg-earthy text-cream hover:bg-terracotta"
          }`}
        >
          {recording ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          {recording ? "Stop Mic" : transcribing ? "Transcribing..." : "Speak Description"}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Describe your craft, material, origin, and INR price in any language..."
          className="flex-1 rounded-xl border border-border-warm bg-surface px-3 py-2 text-xs text-espresso"
        />
        <button
          type="button"
          disabled={drafting || !notes.trim()}
          onClick={() => void generateDraft()}
          className="rounded-xl bg-terracotta px-4 py-2 text-xs font-semibold text-white hover:bg-terracotta-dark disabled:opacity-40 shrink-0"
        >
          {drafting ? "Drafting..." : "Draft Product Details"}
        </button>
      </div>

      {errorMsg && (
        <p className="text-xs text-rose-700 flex items-center gap-1.5">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {errorMsg}
        </p>
      )}

      {pendingDraft && (
        <div className="rounded-2xl border border-border-warm bg-surface p-4 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-earthy">
              Review AI Draft Before Filling Form
            </span>
            <span className="rounded-full bg-cream-dark px-2 py-0.5 text-[10px] font-semibold text-terracotta-dark">
              {pendingDraft.category_name}
              {pendingDraft.price_inr ? ` · ₹${pendingDraft.price_inr}` : ""}
            </span>
          </div>
          <p>
            <strong>Title:</strong> {pendingDraft.title}
            {pendingDraft.title_hi ? ` (${pendingDraft.title_hi})` : ""}
          </p>
          <p className="text-clay">{pendingDraft.description}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onApplyDraft(pendingDraft);
                setPendingDraft(null);
                showToast("Draft applied to form. Review fields and publish when ready.", "success");
              }}
              className="inline-flex items-center gap-1 rounded-full bg-sage px-4 py-1.5 text-xs font-semibold text-white hover:brightness-95"
            >
              <Check className="h-3.5 w-3.5" />
              Confirm &amp; Fill Form
            </button>
            <button
              type="button"
              onClick={() => setPendingDraft(null)}
              className="rounded-full border border-border-warm px-3 py-1.5 text-xs text-clay"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function SellerTranslationsPanel({
  productId,
  sourceFields,
  onQueueTranslationsChange,
}: {
  productId?: string;
  sourceFields: {
    title: string;
    short_description: string;
    description: string;
    craft_story: string;
    materials: string;
    care_instructions: string;
  };
  onQueueTranslationsChange: (entries: QueuedTranslationEntry[]) => void;
}) {
  const { showToast } = useToast();
  const [targetLocale, setTargetLocale] = useState("hi");
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [entries, setEntries] = useState<QueuedTranslationEntry[]>([]);
  const [activeDraft, setActiveDraft] = useState<QueuedTranslationEntry | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) return;
    let active = true;
    void (async () => {
      try {
        const res = await fetch(`/api/translations?productId=${encodeURIComponent(productId)}`);
        if (!res.ok) return;
        const data = (await res.json()) as { translations?: ProductTranslation[] };
        if (!active || !data.translations) return;
        const mapped: QueuedTranslationEntry[] = data.translations.map((tr) => ({
          locale: tr.locale,
          sourceLocale: tr.source_locale,
          title: tr.title,
          short_description: tr.short_description,
          description: tr.description,
          craft_story: tr.craft_story,
          materials: tr.materials ?? "",
          care_instructions: tr.care_instructions ?? "",
          isAiGenerated: tr.is_ai_generated,
          aiProvider: tr.ai_provider,
          isEditedBySeller: tr.is_edited_by_seller,
        }));
        setEntries(mapped);
        onQueueTranslationsChange(mapped);
      } catch {
        // Non-blocking
      }
    })();
    return () => {
      active = false;
    };
  }, [productId, onQueueTranslationsChange]);

  const handleGenerate = async () => {
    if (!sourceFields.title.trim() || !sourceFields.description.trim()) {
      showToast("Enter English product title and description first.", "error");
      return;
    }
    setErrorMsg(null);
    setGenerating(true);
    try {
      const res = await fetch("/api/ai/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "product",
          sourceLocale: "en",
          targetLocale,
          fields: sourceFields,
          saveToDb: false,
        }),
      });
      const data = (await res.json()) as {
        translation?: {
          title: string;
          short_description: string;
          description: string;
          craft_story: string;
          materials: string | null;
          care_instructions: string | null;
          ai_provider: string;
        };
        error?: string;
      };
      if (!res.ok || !data.translation) {
        setErrorMsg(data.error || "Translation failed.");
        return;
      }

      setActiveDraft({
        locale: targetLocale,
        sourceLocale: "en",
        title: data.translation.title,
        short_description: data.translation.short_description,
        description: data.translation.description,
        craft_story: data.translation.craft_story,
        materials: data.translation.materials ?? "",
        care_instructions: data.translation.care_instructions ?? "",
        isAiGenerated: true,
        aiProvider: data.translation.ai_provider,
        isEditedBySeller: false,
      });
    } catch {
      setErrorMsg("Network error while generating translation.");
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveTranslation = async () => {
    if (!activeDraft) return;
    const nextList = [
      ...entries.filter((e) => e.locale !== activeDraft.locale),
      activeDraft,
    ];
    setEntries(nextList);
    onQueueTranslationsChange(nextList);

    if (!productId) {
      showToast(
        `Translation (${activeDraft.locale}) queued and will save when you publish this product.`,
        "success"
      );
      setActiveDraft(null);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/translations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          ...activeDraft,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(data.error || "Could not save translation.", "error");
        return;
      }
      showToast(`Saved ${activeDraft.locale} translation.`, "success");
      setActiveDraft(null);
    } catch {
      showToast("Network error saving translation.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3 pt-4 border-t border-border-warm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-earthy">
            <Languages className="h-4 w-4 text-terracotta" />
            AI Multilingual Product Translations (22 Indian Languages)
          </p>
          <p className="text-xs text-clay">
            Generate, review, and edit localized descriptions while preserving price,
            dimensions, and materials. AI translations are clearly labeled.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Target translation language"
            value={targetLocale}
            onChange={(e) => setTargetLocale(e.target.value)}
            className="rounded-xl border border-border-warm bg-cream/60 px-3 py-1.5 text-xs"
          >
            {EIGHTH_SCHEDULE_LANGUAGES.filter((l) => l.code !== "en").map((l) => (
              <option key={l.code} value={l.code}>
                {l.nativeName} ({l.name})
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={generating}
            onClick={() => void handleGenerate()}
            className="rounded-full bg-earthy px-4 py-1.5 text-xs font-semibold text-cream hover:bg-terracotta transition disabled:opacity-50"
          >
            {generating ? "Translating..." : "Generate AI Translation"}
          </button>
        </div>
      </div>

      {errorMsg && (
        <p className="text-xs text-rose-700 flex items-center gap-1.5">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {errorMsg}
        </p>
      )}

      {entries.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {entries.map((entry) => (
            <button
              key={entry.locale}
              type="button"
              onClick={() => setActiveDraft(entry)}
              className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-cream px-3 py-1 text-xs text-earthy hover:border-terracotta"
            >
              <span>{entry.locale}</span>
              <span className="text-[10px] text-clay">
                {entry.isEditedBySeller
                  ? "Edited"
                  : entry.isAiGenerated
                  ? "AI Generated"
                  : "Manual"}
              </span>
            </button>
          ))}
        </div>
      )}

      {activeDraft && (
        <div className="rounded-2xl border border-border-warm bg-cream/50 p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-earthy">
              Editing Translation: {activeDraft.locale}
            </span>
            <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] text-amber-900">
              {activeDraft.isEditedBySeller
                ? "AI-Assisted · Edited by Seller"
                : "AI-Generated Translation"}
            </span>
          </div>

          <input
            type="text"
            value={activeDraft.title}
            onChange={(e) =>
              setActiveDraft({
                ...activeDraft,
                title: e.target.value,
                isEditedBySeller: true,
              })
            }
            placeholder="Translated title"
            className="w-full rounded-xl border border-border-warm bg-surface px-3 py-2"
          />

          <input
            type="text"
            value={activeDraft.short_description}
            onChange={(e) =>
              setActiveDraft({
                ...activeDraft,
                short_description: e.target.value,
                isEditedBySeller: true,
              })
            }
            placeholder="Translated short summary"
            className="w-full rounded-xl border border-border-warm bg-surface px-3 py-2"
          />

          <textarea
            rows={3}
            value={activeDraft.description}
            onChange={(e) =>
              setActiveDraft({
                ...activeDraft,
                description: e.target.value,
                isEditedBySeller: true,
              })
            }
            placeholder="Translated detailed description"
            className="w-full rounded-xl border border-border-warm bg-surface px-3 py-2"
          />

          <textarea
            rows={2}
            value={activeDraft.craft_story}
            onChange={(e) =>
              setActiveDraft({
                ...activeDraft,
                craft_story: e.target.value,
                isEditedBySeller: true,
              })
            }
            placeholder="Translated craft story"
            className="w-full rounded-xl border border-border-warm bg-surface px-3 py-2"
          />

          <div className="flex gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveTranslation()}
              className="rounded-full bg-terracotta px-4 py-1.5 text-xs font-semibold text-white hover:bg-terracotta-dark disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Translation"}
            </button>
            <button
              type="button"
              onClick={() => setActiveDraft(null)}
              className="rounded-full border border-border-warm bg-surface px-3 py-1.5 text-xs text-clay"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
