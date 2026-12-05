import { useState } from 'react';
import { Box, Calendar, Printer, X } from 'lucide-react';
import { formatBRL, formatDuration } from '../utils/pricingEngine';

export interface PrintableQuoteData {
  code?: string;
  clientName: string;
  projectName: string;
  objectImageUrl: string;
  channelName: string;
  totalUnits: number;
  totalWeightGrams: number;
  totalPrintMinutes: number;
  materialsSummary: string;
  suggestedPrice: number;
  unitSuggestedPrice: number;
  createdAt?: string;
  notes?: string;
}

interface QuotePrintModalProps {
  data: PrintableQuoteData | null;
  onClose: () => void;
}

export function QuotePrintModal({ data, onClose }: QuotePrintModalProps) {
  const [validityDays, setValidityDays] = useState(7);
  const [customNotes, setCustomNotes] = useState(
    data?.notes || 'Prazo de produção a combinar após aprovação do orçamento.'
  );
  const [studioName, setStudioName] = useState('Calc3D • Impressão 3D Sob Demanda');

  if (!data) return null;

  const issueDate = data.createdAt ? new Date(data.createdAt) : new Date();
  const validUntil = new Date(issueDate.getTime() + validityDays * 86400000);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1E242B]/55 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl space-y-3">
        {/* Controls bar (hidden on print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E4D0BF] bg-[#FFFBF6] px-4 py-2.5 shadow-lg">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-1.5 text-[#5C5550]">
              <span>Sua marca:</span>
              <input
                type="text"
                value={studioName}
                onChange={(e) => setStudioName(e.target.value)}
                className="w-48 rounded-md border border-[#E4D0BF] bg-white px-2 py-1 text-xs text-[#1E242B] focus:border-[#0369A1] focus:outline-none"
              />
            </label>
            <label className="flex items-center gap-1.5 text-[#5C5550]">
              <span>Validade:</span>
              <input
                type="number"
                min={1}
                max={90}
                value={validityDays}
                onChange={(e) => setValidityDays(Math.max(1, Number(e.target.value) || 7))}
                className="w-14 rounded-md border border-[#E4D0BF] bg-white px-2 py-1 font-mono text-xs text-[#1E242B] text-center"
              />
              <span>dias</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0369A1] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#075985] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimir / Salvar PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar prévia do PDF"
              className="rounded-lg border border-[#E4D0BF] bg-white p-2 text-[#5C5550] hover:text-[#1E242B] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Sheet */}
        <div className="print-sheet rounded-2xl border border-[#E4D0BF] bg-white p-6 sm:p-8 shadow-2xl text-[#0F172A]">
          {/* Sheet Header */}
          <div className="flex items-start justify-between gap-4 border-b-2 border-[#0369A1] pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0369A1] text-white">
                <Box className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-[#0F172A]">
                  {studioName}
                </h1>
                <p className="text-xs text-[#64748B]">
                  Orçamento de Fabricação Aditiva / Impressão 3D
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className="inline-block rounded-md bg-[#F0F9FF] border border-[#BAE6FD] px-2.5 py-1 font-mono text-xs font-bold text-[#0369A1]">
                {data.code || 'ORÇAMENTO'}
              </span>
              <p className="mt-1.5 flex items-center justify-end gap-1 text-[11px] text-[#64748B]">
                <Calendar className="h-3 w-3" />
                Emissão: {issueDate.toLocaleDateString('pt-BR')}
              </p>
              <p className="text-[11px] text-[#64748B]">
                Válido até: <strong>{validUntil.toLocaleDateString('pt-BR')}</strong>
              </p>
            </div>
          </div>

          {/* Client & Item Showcase */}
          <div className="mt-6 flex flex-col sm:flex-row items-start gap-5">
            {data.objectImageUrl && (
              <div className="h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                <img
                  src={data.objectImageUrl}
                  alt={data.projectName}
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="flex-1 space-y-2">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Cliente
                </span>
                <p className="text-sm font-semibold text-[#0F172A]">
                  {data.clientName || 'Cliente não informado'}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Produto / Projeto
                </span>
                <p className="text-base font-bold text-[#0F172A]">{data.projectName}</p>
              </div>
              <div className="flex flex-wrap gap-3 pt-1 text-xs text-[#475569]">
                <span>
                  Material: <strong className="text-[#0F172A]">{data.materialsSummary}</strong>
                </span>
                <span>•</span>
                <span>
                  Peso est.:{' '}
                  <strong className="font-mono text-[#0F172A]">
                    {data.totalWeightGrams.toFixed(0)}g
                  </strong>
                </span>
                <span>•</span>
                <span>
                  Tempo impressão:{' '}
                  <strong className="font-mono text-[#0F172A]">
                    {formatDuration(data.totalPrintMinutes)}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          {/* Itemized Price Table */}
          <div className="mt-6 overflow-hidden rounded-xl border border-[#CBD5E1]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#CBD5E1] text-[10px] uppercase tracking-wider text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5">Descrição</th>
                  <th className="px-4 py-2.5 text-center">Qtd.</th>
                  <th className="px-4 py-2.5 text-right">Valor Unitário</th>
                  <th className="px-4 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-[#E2E8F0]">
                  <td className="px-4 py-3 font-medium text-[#0F172A]">
                    {data.projectName}
                    <span className="block text-[11px] font-normal text-[#64748B]">
                      Condição / Canal: {data.channelName}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center font-mono font-semibold tabular-nums">
                    {data.totalUnits}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {formatBRL(data.unitSuggestedPrice)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-[#0F172A] tabular-nums">
                    {formatBRL(data.suggestedPrice)}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="flex items-center justify-between bg-[#F0FDF4] px-4 py-3.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
                Valor Total do Orçamento
              </span>
              <span className="font-mono text-2xl font-bold text-[#15803D] tabular-nums">
                {formatBRL(data.suggestedPrice)}
              </span>
            </div>
          </div>

          {/* Notes */}
          <div className="mt-5">
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              Observações & Condições
            </label>
            <textarea
              rows={2}
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              className="no-print w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-2.5 text-xs text-[#334155] focus:border-[#0369A1] focus:outline-none"
            />
            <p className="hidden print:block text-xs text-[#334155] whitespace-pre-wrap">
              {customNotes}
            </p>
          </div>

          <div className="mt-6 border-t border-[#E2E8F0] pt-3 text-center text-[10px] text-[#94A3B8]">
            Documento gerado por Calc3D • Valores válidos dentro do prazo informado acima.
          </div>
        </div>
      </div>
    </div>
  );
}
