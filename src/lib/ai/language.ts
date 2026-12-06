import { getLanguageMeta, SUPPORTED_LANGUAGE_MAP } from "@/lib/i18n/languages";

const SCRIPT_DETECTORS: Array<{ pattern: RegExp; locale: string }> = [
  { pattern: /[\u1C50-\u1C7F]/, locale: "sat" }, // Ol Chiki (Santali)
  { pattern: /[\uABC0-\uABFF]/, locale: "mni" }, // Meitei Mayek (Manipuri)
  { pattern: /[\u0B80-\u0BFF]/, locale: "ta" }, // Tamil
  { pattern: /[\u0C00-\u0C7F]/, locale: "te" }, // Telugu
  { pattern: /[\u0C80-\u0CFF]/, locale: "kn" }, // Kannada
  { pattern: /[\u0D00-\u0D7F]/, locale: "ml" }, // Malayalam
  { pattern: /[\u0A80-\u0AFF]/, locale: "gu" }, // Gujarati
  { pattern: /[\u0A00-\u0A7F]/, locale: "pa" }, // Gurmukhi (Punjabi)
  { pattern: /[\u0B00-\u0B7F]/, locale: "or" }, // Odia
  { pattern: /[\u0600-\u06FF]/, locale: "ur" }, // Perso-Arabic (Urdu / Kashmiri / Sindhi)
  { pattern: /[\u0980-\u09FF]/, locale: "bn" }, // Bengali-Assamese
  { pattern: /[\u0900-\u097F]/, locale: "hi" }, // Devanagari (Hindi / Marathi / Nepali / Konkani / Maithili / Sanskrit / Dogri / Bodo)
];

/**
 * Deterministic Unicode script detection for instant zero-latency routing and fallback.
 * Preserves the caller's `hintLocale` when scripts are shared (e.g. Devanagari `mr` vs `hi`,
 * Bengali-Assamese `as` vs `bn`, Perso-Arabic `ks`/`sd` vs `ur`).
 */
export function detectScriptLocale(
  text: string,
  hintLocale = "en"
): { locale: string; confidence: "high" | "medium" | "fallback"; method: string } {
  const cleaned = text.trim();
  if (!cleaned) {
    return { locale: getLanguageMeta(hintLocale).code, confidence: "fallback", method: "empty_hint" };
  }

  const hintMeta = getLanguageMeta(hintLocale);

  // Check Bengali-Assamese characters unique to Assamese (ৰ U+09F0, ৱ U+09F1)
  if (/[\u09F0\u09F1]/.test(cleaned)) {
    return { locale: "as", confidence: "high", method: "unicode_assamese_marker" };
  }

  // Marathi-specific Devanagari marker (ळ U+0933) when user didn't hint Konkani/Sanskrit
  if (/\u0933/.test(cleaned) && !["kok", "sa"].includes(hintMeta.code)) {
    return { locale: "mr", confidence: "medium", method: "unicode_devanagari_la" };
  }

  for (const rule of SCRIPT_DETECTORS) {
    if (rule.pattern.test(cleaned)) {
      // Respect shared-script hint if compatible
      if (
        (rule.locale === "hi" &&
          ["hi", "mr", "ne", "kok", "mai", "sa", "doi", "brx"].includes(hintMeta.code)) ||
        (rule.locale === "bn" && ["bn", "as", "mni"].includes(hintMeta.code)) ||
        (rule.locale === "ur" && ["ur", "ks", "sd"].includes(hintMeta.code))
      ) {
        return { locale: hintMeta.code, confidence: "high", method: "unicode_script_with_hint" };
      }
      return { locale: rule.locale, confidence: "high", method: "unicode_script" };
    }
  }

  if (/^[a-zA-Z0-9\s.,?!'"₹$%&()\-:/]+$/.test(cleaned)) {
    return {
      locale: SUPPORTED_LANGUAGE_MAP.has(hintMeta.code) ? hintMeta.code : "en",
      confidence: hintMeta.code === "en" ? "high" : "medium",
      method: "latin_with_hint",
    };
  }

  return { locale: hintMeta.code, confidence: "fallback", method: "hint_fallback" };
}
