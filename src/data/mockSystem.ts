import type {
  AiProviderConfig,
  AuditEntry,
  GuidedAction,
  HardwareMetric,
  OptimizationProposal,
  ProcessItem,
} from "../types/system";

export const INITIAL_METRICS: HardwareMetric[] = [
  {
    id: "cpu",
    label: "PROCESSADOR",
    usagePercent: 24,
    secondaryValue: "46°C",
    humanStatus: "Folgado",
    hardwareSummary: "AMD Ryzen 7 5800X • 3.8 GHz",
    technicalDetails: ["8 Núcleos / 16 Threads", "Clock Boost 4.7 GHz", "Vcore 1.18V • 42W"],
    explanation:
      "É o cérebro do PC. Quanto menor o uso e a temperatura (ideal abaixo de 75°C), mais suave tudo funciona.",
  },
  {
    id: "gpu",
    label: "PLACA DE VÍDEO",
    usagePercent: 12,
    secondaryValue: "39°C",
    humanStatus: "Temperatura ideal",
    hardwareSummary: "NVIDIA RTX 4070 • 1.8 / 12 GB",
    technicalDetails: ["VRAM 1.8 / 12.0 GB GDDR6X", "Core 210 MHz (Idle)", "Fan 0 RPM (Zero-dB)"],
    explanation:
      "Responsável por jogos, vídeos e gráficos. Temperatura abaixo de 70°C em uso leve é excelente.",
  },
  {
    id: "ram",
    label: "MEMÓRIA RAM",
    usagePercent: 48,
    secondaryValue: "15.4 GB",
    humanStatus: "Espaço de sobra",
    hardwareSummary: "32 GB DDR4 • 3200 MHz",
    technicalDetails: ["Em uso: 15.4 GB / 32.0 GB", "Dual Channel • XMP 3200 MT/s", "Cache Standby: 6.2 GB"],
    explanation:
      "Onde ficam os programas e abas abertas no momento. Só causa lentidão quando passa de 85%.",
  },
  {
    id: "disk",
    label: "DISCO C:",
    usagePercent: 84,
    secondaryValue: "160 GB livres",
    humanStatus: "Quase cheio — limpeza recomendada",
    hardwareSummary: "NVMe SSD • 840 / 1000 GB",
    technicalDetails: ["Saúde SMART: 98% • 38°C", "PCIe 4.0 x4 NVMe", "Temporários detectados: ~1.8 GB"],
    explanation:
      "SSDs ficam mais lentos quando passam de 85% de ocupação. Remover arquivos temporários devolve fôlego sem apagar seus dados.",
    isWarning: true,
  },
];

export const INITIAL_PROCESSES: ProcessItem[] = [
  {
    pid: 14820,
    name: "Google Chrome",
    context: "14 abas abertas",
    memoryGb: 2.4,
    cpuPercent: 4.2,
    impactPercent: 78,
  },
  {
    pid: 6144,
    name: "Discord",
    context: "Segundo plano",
    memoryGb: 0.42,
    cpuPercent: 1.1,
    impactPercent: 22,
  },
  {
    pid: 8912,
    name: "Spotify",
    context: "Áudio ativo",
    memoryGb: 0.28,
    cpuPercent: 0.6,
    impactPercent: 15,
  },
  {
    pid: 3120,
    name: "Windows Defender",
    context: "Proteção nativa",
    memoryGb: 0.19,
    cpuPercent: 0.8,
    impactPercent: 11,
  },
  {
    pid: 5408,
    name: "Explorer.exe",
    context: "Interface do sistema",
    memoryGb: 0.14,
    cpuPercent: 0.3,
    impactPercent: 8,
  },
];

export const GUIDED_ACTIONS: GuidedAction[] = [
  {
    id: "gaming",
    title: "Preparar sistema para jogos",
    description: "Ajuste de plano de energia e apps em segundo plano",
    prompt:
      "Quero jogar sem travar. Meu computador está pronto ou vale ajustar alguma coisa?",
  },
  {
    id: "disk-cleanup",
    title: "Liberar espaço no Disco C:",
    description: "Remove temporários com backup — sem tocar nos seus dados",
    prompt:
      "Meu Disco C: está em 84%. O que posso limpar com segurança sem perder nenhum arquivo pessoal?",
  },
  {
    id: "startup",
    title: "Acelerar inicialização do Windows",
    description: "Revisa programas que atrasam o boot",
    prompt:
      "Quais programas que abrem junto com o Windows posso desativar para ligar mais rápido?",
  },
];

export const INITIAL_PROPOSAL: OptimizationProposal = {
  id: "prop-power-high",
  title: "Ativar plano de energia Alto Desempenho",
  risk: "Baixo",
  reversible: true,
  humanImpact:
    "Mantém a frequência do processador estável durante jogos, evitando quedas bruscas de FPS. Seu plano atual (Equilibrado) será salvo automaticamente antes da aplicação.",
  technicalCommand: "powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c",
  origin: "Catálogo Rust",
  beforeState: "Equilibrado",
  afterState: "Alto Desempenho",
  status: "pending",
};

export const INITIAL_AUDIT_ENTRIES: AuditEntry[] = [
  {
    id: "log-1",
    time: "19:48",
    title: "Limpeza segura de arquivos temporários",
    summary: "1.42 GB liberados no Disco C:",
    origin: "Catálogo Rust",
    status: "Aplicada",
    reversible: false,
    command: "kaiju::actions::clean_temp_files --scope user-temp",
    stdout: "Removidos 1.248 arquivos temporarios (1.42 GB liberados, exit code 0)",
    rollbackNote: "Arquivos temporários de cache não requerem restauração; nenhum documento pessoal foi alterado.",
  },
  {
    id: "log-2",
    time: "19:42",
    title: "Desabilitar Spotify na inicialização",
    summary: "Antes: Habilitado → Depois: Desabilitado",
    origin: "Catálogo Rust",
    status: "Aplicada",
    reversible: true,
    command: "kaiju::actions::startup_toggle --app Spotify --state disabled",
    stdout: "Entrada HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\\Spotify arquivada (exit code 0)",
    rollbackNote:
      "Snapshot salvo em SQLite local. Ao clicar em Desfazer, o Spotify volta a iniciar com o Windows.",
  },
  {
    id: "log-3",
    time: "19:30",
    title: "Ajuste avançado de telemetria do sistema",
    summary: "Cancelado manualmente pelo usuário",
    origin: "PowerShell",
    status: "Recusada",
    reversible: false,
    command: "Set-Service DiagTrack -StartupType Disabled",
    stdout: "Acao recusada pelo usuario antes da execucao.",
    rollbackNote: "Nenhuma alteração foi aplicada ao sistema operacional.",
  },
];

export const INITIAL_PROVIDERS: AiProviderConfig[] = [
  {
    id: "gemini",
    name: "Google Gemini",
    defaultModel: "gemini-2.5-flash",
    availableModels: [
      "gemini-2.5-pro",
      "gemini-2.5-flash",
      "gemini-2.5-flash-lite",
      "gemini-2.0-flash",
    ],
    connected: false,
    maskedKey: "",
  },
  {
    id: "openai",
    name: "OpenAI (GPT)",
    defaultModel: "gpt-5-mini",
    availableModels: [
      "gpt-5",
      "gpt-5-mini",
      "gpt-4.1",
      "gpt-4.1-mini",
      "o3",
      "o4-mini",
    ],
    connected: false,
    maskedKey: "",
  },
  {
    id: "claude",
    name: "Anthropic Claude",
    defaultModel: "claude-sonnet-4-20250514",
    availableModels: [
      "claude-opus-4-20250514",
      "claude-sonnet-4-20250514",
      "claude-3-7-sonnet-latest",
      "claude-3-5-haiku-latest",
    ],
    connected: false,
    maskedKey: "",
  },
  {
    id: "grok",
    name: "xAI Grok",
    defaultModel: "grok-3-mini",
    availableModels: ["grok-4", "grok-3", "grok-3-mini"],
    connected: false,
    maskedKey: "",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    defaultModel: "deepseek/deepseek-r1:free",
    availableModels: [
      "deepseek/deepseek-r1:free",
      "meta-llama/llama-3.3-70b-instruct:free",
      "google/gemini-2.5-flash",
      "anthropic/claude-sonnet-4",
      "openai/gpt-4.1-mini",
    ],
    connected: false,
    maskedKey: "",
  },
  {
    id: "custom",
    name: "OpenAI-Compatible",
    defaultModel: "llama3.3:latest",
    availableModels: ["llama3.3:latest", "deepseek-r1", "qwen2.5:14b"],
    connected: false,
    maskedKey: "",
    baseUrl: "http://localhost:11434/v1",
  },
];
