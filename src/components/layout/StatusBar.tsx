interface StatusBarProps {
  leftText: string;
  rightText: string;
}

export function StatusBar({ leftText, rightText }: StatusBarProps) {
  return (
    <footer className="flex h-[30px] shrink-0 items-center justify-between border-t border-hairline bg-surface px-8">
      <div className="flex items-center gap-2">
        <span className="h-[5px] w-[5px] rounded-full bg-kaiju-blue" />
        <span className="tabular-metrics text-[10px] tracking-[0.06em] text-ink-secondary">
          {leftText}
        </span>
      </div>
      <span className="tabular-metrics text-[10px] tracking-[0.08em] text-ink-tertiary">
        {rightText}
      </span>
    </footer>
  );
}
