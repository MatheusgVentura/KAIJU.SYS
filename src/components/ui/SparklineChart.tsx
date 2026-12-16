interface SparklineChartProps {
  points: number[];
  tone?: "accent" | "warn" | "danger";
  height?: number;
}

export function SparklineChart({
  points,
  tone = "accent",
  height = 56,
}: SparklineChartProps) {
  const width = 360;
  const safePoints = points.length >= 2 ? points : [0, 0];
  const stepX = width / (safePoints.length - 1);

  const coords = safePoints.map((val, idx) => {
    const clamped = Math.max(0, Math.min(100, val));
    const x = idx * stepX;
    const y = height - 6 - (clamped / 100) * (height - 14);
    return { x, y };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  const last = coords[coords.length - 1];

  const strokeColor =
    tone === "danger"
      ? "var(--kaiju-danger)"
      : tone === "warn"
        ? "var(--kaiju-warn)"
        : "var(--kaiju-blue)";

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="w-full overflow-visible"
      style={{ height: `${height}px` }}
      aria-hidden="true"
    >
      {/* Linha de referência sutil em 50% */}
      <line
        x1="0"
        y1={height / 2}
        x2={width}
        y2={height / 2}
        stroke="var(--kaiju-hairline-soft)"
        strokeWidth="1"
        strokeDasharray="2 4"
      />
      <path d={areaPath} fill={strokeColor} fillOpacity="0.08" />
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r="3" fill={strokeColor} />
    </svg>
  );
}
