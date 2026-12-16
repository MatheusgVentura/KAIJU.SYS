export type HealthAuroraStatus = "healthy" | "warning" | "critical";

interface AmbientAuroraProps {
  status?: HealthAuroraStatus;
}

interface FluidPalette {
  deep: string;
  mid: string;
  bright: string;
  mist: string;
}

const DARK_PALETTES: Record<HealthAuroraStatus, FluidPalette> = {
  healthy: {
    deep: "#0D2B54",
    mid: "#0E7490",
    bright: "#38E8FF",
    mist: "#BAE6FD",
  },
  warning: {
    deep: "#6B2D0C",
    mid: "#B45309",
    bright: "#F59E0B",
    mist: "#FDE68A",
  },
  critical: {
    deep: "#66101B",
    mid: "#B91C1C",
    bright: "#FF4D5E",
    mist: "#FECACA",
  },
};

const LIGHT_PALETTES: Record<HealthAuroraStatus, FluidPalette> = {
  healthy: {
    deep: "#7BB8D6",
    mid: "#38B6D4",
    bright: "#009BB8",
    mist: "#BAE6FD",
  },
  warning: {
    deep: "#E8B064",
    mid: "#D98A1A",
    bright: "#C47A00",
    mist: "#FDE68A",
  },
  critical: {
    deep: "#E58B94",
    mid: "#DC4C58",
    bright: "#D9383D",
    mist: "#FECACA",
  },
};

/**
 * Gera uma camada de 200% de largura com duas repetições perfeitamente
 * contínuas (x=0..600 e x=600..1200) para deslizar em fluxo infinito sem salto.
 */
function SeamlessFlowLayer({
  palette,
  idPrefix,
  variant,
  opacity,
}: {
  palette: FluidPalette;
  idPrefix: string;
  variant: "a" | "b";
  opacity: number;
}) {
  const tileContent = (offsetX: number) =>
    variant === "a" ? (
      <g transform={`translate(${offsetX}, 0)`}>
        {/* Faixa superior */}
        <path
          d="M 0 130 C 150 70, 300 190, 450 130 C 525 100, 565 115, 600 130 L 600 240 C 565 255, 525 270, 450 240 C 300 180, 150 300, 0 240 Z"
          fill={`url(#${idPrefix}-g1)`}
        />
        {/* Faixa central atrás do medidor */}
        <path
          d="M 0 350 C 150 410, 300 290, 450 350 C 525 380, 565 365, 600 350 L 600 465 C 565 480, 525 495, 450 465 C 300 405, 150 525, 0 465 Z"
          fill={`url(#${idPrefix}-g2)`}
        />
        {/* Faixa inferior */}
        <path
          d="M 0 580 C 150 520, 300 640, 450 580 C 525 550, 565 565, 600 580 L 600 695 C 565 710, 525 725, 450 695 C 300 635, 150 755, 0 695 Z"
          fill={`url(#${idPrefix}-g1)`}
        />
      </g>
    ) : (
      <g transform={`translate(${offsetX}, 0)`}>
        {/* Correntes mais finas e rápidas fluindo no sentido oposto */}
        <path
          d="M 0 195 C 150 145, 300 245, 450 195 C 525 170, 565 182, 600 195"
          stroke={`url(#${idPrefix}-g2)`}
          strokeWidth="26"
          fill="none"
        />
        <path
          d="M 0 405 C 150 455, 300 355, 450 405 C 525 430, 565 418, 600 405"
          stroke={`url(#${idPrefix}-g1)`}
          strokeWidth="28"
          fill="none"
        />
        <path
          d="M 0 620 C 150 570, 300 670, 450 620 C 525 595, 565 607, 600 620"
          stroke={`url(#${idPrefix}-g2)`}
          strokeWidth="24"
          fill="none"
        />
      </g>
    );

  return (
    <div
      className={`absolute top-0 bottom-0 left-0 flex w-[200%] ${
        variant === "a" ? "aurora-flow-a" : "aurora-flow-b"
      }`}
      style={{
        opacity,
        filter: variant === "a" ? "blur(24px)" : "blur(14px)",
      }}
    >
      <svg
        viewBox="0 0 1200 760"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        <defs>
          <linearGradient
            id={`${idPrefix}-g1`}
            x1="0%"
            y1="50%"
            x2="100%"
            y2="50%"
          >
            <stop offset="0%" stopColor={palette.deep} stopOpacity="0.45" />
            <stop offset="25%" stopColor={palette.mid} stopOpacity="0.8" />
            <stop offset="50%" stopColor={palette.bright} stopOpacity="0.65" />
            <stop offset="75%" stopColor={palette.mid} stopOpacity="0.8" />
            <stop offset="100%" stopColor={palette.deep} stopOpacity="0.45" />
          </linearGradient>

          <linearGradient
            id={`${idPrefix}-g2`}
            x1="0%"
            y1="50%"
            x2="100%"
            y2="50%"
          >
            <stop offset="0%" stopColor={palette.mid} stopOpacity="0.6" />
            <stop offset="30%" stopColor={palette.bright} stopOpacity="0.7" />
            <stop offset="50%" stopColor={palette.mist} stopOpacity="0.5" />
            <stop offset="75%" stopColor={palette.deep} stopOpacity="0.7" />
            <stop offset="100%" stopColor={palette.mid} stopOpacity="0.6" />
          </linearGradient>
        </defs>

        {tileContent(0)}
        {tileContent(600)}
      </svg>
    </div>
  );
}

export function AmbientAurora({ status = "healthy" }: AmbientAuroraProps) {
  const darkPal = DARK_PALETTES[status];
  const lightPal = LIGHT_PALETTES[status];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      {/* Modo Escuro */}
      <div className="aurora-dark-only absolute inset-0 transition-opacity duration-500">
        <SeamlessFlowLayer
          palette={darkPal}
          idPrefix={`dk-a-${status}`}
          variant="a"
          opacity={0.44}
        />
        <SeamlessFlowLayer
          palette={darkPal}
          idPrefix={`dk-b-${status}`}
          variant="b"
          opacity={0.34}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 84% 76% at 50% 48%, rgba(12, 14, 19, 0.30) 0%, rgba(12, 14, 19, 0.16) 62%, rgba(12, 14, 19, 0.62) 100%)",
          }}
        />
      </div>

      {/* Modo Claro */}
      <div className="aurora-light-only absolute inset-0 transition-opacity duration-500">
        <SeamlessFlowLayer
          palette={lightPal}
          idPrefix={`lt-a-${status}`}
          variant="a"
          opacity={0.28}
        />
        <SeamlessFlowLayer
          palette={lightPal}
          idPrefix={`lt-b-${status}`}
          variant="b"
          opacity={0.22}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 84% 76% at 50% 48%, rgba(255, 255, 255, 0.62) 0%, rgba(255, 255, 255, 0.24) 65%, rgba(255, 255, 255, 0.48) 100%)",
          }}
        />
      </div>
    </div>
  );
}
