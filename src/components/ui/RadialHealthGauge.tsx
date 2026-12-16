import { useEffect, useRef, useState, type MouseEvent } from "react";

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

  // Animação de entrada sincronizada (arco + count-up numérico)
  const [displayScore, setDisplayScore] = useState(0);
  const [arcMounted, setArcMounted] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const targetTilt = useRef({ rx: 0, ry: 0, sx: 50, sy: 50 });
  const currentTilt = useRef({ rx: 0, ry: 0, sx: 50, sy: 50 });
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
      // Easing cubic-out orgânico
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

  // Loop de mola (lerp) em rAF — zero re-renders no React ao mover o mouse
  function startSpringLoop() {
    if (rafId.current !== null) return;

    const step = () => {
      const el = stageRef.current;
      if (!el) {
        rafId.current = null;
        return;
      }

      const cur = currentTilt.current;
      const tgt = targetTilt.current;
      const ease = 0.14;

      cur.rx += (tgt.rx - cur.rx) * ease;
      cur.ry += (tgt.ry - cur.ry) * ease;
      cur.sx += (tgt.sx - cur.sx) * ease;
      cur.sy += (tgt.sy - cur.sy) * ease;

      el.style.setProperty("--tilt-x", `${cur.rx.toFixed(2)}deg`);
      el.style.setProperty("--tilt-y", `${cur.ry.toFixed(2)}deg`);
      el.style.setProperty("--spot-x", `${cur.sx.toFixed(1)}%`);
      el.style.setProperty("--spot-y", `${cur.sy.toFixed(1)}%`);

      const settled =
        Math.abs(tgt.rx - cur.rx) < 0.03 &&
        Math.abs(tgt.ry - cur.ry) < 0.03 &&
        Math.abs(tgt.sx - cur.sx) < 0.08 &&
        Math.abs(tgt.sy - cur.sy) < 0.08;

      if (settled) {
        rafId.current = null;
        return;
      }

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
    const normX = (e.clientX - rect.left) / rect.width; // 0..1
    const normY = (e.clientY - rect.top) / rect.height; // 0..1

    const maxTilt = 11;
    targetTilt.current = {
      rx: (0.5 - normY) * maxTilt * 2,
      ry: (normX - 0.5) * maxTilt * 2,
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
    targetTilt.current = { rx: 0, ry: 0, sx: 50, sy: 50 };
    startSpringLoop();
  }

  const dashOffset = arcMounted
    ? circumference * (1 - clamped / 100)
    : circumference;

  const strokeColor =
    clamped < 60
      ? "var(--kaiju-danger)"
      : clamped < 75
        ? "var(--kaiju-warn)"
        : "var(--kaiju-blue)";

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
        perspective: "760px",
        // @ts-expect-error CSS custom properties iniciais
        "--tilt-x": "0deg",
        "--tilt-y": "0deg",
        "--spot-x": "50%",
        "--spot-y": "50%",
      }}
    >
      {/* Palco 3D com Parallax em camadas reais */}
      <div
        className="relative flex h-[216px] w-[216px] items-center justify-center will-change-transform"
        style={{
          transformStyle: "preserve-3d",
          transform: "rotateX(var(--tilt-x)) rotateY(var(--tilt-y))",
        }}
      >
        {/* CAMADA 0: Spotlight magnético radial no interior do círculo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[26px] rounded-full transition-opacity duration-300"
          style={{
            opacity: isHovered ? 1 : 0,
            transform: "translateZ(4px)",
            background:
              "radial-gradient(circle 82px at var(--spot-x) var(--spot-y), rgba(56, 232, 255, 0.16), transparent 72%)",
          }}
        />

        {/* CAMADA 1 (Fundo — translateZ 10px): Anel tracejado externo em rotação */}
        <svg
          width="216"
          height="216"
          viewBox="0 0 216 216"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full will-change-transform"
          style={{ transform: "translateZ(10px)" }}
        >
          <circle
            cx="108"
            cy="108"
            r="98"
            stroke="var(--kaiju-hairline)"
            strokeWidth="1.5"
            strokeDasharray="3 6"
            className={isHovered ? "gauge-orbit-hover" : "gauge-orbit"}
          />
          <circle
            cx="108"
            cy="108"
            r="61"
            stroke="var(--kaiju-hairline)"
            strokeWidth="1"
            opacity="0.75"
          />
        </svg>

        {/* CAMADA 2 (Meio — translateZ 22px): Trilho + Arco Ciano + Breathing + Feixe de Luz */}
        <svg
          width="216"
          height="216"
          viewBox="0 0 216 216"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full will-change-transform"
          style={{
            transform: "translateZ(22px)",
            filter: isHovered
              ? "drop-shadow(0 0 12px var(--kaiju-glow))"
              : undefined,
          }}
        >
          {/* Trilho base */}
          <circle
            cx="108"
            cy="108"
            r={radius}
            stroke="var(--kaiju-hairline-soft)"
            strokeWidth="8.5"
          />

          {/* Arco principal com breathing e entrada orgânica */}
          <circle
            cx="108"
            cy="108"
            r={radius}
            stroke={strokeColor}
            strokeWidth="8.5"
            strokeLinecap="butt"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 108 108)"
            className="gauge-breathe"
            style={{
              transition:
                "stroke-dashoffset 1050ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          />

          {/* Feixe de luz sutil percorrendo o arco periodicamente */}
          {arcMounted && (
            <circle
              cx="108"
              cy="108"
              r={radius}
              stroke="#FFFFFF"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={`26 ${circumference}`}
              transform="rotate(-90 108 108)"
              className="gauge-arc-sweep"
            />
          )}
        </svg>

        {/* CAMADA 3 (Frente — translateZ 38px): Número central + Status com scale no hover */}
        <div
          className="pointer-events-none relative flex flex-col items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
          style={{
            transform: isHovered
              ? "translateZ(38px) scale(1.045)"
              : "translateZ(36px) scale(1)",
          }}
        >
          <span className="tabular-metrics text-[56px] leading-none font-bold tracking-[-0.04em] text-ink-primary">
            {displayScore}
          </span>
          <span
            className="tabular-metrics mt-1.5 text-[10px] font-bold tracking-[0.18em] uppercase"
            style={{ color: strokeColor }}
          >
            {statusLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
