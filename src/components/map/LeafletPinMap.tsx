"use client";
import { useEffect, useRef } from "react";
import { APP_CONFIG } from "@/lib/config";

// Leaflet must be imported client-side only (this file is only loaded via dynamic import with ssr:false)
interface Props {
  lat: number | null;
  lng: number | null;
  onPin: (lat: number, lng: number) => void;
  onError?: () => void;
  readonly?: boolean;
}

export default function LeafletPinMap({ lat, lng, onPin, onError, readonly = false }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const markerRef = useRef<import("leaflet").Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    let L: typeof import("leaflet");
    let mounted = true;

    import("leaflet")
      .then((mod) => {
        if (!mounted || !containerRef.current) return;
        L = mod.default ?? mod;

        // Fix default marker icon paths broken by webpack
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        delete (L.Icon.Default.prototype as any)._getIconUrl;
        L.Icon.Default.mergeOptions({
          iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
          iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
          shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        });

        const map = L.map(containerRef.current!).setView(
          [lat ?? APP_CONFIG.map.lat, lng ?? APP_CONFIG.map.lng],
          APP_CONFIG.map.zoom
        );
        mapRef.current = map;

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          maxZoom: 19,
        }).addTo(map);

        if (lat !== null && lng !== null) {
          markerRef.current = L.marker([lat, lng]).addTo(map);
        }

        if (!readonly) {
          map.on("click", (e) => {
            const { lat: clickLat, lng: clickLng } = e.latlng;
            onPin(clickLat, clickLng);
            if (markerRef.current) {
              markerRef.current.setLatLng([clickLat, clickLng]);
            } else {
              markerRef.current = L.marker([clickLat, clickLng]).addTo(map);
            }
          });
        }
      })
      .catch(() => onError?.());

    return () => {
      mounted = false;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync marker when lat/lng changes externally
  useEffect(() => {
    if (!mapRef.current || lat === null || lng === null) return;
    import("leaflet").then((mod) => {
      const L = mod.default ?? mod;
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      } else {
        markerRef.current = L.marker([lat, lng]).addTo(mapRef.current!);
      }
    });
  }, [lat, lng]);

  return (
    <div
      ref={containerRef}
      className="w-full h-64 sm:h-80"
      aria-label={readonly ? "Map showing report location" : "Interactive map — click to drop a location pin"}
    />
  );
}
