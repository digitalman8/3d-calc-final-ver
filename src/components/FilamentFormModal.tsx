import { useEffect, useState } from 'react';
import { Save, X } from 'lucide-react';
import type {
  FilamentFinish,
  FilamentMaterial,
  SavedFilament,
} from '../types/calculator';
import type { FilamentWritePayload } from '../services/filamentsApi';
import {
  formatBRL,
  MATERIAL_DEFAULT_PRICES,
  MATERIAL_DENSITIES,
} from '../utils/pricingEngine';
import { SpoolSvg } from './SpoolSvg';

const MATERIALS: FilamentMaterial[] = ['PLA', 'PLA+', 'PETG', 'ABS', 'ASA', 'TPU', 'Resina'];
const FINISHES: FilamentFinish[] = [
  'Padrão',
  'Fosco',
  'Seda',
  'Brilhante',
  'Translúcido',
  'Metálico',
];

const COLOR_PRESETS = [
  { name: 'Preto Fosco', hex: '#1F242B' },
  { name: 'Branco Neve', hex: '#F3F4F6' },
  { name: 'Cinza Grafite', hex: '#4B5563' },
  { name: 'Azul Técnico', hex: '#0369A1' },
  { name: 'Azul Celeste', hex: '#38BDF8' },
  { name: 'Vermelho Rubi', hex: '#DC2626' },
  { name: 'Laranja Bambu', hex: '#EA580C' },
  { name: 'Amarelo Solar', hex: '#EAB308' },
  { name: 'Verde Militar', hex: '#3F6212' },
  { name: 'Verde Esmeralda', hex: '#16A34A' },
  { name: 'Roxo Galáxia', hex: '#7C3AED' },
  { name: 'Rosa Salmão', hex: '#F472B6' },
  { name: 'Cobre Seda', hex: '#C97B53' },
  { name: 'Ouro Seda', hex: '#CA8A04' },
  { name: 'Prata Metálico', hex: '#94A3B8' },
  { name: 'Madeira Natural', hex: '#A47551' },
];

interface FilamentFormModalProps {
  open: boolean;
  editing: SavedFilament | null;
  defaultMaterial?: FilamentMaterial;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (payload: FilamentWritePayload, editingId?: number) => void;
}

export function FilamentFormModal({
  open,
  editing,
  defaultMaterial = 'PLA',
  isSaving,
  onClose,
  onSubmit,
}: FilamentFormModalProps) {
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [material, setMaterial] = useState<FilamentMaterial>(defaultMaterial);
  const [colorHex, setColorHex] = useState('#1F242B');
  const [finish, setFinish] = useState<FilamentFinish>('Padrão');
  const [spoolWeightGrams, setSpoolWeightGrams] = useState(1000);
  const [remainingGrams, setRemainingGrams] = useState(1000);
  const [pricePerSpool, setPricePerSpool] = useState(120);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name);
      setBrand(editing.brand);
      setMaterial(editing.material);
      setColorHex(editing.colorHex);
      setFinish(editing.finish);
      setSpoolWeightGrams(editing.spoolWeightGrams);
      setRemainingGrams(editing.remainingGrams);
      setPricePerSpool(editing.pricePerSpool);
      setNotes(editing.notes);
    } else {
      setName('');
      setBrand('');
      setMaterial(defaultMaterial);
      setColorHex('#0369A1');
      setFinish('Padrão');
      setSpoolWeightGrams(1000);
      setRemainingGrams(1000);
      setPricePerSpool(MATERIAL_DEFAULT_PRICES[defaultMaterial] ?? 120);
      setNotes('');
    }
  }, [open, editing, defaultMaterial]);

  if (!open) return null;

  const computedPricePerKg =
    spoolWeightGrams > 0 ? (pricePerSpool / spoolWeightGrams) * 1000 : 0;
  const fillPct =
    spoolWeightGrams > 0 ? Math.min(100, (remainingGrams / spoolWeightGrams) * 100) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(
      {
        name: name.trim() || 'Novo Filamento',
        brand: brand.trim(),
        material,
        colorHex,
        finish,
        spoolWeightGrams: Math.max(50, spoolWeightGrams),
        remainingGrams: Math.max(0, remainingGrams),
        pricePerSpool: Math.max(0, pricePerSpool),
        density: MATERIAL_DENSITIES[material],
        notes: notes.trim(),
      },
      editing?.id
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1E242B]/55 p-4 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-label={editing ? 'Editar filamento' : 'Cadastrar novo filamento'}
        className="w-full max-w-xl rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] shadow-2xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#EFE0D2] bg-[#FAF0E6]/80 px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-[#1E242B]">
              {editing ? `Editar Rolo — ${editing.name}` : 'Adicionar Rolo à Estante'}
            </h2>
            <p className="text-xs text-[#6B5E54]">
              Configure cor, material, valor pago e estoque inicial em poucos segundos
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg p-1.5 text-[#6B5E54] hover:bg-[#EFE0D2] hover:text-[#1E242B] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Live Spool Preview + Color Swatches */}
          <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-[#E8D7C8] bg-[#FAF0E6]/65 p-3.5">
            <div className="flex flex-col items-center shrink-0">
              <SpoolSvg
                colorHex={colorHex}
                material={material}
                finish={finish}
                fillPct={fillPct}
                size={96}
              />
              <span className="mt-1 font-mono text-[11px] font-bold text-[#0369A1] tabular-nums">
                {formatBRL(computedPricePerKg)}/kg
              </span>
            </div>

            <div className="flex-1 w-full space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#3B332E]">Cor do Filamento</span>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#5C5550] cursor-pointer">
                  <span>{colorHex.toUpperCase()}</span>
                  <input
                    type="color"
                    value={colorHex}
                    onChange={(e) => setColorHex(e.target.value)}
                    aria-label="Seletor livre de cor"
                    className="h-6 w-7 cursor-pointer rounded border border-[#D9C2AF] bg-white p-0.5"
                  />
                </label>
              </div>
              <div className="grid grid-cols-8 gap-1.5">
                {COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.hex + preset.name}
                    type="button"
                    title={preset.name}
                    onClick={() => {
                      setColorHex(preset.hex);
                      if (!name.trim()) setName(preset.name);
                    }}
                    className={`h-6 w-full rounded-md border transition-transform hover:scale-110 cursor-pointer ${
                      colorHex.toLowerCase() === preset.hex.toLowerCase()
                        ? 'border-[#0369A1] ring-2 ring-[#BAE6FD]'
                        : 'border-[#D9C2AF]'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Core Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C5550]">
                Nome / Cor *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Preto Fosco, Azul Seda..."
                className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-3 py-2 text-sm text-[#1E242B] focus:border-[#0369A1] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C5550]">
                Marca (opcional)
              </label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Ex: 3D Lab, Voolt3D, Bambu..."
                className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-3 py-2 text-sm text-[#1E242B] focus:border-[#0369A1] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C5550]">
                Material
              </label>
              <select
                value={material}
                onChange={(e) => {
                  const mat = e.target.value as FilamentMaterial;
                  setMaterial(mat);
                  if (!editing) setPricePerSpool(MATERIAL_DEFAULT_PRICES[mat] ?? 120);
                }}
                className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-3 py-2 text-sm font-semibold text-[#1E242B] focus:border-[#0369A1] focus:outline-none cursor-pointer"
              >
                {MATERIALS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C5550]">
                Acabamento
              </label>
              <select
                value={finish}
                onChange={(e) => setFinish(e.target.value as FilamentFinish)}
                className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-3 py-2 text-sm text-[#1E242B] focus:border-[#0369A1] focus:outline-none cursor-pointer"
              >
                {FINISHES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Pricing & Stock Fields */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C5550]">
                Preço do Rolo (R$)
              </label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={pricePerSpool}
                onChange={(e) => setPricePerSpool(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-3 py-2 font-mono text-sm font-semibold text-[#1E242B] tabular-nums focus:border-[#0369A1] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C5550]">
                Peso do Rolo (g)
              </label>
              <input
                type="number"
                min={50}
                step={50}
                value={spoolWeightGrams}
                onChange={(e) => {
                  const nextW = Math.max(50, Number(e.target.value) || 1000);
                  setSpoolWeightGrams(nextW);
                  if (!editing) setRemainingGrams(nextW);
                }}
                className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-3 py-2 font-mono text-sm font-semibold text-[#1E242B] tabular-nums focus:border-[#0369A1] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#5C5550]">
                Restante Agora (g)
              </label>
              <input
                type="number"
                min={0}
                step={10}
                value={remainingGrams}
                onChange={(e) => setRemainingGrams(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-3 py-2 font-mono text-sm font-semibold text-[#1E242B] tabular-nums focus:border-[#0369A1] focus:outline-none"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5550]">
              Observação rápida (opcional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Temp. bico 210°C, seca antes de usar..."
              className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-3 py-1.5 text-xs text-[#1E242B] focus:border-[#0369A1] focus:outline-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-[#EFE0D2] bg-[#FAF0E6]/60 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E4D0BF] bg-[#FFFBF6] px-4 py-2 text-xs font-semibold text-[#5C5550] hover:text-[#1E242B] cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-4 py-2 text-xs font-bold text-white hover:bg-[#15803D] disabled:opacity-60 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {isSaving ? 'Salvando...' : editing ? 'Salvar Alterações' : 'Colocar na Estante'}
          </button>
        </div>
      </form>
    </div>
  );
}
