import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { APP_CONFIG } from "@/lib/config";
import { Providers } from "@/components/Providers";
import { StoreProvider } from "@/components/StoreProvider";
import { AuthButton } from "@/components/AuthButton";
import { NotificationBell } from "@/components/NotificationBell";
import { ToastContainer } from "@/components/ToastContainer";
import Link from "next/link";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: `${APP_CONFIG.appName} — ${APP_CONFIG.municipalityName}`,
  description: `Report non-emergency municipal issues in ${APP_CONFIG.municipalityName}. Track your reports online.`,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        <link
          rel="stylesheet"
          href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
          crossOrigin=""
        />
      </head>
      <body className="min-h-full flex flex-col bg-gray-50">
        <StoreProvider>
          <Providers>
            <header className="sticky top-0 z-50 bg-white border-b border-gray-200">
              <div className="max-w-5xl mx-auto px-4 h-12 flex items-center justify-between">
                <Link href="/" className="font-semibold text-gray-900 text-sm hover:text-blue-600 transition-colors">
                  {APP_CONFIG.appName}
                </Link>
                <div className="flex items-center gap-2">
                  <NotificationBell />
                  <AuthButton />
                </div>
              </div>
            </header>
            {children}
            <ToastContainer />
          </Providers>
        </StoreProvider>
      </body>
    </html>
  );
}
