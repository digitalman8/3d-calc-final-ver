import { useState } from 'react';
import { Check, Settings2, Store, X } from 'lucide-react';
import type {
  CalculationResult,
  ChannelId,
  ChannelOverride,
  QuoteState,
} from '../../types/calculator';
import { formatBRL } from '../../utils/pricingEngine';
import { ProcessBlock } from '../ProcessBlock';

interface SalesChannelsBlockProps {
  state: QuoteState;
  result: CalculationResult;
  onChange: (patch: Partial<QuoteState>) => void;
}

const CHANNEL_ACCENTS: Record<ChannelId, string> = {
  direct_pix: 'border-t-[#16A34A]',
  direct_card: 'border-t-[#0369A1]',
  shopee: 'border-t-[#EA580C]',
  ml_classic: 'border-t-[#EAB308]',
  ml_premium: 'border-t-[#CA8A04]',
  amazon: 'border-t-[#0F172A]',
};

export function SalesChannelsBlock({
  state,
  result,
  onChange,
}: SalesChannelsBlockProps) {
  const [editingChannel, setEditingChannel] = useState<ChannelId | null>(null);

  const updateOverride = (id: ChannelId, patch: Partial<ChannelOverride>) => {
    onChange({
      channelOverrides: {
        ...state.channelOverrides,
        [id]: {
          ...state.channelOverrides[id],
          ...patch,
        },
      },
    });
  };

  const resetChannel = (id: ChannelId) => {
    const next = { ...state.channelOverrides };
    delete next[id];
    onChange({ channelOverrides: next });
  };

  return (
    <ProcessBlock
      step="06"
      title="Simulador por Canal de Vendas (Brasil 2026)"
      subtitle="Preço sugerido em cada canal para manter exatamente o mesmo lucro líquido alvo"
      icon={<Store className="h-4 w-4" />}
      illustrationSrc="/illustrations/sales-channels.jpg"
      illustrationAlt="Ilustração de vitrine e canais de venda"
      illustrationPosition="right-center"
      headerAction={
        <div className="inline-flex items-center gap-2 rounded-lg border border-[#BAE6FD] bg-[#F0F9FF] px-3 py-1.5 text-xs">
          <span className="text-[#475569]">Lucro líquido preservado:</span>
          <span className="font-mono font-bold text-[#16A34A] tabular-nums">
            {formatBRL(result.netProfit)}
          </span>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {result.channels.map((ch) => {
          const isEditing = editingChannel === ch.id;
          const isSelected = state.selectedChannelId === ch.id;
          const ov = state.channelOverrides[ch.id] ?? {};

          return (
            <article
              key={ch.id}
              className={`relative flex flex-col justify-between rounded-xl border border-t-[3px] ${CHANNEL_ACCENTS[ch.id]} bg-[#FFFDFB]/95 p-3.5 shadow-xs transition-all hover:shadow-md ${
                isSelected
                  ? 'border-[#0369A1] ring-2 ring-[#BAE6FD]'
                  : 'border-[#E4D0BF]'
              }`}
            >
              {/* Header */}
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-xs font-bold text-[#0F172A] leading-tight">
                        {ch.name}
                      </h3>
                      {ch.badge && (
                        <span className="rounded bg-[#F0F9FF] border border-[#BAE6FD] px-1.5 py-0.2 text-[9px] font-semibold uppercase tracking-wide text-[#0369A1]">
                          {ch.badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#64748B] leading-snug">
                      {ch.subtitle}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setEditingChannel(isEditing ? null : ch.id)}
                    aria-label={`Configurar taxas de ${ch.name}`}
                    title="Ajustar taxas deste canal"
                    className={`shrink-0 rounded-md p-1 transition-colors cursor-pointer ${
                      isEditing
                        ? 'bg-[#E0F2FE] text-[#0369A1]'
                        : 'text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#334155]'
                    }`}
                  >
                    {isEditing ? (
                      <X className="h-3.5 w-3.5" />
                    ) : (
                      <Settings2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                {/* Suggested price for channel */}
                <div className="mt-3 rounded-lg bg-[#FAF0E6]/75 border border-[#E8D7C8] px-2.5 py-2">
                  <span className="block text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
                    Anunciar por
                  </span>
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="font-mono text-xl font-bold text-[#0F172A] tabular-nums">
                      {formatBRL(ch.suggestedPrice)}
                    </span>
                    {result.totalUnits > 1 && (
                      <span className="font-mono text-[10px] text-[#64748B] tabular-nums">
                        {formatBRL(ch.unitSuggestedPrice)}/un
                      </span>
                    )}
                  </div>
                </div>

                {/* Inline fee settings */}
                {isEditing && (
                  <div className="mt-2.5 space-y-2 rounded-lg border border-[#BAE6FD] bg-[#F0F9FF] p-2.5 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#0C4A6E]">Ajuste de Taxas</span>
                      <button
                        type="button"
                        onClick={() => resetChannel(ch.id)}
                        className="text-[10px] font-semibold text-[#0369A1] underline cursor-pointer"
                      >
                        Padrão 2026
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <label className="block">
                        <span className="text-[10px] text-[#475569]">Comissão (%)</span>
                        <input
                          type="number"
                          min={0}
                          max={50}
                          step={0.5}
                          value={ov.commissionPct ?? ch.commissionPct}
                          onChange={(e) =>
                            updateOverride(ch.id, {
                              commissionPct: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="mt-0.5 w-full rounded border border-[#CBD5E1] bg-white px-1.5 py-1 font-mono text-xs tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-[#475569]">Taxa Fixa (R$)</span>
                        <input
                          type="number"
                          min={0}
                          step={0.5}
                          value={ov.fixedFee ?? ch.fixedFee}
                          onChange={(e) =>
                            updateOverride(ch.id, {
                              fixedFee: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="mt-0.5 w-full rounded border border-[#CBD5E1] bg-white px-1.5 py-1 font-mono text-xs tabular-nums"
                        />
                      </label>
                    </div>

                    {ch.id === 'direct_card' && (
                      <label className="flex items-center gap-1.5 cursor-pointer pt-0.5">
                        <input
                          type="checkbox"
                          checked={ov.installmentsMode ?? false}
                          onChange={(e) =>
                            updateOverride('direct_card', {
                              installmentsMode: e.target.checked,
                              commissionPct: undefined,
                            })
                          }
                        />
                        <span className="text-[#0C4A6E]">Parcelado 12x (10,5%)</span>
                      </label>
                    )}

                    {ch.id === 'shopee' && (
                      <label className="flex items-center gap-1.5 cursor-pointer pt-0.5">
                        <input
                          type="checkbox"
                          checked={ov.cpfHighVolume ?? false}
                          onChange={(e) =>
                            updateOverride('shopee', { cpfHighVolume: e.target.checked })
                          }
                        />
                        <span className="text-[#0C4A6E]">CPF &gt; 450 pedidos (+R$ 3)</span>
                      </label>
                    )}

                    {(ch.id === 'ml_classic' || ch.id === 'ml_premium') && (
                      <label className="block">
                        <span className="text-[10px] text-[#475569]">
                          Subsídio Frete ≥ R$ 79 (R$)
                        </span>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={ov.shippingSubsidy ?? 18.9}
                          onChange={(e) =>
                            updateOverride(ch.id, {
                              shippingSubsidy: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="mt-0.5 w-full rounded border border-[#CBD5E1] bg-white px-1.5 py-1 font-mono text-xs tabular-nums"
                        />
                      </label>
                    )}

                    {ch.id === 'amazon' && (
                      <label className="flex items-center gap-1.5 cursor-pointer pt-0.5">
                        <input
                          type="checkbox"
                          checked={ov.proPlan ?? false}
                          onChange={(e) =>
                            updateOverride('amazon', {
                              proPlan: e.target.checked,
                              fixedFee: undefined,
                            })
                          }
                        />
                        <span className="text-[#0C4A6E]">Plano Profissional (R$ 0/item)</span>
                      </label>
                    )}
                  </div>
                )}

                {/* Channel breakdown */}
                <dl className="mt-2.5 space-y-1 text-[11px]">
                  <div className="flex justify-between text-[#475569]">
                    <dt>Comissão ({ch.commissionPct.toFixed(1)}%)</dt>
                    <dd className="font-mono text-[#DC2626] tabular-nums">
                      -{formatBRL(ch.commissionValue)}
                    </dd>
                  </div>
                  {ch.fixedFee > 0 && (
                    <div className="flex justify-between text-[#475569]">
                      <dt>Tarifa fixa</dt>
                      <dd className="font-mono text-[#DC2626] tabular-nums">
                        -{formatBRL(ch.fixedFee)}
                      </dd>
                    </div>
                  )}
                  {ch.shippingSubsidy > 0 && (
                    <div className="flex justify-between text-[#475569]">
                      <dt>Frete grátis (≥R$79)</dt>
                      <dd className="font-mono text-[#DC2626] tabular-nums">
                        -{formatBRL(ch.shippingSubsidy)}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#E2E8F0] pt-1 text-[#0F172A] font-medium">
                    <dt>Repasse líquido</dt>
                    <dd className="font-mono font-semibold tabular-nums">
                      {formatBRL(ch.netReceived)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-[#15803D] font-semibold">
                    <dt>Seu lucro</dt>
                    <dd className="font-mono tabular-nums">+{formatBRL(ch.netProfit)}</dd>
                  </div>
                </dl>
              </div>

              {/* Footer note + Select as quote channel */}
              <div className="mt-2.5 border-t border-[#F1E6DC] pt-2 space-y-2">
                <p className="text-[10px] text-[#6B5E54] leading-tight">{ch.note}</p>
                <button
                  type="button"
                  onClick={() => onChange({ selectedChannelId: ch.id })}
                  className={`flex w-full items-center justify-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#0369A1] text-white'
                      : 'border border-[#E4D0BF] bg-[#FAF0E6]/70 text-[#4A3F38] hover:border-[#0369A1] hover:text-[#0369A1]'
                  }`}
                >
                  {isSelected ? (
                    <>
                      <Check className="h-3 w-3" />
                      Canal do Orçamento
                    </>
                  ) : (
                    'Usar no Orçamento'
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </ProcessBlock>
  );
}
