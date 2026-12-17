import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Check, ChevronDown, Lock, RefreshCw, Trash2 } from "lucide-react";
import { SectionRule } from "../components/ui/SectionRule";
import type {
  AiProviderConfig,
  ProviderId,
  ViewMode,
} from "../types/system";

type PollInterval = "1.0s" | "2.0s" | "5.0s";

interface AiTestResult {
  ok: boolean;
  latencyMs: number;
  message: string;
}

interface PreferencesViewProps {
  providers: AiProviderConfig[];
  activeProviderId: ProviderId;
  initialExpandedProviderId?: ProviderId | null;
  onConsumeInitialExpanded?: () => void;
  onSelectProvider: (id: ProviderId) => void;
  onSaveProvider: (
    id: ProviderId,
    key: string,
    model: string,
    baseUrl?: string,
  ) => Promise<void>;
  onRemoveProviderKey: (id: ProviderId) => Promise<void>;
  onUpdateProviderModels: (id: ProviderId, models: string[]) => void;
  defaultViewMode: ViewMode;
  onChangeDefaultViewMode: (mode: ViewMode) => void;
  pollInterval: PollInterval;
  onChangePollInterval: (interval: PollInterval) => void;
  autoSnapshot: boolean;
  onChangeAutoSnapshot: (value: boolean) => void;
  minimizeToTray: boolean;
  onChangeMinimizeToTray: (value: boolean) => void;
  appVersion: string;
  availableUpdateVersion?: string | null;
  isUpdating?: boolean;
  onCheckUpdate: () => Promise<{
    currentVersion: string;
    latestVersion: string;
    hasUpdate: boolean;
  }>;
  onInstallUpdate: () => Promise<void>;
}

const POLL_INTERVALS: PollInterval[] = ["1.0s", "2.0s", "5.0s"];

function IndustrialSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-[20px] w-[36px] shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue ${
        checked
          ? "border-kaiju-blue bg-kaiju-blue/15"
          : "border-hairline bg-surface"
      }`}
    >
      <span
        className={`inline-block h-[12px] w-[12px] rounded-full transition-transform ${
          checked
            ? "translate-x-[19px] bg-kaiju-blue"
            : "translate-x-[3px] bg-ink-tertiary"
        }`}
      />
    </button>
  );
}

export function PreferencesView({
  providers,
  activeProviderId,
  initialExpandedProviderId,
  onConsumeInitialExpanded,
  onSelectProvider,
  onSaveProvider,
  onRemoveProviderKey,
  onUpdateProviderModels,
  defaultViewMode,
  onChangeDefaultViewMode,
  pollInterval,
  onChangePollInterval,
  autoSnapshot,
  onChangeAutoSnapshot,
  minimizeToTray,
  onChangeMinimizeToTray,
  appVersion,
  availableUpdateVersion,
  isUpdating = false,
  onCheckUpdate,
  onInstallUpdate,
}: PreferencesViewProps) {
  const [expandedId, setExpandedId] = useState<ProviderId | null>(
    initialExpandedProviderId ?? activeProviderId,
  );
  const editingProvider =
    providers.find((p) => p.id === expandedId) ?? null;

  const [keyDraft, setKeyDraft] = useState("");
  const [modelDraft, setModelDraft] = useState("");
  const [baseUrlDraft, setBaseUrlDraft] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isFetchingModels, setIsFetchingModels] = useState(false);
  const [testState, setTestState] = useState<"idle" | "testing" | "ok" | "error">("idle");
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  const [autoRestorePoint, setAutoRestorePoint] = useState(true);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);

  async function handleManualCheckUpdate() {
    setCheckingUpdate(true);
    setUpdateMsg(null);
    try {
      const info = await onCheckUpdate();
      setUpdateMsg(
        info.hasUpdate
          ? `Nova versão v${info.latestVersion} disponível!`
          : `Você já está na versão mais recente (v${info.currentVersion}).`,
      );
    } catch (err) {
      setUpdateMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setCheckingUpdate(false);
    }
  }

  useEffect(() => {
    if (initialExpandedProviderId) {
      setExpandedId(initialExpandedProviderId);
      onConsumeInitialExpanded?.();
    }
  }, [initialExpandedProviderId, onConsumeInitialExpanded]);

  useEffect(() => {
    if (!editingProvider) return;
    setKeyDraft(editingProvider.maskedKey);
    setModelDraft(editingProvider.defaultModel);
    setBaseUrlDraft(editingProvider.baseUrl ?? "");
    setShowKey(false);
    setTestState("idle");
    setFeedback(null);
  }, [
    editingProvider?.id,
    editingProvider?.maskedKey,
    editingProvider?.defaultModel,
    editingProvider?.baseUrl,
  ]);

  const connectedCount = providers.filter(
    (p) => p.connected || p.id === "custom",
  ).length;

  function toggleExpand(id: ProviderId) {
    setExpandedId((prev) => (prev === id ? null : id));
  }

  function hasUsableKeyFor(provider: AiProviderConfig) {
    return (
      provider.id === "custom" ||
      provider.connected ||
      (keyDraft.trim().length > 0 && !keyDraft.includes("•"))
    );
  }

  async function handleFetchModels(provider: AiProviderConfig, silent = false) {
    if (!hasUsableKeyFor(provider)) {
      if (!silent) {
        setFeedback({
          text: `Cole sua chave de API de ${provider.name} acima primeiro para buscar os modelos disponíveis.`,
          isError: true,
        });
      }
      return;
    }

    setIsFetchingModels(true);
    if (!silent) {
      setFeedback({
        text: `Buscando modelos mais recentes de ${provider.name}...`,
      });
    }
    try {
      const models = await invoke<string[]>("fetch_provider_models", {
        providerId: provider.id,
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
        onUpdateProviderModels(provider.id, models);
        if (!models.includes(modelDraft)) {
          setModelDraft(models[0]);
        }
        if (!silent) {
          setFeedback({
            text: `${models.length} modelos atualizados direto da API de ${provider.name}.`,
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

  async function handleTestConnection(provider: AiProviderConfig) {
    setTestState("testing");
    setFeedback({ text: `Testando conexão real com ${provider.name}...` });
    try {
      const result = await invoke<AiTestResult>("test_ai_connection", {
        providerId: provider.id,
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

  async function handleSave(provider: AiProviderConfig) {
    setIsSaving(true);
    setFeedback(null);
    const hasNewKey = keyDraft.trim().length > 0 && !keyDraft.includes("•");
    try {
      await onSaveProvider(
        provider.id,
        keyDraft,
        modelDraft,
        baseUrlDraft || undefined,
      );
      setFeedback({
        text: `Chave de ${provider.name} salva no Windows Credential Manager.`,
      });
      if (hasNewKey || provider.connected || provider.id === "custom") {
        void handleFetchModels(provider, true);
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

  async function handleRemoveKey(provider: AiProviderConfig) {
    setIsSaving(true);
    setFeedback(null);
    try {
      await onRemoveProviderKey(provider.id);
      setKeyDraft("");
      setTestState("idle");
      setFeedback({
        text: `Chave de ${provider.name} removida do Cofre do Windows.`,
      });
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

        {/* SEÇÃO 2: Lista Multi-Chave de Provedores de IA (BYOK) */}
        <section className="space-y-3.5">
          <SectionRule />
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div>
              <span className="tabular-metrics block text-[10px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
                Chaves de API conectadas (BYOK)
              </span>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Você pode cadastrar várias IAs ao mesmo tempo e alternar entre
                elas direto no chat.
              </p>
            </div>
            <span className="tabular-metrics text-[11px] text-kaiju-blue">
              • {connectedCount}/{providers.length} prontos no Cofre do Windows
            </span>
          </div>

          <div className="divide-y divide-hairline-soft border-t border-b border-hairline-soft">
            {providers.map((provider) => {
              const isExpanded = expandedId === provider.id;
              const isActive = activeProviderId === provider.id;
              const isReady = provider.connected || provider.id === "custom";

              return (
                <div key={provider.id} className="py-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleExpand(provider.id)}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                    >
                      {isReady ? (
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            isActive ? "bg-kaiju-blue" : "bg-kaiju-blue/45"
                          }`}
                        />
                      ) : (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-ink-tertiary" />
                      )}

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-semibold text-ink-primary">
                            {provider.name}
                          </span>
                          {isActive && (
                            <span className="tabular-metrics rounded-[4px] border border-kaiju-blue/40 bg-kaiju-blue/10 px-1.5 py-0.5 text-[9px] font-semibold text-kaiju-blue uppercase">
                              Padrão no chat
                            </span>
                          )}
                        </div>
                        <div className="tabular-metrics mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-ink-tertiary">
                          <span>{provider.defaultModel}</span>
                          <span>•</span>
                          {provider.connected ? (
                            <span className="text-kaiju-blue">
                              Chave salva ({provider.maskedKey})
                            </span>
                          ) : provider.id === "custom" ? (
                            <span>Local / URL customizada</span>
                          ) : (
                            <span>Sem chave</span>
                          )}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-2">
                      {isReady && !isActive && (
                        <button
                          type="button"
                          onClick={() => onSelectProvider(provider.id)}
                          className="cursor-pointer rounded-[5px] border border-hairline bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:border-kaiju-blue hover:text-kaiju-blue"
                        >
                          Usar no chat
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleExpand(provider.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-[5px] border border-hairline bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-primary transition-colors hover:border-ink-tertiary"
                      >
                        {provider.connected ? "Editar" : "Configurar"}
                        <ChevronDown
                          className={`h-3 w-3 text-ink-tertiary transition-transform duration-200 ${
                            isExpanded ? "rotate-180" : "rotate-0"
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Painel expansível suave para configurar a chave deste provedor */}
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isExpanded
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      {isExpanded && (
                        <div className="mt-4 space-y-3 rounded-[8px] border border-hairline bg-surface/65 p-4">
                          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                            {/* Modelo (seletor fechado) */}
                            <select
                              aria-label={`Modelo de ${provider.name}`}
                              value={
                                provider.availableModels.includes(modelDraft)
                                  ? modelDraft
                                  : provider.availableModels[0] ?? modelDraft
                              }
                              onChange={(e) => {
                                setModelDraft(e.target.value);
                                setFeedback(null);
                              }}
                              className="tabular-metrics h-10 rounded-[6px] border border-hairline bg-canvas px-3 text-xs text-ink-primary focus:border-kaiju-blue focus:outline-none md:col-span-4"
                            >
                              {provider.availableModels.map((model) => (
                                <option
                                  key={model}
                                  value={model}
                                  className="bg-surface"
                                >
                                  {model}
                                </option>
                              ))}
                            </select>

                            {/* Chave API */}
                            <div className="flex h-10 items-center justify-between rounded-[6px] border border-hairline bg-canvas px-3.5 focus-within:border-kaiju-blue md:col-span-6">
                              <input
                                type={showKey ? "text" : "password"}
                                value={keyDraft}
                                onChange={(e) => {
                                  setKeyDraft(e.target.value);
                                  setFeedback(null);
                                }}
                                placeholder={
                                  provider.id === "custom"
                                    ? "Opcional para Ollama local"
                                    : `Cole sua chave de API de ${provider.name}...`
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

                            {/* Salvar */}
                            <button
                              type="button"
                              onClick={() => void handleSave(provider)}
                              disabled={isSaving}
                              className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] bg-ink-primary px-4 text-xs font-semibold text-canvas transition-opacity hover:opacity-90 disabled:opacity-50 md:col-span-2"
                            >
                              <Check className="h-3.5 w-3.5" />
                              {isSaving ? "..." : "Salvar"}
                            </button>
                          </div>

                          {provider.id === "custom" && (
                            <input
                              type="url"
                              value={baseUrlDraft}
                              onChange={(e) => setBaseUrlDraft(e.target.value)}
                              placeholder="URL Base OpenAI-Compatible (ex: http://localhost:11434/v1)"
                              className="tabular-metrics h-10 w-full rounded-[6px] border border-hairline bg-canvas px-3.5 text-xs text-ink-primary placeholder:text-ink-tertiary focus:border-kaiju-blue focus:outline-none"
                            />
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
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
                                : "Chave criptografada no Windows Credential Manager."}
                            </span>

                            <div className="flex items-center gap-4">
                              <button
                                type="button"
                                onClick={() => void handleFetchModels(provider, false)}
                                disabled={isFetchingModels}
                                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-secondary transition-colors hover:text-kaiju-blue disabled:opacity-50"
                              >
                                <RefreshCw
                                  className={`h-3 w-3 ${isFetchingModels ? "animate-spin" : ""}`}
                                />
                                {isFetchingModels ? "Buscando..." : "Atualizar modelos"}
                              </button>

                              <button
                                type="button"
                                onClick={() => void handleTestConnection(provider)}
                                disabled={testState === "testing"}
                                className="cursor-pointer text-xs font-medium text-ink-secondary transition-colors hover:text-kaiju-blue disabled:opacity-50"
                              >
                                {testState === "testing" ? "Testando..." : "Testar"}
                              </button>

                              {provider.connected && (
                                <button
                                  type="button"
                                  onClick={() => void handleRemoveKey(provider)}
                                  disabled={isSaving}
                                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-ink-tertiary transition-colors hover:text-signal-danger disabled:opacity-50"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  Remover
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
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
                checked={minimizeToTray}
                onChange={onChangeMinimizeToTray}
                label="Manter leve na bandeja do Windows"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div className="space-y-0.5">
                <p className="text-[13px] font-medium text-ink-primary">
                  Versão e atualizações do KAIJU.SYS
                </p>
                <p className="tabular-metrics text-[11px] text-ink-secondary">
                  {updateMsg ?? `Instalado: v${appVersion} • Verificação automática via GitHub Releases`}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                {availableUpdateVersion ? (
                  <button
                    type="button"
                    onClick={() => void onInstallUpdate()}
                    disabled={isUpdating}
                    className="tabular-metrics cursor-pointer rounded-[5px] bg-kaiju-blue px-3 py-1.5 text-xs font-semibold text-canvas transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    {isUpdating
                      ? "Baixando..."
                      : `Atualizar para v${availableUpdateVersion}`}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleManualCheckUpdate()}
                    disabled={checkingUpdate}
                    className="cursor-pointer rounded-[5px] border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:border-kaiju-blue hover:text-kaiju-blue disabled:opacity-50"
                  >
                    {checkingUpdate ? "Verificando..." : "Verificar atualizações"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
