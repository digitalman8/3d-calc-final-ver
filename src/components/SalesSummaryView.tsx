import { useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Download,
  FileText,
  PackageCheck,
  Pencil,
  Receipt,
  Store,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type {
  DeliveredSalesSummary,
  SalesPeriod,
  SavedQuote,
} from '../types/calculator';
import { formatBRL, formatDuration } from '../utils/pricingEngine';

const PERIOD_OPTIONS: Array<{ value: SalesPeriod; label: string }> = [
  { value: 'this_month', label: 'Este mês' },
  { value: 'last_month', label: 'Mês passado' },
  { value: 'last_3_months', label: 'Últimos 3 meses' },
  { value: 'this_year', label: 'Este ano' },
  { value: 'all', label: 'Todo o período' },
];

const CHANNEL_FILTER_OPTIONS = [
  { value: 'todos', label: 'Todos os canais' },
  { value: 'direct_pix', label: 'Venda Direta (PIX)' },
  { value: 'direct_card', label: 'Cartão de Crédito' },
  { value: 'shopee', label: 'Shopee Brasil' },
  { value: 'ml_classic', label: 'Mercado Livre Clássico' },
  { value: 'ml_premium', label: 'Mercado Livre Premium' },
  { value: 'amazon', label: 'Amazon Brasil' },
];

const CHANNEL_COLORS: Record<string, string> = {
  direct_pix: '#16A34A',
  direct_card: '#0369A1',
  shopee: '#EA580C',
  ml_classic: '#EAB308',
  ml_premium: '#CA8A04',
  amazon: '#1E242B',
};

function formatCsvNumber(val: number): string {
  return val.toFixed(2).replace('.', ',');
}

function escapeCsvCell(val: string): string {
  const clean = val.replace(/"/g, '""');
  return /[;\n\r"]/.test(clean) ? `"${clean}"` : clean;
}

function downloadDeliveredCsv(summary: DeliveredSalesSummary) {
  const headers = [
    'Codigo',
    'Data Entrega',
    'Cliente',
    'Projeto / Peca',
    'Canal de Venda',
    'Quantidade',
    'Peso (g)',
    'Tempo (min)',
    'Custo Producao (R$)',
    'Faturamento (R$)',
    'Lucro Liquido (R$)',
    'Margem (%)',
  ];

  const rows = summary.items.map((q) => {
    const deliveredDate = new Date(q.deliveredAt || q.updatedAt || q.createdAt).toLocaleDateString(
      'pt-BR'
    );
    return [
      escapeCsvCell(q.code),
      deliveredDate,
      escapeCsvCell(q.clientName || 'Nao informado'),
      escapeCsvCell(q.projectName),
      escapeCsvCell(q.channelName),
      String(q.totalUnits),
      formatCsvNumber(q.totalWeightGrams),
      String(q.totalPrintMinutes),
      formatCsvNumber(q.totalProductionCost),
      formatCsvNumber(q.suggestedPrice),
      formatCsvNumber(q.netProfit),
      formatCsvNumber(q.effectiveMarginPct),
    ].join(';');
  });

  const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `calc3d-vendas-entregues-${summary.period}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

interface SalesSummaryViewProps {
  data: DeliveredSalesSummary | null;
  loading: boolean;
  period: SalesPeriod;
  channelFilter: string;
  onPeriodChange: (period: SalesPeriod) => void;
  onChannelFilterChange: (channel: string) => void;
  onPrintQuote: (quote: SavedQuote) => void;
  onEditQuote: (quote: SavedQuote) => void;
  onGoToQuotes: () => void;
}

export function SalesSummaryView({
  data,
  loading,
  period,
  channelFilter,
  onPeriodChange,
  onChannelFilterChange,
  onPrintQuote,
  onEditQuote,
  onGoToQuotes,
}: SalesSummaryViewProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const kpis = data?.kpis ?? {
    revenue: 0,
    productionCost: 0,
    netProfit: 0,
    averageTicket: 0,
    averageMarginPct: 0,
    ordersCount: 0,
    totalUnits: 0,
    totalWeightGrams: 0,
    totalPrintMinutes: 0,
  };

  const series = data?.series ?? [];
  const byChannel = data?.byChannel ?? [];
  const items = data?.items ?? [];

  const maxChartVal = Math.max(
    10,
    ...series.map((pt) => Math.max(pt.revenue, pt.profit))
  );

  const hoveredPoint = hoveredKey ? series.find((s) => s.key === hoveredKey) : null;

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] p-5 shadow-xs">
        <img
          src="/illustrations/margin-target.jpg"
          alt=""
          aria-hidden="true"
          className="bp-illustration absolute -right-4 -bottom-6 h-44 w-44 object-contain opacity-[0.12]"
        />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-[#1E242B]">
                Resumo de Vendas (Entregues)
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#DDD6FE] bg-[#EDE9FE] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#6D28D9]">
                <PackageCheck className="h-3 w-3" />
                Somente Entregues
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#6B5E54]">
              Faturamento real, lucro líquido e desempenho por canal considerando apenas orçamentos entregues (por data de entrega)
            </p>
          </div>

          <button
            type="button"
            disabled={!data || items.length === 0}
            onClick={() => data && downloadDeliveredCsv(data)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#15803D] disabled:opacity-45 transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Exportar CSV (Excel)
          </button>
        </div>

        {/* Period Pills + Channel Filter */}
        <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE0D2] pt-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onPeriodChange(opt.value)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  period === opt.value
                    ? 'border-[#0369A1] bg-[#0369A1] text-white'
                    : 'border-[#E4D0BF] bg-[#FAF0E6]/80 text-[#5C5550] hover:border-[#D99B7B]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Store className="h-3.5 w-3.5 text-[#0369A1]" />
            <select
              value={channelFilter}
              onChange={(e) => onChannelFilterChange(e.target.value)}
              aria-label="Filtrar por canal de venda"
              className="rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-3 py-1.5 text-xs font-semibold text-[#1E242B] focus:border-[#0369A1] focus:outline-none cursor-pointer"
            >
              {CHANNEL_FILTER_OPTIONS.map((ch) => (
                <option key={ch.value} value={ch.value}>
                  {ch.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF]/85 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#0C4A6E]">
            <span className="font-medium">Faturamento Entregue</span>
            <Wallet className="h-4 w-4 text-[#0369A1]" />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#0369A1] tabular-nums">
            {formatBRL(kpis.revenue)}
          </p>
          <p className="mt-1 text-[11px] text-[#0C4A6E]">
            <strong>{kpis.ordersCount}</strong>{' '}
            {kpis.ordersCount === 1 ? 'venda entregue' : 'vendas entregues'} •{' '}
            <strong className="font-mono">{kpis.totalUnits}</strong>{' '}
            {kpis.totalUnits === 1 ? 'peça' : 'peças'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#86EFAC] bg-[#F0FDF4]/85 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#14532D]">
            <span className="font-medium">Lucro Líquido Real</span>
            <TrendingUp className="h-4 w-4 text-[#16A34A]" />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#16A34A] tabular-nums">
            +{formatBRL(kpis.netProfit)}
          </p>
          <p className="mt-1 text-[11px] text-[#15803D]">
            Margem média real:{' '}
            <strong className="font-mono">{kpis.averageMarginPct.toFixed(1)}%</strong>
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#6B5E54]">
            <span className="font-medium">Custo de Produção</span>
            <Receipt className="h-4 w-4 text-[#D97706]" />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#1E242B] tabular-nums">
            {formatBRL(kpis.productionCost)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#6B5E54] tabular-nums">
            {(kpis.totalWeightGrams / 1000).toFixed(2)}kg •{' '}
            {formatDuration(kpis.totalPrintMinutes)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#6B5E54]">
            <span className="font-medium">Ticket Médio</span>
            <BarChart3 className="h-4 w-4 text-[#6D28D9]" />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#1E242B] tabular-nums">
            {formatBRL(kpis.averageTicket)}
          </p>
          <p className="mt-1 text-[11px] text-[#6B5E54]">
            Lucro médio/venda:{' '}
            <strong className="font-mono text-[#16A34A]">
              {formatBRL(kpis.ordersCount > 0 ? kpis.netProfit / kpis.ordersCount : 0)}
            </strong>
          </p>
        </div>
      </div>

      {/* Charts Row: Evolution Chart + Sales Channels Breakdown */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Evolution Chart (Revenue vs Net Profit) */}
        <section className="xl:col-span-7 flex flex-col rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] p-5 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#1E242B]">
                Evolução de Vendas ({data?.granularity === 'day' ? 'por dia' : 'por mês'})
              </h2>
              <p className="text-[11px] text-[#6B5E54]">
                Comparativo entre Faturamento Bruto e Lucro Líquido das entregas
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium text-[#5C5550]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#0369A1]" />
                Faturamento
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#16A34A]" />
                Lucro Líquido
              </span>
            </div>
          </div>

          {loading ? (
            <div className="flex h-56 items-center justify-center text-xs text-[#6B5E54]">
              Carregando gráfico...
            </div>
          ) : series.length === 0 ? (
            <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-[#DFC6B2] bg-[#FAF0E6]/50 px-6 text-center">
              <BarChart3 className="h-8 w-8 text-[#B89F8D] mb-2" />
              <p className="text-xs font-bold text-[#1E242B]">
                Sem vendas entregues neste período
              </p>
              <p className="mt-1 text-[11px] text-[#6B5E54]">
                Marque seus orçamentos como <strong>Entregue</strong> na aba Orçamentos Salvos para vê-los aqui.
              </p>
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-between">
              {/* Hover detail strip */}
              <div className="mb-3 flex min-h-[28px] flex-wrap items-center justify-between gap-2 rounded-lg border border-[#EFE0D2] bg-[#FAF0E6]/75 px-3 py-1 text-[11px]">
                {hoveredPoint ? (
                  <>
                    <span className="font-mono font-bold text-[#1E242B]">
                      {hoveredPoint.label} ({hoveredPoint.ordersCount}{' '}
                      {hoveredPoint.ordersCount === 1 ? 'entrega' : 'entregas'})
                    </span>
                    <div className="flex items-center gap-3 font-mono tabular-nums">
                      <span className="text-[#0369A1] font-bold">
                        Fat: {formatBRL(hoveredPoint.revenue)}
                      </span>
                      <span className="text-[#5C5550]">
                        Custo: {formatBRL(hoveredPoint.cost)}
                      </span>
                      <span className="text-[#16A34A] font-bold">
                        Lucro: +{formatBRL(hoveredPoint.profit)}
                      </span>
                    </div>
                  </>
                ) : (
                  <span className="text-[#7A6B60]">
                    Passe o mouse sobre uma coluna para ver os valores detalhados
                  </span>
                )}
              </div>

              {/* Paired vertical bar chart */}
              <div className="relative h-52 w-full pt-2">
                {/* Horizontal gridlines */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-2 bottom-7 flex flex-col justify-between"
                >
                  {[1, 0.75, 0.5, 0.25, 0].map((ratio) => (
                    <div key={ratio} className="flex items-center gap-2">
                      <span className="w-16 text-right font-mono text-[9px] text-[#8C7B6E] tabular-nums">
                        {formatBRL(maxChartVal * ratio).replace(',00', '')}
                      </span>
                      <div className="h-px flex-1 bg-[#EFE0D2]" />
                    </div>
                  ))}
                </div>

                {/* Bars container */}
                <div className="relative z-10 flex h-full items-end gap-2 pl-18 pr-2 pb-7">
                  {series.map((pt) => {
                    const revH = Math.max(pt.revenue > 0 ? 4 : 0, (pt.revenue / maxChartVal) * 100);
                    const profH = Math.max(pt.profit > 0 ? 4 : 0, (pt.profit / maxChartVal) * 100);
                    const active = hoveredKey === pt.key;

                    return (
                      <div
                        key={pt.key}
                        onMouseEnter={() => setHoveredKey(pt.key)}
                        onMouseLeave={() => setHoveredKey(null)}
                        className={`group flex h-full flex-1 flex-col items-center justify-end rounded-t-lg px-1 transition-colors ${
                          active ? 'bg-[#F0F9FF]/80' : 'hover:bg-[#FAF0E6]/60'
                        }`}
                      >
                        <div className="flex h-full w-full max-w-[44px] items-end justify-center gap-1">
                          <div
                            style={{ height: `${revH}%` }}
                            className="w-1/2 rounded-t-md bg-[#0369A1] transition-all duration-300 group-hover:bg-[#0284C7]"
                            title={`Faturamento: ${formatBRL(pt.revenue)}`}
                          />
                          <div
                            style={{ height: `${profH}%` }}
                            className="w-1/2 rounded-t-md bg-[#16A34A] transition-all duration-300 group-hover:bg-[#22C55E]"
                            title={`Lucro: ${formatBRL(pt.profit)}`}
                          />
                        </div>
                        <span className="mt-1.5 font-mono text-[10px] font-semibold text-[#5C5550] whitespace-nowrap">
                          {pt.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Breakdown by Sales Channel */}
        <section className="xl:col-span-5 flex flex-col rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] p-5 shadow-xs">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-[#1E242B]">
              Desempenho por Canal de Vendas
            </h2>
            <p className="text-[11px] text-[#6B5E54]">
              Participação no faturamento e lucro líquido entregue por canal
            </p>
          </div>

          {byChannel.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#DFC6B2] bg-[#FAF0E6]/50 p-8 text-center">
              <Store className="h-7 w-7 text-[#B89F8D] mb-2" />
              <p className="text-xs font-semibold text-[#5C5550]">
                Nenhum canal com vendas entregues neste filtro
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {byChannel.map((ch) => {
                const color = CHANNEL_COLORS[ch.channelId] ?? '#0369A1';
                return (
                  <div
                    key={ch.channelId}
                    className="rounded-xl border border-[#EFE0D2] bg-[#FAF0E6]/60 p-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        <span className="font-bold text-[#1E242B] truncate">
                          {ch.channelName}
                        </span>
                        <span className="font-mono text-[10px] text-[#6B5E54]">
                          ({ch.ordersCount} {ch.ordersCount === 1 ? 'venda' : 'vendas'})
                        </span>
                      </div>
                      <span className="font-mono font-bold text-[#1E242B] tabular-nums shrink-0">
                        {formatBRL(ch.revenue)}
                      </span>
                    </div>

                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E8D7C8]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${Math.max(3, ch.sharePct)}%`, backgroundColor: color }}
                      />
                    </div>

                    <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] tabular-nums">
                      <span className="text-[#6B5E54]">
                        {ch.sharePct.toFixed(1)}% do faturamento • {ch.totalUnits} un.
                      </span>
                      <span className="font-bold text-[#16A34A]">
                        Lucro +{formatBRL(ch.profit)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Delivered Sales Table */}
      <section className="rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE0D2] px-5 py-3.5">
          <div>
            <h2 className="text-sm font-bold text-[#1E242B]">
              Vendas Entregues no Período ({items.length})
            </h2>
            <p className="text-[11px] text-[#6B5E54]">
              Detalhamento individual dos pedidos concluídos e entregues ao cliente
            </p>
          </div>
          {items.length === 0 && (
            <button
              type="button"
              onClick={onGoToQuotes}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#0369A1] bg-[#F0F9FF] px-3 py-1.5 text-xs font-semibold text-[#0369A1] hover:bg-[#E0F2FE] cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Gerenciar Orçamentos
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#6B5E54]">
            Nenhuma venda com status <strong>Entregue</strong> encontrada para os filtros selecionados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E8D7C8] bg-[#FAF0E6]/80 text-[10px] uppercase tracking-wider text-[#6B5E54]">
                <tr>
                  <th className="px-4 py-2.5">Pedido / Produto</th>
                  <th className="px-4 py-2.5">Cliente</th>
                  <th className="px-4 py-2.5">Canal</th>
                  <th className="px-4 py-2.5">Entregue em</th>
                  <th className="px-4 py-2.5 text-center">Qtd.</th>
                  <th className="px-4 py-2.5 text-right">Custo</th>
                  <th className="px-4 py-2.5 text-right">Faturamento</th>
                  <th className="px-4 py-2.5 text-right">Lucro Líquido</th>
                  <th className="px-4 py-2.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE0D2]">
                {items.map((q) => {
                  const deliveredDate = new Date(
                    q.deliveredAt || q.updatedAt || q.createdAt
                  ).toLocaleDateString('pt-BR');
                  return (
                    <tr
                      key={q.id}
                      className="transition-colors hover:bg-[#FAF0E6]/45"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {q.objectImageUrl ? (
                            <img
                              src={q.objectImageUrl}
                              alt={q.projectName}
                              className="h-9 w-9 shrink-0 rounded-lg border border-[#E4D0BF] object-cover bg-[#FAF0E6]"
                            />
                          ) : (
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-dashed border-[#DFC6B2] bg-[#FAF0E6] font-mono text-[9px] font-bold text-[#9B8C80]">
                              3D
                            </div>
                          )}
                          <div className="min-w-0">
                            <span className="block font-mono text-[10px] font-bold text-[#0369A1]">
                              {q.code}
                            </span>
                            <span className="block max-w-[220px] truncate font-semibold text-[#1E242B]">
                              {q.projectName}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#3B332E]">
                        {q.clientName || <span className="text-[#9B8C80]">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E8D7C8] bg-[#FAF0E6] px-2 py-0.5 text-[11px] font-medium text-[#4A3F38]">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{
                              backgroundColor: CHANNEL_COLORS[q.channelId] ?? '#0369A1',
                            }}
                          />
                          {q.channelName}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#5C5550] tabular-nums">
                        {deliveredDate}
                      </td>
                      <td className="px-4 py-3 text-center font-mono font-semibold text-[#1E242B] tabular-nums">
                        {q.totalUnits}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[#5C5550] tabular-nums">
                        {formatBRL(q.totalProductionCost)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-[#1E242B] tabular-nums">
                        {formatBRL(q.suggestedPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-[#16A34A] tabular-nums">
                        +{formatBRL(q.netProfit)}
                        <span className="block text-[10px] font-normal text-[#15803D]">
                          {q.effectiveMarginPct.toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onPrintQuote(q)}
                            title="Abrir PDF do orçamento"
                            className="rounded-md border border-[#E4D0BF] bg-white p-1.5 text-[#5C5550] hover:border-[#0369A1] hover:text-[#0369A1] cursor-pointer"
                          >
                            <FileText className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditQuote(q)}
                            title="Abrir na calculadora"
                            className="rounded-md border border-[#E4D0BF] bg-white p-1.5 text-[#5C5550] hover:border-[#0369A1] hover:text-[#0369A1] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
