"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Sparkles,
  X,
  Send,
  Mic,
  MicOff,
  Volume2,
  Square,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Info,
  RotateCcw,
  ShoppingCart,
  ArrowRight,
  Store,
} from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import {
  EIGHTH_SCHEDULE_LANGUAGES,
  getLanguageMeta,
} from "@/lib/i18n/languages";
import { formatINR } from "@/lib/i18n/dictionaries";
import { useStorefront } from "@/components/providers/StorefrontProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { LanguageSelector } from "@/components/i18n/LanguageSelector";
import {
  startBrowserWavCapture,
  type WavCaptureController,
} from "@/lib/ai/wav-recorder";
import type {
  ArtisanSummary,
  ClientUiAction,
  ProductCardSummary,
  ProductDraftPayload,
} from "@/lib/ai/tools";

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
  locale?: string;
  provider?: string;
  products?: ProductCardSummary[];
  artisans?: ArtisanSummary[];
  clientActions?: ClientUiAction[];
  draftListing?: ProductDraftPayload | null;
  error?: boolean;
}

interface AiStatusPayload {
  chatReady: boolean;
  translationReady: boolean;
  sttReady: boolean;
  ttsReady: boolean;
  providers: {
    gemini: boolean;
    sarvam: boolean;
    vercelAiGateway: boolean;
  };
  missingKeysNotice: string | null;
  savedMessages?: Array<{ role: "user" | "assistant"; content: string }>;
}

const LOCAL_HISTORY_KEY = "hastkala_ai_history_v1";
export const DRAFT_STORAGE_KEY = "hastkala_ai_product_draft";

type BrowserSpeechRecognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

function getBrowserSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function pickBestRecorderMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return undefined;
  }
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

function getFileExtensionForMime(mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes("mp4") || lower.includes("m4a")) return "mp4";
  if (lower.includes("ogg")) return "ogg";
  if (lower.includes("wav")) return "wav";
  return "webm";
}

function stripMarkdownForSpeech(raw: string): string {
  return raw
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType || "audio/wav" });
}

export function HastkalaAssistant() {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, languageMeta, setLocale, t } = useLocale();
  const { addToCart, removeFromCart } = useStorefront();
  const { showToast } = useToast();

  const [open, setOpen] = useState(false);
  const [showCoverage, setShowCoverage] = useState(false);
  const [status, setStatus] = useState<AiStatusPayload | null>(null);
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [inputText, setInputText] = useState("");
  const [previousInteractionId, setPreviousInteractionId] = useState<string | undefined>(
    undefined
  );
  const [sending, setSending] = useState(false);

  // Voice input state
  const [isRecording, setIsRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [voicePreview, setVoicePreview] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const wavControllerRef = useRef<WavCaptureController | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const recordingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  // Voice output state
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speechSpeed, setSpeechSpeed] = useState(1.0);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  // Track confirmed / dismissed actions by key
  const [resolvedActions, setResolvedActions] = useState<Record<string, "confirmed" | "cancelled">>({});
  const scrollEndRef = useRef<HTMLDivElement>(null);

  // Load capability status & saved conversation when opened
  useEffect(() => {
    if (!open) return;
    let active = true;
    void (async () => {
      try {
        const res = await fetch("/api/ai/status");
        if (!res.ok) return;
        const data = (await res.json()) as AiStatusPayload;
        if (!active) return;
        setStatus(data);

        if (messages.length === 0) {
          if (data.savedMessages && data.savedMessages.length > 0) {
            setMessages(
              data.savedMessages.map((m, i) => ({
                id: `saved-${i}`,
                role: m.role,
                content: m.content,
              }))
            );
          } else {
            const raw = window.localStorage.getItem(LOCAL_HISTORY_KEY);
            if (raw) {
              const parsed = JSON.parse(raw) as ChatTurn[];
              if (Array.isArray(parsed) && parsed.length > 0) {
                setMessages(parsed.slice(-16));
              }
            }
          }
        }
      } catch {
        // Non-blocking
      }
    })();
    return () => {
      active = false;
    };
  }, [open, messages.length]);

  useEffect(() => {
    try {
      if (messages.length > 0) {
        window.localStorage.setItem(
          LOCAL_HISTORY_KEY,
          JSON.stringify(messages.slice(-16).map((m) => ({ id: m.id, role: m.role, content: m.content })))
        );
      }
    } catch {
      // Ignore storage errors
    }
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Global keyboard shortcut Alt+K / Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const stopSpeaking = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.onended = null;
      audioElRef.current.onerror = null;
      audioElRef.current.pause();
      audioElRef.current.src = "";
      audioElRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  }, []);

  const speakMessage = useCallback(
    async (msgId: string, text: string, msgLocale?: string) => {
      stopSpeaking();
      setTtsNotice(null);
      setSpeakingId(msgId);
      const targetLocale = msgLocale || locale;
      const cleanSpeechText = stripMarkdownForSpeech(text);
      if (!cleanSpeechText) {
        setSpeakingId(null);
        return;
      }

      let serverAudioPayload: { audioBase64: string; mimeType: string } | null = null;
      try {
        const res = await fetch("/api/ai/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: cleanSpeechText,
            locale: targetLocale,
            speed: speechSpeed,
          }),
        });

        if (res.ok) {
          const data = (await res.json()) as {
            audioBase64?: string;
            mimeType?: string;
          };
          if (data.audioBase64) {
            serverAudioPayload = {
              audioBase64: data.audioBase64,
              mimeType: data.mimeType || "audio/wav",
            };
          }
        }
      } catch {
        // Fall through to browser speechSynthesis
      }

      if (serverAudioPayload) {
        try {
          const blob = base64ToBlob(
            serverAudioPayload.audioBase64,
            serverAudioPayload.mimeType
          );
          const objectUrl = URL.createObjectURL(blob);
          audioUrlRef.current = objectUrl;
          const audio = new Audio(objectUrl);
          audio.preload = "auto";
          audio.playbackRate = speechSpeed;
          audioElRef.current = audio;

          const cleanupAudio = () => {
            setSpeakingId(null);
            if (audioUrlRef.current === objectUrl) {
              URL.revokeObjectURL(objectUrl);
              audioUrlRef.current = null;
            }
          };

          audio.onended = cleanupAudio;
          audio.onerror = () => {
            cleanupAudio();
            setTtsNotice("Could not decode audio response. Please try again.");
          };

          await audio.play();
          return;
        } catch (playErr) {
          stopSpeaking();
          const errName = playErr instanceof Error ? playErr.name : "";
          if (errName === "NotAllowedError") {
            setTtsNotice(
              "Browser blocked automatic audio playback. Click Listen on the message to hear the reply."
            );
            return;
          }
          // Fall through to browser speechSynthesis on decode/codec issues
        }
      }

      // Graceful fallback to browser speechSynthesis if available
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const meta = getLanguageMeta(targetLocale);
        const voices = window.speechSynthesis.getVoices();
        const matchingVoice = voices.find((v) =>
          v.lang.toLowerCase().startsWith(meta.code.toLowerCase())
        );
        if (matchingVoice || meta.code === "en" || meta.code === "hi") {
          const utter = new SpeechSynthesisUtterance(cleanSpeechText);
          utter.lang = meta.bcp47;
          utter.rate = speechSpeed;
          if (matchingVoice) utter.voice = matchingVoice;
          utter.onend = () => setSpeakingId(null);
          utter.onerror = () => setSpeakingId(null);
          window.speechSynthesis.speak(utter);
          return;
        }
      }

      setSpeakingId(null);
      setTtsNotice(
        `Voice playback is unavailable for ${getLanguageMeta(targetLocale).name} right now. Text response is displayed above.`
      );
    },
    [locale, speechSpeed, stopSpeaking]
  );

  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || sending) return;

      setVoicePreview(null);
      setVoiceError(null);
      const userTurn: ChatTurn = {
        id: `u-${Date.now()}`,
        role: "user",
        content: trimmed,
        locale,
      };
      setMessages((prev) => [...prev, userTurn]);
      setInputText("");
      setSending(true);

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: trimmed,
            history: messages.slice(-8).map((m) => ({
              role: m.role,
              content: m.content,
            })),
            locale,
            previousInteractionId,
            currentRoute: pathname,
          }),
        });

        const data = (await res.json()) as {
          reply?: string;
          locale?: string;
          provider?: string;
          interactionId?: string;
          products?: ProductCardSummary[];
          artisans?: ArtisanSummary[];
          clientActions?: ClientUiAction[];
          draftListing?: ProductDraftPayload | null;
          error?: string;
          errorCode?: string;
        };

        if (!res.ok) {
          setMessages((prev) => [
            ...prev,
            {
              id: `a-err-${Date.now()}`,
              role: "assistant",
              content: data.error || t.errors.generic,
              error: true,
            },
          ]);
          return;
        }

        if (data.interactionId) {
          setPreviousInteractionId(data.interactionId);
        }

        const assistantTurn: ChatTurn = {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.reply || "",
          locale: data.locale || locale,
          provider: data.provider,
          products: data.products,
          artisans: data.artisans,
          clientActions: data.clientActions,
          draftListing: data.draftListing ?? null,
        };

        setMessages((prev) => [...prev, assistantTurn]);

        // Auto-execute non-sensitive navigation actions (e.g. open /cart, /wishlist, /products)
        for (const action of data.clientActions ?? []) {
          if (
            action.type === "navigate" &&
            !action.requiresConfirmation &&
            action.url
          ) {
            router.push(action.url);
          }
        }

        if (autoSpeak && assistantTurn.content) {
          void speakMessage(assistantTurn.id, assistantTurn.content, assistantTurn.locale);
        }
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-net-${Date.now()}`,
            role: "assistant",
            content: t.errors.network,
            error: true,
          },
        ]);
      } finally {
        setSending(false);
      }
    },
    [
      autoSpeak,
      locale,
      messages,
      pathname,
      previousInteractionId,
      router,
      sending,
      speakMessage,
      t.errors.generic,
      t.errors.network,
    ]
  );

  const submitAudioForTranscription = useCallback(
    async (blob: Blob, finalMime: string) => {
      if (blob.size < 256) {
        setVoiceError(
          "No clear audio captured. Tap the mic, speak for at least 1 second, then tap Stop."
        );
        return;
      }

      setTranscribing(true);
      try {
        const ext = getFileExtensionForMime(finalMime);
        const fd = new FormData();
        fd.append("audio", blob, `voice.${ext}`);
        fd.append("locale", locale);
        const res = await fetch("/api/ai/transcribe", {
          method: "POST",
          body: fd,
        });
        const data = (await res.json()) as {
          transcript?: string;
          detectedLocale?: string;
          error?: string;
        };
        if (!res.ok) {
          setVoiceError(
            data.error ||
              "Speech transcription failed. You can retry or type your message below."
          );
          return;
        }
        if (data.transcript) {
          setVoicePreview(data.transcript);
          if (data.detectedLocale && data.detectedLocale !== locale) {
            setLocale(data.detectedLocale);
          }
        } else {
          setVoiceError(
            "No speech detected. Speak close to your microphone and tap Retry."
          );
        }
      } catch {
        setVoiceError(
          "Network error during speech transcription. Please type or retry."
        );
      } finally {
        setTranscribing(false);
      }
    },
    [locale, setLocale]
  );

  const stopMicCapture = useCallback(() => {
    if (recordingTimerRef.current) {
      clearTimeout(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    const wavCtrl = wavControllerRef.current;
    if (wavCtrl) {
      wavControllerRef.current = null;
      streamRef.current = null;
      setIsRecording(false);
      void wavCtrl.stop().then((wavBlob) => {
        void submitAudioForTranscription(wavBlob, "audio/wav");
      });
      return;
    }

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.requestData();
      } catch {
        // Ignore if not supported mid-stop
      }
      recorder.stop();
      setIsRecording(false);
      return;
    }

    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setIsRecording(false);
  }, [submitAudioForTranscription]);

  const startVoiceInput = useCallback(async () => {
    setVoiceError(null);
    setVoicePreview(null);

    // If server STT is unavailable, try browser Web Speech API directly
    const useServerStt = status?.sttReady !== false;

    if (
      useServerStt &&
      typeof navigator !== "undefined" &&
      navigator.mediaDevices?.getUserMedia
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;

        // Prefer 16 kHz mono PCM WAV capture (universally compatible with Sarvam & Gemini STT)
        const wavCtrl = startBrowserWavCapture(stream);
        if (wavCtrl) {
          wavControllerRef.current = wavCtrl;
          setIsRecording(true);
          recordingTimerRef.current = setTimeout(() => {
            if (wavControllerRef.current === wavCtrl) {
              stopMicCapture();
            }
          }, 20000);
          return;
        }

        if (typeof MediaRecorder !== "undefined") {
          const preferredMime = pickBestRecorderMimeType();
          const recorder = preferredMime
            ? new MediaRecorder(stream, { mimeType: preferredMime })
            : new MediaRecorder(stream);
          audioChunksRef.current = [];

          recorder.ondataavailable = (ev) => {
            if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
          };

          recorder.onstop = async () => {
            if (recordingTimerRef.current) {
              clearTimeout(recordingTimerRef.current);
              recordingTimerRef.current = null;
            }
            stream.getTracks().forEach((tr) => tr.stop());
            if (streamRef.current === stream) {
              streamRef.current = null;
            }
            if (mediaRecorderRef.current === recorder) {
              mediaRecorderRef.current = null;
            }
            setIsRecording(false);

            const finalMime = recorder.mimeType || preferredMime || "audio/webm";
            const blob = new Blob(audioChunksRef.current, { type: finalMime });
            await submitAudioForTranscription(blob, finalMime);
          };

          mediaRecorderRef.current = recorder;
          recorder.start(250);
          setIsRecording(true);

          // Safety auto-stop after 20 seconds so mic never remains active indefinitely
          recordingTimerRef.current = setTimeout(() => {
            if (
              mediaRecorderRef.current === recorder &&
              recorder.state !== "inactive"
            ) {
              recorder.stop();
            }
          }, 20000);
          return;
        }
      } catch (err) {
        const name = err instanceof Error ? err.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setVoiceError(
            "Microphone permission was denied. Enable mic access in your browser site settings or type below."
          );
          return;
        }
        if (name === "NotFoundError") {
          setVoiceError(
            "No microphone detected on this device. Please type your request below."
          );
          return;
        }
      }
    }

    // Browser Web Speech fallback
    const SpeechCtor = getBrowserSpeechRecognitionCtor();
    if (!SpeechCtor) {
      setVoiceError(
        "Voice capture is not supported or configured in this browser. Please type your request below."
      );
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.lang = languageMeta.bcp47;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript?.trim() || "";
        if (transcript) {
          setVoicePreview(transcript);
        } else {
          setVoiceError("Did not catch any speech. Please retry.");
        }
      };
      recognition.onerror = (ev) => {
        setIsRecording(false);
        if (ev.error === "not-allowed") {
          setVoiceError("Microphone permission denied. Please enable mic access or type.");
        } else {
          setVoiceError(
            `Browser speech recognition failed (${ev.error || "unavailable"}). Please retry or type manually.`
          );
        }
      };
      recognition.onend = () => {
        setIsRecording(false);
        recognitionRef.current = null;
      };
      recognitionRef.current = recognition;
      recognition.start();
      setIsRecording(true);
    } catch {
      setVoiceError("Could not start microphone. Please type your message instead.");
    }
  }, [
    languageMeta.bcp47,
    status?.sttReady,
    stopMicCapture,
    submitAudioForTranscription,
  ]);

  const confirmAction = async (actionKey: string, action: ClientUiAction) => {
    if (action.type === "add_to_cart" && action.product) {
      await addToCart(
        {
          productId: action.product.productId,
          slug: action.product.slug,
          title: action.product.title,
          titleHi: action.product.titleHi,
          priceInr: action.product.priceInr,
          image: action.product.image,
          artisanName: action.product.artisanName,
          artisanSlug: action.product.artisanSlug,
          stockQuantity: action.product.stockQuantity,
        },
        action.product.quantity
      );
    } else if (action.type === "remove_from_cart" && action.productId) {
      await removeFromCart(action.productId);
    } else if (action.type === "fill_product_draft" && action.draft) {
      window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(action.draft));
      showToast("Draft saved to Seller Form for your review.", "success");
      router.push("/seller/products/new");
    } else if (action.type === "navigate" && action.url) {
      router.push(action.url);
    }
    setResolvedActions((prev) => ({ ...prev, [actionKey]: "confirmed" }));
  };

  const clearConversation = async () => {
    stopSpeaking();
    setMessages([]);
    setPreviousInteractionId(undefined);
    setVoicePreview(null);
    setVoiceError(null);
    try {
      window.localStorage.removeItem(LOCAL_HISTORY_KEY);
      await fetch("/api/ai/chat", { method: "DELETE" });
    } catch {
      // Ignore cleanup errors
    }
  };

  return (
    <>
      {/* Floating Assistant Trigger */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={t.a11y.openAssistant}
        aria-expanded={open}
        title="HASTKALA AI & Voice Assistant (Alt+K)"
        className="fixed bottom-5 end-5 z-50 inline-flex items-center gap-2 rounded-full bg-terracotta px-4 py-3 text-sm font-semibold text-white shadow-xl hover:bg-terracotta-dark focus:outline-none focus:ring-4 focus:ring-ochre/40 transition"
      >
        <Sparkles className="h-4 w-4 shrink-0" />
        <span className="hidden sm:inline">{t.assistant.title}</span>
      </button>

      {/* Assistant Drawer / Modal */}
      {open && (
        <aside
          role="dialog"
          aria-label={t.assistant.title}
          className="fixed bottom-20 end-4 z-50 flex flex-col w-[calc(100vw-2rem)] sm:w-[430px] max-h-[82vh] rounded-3xl border border-border-warm bg-surface text-espresso shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="bg-earthy text-cream px-4 py-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-ochre shrink-0" />
                <h2 className="font-serif text-lg font-bold truncate">
                  {t.assistant.title}
                </h2>
              </div>
              <p className="text-[11px] text-cream/75 truncate">
                {t.assistant.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <LanguageSelector variant="compact" />
              <button
                type="button"
                onClick={() => setShowCoverage((s) => !s)}
                aria-label="Language and voice coverage details"
                title="Language & Voice Coverage Matrix"
                className="p-1.5 rounded-full hover:bg-cream/15 text-cream"
              >
                <Info className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={clearConversation}
                aria-label={t.assistant.clear}
                title={t.assistant.clear}
                className="p-1.5 rounded-full hover:bg-cream/15 text-cream"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="p-1.5 rounded-full hover:bg-cream/15 text-cream"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Honest Configuration / Voice Settings Bar */}
          <div className="bg-cream-dark/70 border-b border-border-warm px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <label className="inline-flex items-center gap-1.5 text-earthy font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={autoSpeak}
                onChange={(e) => setAutoSpeak(e.target.checked)}
                className="accent-terracotta"
              />
              Auto-speak
            </label>

            <label className="inline-flex items-center gap-1.5 text-clay">
              Speed
              <select
                aria-label="Speech playback speed"
                value={speechSpeed}
                onChange={(e) => setSpeechSpeed(Number(e.target.value))}
                className="rounded-lg border border-border-warm bg-surface px-1.5 py-0.5 text-[11px] text-espresso"
              >
                <option value={0.8}>0.8×</option>
                <option value={1}>1.0×</option>
                <option value={1.2}>1.2×</option>
                <option value={1.4}>1.4×</option>
              </select>
            </label>

            <span className="text-[10px] text-clay">
              {languageMeta.nativeName} ({languageMeta.script})
            </span>
          </div>

          {status?.missingKeysNotice && (
            <div className="bg-amber-50 border-b border-amber-200 px-3.5 py-2 text-[11px] text-amber-900 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
              <span>{status.missingKeysNotice}</span>
            </div>
          )}

          {/* Coverage Matrix View OR Chat Body */}
          {showCoverage ? (
            <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-base font-bold text-earthy">
                  22 Indian Languages Coverage
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCoverage(false)}
                  className="text-terracotta font-semibold hover:underline"
                >
                  Back to Chat
                </button>
              </div>
              <p className="text-[11px] text-clay leading-relaxed">
                Status reflects actual configured providers (`GEMINI_API_KEY`{" "}
                {status?.providers.gemini ? "active" : "not set"},{" "}
                `SARVAM_API_KEY`{" "}
                {status?.providers.sarvam ? "active" : "not set"}). Low-resource languages gracefully fall back to text input and written responses.
              </p>
              <div className="space-y-1.5">
                {EIGHTH_SCHEDULE_LANGUAGES.map((l) => (
                  <div
                    key={l.code}
                    className="rounded-xl border border-border-warm bg-cream/50 p-2 text-[11px]"
                  >
                    <div className="flex items-center justify-between font-semibold text-earthy">
                      <span>
                        {l.name} ({l.nativeName})
                      </span>
                      <span className="text-[10px] text-clay">
                        {l.script}
                        {l.direction === "rtl" ? " · RTL" : ""}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-clay">
                      STT: {l.capabilities.speechRecognitionSarvam === "full" ? "Sarvam/Gemini" : l.capabilities.speechRecognitionGemini} · TTS:{" "}
                      {l.capabilities.speechSynthesisSarvam === "full" ? "Sarvam/Gemini" : l.capabilities.speechSynthesisGemini}
                    </p>
                    <p className="mt-0.5 text-[10px] text-earthy/80">
                      {l.capabilities.dialectNotes}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-cream/35">
              {messages.length === 0 && (
                <div className="rounded-2xl border border-border-warm bg-surface p-3.5 space-y-2 text-xs text-clay">
                  <p className="font-semibold text-earthy">
                    Namaste! Ask or speak in any Indian language:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "मुझे मिट्टी के हाथ से बने बर्तन दिखाओ।",
                      "Find gifts under 500 rupees.",
                      "Find artisans from Rajasthan.",
                      "Open my wishlist.",
                    ].map((sample) => (
                      <button
                        key={sample}
                        type="button"
                        onClick={() => void sendMessage(sample)}
                        className="rounded-full border border-border-warm bg-cream px-2.5 py-1 text-[11px] text-earthy hover:border-terracotta transition text-left"
                      >
                        {sample}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-2 ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "bg-terracotta text-white"
                        : msg.error
                        ? "bg-rose-50 border border-rose-200 text-rose-800"
                        : "bg-surface border border-border-warm text-espresso shadow-sm"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                    {msg.role === "assistant" && !msg.error && (
                      <div className="mt-2 pt-1.5 border-t border-border-warm/60 flex items-center justify-between gap-2 text-[10px] text-clay">
                        <button
                          type="button"
                          onClick={() =>
                            speakingId === msg.id
                              ? stopSpeaking()
                              : void speakMessage(msg.id, msg.content, msg.locale)
                          }
                          className="inline-flex items-center gap-1 font-semibold text-terracotta hover:underline"
                        >
                          {speakingId === msg.id ? (
                            <>
                              <Square className="h-3 w-3" />
                              {t.assistant.stopSpeaking}
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-3 w-3" />
                              {t.assistant.speak}
                            </>
                          )}
                        </button>
                        <span>hastkala</span>
                      </div>
                    )}
                  </div>

                  {/* Product results */}
                  {msg.products && msg.products.length > 0 && (
                    <div className="w-full space-y-1.5">
                      {msg.products.slice(0, 4).map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-border-warm bg-surface p-2 text-xs shadow-sm"
                        >
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/products/${p.slug}`}
                              onClick={() => setOpen(false)}
                              className="font-semibold text-earthy hover:text-terracotta line-clamp-1"
                            >
                              {p.title}
                            </Link>
                            <p className="text-[11px] text-clay truncate">
                              {formatINR(p.price_inr)} · {p.artisan_name}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void addToCart(
                                {
                                  productId: p.id,
                                  slug: p.slug,
                                  title: p.title,
                                  titleHi: p.title_hi,
                                  priceInr: p.price_inr,
                                  image: p.primary_image_url,
                                  artisanName: p.artisan_name,
                                  artisanSlug: p.artisan_slug,
                                  stockQuantity: p.stock_quantity,
                                },
                                1
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-full bg-earthy px-2.5 py-1 text-[10px] font-semibold text-cream hover:bg-terracotta transition shrink-0"
                          >
                            <ShoppingCart className="h-3 w-3" />
                            Add
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Artisan results */}
                  {msg.artisans && msg.artisans.length > 0 && (
                    <div className="w-full space-y-1.5">
                      {msg.artisans.slice(0, 3).map((a) => (
                        <Link
                          key={a.id}
                          href={`/artisans/${a.slug}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center justify-between gap-2 rounded-xl border border-border-warm bg-surface p-2 text-xs hover:border-terracotta transition"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-earthy flex items-center gap-1">
                              <Store className="h-3 w-3 text-terracotta shrink-0" />
                              <span className="truncate">{a.studio_name}</span>
                            </p>
                            <p className="text-[11px] text-clay truncate">
                              {a.craft_specialization} · {a.location_city},{" "}
                              {a.location_state}
                            </p>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 text-terracotta shrink-0" />
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Confirmation-gated actions */}
                  {(msg.clientActions ?? [])
                    .filter((a) => a.requiresConfirmation)
                    .map((action, idx) => {
                      const key = `${msg.id}-${idx}`;
                      const state = resolvedActions[key];
                      return (
                        <div
                          key={key}
                          className="w-full rounded-xl border border-ochre/50 bg-amber-50/70 p-2.5 text-xs space-y-2"
                        >
                          <p className="font-semibold text-earthy">
                            Confirm action: {action.label}
                          </p>
                          {state ? (
                            <p className="inline-flex items-center gap-1 text-[11px] font-medium text-sage">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {state === "confirmed" ? "Completed" : "Cancelled"}
                            </p>
                          ) : (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => void confirmAction(key, action)}
                                className="rounded-full bg-terracotta px-3 py-1 text-[11px] font-semibold text-white hover:bg-terracotta-dark"
                              >
                                {t.assistant.confirmAction}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setResolvedActions((prev) => ({
                                    ...prev,
                                    [key]: "cancelled",
                                  }))
                                }
                                className="rounded-full border border-border-warm bg-surface px-3 py-1 text-[11px] text-earthy"
                              >
                                {t.assistant.cancelAction}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              ))}

              {sending && (
                <div className="rounded-2xl border border-border-warm bg-surface px-3.5 py-2 text-xs text-clay inline-block">
                  Thinking...
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>
          )}

          {ttsNotice && (
            <div className="border-t border-amber-200 bg-amber-50 px-3.5 py-2 text-[11px] text-amber-900 flex items-center justify-between gap-2">
              <span>{ttsNotice}</span>
              <button
                type="button"
                onClick={() => setTtsNotice(null)}
                className="font-semibold underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Voice recording indicator, transcript preview & error fallback */}
          {(isRecording || transcribing || voicePreview !== null || voiceError) && (
            <div className="border-t border-border-warm bg-cream px-3.5 py-2.5 space-y-2 text-xs">
              {isRecording && (
                <div className="flex items-center justify-between text-rose-700 font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-600 animate-pulse" />
                    Microphone active ({languageMeta.nativeName}) — tap Stop when done
                  </span>
                  <button
                    type="button"
                    onClick={stopMicCapture}
                    className="rounded-full bg-rose-700 px-2.5 py-0.5 text-[11px] text-white"
                  >
                    {t.assistant.micStop}
                  </button>
                </div>
              )}

              {transcribing && (
                <p className="text-clay">Transcribing voice input...</p>
              )}

              {voiceError && (
                <div className="flex items-center justify-between gap-2 text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-2.5 py-1.5">
                  <span className="text-[11px]">{voiceError}</span>
                  <button
                    type="button"
                    onClick={() => void startVoiceInput()}
                    className="inline-flex items-center gap-1 font-semibold text-[11px] shrink-0 underline"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Retry
                  </button>
                </div>
              )}

              {voicePreview !== null && (
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-clay">
                    Voice transcript preview (edit before sending)
                  </label>
                  <textarea
                    rows={2}
                    value={voicePreview}
                    onChange={(e) => setVoicePreview(e.target.value)}
                    className="w-full rounded-xl border border-border-warm bg-surface px-2.5 py-1.5 text-xs text-espresso"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setVoicePreview(null)}
                      className="rounded-full border border-border-warm px-3 py-1 text-[11px] text-clay"
                    >
                      Discard
                    </button>
                    <button
                      type="button"
                      onClick={() => void sendMessage(voicePreview)}
                      className="rounded-full bg-terracotta px-3 py-1 text-[11px] font-semibold text-white"
                    >
                      Send Voice Query
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(inputText);
            }}
            className="border-t border-border-warm bg-surface p-2.5 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => (isRecording ? stopMicCapture() : void startVoiceInput())}
              aria-label={t.a11y.micButton}
              title={isRecording ? t.assistant.micStop : t.assistant.micStart}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition ${
                isRecording
                  ? "bg-rose-600 border-rose-600 text-white animate-pulse"
                  : "border-border-warm bg-cream text-earthy hover:border-terracotta hover:text-terracotta"
              }`}
            >
              {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={t.assistant.placeholder}
              aria-label={t.assistant.placeholder}
              className="flex-1 rounded-full border border-border-warm bg-cream/50 px-3.5 py-2 text-xs text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/50"
            />

            <button
              type="submit"
              disabled={sending || !inputText.trim()}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-terracotta text-white hover:bg-terracotta-dark disabled:opacity-40 transition"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
