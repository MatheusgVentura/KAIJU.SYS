interface SectionRuleProps {
  tone?: "accent" | "warn" | "danger";
  className?: string;
}

export function SectionRule({
  tone = "accent",
  className = "",
}: SectionRuleProps) {
  const accentClass =
    tone === "danger"
      ? "bg-signal-danger"
      : tone === "warn"
        ? "bg-signal-warn"
        : "bg-kaiju-blue";

  return (
    <div
      className={`flex w-full items-center gap-1.5 ${className}`}
      aria-hidden="true"
    >
      <span className={`h-[2px] w-[18px] shrink-0 ${accentClass}`} />
      <span className="h-px flex-1 bg-hairline/80" />
    </div>
  );
}
