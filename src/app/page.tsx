import Link from "next/link";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { TrackInput } from "@/components/TrackInput";
import { CATEGORIES } from "@/lib/categories";
import { APP_CONFIG } from "@/lib/config";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

async function getStats() {
  const [total, resolved, open] = await Promise.all([
    prisma.report.count(),
    prisma.report.count({ where: { status: { in: ["resolved", "closed"] } } }),
    prisma.report.count({ where: { status: { in: ["submitted", "in_review", "assigned"] } } }),
  ]);
  return { total, resolved, open };
}

/* ── SVG Illustrations ─────────────────────────────────────────────────── */

function HeroIllustration() {
  return (
    <svg viewBox="0 0 520 430" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className="w-full max-w-[480px]">

      {/* City skyline */}
      <rect x="10" y="145" width="88" height="235" rx="4" fill="white" fillOpacity="0.12" />
      <rect x="22" y="160" width="22" height="18" rx="3" fill="white" fillOpacity="0.28" />
      <rect x="52" y="160" width="22" height="18" rx="3" fill="white" fillOpacity="0.28" />
      <rect x="22" y="192" width="22" height="18" rx="3" fill="white" fillOpacity="0.28" />
      <rect x="52" y="192" width="22" height="18" rx="3" fill="white" fillOpacity="0.28" />
      <rect x="22" y="224" width="22" height="18" rx="3" fill="white" fillOpacity="0.28" />
      <rect x="52" y="224" width="22" height="18" rx="3" fill="white" fillOpacity="0.28" />

      {/* City Hall */}
      <rect x="190" y="80" width="140" height="300" rx="4" fill="white" fillOpacity="0.18" />
      {[205, 230, 255, 280, 305].map((x) => (
        <rect key={x} x={x} y="102" width="10" height="278" rx="3" fill="white" fillOpacity="0.15" />
      ))}
      <polygon points="190,80 260,46 330,80" fill="white" fillOpacity="0.22" />
      <line x1="260" y1="46" x2="260" y2="12" stroke="white" strokeOpacity="0.5" strokeWidth="2.5" />
      <polygon points="260,12 260,28 278,20" fill="#FCD34D" fillOpacity="0.9" />

      {/* Right building */}
      <rect x="424" y="162" width="88" height="218" rx="4" fill="white" fillOpacity="0.10" />
      <rect x="437" y="176" width="22" height="18" rx="3" fill="white" fillOpacity="0.22" />
      <rect x="467" y="176" width="22" height="18" rx="3" fill="white" fillOpacity="0.22" />
      <rect x="437" y="208" width="22" height="18" rx="3" fill="white" fillOpacity="0.22" />
      <rect x="467" y="208" width="22" height="18" rx="3" fill="white" fillOpacity="0.22" />

      {/* Ground */}
      <rect x="0" y="352" width="520" height="78" rx="4" fill="white" fillOpacity="0.06" />
      <line x1="0" y1="354" x2="520" y2="354" stroke="white" strokeOpacity="0.18" strokeWidth="2" strokeDasharray="36 18" />

      {/* ── WORKER FIGURE (left) – violet uniform ── */}
      <rect x="94" y="278" width="20" height="68" rx="8" fill="#7C3AED" />
      <rect x="124" y="278" width="20" height="68" rx="8" fill="#7C3AED" />
      <rect x="88" y="336" width="32" height="13" rx="5" fill="#1F2937" />
      <rect x="118" y="336" width="32" height="13" rx="5" fill="#1F2937" />
      <rect x="86" y="195" width="66" height="88" rx="10" fill="#7C3AED" />
      <rect x="86" y="217" width="66" height="12" rx="4" fill="#FCD34D" />
      <rect x="86" y="249" width="66" height="12" rx="4" fill="#FCD34D" />
      <rect x="48" y="200" width="40" height="13" rx="6" fill="#7C3AED" transform="rotate(-30 68 207)" />
      <rect x="22" y="192" width="28" height="9" rx="4" fill="#9CA3AF" />
      <circle cx="22" cy="196" r="9" fill="none" stroke="#9CA3AF" strokeWidth="4.5" />
      <rect x="150" y="200" width="40" height="13" rx="6" fill="#7C3AED" transform="rotate(20 170 207)" />
      <ellipse cx="119" cy="170" rx="30" ry="32" fill="#FDDBB4" />
      <rect x="85" y="158" width="68" height="9" rx="4" fill="#F59E0B" />
      <path d="M89 166 Q119 136 149 166" fill="#F59E0B" />
      <path d="M95 160 Q119 143 143 160" stroke="#FCD34D" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle cx="110" cy="172" r="3.5" fill="#374151" />
      <circle cx="128" cy="172" r="3.5" fill="#374151" />
      <path d="M109 184 Q119 191 129 184" stroke="#374151" strokeWidth="2" fill="none" strokeLinecap="round" />

      {/* ── ADMIN / OFFICER FIGURE (right) – deep purple uniform ── */}
      <rect x="378" y="278" width="20" height="68" rx="8" fill="#5B21B6" />
      <rect x="408" y="278" width="20" height="68" rx="8" fill="#5B21B6" />
      <rect x="372" y="336" width="32" height="13" rx="5" fill="#1F2937" />
      <rect x="402" y="336" width="32" height="13" rx="5" fill="#1F2937" />
      <rect x="370" y="195" width="66" height="88" rx="10" fill="#5B21B6" />
      <rect x="391" y="195" width="24" height="52" rx="4" fill="#F9FAFB" />
      <rect x="375" y="207" width="20" height="16" rx="3" fill="#FCD34D" />
      <path d="M385 210 L382 216 L385 219 L388 216 Z" fill="#D97706" />
      <rect x="332" y="202" width="40" height="13" rx="6" fill="#5B21B6" />
      <rect x="306" y="190" width="42" height="56" rx="5" fill="#F3F4F6" stroke="#D1D5DB" strokeWidth="1.5" />
      <rect x="318" y="185" width="18" height="10" rx="3" fill="#9CA3AF" />
      <line x1="316" y1="210" x2="340" y2="210" stroke="#D1D5DB" strokeWidth="2" />
      <line x1="316" y1="221" x2="340" y2="221" stroke="#D1D5DB" strokeWidth="2" />
      <line x1="316" y1="232" x2="340" y2="232" stroke="#D1D5DB" strokeWidth="2" />
      <path d="M318 218 L323 225 L336 208" stroke="#10B981" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="435" y="202" width="34" height="13" rx="6" fill="#5B21B6" transform="rotate(18 452 209)" />
      <ellipse cx="403" cy="170" rx="30" ry="32" fill="#FDDBB4" />
      <path d="M373 163 Q403 141 433 163 Q433 150 403 142 Q373 150 373 163" fill="#1F2937" />
      <circle cx="394" cy="172" r="3.5" fill="#374151" />
      <circle cx="412" cy="172" r="3.5" fill="#374151" />
      <path d="M393 184 Q403 191 413 184" stroke="#374151" strokeWidth="2" fill="none" strokeLinecap="round" />

      {/* ── FLOATING STATUS CARD – violet accents ── */}
      <rect x="187" y="132" width="146" height="122" rx="14" fill="white" fillOpacity="0.97" />
      <rect x="187" y="132" width="146" height="38" rx="14" fill="#F5F3FF" />
      <rect x="187" y="152" width="146" height="18" fill="#F5F3FF" />
      <rect x="199" y="142" width="22" height="22" rx="6" fill="#7C3AED" />
      <path d="M204 160 L204 151 L210 147 L216 151 L216 160" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="228" y="146" width="64" height="6" rx="3" fill="#C4B5FD" />
      <rect x="228" y="158" width="42" height="5" rx="2" fill="#DDD6FE" />
      <rect x="199" y="183" width="74" height="5" rx="2" fill="#E5E7EB" />
      <rect x="288" y="179" width="38" height="16" rx="8" fill="#D1FAE5" />
      <circle cx="298" cy="187" r="4" fill="#10B981" />
      <rect x="305" y="184" width="16" height="5" rx="2" fill="#6EE7B7" />
      <rect x="199" y="205" width="122" height="6" rx="3" fill="#E5E7EB" />
      <rect x="199" y="205" width="92" height="6" rx="3" fill="#7C3AED" />
      <rect x="199" y="218" width="44" height="4" rx="2" fill="#EDE9FE" />
      <rect x="277" y="218" width="44" height="4" rx="2" fill="#D1FAE5" />
      <rect x="199" y="232" width="122" height="16" rx="8" fill="#7C3AED" />
      <rect x="224" y="237" width="72" height="5" rx="2" fill="white" fillOpacity="0.7" />
    </svg>
  );
}

function WorkerIcon() {
  return (
    <svg viewBox="0 0 120 160" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className="w-28 h-36">
      <rect x="36" y="108" width="18" height="44" rx="7" fill="#7C3AED" />
      <rect x="66" y="108" width="18" height="44" rx="7" fill="#7C3AED" />
      <rect x="30" y="144" width="28" height="12" rx="5" fill="#1F2937" />
      <rect x="60" y="144" width="28" height="12" rx="5" fill="#1F2937" />
      <rect x="28" y="62" width="64" height="50" rx="9" fill="#7C3AED" />
      <rect x="28" y="76" width="64" height="11" rx="4" fill="#FCD34D" />
      <rect x="28" y="98" width="64" height="11" rx="4" fill="#FCD34D" />
      <rect x="4" y="66" width="26" height="12" rx="6" fill="#7C3AED" transform="rotate(-28 17 72)" />
      <rect x="90" y="66" width="26" height="12" rx="6" fill="#7C3AED" transform="rotate(28 103 72)" />
      <rect x="0" y="54" width="22" height="8" rx="4" fill="#9CA3AF" />
      <circle cx="0" cy="58" r="8" fill="none" stroke="#9CA3AF" strokeWidth="4" />
      <ellipse cx="60" cy="44" rx="26" ry="28" fill="#FDDBB4" />
      <rect x="30" y="32" width="60" height="8" rx="4" fill="#F59E0B" />
      <path d="M34 40 Q60 14 86 40" fill="#F59E0B" />
      <path d="M38 35 Q60 20 82 35" stroke="#FCD34D" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle cx="52" cy="47" r="3" fill="#374151" />
      <circle cx="68" cy="47" r="3" fill="#374151" />
      <path d="M52 57 Q60 63 68 57" stroke="#374151" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function AdminIcon() {
  return (
    <svg viewBox="0 0 120 160" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className="w-28 h-36">
      <rect x="36" y="108" width="18" height="44" rx="7" fill="#5B21B6" />
      <rect x="66" y="108" width="18" height="44" rx="7" fill="#5B21B6" />
      <rect x="30" y="144" width="28" height="12" rx="5" fill="#1F2937" />
      <rect x="60" y="144" width="28" height="12" rx="5" fill="#1F2937" />
      <rect x="28" y="62" width="64" height="50" rx="9" fill="#5B21B6" />
      <rect x="46" y="62" width="28" height="34" rx="4" fill="#F9FAFB" />
      <rect x="32" y="72" width="18" height="14" rx="3" fill="#FCD34D" />
      <path d="M41 75 L38 80 L41 83 L44 80 Z" fill="#D97706" />
      <rect x="4" y="68" width="26" height="12" rx="6" fill="#5B21B6" />
      <rect x="0" y="54" width="34" height="42" rx="5" fill="#F3F4F6" stroke="#D1D5DB" strokeWidth="1.5" />
      <rect x="10" y="49" width="14" height="9" rx="3" fill="#9CA3AF" />
      <line x1="8" y1="70" x2="26" y2="70" stroke="#D1D5DB" strokeWidth="2" />
      <line x1="8" y1="79" x2="26" y2="79" stroke="#D1D5DB" strokeWidth="2" />
      <line x1="8" y1="88" x2="20" y2="88" stroke="#D1D5DB" strokeWidth="2" />
      <path d="M8 78 L13 85 L26 67" stroke="#10B981" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="90" y="68" width="26" height="12" rx="6" fill="#5B21B6" transform="rotate(18 103 74)" />
      <ellipse cx="60" cy="44" rx="26" ry="28" fill="#FDDBB4" />
      <path d="M34 36 Q60 18 86 36 Q86 24 60 17 Q34 24 34 36" fill="#1F2937" />
      <circle cx="52" cy="47" r="3" fill="#374151" />
      <circle cx="68" cy="47" r="3" fill="#374151" />
      <path d="M52 57 Q60 63 68 57" stroke="#374151" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/* ── Page ───────────────────────────────────────────────────────────────── */

export default async function HomePage() {
  const [session, stats] = await Promise.all([auth(), getStats()]);

  if (session?.user.role === "admin") redirect("/admin");
  if (session?.user.role === "staff") redirect("/staff");

  const isResident = !!session?.user;
  const resolutionRate =
    stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : null;

  return (
    <main className="min-h-screen bg-white">

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-violet-950 via-violet-800 to-purple-900">
        {/* Subtle dot grid */}
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='20' cy='20' r='1.5' fill='%23ffffff'/%3E%3C/svg%3E")`,
          }}
        />

        <div className="relative max-w-6xl mx-auto px-4 py-16 md:py-24">
          <div className="grid md:grid-cols-2 gap-10 items-center">

            {/* Left – text */}
            <div className="text-center md:text-left">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-white/90 text-xs font-semibold tracking-wide mb-6 border border-white/20">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                {APP_CONFIG.municipalityName} — Municipal Services
              </span>

              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white leading-[1.1] mb-5 tracking-tight">
                Report city issues.<br />
                <span className="text-fuchsia-300">Get them fixed.</span>
              </h1>

              <p className="text-base md:text-lg text-violet-100/90 max-w-lg mb-4 leading-relaxed">
                Spotted a pothole, broken streetlight, or water leak? Submit a report in under two minutes — our dedicated teams will handle the rest.
              </p>

              <p className="inline-flex items-center gap-2 text-sm text-red-300 font-semibold mb-8 bg-red-950/30 border border-red-800/40 px-3 py-1.5 rounded-lg">
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                Life-threatening emergency?{" "}
                <a href={`tel:${APP_CONFIG.emergencyNumber}`} className="underline font-bold text-red-200">
                  Call {APP_CONFIG.emergencyNumber}
                </a>
              </p>

              <div className="flex flex-col sm:flex-row gap-3 justify-center md:justify-start">
                <Link
                  href="/report/new"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-white text-violet-700 text-sm font-bold rounded-xl hover:bg-violet-50 transition-colors shadow-lg shadow-violet-950/40"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="12" y1="18" x2="12" y2="12" /><line x1="9" y1="15" x2="15" y2="15" />
                  </svg>
                  Submit a report
                </Link>
                <Link
                  href={isResident ? "/resident" : "/signin?callbackUrl=/resident"}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-white/10 border border-white/25 text-white text-sm font-semibold rounded-xl hover:bg-white/20 transition-colors"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
                  </svg>
                  {isResident ? "My dashboard" : "Sign in to track"}
                </Link>
              </div>

              {/* Stats */}
              {stats.total > 0 && (
                <div className="flex flex-wrap gap-6 mt-10 pt-8 border-t border-white/15 justify-center md:justify-start">
                  {[
                    { label: "Reports submitted", value: stats.total.toLocaleString() },
                    { label: "Issues resolved", value: stats.resolved.toLocaleString() },
                    ...(resolutionRate !== null ? [{ label: "Resolution rate", value: `${resolutionRate}%` }] : []),
                  ].map((s, i) => (
                    <div key={i} className="text-center md:text-left">
                      <p className="text-2xl font-extrabold text-white">{s.value}</p>
                      <p className="text-[11px] text-violet-300 font-medium uppercase tracking-wider mt-0.5">{s.label}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right – illustration */}
            <div className="hidden md:flex items-end justify-center">
              <HeroIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* ── Our teams ── */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <div className="text-center mb-10">
          <p className="text-xs font-bold uppercase tracking-widest text-violet-600 mb-2">Dedicated teams</p>
          <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 mb-2">Who handles your report?</h2>
          <p className="text-gray-500 text-sm max-w-xl mx-auto">
            Every report is received by trained administrative staff and routed to the right field team — no report falls through the cracks.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Municipal Workers card */}
          <div className="relative flex flex-col sm:flex-row items-center gap-6 p-6 bg-gradient-to-br from-violet-50 to-purple-50 border border-violet-100 rounded-3xl overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-violet-100/40 rounded-full -translate-y-12 translate-x-12" />
            <div className="shrink-0 flex items-end justify-center h-36">
              <WorkerIcon />
            </div>
            <div className="relative">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-600 text-white text-[10px] font-bold uppercase tracking-wider mb-2">
                Field teams
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-1.5">Municipal Workers</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Skilled field personnel — road crews, plumbers, electricians, parks teams — dispatched directly to the reported location once your report is assigned.
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                {["Roads", "Water", "Lighting", "Parks", "Sanitation"].map((t) => (
                  <span key={t} className="text-[11px] px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 font-semibold">{t}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Administrative Staff card */}
          <div className="relative flex flex-col sm:flex-row items-center gap-6 p-6 bg-gradient-to-br from-slate-50 to-violet-50 border border-slate-100 rounded-3xl overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-slate-100/40 rounded-full -translate-y-12 translate-x-12" />
            <div className="shrink-0 flex items-end justify-center h-36">
              <AdminIcon />
            </div>
            <div className="relative">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-800 text-white text-[10px] font-bold uppercase tracking-wider mb-2">
                Operations
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-1.5">Administrative Staff</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Our coordination team reviews every submission, assigns priorities, routes reports to the correct department, and keeps you updated throughout the process.
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                {["Triage", "Routing", "SLA tracking", "Notifications"].map((t) => (
                  <span key={t} className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">{t}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="bg-gray-50 border-y border-gray-100 py-16">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-10">
            <p className="text-xs font-bold uppercase tracking-widest text-violet-600 mb-2">Process</p>
            <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 mb-2">How it works</h2>
            <p className="text-gray-500 text-sm">Three steps to get your issue in front of the right team.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 relative">
            <div className="hidden md:block absolute top-10 left-[calc(16.6%+1rem)] right-[calc(16.6%+1rem)] h-px bg-gradient-to-r from-transparent via-violet-200 to-transparent" />

            {[
              {
                step: "01",
                title: "Pin the location",
                desc: "Drop a pin on the interactive map where the issue is, or let us detect your location automatically.",
                icon: (
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
                  </svg>
                ),
              },
              {
                step: "02",
                title: "Describe & photograph",
                desc: "Select a category, describe the problem in plain language, and attach a photo for faster action.",
                icon: (
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" />
                  </svg>
                ),
              },
              {
                step: "03",
                title: "Track your report",
                desc: "Receive a reference number instantly. Sign in for live status updates as your report moves through the pipeline.",
                icon: (
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 17H2a3 3 0 0 0 3-3V9a7 7 0 0 1 14 0v5a3 3 0 0 0 3 3z" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                ),
              },
            ].map((item) => (
              <div key={item.step} className="relative flex flex-col items-center text-center p-7 bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-violet-200 transition-all">
                <div className="w-12 h-12 rounded-2xl bg-violet-600 text-white flex items-center justify-center mb-4 shadow-sm">
                  {item.icon}
                </div>
                <span className="text-[10px] font-bold text-violet-500 uppercase tracking-widest mb-1">Step {item.step}</span>
                <h3 className="font-bold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── What can you report ── */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <div className="text-center mb-8">
          <p className="text-xs font-bold uppercase tracking-widest text-violet-600 mb-2">Categories</p>
          <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 mb-2">What can you report?</h2>
          <p className="text-gray-500 text-sm">Select a category to start your report.</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {CATEGORIES.filter((c) => c.id !== "other").map((cat) => (
            <Link
              key={cat.id}
              href="/report/new"
              className="group flex flex-col items-center gap-2.5 p-5 bg-white rounded-2xl border border-gray-200 hover:border-violet-400 hover:bg-violet-50 hover:shadow-md transition-all text-center"
            >
              <span className="text-3xl group-hover:scale-110 transition-transform duration-200">{cat.icon}</span>
              <span className="text-xs font-semibold text-gray-700 leading-tight">{cat.label}</span>
            </Link>
          ))}
          <Link
            href="/report/new"
            className="flex flex-col items-center gap-2.5 p-5 bg-white rounded-2xl border border-dashed border-gray-300 hover:border-violet-400 hover:bg-violet-50 transition-all text-center"
          >
            <span className="text-3xl">➕</span>
            <span className="text-xs font-semibold text-gray-500">Other issue</span>
          </Link>
        </div>
      </section>

      {/* ── Service links ── */}
      <section className="bg-gray-50 border-t border-gray-100 py-10">
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              {
                href: "/announcements",
                bg: "bg-amber-50 border-amber-200 hover:bg-amber-100 hover:border-amber-300",
                iconBg: "bg-amber-100",
                iconColor: "text-amber-600",
                arrow: "text-amber-500",
                title: "Service announcements",
                desc: "Water outages, load shedding, road closures & planned maintenance.",
                icon: (
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 17H2a3 3 0 0 0 3-3V9a7 7 0 0 1 14 0v5a3 3 0 0 0 3 3z" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                ),
              },
              {
                href: "/collections",
                bg: "bg-green-50 border-green-200 hover:bg-green-100 hover:border-green-300",
                iconBg: "bg-green-100",
                iconColor: "text-green-600",
                arrow: "text-green-500",
                title: "Garbage collection",
                desc: "Check upcoming collection dates for your area and sign up for change alerts.",
                icon: (
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4h6v2" />
                  </svg>
                ),
              },
              {
                href: "/meetings",
                bg: "bg-violet-50 border-violet-200 hover:bg-violet-100 hover:border-violet-300",
                iconBg: "bg-violet-100",
                iconColor: "text-violet-600",
                arrow: "text-violet-500",
                title: "Public meetings",
                desc: "Council sessions, public hearings, town halls & community forums.",
                icon: (
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                ),
              },
            ].map((s) => (
              <Link key={s.href} href={s.href} className={`flex items-center gap-4 p-5 border rounded-2xl transition-colors group ${s.bg}`}>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${s.iconBg} ${s.iconColor}`}>
                  {s.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-900 text-sm">{s.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{s.desc}</p>
                </div>
                <svg className={`w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform ${s.arrow}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Sign-in CTA — non-residents only ── */}
      {!isResident && (
        <section className="max-w-6xl mx-auto px-4 py-16">
          <div className="relative overflow-hidden bg-gradient-to-br from-violet-900 via-purple-800 to-violet-950 rounded-3xl p-8 md:p-12">
            <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/5" />
            <div className="absolute -bottom-20 -left-20 w-80 h-80 rounded-full bg-fuchsia-500/10" />
            <div className="relative text-center">
              <p className="text-xs font-bold uppercase tracking-widest text-violet-300 mb-2">Free resident account</p>
              <h2 className="text-2xl md:text-3xl font-extrabold text-white mb-3">
                Stay informed. Make your voice heard.
              </h2>
              <p className="text-violet-100 text-sm mb-8 max-w-md mx-auto leading-relaxed">
                Sign in with Google to track your reports, receive real-time status notifications, and engage with your municipality.
              </p>
              <div className="grid sm:grid-cols-3 gap-4 mb-8 max-w-2xl mx-auto">
                {[
                  { icon: (
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M22 17H2a3 3 0 0 0 3-3V9a7 7 0 0 1 14 0v5a3 3 0 0 0 3 3z"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                  ), title: "Live notifications", desc: "Get notified the moment your report status changes." },
                  { icon: (
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                  ), title: "Report history", desc: "All your submissions and progress in one place." },
                  { icon: (
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><polyline points="13 2 13 9 20 9"/><path d="M20 14.66V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h5.34"/><polygon points="18 2 22 6 12 16 8 16 8 12 18 2"/></svg>
                  ), title: "Add updates", desc: "Comment on your reports so staff stay in the loop." },
                ].map((b) => (
                  <div key={b.title} className="flex flex-col items-start gap-3 bg-white/10 border border-white/15 rounded-2xl p-4 text-left">
                    <div className="w-9 h-9 rounded-xl bg-white/15 text-white flex items-center justify-center">{b.icon}</div>
                    <div>
                      <p className="font-semibold text-white text-sm mb-0.5">{b.title}</p>
                      <p className="text-violet-200 text-xs leading-relaxed">{b.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <Link
                href="/signin?callbackUrl=/resident"
                className="inline-flex items-center gap-2.5 px-8 py-3.5 bg-white text-violet-700 font-bold rounded-2xl hover:bg-violet-50 transition-colors shadow-lg text-sm"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
                </svg>
                Create your free resident account
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ── Track a report ── */}
      <section className="bg-gray-50 border-t border-gray-100 py-16">
        <div className="max-w-lg mx-auto px-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-violet-600 text-white flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-1">Track an existing report</h2>
          <p className="text-sm text-gray-500 mb-6">Enter your reference number to check the latest status update.</p>
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <TrackInput />
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-gray-950 text-gray-400 pt-14 pb-8">
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-8 mb-12">
            {/* Brand */}
            <div className="md:col-span-1">
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />
                  </svg>
                </div>
                <p className="font-bold text-white text-sm">{APP_CONFIG.appName}</p>
              </div>
              <p className="text-xs text-gray-500 leading-relaxed">
                {APP_CONFIG.municipalityName} — Connecting residents with municipal services since day one.
              </p>
              <a
                href={`tel:${APP_CONFIG.emergencyNumber}`}
                className="inline-flex items-center gap-1.5 mt-4 px-3 py-1.5 bg-red-900/50 border border-red-800/60 text-red-300 font-semibold text-xs rounded-lg hover:bg-red-900 transition-colors"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
                Emergency: {APP_CONFIG.emergencyNumber}
              </a>
            </div>

            {/* Services */}
            <div>
              <p className="text-white text-xs font-semibold uppercase tracking-wider mb-3">Services</p>
              <ul className="space-y-2 text-xs">
                <li><Link href="/report/new" className="hover:text-white transition-colors">Submit a report</Link></li>
                <li><Link href="/announcements" className="hover:text-white transition-colors">Service announcements</Link></li>
                <li><Link href="/collections" className="hover:text-white transition-colors">Garbage collection</Link></li>
                <li><Link href="/meetings" className="hover:text-white transition-colors">Public meetings</Link></li>
              </ul>
            </div>

            {/* Resident */}
            <div>
              <p className="text-white text-xs font-semibold uppercase tracking-wider mb-3">Residents</p>
              <ul className="space-y-2 text-xs">
                <li><Link href="/signin?callbackUrl=/resident" className="hover:text-white transition-colors">Sign in</Link></li>
                <li><Link href="/resident" className="hover:text-white transition-colors">My dashboard</Link></li>
                <li><Link href="/my-reports" className="hover:text-white transition-colors">My reports</Link></li>
              </ul>
            </div>

            {/* Contact */}
            <div>
              <p className="text-white text-xs font-semibold uppercase tracking-wider mb-3">Contact</p>
              <ul className="space-y-2 text-xs">
                <li className="text-gray-500">{APP_CONFIG.municipalityName}</li>
                <li>
                  <a href={`tel:${APP_CONFIG.emergencyNumber}`} className="hover:text-white transition-colors">
                    {APP_CONFIG.emergencyNumber}
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-600">
            <p>&copy; {new Date().getFullYear()} {APP_CONFIG.municipalityName}. All rights reserved.</p>
            <p>Built with {APP_CONFIG.appName} — Municipal Issue Reporting Platform</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
