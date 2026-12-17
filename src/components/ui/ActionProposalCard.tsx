import { useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Terminal,
  X,
} from "lucide-react";
import type { ProposedActionItem } from "../../types/system";

interface ActionProposalCardProps {
  action: ProposedActionItem;
  onApprove: (action: ProposedActionItem) => void;
  onDecline: (action: ProposedActionItem) => void;
}

/**
 * Action Card Human-in-the-Loop no Especialista IA.
 * Apresenta impacto prático em português claro, risco e reversibilidade antes
 * de qualquer execução. Nada é aplicado sem clique explícito em "Aprovar".
 */
export function ActionProposalCard({
  action,
  onApprove,
  onDecline,
}: ActionProposalCardProps) {
  const [showTechnical, setShowTechnical] = useState(false);
  const status = action.status ?? "pending";
  const isHighRisk = action.risk.toLowerCase().includes("alto");
  const isMediumRisk = action.risk.toLowerCase().includes("méd") || action.risk.toLowerCase().includes("med");

  return (
    <div
      className={`mt-3 rounded-[8px] border bg-surface transition-colors ${
        status === "approved"
          ? "border-kaiju-blue/45"
          : status === "error"
            ? "border-signal-danger/45"
            : status === "declined"
              ? "border-hairline opacity-75"
              : "border-hairline"
      }`}
    >
      {/* Topo editorial: origem + risco + reversibilidade */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline/75 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-3.5 w-3.5 text-kaiju-blue" />
          <span className="tabular-metrics text-[10px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
            Ação proposta • {action.origin}
          </span>
        </div>

        <div className="tabular-metrics flex items-center gap-3 text-[10px]">
          <span
            className={
              isHighRisk
                ? "font-semibold text-signal-danger"
                : isMediumRisk
                  ? "font-semibold text-signal-warn"
                  : "text-ink-secondary"
            }
          >
            Risco: {action.risk}
          </span>
          <span className="text-hairline">•</span>
          <span className="inline-flex items-center gap-1 text-ink-secondary">
            {action.reversible ? (
              <>
                <RotateCcw className="h-3 w-3 text-kaiju-blue" />
                Reversível em 1 clique
              </>
            ) : (
              "Ação direta (sem rollback)"
            )}
          </span>
        </div>
      </div>

      {/* Corpo humano */}
      <div className="space-y-3 px-4 py-3.5">
        <div className="space-y-1">
          <h3 className="text-[13.5px] font-semibold text-ink-primary">
            {action.title}
          </h3>
          <p className="text-xs leading-[19px] text-ink-secondary">
            {action.humanImpact}
          </p>
        </div>

        {/* Preview técnico expansível sob demanda */}
        {action.technicalCommand && (
          <div>
            <button
              type="button"
              onClick={() => setShowTechnical((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-ink-tertiary transition-colors hover:text-ink-primary"
            >
              {showTechnical ? (
                <ChevronDown className="h-3 w-3" />
              ) : (
                <ChevronRight className="h-3 w-3" />
              )}
              <Terminal className="h-3 w-3" />
              {showTechnical ? "Ocultar comando técnico" : "Ver o que será executado"}
            </button>

            {showTechnical && (
              <div className="tabular-metrics mt-2 space-y-1.5 rounded-[6px] border border-hairline bg-canvas px-3 py-2.5 text-[11px] text-ink-secondary">
                <p className="break-all text-ink-primary">
                  $ {action.technicalCommand}
                </p>
                {action.rollbackCommand && (
                  <p className="break-all text-ink-tertiary">
                    rollback: {action.rollbackCommand}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Rodapé de aprovação ou status pós-execução */}
        {status === "pending" && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-ink-tertiary">
              Salva snapshot e registra na Auditoria antes de aplicar.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onDecline(action)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-hairline bg-canvas px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-ink-tertiary hover:text-ink-primary"
              >
                <X className="h-3.5 w-3.5" />
                Recusar
              </button>
              <button
                type="button"
                onClick={() => onApprove(action)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-kaiju-blue px-3.5 py-1.5 text-xs font-semibold text-canvas transition-opacity hover:opacity-90"
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                Aprovar e aplicar
              </button>
            </div>
          </div>
        )}

        {status === "running" && (
          <div className="flex items-center gap-2 pt-1 text-xs text-kaiju-blue">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Salvando snapshot e aplicando alteração...
          </div>
        )}

        {status === "approved" && (
          <div className="flex items-center gap-2 pt-1 text-xs text-kaiju-blue">
            <Check className="h-3.5 w-3.5" />
            <span>{action.resultMessage ?? "Aplicada e registrada na aba Auditoria."}</span>
          </div>
        )}

        {status === "declined" && (
          <div className="flex items-center gap-2 pt-1 text-xs text-ink-tertiary">
            <X className="h-3.5 w-3.5" />
            <span>Recusada manualmente — nenhuma alteração foi feita no Windows.</span>
          </div>
        )}

        {status === "error" && (
          <div className="flex items-start gap-2 pt-1 text-xs text-signal-danger">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{action.resultMessage ?? "Falha ao executar esta ação."}</span>
          </div>
        )}
      </div>
    </div>
  );
}
