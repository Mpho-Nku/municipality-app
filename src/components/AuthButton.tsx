"use client";
import { useSession, signOut } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

export function AuthButton() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  if (status === "loading") return <div className="w-20 h-6 bg-gray-100 rounded-lg animate-pulse" />;

  if (session) {
    const role = session.user.role;

    return (
      <div className="flex items-center gap-3">
        {role === "admin" && (
          <Link href="/admin" className="text-sm text-blue-600 hover:underline font-medium">
            Admin
          </Link>
        )}
        {role === "staff" && (
          <>
            <Link href="/report/new" className="text-sm text-gray-600 hover:text-blue-600 font-medium hidden sm:block">
              Report issue
            </Link>
            <Link href="/staff" className="text-sm text-blue-600 hover:underline font-medium">
              Staff portal
            </Link>
          </>
        )}
        {role === "user" && (
          <Link href="/my-reports" className="text-sm text-blue-600 hover:underline font-medium hidden sm:block">
            My reports
          </Link>
        )}

        <div className="flex items-center gap-2">
          {session.user.image && (
            <Image
              src={session.user.image}
              alt={session.user.name ?? "User"}
              width={28}
              height={28}
              className="rounded-full"
            />
          )}
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="text-sm text-gray-500 hover:text-gray-800 transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const callbackUrl = encodeURIComponent(pathname);

  return (
    <button
      onClick={() => router.push(`/signin?callbackUrl=${callbackUrl}`)}
      className="flex items-center gap-2 px-3 py-1.5 text-sm font-semibold text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 hover:border-blue-400 transition-colors"
    >
      Sign in
    </button>
  );
}
