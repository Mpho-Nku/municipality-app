export type CategoryId =
  | "roads_sidewalks"
  | "street_lighting"
  | "waste_sanitation"
  | "water_sewer"
  | "parks_public_spaces"
  | "graffiti_vandalism"
  | "animal_control"
  | "noise_nuisance"
  | "public_facilities"
  | "other";

export interface CategoryConfig {
  id: CategoryId;
  label: string;
  icon: string; // emoji icon for the UI
  department: string;
  description: string;
  subTypes: string[];
}

export const CATEGORIES: CategoryConfig[] = [
  {
    id: "roads_sidewalks",
    label: "Roads & Sidewalks",
    icon: "🛣️",
    department: "Public Works",
    description: "Potholes, cracked pavement, damaged curbs, road markings",
    subTypes: ["pothole", "cracked_road", "damaged_sidewalk", "road_markings", "bridge_damage", "other"],
  },
  {
    id: "street_lighting",
    label: "Street Lighting",
    icon: "💡",
    department: "Traffic & Utilities",
    description: "Broken streetlights, dark areas, damaged lamp posts",
    subTypes: ["light_out", "damaged_post", "flickering_light", "no_lighting", "other"],
  },
  {
    id: "waste_sanitation",
    label: "Waste & Sanitation",
    icon: "🗑️",
    department: "Sanitation",
    description: "Illegal dumping, overflowing bins, uncollected rubbish",
    subTypes: ["illegal_dumping", "missed_collection", "overflowing_bin", "littering", "other"],
  },
  {
    id: "water_sewer",
    label: "Water & Sewer",
    icon: "💧",
    department: "Water Utility",
    description: "Water leaks, burst pipes, sewer blockages, drain problems",
    subTypes: ["water_leak", "burst_pipe", "sewer_blockage", "drain_blocked", "no_water", "other"],
  },
  {
    id: "parks_public_spaces",
    label: "Parks & Public Spaces",
    icon: "🌳",
    department: "Parks & Recreation",
    description: "Damaged equipment, overgrown grass, fallen trees, vandalism in parks",
    subTypes: ["broken_equipment", "overgrown_grass", "fallen_tree", "unsafe_area", "other"],
  },
  {
    id: "graffiti_vandalism",
    label: "Graffiti & Vandalism",
    icon: "🎨",
    department: "Code Enforcement",
    description: "Graffiti on public property, vandalism, defacement",
    subTypes: ["graffiti", "vandalism", "broken_property", "other"],
  },
  {
    id: "animal_control",
    label: "Animal Control",
    icon: "🐕",
    department: "Animal Services",
    description: "Stray animals, injured animals, animal bites, pest infestations",
    subTypes: ["stray_dog", "stray_cat", "injured_animal", "animal_bite", "pest_infestation", "other"],
  },
  {
    id: "noise_nuisance",
    label: "Noise & Nuisance",
    icon: "🔊",
    department: "Code Enforcement",
    description: "Excessive noise, illegal parties, persistent disturbances",
    subTypes: ["loud_music", "construction_noise", "alarm", "persistent_noise", "other"],
  },
  {
    id: "public_facilities",
    label: "Public Facilities",
    icon: "🏛️",
    department: "Facilities Management",
    description: "Broken benches, damaged public toilets, community centres",
    subTypes: ["broken_bench", "public_toilet", "community_centre", "bus_stop", "other"],
  },
  {
    id: "other",
    label: "Other",
    icon: "📋",
    department: "General Intake",
    description: "Something not covered by the categories above",
    subTypes: ["other"],
  },
];

export const CATEGORY_MAP = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c])
) as Record<CategoryId, CategoryConfig>;

export function getDepartment(categoryId: string): string {
  return CATEGORY_MAP[categoryId as CategoryId]?.department ?? "General Intake";
}
