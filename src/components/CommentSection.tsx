"use client";
import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { useAppDispatch } from "@/lib/store/hooks";
import { addToast } from "@/lib/store/uiSlice";

interface CommentUser {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  role: string;
}

interface Comment {
  id: string;
  body: string;
  type: "comment" | "escalation" | "reassignment_request";
  createdAt: string;
  user: CommentUser | null;
}

interface Props {
  referenceNumber: string;
  currentUserId?: string;
  currentUserRole?: string;
}

const TYPE_CONFIG = {
  comment: { icon: "💬", label: "Comment", border: "border-gray-100", bg: "" },
  escalation: { icon: "⏰", label: "Auto-escalation", border: "border-amber-200", bg: "bg-amber-50" },
  reassignment_request: { icon: "🔀", label: "Re-assignment requested", border: "border-red-200", bg: "bg-red-50" },
};

function isResidentComment(c: Comment) {
  return c.type === "comment" && c.user?.role === "user";
}

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(date).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function CommentSection({ referenceNumber, currentUserId, currentUserRole }: Props) {
  const isResidentView = !currentUserRole || currentUserRole === "user";
  const dispatch = useAppDispatch();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState("");
  const [type, setType] = useState<"comment" | "reassignment_request">("comment");
  const [submitting, setSubmitting] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const canComment = !!currentUserId;
  const canRequestReassign = currentUserRole === "staff" || currentUserRole === "admin";

  useEffect(() => {
    fetch(`/api/reports/${referenceNumber}/comments`)
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data)) setComments(data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [referenceNumber]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setSubmitting(true);

    const res = await fetch(`/api/reports/${referenceNumber}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: body.trim(), type }),
    });

    setSubmitting(false);

    if (res.ok) {
      const newComment = await res.json();
      setComments((prev) => [...prev, newComment]);
      setBody("");
      setType("comment");
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
      dispatch(addToast({
        message: type === "reassignment_request" ? "Re-assignment request sent to admin." : "Comment added.",
        variant: "success",
      }));
    } else {
      dispatch(addToast({ message: "Failed to post comment.", variant: "error" }));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Comment list */}
      <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
        {loading ? (
          <div className="space-y-2">
            {[1, 2].map((i) => <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />)}
          </div>
        ) : comments.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">No comments yet.</p>
        ) : (
          comments.map((c) => {
            const cfg = TYPE_CONFIG[c.type];
            const residentUpdate = isResidentComment(c);
            const isStaffComment = !residentUpdate && c.type === "comment" && c.user?.role !== "user";

            // In resident view: show staff/admin comments as generic "Municipality staff"
            const displayName = isResidentView && isStaffComment
              ? "Municipality staff"
              : c.type === "escalation"
              ? "System"
              : (c.user?.name ?? c.user?.email ?? "Unknown");

            return (
              <div key={c.id} className={`rounded-xl border p-3 ${residentUpdate ? "border-purple-200 bg-purple-50/40" : cfg.border + " " + cfg.bg}`}>
                <div className="flex items-start gap-2.5">
                  {c.type === "escalation" ? (
                    <span className="text-lg shrink-0 mt-0.5">{cfg.icon}</span>
                  ) : isResidentView && isStaffComment ? (
                    // Generic municipality avatar for resident view
                    <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 shrink-0 mt-0.5">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                        <polyline points="9 22 9 12 15 12 15 22" />
                      </svg>
                    </div>
                  ) : c.user?.image ? (
                    <Image src={c.user.image} alt="" width={28} height={28} className="rounded-full shrink-0 mt-0.5" />
                  ) : (
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${residentUpdate ? "bg-purple-100 text-purple-700" : "bg-gray-200 text-gray-600"}`}>
                      {(c.user?.name ?? c.user?.email ?? "?")[0].toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      {residentUpdate && (
                        <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-700">
                          Your update
                        </span>
                      )}
                      {!isResidentView && !residentUpdate && c.type !== "comment" && (
                        <span className={`text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full ${
                          c.type === "escalation" ? "bg-amber-200 text-amber-800" : "bg-red-200 text-red-800"
                        }`}>
                          {cfg.label}
                        </span>
                      )}
                      <span className="text-xs font-semibold text-gray-800">{displayName}</span>
                      {/* Role badge only visible to staff/admin */}
                      {!isResidentView && c.user && c.user.role !== "user" && c.type !== "escalation" && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 font-medium capitalize">{c.user.role}</span>
                      )}
                      <span className="text-[11px] text-gray-400 ml-auto">{timeAgo(c.createdAt)}</span>
                    </div>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{c.body}</p>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Post a comment */}
      {canComment && (
        <form onSubmit={handleSubmit} className="space-y-2">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={
              type === "reassignment_request"
                ? "Explain why this report should be re-assigned…"
                : currentUserRole === "user"
                ? "Describe any changes or additional details about this issue…"
                : "Add a comment, note, or update…"
            }
            rows={3}
            className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-600 placeholder:text-gray-400"
            maxLength={2000}
          />

          <div className="flex items-center justify-between gap-2 flex-wrap">
            {canRequestReassign && (
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <div
                  role="checkbox"
                  aria-checked={type === "reassignment_request"}
                  tabIndex={0}
                  onClick={() => setType((t) => t === "reassignment_request" ? "comment" : "reassignment_request")}
                  onKeyDown={(e) => e.key === " " && setType((t) => t === "reassignment_request" ? "comment" : "reassignment_request")}
                  className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
                    type === "reassignment_request" ? "bg-red-500 border-red-500" : "border-gray-300 bg-white"
                  }`}
                >
                  {type === "reassignment_request" && <span className="text-white text-[10px] font-bold">✓</span>}
                </div>
                <span className={`text-xs font-medium ${type === "reassignment_request" ? "text-red-700" : "text-gray-600"}`}>
                  🔀 Request re-assignment
                </span>
              </label>
            )}

            <div className="flex items-center gap-2 ml-auto">
              <span className="text-[11px] text-gray-400">{body.length}/2000</span>
              <button
                type="submit"
                disabled={submitting || !body.trim()}
                className={`px-4 py-2 text-sm font-semibold rounded-xl transition-colors disabled:opacity-40 ${
                  type === "reassignment_request"
                    ? "bg-red-600 text-white hover:bg-red-700"
                    : "bg-blue-600 text-white hover:bg-blue-700"
                }`}
              >
                {submitting ? "Posting…" : type === "reassignment_request" ? "Request re-assignment" : "Post comment"}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
