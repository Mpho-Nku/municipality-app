import { prisma } from "@/lib/db";
import Link from "next/link";

export const dynamic = "force-dynamic";

const TYPE_CONFIG: Record<string, { icon: string; label: string; banner: string; text: string }> = {
  water_outage:  { icon: "💧", label: "Water outage",   banner: "bg-blue-50 border-blue-300",    text: "text-blue-800"   },
  load_shedding: { icon: "⚡", label: "Load shedding",  banner: "bg-yellow-50 border-yellow-300", text: "text-yellow-800" },
  road_closure:  { icon: "🚧", label: "Road closure",   banner: "bg-orange-50 border-orange-300", text: "text-orange-800" },
  maintenance:   { icon: "🔧", label: "Maintenance",    banner: "bg-gray-50 border-gray-300",     text: "text-gray-800"   },
  general:       { icon: "📢", label: "General notice", banner: "bg-purple-50 border-purple-300", text: "text-purple-800" },
};

function fmtDate(d: Date) {
  return d.toLocaleDateString("en-ZA", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default async function AnnouncementsPage() {
  const [active, recent] = await Promise.all([
    prisma.serviceAnnouncement.findMany({
      where: { status: "active" },
      orderBy: { startsAt: "desc" },
    }),
    prisma.serviceAnnouncement.findMany({
      where: {
        status: "resolved",
        updatedAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      },
      orderBy: { updatedAt: "desc" },
      take: 10,
    }),
  ]);

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-5">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-2 text-sm text-gray-400 mb-3">
            <Link href="/" className="hover:text-gray-600">Home</Link>
            <span>›</span>
            <span className="text-gray-600">Service Announcements</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">📢 Service Announcements</h1>
          <p className="text-sm text-gray-500 mt-1">Live updates on service disruptions and planned maintenance in your area.</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-8">

        {/* Active notices */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-sm font-semibold text-gray-700">Active notices</h2>
            {active.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">{active.length} live</span>
            )}
          </div>

          {active.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-10 text-center">
              <p className="text-3xl mb-2">✅</p>
              <p className="text-sm font-semibold text-gray-700">All services operating normally</p>
              <p className="text-xs text-gray-400 mt-1">No active disruptions or planned outages.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {active.map(a => {
                const cfg = TYPE_CONFIG[a.type] ?? TYPE_CONFIG.general;
                return (
                  <div key={a.id} className={`rounded-2xl border-2 p-5 ${cfg.banner}`}>
                    <div className="flex items-start gap-3">
                      <span className="text-3xl shrink-0">{cfg.icon}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-white/70 ${cfg.text}`}>{cfg.label}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700 animate-pulse">ACTIVE</span>
                        </div>
                        <p className={`font-bold text-base ${cfg.text}`}>{a.title}</p>
                        {a.area && <p className={`text-xs mt-0.5 ${cfg.text} opacity-70`}>📍 {a.area}</p>}
                        <p className="text-sm text-gray-700 mt-2 leading-relaxed">{a.body}</p>
                        <div className={`flex flex-wrap gap-3 mt-2 text-xs ${cfg.text} opacity-70`}>
                          <span>Since {fmtDate(a.startsAt)}</span>
                          {a.endsAt && (
                            <span>· Expected restoration: {fmtDate(a.endsAt)}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recently resolved */}
        {recent.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-gray-500 mb-3">Recently resolved</h2>
            <div className="space-y-2">
              {recent.map(a => {
                const cfg = TYPE_CONFIG[a.type] ?? TYPE_CONFIG.general;
                return (
                  <div key={a.id} className="bg-white rounded-xl border border-gray-100 px-4 py-3 flex items-center gap-3 opacity-70">
                    <span className="text-lg shrink-0">{cfg.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-700 truncate">{a.title}</p>
                      <p className="text-xs text-gray-400">{fmtDate(a.updatedAt)} · Resolved</p>
                    </div>
                    <span className="shrink-0 text-xs text-green-600 font-semibold">✅</span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <p className="text-xs text-gray-400 text-center pb-4">
          Sign in to receive in-app notifications for service disruptions.{" "}
          <Link href="/signin" className="underline hover:text-gray-600">Sign in</Link>
        </p>
      </div>
    </main>
  );
}
