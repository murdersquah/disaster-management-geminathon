export enum RiskLevel {
  HIGH = "High",
  MEDIUM = "Medium",
  LOW = "Low"
}

export interface RiskZone {
  id: string;
  name: string;
  center: { lat: number; lng: number };
  radius: number; // in meters
  risk: RiskLevel;
  reason: string;
}

export interface EvacuationRoute {
  id: string;
  name: string;
  path: { lat: number; lng: number }[];
  status: "open" | "blocked";
  type: "safe" | "dangerous" | "standard";
  reason?: string;
  historicalContext?: string;
}

export interface Shelter {
  id: string;
  name: string;
  location: { lat: number; lng: number };
  capacity: number;
  currentOccupancy: number;
  status: "safe" | "at-risk";
}

export interface Resource {
  id: string;
  type: string;
  total: number;
  assigned: number;
  location?: { lat: number; lng: number };
}

export interface AgentAnalysis {
  role: string;
  analysis: string;
  recommendations: string[];
  confidence: number;
  assumptions: string[];
}

export type ViewType = 'home' | 'resources' | 'map' | 'signals' | 'mesh' | 'analysis';

export interface Signal {
  id: string;
  sourceType: "social" | "sensor" | "satellite" | "call" | "mesh";
  disasterType: string;
  credibilityScore: number;
  explanation: string;
  contradictionFlag: boolean;
  duplicateClusterId?: string;
  timestamp: string;
  location?: { lat: number; lng: number };
  content: string;
  usedByAI?: boolean;
}

export interface MeshMessage {
  id: string;
  senderNodeId: string;
  content: string;
  timestamp: string;
  location?: { lat: number; lng: number };
  synced: boolean;
}

export type ConnectivityMode = "online" | "low" | "offline";

export interface ResourceRecommendation {
  type: string;
  requiredCount: number;
  deploymentPlan: string;
  priority: RiskLevel;
  shortfallAnalysis: string;
}

export interface DisasterPlan {
  summary: string;
  riskZones: RiskZone[];
  evacuationRoutes: EvacuationRoute[];
  shelters: Shelter[];
  resourceAllocations: { resourceId: string; amount: number; target: string }[];
  resourceRecommendations: ResourceRecommendation[];
  agentAnalyses: AgentAnalysis[];
  timestamp: number;
  isFallback?: boolean;
}

export interface Scenario {
  description: string;
  image?: string; // base64
  resources: Resource[];
  userLocation?: { lat: number; lng: number };
}
