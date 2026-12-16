import { useEffect, useLayoutEffect, useRef, useState } from "react";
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

  const [hoveredTab, setHoveredTab] = useState<TabId | null>(null);
  const [hoverRect, setHoverRect] = useState<{
    left: number;
    width: number;
  } | null>(null);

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

  function handleTabHover(tabId: TabId | null) {
    setHoveredTab(tabId);
    if (!tabId) {
      setHoverRect(null);
      return;
    }
    const el = tabRefs.current[tabId];
    const navEl = navRef.current;
    if (!el || !navEl) return;
    const navRect = navEl.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    setHoverRect({
      left: elRect.left - navRect.left,
      width: elRect.width,
    });
  }

  return (
    <header className="grid h-[58px] shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b border-hairline bg-surface px-8 select-none">
      {/* Coluna 1 (Esquerda fixa): Marca */}
      <div className="flex items-center justify-start">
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

      {/* Coluna 2 (Centro estático): 4 Abas com indicador deslizante e hover fluido */}
      <nav
        ref={navRef}
        aria-label="Navegação principal"
        onMouseLeave={() => handleTabHover(null)}
        className="relative flex h-full items-center gap-1"
      >
        {/* Fundo sutil deslizante no hover */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 h-8 -translate-y-1/2 rounded-[4px] bg-elevated/80 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            left: hoverRect ? `${hoverRect.left}px` : `${indicator.left}px`,
            width: hoverRect ? `${hoverRect.width}px` : `${indicator.width}px`,
            opacity: hoveredTab ? 1 : 0,
          }}
        />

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
              onMouseEnter={() => handleTabHover(tab.id)}
              aria-current={isActive ? "page" : undefined}
              className={`relative z-10 flex h-full cursor-pointer items-center px-4 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-kaiju-blue ${
                isActive
                  ? "text-ink-primary"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              {tab.label}
            </button>
          );
        })}

        {/* Feixe azul clarinho 2px deslizante entre as 4 abas */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-0 h-[2px] bg-kaiju-blue ${
            indicator.ready
              ? "transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
              : ""
          }`}
          style={{
            left: `${indicator.left + 16}px`,
            width: `${Math.max(0, indicator.width - 32)}px`,
            opacity: indicator.ready ? 1 : 0,
          }}
        />
      </nav>

      {/* Coluna 3 (Direita padronizada e fixa em todas as abas) */}
      <div className="flex items-center justify-end gap-3.5">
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

        <span className="h-4 w-px bg-hairline" aria-hidden="true" />

        {/* Indicador fixo e clicável do provedor de IA ativo */}
        <button
          type="button"
          onClick={() => onTabChange("preferences")}
          title="Gerenciar provedor de IA e chaves em Preferências"
          className="flex cursor-pointer items-center gap-2 rounded-[4px] px-2 py-1 transition-colors hover:bg-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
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
      </div>
    </header>
  );
}
