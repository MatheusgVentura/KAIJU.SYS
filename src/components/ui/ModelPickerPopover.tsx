import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  Check,
  ChevronDown,
  ChevronRight,
  KeyRound,
  Lock,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import type { AiProviderConfig, ProviderId } from "../../types/system";

export type ReasoningEffort = "low" | "medium" | "high";

const EFFORT_OPTIONS: { id: ReasoningEffort; label: string }[] = [
  { id: "low", label: "Baixo" },
  { id: "medium", label: "Médio" },
  { id: "high", label: "Alto" },
];

interface ModelPickerPopoverProps {
  providers: AiProviderConfig[];
  activeProvider: AiProviderConfig;
  reasoningEffort: ReasoningEffort;
  onChangeEffort: (effort: ReasoningEffort) => void;
  onSelectProviderModel: (providerId: ProviderId, model: string) => void;
  onUpdateProviderModels: (providerId: ProviderId, models: string[]) => void;
  onManageKeys: (providerId?: ProviderId) => void;
}

/**
 * Seletor flutuante autoral de Provedores e Modelos no chat (estilo Antigravity
 * com identidade visual KAIJU.SYS). Exibe status de chave por provedor e permite
 * alternar entre todas as IAs configuradas sem sair da conversa.
 */
export function ModelPickerPopover({
  providers,
  activeProvider,
  reasoningEffort,
  onChangeEffort,
  onSelectProviderModel,
  onUpdateProviderModels,
  onManageKeys,
}: ModelPickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const [focusedProviderId, setFocusedProviderId] = useState<ProviderId>(
    activeProvider.id,
  );
  const [refreshingId, setRefreshingId] = useState<ProviderId | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setFocusedProviderId(activeProvider.id);
  }, [activeProvider.id, open]);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      window.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const focusedProvider =
    providers.find((p) => p.id === focusedProviderId) ?? activeProvider;
  const connectedCount = providers.filter(
    (p) => p.connected || p.id === "custom",
  ).length;
  const focusedReady =
    focusedProvider.connected || focusedProvider.id === "custom";

  async function handleRefreshFocused() {
    if (!focusedReady || refreshingId) return;
    setRefreshingId(focusedProvider.id);
    try {
      const models = await invoke<string[]>("fetch_provider_models", {
        providerId: focusedProvider.id,
        baseUrl: focusedProvider.baseUrl ?? null,
        apiKeyOverride: null,
      });
      if (models.length > 0) {
        onUpdateProviderModels(focusedProvider.id, models);
      }
    } catch {
      /* mantém lista atual */
    } finally {
      setRefreshingId(null);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      {/* Botão gatilho dentro do composer */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="tabular-metrics inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] text-ink-secondary transition-colors hover:bg-elevated hover:text-ink-primary focus:outline-none"
      >
        <Sparkles className="h-3 w-3 text-kaiju-blue" />
        <span className="max-w-[190px] truncate font-medium text-ink-primary">
          {activeProvider.defaultModel}
        </span>
        <span className="text-[10px] text-ink-tertiary">
          {EFFORT_OPTIONS.find((e) => e.id === reasoningEffort)?.label}
        </span>
        {!activeProvider.connected && activeProvider.id !== "custom" && (
          <span className="text-[10px] text-signal-warn">• sem chave</span>
        )}
        <ChevronDown
          className={`h-3 w-3 text-ink-tertiary transition-transform duration-200 ${
            open ? "rotate-180" : "rotate-0"
          }`}
        />
      </button>

      {/* Popover flutuante (abre acima do composer) */}
      {open && (
        <div className="absolute bottom-full left-0 z-40 mb-2.5 flex items-end gap-2">
          {/* Coluna principal: Provedores */}
          <div className="w-[272px] overflow-hidden rounded-[10px] border border-hairline bg-surface shadow-[0_14px_40px_rgba(0,0,0,0.32)]">
            <div className="flex items-center justify-between border-b border-hairline px-3.5 py-2.5">
              <span className="tabular-metrics text-[10px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
                Provedor &amp; Modelo
              </span>
              <span className="tabular-metrics text-[10px] text-ink-tertiary">
                {connectedCount}/{providers.length} prontos
              </span>
            </div>

            <div className="space-y-0.5 p-1.5">
              {providers.map((provider) => {
                const isReady = provider.connected || provider.id === "custom";
                const isActive = provider.id === activeProvider.id;
                const isFocused = provider.id === focusedProvider.id;

                return (
                  <button
                    key={provider.id}
                    type="button"
                    onMouseEnter={() => setFocusedProviderId(provider.id)}
                    onClick={() => {
                      if (!isReady) {
                        setOpen(false);
                        onManageKeys(provider.id);
                      } else {
                        setFocusedProviderId(provider.id);
                      }
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-[7px] px-2.5 py-2 text-left transition-colors ${
                      isFocused
                        ? "bg-elevated text-ink-primary"
                        : "text-ink-secondary hover:bg-elevated/60 hover:text-ink-primary"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {isReady ? (
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            isActive ? "bg-kaiju-blue" : "bg-ink-tertiary/60"
                          }`}
                        />
                      ) : (
                        <Lock className="h-3 w-3 shrink-0 text-ink-tertiary" />
                      )}

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`truncate text-xs ${
                              isActive
                                ? "font-semibold text-ink-primary"
                                : "font-medium"
                            }`}
                          >
                            {provider.name}
                          </span>
                        </div>
                        <span className="tabular-metrics block truncate text-[10px] text-ink-tertiary">
                          {isReady ? provider.defaultModel : "Sem chave configurada"}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {!isReady ? (
                        <span className="tabular-metrics rounded-[4px] border border-hairline px-1.5 py-0.5 text-[9px] font-medium text-ink-tertiary">
                          Sem chave
                        </span>
                      ) : isActive ? (
                        <Check className="h-3.5 w-3.5 text-kaiju-blue" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 text-ink-tertiary" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="border-t border-hairline p-1.5">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onManageKeys(focusedProvider.id);
                }}
                className="flex w-full cursor-pointer items-center justify-between rounded-[7px] px-2.5 py-2 text-xs text-ink-secondary transition-colors hover:bg-elevated hover:text-kaiju-blue"
              >
                <span className="inline-flex items-center gap-2">
                  <KeyRound className="h-3.5 w-3.5" />
                  Gerenciar chaves de API
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-ink-tertiary" />
              </button>
            </div>
          </div>

          {/* Submenu lateral: Modelos do provedor focado */}
          <div className="w-[248px] overflow-hidden rounded-[10px] border border-hairline bg-surface shadow-[0_14px_40px_rgba(0,0,0,0.32)]">
            <div className="flex items-center justify-between border-b border-hairline px-3.5 py-2.5">
              <span className="truncate text-[11px] font-semibold text-ink-primary">
                {focusedProvider.name}
              </span>
              {focusedReady && (
                <button
                  type="button"
                  onClick={() => void handleRefreshFocused()}
                  disabled={refreshingId === focusedProvider.id}
                  title="Atualizar modelos direto da API"
                  className="cursor-pointer rounded p-1 text-ink-tertiary transition-colors hover:bg-elevated hover:text-kaiju-blue disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${
                      refreshingId === focusedProvider.id ? "animate-spin" : ""
                    }`}
                  />
                </button>
              )}
            </div>

            {!focusedReady ? (
              <div className="space-y-2.5 p-3.5">
                <p className="text-xs leading-[18px] text-ink-secondary">
                  Nenhuma chave salva para{" "}
                  <span className="font-medium text-ink-primary">
                    {focusedProvider.name}
                  </span>
                  . Adicione uma chave no Cofre do Windows para liberar estes
                  modelos.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onManageKeys(focusedProvider.id);
                  }}
                  className="w-full cursor-pointer rounded-[6px] bg-ink-primary px-3 py-1.5 text-xs font-semibold text-canvas transition-opacity hover:opacity-90"
                >
                  Adicionar chave →
                </button>
              </div>
            ) : (
              <div className="max-h-[210px] space-y-0.5 overflow-y-auto p-1.5">
                {focusedProvider.availableModels.map((model) => {
                  const isCurrent =
                    focusedProvider.id === activeProvider.id &&
                    model === activeProvider.defaultModel;
                  return (
                    <button
                      key={model}
                      type="button"
                      onClick={() => {
                        onSelectProviderModel(focusedProvider.id, model);
                        setOpen(false);
                      }}
                      className={`tabular-metrics flex w-full cursor-pointer items-center justify-between gap-2 rounded-[6px] px-2.5 py-1.5 text-left text-xs transition-colors ${
                        isCurrent
                          ? "bg-elevated font-semibold text-ink-primary"
                          : "text-ink-secondary hover:bg-elevated/60 hover:text-ink-primary"
                      }`}
                    >
                      <span className="truncate">{model}</span>
                      {isCurrent && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-kaiju-blue" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Controle de Nível de Raciocínio (Effort: Baixo / Médio / Alto) */}
            <div className="border-t border-hairline px-3 py-2.5">
              <span className="tabular-metrics mb-2 block text-[9px] font-bold tracking-[0.14em] text-ink-tertiary uppercase">
                Esforço de raciocínio
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-[6px] border border-hairline bg-canvas p-0.5">
                {EFFORT_OPTIONS.map((opt) => {
                  const selected = reasoningEffort === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeEffort(opt.id)}
                      className={`cursor-pointer rounded-[4px] py-1 text-[11px] transition-colors ${
                        selected
                          ? "bg-elevated font-semibold text-kaiju-blue"
                          : "text-ink-secondary hover:text-ink-primary"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
