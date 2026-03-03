import { GoogleGenAI, Type } from "@google/genai";
import { Signal } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function processSignal(rawContent: string, sourceType: Signal["sourceType"], location?: { lat: number; lng: number }): Promise<Signal> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      { text: `Signal Content: ${rawContent}` },
      { text: `Source: ${sourceType}` },
      { text: `Location: ${location ? JSON.stringify(location) : "Unknown"}` }
    ],
    config: {
      systemInstruction: `You are a Signal Trust Engine for disaster response. Your task is to analyze incoming crisis signals for credibility and misinformation.
      1. Detect duplicates or similar reports.
      2. Detect exaggerated or panic-driven language.
      3. Detect contradictions with common knowledge or other reports.
      4. Assign a Credibility Score (0-100).
      5. Classify the disaster type (fire, flood, earthquake, etc.).
      6. Provide a 2-3 sentence explanation.
      7. Flag contradictions.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          disasterType: { type: Type.STRING },
          credibilityScore: { type: Type.NUMBER },
          explanation: { type: Type.STRING },
          contradictionFlag: { type: Type.BOOLEAN },
          duplicateClusterId: { type: Type.STRING }
        },
        required: ["disasterType", "credibilityScore", "explanation", "contradictionFlag"]
      }
    }
  });

  const analysis = JSON.parse(response.text || "{}");

  return {
    id: Math.random().toString(36).substring(7),
    sourceType,
    disasterType: analysis.disasterType || "unknown",
    credibilityScore: analysis.credibilityScore || 0,
    explanation: analysis.explanation || "No explanation provided.",
    contradictionFlag: !!analysis.contradictionFlag,
    duplicateClusterId: analysis.duplicateClusterId,
    timestamp: new Date().toISOString(),
    location,
    content: rawContent,
    usedByAI: analysis.credibilityScore >= 60
  };
}

export async function batchProcessSignals(rawSignals: { content: string; sourceType: Signal["sourceType"]; location?: { lat: number; lng: number } }[]): Promise<Signal[]> {
  // To optimize, we could batch these in one prompt, but for now we'll do them in parallel with some limit
  const results = await Promise.all(rawSignals.map(s => processSignal(s.content, s.sourceType, s.location)));
  return results;
}
