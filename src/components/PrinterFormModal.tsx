import { useEffect, useMemo, useRef, useState, type ClipboardEvent } from 'react';
import {
  ClipboardPaste,
  ImagePlus,
  Link2,
  Loader2,
  Save,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import type { PrinterFormFactor, SavedPrinter } from '../types/calculator';
import type { PrinterWritePayload } from '../services/printersApi';
import {
  FORM_FACTOR_META,
  getPrinterVisualSrc,
  PRINTER_CATALOG,
  type CatalogPrinter,
} from '../utils/printerCatalog';
import { fetchImageFromLink } from '../utils/fileParser';
import { formatBRL } from '../utils/pricingEngine';

const FORM_FACTORS: PrinterFormFactor[] = ['bedslinger', 'corexy', 'cantilever', 'resin'];
const NOZZLE_OPTIONS = [0.2, 0.4, 0.6, 0.8, 0.05];

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Falha ao ler imagem'));
    reader.readAsDataURL(file);
  });
}

interface PrinterFormModalProps {
  open: boolean;
  editing: SavedPrinter | null;
  kwhPrice: number;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (payload: PrinterWritePayload, editingId?: number) => void;
}

export function PrinterFormModal({
  open,
  editing,
  kwhPrice,
  isSaving,
  onClose,
  onSubmit,
}: PrinterFormModalProps) {
  const imageInputRef = useRef<HTMLInputElement>(null);

  const [catalogSearch, setCatalogSearch] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [fetchingLink, setFetchingLink] = useState(false);

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [formFactor, setFormFactor] = useState<PrinterFormFactor>('bedslinger');
  const [imageUrl, setImageUrl] = useState('');
  const [powerWatts, setPowerWatts] = useState(130);
  const [purchasePrice, setPurchasePrice] = useState(3000);
  const [lifespanHours, setLifespanHours] = useState(3500);
  const [maintenancePerHour, setMaintenancePerHour] = useState(0.25);
  const [buildVolumeX, setBuildVolumeX] = useState(256);
  const [buildVolumeY, setBuildVolumeY] = useState(256);
  const [buildVolumeZ, setBuildVolumeZ] = useState(256);
  const [nozzleMm, setNozzleMm] = useState(0.4);
  const [isDefault, setIsDefault] = useState(false);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    setCatalogSearch('');
    setLinkUrl('');
    if (editing) {
      setName(editing.name);
      setBrand(editing.brand);
      setModel(editing.model);
      setFormFactor(editing.formFactor);
      setImageUrl(editing.imageUrl);
      setPowerWatts(editing.powerWatts);
      setPurchasePrice(editing.purchasePrice);
      setLifespanHours(editing.lifespanHours);
      setMaintenancePerHour(editing.maintenancePerHour);
      setBuildVolumeX(editing.buildVolumeX);
      setBuildVolumeY(editing.buildVolumeY);
      setBuildVolumeZ(editing.buildVolumeZ);
      setNozzleMm(editing.nozzleMm);
      setIsDefault(editing.isDefault);
      setNotes(editing.notes);
    } else {
      setName('');
      setBrand('');
      setModel('');
      setFormFactor('bedslinger');
      setImageUrl('');
      setPowerWatts(130);
      setPurchasePrice(3000);
      setLifespanHours(3500);
      setMaintenancePerHour(0.25);
      setBuildVolumeX(256);
      setBuildVolumeY(256);
      setBuildVolumeZ(256);
      setNozzleMm(0.4);
      setIsDefault(false);
      setNotes('');
    }
  }, [open, editing]);

  const catalogMatches = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return PRINTER_CATALOG.slice(0, 8);
    return PRINTER_CATALOG.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.model.toLowerCase().includes(q) ||
        FORM_FACTOR_META[p.formFactor].label.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [catalogSearch]);

  if (!open) return null;

  const applyCatalogPrinter = (item: CatalogPrinter) => {
    setName(item.name);
    setBrand(item.brand);
    setModel(item.model);
    setFormFactor(item.formFactor);
    setPowerWatts(item.powerWatts);
    setPurchasePrice(item.purchasePrice);
    setLifespanHours(item.lifespanHours);
    setMaintenancePerHour(item.maintenancePerHour);
    setBuildVolumeX(item.buildVolumeX);
    setBuildVolumeY(item.buildVolumeY);
    setBuildVolumeZ(item.buildVolumeZ);
    setNozzleMm(item.nozzleMm);
    setNotes(item.highlight);
  };

  const handlePullLink = async () => {
    if (!linkUrl.trim()) return;
    setFetchingLink(true);
    try {
      const meta = await fetchImageFromLink(linkUrl);
      if (meta.imageUrl) setImageUrl(meta.imageUrl);
      if (meta.title && !name.trim()) setName(meta.title.slice(0, 48));
    } finally {
      setFetchingLink(false);
    }
  };

  const handlePasteEvent = async (e: ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) setImageUrl(await readFileAsDataUrl(file));
        return;
      }
    }
  };

  const handlePasteBtn = async () => {
    try {
      if (navigator.clipboard && 'read' in navigator.clipboard) {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const imgType = item.types.find((t) => t.startsWith('image/'));
          if (imgType) {
            const blob = await item.getType(imgType);
            setImageUrl(await readFileAsDataUrl(blob));
            return;
          }
        }
      }
    } catch {
      // ignore permission denial
    }
  };

  const depPerHour = purchasePrice / Math.max(100, lifespanHours) + maintenancePerHour;
  const energyPerHour = (powerWatts / 1000) * kwhPrice;
  const totalHourCost = depPerHour + energyPerHour;
  const previewSrc = getPrinterVisualSrc(imageUrl, formFactor);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(
      {
        name: name.trim() || 'Impressora 3D',
        brand: brand.trim(),
        model: model.trim(),
        formFactor,
        imageUrl,
        powerWatts: Math.max(10, powerWatts),
        purchasePrice: Math.max(0, purchasePrice),
        lifespanHours: Math.max(100, lifespanHours),
        maintenancePerHour: Math.max(0, maintenancePerHour),
        buildVolumeX: Math.max(50, buildVolumeX),
        buildVolumeY: Math.max(50, buildVolumeY),
        buildVolumeZ: Math.max(50, buildVolumeZ),
        nozzleMm: nozzleMm || 0.4,
        isDefault,
        notes: notes.trim(),
      },
      editing?.id
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1E242B]/55 p-4 backdrop-blur-xs"
      onPaste={(e) => void handlePasteEvent(e)}
    >
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-label={editing ? 'Editar impressora' : 'Cadastrar nova impressora'}
        className="w-full max-w-2xl rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] shadow-2xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EFE0D2] bg-[#FAF0E6]/85 px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-[#1E242B]">
              {editing ? `Editar — ${editing.name}` : 'Adicionar Impressora à Bancada'}
            </h2>
            <p className="text-xs text-[#6B5E54]">
              Puxe os dados reais do catálogo (26 modelos) ou configure manualmente
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg p-1.5 text-[#6B5E54] hover:bg-[#EFE0D2] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[78vh] overflow-y-auto p-5 space-y-4">
          {/* Smart Built-in Catalog Search */}
          <div className="rounded-xl border border-[#BAE6FD] bg-[#F0F9FF]/80 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0C4A6E]">
                <Sparkles className="h-3.5 w-3.5 text-[#0369A1]" />
                Puxar dados do Catálogo ({PRINTER_CATALOG.length} modelos)
              </span>
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="search"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Ex: Bambu A1, K1C, Saturn..."
                  className="w-full rounded-lg border border-[#BAE6FD] bg-white py-1 pl-8 pr-2.5 text-xs text-[#1E242B] focus:border-[#0369A1] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {catalogMatches.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => applyCatalogPrinter(item)}
                  className="rounded-lg border border-[#BAE6FD] bg-white px-2.5 py-1.5 text-left transition-colors hover:border-[#0369A1] hover:bg-[#E0F2FE]/60 cursor-pointer"
                >
                  <p className="text-[11px] font-bold text-[#1E242B] truncate">{item.name}</p>
                  <p className="font-mono text-[10px] text-[#0369A1] tabular-nums">
                    {item.powerWatts}W • {item.buildVolumeX}×{item.buildVolumeY}mm
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Visual Preview + Identity + Photo Override */}
          <div className="flex flex-col sm:flex-row gap-4 rounded-xl border border-[#E8D7C8] bg-[#FAF0E6]/60 p-3.5">
            <div className="flex sm:flex-col items-center gap-2 shrink-0">
              <div
                onClick={() => imageInputRef.current?.click()}
                title="Clique para enviar foto real ou pressione Ctrl+V"
                className="group relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-xl border border-[#DFC6B2] bg-[#FFFDFB] cursor-pointer"
              >
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) setImageUrl(await readFileAsDataUrl(f));
                    e.target.value = '';
                  }}
                />
                <img
                  src={previewSrc}
                  alt={name || 'Prévia da impressora'}
                  className={`h-full w-full ${
                    imageUrl ? 'object-cover' : 'object-contain p-1.5 bp-illustration'
                  }`}
                />
                {imageUrl && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setImageUrl('');
                    }}
                    title="Voltar para ilustração padrão"
                    className="absolute right-1 top-1 rounded-full bg-[#1E242B]/80 p-0.5 text-white hover:bg-[#DC2626] cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-md border border-[#E4D0BF] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#5C5550] hover:border-[#0369A1] hover:text-[#0369A1] cursor-pointer"
                >
                  <ImagePlus className="h-2.5 w-2.5" />
                  Foto
                </button>
                <button
                  type="button"
                  onClick={() => void handlePasteBtn()}
                  className="inline-flex items-center gap-1 rounded-md border border-[#E4D0BF] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#5C5550] hover:border-[#0369A1] hover:text-[#0369A1] cursor-pointer"
                >
                  <ClipboardPaste className="h-2.5 w-2.5" />
                  Colar
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5C5550]">
                    Nome / Apelido na Bancada *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Bambu Lab A1 #01"
                    className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-3 py-1.5 text-sm text-[#1E242B] focus:border-[#0369A1] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5C5550]">
                    Formato (Ilustração)
                  </label>
                  <select
                    value={formFactor}
                    onChange={(e) => setFormFactor(e.target.value as PrinterFormFactor)}
                    className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-2.5 py-1.5 text-xs font-semibold text-[#1E242B] focus:border-[#0369A1] focus:outline-none cursor-pointer"
                  >
                    {FORM_FACTORS.map((ff) => (
                      <option key={ff} value={ff}>
                        {FORM_FACTOR_META[ff].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Optional Link to pull photo */}
              <div className="flex gap-1.5">
                <div className="relative flex-1">
                  <Link2 className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7A6B60]" />
                  <input
                    type="url"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="Opcional: colar link do fabricante/loja para puxar foto"
                    className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] py-1.5 pl-8 pr-2.5 text-xs text-[#1E242B] focus:border-[#0369A1] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={fetchingLink}
                  onClick={() => void handlePullLink()}
                  className="rounded-lg border border-[#0369A1] bg-[#F0F9FF] px-2.5 py-1.5 text-[11px] font-semibold text-[#0369A1] hover:bg-[#E0F2FE] cursor-pointer"
                >
                  {fetchingLink ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Puxar Foto'}
                </button>
              </div>
            </div>
          </div>

          {/* Automatic Depreciation & Energy Calculator */}
          <div className="rounded-xl border border-[#86EFAC] bg-[#F0FDF4]/70 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#14532D]">
                Cálculo Automático de Custo por Hora
              </span>
              <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                <span className="text-[#5C5550]">
                  Desgaste: <strong className="text-[#0F172A]">{formatBRL(depPerHour)}/h</strong>
                </span>
                <span className="text-[#5C5550]">
                  Energia: <strong className="text-[#0F172A]">{formatBRL(energyPerHour)}/h</strong>
                </span>
                <span className="rounded-md bg-[#16A34A] px-2 py-0.5 font-bold text-white">
                  Total: {formatBRL(totalHourCost)}/h
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#3B332E]">
                  Consumo Médio (W)
                </label>
                <input
                  type="number"
                  min={10}
                  step={5}
                  value={powerWatts}
                  onChange={(e) => setPowerWatts(Math.max(10, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-[#1E242B] tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#3B332E]">
                  Valor Pago (R$)
                </label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-[#1E242B] tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#3B332E]">
                  Vida Útil (horas)
                </label>
                <input
                  type="number"
                  min={100}
                  step={500}
                  value={lifespanHours}
                  onChange={(e) => setLifespanHours(Math.max(100, Number(e.target.value) || 1000))}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-[#1E242B] tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#3B332E]">
                  Manutenção (R$/h)
                </label>
                <input
                  type="number"
                  min={0}
                  step={0.05}
                  value={maintenancePerHour}
                  onChange={(e) =>
                    setMaintenancePerHour(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-[#1E242B] tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Build Volume + Nozzle + Default toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-6">
              <label className="mb-1 block text-xs font-medium text-[#5C5550]">
                Volume de Impressão (X × Y × Z mm)
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                <input
                  type="number"
                  min={50}
                  value={buildVolumeX}
                  onChange={(e) => setBuildVolumeX(Math.max(50, Number(e.target.value) || 50))}
                  aria-label="Volume X mm"
                  className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-2 py-1.5 font-mono text-xs font-semibold text-center tabular-nums"
                />
                <input
                  type="number"
                  min={50}
                  value={buildVolumeY}
                  onChange={(e) => setBuildVolumeY(Math.max(50, Number(e.target.value) || 50))}
                  aria-label="Volume Y mm"
                  className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-2 py-1.5 font-mono text-xs font-semibold text-center tabular-nums"
                />
                <input
                  type="number"
                  min={50}
                  value={buildVolumeZ}
                  onChange={(e) => setBuildVolumeZ(Math.max(50, Number(e.target.value) || 50))}
                  aria-label="Volume Z mm"
                  className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-2 py-1.5 font-mono text-xs font-semibold text-center tabular-nums"
                />
              </div>
            </div>

            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-medium text-[#5C5550]">
                Bico / Camada (mm)
              </label>
              <select
                value={nozzleMm}
                onChange={(e) => setNozzleMm(Number(e.target.value))}
                className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-2.5 py-1.5 font-mono text-xs font-semibold text-[#1E242B] cursor-pointer"
              >
                {NOZZLE_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n === 0.05 ? '0.05mm (Resina)' : `${n}mm`}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label className="flex items-center gap-2 rounded-lg border border-[#E4D0BF] bg-[#FAF0E6]/75 px-3 py-1.5 text-xs font-semibold text-[#3B332E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                />
                <Star className="h-3.5 w-3.5 text-[#D97706]" />
                Padrão
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C5550]">
              Observações (opcional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Placa texturizada PEI, uso principal para PETG..."
              className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-3 py-1.5 text-xs text-[#1E242B] focus:border-[#0369A1] focus:outline-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-[#EFE0D2] bg-[#FAF0E6]/65 px-5 py-3">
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
            {isSaving ? 'Salvando...' : editing ? 'Salvar Alterações' : 'Colocar na Bancada'}
          </button>
        </div>
      </form>
    </div>
  );
}
