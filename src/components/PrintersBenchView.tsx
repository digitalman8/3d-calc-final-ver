import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Box,
  Check,
  Cpu,
  Pencil,
  Plus,
  Star,
  Trash2,
  Zap,
} from 'lucide-react';
import type { SavedPrinter, WorkshopSettings } from '../types/calculator';
import { FORM_FACTOR_META, getPrinterVisualSrc } from '../utils/printerCatalog';
import { formatBRL } from '../utils/pricingEngine';

interface PrintersBenchViewProps {
  printers: SavedPrinter[];
  settings: WorkshopSettings;
  loading: boolean;
  onAddNew: () => void;
  onEdit: (printer: SavedPrinter) => void;
  onDelete: (id: number) => void;
  onSetDefault: (id: number) => void;
  onUseInSimulator: (printer: SavedPrinter) => void;
  onSaveKwhPrice: (kwhPrice: number) => void;
}

export function PrintersBenchView({
  printers,
  settings,
  loading,
  onAddNew,
  onEdit,
  onDelete,
  onSetDefault,
  onUseInSimulator,
  onSaveKwhPrice,
}: PrintersBenchViewProps) {
  const [kwhDraft, setKwhDraft] = useState(settings.kwhPrice);
  const [kwhSavedFlash, setKwhSavedFlash] = useState(false);

  useEffect(() => {
    setKwhDraft(settings.kwhPrice);
  }, [settings.kwhPrice]);

  const handleKwhSave = () => {
    onSaveKwhPrice(kwhDraft);
    setKwhSavedFlash(true);
    setTimeout(() => setKwhSavedFlash(false), 1800);
  };

  return (
    <div className="space-y-5">
      {/* Header Banner + Global Energy Tariff Configuration */}
      <div className="relative overflow-hidden rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] p-5 shadow-xs">
        <img
          src="/illustrations/nozzle-clock.jpg"
          alt=""
          aria-hidden="true"
          className="bp-illustration absolute -right-4 -bottom-6 h-44 w-44 object-contain opacity-[0.12]"
        />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-[#1E242B]">
              Bancada de Impressoras
            </h1>
            <p className="text-xs text-[#6B5E54]">
              Configure suas máquinas com consumo real, depreciação automática por hora e escolha direto no Bloco 03
            </p>
          </div>

          <button
            type="button"
            onClick={onAddNew}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0369A1] px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#075985] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nova Impressora (Catálogo)
          </button>
        </div>

        {/* Workshop Energy Config + Quick Stats */}
        <div className="relative z-10 mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {/* Global kWh Setting */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#FCD34D] bg-[#FFFBEB]/90 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#D97706]">
                <Zap className="h-4 w-4" />
              </div>
              <div>
                <span className="block text-[11px] font-bold text-[#92400E]">
                  Tarifa de Energia da Oficina
                </span>
                <span className="text-[10px] text-[#B45309]">
                  Aplicada automaticamente nas simulações
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div className="relative w-22">
                <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 font-mono text-[10px] text-[#92400E]">
                  R$
                </span>
                <input
                  type="number"
                  min={0}
                  step={0.05}
                  value={kwhDraft}
                  onChange={(e) => setKwhDraft(Math.max(0, Number(e.target.value) || 0))}
                  aria-label="Tarifa de energia em reais por kWh"
                  className="w-full rounded-lg border border-[#FCD34D] bg-white py-1.5 pl-7 pr-2 font-mono text-xs font-bold text-[#1E242B] tabular-nums focus:border-[#D97706] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleKwhSave}
                className="inline-flex items-center gap-1 rounded-lg bg-[#D97706] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#B45309] cursor-pointer"
              >
                {kwhSavedFlash ? <Check className="h-3.5 w-3.5" /> : 'Salvar'}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[#E8D7C8] bg-[#FAF0E6]/75 px-4 py-3">
            <div className="flex items-center justify-between text-[11px] text-[#6B5E54]">
              <span>Impressoras na Bancada</span>
              <Cpu className="h-3.5 w-3.5 text-[#0369A1]" />
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-[#1E242B] tabular-nums">
              {printers.length}
            </p>
          </div>

          <div className="rounded-xl border border-[#BAE6FD] bg-[#F0F9FF]/80 px-4 py-3">
            <div className="flex items-center justify-between text-[11px] text-[#0C4A6E]">
              <span>Impressora Padrão</span>
              <Star className="h-3.5 w-3.5 text-[#D97706]" />
            </div>
            <p className="mt-1 truncate text-sm font-bold text-[#0369A1]">
              {printers.find((p) => p.isDefault)?.name ?? 'Nenhuma definida'}
            </p>
          </div>
        </div>
      </div>

      {/* Workshop Bench */}
      {loading ? (
        <div className="rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] p-10 text-center text-xs text-[#6B5E54]">
          Carregando impressoras da bancada...
        </div>
      ) : (
        <section className="rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6]/90 pt-5 px-4 pb-6 shadow-xs">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 pb-4">
            {printers.map((printer) => {
              const visualSrc = getPrinterVisualSrc(printer.imageUrl, printer.formFactor);
              const formMeta = FORM_FACTOR_META[printer.formFactor];
              const energyPerHour = (printer.powerWatts / 1000) * settings.kwhPrice;
              const totalHourCost = printer.depreciationPerHour + energyPerHour;

              return (
                <article
                  key={printer.id}
                  className={`group relative flex flex-col justify-between rounded-2xl border bg-[#FFFDFB] p-4 shadow-[0_4px_12px_rgba(120,72,44,0.08)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_10px_22px_rgba(3,105,161,0.12)] ${
                    printer.isDefault
                      ? 'border-[#0369A1] ring-1 ring-[#BAE6FD]'
                      : 'border-[#E4D0BF] hover:border-[#0369A1]'
                  }`}
                >
                  <div>
                    {/* Top Badges & Controls */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md border border-[#E8D7C8] bg-[#FAF0E6] px-2 py-0.5 font-mono text-[10px] font-bold text-[#5C5550]">
                          {formMeta.shortLabel}
                        </span>
                        {printer.isDefault && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#FCD34D] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-bold text-[#B45309]">
                            <Star className="h-2.5 w-2.5 fill-[#D97706] text-[#D97706]" />
                            Padrão
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-0.5">
                        {!printer.isDefault && (
                          <button
                            type="button"
                            onClick={() => onSetDefault(printer.id)}
                            title="Definir como impressora padrão"
                            className="rounded-md p-1 text-[#9B8C80] hover:bg-[#FFFBEB] hover:text-[#D97706] cursor-pointer"
                          >
                            <Star className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onEdit(printer)}
                          title="Editar impressora"
                          className="rounded-md p-1 text-[#7A6B60] hover:bg-[#FAF0E6] hover:text-[#0369A1] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(printer.id)}
                          title="Remover impressora"
                          className="rounded-md p-1 text-[#9B8C80] hover:bg-[#FEE2E2] hover:text-[#DC2626] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Printer Visual Illustration or Custom Photo */}
                    <div className="my-3 flex flex-col items-center">
                      <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl bg-[#FAF0E6]/60 border border-[#EFE0D2] p-2">
                        <img
                          src={visualSrc}
                          alt={printer.name}
                          className={`h-full w-full transition-transform duration-300 group-hover:scale-105 ${
                            printer.imageUrl
                              ? 'object-cover rounded-xl'
                              : 'object-contain bp-illustration'
                          }`}
                        />
                      </div>

                      <h3 className="mt-2.5 text-center text-sm font-bold text-[#1E242B]">
                        {printer.name}
                      </h3>
                      <p className="text-[11px] text-[#6B5E54]">
                        {printer.brand ? `${printer.brand} • ` : ''}
                        Bico{' '}
                        <strong className="font-mono text-[#1E242B]">
                          {printer.nozzleMm}mm
                        </strong>
                      </p>
                    </div>

                    {/* Volume + Cost Specs */}
                    <div className="space-y-1.5 rounded-xl border border-[#EFE0D2] bg-[#FAF0E6]/65 p-2.5 text-xs">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="inline-flex items-center gap-1 text-[#6B5E54]">
                          <Box className="h-3 w-3 text-[#0369A1]" />
                          Volume
                        </span>
                        <span className="font-mono font-semibold text-[#1E242B] tabular-nums">
                          {printer.buildVolumeX}×{printer.buildVolumeY}×{printer.buildVolumeZ}mm
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="inline-flex items-center gap-1 text-[#6B5E54]">
                          <Zap className="h-3 w-3 text-[#D97706]" />
                          Consumo médio
                        </span>
                        <span className="font-mono font-semibold text-[#1E242B] tabular-nums">
                          {printer.powerWatts}W ({formatBRL(energyPerHour)}/h)
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#6B5E54]">Desgaste + Manut.</span>
                        <span className="font-mono font-semibold text-[#1E242B] tabular-nums">
                          {formatBRL(printer.depreciationPerHour)}/h
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-[#E4D0BF] pt-1.5 text-xs font-bold">
                        <span className="text-[#0369A1]">Custo Máquina Total</span>
                        <span className="font-mono text-[#0369A1] tabular-nums">
                          {formatBRL(totalHourCost)}/h
                        </span>
                      </div>
                    </div>

                    {printer.notes && (
                      <p className="mt-2 line-clamp-2 text-[11px] text-[#6B5E54]">
                        {printer.notes}
                      </p>
                    )}
                  </div>

                  {/* Use in Simulator Button */}
                  <button
                    type="button"
                    onClick={() => onUseInSimulator(printer)}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0369A1] px-3 py-2 text-xs font-semibold text-white hover:bg-[#075985] transition-colors cursor-pointer"
                  >
                    Usar na Simulação
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </article>
              );
            })}

            {/* Add Printer Slot on Bench */}
            <button
              type="button"
              onClick={onAddNew}
              className="flex min-h-[300px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#DFC6B2] bg-[#FAF0E6]/45 p-5 text-center text-[#7A6B60] transition-colors hover:border-[#0369A1] hover:bg-[#F0F9FF]/50 hover:text-[#0369A1] cursor-pointer"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-dashed border-current">
                <Plus className="h-5 w-5" />
              </div>
              <span className="text-xs font-bold">Adicionar Impressora</span>
              <span className="text-[11px] opacity-80">
                Escolher do catálogo (26 modelos) ou cadastrar manual
              </span>
            </button>
          </div>

          {/* Heavy workshop benchtop plank below the printers */}
          <div
            aria-hidden="true"
            className="h-4 w-full rounded-md bg-gradient-to-b from-[#D9B89B] via-[#C39977] to-[#A67A57] shadow-[0_8px_16px_rgba(92,53,26,0.2)] border-t border-[#ECD5C0]"
          />
        </section>
      )}
    </div>
  );
}
