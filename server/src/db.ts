import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_ROOT = path.resolve(__dirname, '..');

export const DATA_DIR = path.join(SERVER_ROOT, 'data');
export const UPLOADS_DIR = path.join(SERVER_ROOT, 'uploads');
export const DB_PATH = path.join(DATA_DIR, 'calc3d.db');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export type QuoteStatus =
  | 'orcado'
  | 'aprovado'
  | 'produzindo'
  | 'entregue'
  | 'cancelado';

export const VALID_STATUSES: QuoteStatus[] = [
  'orcado',
  'aprovado',
  'produzindo',
  'entregue',
  'cancelado',
];

export interface QuoteRow {
  id: number;
  code: string;
  client_name: string;
  project_name: string;
  object_image_url: string;
  status: QuoteStatus;
  channel_id: string;
  channel_name: string;
  total_units: number;
  total_weight_grams: number;
  total_print_minutes: number;
  total_production_cost: number;
  suggested_price: number;
  unit_suggested_price: number;
  net_profit: number;
  effective_margin_pct: number;
  notes: string;
  state_json: string;
  created_at: string;
  updated_at: string;
  delivered_at: string | null;
}

export interface QuoteRecord {
  id: number;
  code: string;
  clientName: string;
  projectName: string;
  objectImageUrl: string;
  status: QuoteStatus;
  channelId: string;
  channelName: string;
  totalUnits: number;
  totalWeightGrams: number;
  totalPrintMinutes: number;
  totalProductionCost: number;
  suggestedPrice: number;
  unitSuggestedPrice: number;
  netProfit: number;
  effectiveMarginPct: number;
  notes: string;
  state: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  deliveredAt: string | null;
}

export interface QuoteWritePayload {
  clientName: string;
  projectName: string;
  objectImageUrl?: string;
  status?: QuoteStatus;
  channelId: string;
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
  state: Record<string, unknown>;
}

export interface QuotesSummary {
  totalCount: number;
  openCount: number;
  openTotal: number;
  confirmedCount: number;
  confirmedTotal: number;
  confirmedProfit: number;
  byStatus: Record<QuoteStatus, number>;
}

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
  CREATE TABLE IF NOT EXISTS quotes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    client_name TEXT NOT NULL DEFAULT '',
    project_name TEXT NOT NULL,
    object_image_url TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'orcado',
    channel_id TEXT NOT NULL DEFAULT 'direct_pix',
    channel_name TEXT NOT NULL DEFAULT 'Venda Direta (PIX)',
    total_units INTEGER NOT NULL DEFAULT 1,
    total_weight_grams REAL NOT NULL DEFAULT 0,
    total_print_minutes INTEGER NOT NULL DEFAULT 0,
    total_production_cost REAL NOT NULL DEFAULT 0,
    suggested_price REAL NOT NULL DEFAULT 0,
    unit_suggested_price REAL NOT NULL DEFAULT 0,
    net_profit REAL NOT NULL DEFAULT 0,
    effective_margin_pct REAL NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    state_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_quotes_status ON quotes(status);
  CREATE INDEX IF NOT EXISTS idx_quotes_created_at ON quotes(created_at DESC);
`);

// Auto-migration for delivered_at column on existing SQLite databases
{
  const cols = db.prepare('PRAGMA table_info(quotes)').all() as Array<{ name: string }>;
  const hasDeliveredAt = cols.some((c) => c.name === 'delivered_at');
  if (!hasDeliveredAt) {
    db.exec('ALTER TABLE quotes ADD COLUMN delivered_at TEXT;');
    db.exec(
      "UPDATE quotes SET delivered_at = updated_at WHERE status = 'entregue' AND delivered_at IS NULL;"
    );
  }
  db.exec('CREATE INDEX IF NOT EXISTS idx_quotes_delivered_at ON quotes(delivered_at DESC);');
}

/**
 * Persists base64 raster data URLs (png/jpg/webp/gif) into server/uploads/
 * so SQLite stays compact and fast. Returns the public /uploads/<file> path.
 */
export function persistImageIfDataUrl(rawUrl?: string): string {
  if (!rawUrl) return '';
  const match = rawUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
  if (!match) return rawUrl;

  const rawExt = match[1].toLowerCase();
  const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
  const buffer = Buffer.from(match[2], 'base64');
  const filename = `obj-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const fullPath = path.join(UPLOADS_DIR, filename);
  fs.writeFileSync(fullPath, buffer);
  return `/uploads/${filename}`;
}

function mapRow(row: QuoteRow): QuoteRecord {
  let parsedState: Record<string, unknown> = {};
  try {
    parsedState = JSON.parse(row.state_json);
  } catch {
    parsedState = {};
  }

  return {
    id: row.id,
    code: row.code,
    clientName: row.client_name,
    projectName: row.project_name,
    objectImageUrl: row.object_image_url,
    status: row.status,
    channelId: row.channel_id,
    channelName: row.channel_name,
    totalUnits: row.total_units,
    totalWeightGrams: row.total_weight_grams,
    totalPrintMinutes: row.total_print_minutes,
    totalProductionCost: row.total_production_cost,
    suggestedPrice: row.suggested_price,
    unitSuggestedPrice: row.unit_suggested_price,
    netProfit: row.net_profit,
    effectiveMarginPct: row.effective_margin_pct,
    notes: row.notes,
    state: parsedState,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deliveredAt: row.delivered_at ?? null,
  };
}

function generateNextCode(): string {
  const row = db
    .prepare('SELECT MAX(id) as maxId FROM quotes')
    .get() as { maxId: number | null } | undefined;
  const nextNum = (row?.maxId ?? 0) + 1;
  return `ORC-${String(nextNum).padStart(4, '0')}`;
}

export function listQuotes(filters?: {
  search?: string;
  status?: string;
  month?: string; // YYYY-MM
}): { items: QuoteRecord[]; summary: QuotesSummary } {
  const allRows = db
    .prepare('SELECT * FROM quotes ORDER BY datetime(created_at) DESC, id DESC')
    .all() as unknown as QuoteRow[];

  const monthFilter = filters?.month?.trim();
  const monthRows = monthFilter
    ? allRows.filter((r) => r.created_at.startsWith(monthFilter))
    : allRows;

  // Compute summary on the month slice (before status/search narrowing so summary stays informative)
  const byStatus: Record<QuoteStatus, number> = {
    orcado: 0,
    aprovado: 0,
    produzindo: 0,
    entregue: 0,
    cancelado: 0,
  };

  let openCount = 0;
  let openTotal = 0;
  let confirmedCount = 0;
  let confirmedTotal = 0;
  let confirmedProfit = 0;

  for (const r of monthRows) {
    if (r.status in byStatus) byStatus[r.status] += 1;
    if (r.status === 'orcado') {
      openCount += 1;
      openTotal += r.suggested_price;
    } else if (
      r.status === 'aprovado' ||
      r.status === 'produzindo' ||
      r.status === 'entregue'
    ) {
      confirmedCount += 1;
      confirmedTotal += r.suggested_price;
      confirmedProfit += r.net_profit;
    }
  }

  let filtered = monthRows;
  if (filters?.status && filters.status !== 'todos') {
    filtered = filtered.filter((r) => r.status === filters.status);
  }
  if (filters?.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    filtered = filtered.filter(
      (r) =>
        r.project_name.toLowerCase().includes(q) ||
        r.client_name.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.channel_name.toLowerCase().includes(q)
    );
  }

  return {
    items: filtered.map(mapRow),
    summary: {
      totalCount: monthRows.length,
      openCount,
      openTotal,
      confirmedCount,
      confirmedTotal,
      confirmedProfit,
      byStatus,
    },
  };
}

export function getQuoteById(id: number): QuoteRecord | null {
  const row = db
    .prepare('SELECT * FROM quotes WHERE id = ?')
    .get(id) as unknown as QuoteRow | undefined;
  return row ? mapRow(row) : null;
}

export function createQuote(payload: QuoteWritePayload): QuoteRecord {
  const now = new Date().toISOString();
  const code = generateNextCode();
  const storedImage = persistImageIfDataUrl(payload.objectImageUrl);
  const stateCopy = { ...payload.state, objectImageUrl: storedImage };
  const status: QuoteStatus =
    payload.status && VALID_STATUSES.includes(payload.status) ? payload.status : 'orcado';

  const deliveredAt = status === 'entregue' ? now : null;

  const result = db
    .prepare(
      `INSERT INTO quotes (
        code, client_name, project_name, object_image_url, status,
        channel_id, channel_name, total_units, total_weight_grams,
        total_print_minutes, total_production_cost, suggested_price,
        unit_suggested_price, net_profit, effective_margin_pct,
        notes, state_json, created_at, updated_at, delivered_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      code,
      payload.clientName.trim(),
      payload.projectName.trim() || 'Projeto 3D',
      storedImage,
      status,
      payload.channelId,
      payload.channelName,
      Math.max(1, Math.round(payload.totalUnits)),
      Number(payload.totalWeightGrams) || 0,
      Math.max(0, Math.round(payload.totalPrintMinutes)),
      Number(payload.totalProductionCost) || 0,
      Number(payload.suggestedPrice) || 0,
      Number(payload.unitSuggestedPrice) || 0,
      Number(payload.netProfit) || 0,
      Number(payload.effectiveMarginPct) || 0,
      (payload.notes ?? '').trim(),
      JSON.stringify(stateCopy),
      now,
      now,
      deliveredAt
    );

  const insertedId = Number(result.lastInsertRowid);
  const created = getQuoteById(insertedId);
  if (!created) throw new Error('Falha ao ler orçamento recém-criado');
  return created;
}

export function updateQuote(id: number, payload: QuoteWritePayload): QuoteRecord | null {
  const existing = getQuoteById(id);
  if (!existing) return null;

  const now = new Date().toISOString();
  const storedImage = persistImageIfDataUrl(payload.objectImageUrl);
  const stateCopy = { ...payload.state, objectImageUrl: storedImage };
  const status: QuoteStatus =
    payload.status && VALID_STATUSES.includes(payload.status)
      ? payload.status
      : existing.status;

  const deliveredAt =
    status === 'entregue' ? existing.deliveredAt ?? now : null;

  db.prepare(
    `UPDATE quotes SET
      client_name = ?,
      project_name = ?,
      object_image_url = ?,
      status = ?,
      channel_id = ?,
      channel_name = ?,
      total_units = ?,
      total_weight_grams = ?,
      total_print_minutes = ?,
      total_production_cost = ?,
      suggested_price = ?,
      unit_suggested_price = ?,
      net_profit = ?,
      effective_margin_pct = ?,
      notes = ?,
      state_json = ?,
      updated_at = ?,
      delivered_at = ?
    WHERE id = ?`
  ).run(
    payload.clientName.trim(),
    payload.projectName.trim() || 'Projeto 3D',
    storedImage,
    status,
    payload.channelId,
    payload.channelName,
    Math.max(1, Math.round(payload.totalUnits)),
    Number(payload.totalWeightGrams) || 0,
    Math.max(0, Math.round(payload.totalPrintMinutes)),
    Number(payload.totalProductionCost) || 0,
    Number(payload.suggestedPrice) || 0,
    Number(payload.unitSuggestedPrice) || 0,
    Number(payload.netProfit) || 0,
    Number(payload.effectiveMarginPct) || 0,
    (payload.notes ?? existing.notes ?? '').trim(),
    JSON.stringify(stateCopy),
    now,
    deliveredAt,
    id
  );

  return getQuoteById(id);
}

export function updateQuoteStatus(id: number, status: QuoteStatus): QuoteRecord | null {
  if (!VALID_STATUSES.includes(status)) {
    throw new Error('Status inválido');
  }
  const existing = getQuoteById(id);
  if (!existing) return null;

  const now = new Date().toISOString();
  const deliveredAt = status === 'entregue' ? existing.deliveredAt ?? now : null;

  db.prepare(
    'UPDATE quotes SET status = ?, updated_at = ?, delivered_at = ? WHERE id = ?'
  ).run(status, now, deliveredAt, id);
  return getQuoteById(id);
}

export type SalesPeriod =
  | 'this_month'
  | 'last_month'
  | 'last_3_months'
  | 'this_year'
  | 'all';

export interface SalesTimePoint {
  key: string;
  label: string;
  revenue: number;
  profit: number;
  cost: number;
  ordersCount: number;
}

export interface SalesChannelBreakdown {
  channelId: string;
  channelName: string;
  ordersCount: number;
  totalUnits: number;
  revenue: number;
  cost: number;
  profit: number;
  sharePct: number;
}

export interface DeliveredSalesSummaryResponse {
  period: SalesPeriod;
  granularity: 'day' | 'month';
  kpis: {
    revenue: number;
    productionCost: number;
    netProfit: number;
    averageTicket: number;
    averageMarginPct: number;
    ordersCount: number;
    totalUnits: number;
    totalWeightGrams: number;
    totalPrintMinutes: number;
  };
  series: SalesTimePoint[];
  byChannel: SalesChannelBreakdown[];
  items: QuoteRecord[];
}

const MONTH_SHORT_PT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

export function getDeliveredSalesSummary(opts?: {
  period?: string;
  channel?: string;
}): DeliveredSalesSummaryResponse {
  const validPeriods: SalesPeriod[] = [
    'this_month',
    'last_month',
    'last_3_months',
    'this_year',
    'all',
  ];
  const period: SalesPeriod = validPeriods.includes(opts?.period as SalesPeriod)
    ? (opts?.period as SalesPeriod)
    : 'this_month';

  const now = new Date();
  let startDate: Date | null = null;
  let endDate: Date | null = null;

  if (period === 'this_month') {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  } else if (period === 'last_month') {
    startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
    endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
  } else if (period === 'last_3_months') {
    startDate = new Date(now.getFullYear(), now.getMonth() - 2, 1, 0, 0, 0, 0);
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  } else if (period === 'this_year') {
    startDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
  }

  const rows = db
    .prepare(
      "SELECT * FROM quotes WHERE status = 'entregue' ORDER BY datetime(COALESCE(delivered_at, updated_at)) DESC, id DESC"
    )
    .all() as unknown as QuoteRow[];

  const channelFilter = opts?.channel && opts.channel !== 'todos' ? opts.channel : null;

  const filteredRows = rows.filter((row) => {
    if (channelFilter && row.channel_id !== channelFilter) return false;
    const rawDate = row.delivered_at || row.updated_at || row.created_at;
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) return period === 'all';
    if (startDate && d < startDate) return false;
    if (endDate && d > endDate) return false;
    return true;
  });

  const items = filteredRows.map(mapRow);

  // KPIs
  let revenue = 0;
  let productionCost = 0;
  let netProfit = 0;
  let totalUnits = 0;
  let totalWeightGrams = 0;
  let totalPrintMinutes = 0;

  for (const item of items) {
    revenue += item.suggestedPrice;
    productionCost += item.totalProductionCost;
    netProfit += item.netProfit;
    totalUnits += item.totalUnits;
    totalWeightGrams += item.totalWeightGrams;
    totalPrintMinutes += item.totalPrintMinutes;
  }

  const ordersCount = items.length;
  const averageTicket = ordersCount > 0 ? revenue / ordersCount : 0;
  const averageMarginPct = revenue > 0 ? (netProfit / revenue) * 100 : 0;

  // Channel breakdown
  const channelMap = new Map<string, SalesChannelBreakdown>();
  for (const item of items) {
    const existing = channelMap.get(item.channelId) ?? {
      channelId: item.channelId,
      channelName: item.channelName,
      ordersCount: 0,
      totalUnits: 0,
      revenue: 0,
      cost: 0,
      profit: 0,
      sharePct: 0,
    };
    existing.ordersCount += 1;
    existing.totalUnits += item.totalUnits;
    existing.revenue += item.suggestedPrice;
    existing.cost += item.totalProductionCost;
    existing.profit += item.netProfit;
    channelMap.set(item.channelId, existing);
  }

  const byChannel = Array.from(channelMap.values())
    .map((ch) => ({
      ...ch,
      sharePct: revenue > 0 ? (ch.revenue / revenue) * 100 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  // Time series (daily for 1-month ranges, monthly for multi-month ranges)
  const granularity: 'day' | 'month' =
    period === 'this_month' || period === 'last_month' ? 'day' : 'month';

  const bucketMap = new Map<string, SalesTimePoint>();

  // Pre-seed clean calendar buckets for multi-month views so chart always looks structured
  if (period === 'last_3_months') {
    for (let i = 2; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = `${MONTH_SHORT_PT[d.getMonth()]}/${String(d.getFullYear()).slice(-2)}`;
      bucketMap.set(key, { key, label, revenue: 0, profit: 0, cost: 0, ordersCount: 0 });
    }
  } else if (period === 'this_year') {
    for (let m = 0; m <= now.getMonth(); m++) {
      const key = `${now.getFullYear()}-${String(m + 1).padStart(2, '0')}`;
      const label = MONTH_SHORT_PT[m];
      bucketMap.set(key, { key, label, revenue: 0, profit: 0, cost: 0, ordersCount: 0 });
    }
  }

  for (const item of items) {
    const rawDate = item.deliveredAt || item.updatedAt || item.createdAt;
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) continue;

    let key: string;
    let label: string;
    if (granularity === 'day') {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(
        2,
        '0'
      )}`;
    } else {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      label = `${MONTH_SHORT_PT[d.getMonth()]}/${String(d.getFullYear()).slice(-2)}`;
    }

    const pt = bucketMap.get(key) ?? {
      key,
      label,
      revenue: 0,
      profit: 0,
      cost: 0,
      ordersCount: 0,
    };
    pt.revenue += item.suggestedPrice;
    pt.profit += item.netProfit;
    pt.cost += item.totalProductionCost;
    pt.ordersCount += 1;
    bucketMap.set(key, pt);
  }

  const series = Array.from(bucketMap.values()).sort((a, b) => a.key.localeCompare(b.key));

  return {
    period,
    granularity,
    kpis: {
      revenue,
      productionCost,
      netProfit,
      averageTicket,
      averageMarginPct,
      ordersCount,
      totalUnits,
      totalWeightGrams,
      totalPrintMinutes,
    },
    series,
    byChannel,
    items,
  };
}

export function duplicateQuote(id: number): QuoteRecord | null {
  const existing = getQuoteById(id);
  if (!existing) return null;

  return createQuote({
    clientName: existing.clientName,
    projectName: `${existing.projectName} (Cópia)`,
    objectImageUrl: existing.objectImageUrl,
    status: 'orcado',
    channelId: existing.channelId,
    channelName: existing.channelName,
    totalUnits: existing.totalUnits,
    totalWeightGrams: existing.totalWeightGrams,
    totalPrintMinutes: existing.totalPrintMinutes,
    totalProductionCost: existing.totalProductionCost,
    suggestedPrice: existing.suggestedPrice,
    unitSuggestedPrice: existing.unitSuggestedPrice,
    netProfit: existing.netProfit,
    effectiveMarginPct: existing.effectiveMarginPct,
    notes: existing.notes,
    state: existing.state,
  });
}

export function checkpointDatabase(): void {
  try {
    db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  } catch {
    // ignore if busy
  }
}

export function deleteQuote(id: number): boolean {
  const result = db.prepare('DELETE FROM quotes WHERE id = ?').run(id);
  return Number(result.changes) > 0;
}
