import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  AlertCircle,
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
import type { AiProviderConfig } from "../types/system";

interface AiChatResponse {
  reply: string;
  latencyMs: number;
  modelUsed: string;
  snapshotAttached: boolean;
}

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
  isError?: boolean;
  timestamp: string;
}

interface AiSpecialistViewProps {
  initialPrompt?: string;
  onConsumeInitialPrompt: () => void;
  activeProvider: AiProviderConfig;
  autoSnapshot: boolean;
  onGoToSettings: () => void;
}

const QUICK_PROMPTS = [
  "Analise meu PC agora",
  "Preparar para jogos",
  "Checar temperaturas",
  "O que está consumindo mais RAM?",
];

export function AiSpecialistView({
  initialPrompt,
  onConsumeInitialPrompt,
  activeProvider,
  autoSnapshot,
  onGoToSettings,
}: AiSpecialistViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [expandedThinking, setExpandedThinking] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [snapshotTime, setSnapshotTime] = useState(() =>
    new Date().toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  );
  const [isBusy, setIsBusy] = useState(false);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const cancelledRef = useRef(false);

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

  // Se veio de um atalho na tela Saúde do PC, preenche ou envia automaticamente
  useEffect(() => {
    if (initialPrompt && !isBusy) {
      const promptToRun = initialPrompt;
      onConsumeInitialPrompt();
      if (activeProvider.connected || activeProvider.id === "custom") {
        void sendPrompt(promptToRun);
      } else {
        setInput(promptToRun);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  function stopGeneration() {
    cancelledRef.current = true;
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

  async function sendPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isBusy) return;

    cancelledRef.current = false;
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

    const aiId = `ai-${Date.now() + 1}`;
    const initialSteps: ThinkingStep[] = [
      {
        label: autoSnapshot
          ? "Coletando snapshot real de CPU, GPU, RAM e processos"
          : "Preparando contexto da conversa",
        done: false,
      },
      {
        label: `Consultando ${activeProvider.name} (${activeProvider.defaultModel})`,
        done: false,
      },
      { label: "Estruturando resposta clara", done: false },
    ];

    const aiPlaceholder: ChatMessage = {
      id: aiId,
      role: "assistant",
      content: "",
      thinkingSeconds: 1,
      isThinking: true,
      isStreaming: false,
      thinkingSteps: initialSteps,
      timestamp: now,
    };

    const historyPayload = [
      ...messages
        .filter((m) => !m.isError && m.content.trim().length > 0)
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: trimmed },
    ];

    setMessages((prev) => [...prev, userMsg, aiPlaceholder]);
    setInput("");
    setIsBusy(true);
    setSnapshotTime(now);

    const startedAt = performance.now();

    // Atualiza cronômetro e avança o passo 1 enquanto aguarda a API real
    const tickId = window.setInterval(() => {
      const secs = Math.max(1, Math.round((performance.now() - startedAt) / 1000));
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== aiId || !m.isThinking) return m;
          const nextSteps = (m.thinkingSteps ?? []).map((s, idx) =>
            idx === 0 ? { ...s, done: true } : s,
          );
          return { ...m, thinkingSeconds: secs, thinkingSteps: nextSteps };
        }),
      );
    }, 650);
    timersRef.current.push(tickId);

    try {
      const response = await invoke<AiChatResponse>("send_ai_chat", {
        req: {
          providerId: activeProvider.id,
          model: activeProvider.defaultModel,
          baseUrl: activeProvider.baseUrl ?? null,
          messages: historyPayload,
          includeSnapshot: autoSnapshot,
        },
      });

      window.clearInterval(tickId);
      if (cancelledRef.current) return;

      const elapsedSec = Math.max(1, Math.round(response.latencyMs / 1000));
      const words = response.reply.split(" ");
      let cursor = 0;

      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiId
            ? {
                ...m,
                isThinking: false,
                isStreaming: true,
                thinkingSeconds: elapsedSec,
                thinkingSteps: (m.thinkingSteps ?? []).map((s) => ({
                  ...s,
                  done: true,
                })),
              }
            : m,
        ),
      );

      // Streaming visual suave palavra por palavra
      const streamId = window.setInterval(() => {
        if (cancelledRef.current) {
          window.clearInterval(streamId);
          return;
        }
        cursor += 3;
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
          window.clearInterval(streamId);
          setIsBusy(false);
        }
      }, 24);
      timersRef.current.push(streamId);
    } catch (err) {
      window.clearInterval(tickId);
      if (cancelledRef.current) return;
      const errMsg = err instanceof Error ? err.message : String(err);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiId
            ? {
                ...m,
                isThinking: false,
                isStreaming: false,
                isError: true,
                content: errMsg,
              }
            : m,
        ),
      );
      setIsBusy(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendPrompt(input);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendPrompt(input);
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

  const isConfigured = activeProvider.connected || activeProvider.id === "custom";

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
      {/* Fluxo de conversa limpo estilo Antigravity */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[820px] flex-col gap-7 px-8 pt-8 pb-10">
          {messages.length === 0 ? (
            <div className="flex flex-col items-start gap-4 pt-12">
              <div className="flex items-center gap-3">
                <img
                  src="/kaiju-logo.png"
                  alt="KAIJU.SYS"
                  className="kaiju-logo-mark h-8 w-8 object-contain"
                />
                <span className="tabular-metrics text-[10px] font-bold tracking-[0.16em] text-kaiju-blue uppercase">
                  Especialista IA • BYOK
                </span>
              </div>
              <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink-primary">
                Como posso ajudar com o seu PC hoje?
              </h1>
              <p className="max-w-[580px] text-[13.5px] leading-relaxed text-ink-secondary">
                {isConfigured
                  ? `Conectado a ${activeProvider.name} (${activeProvider.defaultModel}). Toda pergunta envia automaticamente o snapshot real do seu processador, placa de vídeo, RAM, disco e processos.`
                  : "Conecte sua própria chave de API (Google Gemini, OpenAI, Claude, Grok ou Ollama local) em Configurações para começar a analisar seu PC em tempo real."}
              </p>

              {!isConfigured && (
                <button
                  type="button"
                  onClick={onGoToSettings}
                  className="mt-1 cursor-pointer rounded-[6px] bg-ink-primary px-4 py-2 text-xs font-semibold text-canvas transition-opacity hover:opacity-90"
                >
                  Configurar chave de API →
                </button>
              )}
            </div>
          ) : (
            messages.map((msg) => {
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
                  {/* Bloco de Pensamento estilo Antigravity */}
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
                    !msg.isError &&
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
                          <span>Analisou por {msg.thinkingSeconds ?? 1}s</span>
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

                  {/* Erro amigável com atalho direto para Configurações */}
                  {msg.isError ? (
                    <div className="space-y-3 rounded-[8px] border border-signal-danger/40 bg-surface px-4 py-3.5">
                      <div className="flex items-start gap-2.5 text-[13px] text-ink-primary">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-signal-danger" />
                        <p className="leading-relaxed">{msg.content}</p>
                      </div>
                      <button
                        type="button"
                        onClick={onGoToSettings}
                        className="cursor-pointer text-xs font-medium text-kaiju-blue hover:underline"
                      >
                        Abrir Configurações de IA →
                      </button>
                    </div>
                  ) : (
                    msg.content && (
                      <div className="text-[14px] leading-[1.68] whitespace-pre-line text-ink-primary/95">
                        {msg.content}
                        {msg.isStreaming && (
                          <span className="ml-1 inline-block h-3.5 w-[2px] animate-pulse bg-kaiju-blue align-middle" />
                        )}
                      </div>
                    )
                  )}

                  {/* Ações discretas abaixo da resposta finalizada */}
                  {!msg.isThinking && !msg.isStreaming && !msg.isError && msg.content && (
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
            })
          )}
          <div ref={scrollEndRef} />
        </div>
      </div>

      {/* Composer oval limpo estilo Antigravity */}
      <div className="shrink-0 bg-canvas px-8 pt-2 pb-5">
        <div className="mx-auto w-full max-w-[820px] space-y-2.5">
          <div className="flex flex-wrap items-center gap-3 px-1">
            <span className="tabular-metrics text-[9px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
              Atalhos:
            </span>
            {QUICK_PROMPTS.map((prompt, idx) => (
              <div key={prompt} className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void sendPrompt(prompt)}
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
                  title="Snapshot real do seu PC anexado à conversa"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] text-ink-secondary transition-colors hover:bg-elevated hover:text-ink-primary"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="tabular-metrics">
                    {autoSnapshot ? `Snapshot ${snapshotTime}` : "Snapshot desligado"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onGoToSettings}
                  title="Trocar provedor ou modelo em Configurações"
                  className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-ink-secondary transition-colors hover:text-ink-primary"
                >
                  <Sparkles className="h-3 w-3 text-kaiju-blue" />
                  <span className="tabular-metrics">
                    {activeProvider.defaultModel}
                  </span>
                </button>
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
