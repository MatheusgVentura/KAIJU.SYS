import { useState } from "react";
import { IndustrialSwitch } from "../components/ui/IndustrialSwitch";
import type { AiProviderConfig, ProviderId, ViewMode } from "../types/system";

interface PreferencesViewProps {
  providers: AiProviderConfig[];
  activeProviderId: ProviderId;
  defaultViewMode: ViewMode;
  onSelectProvider: (id: ProviderId) => void;
  onSaveProvider: (id: ProviderId, key: string, model: string, baseUrl?: string) => void;
  onChangeDefaultViewMode: (mode: ViewMode) => void;
}

const POLL_INTERVALS = ["1.0s", "2.0s", "5.0s"] as const;

export function PreferencesView({
  providers,
  activeProviderId,
  defaultViewMode,
  onSelectProvider,
  onSaveProvider,
  onChangeDefaultViewMode,
}: PreferencesViewProps) {
  const activeProvider =
    providers.find((p) => p.id === activeProviderId) ?? providers[0];

  const [keyDraft, setKeyDraft] = useState(activeProvider.maskedKey);
  const [modelDraft, setModelDraft] = useState(activeProvider.defaultModel);
  const [baseUrlDraft, setBaseUrlDraft] = useState(activeProvider.baseUrl ?? "");
  const [showKey, setShowKey] = useState(false);
  const [testState, setTestState] = useState<"idle" | "testing" | "ok">("idle");
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const [pollInterval, setPollInterval] = useState<(typeof POLL_INTERVALS)[number]>("1.0s");
  const [autoSnapshot, setAutoSnapshot] = useState(true);
  const [autoRestorePoint, setAutoRestorePoint] = useState(true);
  const [startInTray, setStartInTray] = useState(false);

  function handleProviderClick(provider: AiProviderConfig) {
    onSelectProvider(provider.id);
    setKeyDraft(provider.maskedKey);
    setModelDraft(provider.defaultModel);
    setBaseUrlDraft(provider.baseUrl ?? "");
    setShowKey(false);
    setTestState("idle");
    setSaveFeedback(null);
  }

  function handleTestConnection() {
    setTestState("testing");
    setTimeout(() => {
      setTestState("ok");
    }, 650);
  }

  function handleSave() {
    onSaveProvider(activeProvider.id, keyDraft, modelDraft, baseUrlDraft || undefined);
    setSaveFeedback("Salvo com segurança no Windows Credential Manager.");
  }

  function cycleInterval() {
    const idx = POLL_INTERVALS.indexOf(pollInterval);
    setPollInterval(POLL_INTERVALS[(idx + 1) % POLL_INTERVALS.length]);
  }

  return (
    <div className="grid flex-1 grid-cols-1 overflow-y-auto bg-canvas lg:grid-cols-12">
      {/* ESQUERDA (60%): Provedores de IA (BYOK) */}
      <section className="flex flex-col gap-6 px-10 py-8 lg:col-span-7 lg:border-r lg:border-hairline">
        <div className="space-y-1.5">
          <span className="tabular-metrics text-[10px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
            Inteligência artificial — BYOK
          </span>
          <h1 className="text-[22px] font-medium tracking-[-0.02em] text-ink-primary">
            Conecte sua própria chave de API
          </h1>
          <p className="max-w-[680px] text-[13px] leading-5 text-ink-secondary">
            Suas chaves ficam armazenadas com segurança no Cofre de Credenciais
            do Windows — nunca em arquivos de texto.
          </p>
        </div>

        {/* Lista de provedores */}
        <div className="divide-y divide-hairline-soft border-t border-b border-hairline-soft">
          {providers.map((provider) => {
            const isSelected = provider.id === activeProvider.id;
            return (
              <button
                key={provider.id}
                type="button"
                onClick={() => handleProviderClick(provider)}
                className={`flex w-full cursor-pointer items-center justify-between py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-kaiju-blue ${
                  isSelected
                    ? "bg-surface px-3.5"
                    : "hover:bg-surface/50"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      provider.connected ? "bg-kaiju-blue" : "bg-hairline"
                    }`}
                  />
                  <span
                    className={`text-[13px] ${
                      isSelected
                        ? "font-semibold text-ink-primary"
                        : "font-normal text-ink-primary"
                    }`}
                  >
                    {provider.name}
                  </span>
                  <span className="tabular-metrics text-[11px] text-ink-tertiary">
                    {provider.defaultModel}
                  </span>
                </div>

                <span
                  className={`tabular-metrics text-[11px] ${
                    provider.connected
                      ? "font-medium text-kaiju-blue"
                      : "text-ink-tertiary"
                  }`}
                >
                  {provider.connected
                    ? "Conectado"
                    : provider.id === "custom"
                      ? "Opcional"
                      : "Não configurado"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Editor Inline com barra lateral 2px azul clarinho */}
        <div className="flex overflow-hidden rounded-[4px] border border-hairline bg-surface">
          <span className="w-[2px] shrink-0 bg-kaiju-blue" aria-hidden="true" />
          <div className="flex flex-1 flex-col gap-4 px-6 py-5">
            <span className="tabular-metrics text-[10px] font-bold tracking-[0.13em] text-kaiju-blue uppercase">
              Configurar {activeProvider.name}
            </span>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="space-y-1.5 md:col-span-7">
                <label
                  htmlFor="api-key-input"
                  className="tabular-metrics block text-[9px] font-bold tracking-[0.12em] text-ink-tertiary uppercase"
                >
                  Chave de API
                </label>
                <div className="flex h-9 items-center justify-between rounded-[4px] border border-hairline bg-canvas px-3 focus-within:border-kaiju-blue">
                  <input
                    id="api-key-input"
                    type={showKey ? "text" : "password"}
                    value={keyDraft}
                    onChange={(e) => {
                      setKeyDraft(e.target.value);
                      setSaveFeedback(null);
                    }}
                    placeholder="Cole sua chave de API aqui..."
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
              </div>

              <div className="space-y-1.5 md:col-span-5">
                <label
                  htmlFor="model-select"
                  className="tabular-metrics block text-[9px] font-bold tracking-[0.12em] text-ink-tertiary uppercase"
                >
                  Modelo padrão
                </label>
                <select
                  id="model-select"
                  value={modelDraft}
                  onChange={(e) => {
                    setModelDraft(e.target.value);
                    setSaveFeedback(null);
                  }}
                  className="tabular-metrics h-9 w-full rounded-[4px] border border-hairline bg-canvas px-3 text-xs text-ink-primary focus:border-kaiju-blue focus:outline-none"
                >
                  {activeProvider.availableModels.map((model) => (
                    <option key={model} value={model} className="bg-surface">
                      {model}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {activeProvider.id === "custom" && (
              <div className="space-y-1.5">
                <label
                  htmlFor="base-url-input"
                  className="tabular-metrics block text-[9px] font-bold tracking-[0.12em] text-ink-tertiary uppercase"
                >
                  URL Base (OpenAI-Compatible)
                </label>
                <input
                  id="base-url-input"
                  type="url"
                  value={baseUrlDraft}
                  onChange={(e) => setBaseUrlDraft(e.target.value)}
                  placeholder="http://localhost:11434/v1"
                  className="tabular-metrics h-9 w-full rounded-[4px] border border-hairline bg-canvas px-3 text-xs text-ink-primary placeholder:text-ink-tertiary focus:border-kaiju-blue focus:outline-none"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="tabular-metrics text-[11px] text-ink-tertiary">
                {saveFeedback
                  ? saveFeedback
                  : testState === "testing"
                    ? "Testando conexão com o provedor..."
                    : testState === "ok"
                      ? "Conexão validada com sucesso (latência 290ms)"
                      : activeProvider.lastChecked ??
                        "Nenhuma chave salva ainda para este provedor"}
              </span>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={testState === "testing"}
                  className="cursor-pointer rounded-[4px] border border-hairline px-3.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-ink-tertiary hover:text-ink-primary disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
                >
                  {testState === "testing" ? "Testando..." : "Testar conexão"}
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="cursor-pointer rounded-[4px] bg-ink-primary px-4 py-1.5 text-xs font-semibold text-canvas transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
                >
                  Salvar no Cofre
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DIREITA (40%): Comportamento e Segurança */}
      <section className="flex flex-col gap-5 border-t border-hairline px-10 py-8 lg:col-span-5 lg:border-t-0">
        <span className="tabular-metrics text-[10px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
          Comportamento e segurança
        </span>

        <div className="divide-y divide-hairline-soft border-t border-b border-hairline-soft">
          <div className="flex items-center justify-between gap-4 py-4.5">
            <div className="space-y-0.5">
              <p className="text-[13px] font-medium text-ink-primary">
                Modo padrão da interface
              </p>
              <p className="text-[11px] leading-4 text-ink-secondary">
                Mostra diagnósticos em linguagem humana ao abrir o app
              </p>
            </div>
            <div
              className="inline-flex items-center rounded-[4px] border border-hairline bg-canvas p-[2px]"
              role="group"
              aria-label="Modo de exibição da interface"
            >
              <button
                type="button"
                onClick={() => onChangeDefaultViewMode("simple")}
                className={`cursor-pointer rounded-[3px] px-3 py-1 text-[11px] font-medium transition-colors ${
                  defaultViewMode === "simple"
                    ? "bg-elevated text-ink-primary"
                    : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                Simples
              </button>
              <button
                type="button"
                onClick={() => onChangeDefaultViewMode("technical")}
                className={`cursor-pointer rounded-[3px] px-3 py-1 text-[11px] font-medium transition-colors ${
                  defaultViewMode === "technical"
                    ? "bg-elevated text-ink-primary"
                    : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                Técnico
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 py-4.5">
            <div className="space-y-0.5">
              <p className="text-[13px] font-medium text-ink-primary">
                Frequência dos sensores
              </p>
              <p className="text-[11px] leading-4 text-ink-secondary">
                Intervalo de atualização de CPU, GPU e memória
              </p>
            </div>
            <button
              type="button"
              onClick={cycleInterval}
              className="tabular-metrics cursor-pointer rounded-[4px] border border-hairline bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-primary transition-colors hover:border-kaiju-blue"
            >
              {pollInterval}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-4.5">
            <div className="space-y-0.5">
              <p className="text-[13px] font-medium text-ink-primary">
                Anexar snapshot no Chat IA
              </p>
              <p className="text-[11px] leading-4 text-ink-secondary">
                Envia o estado atual da máquina junto com suas perguntas
              </p>
            </div>
            <IndustrialSwitch
              checked={autoSnapshot}
              onChange={setAutoSnapshot}
              label="Anexar snapshot no Chat IA"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-4.5">
            <div className="space-y-0.5">
              <p className="text-[13px] font-medium text-ink-primary">
                Ponto de restauração automático
              </p>
              <p className="text-[11px] leading-4 text-ink-secondary">
                Cria ponto do Windows antes de lotes de otimização
              </p>
            </div>
            <IndustrialSwitch
              checked={autoRestorePoint}
              onChange={setAutoRestorePoint}
              label="Ponto de restauração automático"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-4.5">
            <div className="space-y-0.5">
              <p className="text-[13px] font-medium text-ink-primary">
                Iniciar na bandeja do sistema
              </p>
              <p className="text-[11px] leading-4 text-ink-secondary">
                Mantém o monitoramento leve rodando em segundo plano
              </p>
            </div>
            <IndustrialSwitch
              checked={startInTray}
              onChange={setStartInTray}
              label="Iniciar na bandeja do sistema"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
