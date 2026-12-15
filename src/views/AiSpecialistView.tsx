import { useState, type FormEvent } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { OptimizationProposal } from "../types/system";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  snapshotTime?: string;
}

interface AiSpecialistViewProps {
  initialPrompt?: string;
  proposal: OptimizationProposal;
  onApproveProposal: () => void;
  onDeclineProposal: () => void;
  onGoToAudit: () => void;
}

const QUICK_PROMPTS = [
  "Meu PC está lento",
  "Preparar para jogos",
  "Checar temperaturas",
  "Liberar espaço",
];

export function AiSpecialistView({
  initialPrompt,
  proposal,
  onApproveProposal,
  onDeclineProposal,
  onGoToAudit,
}: AiSpecialistViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "msg-1",
      role: "user",
      content:
        initialPrompt ||
        "Quero jogar sem travar. Meu computador está pronto ou vale ajustar alguma coisa?",
    },
    {
      id: "msg-2",
      role: "assistant",
      snapshotTime: "19:54",
      content:
        "Seu hardware está pronto: o Ryzen 7 5800X (46°C) e a RTX 4070 (39°C) estão frios e com bastante memória disponível. O único ajuste que realmente traz ganho aqui é o Plano de Energia do Windows, que está em Equilibrado e pode reduzir o clock do processador durante picos em jogos.",
    },
  ]);

  const [input, setInput] = useState("");
  const [showTechDetails, setShowTechDetails] = useState(false);
  const [snapshotStatus, setSnapshotStatus] = useState("Snapshot 19:54");

  function handleSend(e: FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const replyMsg: ChatMessage = {
      id: `ai-${Date.now() + 1}`,
      role: "assistant",
      snapshotTime: new Date().toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      content:
        "Na Fase 3, esta conversa será conectada diretamente ao provedor de IA configurado em Preferências (BYOK) usando o snapshot real do seu PC coletado pelo backend Rust.",
    };

    setMessages((prev) => [...prev, userMsg, replyMsg]);
    setInput("");
  }

  function handleRefreshSnapshot() {
    const now = new Date().toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setSnapshotStatus(`Snapshot ${now}`);
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
      {/* Conversa editorial centrada */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[860px] flex-col gap-7 px-8 py-10">
          {messages.map((msg, index) => (
            <div key={msg.id} className="space-y-5">
              {msg.role === "user" ? (
                <div className="space-y-2">
                  <span className="tabular-metrics text-[10px] font-bold tracking-[0.15em] text-ink-tertiary uppercase">
                    Você
                  </span>
                  <p className="text-lg leading-relaxed font-medium text-ink-primary">
                    {msg.content}
                  </p>
                </div>
              ) : (
                <div className="space-y-5 border-t border-hairline-soft pt-7">
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/kaiju-logo.png"
                      alt="KAIJU.SYS"
                      className="h-5 w-5 object-contain"
                    />
                    <span className="tabular-metrics text-[10px] font-bold tracking-[0.15em] text-kaiju-blue uppercase">
                      KAIJU.SYS
                    </span>
                    <span className="tabular-metrics text-[10px] tracking-[0.11em] text-ink-tertiary uppercase">
                      • Análise baseada no snapshot das {msg.snapshotTime}
                    </span>
                  </div>

                  <p className="text-sm leading-6 text-ink-secondary">
                    {msg.content}
                  </p>

                  {/* Proposta de Otimização vinculada à análise inicial */}
                  {index === 1 && (
                    <div className="flex overflow-hidden rounded-[4px] border border-hairline bg-surface">
                      <span
                        className={`w-[2px] shrink-0 ${
                          proposal.status === "declined"
                            ? "bg-ink-tertiary"
                            : "bg-kaiju-blue"
                        }`}
                        aria-hidden="true"
                      />

                      <div className="flex flex-1 flex-col gap-4 px-6 py-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="tabular-metrics text-[10px] font-bold tracking-[0.13em] text-kaiju-blue uppercase">
                            Proposta de otimização • Risco {proposal.risk} •{" "}
                            {proposal.reversible ? "Reversível" : "Sem reversão"}
                          </span>
                          <span className="tabular-metrics text-[10px] font-medium tracking-[0.12em] text-ink-tertiary uppercase">
                            {proposal.status === "pending" && "Aguardando aprovação"}
                            {proposal.status === "approved" && "Aplicada e registrada"}
                            {proposal.status === "declined" && "Recusada pelo usuário"}
                            {proposal.status === "reverted" && "Revertida na Auditoria"}
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <h3 className="text-[17px] font-semibold text-ink-primary">
                            {proposal.title}
                          </h3>
                          <p className="text-[13px] leading-5 text-ink-secondary">
                            {proposal.humanImpact}
                          </p>
                        </div>

                        {/* Inspeção técnica expansível */}
                        <div className="border-t border-hairline pt-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <button
                              type="button"
                              onClick={() => setShowTechDetails((v) => !v)}
                              aria-expanded={showTechDetails}
                              className="tabular-metrics inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-ink-tertiary transition-colors hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
                            >
                              {showTechDetails ? (
                                <ChevronDown className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5" />
                              )}
                              Inspecionar ação técnica ({proposal.origin})
                            </button>

                            {proposal.status === "pending" ? (
                              <div className="flex items-center gap-2.5">
                                <button
                                  type="button"
                                  onClick={onDeclineProposal}
                                  className="cursor-pointer rounded-[4px] border border-hairline px-4 py-2 text-xs font-medium text-ink-secondary transition-colors hover:border-ink-tertiary hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
                                >
                                  Recusar
                                </button>
                                <button
                                  type="button"
                                  onClick={onApproveProposal}
                                  className="cursor-pointer rounded-[4px] bg-kaiju-blue px-4.5 py-2 text-xs font-semibold text-canvas transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
                                >
                                  Aprovar e aplicar
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={onGoToAudit}
                                className="cursor-pointer text-xs font-medium text-kaiju-blue transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
                              >
                                Ver registro em Auditoria →
                              </button>
                            )}
                          </div>

                          {showTechDetails && (
                            <div className="mt-3 space-y-1 border-t border-hairline-soft pt-3">
                              <p className="tabular-metrics text-[11px] text-ink-primary">
                                $ {proposal.technicalCommand}
                              </p>
                              <p className="tabular-metrics text-[11px] text-ink-tertiary">
                                Estado anterior: {proposal.beforeState} → Novo estado:{" "}
                                {proposal.afterState}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Rodapé de comando ancorado por hairline */}
      <div className="shrink-0 border-t border-hairline bg-canvas">
        <div className="mx-auto w-full max-w-[860px] px-8">
          <div className="flex flex-wrap items-center gap-4 pt-3 pb-2">
            <span className="tabular-metrics text-[9px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
              Atalhos:
            </span>
            {QUICK_PROMPTS.map((prompt, idx) => (
              <div key={prompt} className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setInput(prompt)}
                  className="cursor-pointer text-xs text-ink-secondary transition-colors hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
                >
                  {prompt}
                </button>
                {idx < QUICK_PROMPTS.length - 1 && (
                  <span className="text-[11px] text-hairline" aria-hidden="true">
                    /
                  </span>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSend}
            className="flex items-center justify-between gap-4 pt-2 pb-5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pergunte algo sobre seu PC em português simples..."
              className="flex-1 bg-transparent text-sm text-ink-primary placeholder:text-ink-tertiary focus:outline-none"
            />

            <div className="flex items-center gap-3.5">
              <button
                type="button"
                onClick={handleRefreshSnapshot}
                className="tabular-metrics cursor-pointer text-xs text-ink-secondary transition-colors hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
                title="Atualizar dados do computador anexados ao chat"
              >
                {snapshotStatus}
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-[4px] bg-ink-primary px-4.5 py-2 text-xs font-semibold text-canvas transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
              >
                Enviar
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
