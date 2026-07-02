import type { CategoryId } from "./categories";

// ---------------------------------------------------------------------------
// Keyword maps — extend these arrays to improve accuracy for your city.
// Matching is whole-word, case-insensitive.
// ---------------------------------------------------------------------------

const KEYWORD_MAP: Record<CategoryId, string[]> = {
  roads_sidewalks: [
    "pothole", "potholes", "road", "roads", "pavement", "crack", "cracked",
    "tarmac", "asphalt", "sidewalk", "pavement", "curb", "kerb", "gutter",
    "bridge", "street damage", "road damage", "broken road", "uneven road",
    "manhole", "speed bump", "road sign", "signage",
  ],
  street_lighting: [
    "streetlight", "street light", "street lamp", "lamp post", "lamppost",
    "light out", "lights out", "no light", "dark", "darkness", "bulb",
    "light pole", "electricity pole", "light broken", "flickering",
  ],
  waste_sanitation: [
    "garbage", "trash", "rubbish", "litter", "dumping", "dump", "illegal dump",
    "waste", "bin", "bins", "overflowing", "refuse", "collection", "missed",
    "skip", "debris", "junk", "fly tip", "flytip",
  ],
  water_sewer: [
    "water", "leak", "leaking", "burst", "pipe", "pipes", "flooding",
    "flood", "sewage", "sewer", "drain", "drainage", "blocked drain",
    "water main", "no water", "water outage", "gushing", "overflow",
    "manhole overflow",
  ],
  parks_public_spaces: [
    "park", "parks", "playground", "swing", "slide", "grass", "lawn",
    "overgrown", "tree", "trees", "fallen tree", "garden", "bench",
    "open space", "sports field", "recreation", "field",
  ],
  graffiti_vandalism: [
    "graffiti", "vandalism", "vandal", "vandalize", "vandalized",
    "vandalise", "vandalised", "defaced", "deface", "spray paint",
    "tagging", "broken window", "smashed", "damage", "damaged property",
  ],
  animal_control: [
    "stray", "dog", "dogs", "cat", "cats", "animal", "animals",
    "bite", "bitten", "injured animal", "dead animal", "rat", "rats",
    "pest", "pests", "infestation", "snake",
  ],
  noise_nuisance: [
    "noise", "noisy", "loud", "music", "party", "parties", "alarm",
    "car alarm", "horn", "construction noise", "nuisance", "disturbance",
    "neighbour", "neighbor",
  ],
  public_facilities: [
    "bench", "toilet", "toilets", "bathroom", "community centre", "center",
    "hall", "library", "bus stop", "shelter", "public facility",
    "broken bench", "public bathroom",
  ],
  other: [],
};

// Emergency keywords — any match sets isPossibleEmergency = true
const EMERGENCY_KEYWORDS: string[] = [
  "fire", "burning", "flames",
  "gas leak", "gas smell", "smell gas",
  "power line", "power lines", "downed wire", "live wire", "electrocut",
  "electrocut", "electric shock",
  "gushing water", "major flood", "flooding into",
  "injured", "injury", "bleeding", "unconscious",
  "trapped", "collapse", "collapsed",
  "explosion", "explode",
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function countMatches(words: string[], keywords: string[]): number {
  return keywords.reduce((count, kw) => {
    const kwNorm = normalize(kw);
    // Whole-word match using word boundaries simulation
    const pattern = kwNorm.split(" ").length > 1
      ? kwNorm // multi-word: substring match is fine
      : `\\b${kwNorm}\\b`;
    const re = new RegExp(pattern, "i");
    return re.test(words.join(" ")) ? count + 1 : count;
  }, 0);
}

function checkEmergency(normalized: string): boolean {
  return EMERGENCY_KEYWORDS.some((kw) => {
    const kwNorm = normalize(kw);
    return normalized.includes(kwNorm);
  });
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface CategorizationResult {
  category: CategoryId;
  subType: string | null;
  isPossibleEmergency: boolean;
  confidence: "high" | "medium" | "low";
}

export function categorize(description: string): CategorizationResult {
  const normalized = normalize(description);
  const words = normalized.split(" ");

  const isPossibleEmergency = checkEmergency(normalized);

  // Score each category
  const scores = (Object.entries(KEYWORD_MAP) as [CategoryId, string[]][]).map(
    ([id, keywords]) => ({ id, score: countMatches(words, keywords) })
  );

  scores.sort((a, b) => b.score - a.score);
  const top = scores[0];

  if (top.score === 0) {
    return { category: "other", subType: null, isPossibleEmergency, confidence: "low" };
  }

  const second = scores[1];
  const confidence =
    top.score >= 3 ? "high"
    : top.score >= 2 && top.score > second.score ? "medium"
    : "low";

  // Derive a basic subType from the matched keywords (first matching keyword becomes subType hint)
  const matchedKeyword = KEYWORD_MAP[top.id].find((kw) => {
    const re = new RegExp(`\\b${normalize(kw)}\\b`, "i");
    return re.test(normalized);
  }) ?? null;

  return {
    category: top.id,
    subType: matchedKeyword,
    isPossibleEmergency,
    confidence,
  };
}

export { KEYWORD_MAP, EMERGENCY_KEYWORDS };
