import React from "react";
import { Star } from "lucide-react";

export function StarRating({
  rating,
  reviewCount,
  size = 15,
}: {
  rating: number;
  reviewCount?: number;
  size?: number;
}) {
  const rounded = Math.round(rating * 2) / 2;
  return (
    <div className="inline-flex items-center gap-1.5">
      <div
        className="flex items-center gap-0.5"
        aria-label={`Rated ${rating.toFixed(1)} out of 5`}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= Math.floor(rounded);
          const half = !filled && star - 0.5 === rounded;
          return (
            <Star
              key={star}
              size={size}
              className={
                filled || half
                  ? "fill-ochre text-ochre"
                  : "fill-transparent text-border-warm"
              }
            />
          );
        })}
      </div>
      {typeof reviewCount === "number" && (
        <span className="text-xs text-clay">
          {rating > 0 ? rating.toFixed(1) : "New"} ({reviewCount})
        </span>
      )}
    </div>
  );
}
