import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  ArrowDownToLine,
  Copy,
  Loader2,
  Minus,
  Moon,
  Square,
  Sun,
  X,
} from "lucide-react";
import { KaijuLogoMark } from "../ui/KaijuLogoMark";
import type { TabId } from "../../types/system";

export type ThemeMode = "dark" | "light";

interface TopNavProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  theme: ThemeMode;
  onToggleTheme: (origin: { x: number; y: number }) => void;
  availableUpdateVersion?: string | null;
  isUpdating?: boolean;
  onInstallUpdate?: () => void;
}

const TABS: { id: TabId; label: string }[] = [
  { id: "health", label: "Saúde do PC" },
  { id: "ai", label: "Especialista IA" },
  { id: "audit", label: "Auditoria" },
  { id: "preferences", label: "Configurações" },
];

export function TopNav({
  activeTab,
  onTabChange,
  theme,
  onToggleTheme,
  availableUpdateVersion,
  isUpdating = false,
  onInstallUpdate,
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

  function handleThemeClick(e: MouseEvent<HTMLButtonElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    onToggleTheme({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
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
      {/* Coluna 1 (Esquerda): Marca */}
      <div data-tauri-drag-region className="flex h-full items-center justify-start">
        <button
          type="button"
          onClick={() => onTabChange("health")}
          className="flex cursor-pointer items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-kaiju-blue"
        >
          <KaijuLogoMark className="h-7 w-7 shrink-0" />
          <span className="text-sm font-bold tracking-[0.12em] text-ink-primary">
            KAIJU.SYS
          </span>
        </button>
      </div>

      {/* Coluna 2 (Centro estático e espaçoso): 4 Abas com elevação + brilho */}
      <nav
        ref={navRef}
        aria-label="Navegação principal"
        className="relative flex h-full items-center gap-8"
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

      {/* Coluna 3 (Direita limpa): Alternador Claro/Escuro neutro + controles da janela */}
      <div
        data-tauri-drag-region
        className="flex h-full items-center justify-end gap-2"
      >
        {availableUpdateVersion && onInstallUpdate && (
          <button
            type="button"
            onClick={onInstallUpdate}
            disabled={isUpdating}
            title={`Baixar e instalar KAIJU.SYS v${availableUpdateVersion}`}
            className="tabular-metrics inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[5px] border border-kaiju-blue/50 bg-kaiju-blue/10 px-2.5 text-[11px] font-semibold text-kaiju-blue transition-colors hover:bg-kaiju-blue/20 disabled:opacity-50"
          >
            {isUpdating ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <ArrowDownToLine className="h-3 w-3" />
            )}
            {isUpdating ? "Baixando..." : `Atualizar v${availableUpdateVersion}`}
          </button>
        )}

        <button
          type="button"
          onClick={handleThemeClick}
          aria-label={
            theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"
          }
          title={theme === "dark" ? "Modo claro" : "Modo escuro"}
          className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] text-ink-secondary transition-colors hover:bg-elevated hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
        >
          <Sun
            className={`absolute h-[15px] w-[15px] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              theme === "dark"
                ? "scale-100 rotate-0 opacity-100"
                : "scale-50 -rotate-90 opacity-0"
            }`}
            strokeWidth={1.75}
          />
          <Moon
            className={`absolute h-[15px] w-[15px] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              theme === "light"
                ? "scale-100 rotate-0 opacity-100"
                : "scale-50 rotate-90 opacity-0"
            }`}
            strokeWidth={1.75}
          />
        </button>

        <span className="h-4 w-px bg-hairline" aria-hidden="true" />

        <div className="flex h-full items-center">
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
            className="flex h-full w-11 cursor-pointer items-center justify-center text-ink-secondary transition-colors hover:bg-signal-danger hover:text-white"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </header>
  );
}
