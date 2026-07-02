import { describe, it, expect } from "vitest";
import { categorize } from "../src/lib/categorize";

describe("categorize()", () => {
  // --- Category matching ---
  it("identifies roads_sidewalks from pothole", () => {
    const result = categorize("There is a massive pothole on Main Street");
    expect(result.category).toBe("roads_sidewalks");
    expect(result.isPossibleEmergency).toBe(false);
  });

  it("identifies roads_sidewalks from pavement crack", () => {
    const result = categorize("The pavement is cracked and dangerous near the school");
    expect(result.category).toBe("roads_sidewalks");
  });

  it("identifies street_lighting from dark streetlight", () => {
    const result = categorize("The streetlight on Oak Avenue is out, the area is completely dark");
    expect(result.category).toBe("street_lighting");
  });

  it("identifies street_lighting from lamp post", () => {
    const result = categorize("Broken lamp post outside the mall");
    expect(result.category).toBe("street_lighting");
  });

  it("identifies waste_sanitation from illegal dumping", () => {
    const result = categorize("Someone has been dumping garbage near the river");
    expect(result.category).toBe("waste_sanitation");
  });

  it("identifies waste_sanitation from overflowing bin", () => {
    const result = categorize("The bin on Park Road has been overflowing with rubbish for days");
    expect(result.category).toBe("waste_sanitation");
  });

  it("identifies water_sewer from water leak", () => {
    const result = categorize("There is a water leak at the corner of Elm St");
    expect(result.category).toBe("water_sewer");
  });

  it("identifies water_sewer from burst pipe", () => {
    const result = categorize("A burst pipe is flooding the pavement");
    expect(result.category).toBe("water_sewer");
  });

  it("identifies water_sewer from sewer blockage", () => {
    const result = categorize("Sewage is overflowing from the drain on 5th Avenue");
    expect(result.category).toBe("water_sewer");
  });

  it("identifies parks_public_spaces from playground", () => {
    const result = categorize("The swing in the playground is broken and dangerous for kids");
    expect(result.category).toBe("parks_public_spaces");
  });

  it("identifies parks_public_spaces from fallen tree", () => {
    const result = categorize("A large tree has fallen across the footpath in the park");
    expect(result.category).toBe("parks_public_spaces");
  });

  it("identifies graffiti_vandalism from graffiti", () => {
    const result = categorize("Graffiti has been sprayed all over the subway wall");
    expect(result.category).toBe("graffiti_vandalism");
  });

  it("identifies graffiti_vandalism from vandalism", () => {
    const result = categorize("Kids have vandalized and spray painted the wall");
    expect(result.category).toBe("graffiti_vandalism");
  });

  it("identifies animal_control from stray dog", () => {
    const result = categorize("There are stray dogs roaming outside the school and the children are scared");
    expect(result.category).toBe("animal_control");
  });

  it("identifies noise_nuisance from loud music", () => {
    const result = categorize("Loud music playing every night, impossible to sleep");
    expect(result.category).toBe("noise_nuisance");
  });

  it("identifies noise_nuisance from alarm", () => {
    const result = categorize("A car alarm has been going off for 6 hours straight");
    expect(result.category).toBe("noise_nuisance");
  });

  it("identifies public_facilities from broken bench", () => {
    const result = categorize("The bench near the bus stop is broken and dangerous");
    expect(result.category).toBe("public_facilities");
  });

  it("falls back to other when nothing matches", () => {
    const result = categorize("Something unusual happened here");
    expect(result.category).toBe("other");
    expect(result.confidence).toBe("low");
  });

  // --- Emergency detection ---
  it("flags fire as emergency", () => {
    const result = categorize("There is a fire burning near the petrol station");
    expect(result.isPossibleEmergency).toBe(true);
  });

  it("flags gas leak as emergency", () => {
    const result = categorize("I can smell gas leak from the pipe outside");
    expect(result.isPossibleEmergency).toBe(true);
  });

  it("flags downed power line as emergency", () => {
    const result = categorize("A power line is down across the road after the storm");
    expect(result.isPossibleEmergency).toBe(true);
  });

  it("flags injured person as emergency", () => {
    const result = categorize("Someone is injured and trapped in the collapsed building");
    expect(result.isPossibleEmergency).toBe(true);
  });

  it("flags major flooding as emergency", () => {
    const result = categorize("Flooding into homes on Riverside Drive, families trapped");
    expect(result.isPossibleEmergency).toBe(true);
  });

  it("does not flag a normal water leak as emergency", () => {
    const result = categorize("Small water leak from the pipe at the corner");
    expect(result.isPossibleEmergency).toBe(false);
  });

  // --- Confidence ---
  it("returns high confidence for strong keyword match", () => {
    const result = categorize("pothole pothole pothole road crack pavement");
    expect(result.confidence).toBe("high");
  });

  it("returns low confidence for no keyword match", () => {
    const result = categorize("something weird on my street");
    expect(result.confidence).toBe("low");
  });

  // --- Normalization ---
  it("handles upper case input", () => {
    const result = categorize("HUGE POTHOLE ON MAIN ROAD");
    expect(result.category).toBe("roads_sidewalks");
  });

  it("handles punctuation in input", () => {
    const result = categorize("Water leak! There's a burst pipe...");
    expect(result.category).toBe("water_sewer");
  });
});
