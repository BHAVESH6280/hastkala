export function isCodEnabled(): boolean {
  const raw =
    process.env.COD_ENABLED ?? process.env.NEXT_PUBLIC_COD_ENABLED ?? "true";
  return raw.toLowerCase() === "true";
}
