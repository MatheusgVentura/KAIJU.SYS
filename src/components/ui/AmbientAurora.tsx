export type HealthAuroraStatus = "healthy" | "warning" | "critical";

interface AmbientAuroraProps {
  status?: HealthAuroraStatus;
}

const PALETTES: Record<
  HealthAuroraStatus,
  { primary: string; secondary: string; accent: string }
> = {
  healthy: {
    primary:
      "radial-gradient(circle, rgba(8, 92, 128, 0.95) 0%, rgba(8, 92, 128, 0) 70%)",
    secondary:
      "radial-gradient(circle, rgba(56, 232, 255, 0.85) 0%, rgba(56, 232, 255, 0) 68%)",
    accent:
      "radial-gradient(circle, rgba(147, 215, 255, 0.7) 0%, rgba(147, 215, 255, 0) 72%)",
  },
  warning: {
    primary:
      "radial-gradient(circle, rgba(161, 78, 12, 0.95) 0%, rgba(161, 78, 12, 0) 70%)",
    secondary:
      "radial-gradient(circle, rgba(229, 160, 36, 0.85) 0%, rgba(229, 160, 36, 0) 68%)",
    accent:
      "radial-gradient(circle, rgba(245, 158, 11, 0.65) 0%, rgba(245, 158, 11, 0) 72%)",
  },
  critical: {
    primary:
      "radial-gradient(circle, rgba(136, 20, 32, 0.95) 0%, rgba(136, 20, 32, 0) 70%)",
    secondary:
      "radial-gradient(circle, rgba(229, 72, 77, 0.85) 0%, rgba(229, 72, 77, 0) 68%)",
    accent:
      "radial-gradient(circle, rgba(248, 113, 113, 0.65) 0%, rgba(248, 113, 113, 0) 72%)",
  },
};

export function AmbientAurora({ status = "healthy" }: AmbientAuroraProps) {
  const colors = PALETTES[status];

  return (
    <div
      aria-hidden="true"
      className="aurora-layer pointer-events-none absolute inset-0 z-0 overflow-hidden"
      style={{
        maskImage:
          "radial-gradient(ellipse 88% 76% at 50% 42%, black 24%, transparent 100%)",
        WebkitMaskImage:
          "radial-gradient(ellipse 88% 76% at 50% 42%, black 24%, transparent 100%)",
      }}
    >
      {/* Blob 1 — Base profunda (18s) */}
      <div
        className="aurora-blob-1 absolute top-[12%] left-[8%] h-[280px] w-[280px] rounded-full opacity-[0.14]"
        style={{
          background: colors.primary,
          filter: "blur(92px)",
          transition: "background 1.2s ease",
        }}
      />

      {/* Blob 2 — Núcleo ciano atrás do medidor radial (24s) */}
      <div
        className="aurora-blob-2 absolute top-[20%] right-[4%] h-[260px] w-[260px] rounded-full opacity-[0.12]"
        style={{
          background: colors.secondary,
          filter: "blur(104px)",
          transition: "background 1.2s ease",
        }}
      />

      {/* Blob 3 — Toque gelo difuso inferior (30s) */}
      <div
        className="aurora-blob-3 absolute bottom-[18%] left-[18%] h-[240px] w-[240px] rounded-full opacity-[0.09]"
        style={{
          background: colors.accent,
          filter: "blur(112px)",
          transition: "background 1.2s ease",
        }}
      />
    </div>
  );
}
