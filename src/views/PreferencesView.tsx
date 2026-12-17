import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { RefreshCw } from "lucide-react";
import { IndustrialSwitch } from "../components/ui/IndustrialSwitch";
import { SectionRule } from "../components/ui/SectionRule";
import type {
  AiProviderConfig,
  PollIntervalLabel,
  ProviderId,
  ViewMode,
} from "../types/system";

interface AiTestResult {
  ok: boolean;
  latencyMs: number;
  message: string;
}

interface PreferencesViewProps {
  providers: AiProviderConfig[];
  activeProviderId: ProviderId;
  defaultViewMode: ViewMode;
  pollInterval: PollIntervalLabel;
  autoSnapshot: boolean;
  onSelectProvider: (id: ProviderId) => void;
  onSaveProvider: (
    id: ProviderId,
    key: string,
    model: string,
    baseUrl?: string,
  ) => Promise<void>;
  onUpdateProviderModels: (id: ProviderId, models: string[]) => void;
  onChangeDefaultViewMode: (mode: ViewMode) => void;
  onChangePollInterval: (next: PollIntervalLabel) => void;
  onChangeAutoSnapshot: (next: boolean) => void;
}

const POLL_INTERVALS: PollIntervalLabel[] = ["1.0s", "2.0s", "5.0s"];

export function PreferencesView({
  providers,
  activeProviderId,
  defaultViewMode,
  pollInterval,
  autoSnapshot,
  onSelectProvider,
  onSaveProvider,
  onUpdateProviderModels,
  onChangeDefaultViewMode,
  onChangePollInterval,
  onChangeAutoSnapshot,
}: PreferencesViewProps) {
  const activeProvider =
    providers.find((p) => p.id === activeProviderId) ?? providers[0];

  const [keyDraft, setKeyDraft] = useState(activeProvider.maskedKey);
  const [modelDraft, setModelDraft] = useState(activeProvider.defaultModel);
  const [baseUrlDraft, setBaseUrlDraft] = useState(activeProvider.baseUrl ?? "");
  const [showKey, setShowKey] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isFetchingModels, setIsFetchingModels] = useState(false);
  const [testState, setTestState] = useState<"idle" | "testing" | "ok" | "error">("idle");
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  const [autoRestorePoint, setAutoRestorePoint] = useState(true);
  const [startInTray, setStartInTray] = useState(false);

  // Sincroniza o draft quando o cofre carrega do Rust
  useEffect(() => {
    setKeyDraft(activeProvider.maskedKey);
    setModelDraft(activeProvider.defaultModel);
    setBaseUrlDraft(activeProvider.baseUrl ?? "");
  }, [activeProvider.id, activeProvider.maskedKey, activeProvider.defaultModel, activeProvider.baseUrl]);

  function handleProviderChange(nextId: ProviderId) {
    const found = providers.find((p) => p.id === nextId);
    if (!found) return;
    onSelectProvider(found.id);
    setKeyDraft(found.maskedKey);
    setModelDraft(found.defaultModel);
    setBaseUrlDraft(found.baseUrl ?? "");
    setShowKey(false);
    setTestState("idle");
    setFeedback(null);
  }

  async function handleTestConnection() {
    setTestState("testing");
    setFeedback({ text: "Testando conexão real com o provedor..." });
    try {
      const result = await invoke<AiTestResult>("test_ai_connection", {
        providerId: activeProvider.id,
        model: modelDraft,
        baseUrl: baseUrlDraft || null,
        apiKeyOverride:
          keyDraft.trim() && !keyDraft.includes("•") ? keyDraft.trim() : null,
      });
      if (result.ok) {
        setTestState("ok");
        setFeedback({ text: result.message });
      } else {
        setTestState("error");
        setFeedback({ text: result.message, isError: true });
      }
    } catch (err) {
      setTestState("error");
      setFeedback({
        text: err instanceof Error ? err.message : String(err),
        isError: true,
      });
    }
  }

  const hasUsableKey =
    activeProvider.id === "custom" ||
    activeProvider.connected ||
    (keyDraft.trim().length > 0 && !keyDraft.includes("•"));

  async function handleFetchModels(silent = false) {
    if (!hasUsableKey) {
      if (!silent) {
        setFeedback({
          text: `Cole sua chave de API de ${activeProvider.name} ao lado primeiro para buscar os modelos disponíveis.`,
          isError: true,
        });
      }
      return;
    }

    setIsFetchingModels(true);
    if (!silent) {
      setFeedback({
        text: `Buscando modelos mais recentes de ${activeProvider.name}...`,
      });
    }
    try {
      const models = await invoke<string[]>("fetch_provider_models", {
        providerId: activeProvider.id,
        baseUrl: baseUrlDraft || null,
        apiKeyOverride:
          keyDraft.trim() && !keyDraft.includes("•") ? keyDraft.trim() : null,
      });
      if (models.length === 0) {
        if (!silent) {
          setFeedback({
            text: "Nenhum modelo retornado pela API para esta chave.",
            isError: true,
          });
        }
      } else {
        onUpdateProviderModels(activeProvider.id, models);
        if (!models.includes(modelDraft)) {
          setModelDraft(models[0]);
        }
        if (!silent) {
          setFeedback({
            text: `${models.length} modelos atualizados direto da API de ${activeProvider.name}.`,
          });
        }
      }
    } catch (err) {
      if (!silent) {
        setFeedback({
          text: err instanceof Error ? err.message : String(err),
          isError: true,
        });
      }
    } finally {
      setIsFetchingModels(false);
    }
  }

  async function handleSave() {
    setIsSaving(true);
    setFeedback(null);
    const hasNewKey =
      keyDraft.trim().length > 0 && !keyDraft.includes("•");
    try {
      await onSaveProvider(
        activeProvider.id,
        keyDraft,
        modelDraft,
        baseUrlDraft || undefined,
      );
      setFeedback({
        text: "Salvo com segurança no Windows Credential Manager.",
      });
      if (hasNewKey || activeProvider.connected || activeProvider.id === "custom") {
        void handleFetchModels(true);
      }
    } catch (err) {
      setFeedback({
        text: err instanceof Error ? err.message : String(err),
        isError: true,
      });
    } finally {
      setIsSaving(false);
    }
  }

  function cycleInterval() {
    const idx = POLL_INTERVALS.indexOf(pollInterval);
    onChangePollInterval(POLL_INTERVALS[(idx + 1) % POLL_INTERVALS.length]);
  }

  return (
    <div className="flex-1 overflow-y-auto bg-canvas">
      <div className="mx-auto flex w-full max-w-[820px] flex-col gap-8 px-8 py-10">
        {/* SEÇÃO 1: Cards visuais Modo Simples vs Modo Técnico */}
        <section className="space-y-3.5">
          <SectionRule />
          <span className="tabular-metrics block pt-1 text-[10px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
            Como você prefere ver as informações
          </span>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onChangeDefaultViewMode("simple")}
              className={`cursor-pointer rounded-[8px] border p-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue ${
                defaultViewMode === "simple"
                  ? "border-kaiju-blue/70 bg-surface"
                  : "border-hairline bg-surface/60 hover:border-ink-tertiary"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-ink-primary">
                  Modo Simples
                </span>
                {defaultViewMode === "simple" && (
                  <span className="tabular-metrics text-[10px] font-medium text-kaiju-blue uppercase">
                    Ativo
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs leading-[18px] text-ink-secondary">
                Traduz temperaturas e uso de peças para português claro, sem
                siglas técnicas complicadas.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onChangeDefaultViewMode("technical")}
              className={`cursor-pointer rounded-[8px] border p-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue ${
                defaultViewMode === "technical"
                  ? "border-kaiju-blue/70 bg-surface"
                  : "border-hairline bg-surface/60 hover:border-ink-tertiary"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-ink-primary">
                  Modo Técnico
                </span>
                {defaultViewMode === "technical" && (
                  <span className="tabular-metrics text-[10px] font-medium text-kaiju-blue uppercase">
                    Ativo
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs leading-[18px] text-ink-secondary">
                Exibe voltagem, clocks, PIDs de processos e detalhes técnicos
                (estilo CPU-Z / HWInfo).
              </p>
            </button>
          </div>
        </section>

        {/* SEÇÃO 2: Inteligência Artificial (BYOK) conectada ao Windows Credential Manager */}
        <section className="space-y-4">
          <SectionRule />
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="tabular-metrics text-[10px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
              Inteligência artificial (sua chave — BYOK)
            </span>
            <span className="tabular-metrics text-[11px] text-kaiju-blue">
              {activeProvider.connected
                ? "• Chave salva no Cofre do Windows"
                : "• Protegida no Cofre do Windows"}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            {/* Provedor */}
            <select
              aria-label="Provedor de IA"
              value={activeProvider.id}
              onChange={(e) => handleProviderChange(e.target.value as ProviderId)}
              className="h-10 rounded-[6px] border border-hairline bg-surface px-3.5 text-xs font-medium text-ink-primary focus:border-kaiju-blue focus:outline-none md:col-span-3"
            >
              {providers.map((p) => (
                <option key={p.id} value={p.id} className="bg-surface">
                  {p.name} {p.connected ? "•" : ""}
                </option>
              ))}
            </select>

            {/* Modelo (seletor fechado — apenas escolha) */}
            <select
              aria-label="Modelo de IA"
              value={
                activeProvider.availableModels.includes(modelDraft)
                  ? modelDraft
                  : activeProvider.availableModels[0] ?? modelDraft
              }
              onChange={(e) => {
                setModelDraft(e.target.value);
                setFeedback(null);
              }}
              className="tabular-metrics h-10 rounded-[6px] border border-hairline bg-surface px-3 text-xs text-ink-primary focus:border-kaiju-blue focus:outline-none md:col-span-3"
            >
              {activeProvider.availableModels.map((model) => (
                <option key={model} value={model} className="bg-surface">
                  {model}
                </option>
              ))}
            </select>

            {/* Chave API */}
            <div className="flex h-10 items-center justify-between rounded-[6px] border border-hairline bg-surface px-3.5 focus-within:border-kaiju-blue md:col-span-4">
              <input
                type={showKey ? "text" : "password"}
                value={keyDraft}
                onChange={(e) => {
                  setKeyDraft(e.target.value);
                  setFeedback(null);
                }}
                placeholder={
                  activeProvider.id === "custom"
                    ? "Opcional para Ollama local"
                    : "Cole sua chave de API..."
                }
                className="tabular-metrics w-full bg-transparent text-xs text-ink-primary placeholder:text-ink-tertiary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="ml-2 shrink-0 cursor-pointer text-[11px] text-ink-secondary transition-colors hover:text-ink-primary"
              >
                {showKey ? "Ocultar" : "Mostrar"}
              </button>
            </div>

            {/* Botão Salvar */}
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="h-10 cursor-pointer rounded-[6px] bg-ink-primary px-4 text-xs font-semibold text-canvas transition-opacity hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue md:col-span-2"
            >
              {isSaving ? "Salvando..." : "Salvar"}
            </button>
          </div>

          {activeProvider.id === "custom" && (
            <input
              type="url"
              value={baseUrlDraft}
              onChange={(e) => setBaseUrlDraft(e.target.value)}
              placeholder="URL Base OpenAI-Compatible (ex: http://localhost:11434/v1)"
              className="tabular-metrics h-10 w-full rounded-[6px] border border-hairline bg-surface px-3.5 text-xs text-ink-primary placeholder:text-ink-tertiary focus:border-kaiju-blue focus:outline-none"
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`tabular-metrics text-[11px] ${
                feedback?.isError
                  ? "text-signal-danger"
                  : testState === "ok"
                    ? "text-kaiju-blue"
                    : "text-ink-tertiary"
              }`}
            >
              {feedback
                ? feedback.text
                : activeProvider.lastChecked ??
                  "Suas chaves ficam salvas no Cofre de Credenciais do Windows, nunca em texto puro."}
            </span>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => void handleFetchModels(false)}
                disabled={isFetchingModels}
                title={
                  hasUsableKey
                    ? "Buscar lista atualizada de modelos na API do provedor"
                    : "Cole sua chave de API acima primeiro para buscar os modelos"
                }
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-secondary transition-colors hover:text-kaiju-blue disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3 w-3 ${isFetchingModels ? "animate-spin" : ""}`}
                />
                {isFetchingModels ? "Buscando..." : "Atualizar modelos"}
              </button>

              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testState === "testing"}
                className="cursor-pointer text-xs font-medium text-ink-secondary transition-colors hover:text-kaiju-blue disabled:opacity-50"
              >
                {testState === "testing" ? "Testando..." : "Testar conexão"}
              </button>
            </div>
          </div>
        </section>

        {/* SEÇÃO 3: Proteção e Comportamento */}
        <section className="space-y-3">
          <SectionRule />
          <span className="tabular-metrics block pt-1 text-[10px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
            Proteção e comportamento
          </span>

          <div className="divide-y divide-hairline-soft border-t border-b border-hairline-soft">
            <div className="flex items-center justify-between gap-4 py-4">
              <div className="space-y-0.5">
                <p className="text-[13px] font-medium text-ink-primary">
                  Anexar dados do PC automaticamente no Chat
                </p>
                <p className="text-[11px] text-ink-secondary">
                  A IA enxerga temperaturas e processos reais ao responder
                </p>
              </div>
              <IndustrialSwitch
                checked={autoSnapshot}
                onChange={onChangeAutoSnapshot}
                label="Anexar dados do PC automaticamente no Chat"
              />
            </div>

            <div className="flex items-center justify-between gap-4 py-4">
              <div className="space-y-0.5">
                <p className="text-[13px] font-medium text-ink-primary">
                  Criar Ponto de Restauração antes de otimizações
                </p>
                <p className="text-[11px] text-ink-secondary">
                  Garante volta segura pelo próprio Windows
                </p>
              </div>
              <IndustrialSwitch
                checked={autoRestorePoint}
                onChange={setAutoRestorePoint}
                label="Criar Ponto de Restauração antes de otimizações"
              />
            </div>

            <div className="flex items-center justify-between gap-4 py-4">
              <div className="space-y-0.5">
                <p className="text-[13px] font-medium text-ink-primary">
                  Frequência de leitura dos sensores
                </p>
                <p className="text-[11px] text-ink-secondary">
                  Intervalo de atualização de CPU, GPU, memória e disco
                </p>
              </div>
              <button
                type="button"
                onClick={cycleInterval}
                className="tabular-metrics cursor-pointer rounded-[4px] border border-hairline bg-surface px-3 py-1 text-[11px] font-medium text-ink-primary transition-colors hover:border-kaiju-blue"
              >
                {pollInterval}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 py-4">
              <div className="space-y-0.5">
                <p className="text-[13px] font-medium text-ink-primary">
                  Manter leve na bandeja do Windows
                </p>
                <p className="text-[11px] text-ink-secondary">
                  Monitora temperaturas em segundo plano usando o mínimo de
                  memória
                </p>
              </div>
              <IndustrialSwitch
                checked={startInTray}
                onChange={setStartInTray}
                label="Manter leve na bandeja do Windows"
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
