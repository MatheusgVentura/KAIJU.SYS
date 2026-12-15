import { useState } from "react";
import { StatusBar } from "./components/layout/StatusBar";
import { TopNav } from "./components/layout/TopNav";
import {
  GUIDED_ACTIONS,
  INITIAL_AUDIT_ENTRIES,
  INITIAL_METRICS,
  INITIAL_PROCESSES,
  INITIAL_PROPOSAL,
  INITIAL_PROVIDERS,
} from "./data/mockSystem";
import type {
  AiProviderConfig,
  AuditEntry,
  OptimizationProposal,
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
  const [viewMode, setViewMode] = useState<ViewMode>("simple");
  const [powerPlan, setPowerPlan] = useState("Equilibrado");
  const [guidedPrompt, setGuidedPrompt] = useState<string | undefined>(undefined);
  const [proposal, setProposal] = useState<OptimizationProposal>(INITIAL_PROPOSAL);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>(INITIAL_AUDIT_ENTRIES);
  const [lastRestorePoint, setLastRestorePoint] = useState("Hoje, 19:40");
  const [providers, setProviders] = useState<AiProviderConfig[]>(INITIAL_PROVIDERS);
  const [activeProviderId, setActiveProviderId] = useState<ProviderId>("gemini");

  const activeProvider =
    providers.find((p) => p.id === activeProviderId) ?? providers[0];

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
    setPowerPlan(proposal.afterState);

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
          setPowerPlan(proposal.beforeState);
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

  // Ações contextuais no canto direito da barra superior
  const topRightSlot =
    activeTab === "health" ? (
      <>
        <div
          className="inline-flex items-center rounded-[4px] border border-hairline bg-canvas p-[2px]"
          role="group"
          aria-label="Modo de visualização"
        >
          <button
            type="button"
            onClick={() => setViewMode("simple")}
            className={`cursor-pointer rounded-[3px] px-3 py-1 text-[11px] transition-colors ${
              viewMode === "simple"
                ? "bg-elevated font-semibold text-ink-primary"
                : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            Simples
          </button>
          <button
            type="button"
            onClick={() => setViewMode("technical")}
            className={`cursor-pointer rounded-[3px] px-3 py-1 text-[11px] transition-colors ${
              viewMode === "technical"
                ? "bg-elevated font-semibold text-ink-primary"
                : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            Técnico
          </button>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab("ai")}
          className="cursor-pointer rounded-[4px] bg-ink-primary px-3.5 py-1.5 text-xs font-semibold text-canvas transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
        >
          Analisar com IA
        </button>
      </>
    ) : activeTab === "ai" ? (
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-kaiju-blue" />
          <span className="tabular-metrics text-xs font-medium text-ink-primary">
            {activeProvider.defaultModel}
          </span>
        </div>
        <span className="text-[11px] text-ink-tertiary">•</span>
        <span className="tabular-metrics text-[11px] text-ink-secondary">
          {activeProvider.name}
        </span>
      </div>
    ) : activeTab === "audit" ? (
      <button
        type="button"
        onClick={handleCreateRestorePoint}
        className="cursor-pointer rounded-[4px] border border-hairline px-3.5 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:border-kaiju-blue hover:text-kaiju-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
      >
        Criar ponto de restauração
      </button>
    ) : (
      <div className="flex items-center gap-2">
        <span className="h-[5px] w-[5px] rounded-full bg-kaiju-blue" />
        <span className="tabular-metrics text-[11px] text-ink-secondary">
          Windows Credential Manager ativo
        </span>
      </div>
    );

  // Textos da Status Bar conforme a aba ativa
  const statusCopy =
    activeTab === "health"
      ? {
          left: "PROTEÇÃO ATIVA — Aprovação manual obrigatória para qualquer mudança",
          right: "LEITURA 1.0s   •   v0.1.0 MIT",
        }
      : activeTab === "ai"
        ? {
            left: "BACKUP AUTOMÁTICO — Toda mudança aprovada pode ser revertida na aba Auditoria",
            right: "BYOK SEGURO   •   WINDOWS CREDENTIAL MANAGER",
          }
        : activeTab === "audit"
          ? {
              left: "AUDITORIA LOCAL — SQLite no perfil do usuário",
              right: `${auditEntries.length} REGISTROS   •   ROLLBACK EM 1 CLIQUE`,
            }
          : {
              left: "CREDENCIAIS PROTEGIDAS — Nenhuma chave sai do seu computador exceto para o provedor escolhido",
              right: "OPEN-SOURCE MIT   •   KAIJU.SYS v0.1.0",
            };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-canvas text-ink-primary">
      <TopNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        rightSlot={topRightSlot}
      />

      <main className="flex flex-1 flex-col overflow-hidden">
        {activeTab === "health" && (
          <HealthView
            viewMode={viewMode}
            powerPlan={powerPlan}
            metrics={INITIAL_METRICS}
            processes={INITIAL_PROCESSES}
            guidedActions={GUIDED_ACTIONS}
            onStartGuidedChat={handleStartGuidedChat}
          />
        )}

        {activeTab === "ai" && (
          <AiSpecialistView
            initialPrompt={guidedPrompt}
            proposal={proposal}
            onApproveProposal={handleApproveProposal}
            onDeclineProposal={handleDeclineProposal}
            onGoToAudit={() => setActiveTab("audit")}
          />
        )}

        {activeTab === "audit" && (
          <AuditView
            entries={auditEntries}
            lastRestorePoint={lastRestorePoint}
            onRevertEntry={handleRevertEntry}
          />
        )}

        {activeTab === "preferences" && (
          <PreferencesView
            providers={providers}
            activeProviderId={activeProviderId}
            defaultViewMode={viewMode}
            onSelectProvider={setActiveProviderId}
            onSaveProvider={handleSaveProvider}
            onChangeDefaultViewMode={setViewMode}
          />
        )}
      </main>

      <StatusBar leftText={statusCopy.left} rightText={statusCopy.right} />
    </div>
  );
}
