interface SegmentedMeterProps {
  percent: number;
  segments?: number;
  tone?: "accent" | "warn" | "danger";
}

export function SegmentedMeter({
  percent,
  segments = 28,
  tone = "accent",
}: SegmentedMeterProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const filledCount = Math.round((clamped / 100) * segments);

  const activeClass =
    tone === "danger"
      ? "bg-signal-danger"
      : tone === "warn"
        ? "bg-signal-warn"
        : "bg-kaiju-blue/90";

  return (
    <div
      className="flex w-full items-center gap-[3px]"
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {Array.from({ length: segments }).map((_, index) => {
        const isActive = index < filledCount;
        return (
          <span
            key={index}
            className={`h-2 flex-1 rounded-[1px] transition-colors duration-200 ${
              isActive ? activeClass : "bg-hairline"
            }`}
          />
        );
      })}
    </div>
  );
}
