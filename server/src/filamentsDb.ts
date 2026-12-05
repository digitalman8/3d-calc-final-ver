import { db } from './db.ts';

export type FilamentMaterial = 'PLA' | 'PLA+' | 'PETG' | 'ABS' | 'ASA' | 'TPU' | 'Resina';
export type FilamentFinish = 'Padrão' | 'Fosco' | 'Seda' | 'Brilhante' | 'Translúcido' | 'Metálico';

export const MATERIAL_DENSITIES: Record<FilamentMaterial, number> = {
  PLA: 1.24,
  'PLA+': 1.24,
  PETG: 1.27,
  ABS: 1.04,
  ASA: 1.07,
  TPU: 1.21,
  Resina: 1.15,
};

export interface FilamentRow {
  id: number;
  name: string;
  brand: string;
  material: FilamentMaterial;
  color_hex: string;
  finish: FilamentFinish;
  spool_weight_grams: number;
  remaining_grams: number;
  price_per_spool: number;
  price_per_kg: number;
  density: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface SavedFilament {
  id: number;
  name: string;
  brand: string;
  material: FilamentMaterial;
  colorHex: string;
  finish: FilamentFinish;
  spoolWeightGrams: number;
  remainingGrams: number;
  pricePerSpool: number;
  pricePerKg: number;
  density: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface FilamentWritePayload {
  name: string;
  brand?: string;
  material: FilamentMaterial;
  colorHex: string;
  finish?: FilamentFinish;
  spoolWeightGrams?: number;
  remainingGrams?: number;
  pricePerSpool: number;
  density?: number;
  notes?: string;
}

export interface FilamentsSummary {
  totalSpools: number;
  totalRemainingGrams: number;
  totalStockValue: number;
  lowStockCount: number;
}

db.exec(`
  CREATE TABLE IF NOT EXISTS filaments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    brand TEXT NOT NULL DEFAULT '',
    material TEXT NOT NULL DEFAULT 'PLA',
    color_hex TEXT NOT NULL DEFAULT '#1E293B',
    finish TEXT NOT NULL DEFAULT 'Padrão',
    spool_weight_grams REAL NOT NULL DEFAULT 1000,
    remaining_grams REAL NOT NULL DEFAULT 1000,
    price_per_spool REAL NOT NULL DEFAULT 120,
    price_per_kg REAL NOT NULL DEFAULT 120,
    density REAL NOT NULL DEFAULT 1.24,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_filaments_material ON filaments(material);
`);

function mapRow(row: FilamentRow): SavedFilament {
  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    material: row.material,
    colorHex: row.color_hex,
    finish: row.finish,
    spoolWeightGrams: row.spool_weight_grams,
    remainingGrams: row.remaining_grams,
    pricePerSpool: row.price_per_spool,
    pricePerKg: row.price_per_kg,
    density: row.density,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function seedDefaultFilamentsIfEmpty() {
  const countRow = db
    .prepare('SELECT COUNT(*) as total FROM filaments')
    .get() as { total: number } | undefined;

  if ((countRow?.total ?? 0) > 0) return;

  const defaults: FilamentWritePayload[] = [
    {
      name: 'Preto Fosco',
      brand: '3D Lab',
      material: 'PLA+',
      colorHex: '#1F242B',
      finish: 'Fosco',
      spoolWeightGrams: 1000,
      remainingGrams: 820,
      pricePerSpool: 125,
      notes: 'Uso geral / acabamento premium',
    },
    {
      name: 'Branco Neve',
      brand: 'Voolt3D',
      material: 'PLA',
      colorHex: '#F3F4F6',
      finish: 'Padrão',
      spoolWeightGrams: 1000,
      remainingGrams: 940,
      pricePerSpool: 112,
      notes: 'Decoração e luminárias',
    },
    {
      name: 'Cobre Seda',
      brand: 'Bambu Lab',
      material: 'PLA',
      colorHex: '#C97B53',
      finish: 'Seda',
      spoolWeightGrams: 1000,
      remainingGrams: 460,
      pricePerSpool: 145,
      notes: 'Vasos e peças decorativas',
    },
    {
      name: 'Azul Técnico',
      brand: 'GTMax',
      material: 'PETG',
      colorHex: '#0369A1',
      finish: 'Brilhante',
      spoolWeightGrams: 1000,
      remainingGrams: 680,
      pricePerSpool: 132,
      notes: 'Suportes e peças mecânicas',
    },
    {
      name: 'Cinza Grafite',
      brand: '3D Prime',
      material: 'ABS',
      colorHex: '#4B5563',
      finish: 'Fosco',
      spoolWeightGrams: 1000,
      remainingGrams: 175,
      pricePerSpool: 118,
      notes: 'Peças automotivas e térmicas',
    },
  ];

  for (const item of defaults) {
    createFilament(item);
  }
}

export function listFilaments(filters?: {
  search?: string;
  material?: string;
}): { items: SavedFilament[]; summary: FilamentsSummary } {
  const allRows = db
    .prepare('SELECT * FROM filaments ORDER BY material ASC, name ASC, id ASC')
    .all() as unknown as FilamentRow[];

  let totalRemainingGrams = 0;
  let totalStockValue = 0;
  let lowStockCount = 0;

  for (const r of allRows) {
    const rem = Math.max(0, r.remaining_grams);
    totalRemainingGrams += rem;
    totalStockValue += (rem / 1000) * r.price_per_kg;
    if (rem <= 200) lowStockCount += 1;
  }

  let filtered = allRows;
  if (filters?.material && filters.material !== 'todos') {
    filtered = filtered.filter((r) => r.material === filters.material);
  }
  if (filters?.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    filtered = filtered.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.brand.toLowerCase().includes(q) ||
        r.material.toLowerCase().includes(q) ||
        r.finish.toLowerCase().includes(q)
    );
  }

  return {
    items: filtered.map(mapRow),
    summary: {
      totalSpools: allRows.length,
      totalRemainingGrams,
      totalStockValue,
      lowStockCount,
    },
  };
}

export function getFilamentById(id: number): SavedFilament | null {
  const row = db
    .prepare('SELECT * FROM filaments WHERE id = ?')
    .get(id) as unknown as FilamentRow | undefined;
  return row ? mapRow(row) : null;
}

export function createFilament(payload: FilamentWritePayload): SavedFilament {
  const now = new Date().toISOString();
  const spoolWeight = Math.max(50, Number(payload.spoolWeightGrams) || 1000);
  const remaining =
    payload.remainingGrams !== undefined
      ? Math.max(0, Number(payload.remainingGrams))
      : spoolWeight;
  const pricePerSpool = Math.max(0, Number(payload.pricePerSpool) || 0);
  const pricePerKg = Math.round(((pricePerSpool / spoolWeight) * 1000) * 100) / 100;
  const density =
    Number(payload.density) || MATERIAL_DENSITIES[payload.material] || 1.24;

  const result = db
    .prepare(
      `INSERT INTO filaments (
        name, brand, material, color_hex, finish,
        spool_weight_grams, remaining_grams, price_per_spool,
        price_per_kg, density, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      payload.name.trim() || 'Filamento sem nome',
      (payload.brand ?? '').trim(),
      payload.material,
      payload.colorHex || '#1F242B',
      payload.finish || 'Padrão',
      spoolWeight,
      remaining,
      pricePerSpool,
      pricePerKg,
      density,
      (payload.notes ?? '').trim(),
      now,
      now
    );

  const inserted = getFilamentById(Number(result.lastInsertRowid));
  if (!inserted) throw new Error('Falha ao ler filamento recém-criado');
  return inserted;
}

export function updateFilament(
  id: number,
  payload: FilamentWritePayload
): SavedFilament | null {
  const existing = getFilamentById(id);
  if (!existing) return null;

  const now = new Date().toISOString();
  const spoolWeight = Math.max(50, Number(payload.spoolWeightGrams) || existing.spoolWeightGrams);
  const remaining =
    payload.remainingGrams !== undefined
      ? Math.max(0, Number(payload.remainingGrams))
      : existing.remainingGrams;
  const pricePerSpool = Math.max(0, Number(payload.pricePerSpool) || 0);
  const pricePerKg = Math.round(((pricePerSpool / spoolWeight) * 1000) * 100) / 100;
  const density =
    Number(payload.density) || MATERIAL_DENSITIES[payload.material] || existing.density;

  db.prepare(
    `UPDATE filaments SET
      name = ?,
      brand = ?,
      material = ?,
      color_hex = ?,
      finish = ?,
      spool_weight_grams = ?,
      remaining_grams = ?,
      price_per_spool = ?,
      price_per_kg = ?,
      density = ?,
      notes = ?,
      updated_at = ?
    WHERE id = ?`
  ).run(
    payload.name.trim() || existing.name,
    (payload.brand ?? '').trim(),
    payload.material,
    payload.colorHex || existing.colorHex,
    payload.finish || existing.finish,
    spoolWeight,
    remaining,
    pricePerSpool,
    pricePerKg,
    density,
    (payload.notes ?? '').trim(),
    now,
    id
  );

  return getFilamentById(id);
}

export function adjustFilamentStock(
  id: number,
  opts: { deltaGrams?: number; setRemainingGrams?: number }
): SavedFilament | null {
  const existing = getFilamentById(id);
  if (!existing) return null;

  let nextRemaining = existing.remainingGrams;
  if (opts.setRemainingGrams !== undefined) {
    nextRemaining = Math.max(0, Math.round(opts.setRemainingGrams * 10) / 10);
  } else if (opts.deltaGrams !== undefined) {
    nextRemaining = Math.max(
      0,
      Math.round((existing.remainingGrams + opts.deltaGrams) * 10) / 10
    );
  }

  db.prepare('UPDATE filaments SET remaining_grams = ?, updated_at = ? WHERE id = ?').run(
    nextRemaining,
    new Date().toISOString(),
    id
  );

  return getFilamentById(id);
}

export function deleteFilament(id: number): boolean {
  const result = db.prepare('DELETE FROM filaments WHERE id = ?').run(id);
  return Number(result.changes) > 0;
}

seedDefaultFilamentsIfEmpty();
