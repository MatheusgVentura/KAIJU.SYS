import { useEffect, useId, useRef, useState, type MouseEvent } from "react";

interface RadialHealthGaugeProps {
  score: number;
  statusLabel: string;
}

export function RadialHealthGauge({
  score,
  statusLabel,
}: RadialHealthGaugeProps) {
  const uid = useId().replace(/:/g, "");
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 78;
  const circumference = 2 * Math.PI * radius;

  const [displayScore, setDisplayScore] = useState(0);
  const [arcMounted, setArcMounted] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const target = useRef({ rx: 0, ry: 0, px: 0, py: 0, sx: 50, sy: 50 });
  const current = useRef({ rx: 0, ry: 0, px: 0, py: 0, sx: 50, sy: 50 });
  const rafId = useRef<number | null>(null);

  useEffect(() => {
    const startFrame = window.requestAnimationFrame(() => {
      setArcMounted(true);
    });

    const duration = 950;
    const startTime = performance.now();
    let countRaf = 0;

    function tickCount(now: number) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayScore(Math.round(eased * clamped));
      if (t < 1) {
        countRaf = window.requestAnimationFrame(tickCount);
      }
    }

    countRaf = window.requestAnimationFrame(tickCount);

    return () => {
      window.cancelAnimationFrame(startFrame);
      window.cancelAnimationFrame(countRaf);
    };
  }, [clamped]);

  function startSpringLoop() {
    if (rafId.current !== null) return;

    const step = () => {
      const el = stageRef.current;
      if (!el) {
        rafId.current = null;
        return;
      }

      const cur = current.current;
      const tgt = target.current;
      const ease = 0.14;

      cur.rx += (tgt.rx - cur.rx) * ease;
      cur.ry += (tgt.ry - cur.ry) * ease;
      cur.px += (tgt.px - cur.px) * ease;
      cur.py += (tgt.py - cur.py) * ease;
      cur.sx += (tgt.sx - cur.sx) * ease;
      cur.sy += (tgt.sy - cur.sy) * ease;

      const settled =
        Math.abs(tgt.rx - cur.rx) < 0.02 &&
        Math.abs(tgt.ry - cur.ry) < 0.02 &&
        Math.abs(tgt.px - cur.px) < 0.02 &&
        Math.abs(tgt.py - cur.py) < 0.02;

      if (settled && tgt.rx === 0 && tgt.ry === 0) {
        el.style.setProperty("--tilt-x", "0deg");
        el.style.setProperty("--tilt-y", "0deg");
        el.style.setProperty("--px", "0px");
        el.style.setProperty("--py", "0px");
        el.style.setProperty("--spot-x", "50%");
        el.style.setProperty("--spot-y", "50%");
        rafId.current = null;
        return;
      }

      el.style.setProperty("--tilt-x", `${cur.rx.toFixed(2)}deg`);
      el.style.setProperty("--tilt-y", `${cur.ry.toFixed(2)}deg`);
      el.style.setProperty("--px", `${cur.px.toFixed(2)}px`);
      el.style.setProperty("--py", `${cur.py.toFixed(2)}px`);
      el.style.setProperty("--spot-x", `${cur.sx.toFixed(1)}%`);
      el.style.setProperty("--spot-y", `${cur.sy.toFixed(1)}%`);

      rafId.current = window.requestAnimationFrame(step);
    };

    rafId.current = window.requestAnimationFrame(step);
  }

  useEffect(() => {
    return () => {
      if (rafId.current !== null) {
        window.cancelAnimationFrame(rafId.current);
      }
    };
  }, []);

  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / rect.width;
    const normY = (e.clientY - rect.top) / rect.height;
    const dx = normX - 0.5;
    const dy = normY - 0.5;

    target.current = {
      rx: -dy * 16,
      ry: dx * 16,
      px: dx * 12,
      py: dy * 12,
      sx: normX * 100,
      sy: normY * 100,
    };
    startSpringLoop();
  }

  function handleMouseEnter() {
    setIsHovered(true);
  }

  function handleMouseLeave() {
    setIsHovered(false);
    target.current = { rx: 0, ry: 0, px: 0, py: 0, sx: 50, sy: 50 };
    startSpringLoop();
  }

  const dashOffset = arcMounted
    ? circumference * (1 - clamped / 100)
    : circumference;

  const isCritical = clamped < 60;
  const isWarn = clamped >= 60 && clamped < 75;

  const statusColor = isCritical
    ? "var(--kaiju-danger)"
    : isWarn
      ? "var(--kaiju-warn)"
      : "var(--kaiju-blue)";

  // Tons líquidos fluindo dentro do próprio anel circular
  const liquidColors = isCritical
    ? { deep: "#991B1B", mid: "#E5484D", bright: "#FCA5A5" }
    : isWarn
      ? { deep: "#92400E", mid: "#E5A024", bright: "#FDE68A" }
      : { deep: "#0E7490", mid: "#38E8FF", bright: "#A5F3FC" };

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      role="img"
      aria-label={`Índice de saúde do PC: ${clamped} de 100 — ${statusLabel}`}
      className="relative flex h-[228px] w-[228px] cursor-default items-center justify-center select-none"
      style={{
        perspective: "900px",
        // @ts-expect-error CSS custom properties iniciais
        "--tilt-x": "0deg",
        "--tilt-y": "0deg",
        "--px": "0px",
        "--py": "0px",
        "--spot-x": "50%",
        "--spot-y": "50%",
      }}
    >
      <div
        className="relative flex h-[216px] w-[216px] items-center justify-center"
        style={{
          transform: isHovered
            ? "rotateX(var(--tilt-x)) rotateY(var(--tilt-y))"
            : "none",
          transition: isHovered
            ? "none"
            : "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {/* CAMADA 0: Spotlight magnético radial */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[26px] rounded-full transition-opacity duration-300"
          style={{
            opacity: isHovered ? 1 : 0,
            background:
              "radial-gradient(circle 84px at var(--spot-x) var(--spot-y), var(--kaiju-gauge-spot), transparent 72%)",
          }}
        />

        {/* CAMADA 1 (Fundo — parallax 0.35x): Anel tracejado externo + círculo interno limpo */}
        <svg
          width="216"
          height="216"
          viewBox="0 0 216 216"
          fill="none"
          shapeRendering="geometricPrecision"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
          style={{
            transform: isHovered
              ? "translate(calc(var(--px) * 0.35), calc(var(--py) * 0.35))"
              : "none",
          }}
        >
          <circle
            cx="108"
            cy="108"
            r="98"
            stroke="var(--kaiju-gauge-ring)"
            strokeWidth="1.6"
            strokeDasharray="3 6"
            className={isHovered ? "gauge-orbit-hover" : "gauge-orbit"}
          />
          <circle
            cx="108"
            cy="108"
            r="61"
            stroke="var(--kaiju-gauge-ring)"
            strokeWidth="1.1"
            opacity="0.7"
          />
        </svg>

        {/* CAMADA 2 (Meio — parallax 0.7x): Anel Azul Líquido fluindo em volta (sem linha branca!) */}
        <svg
          width="216"
          height="216"
          viewBox="0 0 216 216"
          fill="none"
          shapeRendering="geometricPrecision"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
          style={{
            transform: isHovered
              ? "translate(calc(var(--px) * 0.7), calc(var(--py) * 0.7))"
              : "none",
          }}
        >
          <defs>
            {/* Máscara exata do arco de progresso (preenche até 92%) */}
            <mask id={`arc-mask-${uid}`}>
              <circle
                cx="108"
                cy="108"
                r={radius}
                stroke="#FFFFFF"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 108 108)"
                style={{
                  transition:
                    "stroke-dashoffset 1050ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              />
            </mask>

            {/* Gradiente líquido girando continuamente dentro do anel */}
            <linearGradient
              id={`liquid-ring-a-${uid}`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor={liquidColors.deep} />
              <stop offset="35%" stopColor={liquidColors.mid} />
              <stop offset="55%" stopColor={liquidColors.bright} />
              <stop offset="80%" stopColor={liquidColors.mid} />
              <stop offset="100%" stopColor={liquidColors.deep} />
            </linearGradient>

            <linearGradient
              id={`liquid-ring-b-${uid}`}
              x1="100%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor={liquidColors.bright} stopOpacity="0" />
              <stop offset="45%" stopColor={liquidColors.bright} stopOpacity="0.7" />
              <stop offset="100%" stopColor={liquidColors.deep} stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Trilho base */}
          <circle
            cx="108"
            cy="108"
            r={radius}
            stroke="var(--kaiju-gauge-track)"
            strokeWidth="9"
          />

          {/* Líquido azul fluindo continuamente dentro do arco mascarado */}
          <g mask={`url(#arc-mask-${uid})`} className="gauge-breathe">
            <g className="gauge-ring-flow">
              <circle
                cx="108"
                cy="108"
                r={radius}
                stroke={`url(#liquid-ring-a-${uid})`}
                strokeWidth="9"
              />
              {/* Correnteza secundária azul clara fluindo no anel */}
              <circle
                cx="108"
                cy="108"
                r={radius}
                stroke={`url(#liquid-ring-b-${uid})`}
                strokeWidth="5"
                strokeDasharray="110 140"
              />
            </g>
          </g>
        </svg>

        {/* CAMADA 3 (Frente — parallax 1.15x, 100% HD e centro limpo): Número + Status */}
        <div
          className="pointer-events-none relative flex flex-col items-center justify-center transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            transform: isHovered
              ? "translate(calc(var(--px) * 1.15), calc(var(--py) * 1.15)) scale(1.04)"
              : "none",
          }}
        >
          <span className="tabular-metrics text-[56px] leading-none font-bold tracking-[-0.04em] text-ink-primary">
            {displayScore}
          </span>
          <span
            className="tabular-metrics mt-1.5 text-[10px] font-bold tracking-[0.18em] uppercase"
            style={{ color: statusColor }}
          >
            {statusLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
