import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { Scenario, DisasterPlan, RiskLevel, AgentAnalysis } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

async function withRetry<T>(fn: () => Promise<T>, retries = 3, delay = 1000): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    if (retries > 0 && (error.status === 503 || error.message?.includes("503") || error.message?.includes("UNAVAILABLE"))) {
      console.warn(`Gemini API 503 error, retrying in ${delay}ms... (${retries} retries left)`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return withRetry(fn, retries - 1, delay * 2);
    }
    throw error;
  }
}

const ROLES = [
  {
    name: "Medical Coordinator",
    instruction: "You are the Medical Coordinator for disaster response. Focus on casualty triage, hospital capacity, medical supply logistics, and health risks (outbreaks, etc.)."
  },
  {
    name: "Infrastructure Analyst",
    instruction: "You are the Infrastructure Analyst. Focus on structural integrity of buildings, bridges, dams, power grids, and water systems. Identify critical failure points."
  },
  {
    name: "Fire & Hazard Planner",
    instruction: "You are the Fire & Hazard Planner. Focus on fire spread, chemical leaks, gas line ruptures, and immediate environmental hazards."
  },
  {
    name: "Logistics Optimizer",
    instruction: "You are the Logistics Optimizer. Focus on the movement of resources, personnel, and evacuees. Identify optimal routes and bottlenecks."
  }
];

const CHIEF_COMMAND_INSTRUCTION = `You are the Chief Command Officer. Your job is to synthesize the reports from the Medical, Infrastructure, Fire/Hazard, and Logistics agents into a single, cohesive Disaster Response Plan. 
You must output a structured JSON response that includes risk zones, evacuation routes, shelters, resource allocations, and resource recommendations.

CRITICAL INSTRUCTIONS:
1. ROAD-FOLLOWING ROUTES: When providing evacuation routes, do NOT use straight lines. Provide a detailed array of coordinates (at least 5-10 points per route) that follow the actual road network of the area.
2. SAFE VS DANGEROUS ROUTES: Explicitly identify 'Safe Routes' (type: 'safe') based on historical disaster data (areas that rarely flood or collapse) and 'Dangerous Routes' (type: 'dangerous') that are predicted to be compromised.
3. PREDICTIVE ANALYSIS: Use the 'reason' fields in risk zones and routes to explain PREDICTED hazards.
4. RESOURCE RECOMMENDATIONS: Based on the scenario, calculate the REQUIRED resources (type and count), deployment plan, priority, and shortfall analysis (comparing required vs available).
5. HEATMAP DESCRIPTIONS: Ensure the 'reason' field for each risk zone is a detailed paragraph explaining the specific threats and predictive findings.

Ensure the plan is actionable and addresses the most critical life-safety issues first.`;

export async function runMultiAgentSimulation(scenario: Scenario): Promise<DisasterPlan> {
  // 1. Run individual agent analyses in parallel
  const agentResults = await Promise.all(ROLES.map(async (role) => {
    const response = await withRetry(() => ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        { text: `Scenario: ${scenario.description}` },
        ...(scenario.image ? [{ inlineData: { data: scenario.image.split(',')[1], mimeType: "image/png" } }] : []),
        { text: `User Current Location: ${scenario.userLocation ? `Lat: ${scenario.userLocation.lat}, Lng: ${scenario.userLocation.lng}` : "Unknown"}` },
        { text: "Use Google Search to find real-time news, predictive data, and HISTORICAL disaster resilience records for this location." }
      ],
      config: {
        systemInstruction: role.instruction + " Perform predictive and historical analysis: identify areas that have historically been safe during similar disasters and those likely to become hazardous in the next 6-12 hours.",
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysis: { type: Type.STRING },
            recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
            confidence: { type: Type.NUMBER },
            assumptions: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["analysis", "recommendations", "confidence", "assumptions"]
        }
      }
    }));

    const data = JSON.parse(response.text || "{}");
    return {
      role: role.name,
      ...data
    } as AgentAnalysis;
  }));

  // 2. Chief Command synthesizes the plan
  const chiefResponse = await withRetry(() => ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      { text: `Scenario: ${scenario.description}` },
      { text: `User Current Location: ${scenario.userLocation ? `Lat: ${scenario.userLocation.lat}, Lng: ${scenario.userLocation.lng}` : "Unknown"}` },
      { text: `Agent Reports: ${JSON.stringify(agentResults)}` },
      { text: `Available Resources: ${JSON.stringify(scenario.resources)}` },
      { text: "Synthesize the final plan. Ensure evacuation routes follow actual roads, start from or lead to the user's current location if relevant, distinguish between 'safe' and 'dangerous' routes, and include historical context for safe paths." }
    ],
    config: {
      systemInstruction: CHIEF_COMMAND_INSTRUCTION,
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          riskZones: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                name: { type: Type.STRING },
                center: {
                  type: Type.OBJECT,
                  properties: { lat: { type: Type.NUMBER }, lng: { type: Type.NUMBER } },
                  required: ["lat", "lng"]
                },
                radius: { type: Type.NUMBER },
                risk: { type: Type.STRING, enum: Object.values(RiskLevel) },
                reason: { type: Type.STRING }
              },
              required: ["id", "name", "center", "radius", "risk", "reason"]
            }
          },
          evacuationRoutes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                name: { type: Type.STRING },
                path: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: { lat: { type: Type.NUMBER }, lng: { type: Type.NUMBER } },
                    required: ["lat", "lng"]
                  }
                },
                status: { type: Type.STRING, enum: ["open", "blocked"] },
                type: { type: Type.STRING, enum: ["safe", "dangerous", "standard"] },
                reason: { type: Type.STRING },
                historicalContext: { type: Type.STRING }
              },
              required: ["id", "name", "path", "status", "type"]
            }
          },
          shelters: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                name: { type: Type.STRING },
                location: {
                  type: Type.OBJECT,
                  properties: { lat: { type: Type.NUMBER }, lng: { type: Type.NUMBER } },
                  required: ["lat", "lng"]
                },
                capacity: { type: Type.NUMBER },
                currentOccupancy: { type: Type.NUMBER },
                status: { type: Type.STRING, enum: ["safe", "at-risk"] }
              },
              required: ["id", "name", "location", "capacity", "currentOccupancy", "status"]
            }
          },
          resourceAllocations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                resourceId: { type: Type.STRING },
                amount: { type: Type.NUMBER },
                target: { type: Type.STRING }
              },
              required: ["resourceId", "amount", "target"]
            }
          },
          resourceRecommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING },
                requiredCount: { type: Type.NUMBER },
                deploymentPlan: { type: Type.STRING },
                priority: { type: Type.STRING, enum: Object.values(RiskLevel) },
                shortfallAnalysis: { type: Type.STRING }
              },
              required: ["type", "requiredCount", "deploymentPlan", "priority", "shortfallAnalysis"]
            }
          }
        },
        required: ["summary", "riskZones", "evacuationRoutes", "shelters", "resourceAllocations", "resourceRecommendations"]
      }
    }
  }));

  const planData = JSON.parse(chiefResponse.text || "{}");
  return {
    ...planData,
    agentAnalyses: agentResults,
    timestamp: Date.now()
  } as DisasterPlan;
}
