"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import { fetchActivity } from "@/lib/store/activitySlice";

const TYPE_CONFIG = {
  new_report: { icon: "📋", color: "bg-blue-100 text-blue-700", label: "New report" },
  status_change: { icon: "🔄", color: "bg-purple-100 text-purple-700", label: "Status update" },
  assignment: { icon: "👤", color: "bg-amber-100 text-amber-700", label: "Assignment" },
};

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

interface Props {
  linkPrefix?: "/admin/report" | "/staff/report";
  limit?: number;
}

export function ActivityFeed({ linkPrefix = "/admin/report", limit = 15 }: Props) {
  const dispatch = useAppDispatch();
  const { feed, loading, error } = useAppSelector((s) => s.activity);

  useEffect(() => {
    dispatch(fetchActivity());
    const id = setInterval(() => dispatch(fetchActivity()), 60_000);
    return () => clearInterval(id);
  }, [dispatch]);

  if (loading && feed.length === 0) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-14 bg-gray-100 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) {
    return <p className="text-sm text-red-500">{error}</p>;
  }

  if (feed.length === 0) {
    return <p className="text-sm text-gray-400 text-center py-6">No activity yet.</p>;
  }

  return (
    <div className="divide-y divide-gray-50">
      {feed.slice(0, limit).map((event) => {
        const config = TYPE_CONFIG[event.type];
        return (
          <Link
            key={event.id}
            href={`${linkPrefix}/${event.reportReference}`}
            className="flex items-start gap-3 px-1 py-3 hover:bg-gray-50 rounded-xl transition-colors group"
          >
            <span className={`mt-0.5 text-sm px-1.5 py-1 rounded-lg shrink-0 ${config.color}`}>
              {config.icon}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium text-gray-900 leading-snug">
                  {event.description}
                </p>
                <span className="text-[11px] text-gray-400 shrink-0 mt-0.5">{timeAgo(event.createdAt)}</span>
              </div>
              <p className="text-xs text-gray-500 truncate mt-0.5">
                <span className="font-mono">{event.reportReference}</span>
                {" · "}
                {event.reportAddress}
                {event.actor && <span className="text-gray-400"> · by {event.actor}</span>}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
