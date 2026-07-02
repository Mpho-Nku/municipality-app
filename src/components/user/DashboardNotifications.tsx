"use client";
import { useState } from "react";
import Link from "next/link";
import { useAppDispatch } from "@/lib/store/hooks";
import { addToast } from "@/lib/store/uiSlice";

interface Notif {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  createdAt: string;
}

const TYPE_ICON: Record<string, string> = {
  status_update: "📋",
  comment: "💬",
  resident_update: "📝",
  reassignment_request: "🔀",
  escalation: "⏰",
  announcement: "📢",
};

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export function DashboardNotifications({ initial, unreadCount: initialUnread }: { initial: Notif[]; unreadCount: number }) {
  const dispatch = useAppDispatch();
  const [notifications, setNotifications] = useState(initial);
  const [unread, setUnread] = useState(initialUnread);
  const [marking, setMarking] = useState(false);

  async function markAllRead() {
    setMarking(true);
    const res = await fetch("/api/notifications", { method: "PATCH" });
    setMarking(false);
    if (res.ok) {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnread(0);
      dispatch(addToast({ message: "All notifications marked as read.", variant: "success" }));
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <h2 className="font-semibold text-gray-900 text-sm">Notifications</h2>
          {unread > 0 && (
            <span className="inline-flex items-center justify-center w-5 h-5 text-[10px] font-bold bg-blue-600 text-white rounded-full">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </div>
        {unread > 0 && (
          <button
            onClick={markAllRead}
            disabled={marking}
            className="text-xs text-blue-600 hover:text-blue-800 font-medium disabled:opacity-50 transition-colors"
          >
            {marking ? "Marking…" : "Mark all read"}
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="px-5 py-10 text-center">
          <p className="text-2xl mb-2">🔔</p>
          <p className="text-sm text-gray-400">No notifications yet.</p>
        </div>
      ) : (
        <ul className="divide-y divide-gray-50">
          {notifications.map((n) => {
            const icon = TYPE_ICON[n.type] ?? "🔔";
            const content = (
              <div className={`flex items-start gap-3 px-5 py-3.5 transition-colors ${n.read ? "opacity-60" : "bg-blue-50/40"} hover:bg-gray-50`}>
                <span className="text-lg shrink-0 mt-0.5">{icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />}
                    <p className="text-sm font-medium text-gray-900 truncate">{n.title}</p>
                    <span className="text-[10px] text-gray-400 shrink-0 ml-auto">{timeAgo(n.createdAt)}</span>
                  </div>
                  {n.body && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.body}</p>}
                </div>
              </div>
            );

            return (
              <li key={n.id}>
                {n.link ? (
                  <Link href={n.link} className="block">{content}</Link>
                ) : (
                  content
                )}
              </li>
            );
          })}
        </ul>
      )}

      {notifications.length > 0 && (
        <div className="px-5 py-3 border-t border-gray-100 bg-gray-50/50">
          <p className="text-xs text-gray-400 text-center">Showing your 5 most recent notifications</p>
        </div>
      )}
    </div>
  );
}
