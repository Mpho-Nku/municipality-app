"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "next-auth/react";
import Image from "next/image";
import { APP_CONFIG } from "@/lib/config";

const NAV = [
  {
    href: "/resident",
    label: "Dashboard",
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
    href: "/my-reports",
    label: "My Reports",
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
  },
  {
    href: "/announcements",
    label: "Service Alerts",
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 17H2a3 3 0 0 0 3-3V9a7 7 0 0 1 14 0v5a3 3 0 0 0 3 3z" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    ),
  },
  {
    href: "/collections",
    label: "Collections",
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
    href: "/meetings",
    label: "Public Meetings",
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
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
    <div className="flex flex-col h-full bg-white border-r border-gray-200">
      {/* Logo */}
      <div className="px-5 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
            <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
          </div>
          <div>
            <p className="text-gray-900 font-bold text-sm leading-tight">{APP_CONFIG.appName}</p>
            <p className="text-gray-400 text-[11px] leading-tight">Resident Portal</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        <p className="px-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Menu</p>
        {NAV.map(({ href, label, icon }) => {
          const active = pathname === href || (href !== "/resident" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavClick}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? "bg-blue-50 text-blue-700 border border-blue-100"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
              }`}
            >
              {icon}
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Quick action */}
      <div className="px-3 pb-3">
        <Link
          href="/report/new"
          onClick={onNavClick}
          className="flex items-center justify-center gap-2 w-full px-3 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Submit a report
        </Link>
      </div>

      {/* User + sign-out */}
      <div className="px-3 py-4 border-t border-gray-100 space-y-3">
        {userName && (
          <div className="flex items-center gap-2.5 px-2">
            {userImage ? (
              <Image src={userImage} alt="" width={28} height={28} className="rounded-full shrink-0 ring-1 ring-gray-200" />
            ) : (
              <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                {userName[0].toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-gray-900 text-xs font-semibold truncate">{userName}</p>
              <p className="text-gray-400 text-[10px] truncate">{userEmail}</p>
            </div>
          </div>
        )}
        <button
          onClick={onSignOut}
          className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors text-sm font-medium"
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
}

export function UserNav({ userName, userEmail, userImage }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const sidebarProps: SidebarProps = {
    pathname,
    userName,
    userEmail,
    userImage,
    onNavClick: () => setOpen(false),
    onSignOut: () => signOut({ callbackUrl: "/" }),
  };

  return (
    <>
      {/* Mobile top bar */}
      <div className="md:hidden fixed top-12 left-0 right-0 z-30 bg-white border-b border-gray-200 h-10 flex items-center px-4 gap-3">
        <button
          onClick={() => setOpen(!open)}
          className="p-1 rounded text-gray-500 hover:text-gray-900 transition-colors"
          aria-label="Toggle menu"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <span className="text-gray-800 text-sm font-semibold">Resident Portal</span>
      </div>

      {/* Mobile overlay */}
      {open && (
        <div
          className="md:hidden fixed inset-0 z-30 bg-black/30 backdrop-blur-sm"
          style={{ top: 88 }}
          onClick={() => setOpen(false)}
        />
      )}

      {/* Mobile drawer */}
      <div
        className={`md:hidden fixed z-40 left-0 bottom-0 w-64 transform transition-transform duration-200 ${open ? "translate-x-0" : "-translate-x-full"}`}
        style={{ top: 88 }}
      >
        <SidebarContent {...sidebarProps} />
      </div>

      {/* Desktop sidebar */}
      <div className="hidden md:block fixed top-12 left-0 bottom-0 w-56 z-30">
        <SidebarContent {...sidebarProps} />
      </div>
    </>
  );
}
