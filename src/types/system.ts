export type TabId = "health" | "ai" | "audit" | "preferences";

export type ViewMode = "simple" | "technical";

export interface HardwareMetric {
  id: "cpu" | "gpu" | "ram" | "disk";
  label: string;
  usagePercent: number;
  secondaryValue: string;
  humanStatus: string;
  hardwareSummary: string;
  technicalDetails: string[];
  explanation: string;
  isWarning?: boolean;
}

export interface ProcessItem {
  pid: number;
  name: string;
  context: string;
  memoryGb: number;
  cpuPercent: number;
  impactPercent: number;
}

export interface GuidedAction {
  id: string;
  title: string;
  description: string;
  prompt: string;
}

export type ProposalStatus = "pending" | "approved" | "declined" | "reverted";

export interface OptimizationProposal {
  id: string;
  title: string;
  risk: "Baixo" | "Médio" | "Alto";
  reversible: boolean;
  humanImpact: string;
  technicalCommand: string;
  origin: "Catálogo Rust" | "PowerShell";
  beforeState: string;
  afterState: string;
  status: ProposalStatus;
}

export interface AuditEntry {
  id: string;
  time: string;
  title: string;
  summary: string;
  origin: "Catálogo Rust" | "PowerShell";
  status: "Aplicada" | "Revertida" | "Recusada";
  reversible: boolean;
  command: string;
  stdout: string;
  rollbackNote: string;
}

export type ProviderId = "gemini" | "openai" | "claude" | "grok" | "custom";

export interface AiProviderConfig {
  id: ProviderId;
  name: string;
  defaultModel: string;
  availableModels: string[];
  connected: boolean;
  maskedKey: string;
  baseUrl?: string;
  lastChecked?: string;
}
