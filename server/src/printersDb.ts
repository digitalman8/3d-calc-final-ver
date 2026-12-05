import { db, persistImageIfDataUrl } from './db.ts';

export type PrinterFormFactor = 'corexy' | 'bedslinger' | 'cantilever' | 'resin';

export interface PrinterRow {
  id: number;
  name: string;
  brand: string;
  model: string;
  form_factor: PrinterFormFactor;
  image_url: string;
  power_watts: number;
  purchase_price: number;
  lifespan_hours: number;
  maintenance_per_hour: number;
  depreciation_per_hour: number;
  build_volume_x: number;
  build_volume_y: number;
  build_volume_z: number;
  nozzle_mm: number;
  is_default: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface SavedPrinter {
  id: number;
  name: string;
  brand: string;
  model: string;
  formFactor: PrinterFormFactor;
  imageUrl: string;
  powerWatts: number;
  purchasePrice: number;
  lifespanHours: number;
  maintenancePerHour: number;
  depreciationPerHour: number;
  buildVolumeX: number;
  buildVolumeY: number;
  buildVolumeZ: number;
  nozzleMm: number;
  isDefault: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface PrinterWritePayload {
  name: string;
  brand?: string;
  model?: string;
  formFactor: PrinterFormFactor;
  imageUrl?: string;
  powerWatts: number;
  purchasePrice: number;
  lifespanHours: number;
  maintenancePerHour: number;
  buildVolumeX?: number;
  buildVolumeY?: number;
  buildVolumeZ?: number;
  nozzleMm?: number;
  isDefault?: boolean;
  notes?: string;
}

export interface WorkshopSettings {
  kwhPrice: number;
}

db.exec(`
  CREATE TABLE IF NOT EXISTS printers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    brand TEXT NOT NULL DEFAULT '',
    model TEXT NOT NULL DEFAULT '',
    form_factor TEXT NOT NULL DEFAULT 'bedslinger',
    image_url TEXT NOT NULL DEFAULT '',
    power_watts REAL NOT NULL DEFAULT 130,
    purchase_price REAL NOT NULL DEFAULT 2500,
    lifespan_hours REAL NOT NULL DEFAULT 3000,
    maintenance_per_hour REAL NOT NULL DEFAULT 0.25,
    depreciation_per_hour REAL NOT NULL DEFAULT 1.08,
    build_volume_x INTEGER NOT NULL DEFAULT 256,
    build_volume_y INTEGER NOT NULL DEFAULT 256,
    build_volume_z INTEGER NOT NULL DEFAULT 256,
    nozzle_mm REAL NOT NULL DEFAULT 0.4,
    is_default INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

export function getSettings(): WorkshopSettings {
  const row = db
    .prepare("SELECT value FROM app_settings WHERE key = 'kwh_price'")
    .get() as { value: string } | undefined;
  const kwhPrice = row ? parseFloat(row.value) : 0.95;
  return {
    kwhPrice: Number.isFinite(kwhPrice) && kwhPrice >= 0 ? kwhPrice : 0.95,
  };
}

export function updateSettings(patch: Partial<WorkshopSettings>): WorkshopSettings {
  if (patch.kwhPrice !== undefined) {
    const clean = Math.max(0, Number(patch.kwhPrice) || 0);
    db.prepare(
      "INSERT INTO app_settings (key, value) VALUES ('kwh_price', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
    ).run(String(clean));
  }
  return getSettings();
}

function computeDepreciationPerHour(
  purchasePrice: number,
  lifespanHours: number,
  maintenancePerHour: number
): number {
  const safeHours = Math.max(100, lifespanHours);
  const raw = purchasePrice / safeHours + Math.max(0, maintenancePerHour);
  return Math.round(raw * 100) / 100;
}

function mapRow(row: PrinterRow): SavedPrinter {
  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    model: row.model,
    formFactor: row.form_factor,
    imageUrl: row.image_url,
    powerWatts: row.power_watts,
    purchasePrice: row.purchase_price,
    lifespanHours: row.lifespan_hours,
    maintenancePerHour: row.maintenance_per_hour,
    depreciationPerHour: row.depreciation_per_hour,
    buildVolumeX: row.build_volume_x,
    buildVolumeY: row.build_volume_y,
    buildVolumeZ: row.build_volume_z,
    nozzleMm: row.nozzle_mm,
    isDefault: row.is_default === 1,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function seedDefaultPrintersIfEmpty() {
  const countRow = db
    .prepare('SELECT COUNT(*) as total FROM printers')
    .get() as { total: number } | undefined;

  if ((countRow?.total ?? 0) > 0) return;

  createPrinter({
    name: 'Bambu Lab A1',
    brand: 'Bambu Lab',
    model: 'A1',
    formFactor: 'bedslinger',
    powerWatts: 130,
    purchasePrice: 3200,
    lifespanHours: 3500,
    maintenancePerHour: 0.25,
    buildVolumeX: 256,
    buildVolumeY: 256,
    buildVolumeZ: 256,
    nozzleMm: 0.4,
    isDefault: true,
    notes: 'Principal para PLA / PETG com AMS Lite',
  });

  createPrinter({
    name: 'Creality K1C',
    brand: 'Creality',
    model: 'K1C',
    formFactor: 'corexy',
    powerWatts: 175,
    purchasePrice: 3600,
    lifespanHours: 3500,
    maintenancePerHour: 0.3,
    buildVolumeX: 220,
    buildVolumeY: 220,
    buildVolumeZ: 250,
    nozzleMm: 0.4,
    isDefault: false,
    notes: 'Fechada — ideal para ABS, ASA e peças técnicas',
  });
}

export function listPrinters(): { items: SavedPrinter[]; settings: WorkshopSettings } {
  const rows = db
    .prepare('SELECT * FROM printers ORDER BY is_default DESC, name ASC, id ASC')
    .all() as unknown as PrinterRow[];
  return {
    items: rows.map(mapRow),
    settings: getSettings(),
  };
}

export function getPrinterById(id: number): SavedPrinter | null {
  const row = db
    .prepare('SELECT * FROM printers WHERE id = ?')
    .get(id) as unknown as PrinterRow | undefined;
  return row ? mapRow(row) : null;
}

export function createPrinter(payload: PrinterWritePayload): SavedPrinter {
  const now = new Date().toISOString();
  const storedImage = persistImageIfDataUrl(payload.imageUrl);
  const purchasePrice = Math.max(0, Number(payload.purchasePrice) || 0);
  const lifespanHours = Math.max(100, Number(payload.lifespanHours) || 3000);
  const maintenancePerHour = Math.max(0, Number(payload.maintenancePerHour) || 0);
  const depPerHour = computeDepreciationPerHour(
    purchasePrice,
    lifespanHours,
    maintenancePerHour
  );

  // If first printer or explicitly requested default, clear previous defaults
  const existingCount = (
    db.prepare('SELECT COUNT(*) as total FROM printers').get() as { total: number }
  ).total;
  const shouldBeDefault = payload.isDefault === true || existingCount === 0;
  if (shouldBeDefault) {
    db.prepare('UPDATE printers SET is_default = 0').run();
  }

  const result = db
    .prepare(
      `INSERT INTO printers (
        name, brand, model, form_factor, image_url,
        power_watts, purchase_price, lifespan_hours, maintenance_per_hour, depreciation_per_hour,
        build_volume_x, build_volume_y, build_volume_z, nozzle_mm,
        is_default, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      payload.name.trim() || 'Impressora 3D',
      (payload.brand ?? '').trim(),
      (payload.model ?? '').trim(),
      payload.formFactor || 'bedslinger',
      storedImage,
      Math.max(10, Number(payload.powerWatts) || 130),
      purchasePrice,
      lifespanHours,
      maintenancePerHour,
      depPerHour,
      Math.max(50, Math.round(Number(payload.buildVolumeX) || 256)),
      Math.max(50, Math.round(Number(payload.buildVolumeY) || 256)),
      Math.max(50, Math.round(Number(payload.buildVolumeZ) || 256)),
      Number(payload.nozzleMm) || 0.4,
      shouldBeDefault ? 1 : 0,
      (payload.notes ?? '').trim(),
      now,
      now
    );

  const created = getPrinterById(Number(result.lastInsertRowid));
  if (!created) throw new Error('Falha ao ler impressora recém-criada');
  return created;
}

export function updatePrinter(
  id: number,
  payload: PrinterWritePayload
): SavedPrinter | null {
  const existing = getPrinterById(id);
  if (!existing) return null;

  const now = new Date().toISOString();
  const storedImage = persistImageIfDataUrl(payload.imageUrl);
  const purchasePrice = Math.max(0, Number(payload.purchasePrice) || 0);
  const lifespanHours = Math.max(100, Number(payload.lifespanHours) || 3000);
  const maintenancePerHour = Math.max(0, Number(payload.maintenancePerHour) || 0);
  const depPerHour = computeDepreciationPerHour(
    purchasePrice,
    lifespanHours,
    maintenancePerHour
  );

  const isDefault = payload.isDefault ?? existing.isDefault;
  if (isDefault) {
    db.prepare('UPDATE printers SET is_default = 0 WHERE id != ?').run(id);
  }

  db.prepare(
    `UPDATE printers SET
      name = ?,
      brand = ?,
      model = ?,
      form_factor = ?,
      image_url = ?,
      power_watts = ?,
      purchase_price = ?,
      lifespan_hours = ?,
      maintenance_per_hour = ?,
      depreciation_per_hour = ?,
      build_volume_x = ?,
      build_volume_y = ?,
      build_volume_z = ?,
      nozzle_mm = ?,
      is_default = ?,
      notes = ?,
      updated_at = ?
    WHERE id = ?`
  ).run(
    payload.name.trim() || existing.name,
    (payload.brand ?? '').trim(),
    (payload.model ?? '').trim(),
    payload.formFactor || existing.formFactor,
    storedImage,
    Math.max(10, Number(payload.powerWatts) || existing.powerWatts),
    purchasePrice,
    lifespanHours,
    maintenancePerHour,
    depPerHour,
    Math.max(50, Math.round(Number(payload.buildVolumeX) || existing.buildVolumeX)),
    Math.max(50, Math.round(Number(payload.buildVolumeY) || existing.buildVolumeY)),
    Math.max(50, Math.round(Number(payload.buildVolumeZ) || existing.buildVolumeZ)),
    Number(payload.nozzleMm) || existing.nozzleMm,
    isDefault ? 1 : 0,
    (payload.notes ?? '').trim(),
    now,
    id
  );

  return getPrinterById(id);
}

export function setDefaultPrinter(id: number): SavedPrinter | null {
  const existing = getPrinterById(id);
  if (!existing) return null;
  db.prepare('UPDATE printers SET is_default = 0').run();
  db.prepare('UPDATE printers SET is_default = 1, updated_at = ? WHERE id = ?').run(
    new Date().toISOString(),
    id
  );
  return getPrinterById(id);
}

export function deletePrinter(id: number): boolean {
  const existing = getPrinterById(id);
  if (!existing) return false;
  const result = db.prepare('DELETE FROM printers WHERE id = ?').run(id);
  if (Number(result.changes) > 0 && existing.isDefault) {
    const first = db
      .prepare('SELECT id FROM printers ORDER BY id ASC LIMIT 1')
      .get() as { id: number } | undefined;
    if (first) {
      db.prepare('UPDATE printers SET is_default = 1 WHERE id = ?').run(first.id);
    }
  }
  return Number(result.changes) > 0;
}

seedDefaultPrintersIfEmpty();
