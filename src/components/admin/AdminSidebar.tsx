"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "next-auth/react";
import { APP_CONFIG } from "@/lib/config";
import Image from "next/image";

const NAV = [
  {
    href: "/admin",
    label: "Dashboard",
    exact: true,
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    href: "/admin/reports",
    label: "Reports",
    exact: false,
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
    ),
  },
  {
    href: "/admin/staff",
    label: "Staff",
    exact: false,
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    href: "/admin/collections",
    label: "Collections",
    exact: false,
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <polyline points="3 6 5 6 21 6" />
        <path d="M19 6l-1 14H6L5 6" />
        <path d="M10 11v6M14 11v6" />
        <path d="M9 6V4h6v2" />
      </svg>
    ),
  },
  {
    href: "/admin/analytics",
    label: "Analytics",
    exact: false,
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  },
  {
    href: "/admin/announcements",
    label: "Announcements",
    exact: false,
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 8.01c0 6-6 10-10 10S2 14.01 2 8.01 8 .01 12 .01s10 4 10 8z" />
        <path d="M7 9h10M7 13h5" />
      </svg>
    ),
  },
  {
    href: "/admin/meetings",
    label: "Meetings",
    exact: false,
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    ),
  },
  {
    href: "/admin/sla",
    label: "SLA Monitor",
    exact: false,
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    ),
  },
];

interface SidebarProps {
  pathname: string;
  userName?: string | null;
  userEmail?: string | null;
  userImage?: string | null;
  onNavClick: () => void;
  onSignOut: () => void;
}

function SidebarContent({ pathname, userName, userEmail, userImage, onNavClick, onSignOut }: SidebarProps) {
  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-slate-700/60">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center shrink-0">
            <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-tight">{APP_CONFIG.appName}</p>
            <p className="text-slate-400 text-[11px] leading-tight">Admin Console</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        <p className="px-3 text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Navigation</p>
        {NAV.map(({ href, label, exact, icon }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavClick}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                active
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-white hover:bg-slate-700/60"
              }`}
            >
              {icon}
              {label}
            </Link>
          );
        })}
      </nav>

      {/* User + sign-out */}
      <div className="px-3 py-4 border-t border-slate-700/60 space-y-3">
        {userName && (
          <div className="flex items-center gap-2.5 px-2">
            {userImage ? (
              <Image src={userImage} alt="" width={28} height={28} className="rounded-full shrink-0 ring-1 ring-slate-600" />
            ) : (
              <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                {userName[0].toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-white text-xs font-semibold truncate">{userName}</p>
              <p className="text-slate-400 text-[10px] truncate">{userEmail}</p>
            </div>
          </div>
        )}
        <button
          onClick={onSignOut}
          className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors text-sm font-medium"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          Sign out
        </button>
      </div>
    </div>
  );
}

interface Props {
  userName?: string | null;
  userEmail?: string | null;
  userImage?: string | null;
  isGoogleAdmin: boolean;
}

export function AdminNav({ userName, userEmail, userImage, isGoogleAdmin }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  function handleSignOut() {
    document.cookie = "admin_token=; max-age=0; path=/";
    if (isGoogleAdmin) {
      signOut({ callbackUrl: "/admin/login" });
    } else {
      window.location.href = "/admin/login";
    }
  }

  const sidebarProps: SidebarProps = {
    pathname,
    userName,
    userEmail,
    userImage,
    onNavClick: () => setOpen(false),
    onSignOut: handleSignOut,
  };

  return (
    <>
      {/* Mobile top bar */}
      <div className="md:hidden fixed top-12 left-0 right-0 z-30 bg-slate-900 border-b border-slate-700 h-10 flex items-center px-4 gap-3">
        <button
          onClick={() => setOpen(!open)}
          className="p-1 rounded text-slate-400 hover:text-white transition-colors"
          aria-label="Toggle admin menu"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <span className="text-white text-sm font-semibold">Admin Console</span>
      </div>

      {/* Mobile overlay */}
      {open && (
        <div
          className="md:hidden fixed inset-0 z-30 bg-black/50 backdrop-blur-sm"
          style={{ top: 88 }}
          onClick={() => setOpen(false)}
        />
      )}

      {/* Mobile drawer */}
      <div
        className={`md:hidden fixed z-40 left-0 bottom-0 w-64 bg-slate-900 transform transition-transform duration-200 ${open ? "translate-x-0" : "-translate-x-full"}`}
        style={{ top: 88 }}
      >
        <SidebarContent {...sidebarProps} />
      </div>

      {/* Desktop sidebar */}
      <div className="hidden md:block fixed top-12 left-0 bottom-0 w-56 bg-slate-900 z-30 border-r border-slate-800">
        <SidebarContent {...sidebarProps} />
      </div>
    </>
  );
}
