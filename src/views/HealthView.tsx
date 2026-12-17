import { useRef, useState } from "react";
import { HelpCircle } from "lucide-react";
import {
  AmbientAurora,
  type HealthAuroraStatus,
} from "../components/ui/AmbientAurora";
import { RadialHealthGauge } from "../components/ui/RadialHealthGauge";
import { SectionRule } from "../components/ui/SectionRule";
import { SparklineChart } from "../components/ui/SparklineChart";
import { useSmoothWheel } from "../hooks/useSmoothWheel";
import type { LiveTelemetryState } from "../hooks/useSystemTelemetry";
import type {
  GuidedAction,
  HardwareMetric,
  PollIntervalLabel,
  ViewMode,
} from "../types/system";

interface HealthViewProps {
  viewMode: ViewMode;
  pollInterval: PollIntervalLabel;
  telemetry: LiveTelemetryState;
  powerPlanOverride?: string | null;
  guidedActions: GuidedAction[];
  onStartGuidedChat: (prompt: string) => void;
}

export function HealthView({
  viewMode,
  pollInterval,
  telemetry,
  powerPlanOverride,
  guidedActions,
  onStartGuidedChat,
}: HealthViewProps) {
  const [expandedHelpId, setExpandedHelpId] = useState<string | null>(null);
  const [showAllProcesses, setShowAllProcesses] = useState(false);
  const processListRef = useRef<HTMLDivElement | null>(null);
  useSmoothWheel(processListRef, showAllProcesses);

  const { metrics, processes } = telemetry;
  const cpu = metrics.find((m) => m.id === "cpu") ?? metrics[0];
  const gpu = metrics.find((m) => m.id === "gpu") ?? metrics[1];
  const ram = metrics.find((m) => m.id === "ram") ?? metrics[2];
  const disk = metrics.find((m) => m.id === "disk") ?? metrics[3];

  const visibleProcesses = showAllProcesses ? processes : processes.slice(0, 4);
  const healthScore = telemetry.healthScore;
  const auroraStatus: HealthAuroraStatus =
    healthScore < 60 ? "critical" : healthScore < 75 ? "warning" : "healthy";
  const displayPowerPlan = powerPlanOverride ?? telemetry.powerPlan;

  function renderLinearModule(metric: HardwareMetric, subtitle: string) {
    const isHelpOpen = expandedHelpId === metric.id;
    const isWarn = Boolean(metric.isWarning);

    return (
      <div className="flex flex-col justify-between gap-3">
        <SectionRule tone={isWarn ? "warn" : "accent"} />

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            <span
              className={`tabular-metrics text-[10px] font-bold tracking-[0.14em] uppercase ${
                isWarn ? "text-signal-warn" : "text-ink-tertiary"
              }`}
            >
              {metric.label}
            </span>
            {viewMode === "simple" && (
              <button
                type="button"
                onClick={() => setExpandedHelpId(isHelpOpen ? null : metric.id)}
                title="Explicação simples"
                className="cursor-pointer text-ink-tertiary transition-colors hover:text-ink-primary"
              >
                <HelpCircle className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <span className="tabular-metrics text-xs text-ink-secondary">
            {subtitle}
          </span>
        </div>

        {/* Percentual + Barra linear de precisão com marcador físico de 85% */}
        <div className="flex items-center gap-4">
          <span className="tabular-metrics w-16 text-[30px] leading-none font-medium tracking-[-0.03em] text-ink-primary">
            {metric.usagePercent}%
          </span>

          <div className="relative flex h-4 flex-1 items-center">
            <div className="h-[6px] w-full overflow-hidden rounded-[2px] bg-hairline">
              <div
                className={`h-full rounded-[2px] transition-all duration-300 ${
                  isWarn ? "bg-signal-warn" : "bg-kaiju-blue"
                }`}
                style={{ width: `${Math.min(100, metric.usagePercent)}%` }}
              />
            </div>
            <span
              aria-hidden="true"
              title="Limite recomendado (85%)"
              className="pointer-events-none absolute top-0 bottom-0 left-[85%] w-px bg-ink-tertiary"
            />
          </div>
        </div>

        {isHelpOpen && viewMode === "simple" ? (
          <p className="text-[11px] leading-4 text-ink-secondary">
            {metric.explanation}
          </p>
        ) : viewMode === "technical" ? (
          <p className="tabular-metrics text-[11px] text-ink-secondary">
            {metric.technicalDetails.join("  •  ")}
          </p>
        ) : (
          <p
            className={`text-xs ${
              isWarn ? "font-medium text-signal-warn" : "text-ink-secondary"
            }`}
          >
            {metric.humanStatus}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="grid flex-1 grid-cols-1 overflow-y-auto bg-canvas lg:grid-cols-12 lg:overflow-hidden">
      {/* COLUNA ESQUERDA (35%): Coluna Heroica com Ambient Aurora dissolvendo sem corte seco */}
      <aside className="relative flex flex-col items-center justify-between gap-7 overflow-hidden bg-canvas px-10 py-9 lg:col-span-4">
        <AmbientAurora status={auroraStatus} />

        <div className="relative z-10 flex w-full items-center justify-between">
          <span className="tabular-metrics text-[10px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
            {telemetry.isLive
              ? "Telemetria ao vivo"
              : "Diagnóstico em tempo real"}
          </span>
          <span className="tabular-metrics text-[10px] font-medium text-kaiju-blue">
            {pollInterval}
          </span>
        </div>

        <div className="relative z-10 flex flex-col items-center gap-6 text-center">
          <RadialHealthGauge
            score={healthScore}
            statusLabel={telemetry.statusLabel}
          />

          <div className="max-w-[330px] space-y-2">
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink-primary">
              {telemetry.headline}
            </h1>
            <p className="text-[13px] leading-5 text-ink-secondary">
              {telemetry.summary}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onStartGuidedChat(
                "Analise o estado atual do meu computador e me diga se existe algum ajuste seguro que traga ganho real.",
              )
            }
            className="cursor-pointer rounded-[6px] bg-ink-primary px-6 py-2.5 text-[13px] font-semibold text-canvas transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
          >
            Analisar meu PC com IA
          </button>
        </div>

        <div className="relative z-10 w-full space-y-4">
          <SectionRule />
          <div className="flex w-full items-center justify-between">
            <div className="space-y-0.5">
              <span className="tabular-metrics block text-[9px] font-bold tracking-[0.13em] text-ink-tertiary uppercase">
                Energia
              </span>
              <span className="text-[13px] font-medium text-ink-primary">
                {displayPowerPlan}
              </span>
            </div>
            <div className="space-y-0.5 text-right">
              <span className="tabular-metrics block text-[9px] font-bold tracking-[0.13em] text-ink-tertiary uppercase">
                Atividade
              </span>
              <span className="tabular-metrics text-[13px] font-medium text-kaiju-blue">
                {telemetry.uptimeFormatted}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* COLUNA DIREITA (65%): Estilo 2 — Recuo Editorial + Micro-Traço Azul (zero grade cruzada) */}
      <div className="flex min-h-0 flex-col gap-7 px-10 py-7 lg:col-span-8 lg:overflow-hidden">
        {/* LINHA 1: CPU e GPU com Sparklines */}
        <section className="grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-2">
          {[
            {
              metric: cpu,
              points: telemetry.cpuHistory,
              meta: telemetry.cpuMeta,
              highlight: true,
            },
            {
              metric: gpu,
              points: telemetry.gpuHistory,
              meta: telemetry.gpuMeta,
              highlight: false,
            },
          ].map(({ metric, points, meta, highlight }) => {
            const isHelpOpen = expandedHelpId === metric.id;
            return (
              <div
                key={metric.id}
                className="flex flex-col justify-between gap-3.5"
              >
                <SectionRule />

                <div className="flex items-center justify-between pt-1">
                  <span className="tabular-metrics text-[10px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
                    {metric.label}
                  </span>
                  {viewMode === "simple" && (
                    <button
                      type="button"
                      onClick={() => setExpandedHelpId(isHelpOpen ? null : metric.id)}
                      title="Explicação simples"
                      className="cursor-pointer text-ink-tertiary transition-colors hover:text-ink-primary"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-baseline justify-between gap-3">
                  <span className="tabular-metrics text-[42px] leading-none font-medium tracking-[-0.04em] text-ink-primary">
                    {metric.usagePercent}%
                  </span>
                  <span
                    className={`tabular-metrics text-[13px] ${
                      highlight ? "font-medium text-kaiju-blue" : "text-ink-secondary"
                    }`}
                  >
                    {meta}
                  </span>
                </div>

                <SparklineChart points={points} height={54} />

                {isHelpOpen && viewMode === "simple" ? (
                  <p className="text-[11px] leading-4 text-ink-secondary">
                    {metric.explanation}
                  </p>
                ) : viewMode === "technical" ? (
                  <p className="tabular-metrics text-[11px] text-ink-secondary">
                    {metric.technicalDetails.join("  •  ")}
                  </p>
                ) : (
                  <p className="text-xs text-ink-secondary">
                    {metric.hardwareSummary.split("•")[0].trim()} • {metric.humanStatus}
                  </p>
                )}
              </div>
            );
          })}
        </section>

        {/* LINHA 2: RAM e DISCO com recuo editorial */}
        <section className="grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-2">
          {renderLinearModule(ram, telemetry.ramSubtitle)}
          {renderLinearModule(disk, telemetry.diskSubtitle)}
        </section>

        {/* LINHA 3: Maiores consumidores + Atalhos guiados (scroll interno sem esticar a janela) */}
        <section className="flex min-h-0 flex-1 flex-col gap-3">
          <SectionRule />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-3">
              <h2 className="tabular-metrics text-[10px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
                Maiores consumidores agora
              </h2>
              <button
                type="button"
                onClick={() => setShowAllProcesses((v) => !v)}
                className="cursor-pointer text-[11px] text-ink-secondary transition-colors hover:text-ink-primary"
              >
                {showAllProcesses ? "Recolher" : "Ver todos"}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-[11.5px]">
              {guidedActions.map((act, idx) => (
                <div key={act.id} className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onStartGuidedChat(act.prompt)}
                    className="cursor-pointer font-medium text-kaiju-blue transition-opacity hover:opacity-80"
                  >
                    {act.id === "gaming"
                      ? "Preparar para jogos"
                      : act.id === "disk-cleanup"
                        ? "Limpar Disco C:"
                        : "Acelerar boot →"}
                  </button>
                  {idx < guidedActions.length - 1 && (
                    <span className="text-hairline" aria-hidden="true">
                      •
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div
            ref={processListRef}
            className={`divide-y divide-hairline-soft overscroll-contain pr-1.5 ${
              showAllProcesses
                ? "min-h-0 flex-1 overflow-y-auto scroll-smooth pb-3"
                : "overflow-hidden"
            }`}
            style={
              showAllProcesses
                ? {
                    maskImage:
                      "linear-gradient(to bottom, black 0%, black 86%, transparent 100%)",
                    WebkitMaskImage:
                      "linear-gradient(to bottom, black 0%, black 86%, transparent 100%)",
                  }
                : undefined
            }
          >
            {visibleProcesses.map((proc) => (
              <div
                key={proc.pid}
                className="flex items-center justify-between py-2.5 transition-colors hover:bg-surface/60"
              >
                <div className="flex items-center gap-3">
                  <span className="text-[13px] font-medium text-ink-primary">
                    {proc.name}
                  </span>
                  <span className="text-xs text-ink-tertiary">
                    {proc.context}
                  </span>
                </div>

                <div className="flex items-center gap-9">
                  {viewMode === "technical" && (
                    <span className="tabular-metrics w-14 text-right text-[11px] text-ink-tertiary">
                      PID {proc.pid}
                    </span>
                  )}
                  <span className="tabular-metrics w-16 text-right text-xs font-medium text-ink-primary">
                    {proc.memoryGb.toFixed(2)} GB
                  </span>
                  <span className="tabular-metrics w-12 text-right text-xs text-ink-secondary">
                    {proc.cpuPercent.toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
