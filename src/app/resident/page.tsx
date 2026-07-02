import Link from "next/link";
import Image from "next/image";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { CATEGORY_MAP } from "@/lib/categories";
import { StatusBadge } from "@/components/ui/Badge";
import { TrackInput } from "@/components/TrackInput";
import { DashboardNotifications } from "@/components/user/DashboardNotifications";
import { APP_CONFIG } from "@/lib/config";
import type { ReportStatus } from "@/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Dashboard" };

const ALERT_CONFIG: Record<string, { icon: string; borderColor: string; bgColor: string; labelColor: string; label: string }> = {
  water_outage:  { icon: "💧", borderColor: "border-blue-200",   bgColor: "bg-blue-50",   labelColor: "text-blue-700",  label: "Water outage" },
  load_shedding: { icon: "⚡", borderColor: "border-yellow-200", bgColor: "bg-yellow-50", labelColor: "text-yellow-700",label: "Load shedding" },
  road_closure:  { icon: "🚧", borderColor: "border-orange-200", bgColor: "bg-orange-50", labelColor: "text-orange-700",label: "Road closure" },
  maintenance:   { icon: "🔧", borderColor: "border-gray-200",   bgColor: "bg-gray-50",   labelColor: "text-gray-700",  label: "Maintenance" },
  general:       { icon: "📢", borderColor: "border-purple-200", bgColor: "bg-purple-50", labelColor: "text-purple-700",label: "Announcement" },
};

const MEETING_TYPE_LABELS: Record<string, string> = {
  council_meeting: "Council meeting",
  public_hearing: "Public hearing",
  town_hall: "Town hall",
  community_forum: "Community forum",
  budget_meeting: "Budget meeting",
  planning_session: "Planning session",
  special_session: "Special session",
};

function greeting(name: string | null | undefined) {
  const hour = new Date().getHours();
  const time = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  return name ? `${time}, ${name.split(" ")[0]}` : time;
}

function relDate(date: Date | string) {
  return new Date(date).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" });
}

function timeAgo(date: Date | string) {
  const diff = Date.now() - new Date(date).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days}d ago`;
  return relDate(date);
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session) redirect("/signin?callbackUrl=/resident");

  const userId = session.user.id;

  const [totalCount, openCount, resolvedCount, unreadCount, recentReports, recentNotifications, activeAlerts, upcomingMeetings] =
    await Promise.all([
      prisma.report.count({ where: { userId } }),
      prisma.report.count({ where: { userId, status: { in: ["submitted", "in_review", "assigned"] } } }),
      prisma.report.count({ where: { userId, status: { in: ["resolved", "closed"] } } }),
      prisma.notification.count({ where: { userId, read: false } }),
      prisma.report.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { referenceNumber: true, category: true, address: true, status: true, severity: true, createdAt: true, updatedAt: true },
      }),
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, type: true, title: true, body: true, link: true, read: true, createdAt: true },
      }),
      prisma.serviceAnnouncement.findMany({
        where: { status: "active" },
        orderBy: { startsAt: "desc" },
        take: 3,
      }),
      prisma.publicMeeting.findMany({
        where: { status: "upcoming", startsAt: { gte: new Date() } },
        orderBy: { startsAt: "asc" },
        take: 3,
      }),
    ]);

  const stats = [
    { label: "Total submitted", value: totalCount, color: "text-gray-900", bg: "bg-gray-50", border: "border-gray-200", icon: "📋" },
    { label: "Active", value: openCount, color: "text-blue-700", bg: "bg-blue-50", border: "border-blue-200", icon: "🔄" },
    { label: "Resolved", value: resolvedCount, color: "text-green-700", bg: "bg-green-50", border: "border-green-200", icon: "✅" },
    { label: "Unread alerts", value: unreadCount, color: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200", icon: "🔔" },
  ];

  const serialisedNotifications = recentNotifications.map((n) => ({
    ...n,
    createdAt: n.createdAt.toISOString(),
  }));

  return (
    <div className="px-4 sm:px-6 py-6 max-w-5xl mx-auto">

      {/* ── Welcome header ── */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          {session.user.image ? (
            <Image src={session.user.image} alt="" width={44} height={44} className="rounded-full ring-2 ring-white shadow-sm" />
          ) : (
            <div className="w-11 h-11 rounded-full bg-blue-600 flex items-center justify-center text-white text-lg font-bold shadow-sm">
              {(session.user.name ?? session.user.email ?? "?")[0].toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-lg font-bold text-gray-900">{greeting(session.user.name)}</h1>
            <p className="text-xs text-gray-400">{session.user.email}</p>
          </div>
        </div>
        <Link
          href="/report/new"
          className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors shadow-sm"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Submit a report
        </Link>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {stats.map((s) => (
          <div key={s.label} className={`rounded-2xl border ${s.border} ${s.bg} p-4`}>
            <p className="text-xl mb-1">{s.icon}</p>
            <p className={`text-2xl font-extrabold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* ── Active service alerts ── */}
      {activeAlerts.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900 text-sm">Active service alerts</h2>
            <Link href="/announcements" className="text-xs text-blue-600 hover:underline">View all →</Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeAlerts.map((a) => {
              const cfg = ALERT_CONFIG[a.type] ?? ALERT_CONFIG.general;
              return (
                <Link key={a.id} href="/announcements" className={`flex items-start gap-3 p-4 rounded-2xl border ${cfg.borderColor} ${cfg.bgColor} hover:brightness-95 transition-all`}>
                  <span className="text-2xl shrink-0 mt-0.5">{cfg.icon}</span>
                  <div className="min-w-0">
                    <p className={`text-[10px] font-bold uppercase tracking-wide ${cfg.labelColor} mb-0.5`}>{cfg.label}{a.area ? ` · ${a.area}` : ""}</p>
                    <p className="text-sm font-semibold text-gray-900 leading-tight">{a.title}</p>
                    {a.endsAt && (
                      <p className={`text-xs ${cfg.labelColor} mt-1`}>Until {relDate(a.endsAt)}</p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Two-column grid: recent reports + notifications ── */}
      <div className="grid lg:grid-cols-2 gap-5 mb-5">

        {/* Recent reports */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900 text-sm">Recent reports</h2>
            <Link href="/my-reports" className="text-xs text-blue-600 hover:underline">View all →</Link>
          </div>

          {recentReports.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-3xl mb-3">📋</p>
              <p className="text-sm text-gray-500 mb-4">You haven&apos;t submitted any reports yet.</p>
              <Link
                href="/report/new"
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors"
              >
                Report an issue
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-gray-50">
              {recentReports.map((r) => {
                const cat = CATEGORY_MAP[r.category as keyof typeof CATEGORY_MAP];
                return (
                  <li key={r.referenceNumber}>
                    <Link
                      href={`/report/${r.referenceNumber}`}
                      className="flex items-center gap-3 px-5 py-3.5 hover:bg-gray-50 transition-colors"
                    >
                      <span className="text-xl shrink-0">{cat?.icon ?? "📋"}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-mono text-gray-400">{r.referenceNumber}</p>
                        <p className="text-sm font-medium text-gray-900 truncate">{r.address}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{timeAgo(r.createdAt)}</p>
                      </div>
                      <StatusBadge status={r.status as ReportStatus} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          {recentReports.length > 0 && (
            <div className="px-5 py-3 border-t border-gray-100 bg-gray-50/50">
              <Link href="/report/new" className="flex items-center gap-2 text-xs text-blue-600 hover:text-blue-800 font-medium transition-colors">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Submit another report
              </Link>
            </div>
          )}
        </div>

        {/* Notifications */}
        <DashboardNotifications
          initial={serialisedNotifications}
          unreadCount={unreadCount}
        />
      </div>

      {/* ── Upcoming meetings ── */}
      {upcomingMeetings.length > 0 && (
        <div className="mb-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900 text-sm">Upcoming public meetings</h2>
            <Link href="/meetings" className="text-xs text-blue-600 hover:underline">View all →</Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {upcomingMeetings.map((m) => {
              const start = new Date(m.startsAt);
              return (
                <Link
                  key={m.id}
                  href="/meetings"
                  className="flex gap-4 p-4 bg-white rounded-2xl border border-gray-100 shadow-sm hover:border-blue-200 hover:bg-blue-50/30 transition-all"
                >
                  <div className="shrink-0 w-12 text-center">
                    <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide">
                      {start.toLocaleDateString("en-ZA", { month: "short" })}
                    </p>
                    <p className="text-2xl font-extrabold text-gray-900 leading-tight">
                      {start.getDate()}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-0.5">
                      {MEETING_TYPE_LABELS[m.type] ?? m.type.replace(/_/g, " ")}
                    </p>
                    <p className="text-sm font-semibold text-gray-900 leading-tight line-clamp-2">{m.title}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {start.toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" })}
                      {m.location ? ` · ${m.location}` : ""}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Track a report ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mb-5">
        <h2 className="font-semibold text-gray-900 text-sm mb-1">Track a report by reference</h2>
        <p className="text-xs text-gray-400 mb-4">Enter the reference number from your confirmation to check the latest status.</p>
        <TrackInput />
      </div>

      {/* ── Quick links ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { href: "/announcements", icon: "📢", label: "Service alerts", desc: "Active disruptions" },
          { href: "/collections", icon: "🗑️", label: "Collections", desc: "Garbage schedule" },
          { href: "/meetings", icon: "🏛️", label: "Meetings", desc: "Public calendar" },
          { href: "/report/new", icon: "➕", label: "New report", desc: "Submit an issue" },
        ].map((q) => (
          <Link
            key={q.href}
            href={q.href}
            className="flex flex-col items-center text-center gap-2 p-4 bg-white rounded-2xl border border-gray-100 shadow-sm hover:border-blue-200 hover:bg-blue-50/30 transition-all"
          >
            <span className="text-2xl">{q.icon}</span>
            <div>
              <p className="text-xs font-semibold text-gray-900">{q.label}</p>
              <p className="text-[10px] text-gray-400">{q.desc}</p>
            </div>
          </Link>
        ))}
      </div>

      <p className="text-center text-xs text-gray-400 mt-8 pb-4">
        {APP_CONFIG.municipalityName} — {APP_CONFIG.appName} Resident Portal
      </p>
    </div>
  );
}
