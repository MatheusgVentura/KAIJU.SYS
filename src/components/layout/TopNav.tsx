import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Copy, Minus, Square, X } from "lucide-react";
import type { TabId, ViewMode } from "../../types/system";

interface TopNavProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  activeModelName: string;
  isProviderConnected: boolean;
}

const TABS: { id: TabId; label: string }[] = [
  { id: "health", label: "Saúde do PC" },
  { id: "ai", label: "Especialista IA" },
  { id: "audit", label: "Auditoria" },
  { id: "preferences", label: "Preferências" },
];

export function TopNav({
  activeTab,
  onTabChange,
  viewMode,
  onViewModeChange,
  activeModelName,
  isProviderConnected,
}: TopNavProps) {
  const navRef = useRef<HTMLElement | null>(null);
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({
    health: null,
    ai: null,
    audit: null,
    preferences: null,
  });

  const [indicator, setIndicator] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({ left: 0, width: 0, ready: false });

  const [isMaximized, setIsMaximized] = useState(false);

  function measureActiveTab() {
    const activeEl = tabRefs.current[activeTab];
    const navEl = navRef.current;
    if (!activeEl || !navEl) return;

    const navRect = navEl.getBoundingClientRect();
    const elRect = activeEl.getBoundingClientRect();
    setIndicator({
      left: elRect.left - navRect.left,
      width: elRect.width,
      ready: true,
    });
  }

  useLayoutEffect(() => {
    measureActiveTab();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  useEffect(() => {
    window.addEventListener("resize", measureActiveTab);
    return () => window.removeEventListener("resize", measureActiveTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    try {
      const appWin = getCurrentWindow();
      appWin.isMaximized().then(setIsMaximized).catch(() => {});
      appWin
        .onResized(() => {
          appWin.isMaximized().then(setIsMaximized).catch(() => {});
        })
        .then((fn) => {
          unlisten = fn;
        })
        .catch(() => {});
    } catch {
      // Rodando fora do Tauri (browser preview)
    }
    return () => {
      if (unlisten) unlisten();
    };
  }, []);

  async function handleMinimize() {
    try {
      await getCurrentWindow().minimize();
    } catch {
      /* preview web */
    }
  }

  async function handleToggleMaximize() {
    try {
      const appWin = getCurrentWindow();
      await appWin.toggleMaximize();
      setIsMaximized(await appWin.isMaximized());
    } catch {
      /* preview web */
    }
  }

  async function handleClose() {
    try {
      await getCurrentWindow().close();
    } catch {
      /* preview web */
    }
  }

  return (
    <header
      data-tauri-drag-region
      onDoubleClick={(e) => {
        if ((e.target as HTMLElement).closest("button")) return;
        handleToggleMaximize();
      }}
      className="grid h-[54px] shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b border-hairline bg-surface pl-7 select-none"
    >
      {/* Coluna 1 (Esquerda fixa): Marca */}
      <div data-tauri-drag-region className="flex h-full items-center justify-start">
        <button
          type="button"
          onClick={() => onTabChange("health")}
          className="flex cursor-pointer items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-kaiju-blue"
        >
          <img
            src="/kaiju-logo.png"
            alt="KAIJU.SYS"
            className="h-7 w-7 object-contain"
          />
          <span className="text-sm font-bold tracking-[0.12em] text-ink-primary">
            KAIJU.SYS
          </span>
        </button>
      </div>

      {/* Coluna 2 (Centro estático): 4 Abas com elevação suave + brilho (sem quadrado) */}
      <nav
        ref={navRef}
        aria-label="Navegação principal"
        className="relative flex h-full items-center gap-7"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              type="button"
              onClick={() => onTabChange(tab.id)}
              aria-current={isActive ? "page" : undefined}
              className="group relative flex h-full cursor-pointer items-center px-1 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-kaiju-blue"
            >
              <span
                className={`inline-block text-[13px] font-medium transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isActive
                    ? "-translate-y-[2px] text-ink-primary nav-tab-glow"
                    : "text-ink-secondary group-hover:-translate-y-[2px] group-hover:text-ink-primary group-hover:nav-tab-glow"
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}

        {/* Feixe azul clarinho 2px deslizante sob a aba ativa */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-0 h-[2px] bg-kaiju-blue shadow-[0_0_8px_rgba(56,232,255,0.45)] ${
            indicator.ready
              ? "transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
              : ""
          }`}
          style={{
            left: `${indicator.left}px`,
            width: `${indicator.width}px`,
            opacity: indicator.ready ? 1 : 0,
          }}
        />
      </nav>

      {/* Coluna 3 (Direita padronizada + controles nativos minimalistas da janela) */}
      <div
        data-tauri-drag-region
        className="flex h-full items-center justify-end gap-3"
      >
        {/* Seletor global Simples / Técnico */}
        <div
          className="inline-flex items-center rounded-[4px] border border-hairline bg-canvas p-[2px]"
          role="group"
          aria-label="Modo de visualização global"
        >
          <button
            type="button"
            onClick={() => onViewModeChange("simple")}
            className={`cursor-pointer rounded-[3px] px-2.5 py-1 text-[11px] font-medium transition-colors duration-150 ${
              viewMode === "simple"
                ? "bg-elevated text-ink-primary"
                : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            Simples
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange("technical")}
            className={`cursor-pointer rounded-[3px] px-2.5 py-1 text-[11px] font-medium transition-colors duration-150 ${
              viewMode === "technical"
                ? "bg-elevated text-ink-primary"
                : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            Técnico
          </button>
        </div>

        {/* Status clicável da IA */}
        <button
          type="button"
          onClick={() => onTabChange("preferences")}
          title="Gerenciar provedor de IA e chaves em Preferências"
          className="flex cursor-pointer items-center gap-2 rounded-[4px] px-2 py-1 transition-colors hover:bg-elevated/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isProviderConnected ? "bg-kaiju-blue" : "bg-ink-tertiary"
            }`}
          />
          <span className="tabular-metrics text-[11px] font-medium text-ink-secondary transition-colors hover:text-ink-primary">
            {isProviderConnected ? activeModelName : "IA desconectada"}
          </span>
        </button>

        {/* Controles customizados da janela Windows (estilo Battle.net / Antigravity) */}
        <div className="ml-1 flex h-full items-center border-l border-hairline">
          <button
            type="button"
            onClick={handleMinimize}
            aria-label="Minimizar janela"
            className="flex h-full w-11 cursor-pointer items-center justify-center text-ink-secondary transition-colors hover:bg-elevated hover:text-ink-primary"
          >
            <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={handleToggleMaximize}
            aria-label={isMaximized ? "Restaurar janela" : "Maximizar janela"}
            className="flex h-full w-11 cursor-pointer items-center justify-center text-ink-secondary transition-colors hover:bg-elevated hover:text-ink-primary"
          >
            {isMaximized ? (
              <Copy className="h-3 w-3 -scale-x-100" strokeWidth={1.75} />
            ) : (
              <Square className="h-3 w-3" strokeWidth={1.75} />
            )}
          </button>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fechar janela"
            className="flex h-full w-11 cursor-pointer items-center justify-center text-ink-secondary transition-colors hover:bg-signal-danger hover:text-ink-primary"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </header>
  );
}
