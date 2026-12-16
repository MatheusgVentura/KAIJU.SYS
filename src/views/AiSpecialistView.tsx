import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Loader2,
  Plus,
  Sparkles,
  Square,
} from "lucide-react";
import type { OptimizationProposal } from "../types/system";

interface ThinkingStep {
  label: string;
  done: boolean;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  thinkingSeconds?: number;
  thinkingSteps?: ThinkingStep[];
  isThinking?: boolean;
  isStreaming?: boolean;
  hasProposal?: boolean;
  timestamp: string;
}

interface AiSpecialistViewProps {
  initialPrompt?: string;
  activeModelName: string;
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

function buildSimulatedReply(userPrompt: string): {
  steps: string[];
  answer: string;
} {
  const lower = userPrompt.toLowerCase();
  if (lower.includes("espaço") || lower.includes("disco") || lower.includes("limp")) {
    return {
      steps: [
        "Inspecionando uso do Disco C: (84% ocupado)",
        "Verificando pastas temporárias seguras do Windows",
        "Preparando orientação sem risco aos arquivos pessoais",
      ],
      answer:
        "Seu Disco C: está com 840 GB usados de 1 TB (84%). Identifiquei cerca de 1.8 GB em arquivos temporários de sistema e cache de navegador que podem ser removidos sem tocar em nenhum documento, foto ou jogo seu.\n\nNa Fase 4, eu vou te oferecer aqui um card de aprovação direta para limpar esses temporários com log completo na aba Auditoria.",
    };
  }
  if (lower.includes("temp") || lower.includes("esquent")) {
    return {
      steps: [
        "Lendo sensores térmicos de CPU e GPU",
        "Comparando com faixas seguras de operação",
        "Consolidando diagnóstico térmico",
      ],
      answer:
        "As temperaturas do seu computador estão excelentes agora:\n\n• Processador (Ryzen 7 5800X): 46°C em uso leve — bem abaixo do limite de atenção (80°C).\n• Placa de vídeo (RTX 4070): 39°C com ventoinhas em modo silencioso.\n\nNão há sinal de superaquecimento ou thermal throttling no momento.",
    };
  }
  if (lower.includes("lento") || lower.includes("boot") || lower.includes("inicial")) {
    return {
      steps: [
        "Analisando processos ativos e consumo de RAM",
        "Revisando programas de inicialização do Windows",
        "Selecionando ajustes com ganho real",
      ],
      answer:
        "Hoje sua memória RAM está tranquila (48% de 32 GB), com o Google Chrome usando 2.40 GB em 14 abas. Para deixar o sistema ainda mais ágil ao ligar, o maior ganho real costuma vir de desabilitar apps pesados na inicialização do Windows (como Spotify, Discord e launchers secundários).\n\nNa Fase 3, vou analisar seus dados reais ao vivo usando a chave da IA que você configurou em Configurações.",
    };
  }
  return {
    steps: [
      "Lendo snapshot atual de CPU, GPU, RAM e Disco",
      "Avaliando gargalos e plano de energia ativo",
      "Formulando resposta objetiva",
    ],
    answer:
      "Analisei o snapshot atual da sua máquina: processador (24%, 46°C), placa de vídeo (12%, 39°C) e memória (48%) estão operando com folga.\n\nOs dois pontos com maior retorno prático agora são ativar o plano de energia Alto Desempenho antes de jogos e liberar espaço no Disco C: (84%). Assim que conectarmos a API real na Fase 3, respondo com base na telemetria ao vivo do seu Windows.",
  };
}

export function AiSpecialistView({
  initialPrompt,
  activeModelName,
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
      timestamp: "19:54",
    },
    {
      id: "msg-2",
      role: "assistant",
      thinkingSeconds: 2,
      thinkingSteps: [
        { label: "Lendo sensores de CPU (46°C) e GPU (39°C)", done: true },
        { label: "Verificando plano de energia ativo (Equilibrado)", done: true },
        { label: "Preparando recomendação segura e reversível", done: true },
      ],
      content:
        "Seu hardware está pronto: o Ryzen 7 5800X (46°C) e a RTX 4070 (39°C) estão frios e com bastante memória disponível. O único ajuste que realmente traz ganho aqui é o Plano de Energia do Windows, que está em Equilibrado e pode reduzir o clock do processador durante picos em jogos.",
      hasProposal: true,
      timestamp: "19:54",
    },
  ]);

  const [input, setInput] = useState("");
  const [showTechDetails, setShowTechDetails] = useState(false);
  const [expandedThinking, setExpandedThinking] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [snapshotTime, setSnapshotTime] = useState("19:54");
  const [isBusy, setIsBusy] = useState(false);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);

  function clearAllTimers() {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
      window.clearInterval(id);
    }
    timersRef.current = [];
  }

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  function stopGeneration() {
    clearAllTimers();
    setIsBusy(false);
    setMessages((prev) =>
      prev.map((m) =>
        m.isThinking || m.isStreaming
          ? {
              ...m,
              isThinking: false,
              isStreaming: false,
              content: m.content || "Geração interrompida pelo usuário.",
            }
          : m,
      ),
    );
  }

  function sendPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isBusy) return;

    const now = new Date().toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      timestamp: now,
    };

    const { steps, answer } = buildSimulatedReply(trimmed);
    const aiId = `ai-${Date.now() + 1}`;

    const aiPlaceholder: ChatMessage = {
      id: aiId,
      role: "assistant",
      content: "",
      thinkingSeconds: 1,
      isThinking: true,
      isStreaming: false,
      thinkingSteps: steps.map((label) => ({ label, done: false })),
      timestamp: now,
    };

    setMessages((prev) => [...prev, userMsg, aiPlaceholder]);
    setInput("");
    setIsBusy(true);

    // Fase 1 da animação: passos de pensamento + contador de segundos
    const stepInterval = window.setInterval(() => {
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== aiId || !m.isThinking) return m;
          const nextSteps = (m.thinkingSteps ?? []).map((s) => ({ ...s }));
          const firstUndone = nextSteps.findIndex((s) => !s.done);
          if (firstUndone !== -1) nextSteps[firstUndone].done = true;
          return {
            ...m,
            thinkingSeconds: (m.thinkingSeconds ?? 1) + 1,
            thinkingSteps: nextSteps,
          };
        }),
      );
    }, 650);
    timersRef.current.push(stepInterval);

    // Fase 2 da animação: streaming fluido palavra por palavra
    const startStreamTimeout = window.setTimeout(() => {
      window.clearInterval(stepInterval);
      const words = answer.split(" ");
      let cursor = 0;

      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiId
            ? {
                ...m,
                isThinking: false,
                isStreaming: true,
                thinkingSteps: (m.thinkingSteps ?? []).map((s) => ({
                  ...s,
                  done: true,
                })),
              }
            : m,
        ),
      );

      const streamInterval = window.setInterval(() => {
        cursor += 2;
        const partial = words.slice(0, cursor).join(" ");
        const finished = cursor >= words.length;

        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiId
              ? {
                  ...m,
                  content: partial,
                  isStreaming: !finished,
                }
              : m,
          ),
        );

        if (finished) {
          window.clearInterval(streamInterval);
          setIsBusy(false);
        }
      }, 36);
      timersRef.current.push(streamInterval);
    }, 2050);
    timersRef.current.push(startStreamTimeout);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    sendPrompt(input);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendPrompt(input);
    }
  }

  function handleCopy(id: string, content: string) {
    navigator.clipboard?.writeText(content).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  }

  function handleRefreshSnapshot() {
    const now = new Date().toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setSnapshotTime(now);
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
      {/* Fluxo de conversa limpo estilo Antigravity */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[820px] flex-col gap-7 px-8 pt-8 pb-10">
          {messages.map((msg) => {
            if (msg.role === "user") {
              return (
                <div key={msg.id} className="flex flex-col items-end gap-1.5">
                  <div className="max-w-[78%] rounded-[18px] border border-hairline bg-elevated/85 px-4.5 py-3 text-[13.5px] leading-relaxed text-ink-primary">
                    {msg.content}
                  </div>
                  <span className="tabular-metrics pr-1 text-[10px] text-ink-tertiary">
                    {msg.timestamp}
                  </span>
                </div>
              );
            }

            const isExpanded = Boolean(expandedThinking[msg.id]);

            return (
              <div key={msg.id} className="flex flex-col gap-3.5">
                {/* Bloco de Pensamento / Etapas estilo Antigravity */}
                {msg.isThinking ? (
                  <div className="space-y-3">
                    <div className="rounded-[6px] border border-hairline bg-surface/80 px-4 py-3">
                      <div className="space-y-2">
                        {(msg.thinkingSteps ?? []).map((step, i) => {
                          const isCurrent =
                            !step.done &&
                            (i === 0 || msg.thinkingSteps?.[i - 1]?.done);
                          return (
                            <div
                              key={step.label}
                              className="flex items-center gap-2.5 text-xs"
                            >
                              {step.done ? (
                                <Check className="h-3.5 w-3.5 shrink-0 text-kaiju-blue" />
                              ) : isCurrent ? (
                                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-kaiju-blue" />
                              ) : (
                                <span className="ml-0.5 h-2.5 w-2.5 shrink-0 rounded-full border border-hairline" />
                              )}
                              <span
                                className={
                                  step.done
                                    ? "text-ink-secondary"
                                    : isCurrent
                                      ? "text-ink-primary"
                                      : "text-ink-tertiary"
                                }
                              >
                                {step.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <span className="thinking-shimmer font-medium">
                        Analisando seu PC
                      </span>
                      <span className="tabular-metrics text-[11px] text-ink-tertiary">
                        {msg.thinkingSeconds}s
                      </span>
                    </div>
                  </div>
                ) : (
                  msg.thinkingSteps &&
                  msg.thinkingSteps.length > 0 && (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedThinking((prev) => ({
                            ...prev,
                            [msg.id]: !prev[msg.id],
                          }))
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-ink-tertiary transition-colors hover:text-ink-secondary"
                      >
                        {isExpanded ? (
                          <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5" />
                        )}
                        <span>
                          Analisou por {msg.thinkingSeconds ?? 2}s
                        </span>
                      </button>

                      {isExpanded && (
                        <div className="ml-1 space-y-1.5 border-l border-hairline pl-3.5">
                          {msg.thinkingSteps.map((step) => (
                            <div
                              key={step.label}
                              className="flex items-center gap-2 text-[11px] text-ink-tertiary"
                            >
                              <Check className="h-3 w-3 text-kaiju-blue/80" />
                              <span>{step.label}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                )}

                {/* Texto limpo da resposta direto no canvas (com cursor durante streaming) */}
                {msg.content && (
                  <div className="text-[14px] leading-[1.68] whitespace-pre-line text-ink-primary/95">
                    {msg.content}
                    {msg.isStreaming && (
                      <span className="ml-1 inline-block h-3.5 w-[2px] animate-pulse bg-kaiju-blue align-middle" />
                    )}
                  </div>
                )}

                {/* Proposta de Otimização (quando presente e fora do thinking) */}
                {msg.hasProposal && !msg.isThinking && (
                  <div className="mt-1 flex overflow-hidden rounded-[6px] border border-hairline bg-surface">
                    <span
                      className={`w-[2px] shrink-0 ${
                        proposal.status === "declined"
                          ? "bg-ink-tertiary"
                          : "bg-kaiju-blue"
                      }`}
                      aria-hidden="true"
                    />

                    <div className="flex flex-1 flex-col gap-4 px-5 py-4.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="tabular-metrics text-[10px] font-bold tracking-[0.13em] text-kaiju-blue uppercase">
                          Proposta de otimização • Risco {proposal.risk} •{" "}
                          {proposal.reversible ? "Reversível" : "Sem reversão"}
                        </span>
                        <span className="tabular-metrics text-[10px] font-medium tracking-[0.12em] text-ink-tertiary uppercase">
                          {proposal.status === "pending" && "Aguardando aprovação"}
                          {proposal.status === "approved" && "Aplicada e registrada"}
                          {proposal.status === "declined" && "Recusada"}
                          {proposal.status === "reverted" && "Revertida na Auditoria"}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-[15px] font-semibold text-ink-primary">
                          {proposal.title}
                        </h3>
                        <p className="text-[13px] leading-5 text-ink-secondary">
                          {proposal.humanImpact}
                        </p>
                      </div>

                      <div className="border-t border-hairline pt-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => setShowTechDetails((v) => !v)}
                            aria-expanded={showTechDetails}
                            className="tabular-metrics inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-ink-tertiary transition-colors hover:text-ink-primary"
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
                                className="cursor-pointer rounded-[4px] border border-hairline px-3.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-ink-tertiary hover:text-ink-primary"
                              >
                                Recusar
                              </button>
                              <button
                                type="button"
                                onClick={onApproveProposal}
                                className="cursor-pointer rounded-[4px] bg-kaiju-blue px-4 py-1.5 text-xs font-semibold text-canvas transition-opacity hover:opacity-90"
                              >
                                Aprovar e aplicar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={onGoToAudit}
                              className="cursor-pointer text-xs font-medium text-kaiju-blue transition-opacity hover:opacity-80"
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

                {/* Ações discretas abaixo da resposta finalizada (estilo Antigravity) */}
                {!msg.isThinking && !msg.isStreaming && msg.content && (
                  <div className="flex items-center gap-3 pt-0.5 text-ink-tertiary">
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.content)}
                      title="Copiar resposta"
                      className="inline-flex cursor-pointer items-center gap-1 text-[11px] transition-colors hover:text-ink-primary"
                    >
                      {copiedId === msg.id ? (
                        <Check className="h-3.5 w-3.5 text-kaiju-blue" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <span className="tabular-metrics text-[10px]">
                      {msg.timestamp}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
          <div ref={scrollEndRef} />
        </div>
      </div>

      {/* Composer flutuante e limpo estilo Antigravity */}
      <div className="shrink-0 bg-canvas px-8 pt-2 pb-5">
        <div className="mx-auto w-full max-w-[820px] space-y-2.5">
          {/* Atalhos discretos em linha */}
          <div className="flex flex-wrap items-center gap-3 px-1">
            <span className="tabular-metrics text-[9px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
              Atalhos:
            </span>
            {QUICK_PROMPTS.map((prompt, idx) => (
              <div key={prompt} className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => sendPrompt(prompt)}
                  className="cursor-pointer text-[11.5px] text-ink-secondary transition-colors hover:text-ink-primary disabled:opacity-40"
                >
                  {prompt}
                </button>
                {idx < QUICK_PROMPTS.length - 1 && (
                  <span className="text-[10px] text-hairline" aria-hidden="true">
                    /
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Caixa de entrada meio oval limpa */}
          <form
            onSubmit={handleSubmit}
            className="rounded-[24px] border border-hairline bg-surface px-5 pt-3.5 pb-3 transition-colors focus-within:border-ink-tertiary"
          >
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Pergunte qualquer coisa sobre seu PC..."
              className="max-h-36 w-full resize-none bg-transparent text-[13.5px] leading-relaxed text-ink-primary placeholder:text-ink-tertiary focus:outline-none"
            />

            <div className="mt-2 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleRefreshSnapshot}
                  title="Atualizar snapshot do PC anexado à conversa"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] text-ink-secondary transition-colors hover:bg-elevated hover:text-ink-primary"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="tabular-metrics">Snapshot {snapshotTime}</span>
                </button>

                <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-secondary">
                  <Sparkles className="h-3 w-3 text-kaiju-blue" />
                  <span className="tabular-metrics">{activeModelName}</span>
                </span>
              </div>

              {isBusy ? (
                <button
                  type="button"
                  onClick={stopGeneration}
                  aria-label="Interromper resposta"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-elevated text-ink-primary transition-colors hover:bg-hairline"
                >
                  <Square className="h-3 w-3 fill-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  aria-label="Enviar mensagem"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-kaiju-blue text-canvas transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-elevated disabled:text-ink-tertiary"
                >
                  <ArrowUp className="h-4 w-4" strokeWidth={2.25} />
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
