import React from "react";

const STATUS_STYLES: Record<string, string> = {
  approved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  published: "bg-emerald-50 text-emerald-800 border-emerald-200",
  delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  paid: "bg-emerald-50 text-emerald-800 border-emerald-200",
  active: "bg-emerald-50 text-emerald-800 border-emerald-200",
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  placed: "bg-amber-50 text-amber-800 border-amber-200",
  confirmed: "bg-sky-50 text-sky-800 border-sky-200",
  packed: "bg-indigo-50 text-indigo-800 border-indigo-200",
  shipped: "bg-purple-50 text-purple-800 border-purple-200",
  flagged: "bg-orange-50 text-orange-800 border-orange-200",
  rejected: "bg-rose-50 text-rose-800 border-rose-200",
  suspended: "bg-rose-50 text-rose-800 border-rose-200",
  cancelled: "bg-rose-50 text-rose-800 border-rose-200",
  failed: "bg-rose-50 text-rose-800 border-rose-200",
  hidden: "bg-stone-100 text-stone-700 border-stone-300",
  inactive: "bg-stone-100 text-stone-700 border-stone-300",
};

export function StatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const key = status.toLowerCase();
  const classes =
    STATUS_STYLES[key] ?? "bg-cream-dark text-earthy border-border-warm";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${classes}`}
    >
      {label ?? status.replace(/_/g, " ")}
    </span>
  );
}
