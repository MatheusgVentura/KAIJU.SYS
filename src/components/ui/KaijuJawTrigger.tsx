interface KaijuJawTriggerProps {
  open: boolean;
  onClick: () => void;
  threadCount: number;
}

/**
 * Emblema geométrico articulado do KAIJU.SYS (SVG vetorial fiel à logo oficial).
 * Ao clicar, a mandíbula inferior desliza mecanicamente para baixo e revela um
 * núcleo ciano sutil, abrindo o painel de conversas e pastas sem parecer sidebar padrão.
 */
export function KaijuJawTrigger({
  open,
  onClick,
  threadCount,
}: KaijuJawTriggerProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-label={open ? "Fechar histórico do Kaiju" : "Abrir histórico e pastas"}
      title={open ? "Fechar histórico" : "Abrir conversas e pastas"}
      className="group relative flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[8px] px-2 py-2.5 transition-colors hover:bg-elevated/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue"
    >
      <div className="relative flex h-12 w-12 items-center justify-center">
        {/* Halo discreto atrás da cabeça quando a boca está aberta */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-1 rounded-full transition-opacity duration-300 ${
            open ? "opacity-100" : "opacity-0 group-hover:opacity-50"
          }`}
          style={{
            background:
              "radial-gradient(circle at 50% 68%, color-mix(in srgb, var(--kaiju-blue) 28%, transparent) 0%, transparent 72%)",
          }}
        />

        <svg
          viewBox="0 0 120 132"
          className="relative h-11 w-11 overflow-visible"
          shapeRendering="geometricPrecision"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="kaiju-mouth-core" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="var(--kaiju-blue)" stopOpacity="0.95" />
              <stop offset="55%" stopColor="var(--kaiju-blue)" stopOpacity="0.38" />
              <stop offset="100%" stopColor="var(--kaiju-blue)" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* CAMADA 1 — Núcleo de energia interno da boca (só acende ao abrir) */}
          <g
            className="transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              opacity: open ? 1 : 0,
              transform: open ? "translateY(2px) scaleY(1)" : "translateY(-2px) scaleY(0.25)",
              transformOrigin: "60px 97px",
            }}
          >
            <ellipse cx="60" cy="98" rx="17" ry="9" fill="url(#kaiju-mouth-core)" />
            <polygon
              points="49,95 60,104 71,95 60,92"
              fill="var(--kaiju-blue)"
              fillOpacity="0.72"
            />
          </g>

          {/* CAMADA 2 — Crânio superior, chifres, olhos ciano e dentes superiores */}
          <g
            className="transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              transform: open ? "translateY(-2.5px)" : "translateY(0px)",
            }}
          >
            {/* Chifres principais externos — sombra grafite */}
            <polygon
              points="24,8 14,32 28,50 32,43 22,29"
              fill="var(--kaiju-ink-tertiary)"
            />
            <polygon
              points="96,8 106,32 92,50 88,43 98,29"
              fill="var(--kaiju-ink-tertiary)"
            />
            {/* Chifres principais externos — faceta principal */}
            <polygon
              points="24,8 22,29 36,44 41,37 28,25"
              fill="var(--kaiju-ink-primary)"
            />
            <polygon
              points="96,8 98,25 84,44 79,37 92,25"
              fill="var(--kaiju-ink-primary)"
            />

            {/* Chifres internos pequenos */}
            <polygon
              points="39,21 38,32 45,35"
              fill="var(--kaiju-ink-tertiary)"
            />
            <polygon
              points="39,21 45,35 48,30"
              fill="var(--kaiju-ink-primary)"
            />
            <polygon
              points="81,21 82,32 75,35"
              fill="var(--kaiju-ink-tertiary)"
            />
            <polygon
              points="81,21 75,35 72,30"
              fill="var(--kaiju-ink-primary)"
            />

            {/* Crista central do topo */}
            <polygon
              points="60,13 53,24 60,21"
              fill="var(--kaiju-ink-primary)"
            />
            <polygon
              points="60,13 67,24 60,21"
              fill="var(--kaiju-ink-tertiary)"
            />

            {/* Espinhos laterais superiores */}
            <polygon
              points="12,44 20,61 28,64 25,53"
              fill="var(--kaiju-ink-tertiary)"
            />
            <polygon
              points="12,44 25,53 28,61 21,54"
              fill="var(--kaiju-ink-primary)"
            />
            <polygon
              points="108,44 100,61 92,64 95,53"
              fill="var(--kaiju-ink-tertiary)"
            />
            <polygon
              points="108,44 95,53 92,61 99,54"
              fill="var(--kaiju-ink-primary)"
            />

            {/* Espinhos laterais inferiores */}
            <polygon
              points="17,69 29,76 31,82 22,76"
              fill="var(--kaiju-ink-tertiary)"
            />
            <polygon
              points="103,69 91,76 89,82 98,76"
              fill="var(--kaiju-ink-tertiary)"
            />

            {/* Placa central da testa (diamante geométrico) */}
            <polygon
              points="60,27 51,38 54,44 60,36 66,44 69,38"
              fill="var(--kaiju-ink-primary)"
            />
            <polygon
              points="60,38 49,50 54,60 60,66 66,60 71,50"
              fill="var(--kaiju-ink-primary)"
            />

            {/* Arcos sobrancelha / têmporas */}
            <polygon
              points="42,38 35,51 47,62 53,58 45,48"
              fill="var(--kaiju-ink-tertiary)"
            />
            <polygon
              points="78,38 85,51 73,62 67,58 75,48"
              fill="var(--kaiju-ink-tertiary)"
            />

            {/* Bochechas e estrutura principal do rosto */}
            <polygon
              points="31,47 26,65 36,75 48,78 52,85 60,82 68,85 72,78 84,75 94,65 89,47 78,56 71,68 60,72 49,68 42,56"
              fill="var(--kaiju-ink-primary)"
            />

            {/* Sombras laterais do maxilar superior */}
            <polygon
              points="26,65 33,79 44,83 47,91 50,86 46,77 35,73"
              fill="var(--kaiju-ink-tertiary)"
            />
            <polygon
              points="94,65 87,79 76,83 73,91 70,86 74,77 85,73"
              fill="var(--kaiju-ink-tertiary)"
            />

            {/* Focinho + dentes/presas superiores (borda serrilhada da boca) */}
            <polygon
              points="49,73 45,91 51,98 55,91 60,94 65,91 69,98 75,91 71,73 60,70"
              fill="var(--kaiju-ink-primary)"
            />

            {/* Narinas */}
            <polygon
              points="53,81 57,84 58,89 51,83"
              fill="var(--kaiju-canvas)"
            />
            <polygon
              points="67,81 63,84 62,89 69,83"
              fill="var(--kaiju-canvas)"
            />

            {/* Olhos ciano Kaiju — acendem mais no hover e quando aberto */}
            <polygon
              points="37,61 48,66 50,70 40,68"
              fill="var(--kaiju-blue)"
              className="transition-opacity duration-200"
              style={{ opacity: open ? 1 : 0.9 }}
            />
            <polygon
              points="83,61 72,66 70,70 80,68"
              fill="var(--kaiju-blue)"
              className="transition-opacity duration-200"
              style={{ opacity: open ? 1 : 0.9 }}
            />
          </g>

          {/* CAMADA 3 — Mandíbula inferior articulada (abre para baixo ao clicar) */}
          <g
            className="transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              transform: open
                ? "translateY(11px) scaleY(1.03)"
                : "translateY(0px) scaleY(1)",
              transformOrigin: "60px 98px",
            }}
          >
            {/* Laterais sombreadas da mandíbula */}
            <polygon
              points="36,83 41,98 46,105 46,96 42,87"
              fill="var(--kaiju-ink-tertiary)"
            />
            <polygon
              points="84,83 79,98 74,105 74,96 78,87"
              fill="var(--kaiju-ink-tertiary)"
            />

            {/* Corpo da mandíbula inferior com dentes e duas pontas/presas */}
            <polygon
              points="44,95 44,109 49,117 54,110 60,108 66,110 71,117 76,109 76,95 70,101 65,96 60,99 55,96 50,101"
              fill="var(--kaiju-ink-primary)"
            />

            {/* Faceta de sombra no queixo */}
            <polygon
              points="54,111 60,115 66,111 60,108"
              fill="var(--kaiju-ink-tertiary)"
            />
          </g>
        </svg>
      </div>

      {/* Micro-rótulo técnico + indicador de conversas */}
      <span
        className={`tabular-metrics text-[9px] font-bold tracking-[0.14em] uppercase transition-colors duration-200 ${
          open
            ? "text-kaiju-blue"
            : "text-ink-tertiary group-hover:text-ink-secondary"
        }`}
      >
        {open ? "Aberto" : "Menu"}
      </span>
      {threadCount > 0 && (
        <span
          className={`tabular-metrics text-[9px] transition-colors ${
            open ? "text-kaiju-blue/80" : "text-ink-tertiary/80"
          }`}
        >
          {threadCount} {threadCount === 1 ? "chat" : "chats"}
        </span>
      )}
    </button>
  );
}
