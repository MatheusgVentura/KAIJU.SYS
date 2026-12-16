interface RadialHealthGaugeProps {
  score: number;
  statusLabel: string;
}

export function RadialHealthGauge({
  score,
  statusLabel,
}: RadialHealthGaugeProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);
  const strokeColor =
    clamped < 60
      ? "var(--kaiju-danger)"
      : clamped < 75
        ? "var(--kaiju-warn)"
        : "var(--kaiju-blue)";

  return (
    <div
      className="relative flex h-[216px] w-[216px] items-center justify-center"
      role="img"
      aria-label={`Índice de saúde do PC: ${clamped} de 100 — ${statusLabel}`}
    >
      <svg
        width="216"
        height="216"
        viewBox="0 0 216 216"
        fill="none"
        className="h-full w-full"
      >
        {/* Anel externo de escala tracejada */}
        <circle
          cx="108"
          cy="108"
          r="96"
          stroke="var(--kaiju-hairline)"
          strokeWidth="1.5"
          strokeDasharray="3 6"
        />

        {/* Trilho principal */}
        <circle
          cx="108"
          cy="108"
          r={radius}
          stroke="var(--kaiju-hairline-soft)"
          strokeWidth="9"
        />

        {/* Arco de progresso preciso */}
        <circle
          cx="108"
          cy="108"
          r={radius}
          stroke={strokeColor}
          strokeWidth="9"
          strokeLinecap="butt"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 108 108)"
          className="transition-[stroke-dashoffset] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        />

        {/* Anel interno de precisão */}
        <circle
          cx="108"
          cy="108"
          r="62"
          stroke="var(--kaiju-hairline)"
          strokeWidth="1"
        />
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[56px] leading-none font-bold tracking-[-0.04em] text-ink-primary">
          {clamped}
        </span>
        <span
          className="tabular-metrics mt-1.5 text-[10px] font-bold tracking-[0.18em] uppercase"
          style={{ color: strokeColor }}
        >
          {statusLabel}
        </span>
      </div>
    </div>
  );
}
