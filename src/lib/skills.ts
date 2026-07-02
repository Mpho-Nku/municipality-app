export interface SkillDef {
  id: string;
  label: string;
  icon: string;
}

export const DEPARTMENT_SKILLS: Record<string, SkillDef[]> = {
  "Public Works": [
    { id: "road_repair", label: "Road Repair", icon: "🛣️" },
    { id: "pothole_filling", label: "Pothole Filling", icon: "🕳️" },
    { id: "sidewalk_repair", label: "Sidewalk Repair", icon: "🚶" },
    { id: "bridge_maintenance", label: "Bridge Maintenance", icon: "🌉" },
    { id: "pavement_marking", label: "Pavement Marking", icon: "🔲" },
  ],
  "Traffic & Utilities": [
    { id: "streetlight_repair", label: "Streetlight Repair", icon: "💡" },
    { id: "traffic_signals", label: "Traffic Signals", icon: "🚦" },
    { id: "electrical_works", label: "Electrical Works", icon: "⚡" },
    { id: "cable_installation", label: "Cable & Installation", icon: "🔌" },
  ],
  "Sanitation": [
    { id: "waste_collection", label: "Waste Collection", icon: "🗑️" },
    { id: "illegal_dumping", label: "Illegal Dumping Response", icon: "⚠️" },
    { id: "bin_maintenance", label: "Bin Maintenance", icon: "♻️" },
    { id: "street_cleaning", label: "Street Cleaning", icon: "🧹" },
  ],
  "Water Utility": [
    { id: "pipe_repair", label: "Pipe Repair", icon: "🔧" },
    { id: "sewer_maintenance", label: "Sewer Maintenance", icon: "🚰" },
    { id: "drain_clearing", label: "Drain Clearing", icon: "💧" },
    { id: "emergency_leak", label: "Emergency Leak Response", icon: "🚨" },
    { id: "water_quality", label: "Water Quality Testing", icon: "🧪" },
  ],
  "Parks & Recreation": [
    { id: "groundskeeping", label: "Groundskeeping", icon: "🌿" },
    { id: "equipment_repair", label: "Equipment Repair", icon: "🔨" },
    { id: "tree_maintenance", label: "Tree Maintenance", icon: "🌳" },
    { id: "landscaping", label: "Landscaping", icon: "🏞️" },
    { id: "irrigation", label: "Irrigation Systems", icon: "💦" },
  ],
  "Code Enforcement": [
    { id: "graffiti_removal", label: "Graffiti Removal", icon: "🖌️" },
    { id: "vandalism_assessment", label: "Vandalism Assessment", icon: "🔍" },
    { id: "noise_control", label: "Noise Control", icon: "🔇" },
    { id: "bylaw_enforcement", label: "Bylaw Enforcement", icon: "📋" },
  ],
  "Animal Services": [
    { id: "animal_rescue", label: "Animal Rescue", icon: "🐾" },
    { id: "stray_response", label: "Stray Animal Response", icon: "🐕" },
    { id: "pest_control", label: "Pest Control", icon: "🪲" },
    { id: "vet_support", label: "Veterinary Support", icon: "💉" },
  ],
  "Facilities Management": [
    { id: "plumbing", label: "Plumbing", icon: "🚿" },
    { id: "carpentry", label: "Carpentry", icon: "🪚" },
    { id: "electrical_fac", label: "Electrical", icon: "⚡" },
    { id: "building_maintenance", label: "Building Maintenance", icon: "🏛️" },
    { id: "hvac", label: "HVAC", icon: "❄️" },
  ],
  "General Intake": [
    { id: "customer_service", label: "Customer Service", icon: "🤝" },
    { id: "report_processing", label: "Report Processing", icon: "📝" },
    { id: "escalation", label: "Escalation Management", icon: "📈" },
  ],
};

// All skills as a flat list
export const ALL_SKILLS = Object.values(DEPARTMENT_SKILLS).flat();

export function parseSkills(skills: string | null | undefined): string[] {
  if (!skills) return [];
  try {
    const parsed = JSON.parse(skills);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function serializeSkills(skills: string[]): string {
  return JSON.stringify(skills);
}

export function getSkillDef(skillId: string): SkillDef | undefined {
  return ALL_SKILLS.find((s) => s.id === skillId);
}

// How well does a staff member match a given category?
export function skillMatchScore(
  staffSkills: string[],
  department: string | null
): number {
  if (!department) return 0;
  const departmentSkills = DEPARTMENT_SKILLS[department] ?? [];
  const departmentSkillIds = departmentSkills.map((s) => s.id);
  const matches = staffSkills.filter((s) => departmentSkillIds.includes(s));
  return departmentSkills.length > 0 ? matches.length / departmentSkills.length : 0;
}
