export function slugify(input: string, addSuffix = false): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  if (!addSuffix) return base || "item";
  const rand = Math.random().toString(36).slice(2, 6);
  return `${base || "item"}-${rand}`;
}
