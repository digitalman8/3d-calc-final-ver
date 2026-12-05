import type {
  FilamentFinish,
  FilamentMaterial,
  FilamentsSummary,
  SavedFilament,
} from '../types/calculator';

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

export interface FilamentsListResponse {
  items: SavedFilament[];
  summary: FilamentsSummary;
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

export async function fetchFilaments(params?: {
  search?: string;
  material?: string;
}): Promise<FilamentsListResponse> {
  const qs = new URLSearchParams();
  if (params?.search?.trim()) qs.set('search', params.search.trim());
  if (params?.material && params.material !== 'todos') qs.set('material', params.material);

  const queryStr = qs.toString();
  const res = await fetch(`/api/filaments${queryStr ? `?${queryStr}` : ''}`);
  return handleJson<FilamentsListResponse>(res);
}

export async function createFilamentApi(
  payload: FilamentWritePayload
): Promise<SavedFilament> {
  const res = await fetch('/api/filaments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<SavedFilament>(res);
}

export async function updateFilamentApi(
  id: number,
  payload: FilamentWritePayload
): Promise<SavedFilament> {
  const res = await fetch(`/api/filaments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<SavedFilament>(res);
}

export async function adjustFilamentStockApi(
  id: number,
  opts: { deltaGrams?: number; setRemainingGrams?: number }
): Promise<SavedFilament> {
  const res = await fetch(`/api/filaments/${id}/stock`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(opts),
  });
  return handleJson<SavedFilament>(res);
}

export async function deleteFilamentApi(id: number): Promise<void> {
  const res = await fetch(`/api/filaments/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(`Erro ao excluir filamento (${res.status})`);
}
