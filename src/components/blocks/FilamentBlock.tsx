import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Disc,
  Layers,
  PackagePlus,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  CalculationResult,
  ExtraCostItem,
  FilamentEntry,
  FilamentMaterial,
  QuoteState,
  SavedFilament,
} from '../../types/calculator';
import {
  formatBRL,
  MATERIAL_DEFAULT_PRICES,
  MATERIAL_DENSITIES,
} from '../../utils/pricingEngine';
import { ProcessBlock } from '../ProcessBlock';
import { SpoolSvg } from '../SpoolSvg';
import { ToggleSwitch } from '../ToggleSwitch';

const MATERIALS: FilamentMaterial[] = ['PLA', 'PLA+', 'PETG', 'ABS', 'ASA', 'TPU', 'Resina'];

const COLOR_SWATCHES = [
  { name: 'Preto', hex: '#1E293B' },
  { name: 'Branco', hex: '#E2E8F0' },
  { name: 'Azul', hex: '#0369A1' },
  { name: 'Cinza', hex: '#64748B' },
  { name: 'Vermelho', hex: '#DC2626' },
  { name: 'Verde', hex: '#16A34A' },
  { name: 'Laranja', hex: '#EA580C' },
];

interface FilamentBlockProps {
  state: QuoteState;
  result: CalculationResult;
  savedFilaments: SavedFilament[];
  onChange: (patch: Partial<QuoteState>) => void;
  onOpenShelf: () => void;
}

export function FilamentBlock({
  state,
  result,
  savedFilaments,
  onChange,
  onOpenShelf,
}: FilamentBlockProps) {
  const [activeRowIndex, setActiveRowIndex] = useState(0);

  const safeActiveIdx = Math.min(activeRowIndex, Math.max(0, state.filaments.length - 1));

  const updateFilament = (id: string, patch: Partial<FilamentEntry>) => {
    onChange({
      filaments: state.filaments.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    });
  };

  const applySavedSpoolToActiveRow = (spool: SavedFilament) => {
    const target = state.filaments[safeActiveIdx];
    if (!target) return;
    updateFilament(target.id, {
      savedFilamentId: spool.id,
      brand: spool.brand,
      material: spool.material,
      colorName: spool.name,
      colorHex: spool.colorHex,
      pricePerKg: spool.pricePerKg,
      density: spool.density,
    });
  };

  const addFilament = (fromSpool?: SavedFilament) => {
    const swatch = COLOR_SWATCHES[state.filaments.length % COLOR_SWATCHES.length];
    const nextEntry: FilamentEntry = fromSpool
      ? {
          id: `fil-${Date.now()}`,
          savedFilamentId: fromSpool.id,
          brand: fromSpool.brand,
          material: fromSpool.material,
          colorName: fromSpool.name,
          colorHex: fromSpool.colorHex,
          pricePerKg: fromSpool.pricePerKg,
          weightGrams: 20,
          density: fromSpool.density,
        }
      : {
          id: `fil-${Date.now()}`,
          material: 'PLA',
          colorName: swatch.name,
          colorHex: swatch.hex,
          pricePerKg: 115,
          weightGrams: 20,
          density: MATERIAL_DENSITIES.PLA,
        };

    const nextList = [...state.filaments, nextEntry];
    onChange({ filaments: nextList });
    setActiveRowIndex(nextList.length - 1);
  };

  const removeFilament = (id: string) => {
    if (state.filaments.length <= 1) return;
    onChange({ filaments: state.filaments.filter((f) => f.id !== id) });
    setActiveRowIndex(0);
  };

  const updateExtra = (id: string, patch: Partial<ExtraCostItem>) => {
    onChange({
      extras: state.extras.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  };

  const addExtra = () => {
    onChange({
      extras: [...state.extras, { id: `ext-${Date.now()}`, label: 'Ímã / Parafuso', cost: 2.5 }],
    });
  };

  const removeExtra = (id: string) => {
    onChange({ extras: state.extras.filter((e) => e.id !== id) });
  };

  const spoolBarPct = Math.min(100, result.spoolPercentUsed);

  return (
    <ProcessBlock
      step="02"
      title="Filamentos & Materiais"
      subtitle="Escolha um rolo da sua estante ou ajuste manualmente em tempo real"
      icon={<Disc className="h-4 w-4" />}
      illustrationSrc="/illustrations/filament-spool.jpg"
      illustrationAlt="Ilustração de rolo de filamento 3D"
      headerAction={
        <ToggleSwitch
          checked={state.extrasEnabled}
          onChange={(checked) => onChange({ extrasEnabled: checked })}
          label="Extras"
        />
      }
    >
      <div className="space-y-3">
        {/* Live material consumption bar */}
        <div className="rounded-xl border border-[#BAE6FD] bg-[#F0F9FF]/80 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3">
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#64748B]">
                  Peso Total
                </span>
                <span className="font-mono text-base font-bold text-[#0C4A6E] tabular-nums">
                  {result.totalWeightGrams.toFixed(1)} g
                </span>
              </div>
              <span className="h-7 w-px bg-[#BAE6FD]" />
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#64748B]">
                  Comprimento
                </span>
                <span className="font-mono text-sm font-semibold text-[#0369A1] tabular-nums">
                  {result.totalFilamentMeters.toFixed(1)} m
                </span>
              </div>
              <span className="h-7 w-px bg-[#BAE6FD]" />
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#64748B]">
                  Rolo (1kg)
                </span>
                <span className="font-mono text-sm font-semibold text-[#0369A1] tabular-nums">
                  {result.spoolPercentUsed.toFixed(1)}%
                </span>
              </div>
            </div>
            <div className="text-right">
              <span className="block text-[10px] uppercase tracking-wider text-[#64748B]">
                Custo Material
              </span>
              <span className="font-mono text-base font-bold text-[#0F172A] tabular-nums">
                {formatBRL(result.materialCost)}
              </span>
            </div>
          </div>

          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white border border-[#BAE6FD]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0369A1] to-[#0EA5E9] transition-all duration-300"
              style={{ width: `${spoolBarPct}%` }}
            />
          </div>
        </div>

        {/* Mini-Estante Interativa ligada diretamente aos filamentos salvos */}
        {savedFilaments.length > 0 && (
          <div className="rounded-xl border border-[#E4D0BF] bg-[#FAF0E6]/75 px-3 pt-2.5 pb-2">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#5C4030]">
                <Layers className="h-3.5 w-3.5 text-[#0369A1]" />
                Mini-Estante ({savedFilaments.length} rolos)
                {state.filaments.length > 1 && (
                  <span className="font-normal text-[#7A6B60]">
                    — aplicando na Cor {safeActiveIdx + 1}
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={onOpenShelf}
                className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#0369A1] hover:underline cursor-pointer"
              >
                Abrir Estante
                <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>

            <div className="flex items-stretch gap-2 overflow-x-auto pb-2">
              {savedFilaments.map((spool) => {
                const isSelected = state.filaments[safeActiveIdx]?.savedFilamentId === spool.id;
                const fillPct =
                  spool.spoolWeightGrams > 0
                    ? (spool.remainingGrams / spool.spoolWeightGrams) * 100
                    : 0;
                const isLow = spool.remainingGrams <= 200;

                return (
                  <button
                    key={spool.id}
                    type="button"
                    onClick={() => applySavedSpoolToActiveRow(spool)}
                    title={`${spool.name} (${spool.material}) — ${formatBRL(spool.pricePerKg)}/kg • ${spool.remainingGrams.toFixed(0)}g restantes`}
                    className={`group/mini flex shrink-0 items-center gap-2 rounded-xl border px-2 py-1.5 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#0369A1] bg-[#F0F9FF] ring-1 ring-[#7DD3FC] -translate-y-0.5 shadow-xs'
                        : 'border-[#E4D0BF] bg-[#FFFDFB] hover:border-[#0369A1] hover:-translate-y-0.5'
                    }`}
                  >
                    <SpoolSvg
                      colorHex={spool.colorHex}
                      material={spool.material}
                      finish={spool.finish}
                      fillPct={fillPct}
                      size={34}
                    />
                    <div className="min-w-0 pr-0.5">
                      <p className="max-w-[95px] truncate text-[11px] font-bold text-[#1E242B] leading-tight">
                        {spool.name}
                      </p>
                      <p className="font-mono text-[10px] text-[#0369A1] font-semibold tabular-nums">
                        {spool.material} • R${spool.pricePerKg.toFixed(0)}
                      </p>
                      <p
                        className={`font-mono text-[9px] tabular-nums ${
                          isLow ? 'text-[#B45309] font-bold' : 'text-[#6B5E54]'
                        }`}
                      >
                        {spool.remainingGrams.toFixed(0)}g rest.
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
            {/* Mini wooden shelf rail */}
            <div
              aria-hidden="true"
              className="h-1.5 w-full rounded-full bg-gradient-to-b from-[#DFC1A7] to-[#BC926E] opacity-85"
            />
          </div>
        )}

        {/* Filament rows */}
        <div className="space-y-2">
          {state.filaments.map((fil, idx) => {
            const linkedSpool = fil.savedFilamentId
              ? savedFilaments.find((s) => s.id === fil.savedFilamentId)
              : undefined;

            const neededGrams =
              state.multiPartEnabled && state.filaments.length === 1
                ? result.totalWeightGrams
                : fil.weightGrams * result.batchMultiplier;

            const lowForPrint =
              linkedSpool !== undefined && neededGrams > linkedSpool.remainingGrams;

            return (
              <div
                key={fil.id}
                onClick={() => setActiveRowIndex(idx)}
                className={`rounded-xl border p-2.5 transition-colors ${
                  idx === safeActiveIdx && state.filaments.length > 1
                    ? 'border-[#7DD3FC] bg-[#FFFDFB] ring-1 ring-[#E0F2FE]'
                    : 'border-[#E8D7C8] bg-[#FFFDFB]/95'
                }`}
              >
                <div className="grid grid-cols-12 items-end gap-2">
                  {/* Material */}
                  <div className="col-span-4 sm:col-span-4">
                    <label className="mb-1 flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-[#6B5E54]">
                      <span>{idx === 0 ? 'Material' : `Cor ${idx + 1}`}</span>
                      {linkedSpool && (
                        <span className="truncate max-w-[80px] rounded bg-[#E0F2FE] px-1 text-[9px] font-bold normal-case text-[#0369A1]">
                          {linkedSpool.name}
                        </span>
                      )}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-[#CBD5E1]"
                        style={{ backgroundColor: fil.colorHex }}
                      />
                      <select
                        value={fil.material}
                        onChange={(e) => {
                          const mat = e.target.value as FilamentMaterial;
                          updateFilament(fil.id, {
                            savedFilamentId: undefined,
                            material: mat,
                            density: MATERIAL_DENSITIES[mat],
                            pricePerKg: MATERIAL_DEFAULT_PRICES[mat],
                          });
                        }}
                        className="w-full rounded-lg border border-[#E4D0BF] bg-white px-2 py-1.5 text-xs font-semibold text-[#1E242B] focus:border-[#0369A1] focus:outline-none cursor-pointer"
                      >
                        {MATERIALS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Price per kg */}
                  <div className="col-span-4 sm:col-span-3">
                    <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-[#6B5E54]">
                      Preço / kg
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={5}
                      value={fil.pricePerKg}
                      onChange={(e) =>
                        updateFilament(fil.id, {
                          pricePerKg: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full rounded-lg border border-[#E4D0BF] bg-white px-2 py-1.5 font-mono text-xs font-semibold text-[#1E242B] tabular-nums focus:border-[#0369A1] focus:outline-none"
                    />
                  </div>

                  {/* Weight in grams */}
                  <div className="col-span-3 sm:col-span-4">
                    <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-[#6B5E54]">
                      {state.multiPartEnabled ? 'Proporção (g)' : 'Peso base (g)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      disabled={state.multiPartEnabled && state.filaments.length === 1}
                      value={
                        state.multiPartEnabled && state.filaments.length === 1
                          ? result.totalWeightGrams
                          : fil.weightGrams
                      }
                      onChange={(e) =>
                        updateFilament(fil.id, {
                          weightGrams: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full rounded-lg border border-[#E4D0BF] bg-white px-2 py-1.5 font-mono text-xs font-semibold text-[#1E242B] tabular-nums disabled:bg-[#F5EBE1] disabled:text-[#6B5E54] focus:border-[#0369A1] focus:outline-none"
                    />
                  </div>

                  {/* Remove button */}
                  <div className="col-span-1 flex justify-end pb-0.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFilament(fil.id);
                      }}
                      disabled={state.filaments.length <= 1}
                      aria-label="Remover filamento"
                      className="rounded-lg p-1.5 text-[#9B8C80] hover:bg-[#FEE2E2] hover:text-[#DC2626] disabled:opacity-25 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Stock warning if needed weight exceeds remaining grams on shelf */}
                {lowForPrint && linkedSpool && (
                  <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-[#FCD34D] bg-[#FFFBEB] px-2.5 py-1.5 text-[11px] text-[#92400E]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                    <span>
                      Estoque insuficiente em <strong>{linkedSpool.name}</strong>: precisa de{' '}
                      <strong className="font-mono">{neededGrams.toFixed(0)}g</strong>, restam{' '}
                      <strong className="font-mono">
                        {linkedSpool.remainingGrams.toFixed(0)}g
                      </strong>
                      .
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => addFilament()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#7DD3FC] bg-[#F0F9FF]/50 px-3 py-1.5 text-xs font-semibold text-[#0369A1] hover:bg-[#E0F2FE] transition-colors cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Adicionar filamento / cor (AMS / Multicolor)
        </button>

        {/* Extras toggle section */}
        {state.extrasEnabled && (
          <div className="rounded-xl border border-[#E8D7C8] bg-[#FAF0E6]/65 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3B332E]">
                <PackagePlus className="h-3.5 w-3.5 text-[#0369A1]" />
                Extras, Embalagem & Acessórios
              </span>
              <button
                type="button"
                onClick={addExtra}
                className="inline-flex items-center gap-1 rounded-md border border-[#E4D0BF] bg-white px-2 py-0.5 text-[11px] font-medium text-[#0369A1] hover:border-[#0369A1] cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                Item
              </button>
            </div>
            <div className="space-y-1.5">
              {state.extras.map((item) => (
                <div key={item.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={item.label}
                    onChange={(e) => updateExtra(item.id, { label: e.target.value })}
                    placeholder="Ex: Embalagem, ímã, cola..."
                    className="flex-1 rounded-lg border border-[#E4D0BF] bg-white px-2.5 py-1.5 text-xs text-[#1E242B] focus:border-[#0369A1] focus:outline-none"
                  />
                  <div className="relative w-28">
                    <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 font-mono text-[11px] text-[#6B5E54]">
                      R$
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={item.cost}
                      onChange={(e) =>
                        updateExtra(item.id, { cost: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-full rounded-lg border border-[#E4D0BF] bg-white py-1.5 pl-7 pr-2 font-mono text-xs font-semibold text-[#1E242B] tabular-nums focus:border-[#0369A1] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeExtra(item.id)}
                    aria-label="Remover extra"
                    className="rounded p-1 text-[#9B8C80] hover:bg-[#FEE2E2] hover:text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ProcessBlock>
  );
}
