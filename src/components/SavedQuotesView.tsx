import { useMemo } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  FolderOpen,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  UploadCloud,
  Wallet,
} from 'lucide-react';
import type { QuoteStatus, QuotesSummary, SavedQuote } from '../types/calculator';
import { formatBRL, formatDuration } from '../utils/pricingEngine';

export const STATUS_META: Record<
  QuoteStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  orcado: {
    label: 'Orçado',
    badgeClass: 'bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]',
    dotClass: 'bg-[#0EA5E9]',
  },
  aprovado: {
    label: 'Aprovado',
    badgeClass: 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]',
    dotClass: 'bg-[#16A34A]',
  },
  produzindo: {
    label: 'Produzindo',
    badgeClass: 'bg-[#FEF3C7] text-[#B45309] border-[#FCD34D]',
    dotClass: 'bg-[#D97706]',
  },
  entregue: {
    label: 'Entregue',
    badgeClass: 'bg-[#EDE9FE] text-[#6D28D9] border-[#DDD6FE]',
    dotClass: 'bg-[#7C3AED]',
  },
  cancelado: {
    label: 'Cancelado',
    badgeClass: 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]',
    dotClass: 'bg-[#DC2626]',
  },
};

const ALL_STATUSES: QuoteStatus[] = [
  'orcado',
  'aprovado',
  'produzindo',
  'entregue',
  'cancelado',
];

interface SavedQuotesViewProps {
  quotes: SavedQuote[];
  summary: QuotesSummary;
  loading: boolean;
  apiError: string | null;
  search: string;
  statusFilter: string;
  monthFilter: string;
  legacyLocalCount: number;
  onSearchChange: (val: string) => void;
  onStatusFilterChange: (val: string) => void;
  onMonthFilterChange: (val: string) => void;
  onEditQuote: (quote: SavedQuote) => void;
  onStatusChange: (id: number, status: QuoteStatus) => void;
  onDuplicateQuote: (id: number) => void;
  onDeleteQuote: (id: number) => void;
  onPrintQuote: (quote: SavedQuote) => void;
  onNewQuote: () => void;
  onMigrateLegacy: () => void;
}

export function SavedQuotesView({
  quotes,
  summary,
  loading,
  apiError,
  search,
  statusFilter,
  monthFilter,
  legacyLocalCount,
  onSearchChange,
  onStatusFilterChange,
  onMonthFilterChange,
  onEditQuote,
  onStatusChange,
  onDuplicateQuote,
  onDeleteQuote,
  onPrintQuote,
  onNewQuote,
  onMigrateLegacy,
}: SavedQuotesViewProps) {
  const monthOptions = useMemo(() => {
    const now = new Date();
    const list: Array<{ value: string; label: string }> = [
      { value: '', label: 'Todos os meses' },
    ];
    for (let i = 0; i < 6; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
      list.push({ value: val, label: label.charAt(0).toUpperCase() + label.slice(1) });
    }
    return list;
  }, []);

  return (
    <div className="space-y-4">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-[#1E242B]">
            Orçamentos Salvos
          </h1>
          <p className="text-xs text-[#6B5E54]">
            Gerencie propostas, acompanhe aprovações e emita PDFs para seus clientes (banco SQLite local)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={monthFilter}
            onChange={(e) => onMonthFilterChange(e.target.value)}
            aria-label="Filtrar por mês"
            className="rounded-lg border border-[#E4D0BF] bg-[#FFFBF6] px-3 py-2 text-xs font-medium text-[#1E242B] focus:border-[#0369A1] focus:outline-none cursor-pointer"
          >
            {monthOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onNewQuote}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0369A1] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#075985] transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Nova Simulação
          </button>
        </div>
      </div>

      {/* Legacy localStorage migration banner */}
      {legacyLocalCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E]">
          <div className="flex items-center gap-2">
            <UploadCloud className="h-4 w-4 text-[#D97706]" />
            <span>
              Encontramos <strong>{legacyLocalCount}</strong> orçamento(s) salvo(s) localmente no
              navegador durante o mockup. Deseja importar para o banco SQLite?
            </span>
          </div>
          <button
            type="button"
            onClick={onMigrateLegacy}
            className="rounded-lg bg-[#D97706] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#B45309] cursor-pointer"
          >
            Importar para o Banco
          </button>
        </div>
      )}

      {/* API Error notice */}
      {apiError && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]">
          <strong>API indisponível:</strong> {apiError}. Verifique se o backend está rodando com{' '}
          <code className="font-mono">npm run dev</code>.
        </div>
      )}

      {/* Financial Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#6B5E54]">
            <span>Total no Período</span>
            <FileText className="h-4 w-4 text-[#0369A1]" />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#1E242B] tabular-nums">
            {summary.totalCount}
          </p>
          <p className="mt-0.5 text-[11px] text-[#6B5E54]">
            {summary.byStatus.produzindo} em produção • {summary.byStatus.entregue} entregues
          </p>
        </div>

        <div className="rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF]/80 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#0C4A6E]">
            <span>Em Aberto (Orçados)</span>
            <Clock className="h-4 w-4 text-[#0369A1]" />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#0369A1] tabular-nums">
            {formatBRL(summary.openTotal)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#0C4A6E]">
            {summary.openCount} {summary.openCount === 1 ? 'proposta aguardando' : 'propostas aguardando'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#86EFAC] bg-[#F0FDF4]/85 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#14532D]">
            <span>Confirmado / Faturado</span>
            <Wallet className="h-4 w-4 text-[#16A34A]" />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#15803D] tabular-nums">
            {formatBRL(summary.confirmedTotal)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#15803D]">
            {summary.confirmedCount} {summary.confirmedCount === 1 ? 'pedido aprovado' : 'pedidos aprovados'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#6B5E54]">
            <span>Lucro Líquido Confirmado</span>
            <TrendingUp className="h-4 w-4 text-[#16A34A]" />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#16A34A] tabular-nums">
            +{formatBRL(summary.confirmedProfit)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#6B5E54]">
            Aprovado + Produzindo + Entregue
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] p-3.5 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A6B60]" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por cliente, peça, código (ORC-...) ou canal..."
            className="w-full rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] py-2 pl-9 pr-3 text-xs text-[#1E242B] placeholder:text-[#A39285] focus:border-[#0369A1] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onStatusFilterChange('todos')}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === 'todos'
                ? 'border-[#0369A1] bg-[#0369A1] text-white'
                : 'border-[#E4D0BF] bg-[#FAF0E6] text-[#5C5550] hover:border-[#D99B7B]'
            }`}
          >
            Todos ({summary.totalCount})
          </button>
          {ALL_STATUSES.map((st) => {
            const meta = STATUS_META[st];
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => onStatusFilterChange(st)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#1E242B] bg-[#1E242B] text-white'
                    : 'border-[#E4D0BF] bg-[#FFFDFB] text-[#5C5550] hover:border-[#D99B7B]'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                {meta.label} ({summary.byStatus[st] ?? 0})
              </button>
            );
          })}
        </div>
      </div>

      {/* Quotes List */}
      {loading ? (
        <div className="rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] p-10 text-center text-xs text-[#6B5E54]">
          Carregando orçamentos...
        </div>
      ) : quotes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFC6B2] bg-[#FFFBF6] py-14 px-6 text-center">
          <FolderOpen className="h-10 w-10 text-[#B89F8D] mb-2.5" />
          <p className="text-sm font-bold text-[#1E242B]">
            Nenhum orçamento encontrado
          </p>
          <p className="mt-1 max-w-sm text-xs text-[#6B5E54]">
            {search || statusFilter !== 'todos'
              ? 'Tente limpar os filtros ou buscar outro termo.'
              : 'Crie sua primeira simulação de preço e clique em "Salvar Orçamento" para vê-la aqui.'}
          </p>
          <button
            type="button"
            onClick={onNewQuote}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#15803D] cursor-pointer"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Ir para Simulação de Preço
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 2xl:grid-cols-3">
          {quotes.map((q) => {
            const stMeta = STATUS_META[q.status] ?? STATUS_META.orcado;
            return (
              <article
                key={q.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E4D0BF] bg-[#FFFBF6] p-4 shadow-xs transition-colors hover:border-[#D99B7B]"
              >
                <div>
                  {/* Card Top Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {q.objectImageUrl ? (
                        <img
                          src={q.objectImageUrl}
                          alt={q.projectName}
                          className="h-14 w-14 shrink-0 rounded-xl border border-[#E4D0BF] object-cover bg-[#FAF0E6]"
                        />
                      ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-dashed border-[#DFC6B2] bg-[#FAF0E6] font-mono text-[10px] font-bold text-[#9B8C80]">
                          3D
                        </div>
                      )}

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10px] font-bold text-[#0369A1]">
                            {q.code}
                          </span>
                          <span className="rounded bg-[#FAF0E6] border border-[#E8D7C8] px-1.5 py-0.2 text-[10px] font-medium text-[#5C5550]">
                            {q.channelName}
                          </span>
                        </div>
                        <h3 className="mt-0.5 text-sm font-bold text-[#1E242B] truncate">
                          {q.projectName}
                        </h3>
                        <p className="text-xs text-[#6B5E54] truncate">
                          {q.clientName ? `Cliente: ${q.clientName}` : 'Sem cliente informado'}
                        </p>
                      </div>
                    </div>

                    {/* 1-click Status Selector */}
                    <select
                      value={q.status}
                      onChange={(e) => onStatusChange(q.id, e.target.value as QuoteStatus)}
                      aria-label={`Alterar status de ${q.code}`}
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold cursor-pointer focus:outline-none ${stMeta.badgeClass}`}
                    >
                      {ALL_STATUSES.map((st) => (
                        <option key={st} value={st} className="bg-white text-[#1E242B]">
                          {STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Specs + Financial Strip */}
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-[#E8D7C8] bg-[#FAF0E6]/70 p-2.5 text-xs">
                    <div>
                      <span className="block text-[10px] uppercase text-[#6B5E54]">
                        Preço Final
                      </span>
                      <span className="font-mono text-sm font-bold text-[#1E242B] tabular-nums">
                        {formatBRL(q.suggestedPrice)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-[#6B5E54]">Custo</span>
                      <span className="font-mono text-sm font-semibold text-[#5C5550] tabular-nums">
                        {formatBRL(q.totalProductionCost)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block text-[10px] uppercase text-[#15803D]">Lucro</span>
                      <span className="font-mono text-sm font-bold text-[#16A34A] tabular-nums">
                        +{formatBRL(q.netProfit)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#6B5E54] tabular-nums">
                    <span>
                      {q.totalUnits} un. • {q.totalWeightGrams.toFixed(0)}g •{' '}
                      {formatDuration(q.totalPrintMinutes)}
                    </span>
                    <span>{new Date(q.createdAt).toLocaleDateString('pt-BR')}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFE0D2] pt-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditQuote(q)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0369A1] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#075985] cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => onPrintQuote(q)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E4D0BF] bg-[#FFFDFB] px-2.5 py-1.5 text-xs font-semibold text-[#3B332E] hover:border-[#0369A1] hover:text-[#0369A1] cursor-pointer"
                    >
                      <FileText className="h-3 w-3" />
                      PDF
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onDuplicateQuote(q.id)}
                      title="Duplicar orçamento"
                      className="rounded-lg p-1.5 text-[#6B5E54] hover:bg-[#FAF0E6] hover:text-[#0369A1] cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteQuote(q.id)}
                      title="Excluir orçamento"
                      className="rounded-lg p-1.5 text-[#9B8C80] hover:bg-[#FEE2E2] hover:text-[#DC2626] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
