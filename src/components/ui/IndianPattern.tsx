import React from "react";

export function HeritageDivider({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex items-center justify-center gap-4 my-6 ${className}`}
      aria-hidden="true"
    >
      <span className="h-px flex-1 bg-border-warm" />
      <svg
        width="32"
        height="18"
        viewBox="0 0 32 18"
        fill="none"
        className="text-terracotta shrink-0"
      >
        <path
          d="M16 1C18.5 5 22 7 27 9C22 11 18.5 13 16 17C13.5 13 10 11 5 9C10 7 13.5 5 16 1Z"
          stroke="currentColor"
          strokeWidth="1.2"
          fill="currentColor"
          fillOpacity="0.12"
        />
        <circle cx="16" cy="9" r="2" fill="currentColor" />
      </svg>
      <span className="h-px flex-1 bg-border-warm" />
    </div>
  );
}

export function BlockPrintBorder({ className = "" }: { className?: string }) {
  return (
    <div
      className={`h-2 w-full opacity-60 ${className}`}
      aria-hidden="true"
      style={{
        backgroundImage: `repeating-linear-gradient(90deg, #c2593f 0 6px, transparent 6px 10px, #c6923a 10px 14px, transparent 14px 18px)`,
      }}
    />
  );
}
