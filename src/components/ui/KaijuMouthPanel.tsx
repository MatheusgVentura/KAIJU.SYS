import type { ReactNode } from "react";

interface KaijuMouthPanelProps {
  open: boolean;
  onToggle: () => void;
  threadCount: number;
  folderCount: number;
  children: ReactNode;
}

/**
 * Coluna autoral esquerda do Especialista IA.
 * - Fechado: exibe o Kaiju geométrico grande e centralizado no espaço vazio.
 * - Aberto: o crânio superior sobe para o topo, a mandíbula inferior desce para a base
 *   e o histórico de conversas e pastas nasce literalmente de dentro da boca aberta.
 */
export function KaijuMouthPanel({
  open,
  onToggle,
  threadCount,
  folderCount,
  children,
}: KaijuMouthPanelProps) {
  return (
    <aside className="relative flex w-[276px] shrink-0 flex-col overflow-hidden border-r border-hairline/75 bg-surface/40 select-none lg:w-[296px]">
      {/* Brilho ambiente sutil dentro da boca quando aberta */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-1/2 -z-0 h-[72%] -translate-y-1/2 transition-opacity duration-500 ${
          open ? "opacity-100" : "opacity-0"
        }`}
        style={{
          background:
            "radial-gradient(ellipse 85% 55% at 50% 50%, color-mix(in srgb, var(--kaiju-blue) 9%, transparent) 0%, transparent 72%)",
        }}
      />

      {/* Espaçador superior — empurra o Kaiju pro centro quando fechado, recolhe quando aberto */}
      <div
        className="transition-[flex-grow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ flexGrow: open ? 0 : 1, minHeight: open ? "10px" : "16px" }}
      />

      {/* CRÂNIO SUPERIOR DO KAIJU */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={
          open
            ? "Fechar boca do Kaiju e recolher histórico"
            : "Abrir boca do Kaiju para ver conversas e pastas"
        }
        title={open ? "Clique para fechar o histórico" : "Clique para abrir conversas e pastas"}
        className="group relative z-10 mx-auto flex cursor-pointer flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-kaiju-blue"
      >
        {/* Halo ciano atrás da cabeça em repouso/hover */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-4 rounded-full transition-opacity duration-500 ${
            open
              ? "opacity-45"
              : "opacity-30 group-hover:opacity-75"
          }`}
          style={{
            background:
              "radial-gradient(circle at 50% 58%, color-mix(in srgb, var(--kaiju-blue) 22%, transparent) 0%, transparent 68%)",
          }}
        />

        <svg
          viewBox="0 0 120 98"
          shapeRendering="geometricPrecision"
          aria-hidden="true"
          className={`relative overflow-visible transition-[width,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            open
              ? "w-[116px] group-hover:-translate-y-0.5"
              : "w-[172px] group-hover:-translate-y-1"
          }`}
        >
          {/* Chifres principais externos — sombra grafite */}
          <polygon
            points="24,6 14,30 28,48 32,41 22,27"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="96,6 106,30 92,48 88,41 98,27"
            fill="var(--kaiju-ink-tertiary)"
          />
          {/* Chifres principais externos — faceta clara */}
          <polygon
            points="24,6 22,27 36,42 41,35 28,23"
            fill="var(--kaiju-ink-primary)"
          />
          <polygon
            points="96,6 98,23 84,42 79,35 92,23"
            fill="var(--kaiju-ink-primary)"
          />

          {/* Chifres internos */}
          <polygon points="39,19 38,30 45,33" fill="var(--kaiju-ink-tertiary)" />
          <polygon points="39,19 45,33 48,28" fill="var(--kaiju-ink-primary)" />
          <polygon points="81,19 82,30 75,33" fill="var(--kaiju-ink-tertiary)" />
          <polygon points="81,19 75,33 72,28" fill="var(--kaiju-ink-primary)" />

          {/* Crista central */}
          <polygon points="60,11 53,22 60,19" fill="var(--kaiju-ink-primary)" />
          <polygon points="60,11 67,22 60,19" fill="var(--kaiju-ink-tertiary)" />

          {/* Espinhos laterais superiores */}
          <polygon
            points="12,42 20,59 28,62 25,51"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="12,42 25,51 28,59 21,52"
            fill="var(--kaiju-ink-primary)"
          />
          <polygon
            points="108,42 100,59 92,62 95,51"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="108,42 95,51 92,59 99,52"
            fill="var(--kaiju-ink-primary)"
          />

          {/* Espinhos laterais inferiores */}
          <polygon
            points="17,67 29,74 31,80 22,74"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="103,67 91,74 89,80 98,74"
            fill="var(--kaiju-ink-tertiary)"
          />

          {/* Placas centrais da testa */}
          <polygon
            points="60,25 51,36 54,42 60,34 66,42 69,36"
            fill="var(--kaiju-ink-primary)"
          />
          <polygon
            points="60,36 49,48 54,58 60,64 66,58 71,48"
            fill="var(--kaiju-ink-primary)"
          />

          {/* Arcos sobrancelha */}
          <polygon
            points="42,36 35,49 47,60 53,56 45,46"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="78,36 85,49 73,60 67,56 75,46"
            fill="var(--kaiju-ink-tertiary)"
          />

          {/* Estrutura principal do rosto */}
          <polygon
            points="31,45 26,63 36,73 48,76 52,83 60,80 68,83 72,76 84,73 94,63 89,45 78,54 71,66 60,70 49,66 42,54"
            fill="var(--kaiju-ink-primary)"
          />

          {/* Sombras laterais do maxilar superior */}
          <polygon
            points="26,63 33,77 44,81 47,89 50,84 46,75 35,71"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="94,63 87,77 76,81 73,89 70,84 74,75 85,71"
            fill="var(--kaiju-ink-tertiary)"
          />

          {/* Focinho + presas superiores */}
          <polygon
            points="49,71 45,89 51,96 55,89 60,92 65,89 69,96 75,89 71,71 60,68"
            fill="var(--kaiju-ink-primary)"
          />

          {/* Narinas */}
          <polygon points="53,79 57,82 58,87 51,81" fill="var(--kaiju-canvas)" />
          <polygon points="67,79 63,82 62,87 69,81" fill="var(--kaiju-canvas)" />

          {/* Olhos ciano Kaiju */}
          <polygon
            points="37,59 48,64 50,68 40,66"
            fill="var(--kaiju-blue)"
            className="transition-opacity duration-300"
            style={{ opacity: open ? 1 : 0.92 }}
          />
          <polygon
            points="83,59 72,64 70,68 80,66"
            fill="var(--kaiju-blue)"
            className="transition-opacity duration-300"
            style={{ opacity: open ? 1 : 0.92 }}
          />
        </svg>
      </button>

      {/* INTERIOR DA BOCA — Nasce entre o crânio e a mandíbula quando aberto */}
      <div
        aria-hidden={!open}
        className={`relative z-10 flex min-h-0 flex-col overflow-hidden transition-[flex-grow,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        style={{
          flexGrow: open ? 1 : 0,
          flexBasis: 0,
        }}
      >
        {/* Linha fina de energia ciano no palato superior */}
        <div
          aria-hidden="true"
          className="mx-5 mt-1 h-px shrink-0"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, color-mix(in srgb, var(--kaiju-blue) 55%, transparent) 50%, transparent 100%)",
          }}
        />

        {/* Conteúdo (Nova conversa, Pastas e Recentes) */}
        <div
          className={`flex min-h-0 flex-1 flex-col transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] select-text ${
            open ? "scale-100 translate-y-0" : "scale-95 -translate-y-2"
          }`}
        >
          {children}
        </div>

        {/* Linha fina de energia ciano antes da mandíbula inferior */}
        <div
          aria-hidden="true"
          className="mx-5 mb-1 h-px shrink-0"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, color-mix(in srgb, var(--kaiju-blue) 55%, transparent) 50%, transparent 100%)",
          }}
        />
      </div>

      {/* MANDÍBULA INFERIOR ARTICULADA */}
      <button
        type="button"
        onClick={onToggle}
        aria-label={open ? "Fechar histórico" : "Abrir histórico"}
        title={open ? "Clique para fechar o histórico" : "Clique para abrir conversas e pastas"}
        className={`group relative z-10 mx-auto flex cursor-pointer flex-col items-center transition-[margin] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-kaiju-blue ${
          open ? "mt-0" : "-mt-[10px]"
        }`}
      >
        <svg
          viewBox="0 0 120 34"
          shapeRendering="geometricPrecision"
          aria-hidden="true"
          className={`overflow-visible transition-[width,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            open
              ? "w-[116px] group-hover:translate-y-0.5"
              : "w-[172px] group-hover:translate-y-1.5"
          }`}
        >
          {/* Laterais sombreadas da mandíbula */}
          <polygon
            points="36,0 41,14 46,21 46,12 42,3"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="84,0 79,14 74,21 74,12 78,3"
            fill="var(--kaiju-ink-tertiary)"
          />

          {/* Corpo da mandíbula inferior com dentes e duas pontas */}
          <polygon
            points="44,6 44,21 49,30 54,23 60,21 66,23 71,30 76,21 76,6 70,12 65,7 60,10 55,7 50,12"
            fill="var(--kaiju-ink-primary)"
          />

          {/* Faceta de sombra no queixo */}
          <polygon
            points="54,24 60,29 66,24 60,21"
            fill="var(--kaiju-ink-tertiary)"
          />
        </svg>
      </button>

      {/* Legenda minimalista em repouso (some suavemente quando abre a boca) */}
      <div
        className={`z-10 flex flex-col items-center overflow-hidden text-center transition-all duration-300 ${
          open
            ? "mt-0 max-h-0 opacity-0"
            : "mt-4 max-h-16 opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={onToggle}
          className="cursor-pointer space-y-1 text-center"
        >
          <span className="tabular-metrics block text-[10px] font-bold tracking-[0.18em] text-ink-secondary uppercase transition-colors hover:text-kaiju-blue">
            Conversas &amp; Pastas
          </span>
          <span className="tabular-metrics block text-[11px] text-ink-tertiary">
            {threadCount === 0
              ? "Clique no Kaiju para abrir"
              : `${threadCount} ${threadCount === 1 ? "conversa" : "conversas"}${
                  folderCount > 0
                    ? ` • ${folderCount} ${folderCount === 1 ? "pasta" : "pastas"}`
                    : ""
                }`}
          </span>
        </button>
      </div>

      {/* Espaçador inferior — centraliza o Kaiju quando fechado, recolhe quando aberto */}
      <div
        className="transition-[flex-grow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ flexGrow: open ? 0 : 1, minHeight: open ? "10px" : "16px" }}
      />
    </aside>
  );
}
