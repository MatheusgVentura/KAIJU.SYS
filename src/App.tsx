import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { invoke } from "@tauri-apps/api/core";
import { TopNav, type ThemeMode } from "./components/layout/TopNav";
import {
  GUIDED_ACTIONS,
  INITIAL_PROVIDERS,
} from "./data/mockSystem";
import { useSystemTelemetry } from "./hooks/useSystemTelemetry";
import type {
  AiProviderConfig,
  AuditEntry,
  PollIntervalLabel,
  ProviderId,
  TabId,
  ViewMode,
} from "./types/system";
import { AiSpecialistView } from "./views/AiSpecialistView";
import { AuditView } from "./views/AuditView";
import { HealthView } from "./views/HealthView";
import { PreferencesView } from "./views/PreferencesView";

interface ProviderVaultStatus {
  providerId: string;
  hasKey: boolean;
  maskedKey: string;
}

interface AuditStateResponse {
  entries: AuditEntry[];
  lastRestorePoint: string | null;
  dbPath: string;
}

interface ActionExecutionResult {
  ok: boolean;
  message: string;
  entry: AuditEntry;
}

interface RestorePointResult {
  execution: ActionExecutionResult;
  lastRestorePoint: string | null;
}

interface UpdateCheckResult {
  currentVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  downloadUrl: string | null;
  releaseUrl: string;
  notes: string | null;
}

const PREFS_STORAGE_KEY = "kaiju-ai-prefs";

interface StoredAiPrefs {
  activeProviderId: ProviderId;
  models: Partial<Record<ProviderId, string>>;
  customBaseUrl?: string;
}

function loadStoredAiPrefs(): StoredAiPrefs | null {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredAiPrefs) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("health");
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = window.localStorage.getItem("kaiju-theme");
    return saved === "light" ? "light" : "dark";
  });
  const [viewMode, setViewMode] = useState<ViewMode>("simple");
  const [pollInterval, setPollInterval] = useState<PollIntervalLabel>("1.0s");
  const [autoSnapshot, setAutoSnapshot] = useState(true);
  const [minimizeToTray, setMinimizeToTray] = useState<boolean>(() => {
    const saved = window.localStorage.getItem("kaiju-minimize-tray");
    return saved === null ? true : saved === "true";
  });
  const telemetry = useSystemTelemetry(pollInterval);

  const [guidedPrompt, setGuidedPrompt] = useState<string | undefined>(undefined);
  const [settingsFocusProvider, setSettingsFocusProvider] = useState<ProviderId | null>(null);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [lastRestorePoint, setLastRestorePoint] = useState("Ainda não criado");
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);
  const [isInstallingUpdate, setIsInstallingUpdate] = useState(false);

  const storedPrefs = loadStoredAiPrefs();
  const [activeProviderId, setActiveProviderId] = useState<ProviderId>(
    storedPrefs?.activeProviderId ?? "gemini",
  );
  const [providers, setProviders] = useState<AiProviderConfig[]>(() =>
    INITIAL_PROVIDERS.map((p) => ({
      ...p,
      defaultModel: storedPrefs?.models?.[p.id] ?? p.defaultModel,
      baseUrl:
        p.id === "custom" && storedPrefs?.customBaseUrl
          ? storedPrefs.customBaseUrl
          : p.baseUrl,
    })),
  );

  const activeProvider =
    providers.find((p) => p.id === activeProviderId) ?? providers[0];

  // Carrega status real das chaves salvas no Windows Credential Manager
  useEffect(() => {
    let mounted = true;
    invoke<ProviderVaultStatus[]>("get_ai_vault_status")
      .then((statuses) => {
        if (!mounted) return;
        setProviders((prev) =>
          prev.map((p) => {
            const match = statuses.find((s) => s.providerId === p.id);
            if (!match) return p;
            return {
              ...p,
              connected: match.hasKey,
              maskedKey: match.maskedKey,
            };
          }),
        );
      })
      .catch(() => {
        // Preview web fora do Tauri
      });

    invoke<AuditStateResponse>("get_audit_state")
      .then((state) => {
        if (!mounted) return;
        setAuditEntries(state.entries);
        if (state.lastRestorePoint) {
          setLastRestorePoint(state.lastRestorePoint);
        }
      })
      .catch(() => {
        // Preview web fora do Tauri
      });

    // Verifica silenciosamente se existe nova versão nas Releases do GitHub
    invoke<UpdateCheckResult>("check_app_update")
      .then((info) => {
        if (!mounted) return;
        setUpdateInfo(info);
      })
      .catch(() => {
        // Offline ou preview web
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("light", theme === "light");
    root.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem("kaiju-theme", theme);
  }, [theme]);

  useEffect(() => {
    window.localStorage.setItem("kaiju-minimize-tray", String(minimizeToTray));
    invoke("set_minimize_to_tray", { enabled: minimizeToTray }).catch(() => {
      // Preview web fora do Tauri
    });
  }, [minimizeToTray]);

  function persistNonSecretPrefs(
    nextActiveId: ProviderId,
    nextProviders: AiProviderConfig[],
  ) {
    const models: Partial<Record<ProviderId, string>> = {};
    let customBaseUrl: string | undefined;
    for (const p of nextProviders) {
      models[p.id] = p.defaultModel;
      if (p.id === "custom") customBaseUrl = p.baseUrl;
    }
    const payload: StoredAiPrefs = {
      activeProviderId: nextActiveId,
      models,
      customBaseUrl,
    };
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(payload));
  }

  function handleToggleTheme(origin: { x: number; y: number }) {
    const nextTheme: ThemeMode = theme === "dark" ? "light" : "dark";
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!doc.startViewTransition) {
      setTheme(nextTheme);
      return;
    }

    const maxRadius = Math.hypot(
      Math.max(origin.x, window.innerWidth - origin.x),
      Math.max(origin.y, window.innerHeight - origin.y),
    );

    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        setTheme(nextTheme);
      });
      const root = document.documentElement;
      root.classList.toggle("light", nextTheme === "light");
      root.classList.toggle("dark", nextTheme === "dark");
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${origin.x}px ${origin.y}px)`,
              `circle(${maxRadius}px at ${origin.x}px ${origin.y}px)`,
            ],
          },
          {
            duration: 280,
            easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        );
      })
      .catch(() => {});
  }

  function handleStartGuidedChat(prompt: string) {
    setGuidedPrompt(prompt);
    setActiveTab("ai");
  }

  function handleAuditEntryRecorded(entry: AuditEntry) {
    setAuditEntries((prev) => [entry, ...prev.filter((e) => e.id !== entry.id)]);
  }

  async function handleRevertEntry(
    id: string,
  ): Promise<{ ok: boolean; message: string }> {
    const result = await invoke<ActionExecutionResult>("rollback_audit_entry", {
      entryId: id,
    });
    setAuditEntries((prev) =>
      prev.map((entry) => (entry.id === id ? result.entry : entry)),
    );
    return { ok: result.ok, message: result.message };
  }

  async function handleCreateRestorePoint(): Promise<{
    ok: boolean;
    message: string;
  }> {
    const res = await invoke<RestorePointResult>(
      "create_windows_restore_point",
    );
    handleAuditEntryRecorded(res.execution.entry);
    if (res.lastRestorePoint) {
      setLastRestorePoint(res.lastRestorePoint);
    }
    return { ok: res.execution.ok, message: res.execution.message };
  }

  async function handleCheckUpdate(): Promise<UpdateCheckResult> {
    const info = await invoke<UpdateCheckResult>("check_app_update");
    setUpdateInfo(info);
    return info;
  }

  async function handleInstallUpdate() {
    if (!updateInfo?.hasUpdate) return;
    if (!updateInfo.downloadUrl) {
      window.open(updateInfo.releaseUrl, "_blank");
      return;
    }
    setIsInstallingUpdate(true);
    try {
      await invoke<string>("install_app_update", {
        downloadUrl: updateInfo.downloadUrl,
        version: updateInfo.latestVersion,
      });
    } finally {
      setIsInstallingUpdate(false);
    }
  }

  function handleSelectProvider(id: ProviderId) {
    setActiveProviderId(id);
    persistNonSecretPrefs(id, providers);
  }

  function handleSelectProviderModel(id: ProviderId, model: string) {
    setActiveProviderId(id);
    setProviders((prev) => {
      const updated = prev.map((p) =>
        p.id === id ? { ...p, defaultModel: model } : p,
      );
      persistNonSecretPrefs(id, updated);
      return updated;
    });
  }

  async function handleRemoveProviderKey(id: ProviderId) {
    const vaultResult = await invoke<ProviderVaultStatus>("save_ai_key", {
      providerId: id,
      apiKey: "",
    });
    setProviders((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              connected: vaultResult.hasKey,
              maskedKey: vaultResult.maskedKey,
              lastChecked: undefined,
            }
          : p,
      ),
    );
  }

  function handleGoToSettings(providerId?: ProviderId) {
    if (providerId) {
      setSettingsFocusProvider(providerId);
    }
    setActiveTab("preferences");
  }

  function handleUpdateProviderModels(id: ProviderId, models: string[]) {
    setProviders((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              availableModels: models,
            }
          : p,
      ),
    );
  }

  async function handleSaveProvider(
    id: ProviderId,
    key: string,
    model: string,
    baseUrl?: string,
  ) {
    // Só envia para o Cofre do Windows se o usuário digitou uma nova chave (não a versão mascarada)
    let vaultResult: ProviderVaultStatus | null = null;
    if (!key.includes("•")) {
      vaultResult = await invoke<ProviderVaultStatus>("save_ai_key", {
        providerId: id,
        apiKey: key.trim(),
      });
    }

    setProviders((prev) => {
      const updated = prev.map((p) => {
        if (p.id !== id) return p;
        return {
          ...p,
          defaultModel: model,
          baseUrl: baseUrl ?? p.baseUrl,
          connected: vaultResult ? vaultResult.hasKey : p.connected,
          maskedKey: vaultResult ? vaultResult.maskedKey : p.maskedKey,
          lastChecked: "Salvo no Windows Credential Manager",
        };
      });
      persistNonSecretPrefs(id, updated);
      return updated;
    });
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-canvas text-ink-primary">
      <TopNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        availableUpdateVersion={
          updateInfo?.hasUpdate ? updateInfo.latestVersion : null
        }
        isUpdating={isInstallingUpdate}
        onInstallUpdate={() => void handleInstallUpdate()}
      />

      <main className="flex flex-1 flex-col overflow-hidden">
        {activeTab === "health" && (
          <HealthView
            viewMode={viewMode}
            pollInterval={pollInterval}
            telemetry={telemetry}
            guidedActions={GUIDED_ACTIONS}
            onStartGuidedChat={handleStartGuidedChat}
          />
        )}

        {activeTab === "ai" && (
          <AiSpecialistView
            initialPrompt={guidedPrompt}
            onConsumeInitialPrompt={() => setGuidedPrompt(undefined)}
            providers={providers}
            activeProvider={activeProvider}
            onSelectProviderModel={handleSelectProviderModel}
            onUpdateProviderModels={handleUpdateProviderModels}
            autoSnapshot={autoSnapshot}
            onGoToSettings={handleGoToSettings}
            onAuditEntryRecorded={handleAuditEntryRecorded}
          />
        )}

        {activeTab === "audit" && (
          <AuditView
            viewMode={viewMode}
            entries={auditEntries}
            lastRestorePoint={lastRestorePoint}
            onRevertEntry={handleRevertEntry}
            onCreateRestorePoint={handleCreateRestorePoint}
          />
        )}

        {activeTab === "preferences" && (
          <PreferencesView
            providers={providers}
            activeProviderId={activeProviderId}
            initialExpandedProviderId={settingsFocusProvider}
            onConsumeInitialExpanded={() => setSettingsFocusProvider(null)}
            defaultViewMode={viewMode}
            pollInterval={pollInterval}
            autoSnapshot={autoSnapshot}
            minimizeToTray={minimizeToTray}
            onSelectProvider={handleSelectProvider}
            onSaveProvider={handleSaveProvider}
            onRemoveProviderKey={handleRemoveProviderKey}
            onUpdateProviderModels={handleUpdateProviderModels}
            onChangeDefaultViewMode={setViewMode}
            onChangePollInterval={setPollInterval}
            onChangeAutoSnapshot={setAutoSnapshot}
            onChangeMinimizeToTray={setMinimizeToTray}
            appVersion={updateInfo?.currentVersion ?? "1.0.0"}
            availableUpdateVersion={
              updateInfo?.hasUpdate ? updateInfo.latestVersion : null
            }
            isUpdating={isInstallingUpdate}
            onCheckUpdate={handleCheckUpdate}
            onInstallUpdate={handleInstallUpdate}
          />
        )}
      </main>
    </div>
  );
}
