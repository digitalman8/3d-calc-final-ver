import type {
  ChannelId,
  DeliveredSalesSummary,
  QuoteState,
  QuoteStatus,
  QuotesSummary,
  SalesPeriod,
  SavedQuote,
} from '../types/calculator';

export interface QuoteWritePayload {
  clientName: string;
  projectName: string;
  objectImageUrl?: string;
  status?: QuoteStatus;
  channelId: ChannelId;
  channelName: string;
  totalUnits: number;
  totalWeightGrams: number;
  totalPrintMinutes: number;
  totalProductionCost: number;
  suggestedPrice: number;
  unitSuggestedPrice: number;
  netProfit: number;
  effectiveMarginPct: number;
  notes?: string;
  state: QuoteState;
}

export interface QuotesListResponse {
  items: SavedQuote[];
  summary: QuotesSummary;
}

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Erro ${res.status}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export async function fetchQuotes(params?: {
  search?: string;
  status?: string;
  month?: string;
}): Promise<QuotesListResponse> {
  const qs = new URLSearchParams();
  if (params?.search?.trim()) qs.set('search', params.search.trim());
  if (params?.status && params.status !== 'todos') qs.set('status', params.status);
  if (params?.month) qs.set('month', params.month);

  const queryStr = qs.toString();
  const res = await fetch(`/api/quotes${queryStr ? `?${queryStr}` : ''}`);
  return handleJson<QuotesListResponse>(res);
}

export async function fetchSalesSummary(params: {
  period: SalesPeriod;
  channel?: string;
}): Promise<DeliveredSalesSummary> {
  const qs = new URLSearchParams();
  qs.set('period', params.period);
  if (params.channel && params.channel !== 'todos') qs.set('channel', params.channel);
  const res = await fetch(`/api/quotes/sales-summary?${qs.toString()}`);
  return handleJson<DeliveredSalesSummary>(res);
}

export async function createQuoteApi(payload: QuoteWritePayload): Promise<SavedQuote> {
  const res = await fetch('/api/quotes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<SavedQuote>(res);
}

export async function updateQuoteApi(
  id: number,
  payload: QuoteWritePayload
): Promise<SavedQuote> {
  const res = await fetch(`/api/quotes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<SavedQuote>(res);
}

export async function updateQuoteStatusApi(
  id: number,
  status: QuoteStatus
): Promise<SavedQuote> {
  const res = await fetch(`/api/quotes/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  return handleJson<SavedQuote>(res);
}

export async function duplicateQuoteApi(id: number): Promise<SavedQuote> {
  const res = await fetch(`/api/quotes/${id}/duplicate`, {
    method: 'POST',
  });
  return handleJson<SavedQuote>(res);
}

export async function deleteQuoteApi(id: number): Promise<void> {
  const res = await fetch(`/api/quotes/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    throw new Error(`Erro ao excluir orçamento (${res.status})`);
  }
}
