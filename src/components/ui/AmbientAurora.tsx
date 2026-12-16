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
    deep: "#123466",
    mid: "#0E7490",
    bright: "#38E8FF",
    mist: "#C8EEFF",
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

function FluidSvgLayer({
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
  return (
    <svg
      viewBox="0 0 520 760"
      preserveAspectRatio="xMidYMid slice"
      className={`absolute inset-[-12%] h-[124%] w-[124%] ${
        variant === "a" ? "aurora-smoke-a" : "aurora-smoke-b"
      }`}
      style={{
        opacity,
        filter: variant === "a" ? "blur(22px)" : "blur(14px)",
      }}
    >
      <defs>
        <linearGradient
          id={`${idPrefix}-g1`}
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor={palette.deep} stopOpacity="0.1" />
          <stop offset="35%" stopColor={palette.mid} stopOpacity="0.75" />
          <stop offset="68%" stopColor={palette.bright} stopOpacity="0.65" />
          <stop offset="100%" stopColor={palette.mist} stopOpacity="0.15" />
        </linearGradient>

        <linearGradient
          id={`${idPrefix}-g2`}
          x1="100%"
          y1="0%"
          x2="0%"
          y2="100%"
        >
          <stop offset="0%" stopColor={palette.mist} stopOpacity="0.55" />
          <stop offset="45%" stopColor={palette.bright} stopOpacity="0.5" />
          <stop offset="85%" stopColor={palette.deep} stopOpacity="0.7" />
          <stop offset="100%" stopColor={palette.deep} stopOpacity="0" />
        </linearGradient>
      </defs>

      {variant === "a" ? (
        <>
          {/* Véu fluido superior esquerdo -> centro direito */}
          <path
            d="M -40 160 C 60 60, 170 250, 260 150 C 350 50, 440 120, 560 40 L 560 220 C 440 280, 340 160, 240 260 C 140 360, 40 240, -40 310 Z"
            fill={`url(#${idPrefix}-g1)`}
          />
          {/* Véu fluido inferior envolvendo a base */}
          <path
            d="M -50 610 C 90 480, 210 640, 320 530 C 420 430, 470 540, 570 460 L 570 690 C 440 740, 340 620, 220 710 C 110 780, 20 690, -50 720 Z"
            fill={`url(#${idPrefix}-g2)`}
          />
        </>
      ) : (
        <>
          {/* Fitas de fumaça finas e orgânicas (dão a textura fluida da referência) */}
          <path
            d="M -20 260 C 80 140, 150 320, 280 200 C 390 100, 450 220, 540 140"
            stroke={`url(#${idPrefix}-g2)`}
            strokeWidth="36"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M -30 520 C 110 420, 170 610, 310 490 C 420 395, 460 510, 550 430"
            stroke={`url(#${idPrefix}-g1)`}
            strokeWidth="32"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 40 80 C 140 190, 60 360, 150 470 C 230 570, 120 660, 210 740"
            stroke={`url(#${idPrefix}-g2)`}
            strokeWidth="22"
            strokeLinecap="round"
            fill="none"
            opacity="0.7"
          />
          <path
            d="M 460 60 C 370 180, 470 330, 370 460 C 290 565, 410 650, 330 740"
            stroke={`url(#${idPrefix}-g1)`}
            strokeWidth="24"
            strokeLinecap="round"
            fill="none"
            opacity="0.75"
          />
        </>
      )}
    </svg>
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
      {/* Camadas para Modo Escuro */}
      <div className="aurora-dark-only absolute inset-0 transition-opacity duration-500">
        <FluidSvgLayer
          palette={darkPal}
          idPrefix={`dk-a-${status}`}
          variant="a"
          opacity={0.48}
        />
        <FluidSvgLayer
          palette={darkPal}
          idPrefix={`dk-b-${status}`}
          variant="b"
          opacity={0.34}
        />
        {/* Vinheta suave central atrás do medidor/texto preservando contraste 100% */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 68% 58% at 50% 48%, rgba(12, 14, 19, 0.58) 0%, rgba(12, 14, 19, 0.22) 60%, rgba(12, 14, 19, 0.65) 100%)",
          }}
        />
      </div>

      {/* Camadas adaptadas para Modo Claro */}
      <div className="aurora-light-only absolute inset-0 transition-opacity duration-500">
        <FluidSvgLayer
          palette={lightPal}
          idPrefix={`lt-a-${status}`}
          variant="a"
          opacity={0.32}
        />
        <FluidSvgLayer
          palette={lightPal}
          idPrefix={`lt-b-${status}`}
          variant="b"
          opacity={0.24}
        />
        {/* Véu central branco suave garantindo contraste absoluto do texto escuro */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 70% 58% at 50% 48%, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.28) 65%, rgba(255, 255, 255, 0.52) 100%)",
          }}
        />
      </div>
    </div>
  );
}
