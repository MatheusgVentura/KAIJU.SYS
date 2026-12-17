import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  AlertCircle,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Folder,
  FolderPlus,
  Loader2,
  MessageSquare,
  Pencil,
  Plus,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { ActionProposalCard } from "../components/ui/ActionProposalCard";
import { KaijuLogoMark } from "../components/ui/KaijuLogoMark";
import { KaijuMouthPanel } from "../components/ui/KaijuMouthPanel";
import { MarkdownMessage } from "../components/ui/MarkdownMessage";
import {
  ModelPickerPopover,
  type ReasoningEffort,
} from "../components/ui/ModelPickerPopover";
import type {
  AiProviderConfig,
  AuditEntry,
  ProposedActionItem,
  ProviderId,
} from "../types/system";
import { formatRelativeTime } from "../utils/relativeTime";

interface AiChatResponse {
  reply: string;
  latencyMs: number;
  modelUsed: string;
  snapshotAttached: boolean;
  proposedActions?: ProposedActionItem[];
}

interface ActionExecutionResult {
  ok: boolean;
  message: string;
  entry: AuditEntry;
}

interface ThinkingStep {
  label: string;
  done: boolean;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  thinkingSeconds?: number;
  thinkingSteps?: ThinkingStep[];
  isThinking?: boolean;
  isStreaming?: boolean;
  isError?: boolean;
  proposedActions?: ProposedActionItem[];
}

interface ChatThread {
  id: string;
  title: string;
  folderId: string | null;
  updatedAt: number;
  messages: ChatMessage[];
}

interface ChatFolder {
  id: string;
  name: string;
}

interface AiSpecialistViewProps {
  initialPrompt?: string;
  onConsumeInitialPrompt: () => void;
  providers: AiProviderConfig[];
  activeProvider: AiProviderConfig;
  onSelectProviderModel: (providerId: ProviderId, model: string) => void;
  onUpdateProviderModels: (providerId: ProviderId, models: string[]) => void;
  autoSnapshot: boolean;
  onGoToSettings: (providerId?: ProviderId) => void;
  onAuditEntryRecorded: (entry: AuditEntry) => void;
}

const THREADS_KEY = "kaiju-chat-threads-v1";
const FOLDERS_KEY = "kaiju-chat-folders-v1";

const QUICK_PROMPTS = [
  "Analise meu PC agora",
  "Preparar para jogos",
  "Checar temperaturas",
  "O que está consumindo mais RAM?",
];

function loadThreads(): ChatThread[] {
  try {
    const raw = window.localStorage.getItem(THREADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatThread[];
    return Array.isArray(parsed)
      ? parsed.map((t) => ({
          ...t,
          messages: t.messages.map((m) => ({
            ...m,
            isThinking: false,
            isStreaming: false,
          })),
        }))
      : [];
  } catch {
    return [];
  }
}

function loadFolders(): ChatFolder[] {
  try {
    const raw = window.localStorage.getItem(FOLDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatFolder[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function deriveTitle(text: string): string {
  const clean = text.trim().replace(/\s+/g, " ");
  return clean.length > 36 ? `${clean.slice(0, 36)}…` : clean;
}

export function AiSpecialistView({
  initialPrompt,
  onConsumeInitialPrompt,
  providers,
  activeProvider,
  onSelectProviderModel,
  onUpdateProviderModels,
  autoSnapshot,
  onGoToSettings,
  onAuditEntryRecorded,
}: AiSpecialistViewProps) {
  const [threads, setThreads] = useState<ChatThread[]>(loadThreads);
  const [folders, setFolders] = useState<ChatFolder[]>(loadFolders);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(
    () => loadThreads()[0]?.id ?? null,
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [movingThreadId, setMovingThreadId] = useState<string | null>(null);

  const [input, setInput] = useState("");
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState("");
  const [expandedThinking, setExpandedThinking] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [snapshotTime, setSnapshotTime] = useState(() =>
    new Date().toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  );
  const [isBusy, setIsBusy] = useState(false);
  const [reasoningEffort, setReasoningEffort] = useState<ReasoningEffort>(
    () => {
      const saved = window.localStorage.getItem("kaiju-reasoning-effort");
      return saved === "low" || saved === "medium" || saved === "high"
        ? saved
        : "medium";
    },
  );

  function handleChangeEffort(next: ReasoningEffort) {
    setReasoningEffort(next);
    window.localStorage.setItem("kaiju-reasoning-effort", next);
  }

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const cancelledRef = useRef(false);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) ?? null,
    [threads, activeThreadId],
  );
  const messages = activeThread?.messages ?? [];

  // Persistência local de conversas e pastas
  useEffect(() => {
    try {
      window.localStorage.setItem(THREADS_KEY, JSON.stringify(threads));
    } catch {
      /* ignore quota */
    }
  }, [threads]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FOLDERS_KEY, JSON.stringify(folders));
    } catch {
      /* ignore quota */
    }
  }, [folders]);

  // Atualiza tempo relativo ("agora", "há 3m", "há 1h") a cada 30s
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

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
  }, [messages.length, activeThreadId]);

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

  function updateThreadMessages(
    threadId: string,
    updater: (prev: ChatMessage[]) => ChatMessage[],
  ) {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? { ...t, updatedAt: Date.now(), messages: updater(t.messages) }
          : t,
      ),
    );
  }

  function handleNewChat(folderId: string | null = null) {
    if (isBusy) return;
    if (folderId === null) {
      setActiveThreadId(null);
      setEditingMsgId(null);
      return;
    }
    const id = `chat-${Date.now()}`;
    const fresh: ChatThread = {
      id,
      title: "Nova conversa",
      folderId,
      updatedAt: Date.now(),
      messages: [],
    };
    setThreads((prev) => [fresh, ...prev]);
    setActiveThreadId(id);
    setEditingMsgId(null);
  }

  function handleDeleteThread(threadId: string) {
    setThreads((prev) => {
      const next = prev.filter((t) => t.id !== threadId);
      if (activeThreadId === threadId) {
        setActiveThreadId(next[0]?.id ?? null);
      }
      return next;
    });
  }

  function handleCreateFolder(e: FormEvent) {
    e.preventDefault();
    const name = newFolderName.trim();
    if (!name) return;
    const folder: ChatFolder = { id: `folder-${Date.now()}`, name };
    setFolders((prev) => [...prev, folder]);
    setNewFolderName("");
    setCreatingFolder(false);
  }

  function handleDeleteFolder(folderId: string) {
    setFolders((prev) => prev.filter((f) => f.id !== folderId));
    setThreads((prev) =>
      prev.map((t) => (t.folderId === folderId ? { ...t, folderId: null } : t)),
    );
  }

  function handleMoveThread(threadId: string, folderId: string | null) {
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, folderId } : t)),
    );
    setMovingThreadId(null);
  }

  function stopGeneration() {
    cancelledRef.current = true;
    clearAllTimers();
    setIsBusy(false);
    if (!activeThreadId) return;
    updateThreadMessages(activeThreadId, (prev) =>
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

  async function sendPrompt(
    text: string,
    overrideBaseMessages?: ChatMessage[],
    overrideThreadId?: string,
  ) {
    const trimmed = text.trim();
    if (!trimmed || isBusy) return;

    cancelledRef.current = false;
    const now = Date.now();
    setNowMs(now);
    const clockText = new Date(now).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });

    let targetThreadId = overrideThreadId ?? activeThreadId;
    const baseMsgs = overrideBaseMessages ?? messages;

    const userMsg: ChatMessage = {
      id: `user-${now}`,
      role: "user",
      content: trimmed,
      createdAt: now,
    };

    const aiId = `ai-${now + 1}`;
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
      createdAt: now + 1,
      thinkingSeconds: 1,
      isThinking: true,
      isStreaming: false,
      thinkingSteps: initialSteps,
    };

    if (!targetThreadId) {
      targetThreadId = `chat-${now}`;
      const newThread: ChatThread = {
        id: targetThreadId,
        title: deriveTitle(trimmed),
        folderId: null,
        updatedAt: now,
        messages: [userMsg, aiPlaceholder],
      };
      setThreads((prev) => [newThread, ...prev]);
      setActiveThreadId(targetThreadId);
    } else {
      const capturedId = targetThreadId;
      setThreads((prev) =>
        prev.map((t) => {
          if (t.id !== capturedId) return t;
          const nextTitle =
            baseMsgs.length === 0 || t.title === "Nova conversa"
              ? deriveTitle(trimmed)
              : t.title;
          return {
            ...t,
            title: nextTitle,
            updatedAt: now,
            messages: [...baseMsgs, userMsg, aiPlaceholder],
          };
        }),
      );
    }

    const historyPayload = [
      ...baseMsgs
        .filter((m) => !m.isError && m.content.trim().length > 0)
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: trimmed },
    ];

    setInput("");
    setEditingMsgId(null);
    setIsBusy(true);
    setSnapshotTime(clockText);

    const startedAt = performance.now();
    const currentId = targetThreadId;

    const tickId = window.setInterval(() => {
      const secs = Math.max(1, Math.round((performance.now() - startedAt) / 1000));
      updateThreadMessages(currentId, (prev) =>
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
          reasoningEffort,
        },
      });

      window.clearInterval(tickId);
      if (cancelledRef.current) return;

      const elapsedSec = Math.max(1, Math.round(response.latencyMs / 1000));
      const words = response.reply.split(" ");
      let cursor = 0;
      const incomingActions: ProposedActionItem[] = (
        response.proposedActions ?? []
      ).map((a) => ({ ...a, status: "pending" }));

      updateThreadMessages(currentId, (prev) =>
        prev.map((m) =>
          m.id === aiId
            ? {
                ...m,
                isThinking: false,
                isStreaming: true,
                thinkingSeconds: elapsedSec,
                proposedActions: incomingActions,
                thinkingSteps: (m.thinkingSteps ?? []).map((s) => ({
                  ...s,
                  done: true,
                })),
              }
            : m,
        ),
      );

      const streamId = window.setInterval(() => {
        if (cancelledRef.current) {
          window.clearInterval(streamId);
          return;
        }
        cursor += 3;
        const partial = words.slice(0, cursor).join(" ");
        const finished = cursor >= words.length;

        updateThreadMessages(currentId, (prev) =>
          prev.map((m) =>
            m.id === aiId
              ? { ...m, content: partial, isStreaming: !finished }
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
      updateThreadMessages(currentId, (prev) =>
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

  function handleSaveEdit(msgId: string) {
    const trimmed = editingDraft.trim();
    if (!trimmed || !activeThreadId || isBusy) return;
    const idx = messages.findIndex((m) => m.id === msgId);
    if (idx === -1) return;
    const priorMessages = messages.slice(0, idx);
    void sendPrompt(trimmed, priorMessages, activeThreadId);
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

  function updateActionStatus(
    msgId: string,
    actionId: string,
    patch: Partial<ProposedActionItem>,
  ) {
    if (!activeThreadId) return;
    updateThreadMessages(activeThreadId, (prev) =>
      prev.map((m) => {
        if (m.id !== msgId || !m.proposedActions) return m;
        return {
          ...m,
          proposedActions: m.proposedActions.map((a) =>
            a.id === actionId ? { ...a, ...patch } : a,
          ),
        };
      }),
    );
  }

  async function handleApproveAction(
    msgId: string,
    action: ProposedActionItem,
  ) {
    updateActionStatus(msgId, action.id, { status: "running" });
    try {
      const result = await invoke<ActionExecutionResult>(
        "execute_approved_action",
        {
          req: {
            actionKind: action.actionKind,
            title: action.title,
            origin: action.origin,
            technicalCommand: action.technicalCommand,
            params: action.params ?? null,
            rollbackCommand: action.rollbackCommand ?? null,
          },
        },
      );
      onAuditEntryRecorded(result.entry);
      updateActionStatus(msgId, action.id, {
        status: result.ok ? "approved" : "error",
        resultMessage: result.message,
      });
    } catch (err) {
      updateActionStatus(msgId, action.id, {
        status: "error",
        resultMessage: err instanceof Error ? err.message : String(err),
      });
    }
  }

  async function handleDeclineAction(
    msgId: string,
    action: ProposedActionItem,
  ) {
    updateActionStatus(msgId, action.id, { status: "declined" });
    try {
      const entry = await invoke<AuditEntry>("reject_proposed_action", {
        req: {
          actionKind: action.actionKind,
          title: action.title,
          origin: action.origin,
          technicalCommand: action.technicalCommand,
        },
      });
      onAuditEntryRecorded(entry);
    } catch {
      /* mantém estado recusado na UI */
    }
  }

  function handleCopy(id: string, content: string) {
    navigator.clipboard?.writeText(content).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  }

  const isConfigured = activeProvider.connected || activeProvider.id === "custom";
  const looseThreads = threads.filter((t) => t.folderId === null);

  function renderThreadItem(thread: ChatThread) {
    const isActive = thread.id === activeThreadId;
    const isMoving = movingThreadId === thread.id;

    return (
      <div key={thread.id} className="space-y-1">
        <div
          className={`group flex items-center justify-between gap-1 rounded-[6px] px-2.5 py-2 transition-colors ${
            isActive
              ? "bg-elevated text-ink-primary"
              : "text-ink-secondary hover:bg-elevated/60 hover:text-ink-primary"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setActiveThreadId(thread.id);
              setEditingMsgId(null);
            }}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
          >
            <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-65" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">{thread.title}</p>
              <span className="tabular-metrics text-[10px] text-ink-tertiary">
                {formatRelativeTime(thread.updatedAt, nowMs)}
              </span>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
            {folders.length > 0 && (
              <button
                type="button"
                onClick={() => setMovingThreadId(isMoving ? null : thread.id)}
                title="Mover para pasta"
                className="cursor-pointer rounded p-1 text-ink-tertiary hover:bg-surface hover:text-ink-primary"
              >
                <Folder className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => handleDeleteThread(thread.id)}
              title="Excluir conversa"
              className="cursor-pointer rounded p-1 text-ink-tertiary hover:bg-surface hover:text-signal-danger"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>

        {isMoving && (
          <div className="ml-3 space-y-0.5 rounded-[6px] border border-hairline bg-canvas p-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => handleMoveThread(thread.id, null)}
              className="block w-full cursor-pointer rounded px-2 py-1 text-left text-ink-secondary hover:bg-elevated hover:text-ink-primary"
            >
              Sem pasta
            </button>
            {folders.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => handleMoveThread(thread.id, f.id)}
                className="block w-full cursor-pointer truncate rounded px-2 py-1 text-left text-ink-secondary hover:bg-elevated hover:text-ink-primary"
              >
                {f.name}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-1 overflow-hidden bg-canvas">
      {/* Coluna autoral esquerda: Kaiju grandão cuja boca abre para revelar conversas e pastas */}
      <KaijuMouthPanel
        open={sidebarOpen}
        onToggle={() => setSidebarOpen((v) => !v)}
        threadCount={threads.length}
        folderCount={folders.length}
      >
        <div className="flex items-center gap-2 border-b border-hairline/70 px-3.5 py-3">
            <button
              type="button"
              onClick={() => handleNewChat(null)}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border border-hairline bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:border-kaiju-blue hover:text-kaiju-blue"
            >
              <Plus className="h-3.5 w-3.5" />
              Nova conversa
            </button>
            <button
              type="button"
              onClick={() => setCreatingFolder((v) => !v)}
              title="Criar pasta (ex: Fortnite Otimização)"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[6px] border border-hairline bg-canvas text-ink-secondary transition-colors hover:border-kaiju-blue hover:text-kaiju-blue"
            >
              <FolderPlus className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Input rápido para nova pasta */}
          {creatingFolder && (
            <form
              onSubmit={handleCreateFolder}
              className="flex items-center gap-1.5 border-b border-hairline px-3 py-2.5"
            >
              <input
                type="text"
                autoFocus
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Ex: Fortnite Otimização"
                className="min-w-0 flex-1 rounded-[4px] border border-hairline bg-canvas px-2 py-1 text-xs text-ink-primary placeholder:text-ink-tertiary focus:border-kaiju-blue focus:outline-none"
              />
              <button
                type="submit"
                className="cursor-pointer rounded-[4px] bg-kaiju-blue px-2 py-1 text-[11px] font-semibold text-canvas"
              >
                OK
              </button>
              <button
                type="button"
                onClick={() => setCreatingFolder(false)}
                className="cursor-pointer p-1 text-ink-tertiary hover:text-ink-primary"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          )}

          {/* Lista de Pastas e Conversas */}
          <div className="flex-1 space-y-4 overflow-y-auto px-2.5 py-3">
            {folders.length > 0 && (
              <div className="space-y-1">
                <span className="tabular-metrics px-2 text-[9px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
                  Pastas
                </span>
                {folders.map((folder) => {
                  const folderThreads = threads.filter(
                    (t) => t.folderId === folder.id,
                  );
                  const isCollapsed = Boolean(collapsedFolders[folder.id]);

                  return (
                    <div key={folder.id} className="space-y-0.5">
                      <div className="group flex items-center justify-between rounded-[6px] px-2 py-1.5 text-xs text-ink-secondary hover:bg-elevated/60 hover:text-ink-primary">
                        <button
                          type="button"
                          onClick={() =>
                            setCollapsedFolders((prev) => ({
                              ...prev,
                              [folder.id]: !prev[folder.id],
                            }))
                          }
                          aria-expanded={!isCollapsed}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left"
                        >
                          <ChevronRight
                            className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ease-out ${
                              isCollapsed ? "rotate-0" : "rotate-90"
                            }`}
                          />
                          <Folder
                            className={`h-3.5 w-3.5 shrink-0 transition-colors duration-200 ${
                              isCollapsed
                                ? "text-kaiju-blue/65"
                                : "text-kaiju-blue"
                            }`}
                          />
                          <span className="truncate font-medium">
                            {folder.name}
                          </span>
                          <span className="tabular-metrics text-[10px] text-ink-tertiary">
                            {folderThreads.length}
                          </span>
                        </button>

                        <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => handleNewChat(folder.id)}
                            title="Nova conversa nesta pasta"
                            className="cursor-pointer rounded p-1 text-ink-tertiary hover:text-kaiju-blue"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteFolder(folder.id)}
                            title="Excluir pasta"
                            className="cursor-pointer rounded p-1 text-ink-tertiary hover:text-signal-danger"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      <div
                        className={`grid transition-[grid-template-rows,opacity] duration-220 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isCollapsed
                            ? "grid-rows-[0fr] opacity-0"
                            : "grid-rows-[1fr] opacity-100"
                        }`}
                      >
                        <div className="overflow-hidden">
                          <div
                            className={`ml-3 space-y-0.5 border-l border-hairline pl-2 pt-0.5 pb-1 transition-transform duration-220 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              isCollapsed ? "-translate-y-1" : "translate-y-0"
                            }`}
                          >
                            {folderThreads.length === 0 ? (
                              <p className="px-2 py-1 text-[11px] text-ink-tertiary">
                                Pasta vazia
                              </p>
                            ) : (
                              folderThreads.map(renderThreadItem)
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-1">
              <span className="tabular-metrics px-2 text-[9px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
                Recentes
              </span>
              {looseThreads.length === 0 ? (
                <p className="px-2 py-2 text-[11px] text-ink-tertiary">
                  Suas conversas aparecerão aqui.
                </p>
              ) : (
                looseThreads.map(renderThreadItem)
              )}
            </div>
          </div>
      </KaijuMouthPanel>

      {/* Área principal da conversa */}
      <div className="relative flex flex-1 flex-col overflow-hidden">
        {/* Fluxo de conversa */}
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto flex w-full max-w-[860px] flex-col gap-7 px-10 pt-10 pb-10">
            {messages.length === 0 ? (
              <div className="flex flex-col items-start gap-4 pt-10">
                <div className="flex items-center gap-3">
                  <KaijuLogoMark className="h-8 w-8 shrink-0" />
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
                    onClick={() => onGoToSettings(activeProvider.id)}
                    className="mt-1 cursor-pointer rounded-[6px] bg-ink-primary px-4 py-2 text-xs font-semibold text-canvas transition-opacity hover:opacity-90"
                  >
                    Configurar chave de API →
                  </button>
                )}
              </div>
            ) : (
              messages.map((msg) => {
                if (msg.role === "user") {
                  const isEditing = editingMsgId === msg.id;

                  return (
                    <div
                      key={msg.id}
                      className="group flex flex-col items-end gap-1.5"
                    >
                      {isEditing ? (
                        <div className="w-full max-w-[78%] space-y-2.5 rounded-[16px] border border-kaiju-blue/60 bg-surface p-3.5">
                          <textarea
                            rows={2}
                            autoFocus
                            value={editingDraft}
                            onChange={(e) => setEditingDraft(e.target.value)}
                            className="w-full resize-none bg-transparent text-[13.5px] leading-relaxed text-ink-primary focus:outline-none"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingMsgId(null)}
                              className="cursor-pointer rounded-[5px] border border-hairline px-3 py-1 text-xs text-ink-secondary hover:text-ink-primary"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(msg.id)}
                              className="cursor-pointer rounded-[5px] bg-kaiju-blue px-3.5 py-1 text-xs font-semibold text-canvas hover:opacity-90"
                            >
                              Salvar e reenviar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="max-w-[78%] rounded-[18px] border border-hairline bg-elevated/85 px-4.5 py-3 text-[13.5px] leading-relaxed text-ink-primary">
                            {msg.content}
                          </div>
                          <div className="flex items-center gap-2.5 pr-1">
                            {!isBusy && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingMsgId(msg.id);
                                  setEditingDraft(msg.content);
                                }}
                                title="Editar mensagem e reenviar"
                                className="inline-flex cursor-pointer items-center gap-1 text-[10.5px] text-ink-tertiary opacity-0 transition-opacity group-hover:opacity-100 hover:text-ink-primary"
                              >
                                <Pencil className="h-3 w-3" />
                                Editar
                              </button>
                            )}
                            <span className="tabular-metrics text-[10px] text-ink-tertiary">
                              {formatRelativeTime(msg.createdAt, nowMs)}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  );
                }

                const isExpanded = Boolean(expandedThinking[msg.id]);

                return (
                  <div key={msg.id} className="flex flex-col gap-3.5">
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

                    {msg.isError ? (
                      <div className="space-y-3 rounded-[8px] border border-signal-danger/40 bg-surface px-4 py-3.5">
                        <div className="flex items-start gap-2.5 text-[13px] text-ink-primary">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-signal-danger" />
                          <p className="leading-relaxed">{msg.content}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onGoToSettings(activeProvider.id)}
                          className="cursor-pointer text-xs font-medium text-kaiju-blue hover:underline"
                        >
                          Abrir Configurações de IA →
                        </button>
                      </div>
                    ) : (
                      msg.content && (
                        <MarkdownMessage
                          content={msg.content}
                          isStreaming={msg.isStreaming}
                        />
                      )
                    )}

                    {!msg.isThinking &&
                      !msg.isStreaming &&
                      !msg.isError &&
                      msg.proposedActions &&
                      msg.proposedActions.length > 0 && (
                        <div className="space-y-2.5">
                          {msg.proposedActions.map((action) => (
                            <ActionProposalCard
                              key={action.id}
                              action={action}
                              onApprove={(a) =>
                                void handleApproveAction(msg.id, a)
                              }
                              onDecline={(a) =>
                                void handleDeclineAction(msg.id, a)
                              }
                            />
                          ))}
                        </div>
                      )}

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
                          {formatRelativeTime(msg.createdAt, nowMs)}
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

        {/* Composer oval limpo */}
        <div className="shrink-0 bg-canvas px-10 pt-2 pb-5">
          <div className="mx-auto w-full max-w-[860px] space-y-2.5">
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
                    onClick={() =>
                      setSnapshotTime(
                        new Date().toLocaleTimeString("pt-BR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        }),
                      )
                    }
                    title="Snapshot real do seu PC anexado à conversa"
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] text-ink-secondary transition-colors hover:bg-elevated hover:text-ink-primary"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span className="tabular-metrics">
                      {autoSnapshot ? `Snapshot ${snapshotTime}` : "Snapshot desligado"}
                    </span>
                  </button>

                  <ModelPickerPopover
                    providers={providers}
                    activeProvider={activeProvider}
                    reasoningEffort={reasoningEffort}
                    onChangeEffort={handleChangeEffort}
                    onSelectProviderModel={onSelectProviderModel}
                    onUpdateProviderModels={onUpdateProviderModels}
                    onManageKeys={onGoToSettings}
                  />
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
    </div>
  );
}
