"use client";

import { Star } from "lucide-react";
import { THRIFT_RATINGS, averageRating, type ThriftRatings } from "@/lib/thriftApi";

function Stars({ value }: { value: number }) {
  return (
    <span className="flex gap-0.5" aria-hidden>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`h-4 w-4 ${n <= Math.round(value) ? "fill-current text-moss" : "text-line"}`} strokeWidth={1.4} />
      ))}
    </span>
  );
}

/** The seller's own rating of a piece, shown to buyers. */
export function RatingNote({ ratings }: { ratings: ThriftRatings }) {
  return (
    <div className="mt-2 text-[13.5px] text-ink-2">
      <p className="flex items-center gap-2">
        <Stars value={averageRating(ratings)} />
        <span>
          {averageRating(ratings).toFixed(1)} of 5<span className="sr-only">, rated by the seller</span>
        </span>
      </p>
      <p className="mt-1">
        Seller’s rating: {THRIFT_RATINGS.map(({ key, label }) => `${label.toLowerCase()} ${ratings[key]}`).join(", ")}
      </p>
    </div>
  );
}

/** Rates fabric, colour and stitching from 1 to 5. */
export function RatingFields({ value, onChange }: { value: ThriftRatings; onChange: (value: ThriftRatings) => void }) {
  return (
    <fieldset>
      <legend className="mb-1 text-[14px] text-ink-2">Rate its condition (1 worn, 5 like new)</legend>
      <div className="divide-y divide-line border-y border-line">
        {THRIFT_RATINGS.map(({ key, label }) => (
          <div key={key} role="radiogroup" aria-label={label} className="flex items-center justify-between py-1">
            <span className="text-[15px] text-ink">{label}</span>
            <span className="flex">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="flex h-10 w-9 cursor-pointer items-center justify-center rounded-lg has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-moss">
                  <input
                    type="radio"
                    name={`rating-${key}`}
                    aria-label={`${label} ${n} of 5`}
                    checked={value[key] === n}
                    onChange={() => onChange({ ...value, [key]: n })}
                    className="sr-only"
                  />
                  <Star
                    className={`h-5 w-5 transition-colors ${n <= value[key] ? "fill-current text-moss" : "text-ink-3"}`}
                    strokeWidth={1.4}
                    aria-hidden
                  />
                </label>
              ))}
            </span>
          </div>
        ))}
      </div>
    </fieldset>
  );
}
