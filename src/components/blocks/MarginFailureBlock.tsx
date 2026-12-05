import { AlertTriangle, Percent, Receipt, TrendingUp } from 'lucide-react';
import type { CalculationResult, ProfitMode, QuoteState } from '../../types/calculator';
import { formatBRL } from '../../utils/pricingEngine';
import { ProcessBlock } from '../ProcessBlock';
import { ToggleSwitch } from '../ToggleSwitch';

interface MarginFailureBlockProps {
  state: QuoteState;
  result: CalculationResult;
  onChange: (patch: Partial<QuoteState>) => void;
}

const QUICK_MARGINS = [25, 40, 50, 60, 70];
const QUICK_MARKUPS = [50, 100, 150, 200, 300];

export function MarginFailureBlock({
  state,
  result,
  onChange,
}: MarginFailureBlockProps) {
  const isMarginMode = state.profitMode === 'margin';
  const maxSlider = isMarginMode ? 85 : 400;
  const quickValues = isMarginMode ? QUICK_MARGINS : QUICK_MARKUPS;

  const handleModeSwitch = (mode: ProfitMode) => {
    if (mode === state.profitMode) return;
    // Sensible default when switching modes so user never hits invalid %
    const nextPct =
      mode === 'margin'
        ? Math.min(80, Math.round((state.targetProfitPct / (100 + state.targetProfitPct)) * 100))
        : Math.round((state.targetProfitPct / Math.max(15, 100 - state.targetProfitPct)) * 100);
    onChange({ profitMode: mode, targetProfitPct: Math.max(5, nextPct) });
  };

  return (
    <ProcessBlock
      step="04"
      title="Taxa de Falhas & Margem-Alvo"
      subtitle="Proteção contra perdas e definição do lucro desejado"
      icon={<TrendingUp className="h-4 w-4" />}
      illustrationSrc="/illustrations/margin-target.jpg"
      illustrationAlt="Ilustração de gráfico de lucro e moedas"
      accent="green"
      headerAction={
        <ToggleSwitch
          checked={state.failureRateEnabled}
          onChange={(checked) => onChange({ failureRateEnabled: checked })}
          label="Taxa de Falhas"
          accent="amber"
        />
      }
    >
      <div className="space-y-4">
        {/* Failure Rate block */}
        <div
          className={`rounded-xl border p-3 transition-colors ${
            state.failureRateEnabled
              ? 'border-[#FCD34D] bg-[#FFFBEB]/85'
              : 'border-[#E2E8F0] bg-[#F8FAFC] opacity-70'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5">
              <AlertTriangle
                className={`h-3.5 w-3.5 ${
                  state.failureRateEnabled ? 'text-[#D97706]' : 'text-[#94A3B8]'
                }`}
              />
              <span className="text-xs font-semibold text-[#0F172A]">
                Reserva para Taxa de Falhas
              </span>
            </div>
            <span className="font-mono text-xs font-bold text-[#B45309] tabular-nums">
              {state.failureRateEnabled
                ? `${state.failureRatePct}% (+${formatBRL(result.failureReserveCost)})`
                : 'Desativada (R$ 0,00)'}
            </span>
          </div>

          {state.failureRateEnabled && (
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={40}
                step={1}
                value={state.failureRatePct}
                onChange={(e) => onChange({ failureRatePct: Number(e.target.value) })}
                aria-label="Percentual da taxa de falhas"
                className="bp-slider bp-slider-amber flex-1"
              />
              <div className="relative w-20">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={state.failureRatePct}
                  onChange={(e) =>
                    onChange({
                      failureRatePct: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                    })
                  }
                  className="w-full rounded-lg border border-[#FCD34D] bg-white py-1 pl-2 pr-6 font-mono text-xs font-bold text-[#92400E] tabular-nums focus:outline-none"
                />
                <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 font-mono text-[11px] text-[#B45309]">
                  %
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Target Profit Margin block */}
        <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4]/85 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532D]">
              <Percent className="h-3.5 w-3.5 text-[#16A34A]" />
              Margem-Alvo de Lucro
            </span>

            {/* Mode quick selector */}
            <div className="inline-flex rounded-lg border border-[#86EFAC] bg-white p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => handleModeSwitch('margin')}
                className={`rounded-md px-2 py-0.5 font-semibold transition-colors cursor-pointer ${
                  isMarginMode
                    ? 'bg-[#16A34A] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Sobre Venda
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('markup')}
                className={`rounded-md px-2 py-0.5 font-semibold transition-colors cursor-pointer ${
                  !isMarginMode
                    ? 'bg-[#16A34A] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Markup (Custo)
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="range"
              min={5}
              max={maxSlider}
              step={1}
              value={Math.min(maxSlider, state.targetProfitPct)}
              onChange={(e) => onChange({ targetProfitPct: Number(e.target.value) })}
              aria-label="Margem alvo de lucro"
              className="bp-slider bp-slider-green flex-1"
            />
            <div className="relative w-22">
              <input
                type="number"
                min={0}
                max={isMarginMode ? 90 : 1000}
                value={state.targetProfitPct}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  onChange({ targetProfitPct: isMarginMode ? Math.min(90, val) : val });
                }}
                className="w-full rounded-lg border border-[#86EFAC] bg-white py-1.5 pl-2.5 pr-6 font-mono text-sm font-bold text-[#15803D] tabular-nums focus:outline-none"
              />
              <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 font-mono text-xs text-[#16A34A]">
                %
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap gap-1">
              {quickValues.map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => onChange({ targetProfitPct: pct })}
                  className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                    state.targetProfitPct === pct
                      ? 'border-[#16A34A] bg-[#16A34A] text-white'
                      : 'border-[#BBF7D0] bg-white text-[#15803D] hover:bg-[#DCFCE7]'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
            <span className="font-mono text-[11px] text-[#15803D] tabular-nums">
              Lucro alvo: <strong>{formatBRL(result.netProfit)}</strong>
            </span>
          </div>
        </div>

        {/* Optional Tax Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8D7C8] bg-[#FAF0E6]/65 px-3 py-2">
          <div className="flex items-center gap-2">
            <Receipt className="h-3.5 w-3.5 text-[#64748B]" />
            <span className="text-xs font-medium text-[#334155]">
              Imposto / Nota Fiscal (Simples / MEI)
            </span>
          </div>
          <div className="flex items-center gap-2">
            {state.taxEnabled && (
              <div className="relative w-18">
                <input
                  type="number"
                  min={0}
                  max={35}
                  step={0.5}
                  value={state.taxPct}
                  onChange={(e) =>
                    onChange({ taxPct: Math.min(35, Math.max(0, Number(e.target.value) || 0)) })
                  }
                  className="w-full rounded-md border border-[#CBD5E1] bg-white py-1 pl-2 pr-5 font-mono text-xs font-semibold text-[#0F172A] tabular-nums focus:border-[#0369A1] focus:outline-none"
                />
                <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 font-mono text-[10px] text-[#64748B]">
                  %
                </span>
              </div>
            )}
            <ToggleSwitch
              checked={state.taxEnabled}
              onChange={(checked) => onChange({ taxEnabled: checked })}
              label="Imposto"
              compact
            />
          </div>
        </div>
      </div>
    </ProcessBlock>
  );
}
