import type { ReactNode } from 'react';

interface ProcessBlockProps {
  step: string;
  title: string;
  subtitle?: string;
  icon: ReactNode;
  illustrationSrc: string;
  illustrationAlt: string;
  illustrationPosition?: 'bottom-right' | 'top-right' | 'right-center';
  headerAction?: ReactNode;
  badge?: ReactNode;
  accent?: 'blue' | 'green' | 'amber';
  className?: string;
  children: ReactNode;
}

export function ProcessBlock({
  step,
  title,
  subtitle,
  icon,
  illustrationSrc,
  illustrationAlt,
  illustrationPosition = 'bottom-right',
  headerAction,
  badge,
  accent = 'blue',
  className = '',
  children,
}: ProcessBlockProps) {
  const stepColor =
    accent === 'green'
      ? 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]'
      : accent === 'amber'
        ? 'bg-[#FEF3C7] text-[#B45309] border-[#FCD34D]'
        : 'bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]';

  const posClass =
    illustrationPosition === 'top-right'
      ? '-top-3 -right-3 w-36 h-36 sm:w-44 sm:h-44'
      : illustrationPosition === 'right-center'
        ? 'top-1/2 -translate-y-1/2 -right-4 w-44 h-44 sm:w-52 sm:h-52'
        : '-bottom-4 -right-4 w-40 h-40 sm:w-48 sm:h-48';

  return (
    <section
      className={`group relative overflow-hidden rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] shadow-[0_1px_4px_rgba(120,72,44,0.06)] transition-colors duration-200 hover:border-[#D99B7B] ${className}`}
    >
      {/* Low-opacity Nano Banana technical line-art illustration behind/beside block */}
      <img
        src={illustrationSrc}
        alt={illustrationAlt}
        aria-hidden="true"
        loading="lazy"
        className={`bp-illustration absolute ${posClass} object-contain opacity-[0.11] transition-opacity duration-300 group-hover:opacity-[0.17] z-0`}
      />

      {/* Content layer */}
      <div className="relative z-10 flex h-full flex-col p-4 sm:p-5">
        <header className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-[#EFE0D2] pb-3">
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold ${stepColor}`}
            >
              {step}
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[#0369A1]" aria-hidden="true">
                  {icon}
                </span>
                <h2 className="text-[15px] font-semibold tracking-tight text-[#0F172A]">
                  {title}
                </h2>
                {badge}
              </div>
              {subtitle && (
                <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </header>

        <div className="flex-1">{children}</div>
      </div>
    </section>
  );
}
