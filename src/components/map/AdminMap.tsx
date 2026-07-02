"use client";
import { useEffect, useRef } from "react";
import { APP_CONFIG } from "@/lib/config";
import { CATEGORY_MAP } from "@/lib/categories";
import type { ReportSummary } from "@/types";

interface Props {
  reports: ReportSummary[];
}

export default function AdminMap({ reports }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    let mounted = true;

    import("leaflet").then((mod) => {
      if (!mounted || !containerRef.current) return;
      const L = mod.default ?? mod;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = L.map(containerRef.current!).setView(
        [APP_CONFIG.map.lat, APP_CONFIG.map.lng],
        APP_CONFIG.map.zoom
      );
      mapRef.current = map;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      reports.forEach((r) => {
        const cat = CATEGORY_MAP[r.category as keyof typeof CATEGORY_MAP];
        const popup = `
          <strong>${cat?.icon ?? ""} ${cat?.label ?? r.category}</strong><br>
          ${r.address}<br>
          <em>${r.status}</em> · ${r.severity}<br>
          <a href="/admin/report/${r.referenceNumber}" style="color:#2563eb">View report →</a>
        `;
        L.marker([r.latitude, r.longitude])
          .addTo(map)
          .bindPopup(popup);
      });
    });

    return () => {
      mounted = false;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [reports]);

  return (
    <div
      ref={containerRef}
      className="w-full h-80 rounded-xl border border-gray-200"
      aria-label="Map of all open reports"
    />
  );
}
