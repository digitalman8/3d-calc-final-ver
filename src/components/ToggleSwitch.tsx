interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  accent?: 'blue' | 'amber' | 'green';
  compact?: boolean;
}

export function ToggleSwitch({
  checked,
  onChange,
  label,
  accent = 'blue',
  compact = false,
}: ToggleSwitchProps) {
  const activeBg =
    accent === 'amber'
      ? 'bg-[#D97706]'
      : accent === 'green'
        ? 'bg-[#16A34A]'
        : 'bg-[#0369A1]';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`group inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369A1] ${
        checked
          ? 'border-[#7DD3FC] bg-[#F0F9FF] text-[#0C4A6E]'
          : 'border-[#E4D0BF] bg-[#FAF0E6] text-[#6B5E54] hover:border-[#D99B7B]'
      }`}
    >
      <span className={compact ? 'sr-only' : 'select-none'}>{label}</span>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
          checked ? activeBg : 'bg-[#CBD5E1]'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
            checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
          }`}
        />
      </span>
      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider w-6 text-center">
        {checked ? 'ON' : 'OFF'}
      </span>
    </button>
  );
}
