import { useState } from 'react';
import {
  Calculator,
  Check,
  Copy,
  CopyPlus,
  FileText,
  Layers,
  Save,
  Store,
  TrendingUp,
  X,
} from 'lucide-react';
import type { CalculationResult, ChannelId, QuoteState } from '../../types/calculator';
import { formatBRL, formatDuration } from '../../utils/pricingEngine';
import { ProcessBlock } from '../ProcessBlock';
import { ToggleSwitch } from '../ToggleSwitch';

interface SummaryPanelProps {
  state: QuoteState;
  result: CalculationResult;
  editingCode: string | null;
  isSaving: boolean;
  onChange: (patch: Partial<QuoteState>) => void;
  onSaveQuote: () => void;
  onSaveAsNew: () => void;
  onCancelEdit: () => void;
  onOpenPrintModal: () => void;
}

export function SummaryPanel({
  state,
  result,
  editingCode,
  isSaving,
  onChange,
  onSaveQuote,
  onSaveAsNew,
  onCancelEdit,
  onOpenPrintModal,
}: SummaryPanelProps) {
  const [copied, setCopied] = useState(false);

  const selectedChannel =
    result.channels.find((c) => c.id === state.selectedChannelId) ?? result.channels[0];

  const officialPrice = selectedChannel ? selectedChannel.suggestedPrice : result.suggestedPrice;
  const officialUnitPrice = selectedChannel
    ? selectedChannel.unitSuggestedPrice
    : result.unitSuggestedPrice;
  const officialProfit = selectedChannel ? selectedChannel.netProfit : result.netProfit;
  const officialMargin = selectedChannel
    ? selectedChannel.effectiveMarginPct
    : result.effectiveMarginPct;
  const channelFees = selectedChannel ? selectedChannel.totalFees : 0;

  const totalForBar = Math.max(0.01, officialPrice);
  const pctMaterial = (result.materialCost / totalForBar) * 100;
  const pctMachine = ((result.energyCost + result.depreciationCost) / totalForBar) * 100;
  const pctExtrasLabor = ((result.extrasCost + result.laborCost) / totalForBar) * 100;
  const pctFailure = (result.failureReserveCost / totalForBar) * 100;
  const pctChannelFees = (channelFees / totalForBar) * 100;
  const pctTax = ((selectedChannel?.taxValue ?? result.taxCost) / totalForBar) * 100;
  const pctProfit = Math.max(0, (officialProfit / totalForBar) * 100);

  const handleCopySummary = async () => {
    const lines = [
      `*Orçamento de Impressão 3D — ${state.projectName || 'Projeto 3D'}*`,
      state.clientName ? `Cliente: ${state.clientName}` : null,
      `Quantidade: ${result.totalUnits} ${result.totalUnits > 1 ? 'produtos' : 'produto'}`,
      `Material: ${state.filaments.map((f) => f.material).join(' + ')} (${result.totalWeightGrams.toFixed(0)}g)`,
      `Tempo estimado: ${formatDuration(result.totalPrintMinutes)}`,
      `Canal / Condição: ${selectedChannel?.name ?? 'Venda Direta (PIX)'}`,
      ``,
      `*Valor Total: ${formatBRL(officialPrice)}*`,
      result.totalUnits > 1 ? `Valor unitário: ${formatBRL(officialUnitPrice)}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in some non-HTTPS contexts
    }
  };

  return (
    <ProcessBlock
      step="05"
      title="Resumo & Preço Sugerido"
      subtitle={
        state.clientName
          ? `Cliente: ${state.clientName}`
          : 'Fechamento financeiro em tempo real'
      }
      icon={<Calculator className="h-4 w-4" />}
      illustrationSrc="/illustrations/receipt-calc.jpg"
      illustrationAlt="Ilustração de recibo e calculadora"
      illustrationPosition="bottom-right"
      accent="green"
      className="border-[#9AD8B0] ring-1 ring-[#DCFCE7]/80"
    >
      <div className="flex h-full flex-col justify-between gap-3">
        {/* Edit mode indicator */}
        {editingCode && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#7DD3FC] bg-[#E0F2FE] px-3 py-2 text-xs text-[#0C4A6E]">
            <span>
              Editando <strong className="font-mono">{editingCode}</strong>
            </span>
            <button
              type="button"
              onClick={onCancelEdit}
              className="inline-flex items-center gap-1 rounded-md bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-[#0369A1] hover:bg-white cursor-pointer"
            >
              <X className="h-3 w-3" />
              Sair da edição
            </button>
          </div>
        )}

        {/* Batch Multiplier Toggle + Input (Mais de 1 produto na impressão) */}
        <div
          className={`rounded-xl border px-3 py-2.5 transition-colors ${
            state.batchMultiplierEnabled
              ? 'border-[#7DD3FC] bg-[#F0F9FF]/90'
              : 'border-[#E8D7C8] bg-[#FAF0E6]/75'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Layers className="h-3.5 w-3.5 shrink-0 text-[#0369A1]" />
              <span className="text-xs font-semibold text-[#1E242B] truncate">
                Mais de 1 produto
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={2}
                  max={999}
                  aria-label="Quantidade de produtos na impressão"
                  disabled={!state.batchMultiplierEnabled}
                  value={state.batchMultiplierQty}
                  onChange={(e) =>
                    onChange({
                      batchMultiplierQty: Math.max(1, Math.round(Number(e.target.value) || 1)),
                    })
                  }
                  className="w-14 rounded-lg border border-[#D9C2AF] bg-[#FFFDFB] px-2 py-1 text-center font-mono text-xs font-bold text-[#1E242B] tabular-nums disabled:opacity-45 focus:border-[#0369A1] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
                />
                <span className="font-mono text-[10px] font-semibold text-[#6B5E54]">
                  un.
                </span>
              </div>
              <ToggleSwitch
                checked={state.batchMultiplierEnabled}
                onChange={(checked) => onChange({ batchMultiplierEnabled: checked })}
                label="Multiplicar lote de produtos"
                compact
              />
            </div>
          </div>
          {state.batchMultiplierEnabled && (
            <p className="mt-1.5 text-[11px] text-[#0C4A6E]">
              Multiplicando o cálculo base por{' '}
              <strong className="font-mono">{result.batchMultiplier}x</strong> — total para{' '}
              {result.totalUnits} produtos.
            </p>
          )}
        </div>

        {/* Selected Channel Selector */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E8D7C8] bg-[#FAF0E6]/75 px-3 py-2 text-xs">
          <label
            htmlFor="official-channel"
            className="flex items-center gap-1.5 font-medium text-[#5C5550] shrink-0"
          >
            <Store className="h-3.5 w-3.5 text-[#0369A1]" />
            Canal:
          </label>
          <select
            id="official-channel"
            value={state.selectedChannelId}
            onChange={(e) => onChange({ selectedChannelId: e.target.value as ChannelId })}
            className="min-w-0 flex-1 rounded-lg border border-[#D9C2AF] bg-[#FFFDFB] px-2 py-1 text-xs font-semibold text-[#1E242B] focus:border-[#0369A1] focus:outline-none cursor-pointer"
          >
            {result.channels.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.name}
              </option>
            ))}
          </select>
        </div>

        {/* Highlight Price Card */}
        <div className="rounded-2xl border border-[#86EFAC] bg-gradient-to-br from-[#F0FDF4] via-[#FFFBF6] to-[#ECFDF5] p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#15803D]">
              {result.totalUnits > 1
                ? `Preço Total (${result.totalUnits} produtos)`
                : 'Preço Sugerido Final'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2 py-0.5 font-mono text-[11px] font-bold text-[#15803D] tabular-nums">
              <TrendingUp className="h-3 w-3" />
              {officialMargin.toFixed(1)}% margem
            </span>
          </div>

          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="font-mono text-3xl sm:text-4xl font-bold tracking-tight text-[#1E242B] tabular-nums">
              {formatBRL(officialPrice)}
            </span>
            {result.totalUnits > 1 && (
              <div className="text-right">
                <span className="block text-[10px] uppercase text-[#6B5E54]">Cada produto</span>
                <span className="font-mono text-sm font-bold text-[#0369A1] tabular-nums">
                  {formatBRL(officialUnitPrice)}
                </span>
              </div>
            )}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#BBF7D0] pt-3">
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-[#6B5E54]">
                Custo Total Produção
              </span>
              <span className="font-mono text-sm font-bold text-[#3B332E] tabular-nums">
                {formatBRL(result.totalProductionCost)}
              </span>
            </div>
            <div className="text-right">
              <span className="block text-[10px] uppercase tracking-wider text-[#15803D]">
                Lucro Líquido Real
              </span>
              <span className="font-mono text-sm font-bold text-[#16A34A] tabular-nums">
                +{formatBRL(officialProfit)}
              </span>
            </div>
          </div>
        </div>

        {/* Stacked composition bar */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-[#6B5E54]">
            <span>Composição do Preço</span>
            <span className="font-mono tabular-nums">
              Markup {result.effectiveMarkupPct.toFixed(0)}%
            </span>
          </div>
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#EAD8C9]">
            <div
              style={{ width: `${pctMaterial}%` }}
              title={`Filamento: ${formatBRL(result.materialCost)}`}
              className="bg-[#0369A1] transition-all duration-300"
            />
            <div
              style={{ width: `${pctMachine}%` }}
              title={`Máquina + Energia: ${formatBRL(result.energyCost + result.depreciationCost)}`}
              className="bg-[#0EA5E9] transition-all duration-300"
            />
            {pctExtrasLabor > 0 && (
              <div
                style={{ width: `${pctExtrasLabor}%` }}
                title={`Extras + Mão de Obra: ${formatBRL(result.extrasCost + result.laborCost)}`}
                className="bg-[#6366F1] transition-all duration-300"
              />
            )}
            {pctFailure > 0 && (
              <div
                style={{ width: `${pctFailure}%` }}
                title={`Taxa de Falhas: ${formatBRL(result.failureReserveCost)}`}
                className="bg-[#D97706] transition-all duration-300"
              />
            )}
            {pctChannelFees > 0 && (
              <div
                style={{ width: `${pctChannelFees}%` }}
                title={`Taxas do Canal: ${formatBRL(channelFees)}`}
                className="bg-[#EA580C] transition-all duration-300"
              />
            )}
            {pctTax > 0 && (
              <div
                style={{ width: `${pctTax}%` }}
                title={`Impostos: ${formatBRL(selectedChannel?.taxValue ?? result.taxCost)}`}
                className="bg-[#64748B] transition-all duration-300"
              />
            )}
            <div
              style={{ width: `${pctProfit}%` }}
              title={`Lucro Líquido: ${formatBRL(officialProfit)}`}
              className="bg-[#16A34A] transition-all duration-300"
            />
          </div>
        </div>

        {/* Detailed breakdown list */}
        <dl className="space-y-1.5 rounded-xl border border-[#E8D7C8] bg-[#FAF0E6]/65 p-3 text-xs">
          <div className="flex items-center justify-between">
            <dt className="flex items-center gap-2 text-[#5C5550]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#0369A1]" />
              Filamento ({result.totalWeightGrams.toFixed(0)}g)
            </dt>
            <dd className="font-mono font-semibold text-[#1E242B] tabular-nums">
              {formatBRL(result.materialCost)}
            </dd>
          </div>

          <div className="flex items-center justify-between">
            <dt className="flex items-center gap-2 text-[#5C5550]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#0EA5E9]" />
              Energia + Desgaste ({formatDuration(result.totalPrintMinutes)})
            </dt>
            <dd className="font-mono font-semibold text-[#1E242B] tabular-nums">
              {formatBRL(result.energyCost + result.depreciationCost)}
            </dd>
          </div>

          {(state.extrasEnabled || state.laborEnabled) && (
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-[#5C5550]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#6366F1]" />
                Extras & Mão de Obra
              </dt>
              <dd className="font-mono font-semibold text-[#1E242B] tabular-nums">
                {formatBRL(result.extrasCost + result.laborCost)}
              </dd>
            </div>
          )}

          <div className="flex items-center justify-between">
            <dt className="flex items-center gap-2 text-[#5C5550]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
              Reserva de Falhas {state.failureRateEnabled ? `(${state.failureRatePct}%)` : '(OFF)'}
            </dt>
            <dd className="font-mono font-semibold text-[#1E242B] tabular-nums">
              {formatBRL(result.failureReserveCost)}
            </dd>
          </div>

          {channelFees > 0 && (
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-[#5C5550]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#EA580C]" />
                Taxas ({selectedChannel?.name})
              </dt>
              <dd className="font-mono font-semibold text-[#C2410C] tabular-nums">
                {formatBRL(channelFees)}
              </dd>
            </div>
          )}

          {state.taxEnabled && (
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-[#5C5550]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#64748B]" />
                Imposto ({state.taxPct}%)
              </dt>
              <dd className="font-mono font-semibold text-[#1E242B] tabular-nums">
                {formatBRL(selectedChannel?.taxValue ?? result.taxCost)}
              </dd>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-[#E4D0BF] pt-2 mt-2">
            <dt className="flex items-center gap-2 font-semibold text-[#15803D]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" />
              Lucro Líquido
            </dt>
            <dd className="font-mono font-bold text-[#16A34A] tabular-nums">
              +{formatBRL(officialProfit)}
            </dd>
          </div>
        </dl>

        {/* Actions */}
        <div className="space-y-2 pt-1">
          {editingCode ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={onSaveQuote}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#15803D] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                {isSaving ? 'Salvando...' : 'Atualizar'}
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={onSaveAsNew}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#0369A1] bg-[#F0F9FF] px-3 py-2.5 text-xs font-bold text-[#0369A1] hover:bg-[#E0F2FE] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <CopyPlus className="h-3.5 w-3.5" />
                Salvar Novo
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isSaving}
              onClick={onSaveQuote}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#15803D] disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A]"
            >
              <Save className="h-4 w-4" />
              {isSaving ? 'Salvando no banco...' : 'Salvar Orçamento'}
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void handleCopySummary()}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E4D0BF] bg-[#FFFDFB] px-3 py-2 text-xs font-semibold text-[#3B332E] hover:border-[#0369A1] hover:text-[#0369A1] transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                  Copiado!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  WhatsApp
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenPrintModal}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E4D0BF] bg-[#FFFDFB] px-3 py-2 text-xs font-semibold text-[#3B332E] hover:border-[#0369A1] hover:text-[#0369A1] transition-colors cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              Gerar PDF
            </button>
          </div>
        </div>
      </div>
    </ProcessBlock>
  );
}
