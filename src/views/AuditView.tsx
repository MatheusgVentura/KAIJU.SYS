import { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Loader2,
  RotateCcw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { SectionRule } from "../components/ui/SectionRule";
import type { AuditEntry, ViewMode } from "../types/system";

type AuditFilter = "Todas" | "Aplicadas" | "Revertidas" | "Recusadas";

interface AuditViewProps {
  viewMode: ViewMode;
  entries: AuditEntry[];
  lastRestorePoint: string;
  onRevertEntry: (id: string) => Promise<{ ok: boolean; message: string }>;
  onCreateRestorePoint: () => Promise<{ ok: boolean; message: string }>;
}

const FILTERS: AuditFilter[] = ["Todas", "Aplicadas", "Revertidas", "Recusadas"];

export function AuditView({
  viewMode,
  entries,
  lastRestorePoint,
  onRevertEntry,
  onCreateRestorePoint,
}: AuditViewProps) {
  const [filter, setFilter] = useState<AuditFilter>("Todas");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [revertingId, setRevertingId] = useState<string | null>(null);
  const [creatingRestore, setCreatingRestore] = useState(false);
  const [banner, setBanner] = useState<{ text: string; isError?: boolean } | null>(
    null,
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (filter === "Aplicadas" && entry.status !== "Aplicada") return false;
      if (filter === "Revertidas" && entry.status !== "Revertida") return false;
      if (filter === "Recusadas" && entry.status !== "Recusada") return false;
      if (
        q &&
        !entry.title.toLowerCase().includes(q) &&
        !entry.summary.toLowerCase().includes(q) &&
        !entry.command.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [entries, filter, query]);

  async function handleRestorePointClick() {
    setCreatingRestore(true);
    setBanner(null);
    try {
      const res = await onCreateRestorePoint();
      setBanner({ text: res.message, isError: !res.ok });
    } catch (err) {
      setBanner({
        text: err instanceof Error ? err.message : String(err),
        isError: true,
      });
    } finally {
      setCreatingRestore(false);
    }
  }

  async function handleRevertClick(id: string) {
    setRevertingId(id);
    setBanner(null);
    try {
      const res = await onRevertEntry(id);
      setBanner({ text: res.message, isError: !res.ok });
    } catch (err) {
      setBanner({
        text: err instanceof Error ? err.message : String(err),
        isError: true,
      });
    } finally {
      setRevertingId(null);
    }
  }

  return (
    <div className="flex-1 overflow-y-auto bg-canvas">
      <div className="mx-auto flex w-full max-w-[820px] flex-col gap-7 px-8 py-10">
        {/* Cabeçalho enxuto e humano */}
        <header className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink-primary">
            Histórico de alterações
          </h1>
          <p className="text-[13px] text-ink-secondary">
            Tudo o que foi feito no seu PC fica salvo em SQLite local para você
            desfazer em 1 clique.
          </p>
        </header>

        {/* Faixa estruturada de Ponto de Restauração do Windows */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[8px] border border-hairline bg-surface/70 px-5 py-4">
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-hairline bg-canvas">
              <ShieldCheck className="h-4 w-4 text-kaiju-blue" />
            </div>
            <div className="space-y-1">
              <p className="text-[13px] font-semibold text-ink-primary">
                Ponto de restauração do Windows
              </p>
              <p className="text-xs text-ink-secondary">
                Último ponto salvo:{" "}
                <span
                  className={`tabular-metrics font-medium ${
                    lastRestorePoint === "Ainda não criado"
                      ? "text-ink-primary"
                      : "text-kaiju-blue"
                  }`}
                >
                  {lastRestorePoint}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleRestorePointClick()}
            disabled={creatingRestore}
            className="inline-flex cursor-pointer items-center gap-2 rounded-[6px] bg-ink-primary px-4 py-2 text-xs font-semibold text-canvas transition-opacity hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
          >
            {creatingRestore ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5" />
            )}
            {creatingRestore
              ? "Criando ponto..."
              : "Criar ponto de restauração"}
          </button>
        </div>

        {banner && (
          <div
            className={`rounded-[6px] border px-4 py-2.5 text-xs ${
              banner.isError
                ? "border-signal-danger/45 bg-surface text-signal-danger"
                : "border-kaiju-blue/45 bg-surface text-kaiju-blue"
            }`}
          >
            {banner.text}
          </div>
        )}

        {/* Barra única de filtros + busca discreta */}
        <div className="space-y-3.5">
          <SectionRule />
          <div className="flex flex-wrap items-center justify-between gap-4 pt-0.5">
            <div className="flex items-center gap-5">
              {FILTERS.map((item) => {
                const isActive = filter === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setFilter(item)}
                    className={`cursor-pointer text-xs transition-colors ${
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

            <div className="flex h-8 w-56 items-center gap-2 rounded-[6px] border border-hairline bg-surface px-2.5 focus-within:border-kaiju-blue">
              <Search className="h-3.5 w-3.5 shrink-0 text-ink-tertiary" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar alteração..."
                className="w-full bg-transparent text-xs text-ink-primary placeholder:text-ink-tertiary focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Linha do Tempo real (SQLite) */}
        {filtered.length === 0 ? (
          <div className="space-y-1.5 py-16 text-center">
            <p className="text-sm font-medium text-ink-secondary">
              {entries.length === 0
                ? "Nenhuma alteração registrada ainda."
                : "Nenhuma alteração encontrada para este filtro."}
            </p>
            {entries.length === 0 && (
              <p className="text-xs text-ink-tertiary">
                Quando você aprovar ou recusar uma otimização no Especialista
                IA, o registro completo aparecerá aqui.
              </p>
            )}
          </div>
        ) : (
          <ol className="relative space-y-0">
            {filtered.map((entry, idx) => {
              const isExpanded =
                expandedId === entry.id || viewMode === "technical";
              const isLast = idx === filtered.length - 1;
              const isApplied = entry.status === "Aplicada";
              const isError = entry.status === "Erro";
              const isReverting = revertingId === entry.id;

              return (
                <li
                  key={entry.id}
                  className="relative flex gap-5 pb-6 last:pb-0"
                >
                  {/* Trilho vertical da timeline */}
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className="absolute top-3.5 bottom-0 left-[5px] w-px bg-hairline"
                    />
                  )}

                  {/* Ponto indicador */}
                  <div className="relative z-10 mt-1.5 flex shrink-0 flex-col items-center">
                    <span
                      className={`h-[11px] w-[11px] rounded-full border-2 border-canvas ${
                        isError
                          ? "bg-signal-danger"
                          : isApplied
                            ? "bg-kaiju-blue"
                            : "bg-ink-tertiary"
                      }`}
                    />
                  </div>

                  {/* Conteúdo limpo do evento */}
                  <div className="flex-1 border-b border-hairline-soft pb-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span className="tabular-metrics text-[11px] text-ink-tertiary">
                            {entry.time}
                          </span>
                          <h2 className="text-[14px] font-medium text-ink-primary">
                            {entry.title}
                          </h2>
                        </div>
                        <p className="text-xs text-ink-secondary">
                          {entry.summary}
                        </p>
                      </div>

                      {/* Ação principal clara à direita */}
                      <div className="flex items-center gap-3">
                        {isApplied && entry.reversible ? (
                          <button
                            type="button"
                            onClick={() => void handleRevertClick(entry.id)}
                            disabled={isReverting}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[5px] border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:border-kaiju-blue hover:text-kaiju-blue disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
                          >
                            {isReverting ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <RotateCcw className="h-3 w-3" />
                            )}
                            {isReverting ? "Desfazendo..." : "Desfazer"}
                          </button>
                        ) : (
                          <span
                            className={`text-[11px] ${
                              isError
                                ? "font-medium text-signal-danger"
                                : "text-ink-tertiary"
                            }`}
                          >
                            {entry.status === "Aplicada"
                              ? "Concluída"
                              : entry.status}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Botão discreto para detalhes técnicos */}
                    {viewMode === "simple" && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(
                            expandedId === entry.id ? null : entry.id,
                          )
                        }
                        className="mt-2.5 inline-flex cursor-pointer items-center gap-1 text-[11px] text-ink-tertiary transition-colors hover:text-ink-secondary"
                      >
                        {expandedId === entry.id ? (
                          <ChevronDown className="h-3 w-3" />
                        ) : (
                          <ChevronRight className="h-3 w-3" />
                        )}
                        Detalhes técnicos
                      </button>
                    )}

                    {isExpanded && (
                      <div className="mt-2.5 space-y-1.5 rounded-[5px] border border-hairline bg-surface px-3.5 py-2.5">
                        <p className="tabular-metrics break-all text-[11px] text-ink-primary">
                          $ {entry.command}
                        </p>
                        <p className="tabular-metrics whitespace-pre-line text-[11px] text-ink-secondary">
                          {entry.stdout}
                        </p>
                        {entry.rollbackNote && (
                          <p className="pt-1 text-[11px] text-ink-tertiary">
                            {entry.rollbackNote}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
