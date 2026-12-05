import { Router } from 'express';
import {
  adjustFilamentStock,
  createFilament,
  deleteFilament,
  getFilamentById,
  listFilaments,
  updateFilament,
  type FilamentWritePayload,
} from '../filamentsDb.ts';

export const filamentsRouter = Router();

filamentsRouter.get('/', (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const material = typeof req.query.material === 'string' ? req.query.material : undefined;
  res.json(listFilaments({ search, material }));
});

filamentsRouter.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID inválido' });
    return;
  }
  const item = getFilamentById(id);
  if (!item) {
    res.status(404).json({ error: 'Filamento não encontrado' });
    return;
  }
  res.json(item);
});

filamentsRouter.post('/', (req, res) => {
  const body = req.body as Partial<FilamentWritePayload>;
  if (!body || !body.name || !body.material) {
    res.status(400).json({ error: 'Informe nome e material do filamento' });
    return;
  }
  try {
    const created = createFilament({
      name: body.name,
      brand: body.brand ?? '',
      material: body.material,
      colorHex: body.colorHex ?? '#1F242B',
      finish: body.finish ?? 'Padrão',
      spoolWeightGrams: body.spoolWeightGrams ?? 1000,
      remainingGrams: body.remainingGrams,
      pricePerSpool: body.pricePerSpool ?? 120,
      density: body.density,
      notes: body.notes ?? '',
    });
    res.status(201).json(created);
  } catch (err) {
    console.error('Erro ao criar filamento:', err);
    res.status(500).json({ error: 'Erro interno ao salvar filamento' });
  }
});

filamentsRouter.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID inválido' });
    return;
  }
  const body = req.body as Partial<FilamentWritePayload>;
  if (!body || !body.name || !body.material) {
    res.status(400).json({ error: 'Informe nome e material do filamento' });
    return;
  }
  const updated = updateFilament(id, {
    name: body.name,
    brand: body.brand ?? '',
    material: body.material,
    colorHex: body.colorHex ?? '#1F242B',
    finish: body.finish ?? 'Padrão',
    spoolWeightGrams: body.spoolWeightGrams,
    remainingGrams: body.remainingGrams,
    pricePerSpool: body.pricePerSpool ?? 120,
    density: body.density,
    notes: body.notes ?? '',
  });
  if (!updated) {
    res.status(404).json({ error: 'Filamento não encontrado' });
    return;
  }
  res.json(updated);
});

filamentsRouter.patch('/:id/stock', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID inválido' });
    return;
  }
  const deltaGrams =
    typeof req.body?.deltaGrams === 'number' ? req.body.deltaGrams : undefined;
  const setRemainingGrams =
    typeof req.body?.setRemainingGrams === 'number'
      ? req.body.setRemainingGrams
      : undefined;

  if (deltaGrams === undefined && setRemainingGrams === undefined) {
    res.status(400).json({ error: 'Informe deltaGrams ou setRemainingGrams' });
    return;
  }

  const updated = adjustFilamentStock(id, { deltaGrams, setRemainingGrams });
  if (!updated) {
    res.status(404).json({ error: 'Filamento não encontrado' });
    return;
  }
  res.json(updated);
});

filamentsRouter.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID inválido' });
    return;
  }
  const deleted = deleteFilament(id);
  if (!deleted) {
    res.status(404).json({ error: 'Filamento não encontrado' });
    return;
  }
  res.status(204).send();
});
