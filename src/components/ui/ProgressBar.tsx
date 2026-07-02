"use client";

interface Props {
  current: number;
  total: number;
  labels: string[];
}

export function ProgressBar({ current, total, labels }: Props) {
  const pct = Math.round((current / total) * 100);

  return (
    <div className="w-full" role="progressbar" aria-valuenow={current} aria-valuemin={1} aria-valuemax={total}>
      <div className="flex justify-between mb-1 text-xs text-gray-500">
        <span>{labels[current - 1]}</span>
        <span>Step {current} of {total}</span>
      </div>
      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-blue-600 rounded-full transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
