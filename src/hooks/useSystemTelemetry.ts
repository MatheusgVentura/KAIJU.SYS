import { useEffect, useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { INITIAL_METRICS, INITIAL_PROCESSES } from "../data/mockSystem";
import type {
  HardwareMetric,
  PollIntervalLabel,
  ProcessItem,
  SystemSnapshot,
} from "../types/system";

export interface LiveTelemetryState {
  isLive: boolean;
  snapshot: SystemSnapshot | null;
  healthScore: number;
  statusLabel: string;
  headline: string;
  summary: string;
  uptimeFormatted: string;
  powerPlan: string;
  metrics: HardwareMetric[];
  processes: ProcessItem[];
  cpuHistory: number[];
  gpuHistory: number[];
  cpuMeta: string;
  gpuMeta: string;
  ramSubtitle: string;
  diskSubtitle: string;
}

const INTERVAL_MS: Record<PollIntervalLabel, number> = {
  "1.0s": 1000,
  "2.0s": 2000,
  "5.0s": 5000,
};

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) {
    return `${days}d ${String(hours).padStart(2, "0")}h`;
  }
  return `${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m`;
}

function computeHealthDiagnosis(snap: SystemSnapshot): {
  score: number;
  statusLabel: string;
  headline: string;
  summary: string;
} {
  let score = 100;
  const issues: string[] = [];

  if (snap.cpu.usagePercent >= 85) {
    score -= 18;
    issues.push(`Processador sob carga alta (${snap.cpu.usagePercent}%)`);
  } else if (snap.cpu.usagePercent >= 65) {
    score -= 7;
  }

  if (snap.cpu.temperatureC !== null) {
    if (snap.cpu.temperatureC >= 85) {
      score -= 22;
      issues.push(`CPU quente (${snap.cpu.temperatureC}°C)`);
    } else if (snap.cpu.temperatureC >= 75) {
      score -= 10;
      issues.push(`CPU aquecida (${snap.cpu.temperatureC}°C)`);
    }
  }

  if (snap.gpu.temperatureC !== null) {
    if (snap.gpu.temperatureC >= 83) {
      score -= 18;
      issues.push(`Placa de vídeo quente (${snap.gpu.temperatureC}°C)`);
    } else if (snap.gpu.temperatureC >= 75) {
      score -= 8;
    }
  }

  if (snap.ram.usagePercent >= 90) {
    score -= 20;
    issues.push(`Memória RAM quase cheia (${snap.ram.usagePercent}%)`);
  } else if (snap.ram.usagePercent >= 80) {
    score -= 10;
    issues.push(`Memória RAM elevada (${snap.ram.usagePercent}%)`);
  } else if (snap.ram.usagePercent >= 65) {
    score -= 4;
  }

  if (snap.primaryDisk.usagePercent >= 92) {
    score -= 18;
    issues.push(
      `Disco ${snap.primaryDisk.mount.replace("\\", "")} crítico (${snap.primaryDisk.usagePercent}%)`,
    );
  } else if (snap.primaryDisk.usagePercent >= 82) {
    score -= 8;
    issues.push(
      `Disco ${snap.primaryDisk.mount.replace("\\", "")} em ${snap.primaryDisk.usagePercent}% — limpeza segura recomendada`,
    );
  }

  const finalScore = Math.max(15, Math.min(100, Math.round(score)));
  const statusLabel =
    finalScore < 60 ? "Crítico" : finalScore < 75 ? "Atenção" : "Saudável";

  if (issues.length === 0) {
    return {
      score: finalScore,
      statusLabel,
      headline: "Operando com folga.",
      summary:
        "Processador, memória e armazenamento estão leves e equilibrados no momento.",
    };
  }

  const headline =
    finalScore < 60
      ? "Atenção imediata recomendada."
      : finalScore < 75
        ? "Alguns pontos merecem cuidado."
        : "Operando com folga.";

  return {
    score: finalScore,
    statusLabel,
    headline,
    summary: `${issues.join(". ")}.`,
  };
}

export function useSystemTelemetry(
  pollInterval: PollIntervalLabel,
): LiveTelemetryState {
  const [snapshot, setSnapshot] = useState<SystemSnapshot | null>(null);
  const [cpuHistory, setCpuHistory] = useState<number[]>([
    18, 22, 19, 28, 24, 30, 26, 25, 24,
  ]);
  const [gpuHistory, setGpuHistory] = useState<number[]>([
    10, 12, 9, 14, 12, 11, 13, 12, 12,
  ]);

  useEffect(() => {
    let active = true;

    async function fetchSnapshot() {
      if (document.hidden) return;
      try {
        const data = await invoke<SystemSnapshot>("get_system_snapshot");
        if (!active) return;
        setSnapshot(data);
        setCpuHistory((prev) => [...prev.slice(-23), data.cpu.usagePercent]);
        if (data.gpu.usagePercent !== null) {
          const gpuVal = data.gpu.usagePercent;
          setGpuHistory((prev) => [...prev.slice(-23), gpuVal]);
        }
      } catch {
        // Preview fora do Tauri (navegador) mantém dados de demonstração
      }
    }

    fetchSnapshot();
    const timer = window.setInterval(fetchSnapshot, INTERVAL_MS[pollInterval]);
    const onVisibility = () => {
      if (!document.hidden) fetchSnapshot();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [pollInterval]);

  return useMemo(() => {
    if (!snapshot) {
      return {
        isLive: false,
        snapshot: null,
        healthScore: 92,
        statusLabel: "Saudável",
        headline: "Operando com folga.",
        summary:
          "CPU, GPU e memória estão frias e leves. Apenas o Disco C: atingiu 84% — limpeza segura recomendada.",
        uptimeFormatted: "03h 14m",
        powerPlan: "Equilibrado",
        metrics: INITIAL_METRICS,
        processes: INITIAL_PROCESSES,
        cpuHistory,
        gpuHistory,
        cpuMeta: "46°C  •  3.8 GHz",
        gpuMeta: "39°C  •  1.8 / 12 GB",
        ramSubtitle: "15.4 / 32 GB",
        diskSubtitle: "160 GB livres de 1 TB",
      };
    }

    const diag = computeHealthDiagnosis(snapshot);
    const cpuFreqText =
      snapshot.cpu.frequencyGhz > 0
        ? `${snapshot.cpu.frequencyGhz.toFixed(2)} GHz`
        : `${snapshot.cpu.logicalCores} threads`;

    const cpuMeta =
      snapshot.cpu.temperatureC !== null
        ? `${snapshot.cpu.temperatureC}°C  •  ${cpuFreqText}`
        : `${cpuFreqText}  •  ${snapshot.cpu.physicalCores}C/${snapshot.cpu.logicalCores}T`;

    const gpuParts: string[] = [];
    if (snapshot.gpu.temperatureC !== null) {
      gpuParts.push(`${snapshot.gpu.temperatureC}°C`);
    }
    if (
      snapshot.gpu.vramUsedGb !== null &&
      snapshot.gpu.vramTotalGb !== null
    ) {
      gpuParts.push(
        `${snapshot.gpu.vramUsedGb.toFixed(1)} / ${snapshot.gpu.vramTotalGb.toFixed(0)} GB`,
      );
    } else if (snapshot.gpu.vramTotalGb !== null) {
      gpuParts.push(`${snapshot.gpu.vramTotalGb.toFixed(0)} GB VRAM`);
    }
    const gpuMeta =
      gpuParts.length > 0 ? gpuParts.join("  •  ") : "Sensor integrado";

    const diskMount = snapshot.primaryDisk.mount.replace("\\", "") || "C:";
    const diskWarn = snapshot.primaryDisk.usagePercent >= 82;
    const ramWarn = snapshot.ram.usagePercent >= 82;
    const cpuWarn =
      snapshot.cpu.usagePercent >= 85 ||
      (snapshot.cpu.temperatureC !== null && snapshot.cpu.temperatureC >= 80);

    const metrics: HardwareMetric[] = [
      {
        id: "cpu",
        label: "PROCESSADOR",
        usagePercent: snapshot.cpu.usagePercent,
        secondaryValue:
          snapshot.cpu.temperatureC !== null
            ? `${snapshot.cpu.temperatureC}°C`
            : cpuFreqText,
        humanStatus:
          snapshot.cpu.usagePercent >= 80
            ? "Carga elevada agora"
            : snapshot.cpu.usagePercent >= 45
              ? "Em atividade moderada"
              : "Trabalhando com folga",
        hardwareSummary: snapshot.cpu.name,
        technicalDetails: [
          `${snapshot.cpu.physicalCores} Núcleos / ${snapshot.cpu.logicalCores} Threads`,
          `Clock ${cpuFreqText}`,
          snapshot.cpu.temperatureC !== null
            ? `Temp ${snapshot.cpu.temperatureC}°C`
            : "Sensor térmico via driver OEM",
        ],
        explanation:
          "É o cérebro do PC. Quanto menor o uso em repouso e a temperatura, mais ágil tudo responde.",
        isWarning: cpuWarn,
      },
      {
        id: "gpu",
        label: "PLACA DE VÍDEO",
        usagePercent: snapshot.gpu.usagePercent ?? 0,
        secondaryValue:
          snapshot.gpu.temperatureC !== null
            ? `${snapshot.gpu.temperatureC}°C`
            : "Ativa",
        humanStatus:
          snapshot.gpu.usagePercent === null
            ? "Detectada no sistema"
            : snapshot.gpu.temperatureC !== null &&
                snapshot.gpu.temperatureC >= 80
              ? "Temperatura alta"
              : "Temperatura ideal",
        hardwareSummary: snapshot.gpu.name,
        technicalDetails: [
          snapshot.gpu.clockMhz
            ? `Core ${snapshot.gpu.clockMhz} MHz`
            : `Fonte: ${snapshot.gpu.source}`,
          snapshot.gpu.vramTotalGb
            ? `VRAM ${snapshot.gpu.vramUsedGb?.toFixed(1) ?? "—"} / ${snapshot.gpu.vramTotalGb.toFixed(0)} GB`
            : "VRAM compartilhada",
          snapshot.gpu.temperatureC !== null
            ? `Temp ${snapshot.gpu.temperatureC}°C`
            : "Temp não exposta",
        ],
        explanation:
          "Responsável por jogos, vídeos e renderização gráfica. Temperaturas abaixo de 75°C são ideais.",
        isWarning:
          snapshot.gpu.temperatureC !== null && snapshot.gpu.temperatureC >= 80,
      },
      {
        id: "ram",
        label: "MEMÓRIA RAM",
        usagePercent: snapshot.ram.usagePercent,
        secondaryValue: `${snapshot.ram.usedGb.toFixed(1)} GB`,
        humanStatus: ramWarn
          ? "Memória quase cheia — feche abas pesadas"
          : snapshot.ram.usagePercent >= 65
            ? "Uso moderado de memória"
            : "Espaço confortável para abas e apps",
        hardwareSummary: `${snapshot.ram.totalGb.toFixed(0)} GB instalados`,
        technicalDetails: [
          `Em uso: ${snapshot.ram.usedGb.toFixed(1)} GB / ${snapshot.ram.totalGb.toFixed(1)} GB`,
          `Livre: ${Math.max(0, snapshot.ram.totalGb - snapshot.ram.usedGb).toFixed(1)} GB`,
        ],
        explanation:
          "Onde ficam os programas e abas abertas agora. Só costuma causar travamentos acima de 85%.",
        isWarning: ramWarn,
      },
      {
        id: "disk",
        label: `DISCO PRINCIPAL (${diskMount})`,
        usagePercent: snapshot.primaryDisk.usagePercent,
        secondaryValue: `${snapshot.primaryDisk.freeGb.toFixed(0)} GB livres`,
        humanStatus: diskWarn
          ? "Próximo do limite de 85% — limpeza segura recomendada"
          : "Espaço livre saudável",
        hardwareSummary: `${snapshot.primaryDisk.fsType || "NTFS"} • ${snapshot.primaryDisk.usedGb.toFixed(0)} / ${snapshot.primaryDisk.totalGb.toFixed(0)} GB`,
        technicalDetails: [
          `Volume ${snapshot.primaryDisk.mount}`,
          `Sistema de arquivos ${snapshot.primaryDisk.fsType || "NTFS"}`,
          `${snapshot.disks.length} unidade(s) montada(s)`,
        ],
        explanation:
          "SSDs perdem desempenho acima de 85% cheios. Remover arquivos temporários devolve espaço sem tocar nos seus dados.",
        isWarning: diskWarn,
      },
    ];

    const maxMem = Math.max(
      0.1,
      ...snapshot.topProcesses.map((p) => p.memoryGb),
    );
    const processes: ProcessItem[] = snapshot.topProcesses.map((p) => ({
      pid: p.pid,
      name: p.name,
      context: p.cpuPercent >= 5 ? "Em atividade" : "Em segundo plano",
      memoryGb: p.memoryGb,
      cpuPercent: p.cpuPercent,
      impactPercent: Math.round((p.memoryGb / maxMem) * 100),
    }));

    return {
      isLive: true,
      snapshot,
      healthScore: diag.score,
      statusLabel: diag.statusLabel,
      headline: diag.headline,
      summary: diag.summary,
      uptimeFormatted: formatUptime(snapshot.uptimeSeconds),
      powerPlan: snapshot.powerPlan,
      metrics,
      processes,
      cpuHistory,
      gpuHistory,
      cpuMeta,
      gpuMeta,
      ramSubtitle: `${snapshot.ram.usedGb.toFixed(1)} / ${snapshot.ram.totalGb.toFixed(0)} GB`,
      diskSubtitle: `${snapshot.primaryDisk.freeGb.toFixed(0)} GB livres de ${snapshot.primaryDisk.totalGb.toFixed(0)} GB`,
    };
  }, [snapshot, cpuHistory, gpuHistory]);
}
