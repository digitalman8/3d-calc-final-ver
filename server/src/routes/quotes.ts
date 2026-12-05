import { Router } from 'express';
import {
  createQuote,
  deleteQuote,
  duplicateQuote,
  getDeliveredSalesSummary,
  getQuoteById,
  listQuotes,
  updateQuote,
  updateQuoteStatus,
  VALID_STATUSES,
  type QuoteStatus,
  type QuoteWritePayload,
} from '../db.ts';

export const quotesRouter = Router();

quotesRouter.get('/', (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const month = typeof req.query.month === 'string' ? req.query.month : undefined;

  const data = listQuotes({ search, status, month });
  res.json(data);
});

quotesRouter.get('/sales-summary', (req, res) => {
  const period = typeof req.query.period === 'string' ? req.query.period : 'this_month';
  const channel = typeof req.query.channel === 'string' ? req.query.channel : undefined;
  res.json(getDeliveredSalesSummary({ period, channel }));
});

quotesRouter.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID de orçamento inválido' });
    return;
  }
  const quote = getQuoteById(id);
  if (!quote) {
    res.status(404).json({ error: 'Orçamento não encontrado' });
    return;
  }
  res.json(quote);
});

quotesRouter.post('/', (req, res) => {
  const body = req.body as Partial<QuoteWritePayload>;
  if (!body || !body.state || typeof body.suggestedPrice !== 'number') {
    res.status(400).json({ error: 'Dados do orçamento incompletos' });
    return;
  }

  try {
    const created = createQuote({
      clientName: body.clientName ?? '',
      projectName: body.projectName ?? 'Projeto 3D',
      objectImageUrl: body.objectImageUrl ?? '',
      status: body.status,
      channelId: body.channelId ?? 'direct_pix',
      channelName: body.channelName ?? 'Venda Direta (PIX)',
      totalUnits: body.totalUnits ?? 1,
      totalWeightGrams: body.totalWeightGrams ?? 0,
      totalPrintMinutes: body.totalPrintMinutes ?? 0,
      totalProductionCost: body.totalProductionCost ?? 0,
      suggestedPrice: body.suggestedPrice,
      unitSuggestedPrice: body.unitSuggestedPrice ?? body.suggestedPrice,
      netProfit: body.netProfit ?? 0,
      effectiveMarginPct: body.effectiveMarginPct ?? 0,
      notes: body.notes ?? '',
      state: body.state,
    });
    res.status(201).json(created);
  } catch (err) {
    console.error('Erro ao criar orçamento:', err);
    res.status(500).json({ error: 'Erro interno ao salvar orçamento' });
  }
});

quotesRouter.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID de orçamento inválido' });
    return;
  }
  const body = req.body as Partial<QuoteWritePayload>;
  if (!body || !body.state || typeof body.suggestedPrice !== 'number') {
    res.status(400).json({ error: 'Dados do orçamento incompletos' });
    return;
  }

  try {
    const updated = updateQuote(id, {
      clientName: body.clientName ?? '',
      projectName: body.projectName ?? 'Projeto 3D',
      objectImageUrl: body.objectImageUrl ?? '',
      status: body.status,
      channelId: body.channelId ?? 'direct_pix',
      channelName: body.channelName ?? 'Venda Direta (PIX)',
      totalUnits: body.totalUnits ?? 1,
      totalWeightGrams: body.totalWeightGrams ?? 0,
      totalPrintMinutes: body.totalPrintMinutes ?? 0,
      totalProductionCost: body.totalProductionCost ?? 0,
      suggestedPrice: body.suggestedPrice,
      unitSuggestedPrice: body.unitSuggestedPrice ?? body.suggestedPrice,
      netProfit: body.netProfit ?? 0,
      effectiveMarginPct: body.effectiveMarginPct ?? 0,
      notes: body.notes,
      state: body.state,
    });
    if (!updated) {
      res.status(404).json({ error: 'Orçamento não encontrado' });
      return;
    }
    res.json(updated);
  } catch (err) {
    console.error('Erro ao atualizar orçamento:', err);
    res.status(500).json({ error: 'Erro interno ao atualizar orçamento' });
  }
});

quotesRouter.patch('/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const status = req.body?.status as QuoteStatus | undefined;

  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID inválido' });
    return;
  }
  if (!status || !VALID_STATUSES.includes(status)) {
    res.status(400).json({ error: 'Status inválido' });
    return;
  }

  const updated = updateQuoteStatus(id, status);
  if (!updated) {
    res.status(404).json({ error: 'Orçamento não encontrado' });
    return;
  }
  res.json(updated);
});

quotesRouter.post('/:id/duplicate', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID inválido' });
    return;
  }
  const duplicated = duplicateQuote(id);
  if (!duplicated) {
    res.status(404).json({ error: 'Orçamento não encontrado' });
    return;
  }
  res.status(201).json(duplicated);
});

quotesRouter.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID inválido' });
    return;
  }
  const deleted = deleteQuote(id);
  if (!deleted) {
    res.status(404).json({ error: 'Orçamento não encontrado' });
    return;
  }
  res.status(204).send();
});
