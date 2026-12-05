import { useRef, useState, type ClipboardEvent } from 'react';
import {
  CheckCircle2,
  ClipboardPaste,
  FileUp,
  ImagePlus,
  Layers,
  Link2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { PartItem, QuoteState } from '../../types/calculator';
import {
  DEMO_MODEL_PRESETS,
  extractLinkViaBackend,
  fetchImageFromLink,
  parseUploadedFile,
  type ParsedModelData,
} from '../../utils/fileParser';
import { ProcessBlock } from '../ProcessBlock';
import { ToggleSwitch } from '../ToggleSwitch';

interface InputFileBlockProps {
  state: QuoteState;
  onChange: (patch: Partial<QuoteState>) => void;
  onApplyParsedModel: (data: ParsedModelData) => void;
}

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Falha ao ler imagem'));
    reader.readAsDataURL(file);
  });
}

export function InputFileBlock({
  state,
  onChange,
  onApplyParsedModel,
}: InputFileBlockProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [parseFeedback, setParseFeedback] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [isFetchingImg, setIsFetchingImg] = useState(false);

  const handleFile = async (file: File) => {
    setIsReading(true);
    try {
      const parsed = await parseUploadedFile(file);
      onApplyParsedModel(parsed);
      setParseFeedback(parsed.note);
    } finally {
      setIsReading(false);
    }
  };

  const handleImageFile = async (file: File) => {
    try {
      const dataUrl = await readFileAsDataUrl(file);
      onChange({ objectImageUrl: dataUrl });
      setParseFeedback('Imagem do objeto adicionada.');
    } catch {
      setParseFeedback('Não foi possível ler essa imagem.');
    }
  };

  const handlePasteFromClipboardButton = async () => {
    try {
      if (navigator.clipboard && 'read' in navigator.clipboard) {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const imgType = item.types.find((t) => t.startsWith('image/'));
          if (imgType) {
            const blob = await item.getType(imgType);
            const dataUrl = await readFileAsDataUrl(blob);
            onChange({ objectImageUrl: dataUrl });
            setParseFeedback('Imagem colada da área de transferência!');
            return;
          }
          if (item.types.includes('text/plain')) {
            const txt = (await (await item.getType('text/plain')).text()).trim();
            if (/^https?:\/\//i.test(txt)) {
              setIsFetchingImg(true);
              const meta = await fetchImageFromLink(txt);
              setIsFetchingImg(false);
              if (meta.imageUrl) {
                onChange({ objectImageUrl: meta.imageUrl });
                setParseFeedback('Imagem carregada do link da área de transferência!');
                return;
              }
            }
          }
        }
      }
      setParseFeedback('Nenhuma imagem encontrada na área de transferência. Copie uma imagem e pressione Ctrl+V aqui.');
    } catch {
      setParseFeedback('Clique no quadro da miniatura e pressione Ctrl+V para colar a imagem.');
    }
  };

  const handlePasteEvent = async (e: ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) {
          const dataUrl = await readFileAsDataUrl(file);
          onChange({ objectImageUrl: dataUrl });
          setParseFeedback('Imagem colada via Ctrl+V!');
        }
        return;
      }
    }
  };

  const handleLinkImport = async () => {
    const trimmed = state.sourceLink.trim();
    if (!trimmed) {
      setParseFeedback('Informe um link válido (MakerWorld, Printables, Thingiverse, etc.).');
      return;
    }

    setIsFetchingImg(true);
    setParseFeedback('Consultando página do modelo no backend...');
    try {
      const extracted = await extractLinkViaBackend(trimmed);
      if (!extracted) {
        setParseFeedback('Link inválido ou não suportado. Verifique a URL informada.');
        return;
      }

      // Only apply weight/time when genuinely found on the page; otherwise keep user's current values
      const hasMetrics =
        extracted.weightGrams !== undefined || extracted.printHours !== undefined;

      if (hasMetrics) {
        onApplyParsedModel({
          projectName: extracted.title || state.projectName || `Modelo ${extracted.platform}`,
          sourceLabel: `${extracted.platform} (Link)`,
          weightGrams: extracted.weightGrams ?? state.filaments[0]?.weightGrams ?? 100,
          printHours: extracted.printHours ?? state.printHours,
          printMinutes: extracted.printMinutes ?? state.printMinutes,
          material: extracted.material,
          imageUrl: extracted.imageUrl,
          note: extracted.note,
        });
      } else {
        onChange({
          sourceLabel: `${extracted.platform} (Link)`,
          ...(extracted.title ? { projectName: extracted.title } : {}),
          ...(extracted.imageUrl ? { objectImageUrl: extracted.imageUrl } : {}),
        });
      }

      setParseFeedback(extracted.note);
    } catch {
      setParseFeedback(
        'Não foi possível conectar ao extrator local. Verifique se o backend está ativo.'
      );
    } finally {
      setIsFetchingImg(false);
    }
  };

  const updatePart = (id: string, patch: Partial<PartItem>) => {
    onChange({
      parts: state.parts.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const addPart = () => {
    const nextIdx = state.parts.length + 1;
    onChange({
      parts: [
        ...state.parts,
        {
          id: `part-${Date.now()}`,
          name: `Peça ${nextIdx}`,
          quantity: 1,
          weightGrams: 35,
          printTimeMinutes: 75,
        },
      ],
    });
  };

  const removePart = (id: string) => {
    if (state.parts.length <= 1) return;
    onChange({ parts: state.parts.filter((p) => p.id !== id) });
  };

  return (
    <ProcessBlock
      step="01"
      title="Arquivo, Link & Cliente"
      subtitle="Importe .gcode/.3mf/.stl ou link para puxar peso, tempo e imagem"
      icon={<FileUp className="h-4 w-4" />}
      illustrationSrc="/illustrations/floppy-disk.jpg"
      illustrationAlt="Ilustração de disquete representando importação de arquivo"
      headerAction={
        <ToggleSwitch
          checked={state.multiPartEnabled}
          onChange={(checked) => onChange({ multiPartEnabled: checked })}
          label="Multipeças"
        />
      }
    >
      <div className="space-y-3.5" onPaste={(e) => void handlePasteEvent(e)}>
        {/* Top row: Compact Object Image Thumbnail + Client & Project inputs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Compact Object Image Box */}
          <div className="flex sm:flex-col items-center gap-2 shrink-0">
            <div
              tabIndex={0}
              title="Clique para selecionar imagem ou pressione Ctrl+V para colar"
              onClick={() => imageInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  imageInputRef.current?.click();
                }
              }}
              className="group/thumb relative flex h-[78px] w-[78px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#D9B89E] bg-[#FAF0E6]/80 transition-colors hover:border-[#0369A1] focus:border-[#0369A1] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD] cursor-pointer"
            >
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleImageFile(file);
                  e.target.value = '';
                }}
              />
              {isFetchingImg ? (
                <div className="flex flex-col items-center gap-1 text-[#0369A1]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-[9px] font-medium">Puxando...</span>
                </div>
              ) : state.objectImageUrl ? (
                <>
                  <img
                    src={state.objectImageUrl}
                    alt={state.projectName || 'Miniatura do objeto 3D'}
                    className="h-full w-full object-cover"
                    onError={() => onChange({ objectImageUrl: '' })}
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onChange({ objectImageUrl: '' });
                    }}
                    aria-label="Remover imagem do objeto"
                    className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#1E242B]/75 text-white opacity-0 transition-opacity group-hover/thumb:opacity-100 hover:bg-[#DC2626] cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center px-1 text-center text-[#7A6B60]">
                  <ImagePlus className="h-4 w-4 mb-0.5 text-[#0369A1]" />
                  <span className="text-[9px] font-semibold leading-tight">
                    Foto / Ctrl+V
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handlePasteFromClipboardButton()}
              title="Colar imagem da área de transferência"
              className="inline-flex items-center justify-center gap-1 rounded-md border border-[#E4D0BF] bg-[#FFFDFB] px-2 py-0.5 text-[10px] font-semibold text-[#5C5550] hover:border-[#0369A1] hover:text-[#0369A1] transition-colors cursor-pointer"
            >
              <ClipboardPaste className="h-2.5 w-2.5" />
              Colar
            </button>
          </div>

          {/* Client & Project fields */}
          <div className="flex-1 grid grid-cols-1 gap-2.5">
            <div>
              <label
                htmlFor="client-name"
                className="mb-1 flex items-center gap-1 text-xs font-medium text-[#5C5550]"
              >
                <User className="h-3.5 w-3.5 text-[#0369A1]" />
                Nome do Cliente (opcional)
              </label>
              <input
                id="client-name"
                type="text"
                value={state.clientName}
                onChange={(e) => onChange({ clientName: e.target.value })}
                placeholder="Ex: João Silva / Loja XYZ"
                className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-3 py-1.5 text-sm text-[#1E242B] placeholder:text-[#A39285] focus:border-[#0369A1] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
              />
            </div>
            <div>
              <label
                htmlFor="project-name"
                className="mb-1 block text-xs font-medium text-[#5C5550]"
              >
                Nome da Peça / Projeto
              </label>
              <input
                id="project-name"
                type="text"
                value={state.projectName}
                onChange={(e) => onChange({ projectName: e.target.value })}
                placeholder="Ex: Suporte Headset Minimalista"
                className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-3 py-1.5 text-sm text-[#1E242B] placeholder:text-[#A39285] focus:border-[#0369A1] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
              />
            </div>
          </div>
        </div>

        {/* File upload dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files?.[0];
            if (!file) return;
            if (file.type.startsWith('image/')) {
              void handleImageFile(file);
            } else {
              void handleFile(file);
            }
          }}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`flex items-center justify-between gap-3 rounded-xl border-2 border-dashed px-3.5 py-2.5 transition-colors cursor-pointer ${
            dragOver
              ? 'border-[#0369A1] bg-[#E0F2FE]/70'
              : 'border-[#DFC6B2] bg-[#FAF0E6]/65 hover:border-[#0EA5E9] hover:bg-[#F0F9FF]/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".gcode,.gco,.g,.3mf,.stl,.obj"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = '';
            }}
          />
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E0F2FE] text-[#0369A1]">
              <FileUp className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1E242B] truncate">
                {isReading
                  ? 'Lendo metadados do arquivo...'
                  : 'Arraste .gcode, .3mf ou .stl aqui — ou clique para selecionar'}
              </p>
              <p className="text-[11px] text-[#6B5E54] truncate">
                Extrai peso (g), tempo, filamento e miniatura (Bambu, Orca, Prusa, Cura)
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-md border border-[#E4D0BF] bg-[#FFFDFB] px-2 py-1 font-mono text-[10px] font-semibold text-[#0369A1]">
            {state.sourceLabel || 'Manual'}
          </span>
        </div>

        {/* Link import */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7A6B60]" />
            <input
              type="url"
              value={state.sourceLink}
              onChange={(e) => onChange({ sourceLink: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleLinkImport();
                }
              }}
              placeholder="Cole o link do objeto (puxa dados + primeira imagem da página)"
              className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] py-2 pl-8 pr-3 text-xs text-[#1E242B] placeholder:text-[#A39285] focus:border-[#0369A1] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
            />
          </div>
          <button
            type="button"
            onClick={() => void handleLinkImport()}
            disabled={isFetchingImg}
            className="shrink-0 rounded-lg bg-[#0369A1] px-3 py-2 text-xs font-semibold text-white hover:bg-[#075985] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {isFetchingImg ? 'Lendo...' : 'Ler Link'}
          </button>
        </div>

        {/* Quick demo presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B5E54]">
            <Sparkles className="h-3 w-3 text-[#D97706]" />
            Testar modelo:
          </span>
          {DEMO_MODEL_PRESETS.map((preset) => (
            <button
              key={preset.tag}
              type="button"
              onClick={() => {
                onChange({ sourceLink: preset.url });
                onApplyParsedModel(preset);
                setParseFeedback(preset.note);
              }}
              className="rounded-md border border-[#E8D7C8] bg-[#FAF0E6]/80 px-2 py-0.5 text-[11px] font-medium text-[#4A3F38] hover:border-[#0369A1] hover:bg-[#F0F9FF] hover:text-[#0369A1] transition-colors cursor-pointer"
            >
              {preset.tag}
            </button>
          ))}
        </div>

        {parseFeedback && (
          <div className="flex items-start gap-2 rounded-lg border border-[#BAE6FD] bg-[#F0F9FF]/90 px-3 py-2 text-xs text-[#0C4A6E]">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0369A1]" />
            <span>{parseFeedback}</span>
          </div>
        )}

        {/* Multi-part panel (shown when Toggle ON) */}
        {state.multiPartEnabled && (
          <div className="rounded-xl border border-[#BAE6FD] bg-[#F0F9FF]/70 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[#0369A1]" />
                <span className="text-xs font-semibold text-[#0C4A6E]">
                  Lote Multipeças ({state.parts.reduce((s, p) => s + p.quantity, 0)} un.)
                </span>
              </div>
              <button
                type="button"
                onClick={addPart}
                className="inline-flex items-center gap-1 rounded-md bg-[#0369A1] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#075985] cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                Peça
              </button>
            </div>

            <div className="space-y-1.5">
              {state.parts.map((part) => (
                <div
                  key={part.id}
                  className="grid grid-cols-12 items-center gap-1.5 rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] p-1.5 text-xs"
                >
                  <input
                    type="text"
                    value={part.name}
                    onChange={(e) => updatePart(part.id, { name: e.target.value })}
                    aria-label="Nome da peça"
                    className="col-span-4 rounded border border-transparent px-1.5 py-1 font-medium text-[#1E242B] hover:border-[#E4D0BF] focus:border-[#0369A1] focus:outline-none"
                  />
                  <label className="col-span-2 flex items-center gap-1 text-[10px] text-[#6B5E54]">
                    <span>Qtd</span>
                    <input
                      type="number"
                      min={1}
                      value={part.quantity}
                      onChange={(e) =>
                        updatePart(part.id, { quantity: Math.max(1, Number(e.target.value) || 1) })
                      }
                      className="w-full rounded border border-[#E4D0BF] px-1 py-1 font-mono text-xs text-[#1E242B] tabular-nums"
                    />
                  </label>
                  <label className="col-span-3 flex items-center gap-1 text-[10px] text-[#6B5E54]">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={part.weightGrams}
                      onChange={(e) =>
                        updatePart(part.id, { weightGrams: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-full rounded border border-[#E4D0BF] px-1.5 py-1 font-mono text-xs text-[#1E242B] tabular-nums"
                    />
                    <span>g</span>
                  </label>
                  <label className="col-span-2 flex items-center gap-1 text-[10px] text-[#6B5E54]">
                    <input
                      type="number"
                      min={0}
                      step={5}
                      value={part.printTimeMinutes}
                      onChange={(e) =>
                        updatePart(part.id, {
                          printTimeMinutes: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full rounded border border-[#E4D0BF] px-1 py-1 font-mono text-xs text-[#1E242B] tabular-nums"
                    />
                    <span>m</span>
                  </label>
                  <div className="col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removePart(part.id)}
                      disabled={state.parts.length <= 1}
                      aria-label="Remover peça"
                      className="rounded p-1 text-[#9B8C80] hover:bg-[#FEE2E2] hover:text-[#DC2626] disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ProcessBlock>
  );
}
