import { prisma } from "@/lib/db";
import Link from "next/link";

export const dynamic = "force-dynamic";

function fmtDate(d: Date) {
  return d.toLocaleDateString("en-ZA", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
}

function fmtTime(d: Date) {
  return d.toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" });
}

function isToday(d: Date) {
  const now = new Date();
  return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
}

function isTomorrow(d: Date) {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return d.getDate() === tomorrow.getDate() && d.getMonth() === tomorrow.getMonth() && d.getFullYear() === tomorrow.getFullYear();
}

const STATUS_STYLES = {
  scheduled: { banner: "bg-green-50 border-green-200", dot: "bg-green-500", text: "text-green-700", label: "On schedule" },
  cancelled:  { banner: "bg-red-50 border-red-200",   dot: "bg-red-500",   text: "text-red-700",   label: "Cancelled"    },
  completed:  { banner: "bg-gray-50 border-gray-200",  dot: "bg-gray-400",  text: "text-gray-600",  label: "Completed"    },
};

export default async function CollectionsPage() {
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const collections = await prisma.garbageCollection.findMany({
    where: { scheduledDate: { gte: cutoff } },
    orderBy: { scheduledDate: "asc" },
  });

  const upcoming = collections.filter((c) => c.scheduledDate >= new Date() || isToday(c.scheduledDate));
  const recent = collections.filter((c) => c.scheduledDate < new Date() && !isToday(c.scheduledDate));

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-5">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-2 text-sm text-gray-400 mb-3">
            <Link href="/" className="hover:text-gray-600">Home</Link>
            <span>›</span>
            <span className="text-gray-600">Collection Schedule</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">🗑 Garbage Collection Schedule</h1>
          <p className="text-sm text-gray-500 mt-1">
            Check your area&apos;s upcoming collection dates. Enable notifications to get reminders automatically.
          </p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-8">

        {/* Today / tomorrow alert */}
        {upcoming.filter((c) => (isToday(c.scheduledDate) || isTomorrow(c.scheduledDate)) && c.status === "scheduled").map((c) => (
          <div key={c.id} className={`rounded-2xl border-2 p-4 ${isToday(c.scheduledDate) ? "border-blue-300 bg-blue-50" : "border-amber-300 bg-amber-50"}`}>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xl">🗑</span>
              <span className={`text-sm font-bold ${isToday(c.scheduledDate) ? "text-blue-700" : "text-amber-700"}`}>
                {isToday(c.scheduledDate) ? "Collection today!" : "Collection tomorrow!"}
              </span>
            </div>
            <p className={`text-sm font-semibold ${isToday(c.scheduledDate) ? "text-blue-900" : "text-amber-900"}`}>{c.area}</p>
            <p className={`text-xs mt-0.5 ${isToday(c.scheduledDate) ? "text-blue-600" : "text-amber-600"}`}>
              Starting at {fmtTime(c.scheduledDate)}{c.truckId ? ` · Truck ${c.truckId}` : ""}
            </p>
            {c.note && <p className={`text-xs mt-1 italic ${isToday(c.scheduledDate) ? "text-blue-500" : "text-amber-500"}`}>{c.note}</p>}
            {!isToday(c.scheduledDate) && (
              <p className="text-xs text-amber-600 mt-1 font-medium">Please have your bins at the kerb tonight.</p>
            )}
          </div>
        ))}

        {/* Upcoming list */}
        <section>
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Upcoming collections</h2>

          {upcoming.length === 0 && (
            <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-10 text-center">
              <p className="text-3xl mb-2">📅</p>
              <p className="text-sm text-gray-500">No collections scheduled yet. Check back soon.</p>
            </div>
          )}

          <div className="space-y-3">
            {upcoming.map((c) => {
              const st = STATUS_STYLES[c.status as keyof typeof STATUS_STYLES] ?? STATUS_STYLES.scheduled;
              const today = isToday(c.scheduledDate);
              const tomorrow = isTomorrow(c.scheduledDate);
              return (
                <div key={c.id} className={`bg-white rounded-2xl border p-4 ${c.status === "cancelled" ? "opacity-60" : ""} ${today ? "border-blue-200" : "border-gray-100"}`}>
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-center text-2xl shrink-0">
                      🗑
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-gray-900 text-sm">{c.area}</p>
                        {today && <span className="px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold">TODAY</span>}
                        {tomorrow && <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold">TOMORROW</span>}
                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold border ${st.banner} ${st.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {fmtDate(c.scheduledDate)} · {fmtTime(c.scheduledDate)}
                        {c.truckId ? ` · Truck ${c.truckId}` : ""}
                      </p>
                      {c.note && <p className="text-xs text-gray-400 mt-1 italic">{c.note}</p>}
                    </div>
                  </div>

                  {c.status === "scheduled" && (today || tomorrow) && (
                    <div className={`mt-3 pt-3 border-t ${today ? "border-blue-100" : "border-amber-100"}`}>
                      <p className={`text-xs font-medium ${today ? "text-blue-600" : "text-amber-600"}`}>
                        {today
                          ? "Collection is underway. Have your bins at the kerb."
                          : "Reminder: put your bins out tonight."}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent */}
        {recent.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-gray-400 mb-3">Recent</h2>
            <div className="space-y-2">
              {recent.slice(-5).reverse().map((c) => {
                const st = STATUS_STYLES[c.status as keyof typeof STATUS_STYLES] ?? STATUS_STYLES.completed;
                return (
                  <div key={c.id} className="bg-white rounded-xl border border-gray-100 px-4 py-3 flex items-center gap-3 opacity-60">
                    <span className="text-lg">🗑</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-700 truncate">{c.area}</p>
                      <p className="text-xs text-gray-400">{fmtDate(c.scheduledDate)}</p>
                    </div>
                    <span className={`shrink-0 text-[10px] font-semibold ${st.text}`}>{st.label}</span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <p className="text-xs text-gray-400 text-center pb-4">
          Sign in to receive in-app notifications for your area.{" "}
          <Link href="/signin" className="underline hover:text-gray-600">Sign in</Link>
        </p>
      </div>
    </main>
  );
}
