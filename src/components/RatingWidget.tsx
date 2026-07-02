"use client";
import { useState } from "react";
import { useAppDispatch } from "@/lib/store/hooks";
import { addToast } from "@/lib/store/uiSlice";

const LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
const COLORS = ["", "text-red-500", "text-amber-500", "text-yellow-500", "text-blue-500", "text-green-500"];
const FILL_COLORS = ["", "fill-red-400", "fill-amber-400", "fill-yellow-400", "fill-blue-400", "fill-green-400"];

function Star({ filled, color, size = 32 }: { filled: boolean; color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={`transition-transform ${filled ? "scale-110" : "scale-100"}`}>
      <path
        d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
        className={filled ? color : "fill-gray-200"}
        stroke="none"
      />
    </svg>
  );
}

interface Props {
  referenceNumber: string;
  existingRating?: number | null;
  existingComment?: string | null;
  existingRatedAt?: string | null;
}

export function RatingWidget({ referenceNumber, existingRating, existingComment, existingRatedAt }: Props) {
  const dispatch = useAppDispatch();
  const [hover, setHover] = useState(0);
  const [selected, setSelected] = useState(existingRating ?? 0);
  const [comment, setComment] = useState(existingComment ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(!!existingRatedAt);

  const display = hover || selected;

  async function handleSubmit() {
    if (!selected) return;
    setSubmitting(true);

    const res = await fetch(`/api/reports/${referenceNumber}/rate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating: selected, ratingComment: comment.trim() || undefined }),
    });

    setSubmitting(false);

    if (res.ok) {
      setSubmitted(true);
      dispatch(addToast({ message: "Thank you for your feedback!", variant: "success" }));
    } else {
      const data = await res.json().catch(() => ({}));
      dispatch(addToast({ message: data.error ?? "Failed to submit rating.", variant: "error" }));
    }
  }

  if (submitted) {
    return (
      <div className="text-center py-2">
        <div className="flex justify-center gap-1 mb-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <Star key={i} filled={i <= selected} color={FILL_COLORS[selected]} size={24} />
          ))}
        </div>
        <p className={`font-semibold text-sm ${COLORS[selected]}`}>{LABELS[selected]}</p>
        {comment && <p className="text-xs text-gray-500 mt-1 italic">"{comment}"</p>}
        <p className="text-xs text-gray-400 mt-2">
          {existingRatedAt
            ? `Rated on ${new Date(existingRatedAt).toLocaleDateString()}`
            : "Rating submitted — thank you!"}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center gap-2">
        <div
          className="flex gap-1"
          onMouseLeave={() => setHover(0)}
        >
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => setSelected(i)}
              onMouseEnter={() => setHover(i)}
              className="focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
              aria-label={`Rate ${i} star${i !== 1 ? "s" : ""}`}
            >
              <Star filled={i <= display} color={FILL_COLORS[display || selected || 3]} />
            </button>
          ))}
        </div>

        {display > 0 && (
          <p className={`text-sm font-semibold transition-colors ${COLORS[display]}`}>
            {LABELS[display]}
          </p>
        )}
      </div>

      {selected > 0 && (
        <div className="space-y-3">
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Tell us more (optional) — what went well or could be improved?"
            rows={3}
            maxLength={500}
            className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-600 placeholder:text-gray-400"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400">{comment.length}/500</span>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="px-5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-40"
            >
              {submitting ? "Submitting…" : "Submit rating"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Read-only display for admin/staff
export function RatingDisplay({ rating, comment, ratedAt }: { rating: number; comment?: string | null; ratedAt?: string | null }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} filled={i <= rating} color={FILL_COLORS[rating]} size={18} />
        ))}
      </div>
      <div className="min-w-0">
        <p className={`text-sm font-semibold ${COLORS[rating]}`}>{LABELS[rating]}</p>
        {comment && <p className="text-xs text-gray-600 mt-0.5 italic">"{comment}"</p>}
        {ratedAt && (
          <p className="text-xs text-gray-400 mt-0.5">
            {new Date(ratedAt).toLocaleDateString(undefined, { dateStyle: "medium" })}
          </p>
        )}
      </div>
    </div>
  );
}
