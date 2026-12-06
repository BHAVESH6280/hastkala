export type TextDirection = "ltr" | "rtl";

export type SupportTier = "full" | "partial" | "experimental" | "unavailable";

export interface IndianLanguageMeta {
  code: string;
  name: string;
  nativeName: string;
  script: string;
  direction: TextDirection;
  eighthSchedule: boolean;
  /** BCP-47 tag for browser Web Speech API / Intl formatting */
  bcp47: string;
  /** Sarvam AI language code when supported (e.g. hi-IN) */
  sarvamCode: string | null;
  /** Honest capability coverage matrix */
  capabilities: {
    uiLocalization: "full" | "core_with_english_fallback";
    aiTranslation: "supported_with_key";
    speechRecognitionGemini: SupportTier;
    speechRecognitionSarvam: SupportTier;
    speechRecognitionBrowser: "browser_dependent" | "rarely_supported";
    speechSynthesisGemini: SupportTier;
    speechSynthesisSarvam: SupportTier;
    speechSynthesisBrowser: "browser_dependent" | "rarely_supported";
    dialectNotes: string;
  };
}

export const EIGHTH_SCHEDULE_LANGUAGES: readonly IndianLanguageMeta[] = [
  {
    code: "en",
    name: "English",
    nativeName: "English",
    script: "Latin",
    direction: "ltr",
    eighthSchedule: false,
    bcp47: "en-IN",
    sarvamCode: "en-IN",
    capabilities: {
      uiLocalization: "full",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "full",
      speechRecognitionSarvam: "full",
      speechRecognitionBrowser: "browser_dependent",
      speechSynthesisGemini: "full",
      speechSynthesisSarvam: "full",
      speechSynthesisBrowser: "browser_dependent",
      dialectNotes: "Indian English accents supported across Gemini, Sarvam, and browser speech.",
    },
  },
  {
    code: "hi",
    name: "Hindi",
    nativeName: "हिन्दी",
    script: "Devanagari",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "hi-IN",
    sarvamCode: "hi-IN",
    capabilities: {
      uiLocalization: "full",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "full",
      speechRecognitionSarvam: "full",
      speechRecognitionBrowser: "browser_dependent",
      speechSynthesisGemini: "full",
      speechSynthesisSarvam: "full",
      speechSynthesisBrowser: "browser_dependent",
      dialectNotes: "Understands colloquial Hindi and common regional Hindi variations (Bhojpuri, Awadhi, Rajasthani, Haryanvi terms) in Gemini/Sarvam STT; output uses standard Devanagari Hindi.",
    },
  },
  {
    code: "as",
    name: "Assamese",
    nativeName: "অসমীয়া",
    script: "Bengali-Assamese",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "as-IN",
    sarvamCode: null,
    capabilities: {
      uiLocalization: "full",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "partial",
      speechRecognitionSarvam: "unavailable",
      speechRecognitionBrowser: "rarely_supported",
      speechSynthesisGemini: "experimental",
      speechSynthesisSarvam: "unavailable",
      speechSynthesisBrowser: "rarely_supported",
      dialectNotes: "Standard Assamese text & AI translation supported; speech accuracy is best-effort via Gemini.",
    },
  },
  {
    code: "bn",
    name: "Bengali",
    nativeName: "বাংলা",
    script: "Bengali",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "bn-IN",
    sarvamCode: "bn-IN",
    capabilities: {
      uiLocalization: "full",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "full",
      speechRecognitionSarvam: "full",
      speechRecognitionBrowser: "browser_dependent",
      speechSynthesisGemini: "full",
      speechSynthesisSarvam: "full",
      speechSynthesisBrowser: "browser_dependent",
      dialectNotes: "Standard West Bengal / Indian Bengali speech and text supported; regional Bengali terms understood in chat.",
    },
  },
  {
    code: "brx",
    name: "Bodo",
    nativeName: "बर'",
    script: "Devanagari",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "brx-IN",
    sarvamCode: null,
    capabilities: {
      uiLocalization: "core_with_english_fallback",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "experimental",
      speechRecognitionSarvam: "unavailable",
      speechRecognitionBrowser: "rarely_supported",
      speechSynthesisGemini: "unavailable",
      speechSynthesisSarvam: "unavailable",
      speechSynthesisBrowser: "rarely_supported",
      dialectNotes: "Low-resource language: core UI & AI text translation work best-effort; voice recognition/synthesis may not be available reliably, with text fallback.",
    },
  },
  {
    code: "doi",
    name: "Dogri",
    nativeName: "डोगरी",
    script: "Devanagari",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "doi-IN",
    sarvamCode: null,
    capabilities: {
      uiLocalization: "core_with_english_fallback",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "experimental",
      speechRecognitionSarvam: "unavailable",
      speechRecognitionBrowser: "rarely_supported",
      speechSynthesisGemini: "unavailable",
      speechSynthesisSarvam: "unavailable",
      speechSynthesisBrowser: "rarely_supported",
      dialectNotes: "Low-resource language: text/translation best-effort via Gemini; speech falls back to Hindi/text when voice synthesis is unavailable.",
    },
  },
  {
    code: "gu",
    name: "Gujarati",
    nativeName: "ગુજરાતી",
    script: "Gujarati",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "gu-IN",
    sarvamCode: "gu-IN",
    capabilities: {
      uiLocalization: "full",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "full",
      speechRecognitionSarvam: "full",
      speechRecognitionBrowser: "browser_dependent",
      speechSynthesisGemini: "full",
      speechSynthesisSarvam: "full",
      speechSynthesisBrowser: "browser_dependent",
      dialectNotes: "Gujarati speech & text supported including common Kutchi/Kathiyawadi craft vocabulary.",
    },
  },
  {
    code: "kn",
    name: "Kannada",
    nativeName: "ಕನ್ನಡ",
    script: "Kannada",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "kn-IN",
    sarvamCode: "kn-IN",
    capabilities: {
      uiLocalization: "full",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "full",
      speechRecognitionSarvam: "full",
      speechRecognitionBrowser: "browser_dependent",
      speechSynthesisGemini: "full",
      speechSynthesisSarvam: "full",
      speechSynthesisBrowser: "browser_dependent",
      dialectNotes: "Standard Kannada voice & text supported across Gemini and Sarvam.",
    },
  },
  {
    code: "ks",
    name: "Kashmiri",
    nativeName: "कॉशुर / کٲشُر",
    script: "Perso-Arabic / Devanagari",
    direction: "rtl",
    eighthSchedule: true,
    bcp47: "ks-IN",
    sarvamCode: null,
    capabilities: {
      uiLocalization: "core_with_english_fallback",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "experimental",
      speechRecognitionSarvam: "unavailable",
      speechRecognitionBrowser: "rarely_supported",
      speechSynthesisGemini: "unavailable",
      speechSynthesisSarvam: "unavailable",
      speechSynthesisBrowser: "rarely_supported",
      dialectNotes: "Low-resource language: AI text translation supported best-effort; dedicated speech synthesis is unavailable and falls back to written text.",
    },
  },
  {
    code: "kok",
    name: "Konkani",
    nativeName: "कोंकणी",
    script: "Devanagari",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "kok-IN",
    sarvamCode: null,
    capabilities: {
      uiLocalization: "core_with_english_fallback",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "partial",
      speechRecognitionSarvam: "unavailable",
      speechRecognitionBrowser: "rarely_supported",
      speechSynthesisGemini: "experimental",
      speechSynthesisSarvam: "unavailable",
      speechSynthesisBrowser: "rarely_supported",
      dialectNotes: "Devanagari Konkani text & AI translation supported; voice input/output is best-effort.",
    },
  },
  {
    code: "mai",
    name: "Maithili",
    nativeName: "मैथिली",
    script: "Devanagari",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "mai-IN",
    sarvamCode: null,
    capabilities: {
      uiLocalization: "core_with_english_fallback",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "partial",
      speechRecognitionSarvam: "unavailable",
      speechRecognitionBrowser: "rarely_supported",
      speechSynthesisGemini: "experimental",
      speechSynthesisSarvam: "unavailable",
      speechSynthesisBrowser: "rarely_supported",
      dialectNotes: "Maithili text & Madhubani/Mithila craft terminology well handled in Gemini text/translation; voice synthesis is best-effort.",
    },
  },
  {
    code: "ml",
    name: "Malayalam",
    nativeName: "മലയാളം",
    script: "Malayalam",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "ml-IN",
    sarvamCode: "ml-IN",
    capabilities: {
      uiLocalization: "full",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "full",
      speechRecognitionSarvam: "full",
      speechRecognitionBrowser: "browser_dependent",
      speechSynthesisGemini: "full",
      speechSynthesisSarvam: "full",
      speechSynthesisBrowser: "browser_dependent",
      dialectNotes: "Standard Malayalam voice & text supported across Gemini and Sarvam.",
    },
  },
  {
    code: "mni",
    name: "Manipuri",
    nativeName: "মৈতৈলোন্",
    script: "Bengali / Meitei Mayek",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "mni-IN",
    sarvamCode: null,
    capabilities: {
      uiLocalization: "core_with_english_fallback",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "experimental",
      speechRecognitionSarvam: "unavailable",
      speechRecognitionBrowser: "rarely_supported",
      speechSynthesisGemini: "unavailable",
      speechSynthesisSarvam: "unavailable",
      speechSynthesisBrowser: "rarely_supported",
      dialectNotes: "Low-resource language: text & translation best-effort; voice synthesis unavailable (falls back to text).",
    },
  },
  {
    code: "mr",
    name: "Marathi",
    nativeName: "मराठी",
    script: "Devanagari",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "mr-IN",
    sarvamCode: "mr-IN",
    capabilities: {
      uiLocalization: "full",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "full",
      speechRecognitionSarvam: "full",
      speechRecognitionBrowser: "browser_dependent",
      speechSynthesisGemini: "full",
      speechSynthesisSarvam: "full",
      speechSynthesisBrowser: "browser_dependent",
      dialectNotes: "Standard Marathi speech and text supported; understands regional terms (Malvani/Vidarbha/Kolhapuri craft contexts).",
    },
  },
  {
    code: "ne",
    name: "Nepali",
    nativeName: "नेपाली",
    script: "Devanagari",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "ne-NP",
    sarvamCode: null,
    capabilities: {
      uiLocalization: "core_with_english_fallback",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "partial",
      speechRecognitionSarvam: "unavailable",
      speechRecognitionBrowser: "browser_dependent",
      speechSynthesisGemini: "partial",
      speechSynthesisSarvam: "unavailable",
      speechSynthesisBrowser: "browser_dependent",
      dialectNotes: "Nepali text & translation supported via Gemini; STT/TTS best-effort.",
    },
  },
  {
    code: "or",
    name: "Odia",
    nativeName: "ଓଡ଼ିଆ",
    script: "Odia",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "or-IN",
    sarvamCode: "od-IN",
    capabilities: {
      uiLocalization: "full",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "partial",
      speechRecognitionSarvam: "full",
      speechRecognitionBrowser: "rarely_supported",
      speechSynthesisGemini: "partial",
      speechSynthesisSarvam: "full",
      speechSynthesisBrowser: "rarely_supported",
      dialectNotes: "Full Odia voice support when SARVAM_API_KEY is configured; text & translation supported via Gemini.",
    },
  },
  {
    code: "pa",
    name: "Punjabi",
    nativeName: "ਪੰਜਾਬੀ",
    script: "Gurmukhi",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "pa-IN",
    sarvamCode: "pa-IN",
    capabilities: {
      uiLocalization: "full",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "full",
      speechRecognitionSarvam: "full",
      speechRecognitionBrowser: "browser_dependent",
      speechSynthesisGemini: "full",
      speechSynthesisSarvam: "full",
      speechSynthesisBrowser: "browser_dependent",
      dialectNotes: "Gurmukhi Punjabi speech and text supported across Gemini and Sarvam.",
    },
  },
  {
    code: "sa",
    name: "Sanskrit",
    nativeName: "संस्कृतम्",
    script: "Devanagari",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "sa-IN",
    sarvamCode: null,
    capabilities: {
      uiLocalization: "core_with_english_fallback",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "partial",
      speechRecognitionSarvam: "unavailable",
      speechRecognitionBrowser: "rarely_supported",
      speechSynthesisGemini: "experimental",
      speechSynthesisSarvam: "unavailable",
      speechSynthesisBrowser: "rarely_supported",
      dialectNotes: "Classical Sanskrit text & translation supported via Gemini; speech synthesis is experimental.",
    },
  },
  {
    code: "sat",
    name: "Santali",
    nativeName: "ᱥᱟᱱᱛᱟᱲᱤ",
    script: "Ol Chiki",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "sat-IN",
    sarvamCode: null,
    capabilities: {
      uiLocalization: "core_with_english_fallback",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "experimental",
      speechRecognitionSarvam: "unavailable",
      speechRecognitionBrowser: "rarely_supported",
      speechSynthesisGemini: "unavailable",
      speechSynthesisSarvam: "unavailable",
      speechSynthesisBrowser: "rarely_supported",
      dialectNotes: "Low-resource language: Ol Chiki script UI & best-effort AI translation; voice recognition/synthesis unavailable reliably (falls back to text).",
    },
  },
  {
    code: "sd",
    name: "Sindhi",
    nativeName: "سنڌي / सिन्धी",
    script: "Perso-Arabic / Devanagari",
    direction: "rtl",
    eighthSchedule: true,
    bcp47: "sd-IN",
    sarvamCode: null,
    capabilities: {
      uiLocalization: "core_with_english_fallback",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "experimental",
      speechRecognitionSarvam: "unavailable",
      speechRecognitionBrowser: "rarely_supported",
      speechSynthesisGemini: "unavailable",
      speechSynthesisSarvam: "unavailable",
      speechSynthesisBrowser: "rarely_supported",
      dialectNotes: "Low-resource language: RTL Perso-Arabic script UI & best-effort AI translation; voice falls back to text.",
    },
  },
  {
    code: "ta",
    name: "Tamil",
    nativeName: "தமிழ்",
    script: "Tamil",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "ta-IN",
    sarvamCode: "ta-IN",
    capabilities: {
      uiLocalization: "full",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "full",
      speechRecognitionSarvam: "full",
      speechRecognitionBrowser: "browser_dependent",
      speechSynthesisGemini: "full",
      speechSynthesisSarvam: "full",
      speechSynthesisBrowser: "browser_dependent",
      dialectNotes: "Colloquial spoken Tamil and standard Tamil supported across Gemini and Sarvam.",
    },
  },
  {
    code: "te",
    name: "Telugu",
    nativeName: "తెలుగు",
    script: "Telugu",
    direction: "ltr",
    eighthSchedule: true,
    bcp47: "te-IN",
    sarvamCode: "te-IN",
    capabilities: {
      uiLocalization: "full",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "full",
      speechRecognitionSarvam: "full",
      speechRecognitionBrowser: "browser_dependent",
      speechSynthesisGemini: "full",
      speechSynthesisSarvam: "full",
      speechSynthesisBrowser: "browser_dependent",
      dialectNotes: "Standard & regional Telangana/Andhra Telugu supported across Gemini and Sarvam.",
    },
  },
  {
    code: "ur",
    name: "Urdu",
    nativeName: "اردو",
    script: "Perso-Arabic (Nastaliq)",
    direction: "rtl",
    eighthSchedule: true,
    bcp47: "ur-IN",
    sarvamCode: null,
    capabilities: {
      uiLocalization: "full",
      aiTranslation: "supported_with_key",
      speechRecognitionGemini: "full",
      speechRecognitionSarvam: "unavailable",
      speechRecognitionBrowser: "browser_dependent",
      speechSynthesisGemini: "full",
      speechSynthesisSarvam: "unavailable",
      speechSynthesisBrowser: "browser_dependent",
      dialectNotes: "Full RTL UI layout, Urdu Nastaliq text, and Gemini speech recognition/synthesis.",
    },
  },
] as const;

export const SUPPORTED_LANGUAGE_MAP = new Map<string, IndianLanguageMeta>(
  EIGHTH_SCHEDULE_LANGUAGES.map((lang) => [lang.code, lang])
);

/**
 * Extensible regional dialect registry (maps regional dialect tags to base Eighth Schedule languages
 * so dialect preferences resolve UI dictionaries cleanly while preserving dialect hints for AI STT/Chat).
 */
export const REGIONAL_DIALECT_FALLBACKS: Record<string, string> = {
  "hi-bho": "hi", // Bhojpuri
  "hi-raj": "hi", // Rajasthani / Marwari
  "hi-bgc": "hi", // Haryanvi
  "hi-awa": "hi", // Awadhi
  "gu-kfr": "gu", // Kutchi
};

export function isValidLocaleCode(code: string | null | undefined): boolean {
  if (!code) return false;
  const trimmed = code.trim();
  return (
    SUPPORTED_LANGUAGE_MAP.has(trimmed) ||
    Object.prototype.hasOwnProperty.call(REGIONAL_DIALECT_FALLBACKS, trimmed) ||
    /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(trimmed)
  );
}

export function getLanguageMeta(code: string | null | undefined): IndianLanguageMeta {
  if (!code) return EIGHTH_SCHEDULE_LANGUAGES[0];
  const exact = SUPPORTED_LANGUAGE_MAP.get(code);
  if (exact) return exact;
  const mappedBase = REGIONAL_DIALECT_FALLBACKS[code] ?? code.split("-")[0];
  return SUPPORTED_LANGUAGE_MAP.get(mappedBase) ?? EIGHTH_SCHEDULE_LANGUAGES[0];
}
