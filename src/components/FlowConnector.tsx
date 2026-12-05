interface FlowConnectorProps {
  direction: 'right' | 'down';
  label?: string;
  className?: string;
}

export function FlowConnector({ direction, label, className = '' }: FlowConnectorProps) {
  if (direction === 'right') {
    return (
      <div
        aria-hidden="true"
        className={`hidden xl:flex flex-col items-center justify-center shrink-0 w-7 select-none ${className}`}
      >
        <svg viewBox="0 0 32 24" className="w-7 h-6 overflow-visible">
          <line
            x1="0"
            y1="12"
            x2="25"
            y2="12"
            stroke="#0EA5E9"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
          <polyline
            points="21,7 27,12 21,17"
            fill="none"
            stroke="#0369A1"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="3" cy="12" r="2.5" fill="#0369A1" />
        </svg>
        {label && (
          <span className="mt-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#0369A1]">
            {label}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-2 py-1 select-none ${className}`}
    >
      <svg viewBox="0 0 24 28" className="w-6 h-7 overflow-visible">
        <line
          x1="12"
          y1="0"
          x2="12"
          y2="21"
          stroke="#0EA5E9"
          strokeWidth="2"
          strokeDasharray="4 3"
        />
        <polyline
          points="7,17 12,23 17,17"
          fill="none"
          stroke="#0369A1"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="3" r="2.5" fill="#0369A1" />
      </svg>
      {label && (
        <span className="rounded-full border border-[#E4D0BF] bg-[#FFFBF6] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#0369A1] shadow-2xs">
          {label}
        </span>
      )}
    </div>
  );
}
