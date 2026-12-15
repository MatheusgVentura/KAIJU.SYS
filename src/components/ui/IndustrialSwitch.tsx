interface IndustrialSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}

export function IndustrialSwitch({
  checked,
  onChange,
  label,
}: IndustrialSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`inline-flex h-[18px] w-[34px] shrink-0 cursor-pointer items-center rounded-[3px] border p-[2px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kaiju-blue ${
        checked
          ? "justify-end border-kaiju-blue bg-kaiju-blue"
          : "justify-start border-hairline bg-elevated hover:border-ink-tertiary"
      }`}
    >
      <span
        className={`h-3 w-3 rounded-[2px] transition-colors ${
          checked ? "bg-canvas" : "bg-ink-tertiary"
        }`}
      />
    </button>
  );
}
