import type { StatusUpdateEntry } from "@/types";
import { StatusBadge } from "@/components/ui/Badge";

interface Props {
  updates: StatusUpdateEntry[];
}

export function StatusTimeline({ updates }: Props) {
  if (updates.length === 0) {
    return <p className="text-sm text-gray-500">No updates yet.</p>;
  }

  return (
    <ol className="relative border-l border-gray-200 ml-3" aria-label="Status timeline">
      {updates.map((u, i) => (
        <li key={u.id} className="mb-6 ml-6 last:mb-0">
          <span
            className={`absolute -left-3 flex items-center justify-center w-6 h-6 rounded-full ring-4 ring-white ${i === updates.length - 1 ? "bg-blue-600" : "bg-gray-300"}`}
            aria-hidden="true"
          />
          <div className="flex items-center gap-2 mb-1">
            <StatusBadge status={u.status} />
            <time className="text-xs text-gray-400">
              {new Date(u.createdAt).toLocaleString()}
            </time>
          </div>
          {u.note && <p className="text-sm text-gray-700">{u.note}</p>}
        </li>
      ))}
    </ol>
  );
}
