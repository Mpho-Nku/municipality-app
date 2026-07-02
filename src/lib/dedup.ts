// Duplicate report detection — purely algorithmic, no external AI.
//
// Score = geo(50%) + text(35%) + category(15%)
// ≥ 0.65 → "likely duplicate"
// ≥ 0.40 → "possible duplicate"

export type DuplicateConfidence = "likely" | "possible";

export interface DuplicateMatch {
  referenceNumber: string;
  category: string;
  address: string;
  description: string;
  status: string;
  createdAt: string;
  score: number;
  confidence: DuplicateConfidence;
  distanceMeters: number;
}

// ─── Geo ─────────────────────────────────────────────────────────────────────

export function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Degrees of latitude per meter (constant), longitude varies by latitude
function metersToLatDeg(m: number) { return m / 111_320; }
function metersToLonDeg(m: number, lat: number) { return m / (111_320 * Math.cos((lat * Math.PI) / 180)); }

export function boundingBox(lat: number, lon: number, radiusM: number) {
  const dLat = metersToLatDeg(radiusM);
  const dLon = metersToLonDeg(radiusM, lat);
  return { minLat: lat - dLat, maxLat: lat + dLat, minLon: lon - dLon, maxLon: lon + dLon };
}

function geoScore(distanceM: number): number {
  if (distanceM <= 100) return 1.0;
  if (distanceM >= 500) return 0.0;
  return 1 - (distanceM - 100) / 400;
}

// ─── Text ─────────────────────────────────────────────────────────────────────

const STOP_WORDS = new Set([
  "a","an","the","is","it","in","on","at","to","for","of","and","or","but",
  "with","has","have","had","was","were","are","be","been","being","there",
  "here","this","that","my","our","your","its","i","we","you","he","she","they",
  "not","no","so","if","as","by","do","did","can","will","would","there","from",
  "near","also","just","very","some","road","street","avenue","drive","lane",
  "please","there","about","its","one","all","when","than","more","into",
]);

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP_WORDS.has(w))
  );
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  const intersection = [...a].filter((x) => b.has(x)).length;
  const union = new Set([...a, ...b]).size;
  return intersection / union;
}

// ─── Combined score ───────────────────────────────────────────────────────────

export interface CandidateReport {
  category: string;
  latitude: number;
  longitude: number;
  description: string;
}

export interface ExistingReport {
  referenceNumber: string;
  category: string;
  latitude: number;
  longitude: number;
  address: string;
  description: string;
  status: string;
  createdAt: string;
}

export function scoreDuplicate(candidate: CandidateReport, existing: ExistingReport): number {
  const dist = haversineMeters(candidate.latitude, candidate.longitude, existing.latitude, existing.longitude);
  if (dist > 500) return 0;

  const geo = geoScore(dist);
  const catMatch = candidate.category === existing.category ? 1.0 : 0.0;
  const text = jaccardSimilarity(tokenize(candidate.description), tokenize(existing.description));

  return geo * 0.50 + text * 0.35 + catMatch * 0.15;
}

export function findDuplicates(
  candidate: CandidateReport,
  pool: ExistingReport[],
  options: { threshold?: number; limit?: number } = {}
): DuplicateMatch[] {
  const { threshold = 0.40, limit = 5 } = options;

  const scored = pool
    .map((r) => {
      const score = scoreDuplicate(candidate, r);
      const dist = haversineMeters(candidate.latitude, candidate.longitude, r.latitude, r.longitude);
      return { ...r, score, distanceMeters: Math.round(dist) };
    })
    .filter((r) => r.score >= threshold)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return scored.map((r) => ({
    referenceNumber: r.referenceNumber,
    category: r.category,
    address: r.address,
    description: r.description,
    status: r.status,
    createdAt: r.createdAt,
    score: Math.round(r.score * 100) / 100,
    confidence: r.score >= 0.65 ? "likely" : "possible",
    distanceMeters: r.distanceMeters,
  }));
}
