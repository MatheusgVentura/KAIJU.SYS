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
    deep: "#0E2D5A",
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

function HorizontalFluidLayer({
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
      viewBox="0 0 600 760"
      preserveAspectRatio="xMidYMid slice"
      className={`absolute inset-[-10%] h-[120%] w-[120%] ${
        variant === "a" ? "aurora-smoke-a" : "aurora-smoke-b"
      }`}
      style={{
        opacity,
        filter: variant === "a" ? "blur(26px)" : "blur(16px)",
      }}
    >
      <defs>
        <linearGradient
          id={`${idPrefix}-h1`}
          x1="0%"
          y1="50%"
          x2="100%"
          y2="50%"
        >
          <stop offset="0%" stopColor={palette.deep} stopOpacity="0.25" />
          <stop offset="30%" stopColor={palette.mid} stopOpacity="0.78" />
          <stop offset="65%" stopColor={palette.bright} stopOpacity="0.62" />
          <stop offset="100%" stopColor={palette.deep} stopOpacity="0.2" />
        </linearGradient>

        <linearGradient
          id={`${idPrefix}-h2`}
          x1="100%"
          y1="50%"
          x2="0%"
          y2="50%"
        >
          <stop offset="0%" stopColor={palette.mist} stopOpacity="0.45" />
          <stop offset="45%" stopColor={palette.bright} stopOpacity="0.55" />
          <stop offset="85%" stopColor={palette.deep} stopOpacity="0.68" />
          <stop offset="100%" stopColor={palette.deep} stopOpacity="0.15" />
        </linearGradient>
      </defs>

      {variant === "a" ? (
        <>
          {/* Faixa horizontal superior */}
          <path
            d="M -60 110 C 110 55, 240 165, 390 115 C 500 80, 560 135, 660 95 L 660 225 C 540 265, 420 190, 290 235 C 160 280, 60 205, -60 240 Z"
            fill={`url(#${idPrefix}-h1)`}
          />
          {/* Faixa horizontal central (preenche suavemente atrás do medidor!) */}
          <path
            d="M -60 325 C 100 285, 220 385, 360 335 C 480 295, 550 355, 660 320 L 660 445 C 530 485, 410 415, 270 455 C 140 490, 40 420, -60 455 Z"
            fill={`url(#${idPrefix}-h2)`}
          />
          {/* Faixa horizontal inferior */}
          <path
            d="M -60 555 C 120 505, 250 610, 400 560 C 510 525, 570 575, 660 545 L 660 685 C 530 720, 390 645, 250 690 C 120 730, 30 665, -60 695 Z"
            fill={`url(#${idPrefix}-h1)`}
          />
        </>
      ) : (
        <>
          {/* Ondas horizontais finas e fluidas distribuídas por toda a altura */}
          <path
            d="M -50 185 C 100 135, 220 230, 370 180 C 490 140, 560 205, 650 170"
            stroke={`url(#${idPrefix}-h2)`}
            strokeWidth="28"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M -50 385 C 110 340, 230 430, 380 380 C 500 340, 570 400, 650 370"
            stroke={`url(#${idPrefix}-h1)`}
            strokeWidth="30"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M -50 595 C 95 550, 235 645, 385 595 C 500 555, 565 615, 650 585"
            stroke={`url(#${idPrefix}-h2)`}
            strokeWidth="26"
            strokeLinecap="round"
            fill="none"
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
        <HorizontalFluidLayer
          palette={darkPal}
          idPrefix={`dk-a-${status}`}
          variant="a"
          opacity={0.44}
        />
        <HorizontalFluidLayer
          palette={darkPal}
          idPrefix={`dk-b-${status}`}
          variant="b"
          opacity={0.32}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 82% 72% at 50% 48%, rgba(12, 14, 19, 0.34) 0%, rgba(12, 14, 19, 0.18) 60%, rgba(12, 14, 19, 0.62) 100%)",
          }}
        />
      </div>

      {/* Camadas adaptadas para Modo Claro */}
      <div className="aurora-light-only absolute inset-0 transition-opacity duration-500">
        <HorizontalFluidLayer
          palette={lightPal}
          idPrefix={`lt-a-${status}`}
          variant="a"
          opacity={0.28}
        />
        <HorizontalFluidLayer
          palette={lightPal}
          idPrefix={`lt-b-${status}`}
          variant="b"
          opacity={0.22}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 82% 72% at 50% 48%, rgba(255, 255, 255, 0.62) 0%, rgba(255, 255, 255, 0.24) 65%, rgba(255, 255, 255, 0.48) 100%)",
          }}
        />
      </div>
    </div>
  );
}
