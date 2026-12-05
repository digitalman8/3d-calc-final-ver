import { ArrowUpRight, Clock, Cpu, Star, Wrench, Zap } from 'lucide-react';
import type { CalculationResult, QuoteState, SavedPrinter } from '../../types/calculator';
import { formatBRL, formatDuration } from '../../utils/pricingEngine';
import { getPrinterVisualSrc } from '../../utils/printerCatalog';
import { ProcessBlock } from '../ProcessBlock';
import { ToggleSwitch } from '../ToggleSwitch';

interface PrintTimeBlockProps {
  state: QuoteState;
  result: CalculationResult;
  savedPrinters: SavedPrinter[];
  workshopKwhPrice: number;
  onChange: (patch: Partial<QuoteState>) => void;
  onOpenBench: () => void;
}

export function PrintTimeBlock({
  state,
  result,
  savedPrinters,
  workshopKwhPrice,
  onChange,
  onOpenBench,
}: PrintTimeBlockProps) {
  const applySavedPrinter = (printer: SavedPrinter) => {
    onChange({
      savedPrinterId: printer.id,
      printerPresetId: `saved-${printer.id}`,
      powerWatts: printer.powerWatts,
      depreciationPerHour: printer.depreciationPerHour,
      kwhPrice: workshopKwhPrice,
    });
  };

  return (
    <ProcessBlock
      step="03"
      title="Tempo de Impressão & Máquina"
      subtitle="Escolha uma impressora da sua bancada ou ajuste energia e desgaste"
      icon={<Clock className="h-4 w-4" />}
      illustrationSrc="/illustrations/nozzle-clock.jpg"
      illustrationAlt="Ilustração de bico extrusor e relógio"
      headerAction={
        <ToggleSwitch
          checked={state.laborEnabled}
          onChange={(checked) => onChange({ laborEnabled: checked })}
          label="Mão de Obra"
        />
      }
    >
      <div className="space-y-3">
        {/* Mini-Bancada clicável ligada às impressoras salvas */}
        {savedPrinters.length > 0 && (
          <div className="rounded-xl border border-[#E4D0BF] bg-[#FAF0E6]/75 px-3 pt-2.5 pb-2">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#5C4030]">
                <Cpu className="h-3.5 w-3.5 text-[#0369A1]" />
                Mini-Bancada ({savedPrinters.length}{' '}
                {savedPrinters.length === 1 ? 'máquina' : 'máquinas'})
              </span>
              <button
                type="button"
                onClick={onOpenBench}
                className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#0369A1] hover:underline cursor-pointer"
              >
                Abrir Bancada
                <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>

            <div className="flex items-stretch gap-2 overflow-x-auto pb-2">
              {savedPrinters.map((printer) => {
                const isSelected = state.savedPrinterId === printer.id;
                const visualSrc = getPrinterVisualSrc(printer.imageUrl, printer.formFactor);
                return (
                  <button
                    key={printer.id}
                    type="button"
                    onClick={() => applySavedPrinter(printer)}
                    title={`${printer.name} — ${printer.powerWatts}W • ${formatBRL(printer.depreciationPerHour)}/h`}
                    className={`flex shrink-0 items-center gap-2 rounded-xl border px-2 py-1.5 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#0369A1] bg-[#F0F9FF] ring-1 ring-[#7DD3FC] -translate-y-0.5 shadow-xs'
                        : 'border-[#E4D0BF] bg-[#FFFDFB] hover:border-[#0369A1] hover:-translate-y-0.5'
                    }`}
                  >
                    <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-[#EFE0D2] bg-[#FAF0E6]/70 p-0.5">
                      <img
                        src={visualSrc}
                        alt={printer.name}
                        className={`h-full w-full ${
                          printer.imageUrl ? 'object-cover rounded' : 'object-contain bp-illustration'
                        }`}
                      />
                    </div>
                    <div className="min-w-0 pr-0.5">
                      <p className="flex items-center gap-1 max-w-[115px] truncate text-[11px] font-bold text-[#1E242B] leading-tight">
                        {printer.isDefault && (
                          <Star className="h-2.5 w-2.5 shrink-0 fill-[#D97706] text-[#D97706]" />
                        )}
                        <span className="truncate">{printer.name}</span>
                      </p>
                      <p className="font-mono text-[10px] font-semibold text-[#0369A1] tabular-nums">
                        {printer.powerWatts}W • {formatBRL(printer.depreciationPerHour)}/h
                      </p>
                      <p className="font-mono text-[9px] text-[#6B5E54] tabular-nums">
                        {printer.buildVolumeX}×{printer.buildVolumeY}mm • {printer.nozzleMm}mm
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              aria-hidden="true"
              className="h-1.5 w-full rounded-full bg-gradient-to-b from-[#D9B89B] to-[#B08460] opacity-85"
            />
          </div>
        )}

        {/* Time inputs */}
        <div className="grid grid-cols-12 gap-2.5">
          <div className="col-span-6 sm:col-span-3">
            <label className="mb-1 block text-[11px] font-medium text-[#5C5550]">
              Horas
            </label>
            <input
              type="number"
              min={0}
              disabled={state.multiPartEnabled}
              value={
                state.multiPartEnabled
                  ? Math.floor(result.totalPrintMinutes / 60)
                  : state.printHours
              }
              onChange={(e) =>
                onChange({ printHours: Math.max(0, Number(e.target.value) || 0) })
              }
              className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-2.5 py-2 font-mono text-sm font-semibold text-[#1E242B] tabular-nums disabled:bg-[#F5EBE1] disabled:text-[#6B5E54] focus:border-[#0369A1] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
            />
          </div>
          <div className="col-span-6 sm:col-span-3">
            <label className="mb-1 block text-[11px] font-medium text-[#5C5550]">
              Minutos
            </label>
            <input
              type="number"
              min={0}
              max={59}
              disabled={state.multiPartEnabled}
              value={
                state.multiPartEnabled ? result.totalPrintMinutes % 60 : state.printMinutes
              }
              onChange={(e) =>
                onChange({
                  printMinutes: Math.min(59, Math.max(0, Number(e.target.value) || 0)),
                })
              }
              className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-2.5 py-2 font-mono text-sm font-semibold text-[#1E242B] tabular-nums disabled:bg-[#F5EBE1] disabled:text-[#6B5E54] focus:border-[#0369A1] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
            />
          </div>

          {/* Energy & depreciation inputs inline */}
          <div className="col-span-4 sm:col-span-2">
            <label className="mb-1 flex items-center gap-0.5 text-[10px] font-medium uppercase tracking-wider text-[#6B5E54]">
              <Zap className="h-3 w-3 text-[#D97706]" />
              Watts
            </label>
            <input
              type="number"
              min={0}
              step={10}
              value={state.powerWatts}
              onChange={(e) =>
                onChange({
                  savedPrinterId: undefined,
                  printerPresetId: 'custom',
                  powerWatts: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-2 py-2 font-mono text-xs font-semibold text-[#1E242B] tabular-nums focus:border-[#0369A1] focus:outline-none"
            />
          </div>

          <div className="col-span-4 sm:col-span-2">
            <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-[#6B5E54]">
              R$/kWh
            </label>
            <input
              type="number"
              min={0}
              step={0.05}
              value={state.kwhPrice}
              onChange={(e) =>
                onChange({ kwhPrice: Math.max(0, Number(e.target.value) || 0) })
              }
              className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-2 py-2 font-mono text-xs font-semibold text-[#1E242B] tabular-nums focus:border-[#0369A1] focus:outline-none"
            />
          </div>

          <div className="col-span-4 sm:col-span-2">
            <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-[#6B5E54]">
              R$/hora
            </label>
            <input
              type="number"
              min={0}
              step={0.1}
              value={state.depreciationPerHour}
              onChange={(e) =>
                onChange({
                  savedPrinterId: undefined,
                  printerPresetId: 'custom',
                  depreciationPerHour: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-2 py-2 font-mono text-xs font-semibold text-[#1E242B] tabular-nums focus:border-[#0369A1] focus:outline-none"
            />
          </div>
        </div>

        {/* Live mini summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8D7C8] bg-[#FAF0E6]/65 px-3 py-2 text-xs">
          <span className="text-[#5C5550]">
            Tempo total:{' '}
            <strong className="font-mono text-[#1E242B]">
              {formatDuration(result.totalPrintMinutes)}
            </strong>
          </span>
          <div className="flex items-center gap-3 font-mono tabular-nums">
            <span className="text-[#5C5550]">
              Energia: <strong className="text-[#1E242B]">{formatBRL(result.energyCost)}</strong>
            </span>
            <span className="text-[#5C5550]">
              Máquina:{' '}
              <strong className="text-[#1E242B]">{formatBRL(result.depreciationCost)}</strong>
            </span>
          </div>
        </div>

        {/* Optional Labor section */}
        {state.laborEnabled && (
          <div className="rounded-xl border border-[#BAE6FD] bg-[#F0F9FF]/60 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0C4A6E]">
                <Wrench className="h-3.5 w-3.5 text-[#0369A1]" />
                Mão de Obra / Pós-processamento
              </span>
              <span className="font-mono text-xs font-bold text-[#0369A1] tabular-nums">
                +{formatBRL(result.laborCost)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-[10px] font-medium uppercase text-[#5C5550]">
                  Tempo manual (min)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5}
                  value={state.laborMinutes}
                  onChange={(e) =>
                    onChange({ laborMinutes: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full rounded-lg border border-[#E4D0BF] bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-[#1E242B] tabular-nums focus:border-[#0369A1] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-medium uppercase text-[#5C5550]">
                  Valor da hora (R$/h)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5}
                  value={state.laborHourlyRate}
                  onChange={(e) =>
                    onChange({ laborHourlyRate: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full rounded-lg border border-[#E4D0BF] bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-[#1E242B] tabular-nums focus:border-[#0369A1] focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </ProcessBlock>
  );
}
