import type {
  PrinterFormFactor,
  SavedPrinter,
  WorkshopSettings,
} from '../types/calculator';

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

export interface PrintersListResponse {
  items: SavedPrinter[];
  settings: WorkshopSettings;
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

export async function fetchPrinters(): Promise<PrintersListResponse> {
  const res = await fetch('/api/printers');
  return handleJson<PrintersListResponse>(res);
}

export async function updateWorkshopSettingsApi(
  kwhPrice: number
): Promise<WorkshopSettings> {
  const res = await fetch('/api/printers/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kwhPrice }),
  });
  return handleJson<WorkshopSettings>(res);
}

export async function createPrinterApi(
  payload: PrinterWritePayload
): Promise<SavedPrinter> {
  const res = await fetch('/api/printers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<SavedPrinter>(res);
}

export async function updatePrinterApi(
  id: number,
  payload: PrinterWritePayload
): Promise<SavedPrinter> {
  const res = await fetch(`/api/printers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<SavedPrinter>(res);
}

export async function setDefaultPrinterApi(id: number): Promise<SavedPrinter> {
  const res = await fetch(`/api/printers/${id}/default`, {
    method: 'PATCH',
  });
  return handleJson<SavedPrinter>(res);
}

export async function deletePrinterApi(id: number): Promise<void> {
  const res = await fetch(`/api/printers/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(`Erro ao excluir impressora (${res.status})`);
}
