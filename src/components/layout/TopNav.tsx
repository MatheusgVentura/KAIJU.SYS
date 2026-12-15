import type { ReactNode } from "react";
import type { TabId } from "../../types/system";

interface TopNavProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  rightSlot?: ReactNode;
}

const TABS: { id: TabId; label: string }[] = [
  { id: "health", label: "Saúde do PC" },
  { id: "ai", label: "Especialista IA" },
  { id: "audit", label: "Auditoria" },
  { id: "preferences", label: "Preferências" },
];

export function TopNav({ activeTab, onTabChange, rightSlot }: TopNavProps) {
  return (
    <header className="flex h-[58px] shrink-0 items-center justify-between border-b border-hairline bg-surface px-8">
      {/* Marca */}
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

      {/* Abas superiores limpas, sem enumeração */}
      <nav aria-label="Navegação principal" className="flex h-full items-center gap-8">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex h-full cursor-pointer items-center text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-kaiju-blue ${
                isActive
                  ? "font-semibold text-ink-primary"
                  : "font-normal text-ink-secondary hover:text-ink-primary"
              }`}
            >
              {tab.label}
              {isActive && (
                <span className="absolute right-0 bottom-0 left-0 h-[2px] bg-kaiju-blue" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Ações contextuais da aba ativa */}
      <div className="flex min-w-[220px] items-center justify-end gap-3">
        {rightSlot}
      </div>
    </header>
  );
}
