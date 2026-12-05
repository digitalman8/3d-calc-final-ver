import { Router } from 'express';
import {
  createPrinter,
  deletePrinter,
  getPrinterById,
  getSettings,
  listPrinters,
  setDefaultPrinter,
  updatePrinter,
  updateSettings,
  type PrinterWritePayload,
} from '../printersDb.ts';

export const printersRouter = Router();

printersRouter.get('/', (_req, res) => {
  res.json(listPrinters());
});

printersRouter.get('/settings', (_req, res) => {
  res.json(getSettings());
});

printersRouter.put('/settings', (req, res) => {
  const kwhPrice = Number(req.body?.kwhPrice);
  if (!Number.isFinite(kwhPrice) || kwhPrice < 0) {
    res.status(400).json({ error: 'Tarifa kWh inválida' });
    return;
  }
  res.json(updateSettings({ kwhPrice }));
});

printersRouter.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID inválido' });
    return;
  }
  const item = getPrinterById(id);
  if (!item) {
    res.status(404).json({ error: 'Impressora não encontrada' });
    return;
  }
  res.json(item);
});

printersRouter.post('/', (req, res) => {
  const body = req.body as Partial<PrinterWritePayload>;
  if (!body || !body.name) {
    res.status(400).json({ error: 'Informe o nome da impressora' });
    return;
  }
  try {
    const created = createPrinter({
      name: body.name,
      brand: body.brand ?? '',
      model: body.model ?? '',
      formFactor: body.formFactor ?? 'bedslinger',
      imageUrl: body.imageUrl ?? '',
      powerWatts: body.powerWatts ?? 130,
      purchasePrice: body.purchasePrice ?? 2500,
      lifespanHours: body.lifespanHours ?? 3500,
      maintenancePerHour: body.maintenancePerHour ?? 0.25,
      buildVolumeX: body.buildVolumeX ?? 256,
      buildVolumeY: body.buildVolumeY ?? 256,
      buildVolumeZ: body.buildVolumeZ ?? 256,
      nozzleMm: body.nozzleMm ?? 0.4,
      isDefault: body.isDefault,
      notes: body.notes ?? '',
    });
    res.status(201).json(created);
  } catch (err) {
    console.error('Erro ao criar impressora:', err);
    res.status(500).json({ error: 'Erro interno ao salvar impressora' });
  }
});

printersRouter.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID inválido' });
    return;
  }
  const body = req.body as Partial<PrinterWritePayload>;
  if (!body || !body.name) {
    res.status(400).json({ error: 'Informe o nome da impressora' });
    return;
  }
  const updated = updatePrinter(id, {
    name: body.name,
    brand: body.brand ?? '',
    model: body.model ?? '',
    formFactor: body.formFactor ?? 'bedslinger',
    imageUrl: body.imageUrl ?? '',
    powerWatts: body.powerWatts ?? 130,
    purchasePrice: body.purchasePrice ?? 2500,
    lifespanHours: body.lifespanHours ?? 3500,
    maintenancePerHour: body.maintenancePerHour ?? 0.25,
    buildVolumeX: body.buildVolumeX,
    buildVolumeY: body.buildVolumeY,
    buildVolumeZ: body.buildVolumeZ,
    nozzleMm: body.nozzleMm,
    isDefault: body.isDefault,
    notes: body.notes ?? '',
  });
  if (!updated) {
    res.status(404).json({ error: 'Impressora não encontrada' });
    return;
  }
  res.json(updated);
});

printersRouter.patch('/:id/default', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID inválido' });
    return;
  }
  const updated = setDefaultPrinter(id);
  if (!updated) {
    res.status(404).json({ error: 'Impressora não encontrada' });
    return;
  }
  res.json(updated);
});

printersRouter.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID inválido' });
    return;
  }
  const deleted = deletePrinter(id);
  if (!deleted) {
    res.status(404).json({ error: 'Impressora não encontrada' });
    return;
  }
  res.status(204).send();
});
