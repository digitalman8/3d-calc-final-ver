import { useEffect, useState } from 'react';
import { Check, Layers, X } from 'lucide-react';
import type { SavedFilament } from '../types/calculator';
import { SpoolSvg } from './SpoolSvg';

export interface PendingStockDeductionItem {
  filament: SavedFilament;
  gramsToDeduct: number;
}

export interface PendingStockDeduction {
  quoteCode: string;
  projectName: string;
  items: PendingStockDeductionItem[];
}

interface StockDeductModalProps {
  pending: PendingStockDeduction | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (deductions: Array<{ filamentId: number; grams: number }>) => void;
}

export function StockDeductModal({
  pending,
  isSubmitting,
  onClose,
  onConfirm,
}: StockDeductModalProps) {
  const [amounts, setAmounts] = useState<Record<number, number>>({});

  useEffect(() => {
    if (!pending) return;
    const init: Record<number, number> = {};
    for (const item of pending.items) {
      init[item.filament.id] = Math.round(item.gramsToDeduct * 10) / 10;
    }
    setAmounts(init);
  }, [pending]);

  if (!pending) return null;

  const handleConfirm = () => {
    const list = pending.items
      .map((item) => ({
        filamentId: item.filament.id,
        grams: Math.max(0, amounts[item.filament.id] ?? item.gramsToDeduct),
      }))
      .filter((d) => d.grams > 0);
    onConfirm(list);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E242B]/55 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Dar baixa no estoque de filamentos"
        className="w-full max-w-md rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-[#EFE0D2] bg-[#FAF0E6]/80 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#D97706]" />
            <div>
              <h2 className="text-sm font-bold text-[#1E242B]">
                Dar baixa na Estante de Filamentos?
              </h2>
              <p className="text-[11px] text-[#6B5E54]">
                {pending.quoteCode} • {pending.projectName} entrou em{' '}
                <strong>Produzindo</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg p-1 text-[#6B5E54] hover:bg-[#EFE0D2] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 space-y-2.5">
          <p className="text-xs text-[#5C5550]">
            Confirme ou ajuste os gramas consumidos (ex: incluir torre de purga ou suportes)
            para atualizar o saldo da sua estante:
          </p>

          {pending.items.map(({ filament }) => {
            const deduct = amounts[filament.id] ?? 0;
            const after = Math.max(0, filament.remainingGrams - deduct);
            const fillPct =
              filament.spoolWeightGrams > 0
                ? (filament.remainingGrams / filament.spoolWeightGrams) * 100
                : 0;

            return (
              <div
                key={filament.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E8D7C8] bg-[#FFFDFB] p-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <SpoolSvg
                    colorHex={filament.colorHex}
                    material={filament.material}
                    finish={filament.finish}
                    fillPct={fillPct}
                    size={42}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#1E242B] truncate">
                      {filament.name} ({filament.material})
                    </p>
                    <p className="font-mono text-[11px] text-[#6B5E54] tabular-nums">
                      Atual: {filament.remainingGrams.toFixed(0)}g →{' '}
                      <strong className="text-[#0369A1]">{after.toFixed(0)}g</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span className="font-mono text-xs font-bold text-[#D97706]">-</span>
                  <input
                    type="number"
                    min={0}
                    step={5}
                    value={deduct}
                    onChange={(e) =>
                      setAmounts((prev) => ({
                        ...prev,
                        [filament.id]: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-20 rounded-lg border border-[#D9C2AF] bg-white px-2 py-1 text-right font-mono text-xs font-bold text-[#1E242B] tabular-nums focus:border-[#0369A1] focus:outline-none"
                  />
                  <span className="font-mono text-[11px] text-[#6B5E54]">g</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#EFE0D2] bg-[#FAF0E6]/60 px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E4D0BF] bg-[#FFFBF6] px-3 py-1.5 text-xs font-semibold text-[#5C5550] hover:text-[#1E242B] cursor-pointer"
          >
            Agora não
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#15803D] disabled:opacity-60 cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" />
            {isSubmitting ? 'Atualizando...' : 'Confirmar Baixa'}
          </button>
        </div>
      </div>
    </div>
  );
}
