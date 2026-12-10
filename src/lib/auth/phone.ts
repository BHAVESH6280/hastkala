/**
 * Shared phone normalization helpers for HASTKALA mobile authentication.
 */

export function normalizeIndianE164(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, "").trim();
  if (!cleaned) return "";
  if (cleaned.startsWith("+")) return cleaned;
  if (/^0[6-9]\d{9}$/.test(cleaned)) return `+91${cleaned.slice(1)}`;
  if (/^[6-9]\d{9}$/.test(cleaned)) return `+91${cleaned}`;
  if (/^91[6-9]\d{9}$/.test(cleaned)) return `+${cleaned}`;
  if (/^\d{10,15}$/.test(cleaned)) return `+${cleaned}`;
  return cleaned;
}

export function isValidE164(phone: string): boolean {
  return /^\+[1-9]\d{9,14}$/.test(phone);
}

export function toInternalMobileEmail(e164Phone: string): string {
  const digits = e164Phone.replace(/\D/g, "");
  return `m.${digits}@mobile.hastkala.in`;
}
