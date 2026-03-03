import { Scenario, DisasterPlan, RiskLevel } from "../types";

export function runRuleBasedSimulation(scenario: Scenario): DisasterPlan {
  const description = scenario.description.toLowerCase();
  const riskZones = [];
  const evacuationRoutes = [];
  const shelters = [];
  const resourceRecommendations = [];
  const summaryParts = ["Gemini is offline. Rule-based fallback activated."];

  const userLoc = scenario.userLocation || { lat: 13.11, lng: 80.15 };

  // Simple keyword matching
  if (description.includes("flood") || description.includes("rain")) {
    summaryParts.push("Flood protocols engaged. High ground evacuation recommended.");
    riskZones.push({
      id: "flood-z1",
      name: "Low-lying Area",
      center: { lat: userLoc.lat, lng: userLoc.lng },
      radius: 1000,
      risk: RiskLevel.HIGH,
      reason: "Historical flood zone. Immediate evacuation required."
    });
    resourceRecommendations.push({
      type: "Rescue Boats",
      requiredCount: 10,
      deploymentPlan: "Deploy to low-lying residential areas for immediate extraction.",
      priority: RiskLevel.HIGH,
      shortfallAnalysis: "Critical need for water-based rescue units."
    });
    shelters.push({
      id: "s1",
      name: "High School Shelter",
      location: { lat: 13.12, lng: 80.16 },
      capacity: 500,
      currentOccupancy: 50,
      status: "safe" as const
    });
  }

  if (description.includes("fire") || description.includes("smoke")) {
    summaryParts.push("Fire hazard detected. Maintain distance from industrial zones.");
    riskZones.push({
      id: "fire-z1",
      name: "Industrial Sector",
      center: { lat: userLoc.lat + 0.02, lng: userLoc.lng - 0.01 },
      radius: 800,
      risk: RiskLevel.HIGH,
      reason: "Active fire reported. High risk of explosion."
    });
    resourceRecommendations.push({
      type: "Fire Trucks",
      requiredCount: 5,
      deploymentPlan: "Establish perimeter around industrial sector to prevent spread.",
      priority: RiskLevel.HIGH,
      shortfallAnalysis: "Specialized chemical fire suppression required."
    });
  }

  if (description.includes("earthquake") || description.includes("quake")) {
    summaryParts.push("Seismic activity detected. Avoid tall structures.");
    riskZones.push({
      id: "quake-z1",
      name: "Old Town",
      center: { lat: userLoc.lat - 0.01, lng: userLoc.lng - 0.02 },
      radius: 1200,
      risk: RiskLevel.MEDIUM,
      reason: "Unstable structures. Safe zones established in parks."
    });
    resourceRecommendations.push({
      type: "Medical Teams",
      requiredCount: 8,
      deploymentPlan: "Setup mobile clinics in designated safe zones.",
      priority: RiskLevel.MEDIUM,
      shortfallAnalysis: "Trauma care specialists needed for structural collapse injuries."
    });
  }

  return {
    summary: summaryParts.join(" "),
    riskZones,
    evacuationRoutes,
    shelters,
    resourceAllocations: [],
    resourceRecommendations,
    agentAnalyses: [
      {
        role: "Rule Engine",
        analysis: "Automated keyword-based response due to connectivity loss.",
        recommendations: ["Follow local emergency broadcasts", "Check shelter status"],
        confidence: 0.5,
        assumptions: ["Keywords accurately reflect disaster type"]
      }
    ],
    timestamp: Date.now(),
    isFallback: true
  };
}
