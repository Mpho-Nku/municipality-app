export const HOTSPOT_RADIUS_M = 500;  // reports within 500m of each other form a cluster
export const HOTSPOT_MIN_SIZE = 3;    // minimum reports to call it a hotspot

export interface ReportPoint {
  id: string;
  referenceNumber: string;
  latitude: number;
  longitude: number;
  category: string;
  severity: string;
  address: string;
  status: string;
  createdAt: string;
}

export interface Hotspot {
  id: string;               // stable cluster id (first report's ref)
  reports: ReportPoint[];
  center: { lat: number; lng: number };
  dominantCategory: string;
  highestSeverity: "high" | "medium" | "low";
  nearestAddress: string;   // address of report closest to centroid
  spreadMeters: number;     // max distance from centroid to any member
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const SEV_ORDER: Record<string, number> = { high: 3, medium: 2, low: 1 };

export function detectHotspots(reports: ReportPoint[]): Hotspot[] {
  const visited = new Set<string>();
  const hotspots: Hotspot[] = [];

  for (const seed of reports) {
    if (visited.has(seed.id)) continue;

    // Find all unvisited neighbours within radius
    const neighbours = reports.filter(
      (r) =>
        r.id !== seed.id &&
        !visited.has(r.id) &&
        haversineMeters(seed.latitude, seed.longitude, r.latitude, r.longitude) <= HOTSPOT_RADIUS_M
    );

    if (neighbours.length + 1 < HOTSPOT_MIN_SIZE) continue;

    const cluster = [seed, ...neighbours];
    cluster.forEach((r) => visited.add(r.id));

    // Centroid
    const center = {
      lat: cluster.reduce((s, r) => s + r.latitude, 0) / cluster.length,
      lng: cluster.reduce((s, r) => s + r.longitude, 0) / cluster.length,
    };

    // Dominant category (most frequent)
    const catCounts: Record<string, number> = {};
    for (const r of cluster) catCounts[r.category] = (catCounts[r.category] ?? 0) + 1;
    const dominantCategory = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0][0];

    // Highest severity
    const highestSeverity = cluster.reduce<"high" | "medium" | "low">((best, r) => {
      const s = r.severity as "high" | "medium" | "low";
      return (SEV_ORDER[s] ?? 1) > (SEV_ORDER[best] ?? 1) ? s : best;
    }, "low");

    // Report nearest to centroid → representative address
    const nearestReport = cluster.reduce((best, r) => {
      const d = haversineMeters(center.lat, center.lng, r.latitude, r.longitude);
      const bd = haversineMeters(center.lat, center.lng, best.latitude, best.longitude);
      return d < bd ? r : best;
    });

    // Spread: max distance from centroid
    const spreadMeters = Math.round(
      Math.max(...cluster.map((r) => haversineMeters(center.lat, center.lng, r.latitude, r.longitude)))
    );

    hotspots.push({
      id: seed.referenceNumber,
      reports: cluster,
      center,
      dominantCategory,
      highestSeverity,
      nearestAddress: nearestReport.address,
      spreadMeters,
    });
  }

  // Largest clusters first, then highest severity
  return hotspots.sort((a, b) => {
    if (b.reports.length !== a.reports.length) return b.reports.length - a.reports.length;
    return (SEV_ORDER[b.highestSeverity] ?? 1) - (SEV_ORDER[a.highestSeverity] ?? 1);
  });
}
