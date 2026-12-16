import { useState } from "react";
import { ArrowRight, HelpCircle } from "lucide-react";
import { SegmentedMeter } from "../components/ui/SegmentedMeter";
import type {
  GuidedAction,
  HardwareMetric,
  ProcessItem,
  ViewMode,
} from "../types/system";

interface HealthViewProps {
  viewMode: ViewMode;
  powerPlan: string;
  metrics: HardwareMetric[];
  processes: ProcessItem[];
  guidedActions: GuidedAction[];
  onStartGuidedChat: (prompt: string) => void;
}

export function HealthView({
  viewMode,
  powerPlan,
  metrics,
  processes,
  guidedActions,
  onStartGuidedChat,
}: HealthViewProps) {
  const [expandedHelpId, setExpandedHelpId] = useState<string | null>(null);
  const [showAllProcesses, setShowAllProcesses] = useState(false);

  const visibleProcesses = showAllProcesses ? processes : processes.slice(0, 5);

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-canvas">
      {/* ZONA 1 — Ponto Focal Dominante (Editorial Assimétrico) */}
      <section className="flex flex-wrap items-center justify-between gap-8 border-b border-hairline px-10 py-8">
        <div className="flex flex-wrap items-center gap-11">
          <div className="flex flex-col gap-1">
            <span className="tabular-metrics text-[10px] font-bold tracking-[0.15em] text-ink-tertiary uppercase">
              Índice de saúde
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[72px] leading-[0.95] font-bold tracking-[-0.04em] text-ink-primary">
                92
              </span>
              <span className="tabular-metrics text-base text-ink-tertiary">
                /100
              </span>
            </div>
          </div>

          <div className="max-w-[640px] space-y-2">
            <h1 className="text-2xl font-medium tracking-[-0.02em] text-ink-primary">
              Seu computador está operando com folga.
            </h1>
            <p className="text-[13px] leading-5 text-ink-secondary">
              Processador, placa de vídeo e memória estão frios e leves. O único
              ponto de atenção é o Disco C: em 84% — uma limpeza segura pode
              liberar espaço sem apagar arquivos pessoais.
            </p>
          </div>
        </div>

        {/* Metadados do sistema e ação principal à direita */}
        <div className="flex items-center gap-7">
          <div className="flex flex-col items-end gap-0.5">
            <span className="tabular-metrics text-[9px] font-bold tracking-[0.13em] text-ink-tertiary uppercase">
              Plano de energia
            </span>
            <span className="text-[13px] font-medium text-ink-primary">
              {powerPlan}
            </span>
          </div>

          <span className="h-8 w-px bg-hairline" aria-hidden="true" />

          <div className="flex flex-col items-end gap-0.5">
            <span className="tabular-metrics text-[9px] font-bold tracking-[0.13em] text-ink-tertiary uppercase">
              Tempo ligado
            </span>
            <span className="tabular-metrics text-[13px] font-medium text-kaiju-blue">
              03h 14m
            </span>
          </div>

          <span className="h-8 w-px bg-hairline" aria-hidden="true" />

          <button
            type="button"
            onClick={() =>
              onStartGuidedChat(
                "Analise o estado atual do meu computador e me diga se existe algum ajuste seguro que traga ganho real.",
              )
            }
            className="cursor-pointer rounded-[4px] bg-ink-primary px-4 py-2 text-xs font-semibold text-canvas transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
          >
            Analisar com IA
          </button>
        </div>
      </section>

      {/* ZONA 2 — Faixa de Telemetria Modular (4 colunas separadas por hairline 1px) */}
      <section
        aria-label="Telemetria de hardware"
        className="grid grid-cols-1 border-b border-hairline md:grid-cols-2 xl:grid-cols-4"
      >
        {metrics.map((metric, idx) => {
          const isHelpOpen = expandedHelpId === metric.id;
          return (
            <div
              key={metric.id}
              className={`flex min-h-[212px] flex-col justify-between gap-4 px-9 py-6 ${
                idx < metrics.length - 1
                  ? "border-b border-hairline xl:border-r xl:border-b-0"
                  : ""
              }`}
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <span
                    className={`tabular-metrics text-[10px] font-bold tracking-[0.13em] uppercase ${
                      metric.isWarning ? "text-signal-warn" : "text-ink-tertiary"
                    }`}
                  >
                    {metric.label}
                  </span>

                  <div className="flex items-center gap-2">
                    {metric.isWarning && (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-signal-warn"
                        title="Atenção recomendada"
                      />
                    )}
                    {viewMode === "simple" && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedHelpId(isHelpOpen ? null : metric.id)
                        }
                        aria-expanded={isHelpOpen}
                        title="Explicação simples"
                        className="cursor-pointer text-ink-tertiary transition-colors hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-baseline gap-2.5">
                  <span className="tabular-metrics text-[38px] leading-none font-medium tracking-[-0.03em] text-ink-primary">
                    {metric.usagePercent}%
                  </span>
                  <span className="tabular-metrics text-xs text-ink-secondary">
                    {metric.secondaryValue}
                  </span>
                </div>

                <SegmentedMeter
                  percent={metric.usagePercent}
                  segments={26}
                  tone={metric.isWarning ? "warn" : "accent"}
                />
              </div>

              {/* Camada Humana vs Camada Técnica */}
              {isHelpOpen && viewMode === "simple" ? (
                <p className="text-[11px] leading-4 text-ink-secondary">
                  {metric.explanation}
                </p>
              ) : viewMode === "technical" ? (
                <div className="space-y-1">
                  {metric.technicalDetails.map((line) => (
                    <p
                      key={line}
                      className="tabular-metrics text-[11px] text-ink-secondary"
                    >
                      {line}
                    </p>
                  ))}
                </div>
              ) : (
                <div className="space-y-0.5">
                  <p
                    className={`text-xs font-medium ${
                      metric.isWarning ? "text-signal-warn" : "text-ink-primary"
                    }`}
                  >
                    {metric.humanStatus}
                  </p>
                  <p className="tabular-metrics text-[11px] text-ink-tertiary">
                    {metric.hardwareSummary}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* ZONA 3 — Divisão Assimétrica 62% / 38% */}
      <section className="grid flex-1 grid-cols-1 lg:grid-cols-12">
        {/* Esquerda: Tabela limpa de processos */}
        <div className="flex flex-col gap-4 px-10 py-7 lg:col-span-7 lg:border-r lg:border-hairline">
          <div className="flex items-center justify-between">
            <h2 className="tabular-metrics text-[10px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
              Consumo ativo — maiores processos
            </h2>
            <button
              type="button"
              onClick={() => setShowAllProcesses((v) => !v)}
              className="cursor-pointer text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
            >
              {showAllProcesses ? "Recolher" : "Ver todos"}
            </button>
          </div>

          <div className="w-full">
            <div className="flex items-center justify-between pb-2.5">
              <span className="tabular-metrics text-[10px] font-medium tracking-[0.11em] text-ink-tertiary uppercase">
                Aplicativo
              </span>
              <div className="flex items-center gap-11">
                {viewMode === "technical" && (
                  <span className="tabular-metrics w-14 text-right text-[10px] font-medium tracking-[0.11em] text-ink-tertiary uppercase">
                    PID
                  </span>
                )}
                <span className="tabular-metrics w-16 text-right text-[10px] font-medium tracking-[0.11em] text-ink-tertiary uppercase">
                  Memória
                </span>
                <span className="tabular-metrics w-12 text-right text-[10px] font-medium tracking-[0.11em] text-ink-tertiary uppercase">
                  CPU
                </span>
              </div>
            </div>

            <div className="divide-y divide-hairline-soft border-t border-hairline-soft">
              {visibleProcesses.map((proc, index) => (
                <div
                  key={proc.pid}
                  className="flex items-center justify-between py-3 transition-colors hover:bg-surface/70"
                >
                  <div className="flex items-center gap-3">
                    {/* Slot fixo de 44px garante alinhamento vertical rigoroso dos nomes */}
                    <div className="flex w-11 items-center">
                      <span
                        className={`h-[3px] rounded-[1px] ${
                          index === 0 ? "bg-kaiju-blue/90" : "bg-ink-secondary/45"
                        }`}
                        style={{
                          width: `${Math.max(6, Math.round(proc.impactPercent * 0.5))}px`,
                        }}
                      />
                    </div>
                    <span className="text-[13px] font-medium text-ink-primary">
                      {proc.name}
                    </span>
                    <span className="text-xs text-ink-tertiary">
                      {proc.context}
                    </span>
                  </div>

                  <div className="flex items-center gap-11">
                    {viewMode === "technical" && (
                      <span className="tabular-metrics w-14 text-right text-xs text-ink-tertiary">
                        {proc.pid}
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
          </div>
        </div>

        {/* Direita: Ações Guiadas com IA */}
        <div className="flex flex-col gap-4 border-t border-hairline px-10 py-7 lg:col-span-5 lg:border-t-0">
          <div className="space-y-1.5">
            <h2 className="tabular-metrics text-[10px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
              Ações guiadas com IA
            </h2>
            <p className="text-xs leading-[18px] text-ink-secondary">
              Selecione um objetivo em linguagem simples. A IA analisa sua
              máquina e propõe mudanças revisáveis.
            </p>
          </div>

          <div className="mt-1 divide-y divide-hairline border-t border-b border-hairline">
            {guidedActions.map((action) => (
              <button
                key={action.id}
                type="button"
                onClick={() => onStartGuidedChat(action.prompt)}
                className="group flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left transition-colors hover:bg-surface/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-kaiju-blue"
              >
                <div className="space-y-1">
                  <p className="text-[13px] font-semibold text-ink-primary transition-colors group-hover:text-kaiju-blue">
                    {action.title}
                  </p>
                  <p className="text-[11px] leading-4 text-ink-secondary">
                    {action.description}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-ink-tertiary transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-kaiju-blue" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
