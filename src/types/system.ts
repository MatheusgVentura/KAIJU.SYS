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

export interface ProposedActionItem {
  id: string;
  actionKind: string;
  title: string;
  risk: string;
  reversible: boolean;
  humanImpact: string;
  technicalCommand: string;
  origin: string;
  params?: Record<string, unknown> | null;
  rollbackCommand?: string | null;
  status?: "pending" | "running" | "approved" | "declined" | "error";
  resultMessage?: string;
}

export interface AuditEntry {
  id: string;
  time: string;
  createdAt?: string;
  title: string;
  summary: string;
  origin: "Catálogo Rust" | "PowerShell" | string;
  status: "Aplicada" | "Revertida" | "Recusada" | "Erro";
  reversible: boolean;
  actionKind?: string;
  command: string;
  stdout: string;
  rollbackNote: string;
}

export type ProviderId =
  | "gemini"
  | "openai"
  | "claude"
  | "grok"
  | "openrouter"
  | "custom";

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

export type PollIntervalLabel = "1.0s" | "2.0s" | "5.0s";

export interface CpuSnapshot {
  name: string;
  usagePercent: number;
  frequencyGhz: number;
  physicalCores: number;
  logicalCores: number;
  temperatureC: number | null;
}

export interface GpuSnapshot {
  name: string;
  usagePercent: number | null;
  temperatureC: number | null;
  vramUsedGb: number | null;
  vramTotalGb: number | null;
  clockMhz: number | null;
  source: string;
}

export interface RamSnapshot {
  usedGb: number;
  totalGb: number;
  usagePercent: number;
}

export interface DiskSnapshot {
  mount: string;
  name: string;
  fsType: string;
  usedGb: number;
  totalGb: number;
  freeGb: number;
  usagePercent: number;
}

export interface ProcessSnapshot {
  pid: number;
  name: string;
  memoryGb: number;
  cpuPercent: number;
}

export interface SystemSnapshot {
  osVersion: string;
  uptimeSeconds: number;
  powerPlan: string;
  cpu: CpuSnapshot;
  gpu: GpuSnapshot;
  ram: RamSnapshot;
  primaryDisk: DiskSnapshot;
  disks: DiskSnapshot[];
  topProcesses: ProcessSnapshot[];
}
