import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Disc,
  Minus,
  Pencil,
  Plus,
  RotateCw,
  Scale,
  Search,
  SlidersHorizontal,
  Trash2,
  Wallet,
} from 'lucide-react';
import type {
  FilamentMaterial,
  FilamentsSummary,
  SavedFilament,
} from '../types/calculator';
import { formatBRL } from '../utils/pricingEngine';
import { SpoolSvg } from './SpoolSvg';

interface ShelfGroup {
  id: string;
  title: string;
  subtitle: string;
  materials: FilamentMaterial[];
  defaultMaterial: FilamentMaterial;
}

const SHELF_GROUPS: ShelfGroup[] = [
  {
    id: 'pla',
    title: 'Prateleira PLA & PLA+',
    subtitle: 'Uso geral, decoração, miniaturas e protótipos',
    materials: ['PLA', 'PLA+'],
    defaultMaterial: 'PLA+',
  },
  {
    id: 'petg',
    title: 'Prateleira PETG',
    subtitle: 'Peças funcionais, resistência química e externa',
    materials: ['PETG'],
    defaultMaterial: 'PETG',
  },
  {
    id: 'abs-asa',
    title: 'Prateleira ABS & ASA',
    subtitle: 'Engenharia, resistência térmica e UV',
    materials: ['ABS', 'ASA'],
    defaultMaterial: 'ABS',
  },
  {
    id: 'tpu',
    title: 'Prateleira TPU (Flexível)',
    subtitle: 'Capas, vedações e peças absorvedoras de impacto',
    materials: ['TPU'],
    defaultMaterial: 'TPU',
  },
  {
    id: 'resina',
    title: 'Prateleira Resina',
    subtitle: 'Alta definição SLA / LCD',
    materials: ['Resina'],
    defaultMaterial: 'Resina',
  },
];

interface FilamentsShelfViewProps {
  filaments: SavedFilament[];
  summary: FilamentsSummary;
  loading: boolean;
  onAddNew: (defaultMaterial?: FilamentMaterial) => void;
  onEdit: (filament: SavedFilament) => void;
  onDelete: (id: number) => void;
  onAdjustStock: (
    id: number,
    opts: { deltaGrams?: number; setRemainingGrams?: number }
  ) => void;
  onUseInSimulator: (filament: SavedFilament, mode: 'replace' | 'add') => void;
}

export function FilamentsShelfView({
  filaments,
  summary,
  loading,
  onAddNew,
  onEdit,
  onDelete,
  onAdjustStock,
  onUseInSimulator,
}: FilamentsShelfViewProps) {
  const [search, setSearch] = useState('');
  const [materialFilter, setMaterialFilter] = useState<string>('todos');
  const [adjustingId, setAdjustingId] = useState<number | null>(null);
  const [customGrams, setCustomGrams] = useState<number>(100);

  const filtered = useMemo(() => {
    return filaments.filter((f) => {
      if (materialFilter !== 'todos' && f.material !== materialFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          f.name.toLowerCase().includes(q) ||
          f.brand.toLowerCase().includes(q) ||
          f.material.toLowerCase().includes(q) ||
          f.finish.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [filaments, search, materialFilter]);

  const populatedShelves = useMemo(() => {
    return SHELF_GROUPS.map((group) => ({
      ...group,
      spools: filtered.filter((f) => group.materials.includes(f.material)),
    })).filter((g) => {
      if (materialFilter !== 'todos') {
        return g.materials.includes(materialFilter as FilamentMaterial);
      }
      if (search.trim()) {
        return g.spools.length > 0;
      }
      // Show shelves that have spools, plus always keep PLA and PETG visible if completely empty
      return g.spools.length > 0 || (filaments.length === 0 && g.id === 'pla');
    });
  }, [filtered, materialFilter, search, filaments.length]);

  return (
    <div className="space-y-5">
      {/* Header Banner with subtle Nano Banana spool watermark */}
      <div className="relative overflow-hidden rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] p-5 shadow-xs">
        <img
          src="/illustrations/filament-spool.jpg"
          alt=""
          aria-hidden="true"
          className="bp-illustration absolute -right-4 -bottom-6 h-44 w-44 object-contain opacity-[0.12]"
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-[#1E242B]">
              Estante de Filamentos
            </h1>
            <p className="text-xs text-[#6B5E54]">
              Escolha um rolo da sua prateleira para enviar direto à Simulação de Preços ou ajuste o estoque restante
            </p>
          </div>
          <button
            type="button"
            onClick={() => onAddNew('PLA+')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0369A1] px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#075985] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Novo Filamento
          </button>
        </div>

        {/* KPI Strip */}
        <div className="relative z-10 mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-[#E8D7C8] bg-[#FAF0E6]/75 px-3.5 py-2.5">
            <div className="flex items-center justify-between text-[11px] text-[#6B5E54]">
              <span>Rolos na Estante</span>
              <Disc className="h-3.5 w-3.5 text-[#0369A1]" />
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-[#1E242B] tabular-nums">
              {summary.totalSpools}
            </p>
          </div>

          <div className="rounded-xl border border-[#BAE6FD] bg-[#F0F9FF]/80 px-3.5 py-2.5">
            <div className="flex items-center justify-between text-[11px] text-[#0C4A6E]">
              <span>Estoque Total</span>
              <Scale className="h-3.5 w-3.5 text-[#0369A1]" />
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-[#0369A1] tabular-nums">
              {(summary.totalRemainingGrams / 1000).toFixed(2)} kg
            </p>
          </div>

          <div className="rounded-xl border border-[#86EFAC] bg-[#F0FDF4]/85 px-3.5 py-2.5">
            <div className="flex items-center justify-between text-[11px] text-[#14532D]">
              <span>Valor em Estoque</span>
              <Wallet className="h-3.5 w-3.5 text-[#16A34A]" />
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-[#15803D] tabular-nums">
              {formatBRL(summary.totalStockValue)}
            </p>
          </div>

          <div
            className={`rounded-xl border px-3.5 py-2.5 ${
              summary.lowStockCount > 0
                ? 'border-[#FCD34D] bg-[#FFFBEB]'
                : 'border-[#E8D7C8] bg-[#FAF0E6]/75'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] text-[#6B5E54]">
              <span>Estoque Baixo (≤ 200g)</span>
              <AlertTriangle
                className={`h-3.5 w-3.5 ${
                  summary.lowStockCount > 0 ? 'text-[#D97706]' : 'text-[#9B8C80]'
                }`}
              />
            </div>
            <p
              className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                summary.lowStockCount > 0 ? 'text-[#B45309]' : 'text-[#1E242B]'
              }`}
            >
              {summary.lowStockCount}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] p-3.5 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A6B60]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por cor, marca, material ou acabamento..."
            className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] py-2 pl-9 pr-3 text-xs text-[#1E242B] placeholder:text-[#A39285] focus:border-[#0369A1] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['todos', 'PLA', 'PLA+', 'PETG', 'ABS', 'ASA', 'TPU', 'Resina'] as const).map(
            (mat) => (
              <button
                key={mat}
                type="button"
                onClick={() => setMaterialFilter(mat)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  materialFilter === mat
                    ? 'border-[#0369A1] bg-[#0369A1] text-white'
                    : 'border-[#E4D0BF] bg-[#FAF0E6]/75 text-[#5C5550] hover:border-[#D99B7B]'
                }`}
              >
                {mat === 'todos' ? 'Todas as Prateleiras' : mat}
              </button>
            )
          )}
        </div>
      </div>

      {/* Grouped Material Shelves */}
      {loading ? (
        <div className="rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] p-10 text-center text-xs text-[#6B5E54]">
          Carregando estante de filamentos...
        </div>
      ) : populatedShelves.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DFC6B2] bg-[#FFFBF6] p-12 text-center">
          <p className="text-sm font-bold text-[#1E242B]">
            Nenhum filamento encontrado nessa busca
          </p>
          <p className="mt-1 text-xs text-[#6B5E54]">
            Limpe o filtro ou cadastre um novo rolo na sua estante.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {populatedShelves.map((shelf) => {
            const shelfGrams = shelf.spools.reduce((s, f) => s + f.remainingGrams, 0);

            return (
              <section
                key={shelf.id}
                className="rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6]/90 pt-4 px-4 pb-5 shadow-xs"
              >
                {/* Shelf Label Header */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-lg border border-[#D9B89E] bg-[#F4E3D4] px-2.5 py-1 font-mono text-xs font-bold text-[#6E3B1D]">
                      {shelf.materials.join(' / ')}
                    </span>
                    <div>
                      <h2 className="text-sm font-bold text-[#1E242B]">{shelf.title}</h2>
                      <p className="text-[11px] text-[#6B5E54]">{shelf.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-mono text-[11px] text-[#6B5E54] tabular-nums">
                      {shelf.spools.length} {shelf.spools.length === 1 ? 'rolo' : 'rolos'} •{' '}
                      <strong className="text-[#1E242B]">{shelfGrams.toFixed(0)}g</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => onAddNew(shelf.defaultMaterial)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E4D0BF] bg-[#FAF0E6] px-2.5 py-1 text-[11px] font-semibold text-[#5C5550] hover:border-[#0369A1] hover:text-[#0369A1] cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      Adicionar {shelf.defaultMaterial}
                    </button>
                  </div>
                </div>

                {/* Spools sitting on the Shelf Plank */}
                <div className="relative">
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 pb-3">
                    {shelf.spools.map((spool) => {
                      const fillPct =
                        spool.spoolWeightGrams > 0
                          ? Math.min(100, (spool.remainingGrams / spool.spoolWeightGrams) * 100)
                          : 0;
                      const isLow = spool.remainingGrams <= 200;
                      const isAdjusting = adjustingId === spool.id;

                      return (
                        <article
                          key={spool.id}
                          className="group relative flex flex-col justify-between rounded-2xl border border-[#E4D0BF] bg-[#FFFDFB] p-3.5 shadow-[0_4px_10px_rgba(120,72,44,0.08)] transition-all duration-200 hover:-translate-y-1 hover:border-[#0369A1] hover:shadow-[0_10px_20px_rgba(3,105,161,0.12)]"
                        >
                          {/* Top tiny controls */}
                          <div className="flex items-start justify-between gap-1">
                            <span
                              className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                                isLow
                                  ? 'border-[#FCD34D] bg-[#FFFBEB] text-[#B45309]'
                                  : 'border-[#E8D7C8] bg-[#FAF0E6] text-[#5C5550]'
                              }`}
                            >
                              {spool.material} • {spool.finish}
                            </span>

                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => onEdit(spool)}
                                title="Editar filamento"
                                className="rounded-md p-1 text-[#7A6B60] hover:bg-[#FAF0E6] hover:text-[#0369A1] cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDelete(spool.id)}
                                title="Excluir filamento"
                                className="rounded-md p-1 text-[#9B8C80] hover:bg-[#FEE2E2] hover:text-[#DC2626] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Spool SVG Hero */}
                          <div className="my-2.5 flex flex-col items-center">
                            <SpoolSvg
                              colorHex={spool.colorHex}
                              material={spool.material}
                              finish={spool.finish}
                              fillPct={fillPct}
                              size={92}
                              className="transition-transform duration-300 group-hover:scale-105"
                            />
                            <h3 className="mt-2 text-center text-sm font-bold text-[#1E242B] leading-tight">
                              {spool.name}
                            </h3>
                            <p className="text-[11px] text-[#6B5E54]">
                              {spool.brand || 'Marca não informada'}
                            </p>
                          </div>

                          {/* Price & Stock Bar */}
                          <div className="rounded-xl border border-[#EFE0D2] bg-[#FAF0E6]/65 p-2.5 space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-mono font-bold text-[#0369A1] tabular-nums">
                                {formatBRL(spool.pricePerKg)}/kg
                              </span>
                              <span
                                className={`font-mono text-xs font-bold tabular-nums ${
                                  isLow ? 'text-[#B45309]' : 'text-[#1E242B]'
                                }`}
                              >
                                {spool.remainingGrams.toFixed(0)}g{' '}
                                <span className="font-normal text-[#7A6B60]">
                                  / {spool.spoolWeightGrams}g
                                </span>
                              </span>
                            </div>

                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E8D7C8]">
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                  width: `${fillPct}%`,
                                  backgroundColor: isLow ? '#D97706' : spool.colorHex,
                                }}
                              />
                            </div>
                          </div>

                          {/* Stock Quick Adjustment Panel (toggled) */}
                          {isAdjusting && (
                            <div className="mt-2 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] p-2.5 space-y-2 text-[11px]">
                              <div className="flex items-center justify-between font-semibold text-[#0C4A6E]">
                                <span>Ajuste / Baixa Manual (g)</span>
                                <button
                                  type="button"
                                  onClick={() => setAdjustingId(null)}
                                  className="text-[10px] underline cursor-pointer"
                                >
                                  Fechar
                                </button>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min={1}
                                  step={10}
                                  value={customGrams}
                                  onChange={(e) =>
                                    setCustomGrams(Math.max(1, Number(e.target.value) || 0))
                                  }
                                  className="w-20 rounded border border-[#CBD5E1] bg-white px-2 py-1 font-mono text-xs font-bold text-[#1E242B]"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    onAdjustStock(spool.id, { deltaGrams: -customGrams })
                                  }
                                  className="flex-1 inline-flex items-center justify-center gap-1 rounded bg-[#D97706] px-2 py-1 font-semibold text-white hover:bg-[#B45309] cursor-pointer"
                                >
                                  <Minus className="h-3 w-3" />
                                  Baixar
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onAdjustStock(spool.id, { deltaGrams: customGrams })
                                  }
                                  className="flex-1 inline-flex items-center justify-center gap-1 rounded bg-[#16A34A] px-2 py-1 font-semibold text-white hover:bg-[#15803D] cursor-pointer"
                                >
                                  <Plus className="h-3 w-3" />
                                  Somar
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  onAdjustStock(spool.id, {
                                    setRemainingGrams: spool.spoolWeightGrams,
                                  })
                                }
                                className="flex w-full items-center justify-center gap-1 rounded border border-[#7DD3FC] bg-white py-1 font-semibold text-[#0369A1] hover:bg-[#E0F2FE] cursor-pointer"
                              >
                                <RotateCw className="h-3 w-3" />
                                Rolo novo cheio ({spool.spoolWeightGrams}g)
                              </button>
                            </div>
                          )}

                          {/* Primary Shelf Actions */}
                          <div className="mt-2.5 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onUseInSimulator(spool, 'replace')}
                              className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#0369A1] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#075985] transition-colors cursor-pointer"
                            >
                              Usar
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onUseInSimulator(spool, 'add')}
                              title="Adicionar como cor extra (AMS / Multicolor) na simulação"
                              className="rounded-lg border border-[#E4D0BF] bg-[#FAF0E6] px-2 py-1.5 text-[11px] font-semibold text-[#4A3F38] hover:border-[#0369A1] hover:text-[#0369A1] cursor-pointer"
                            >
                              + AMS
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setAdjustingId(isAdjusting ? null : spool.id)
                              }
                              title="Ajustar / dar baixa manual no estoque"
                              className={`rounded-lg border p-1.5 transition-colors cursor-pointer ${
                                isAdjusting
                                  ? 'border-[#0369A1] bg-[#E0F2FE] text-[#0369A1]'
                                  : 'border-[#E4D0BF] bg-[#FFFDFB] text-[#6B5E54] hover:border-[#0369A1] hover:text-[#0369A1]'
                              }`}
                            >
                              <SlidersHorizontal className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </article>
                      );
                    })}

                    {/* Empty "+ Novo Rolo" slot sitting on the shelf */}
                    <button
                      type="button"
                      onClick={() => onAddNew(shelf.defaultMaterial)}
                      className="flex min-h-[235px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#DFC6B2] bg-[#FAF0E6]/45 p-4 text-center text-[#7A6B60] transition-colors hover:border-[#0369A1] hover:bg-[#F0F9FF]/50 hover:text-[#0369A1] cursor-pointer"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-dashed border-current">
                        <Plus className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-bold">
                        Novo rolo {shelf.defaultMaterial}
                      </span>
                      <span className="text-[11px] opacity-80">
                        Colocar nesta prateleira
                      </span>
                    </button>
                  </div>

                  {/* Tactile wooden shelf plank below the spools */}
                  <div
                    aria-hidden="true"
                    className="h-3.5 w-full rounded-md bg-gradient-to-b from-[#DFC1A7] via-[#CFA989] to-[#B68B67] shadow-[0_6px_12px_rgba(92,53,26,0.18)] border-t border-[#EED9C4]"
                  />
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
