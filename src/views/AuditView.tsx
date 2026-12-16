import { useMemo, useState } from "react";
import type { AuditEntry } from "../types/system";

type AuditFilter = "Todas" | "Aplicadas" | "Revertidas" | "Recusadas";

interface AuditViewProps {
  entries: AuditEntry[];
  lastRestorePoint: string;
  onRevertEntry: (id: string) => void;
  onCreateRestorePoint: () => void;
}

const FILTERS: AuditFilter[] = ["Todas", "Aplicadas", "Revertidas", "Recusadas"];

export function AuditView({
  entries,
  lastRestorePoint,
  onRevertEntry,
  onCreateRestorePoint,
}: AuditViewProps) {
  const [filter, setFilter] = useState<AuditFilter>("Todas");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>(entries[0]?.id ?? "");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (filter === "Aplicadas" && entry.status !== "Aplicada") return false;
      if (filter === "Revertidas" && entry.status !== "Revertida") return false;
      if (filter === "Recusadas" && entry.status !== "Recusada") return false;
      if (
        q &&
        !entry.title.toLowerCase().includes(q) &&
        !entry.command.toLowerCase().includes(q) &&
        !entry.summary.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [entries, filter, query]);

  const selected =
    filtered.find((e) => e.id === selectedId) ?? filtered[0] ?? null;

  const appliedCount = entries.filter((e) => e.status === "Aplicada").length;
  const reversibleCount = entries.filter(
    (e) => e.status === "Aplicada" && e.reversible,
  ).length;

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-canvas">
      {/* Resumo Editorial */}
      <section className="flex flex-wrap items-center justify-between gap-6 border-b border-hairline px-10 py-7">
        <div className="max-w-[640px] space-y-1.5">
          <h1 className="text-2xl font-medium tracking-[-0.02em] text-ink-primary">
            Histórico de alterações e reversão
          </h1>
          <p className="text-[13px] leading-5 text-ink-secondary">
            Toda mudança aplicada no sistema salva automaticamente o estado
            anterior em banco local para reversão segura.
          </p>
        </div>

        <div className="flex items-center gap-9">
          <div className="flex flex-col items-end gap-0.5">
            <span className="tabular-metrics text-[9px] font-bold tracking-[0.13em] text-ink-tertiary uppercase">
              Aplicadas
            </span>
            <span className="tabular-metrics text-[22px] font-medium text-ink-primary">
              {appliedCount}
            </span>
          </div>
          <span className="h-9 w-px bg-hairline" aria-hidden="true" />
          <div className="flex flex-col items-end gap-0.5">
            <span className="tabular-metrics text-[9px] font-bold tracking-[0.13em] text-ink-tertiary uppercase">
              Reversíveis
            </span>
            <span className="tabular-metrics text-[22px] font-medium text-kaiju-blue">
              {reversibleCount}
            </span>
          </div>
          <span className="h-9 w-px bg-hairline" aria-hidden="true" />
          <div className="flex flex-col items-end gap-0.5">
            <span className="tabular-metrics text-[9px] font-bold tracking-[0.13em] text-ink-tertiary uppercase">
              Ponto do Windows
            </span>
            <span className="tabular-metrics text-[13px] text-ink-primary">
              {lastRestorePoint}
            </span>
          </div>
          <span className="h-9 w-px bg-hairline" aria-hidden="true" />
          <button
            type="button"
            onClick={onCreateRestorePoint}
            className="cursor-pointer rounded-[4px] border border-hairline px-3.5 py-2 text-xs font-medium text-ink-primary transition-colors hover:border-kaiju-blue hover:text-kaiju-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
          >
            Criar ponto de restauração
          </button>
        </div>
      </section>

      {/* Barra de Filtros */}
      <section className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline px-10 py-3.5">
        <div className="flex items-center gap-6">
          {FILTERS.map((item) => {
            const isActive = filter === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={`cursor-pointer text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-kaiju-blue ${
                  isActive
                    ? "font-semibold text-ink-primary"
                    : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filtrar por ação ou comando..."
          className="h-[30px] w-72 rounded-[4px] border border-hairline bg-surface px-3 text-xs text-ink-primary placeholder:text-ink-tertiary focus:border-kaiju-blue focus:outline-none"
        />
      </section>

      {/* Tabela de Auditoria */}
      <section className="flex-1 overflow-y-auto px-10 py-5">
        <div className="flex items-center justify-between pb-3">
          <div className="flex items-center gap-8">
            <span className="tabular-metrics w-12 text-[10px] font-medium tracking-[0.11em] text-ink-tertiary uppercase">
              Horário
            </span>
            <span className="tabular-metrics text-[10px] font-medium tracking-[0.11em] text-ink-tertiary uppercase">
              Ação executada
            </span>
          </div>
          <div className="flex items-center gap-12">
            <span className="tabular-metrics w-28 text-left text-[10px] font-medium tracking-[0.11em] text-ink-tertiary uppercase">
              Origem
            </span>
            <span className="tabular-metrics w-24 text-left text-[10px] font-medium tracking-[0.11em] text-ink-tertiary uppercase">
              Status
            </span>
            <span className="tabular-metrics w-20 text-right text-[10px] font-medium tracking-[0.11em] text-ink-tertiary uppercase">
              Reversão
            </span>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="border-t border-hairline-soft py-12 text-center">
            <p className="text-sm text-ink-secondary">
              Nenhum registro encontrado para este filtro.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-hairline-soft border-t border-b border-hairline-soft">
            {filtered.map((entry) => {
              const isSelected = selected?.id === entry.id;
              return (
                <div
                  key={entry.id}
                  onClick={() => setSelectedId(entry.id)}
                  className={`flex cursor-pointer items-center justify-between py-3.5 transition-colors ${
                    isSelected
                      ? "bg-surface px-3.5"
                      : "hover:bg-surface/50"
                  }`}
                >
                  <div className="flex items-center gap-8">
                    <span
                      className={`tabular-metrics w-12 text-xs font-medium ${
                        isSelected ? "text-kaiju-blue" : "text-ink-secondary"
                      }`}
                    >
                      {entry.time}
                    </span>
                    <div className="space-y-0.5">
                      <p className="text-[13px] font-medium text-ink-primary">
                        {entry.title}
                      </p>
                      <p className="text-[11px] text-ink-tertiary">
                        {entry.summary}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-12">
                    <span className="tabular-metrics w-28 text-[11px] text-ink-secondary">
                      {entry.origin}
                    </span>

                    <div className="flex w-24 items-center gap-2">
                      {entry.status === "Aplicada" && (
                        <span className="h-[5px] w-[5px] rounded-full bg-kaiju-blue" />
                      )}
                      <span
                        className={`text-xs font-medium ${
                          entry.status === "Aplicada"
                            ? "text-ink-primary"
                            : "text-ink-tertiary"
                        }`}
                      >
                        {entry.status}
                      </span>
                    </div>

                    <div className="flex w-20 justify-end">
                      {entry.status === "Aplicada" && entry.reversible ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRevertEntry(entry.id);
                          }}
                          className="cursor-pointer rounded-[4px] border border-hairline px-3 py-1 text-[11px] font-medium text-ink-primary transition-colors hover:border-kaiju-blue hover:text-kaiju-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
                        >
                          Desfazer
                        </button>
                      ) : (
                        <span className="tabular-metrics text-xs text-ink-tertiary">
                          —
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Painel Inferior de Inspeção */}
      {selected && (
        <section className="grid shrink-0 grid-cols-1 gap-8 border-t border-hairline bg-surface px-10 py-5 lg:grid-cols-2">
          <div className="space-y-1.5">
            <span className="tabular-metrics text-[10px] font-bold tracking-[0.13em] text-kaiju-blue uppercase">
              Detalhe do registro selecionado — {selected.time}
            </span>
            <p className="text-[15px] font-medium text-ink-primary">
              {selected.title}
            </p>
            <p className="text-xs leading-[18px] text-ink-secondary">
              {selected.rollbackNote}
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="tabular-metrics text-[10px] font-bold tracking-[0.13em] text-ink-tertiary uppercase">
              Comando e saída
            </span>
            <p className="tabular-metrics text-[11px] text-ink-primary">
              $ {selected.command}
            </p>
            <p className="tabular-metrics text-[11px] text-ink-secondary">
              stdout: {selected.stdout}
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
