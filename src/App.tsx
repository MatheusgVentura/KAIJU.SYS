import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { TopNav, type ThemeMode } from "./components/layout/TopNav";
import {
  GUIDED_ACTIONS,
  INITIAL_AUDIT_ENTRIES,
  INITIAL_PROPOSAL,
  INITIAL_PROVIDERS,
} from "./data/mockSystem";
import { useSystemTelemetry } from "./hooks/useSystemTelemetry";
import type {
  AiProviderConfig,
  AuditEntry,
  OptimizationProposal,
  PollIntervalLabel,
  ProviderId,
  TabId,
  ViewMode,
} from "./types/system";
import { AiSpecialistView } from "./views/AiSpecialistView";
import { AuditView } from "./views/AuditView";
import { HealthView } from "./views/HealthView";
import { PreferencesView } from "./views/PreferencesView";

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("health");
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = window.localStorage.getItem("kaiju-theme");
    return saved === "light" ? "light" : "dark";
  });
  const [viewMode, setViewMode] = useState<ViewMode>("simple");
  const [pollInterval, setPollInterval] = useState<PollIntervalLabel>("1.0s");
  const [powerPlanOverride, setPowerPlanOverride] = useState<string | null>(null);
  const telemetry = useSystemTelemetry(pollInterval);
  const [guidedPrompt, setGuidedPrompt] = useState<string | undefined>(undefined);
  const [proposal, setProposal] = useState<OptimizationProposal>(INITIAL_PROPOSAL);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>(INITIAL_AUDIT_ENTRIES);
  const [lastRestorePoint, setLastRestorePoint] = useState("Hoje, 19:40");
  const [providers, setProviders] = useState<AiProviderConfig[]>(INITIAL_PROVIDERS);
  const [activeProviderId, setActiveProviderId] = useState<ProviderId>("gemini");

  const activeProvider =
    providers.find((p) => p.id === activeProviderId) ?? providers[0];

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("light", theme === "light");
    root.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem("kaiju-theme", theme);
  }, [theme]);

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

  function handleApproveProposal() {
    const now = new Date().toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setProposal((prev) => ({ ...prev, status: "approved" }));
    setPowerPlanOverride(proposal.afterState);

    const entry: AuditEntry = {
      id: `log-prop-${Date.now()}`,
      time: now,
      title: proposal.title,
      summary: `Antes: ${proposal.beforeState} → Depois: ${proposal.afterState}`,
      origin: proposal.origin,
      status: "Aplicada",
      reversible: proposal.reversible,
      command: proposal.technicalCommand,
      stdout: "Esquema de energia alterado com sucesso (exit code 0)",
      rollbackNote: `Snapshot salvo em SQLite local. Ao clicar em Desfazer, o Windows retorna imediatamente ao plano ${proposal.beforeState}.`,
    };
    setAuditEntries((prev) => [entry, ...prev]);
  }

  function handleDeclineProposal() {
    const now = new Date().toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setProposal((prev) => ({ ...prev, status: "declined" }));
    const entry: AuditEntry = {
      id: `log-dec-${Date.now()}`,
      time: now,
      title: proposal.title,
      summary: "Cancelado manualmente pelo usuário",
      origin: proposal.origin,
      status: "Recusada",
      reversible: false,
      command: proposal.technicalCommand,
      stdout: "Acao recusada pelo usuario antes da execucao.",
      rollbackNote: "Nenhuma alteração foi aplicada ao sistema operacional.",
    };
    setAuditEntries((prev) => [entry, ...prev]);
  }

  function handleRevertEntry(id: string) {
    setAuditEntries((prev) =>
      prev.map((entry) => {
        if (entry.id !== id) return entry;
        if (entry.title === proposal.title) {
          setPowerPlanOverride(proposal.beforeState);
          setProposal((p) => ({ ...p, status: "reverted" }));
        }
        return {
          ...entry,
          status: "Revertida",
          reversible: false,
          summary: `${entry.summary} • Revertida com sucesso`,
        };
      }),
    );
  }

  function handleCreateRestorePoint() {
    const now = new Date().toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setLastRestorePoint(`Hoje, ${now}`);
  }

  function handleSaveProvider(
    id: ProviderId,
    key: string,
    model: string,
    baseUrl?: string,
  ) {
    setProviders((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              defaultModel: model,
              maskedKey: key,
              baseUrl: baseUrl ?? p.baseUrl,
              connected: key.trim().length > 0 || id === "custom",
              lastChecked: "Salvo agora no Windows Credential Manager",
            }
          : p,
      ),
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-canvas text-ink-primary">
      <TopNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <main className="flex flex-1 flex-col overflow-hidden">
        {activeTab === "health" && (
          <HealthView
            viewMode={viewMode}
            pollInterval={pollInterval}
            telemetry={telemetry}
            powerPlanOverride={powerPlanOverride}
            guidedActions={GUIDED_ACTIONS}
            onStartGuidedChat={handleStartGuidedChat}
          />
        )}

        {activeTab === "ai" && (
          <AiSpecialistView
            initialPrompt={guidedPrompt}
            activeModelName={activeProvider.defaultModel}
            proposal={proposal}
            onApproveProposal={handleApproveProposal}
            onDeclineProposal={handleDeclineProposal}
            onGoToAudit={() => setActiveTab("audit")}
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
            defaultViewMode={viewMode}
            pollInterval={pollInterval}
            onSelectProvider={setActiveProviderId}
            onSaveProvider={handleSaveProvider}
            onChangeDefaultViewMode={setViewMode}
            onChangePollInterval={setPollInterval}
          />
        )}
      </main>
    </div>
  );
}
