import JSZip from 'jszip';
import type { FilamentMaterial } from '../types/calculator';

export interface ParsedModelData {
  projectName: string;
  sourceLabel: string;
  weightGrams: number;
  printHours: number;
  printMinutes: number;
  material?: FilamentMaterial;
  slicerDetected?: string;
  imageUrl?: string;
  note: string;
}

function parseTimeStringToMinutes(raw: string): number {
  let totalMinutes = 0;
  const days = raw.match(/(\d+)\s*d/i);
  const hours = raw.match(/(\d+)\s*h/i);
  const mins = raw.match(/(\d+)\s*m(?!s)/i);
  const secs = raw.match(/(\d+)\s*s/i);
  if (days) totalMinutes += Number(days[1]) * 24 * 60;
  if (hours) totalMinutes += Number(hours[1]) * 60;
  if (mins) totalMinutes += Number(mins[1]);
  if (secs && totalMinutes === 0) totalMinutes += Math.ceil(Number(secs[1]) / 60);
  return totalMinutes;
}

function detectMaterial(text: string): FilamentMaterial | undefined {
  const upper = text.toUpperCase();
  if (upper.includes('PETG')) return 'PETG';
  if (upper.includes('ASA')) return 'ASA';
  if (upper.includes('ABS')) return 'ABS';
  if (upper.includes('TPU')) return 'TPU';
  if (upper.includes('PLA+')) return 'PLA+';
  if (upper.includes('PLA')) return 'PLA';
  return undefined;
}

function extractGcodeThumbnail(text: string): string | undefined {
  // PrusaSlicer / OrcaSlicer / Bambu Studio embed base64 thumbnails between "; thumbnail begin" and "; thumbnail end"
  const match = text.match(
    /;\s*thumbnail\s+begin[^\r\n]*\r?\n([\s\S]*?);\s*thumbnail\s+end/i
  );
  if (!match) return undefined;
  const base64 = match[1].replace(/^\s*;\s*/gm, '').replace(/\s+/g, '');
  if (base64.length < 40) return undefined;
  return `data:image/png;base64,${base64}`;
}

function extractGcodeMetadata(text: string, fileName: string): ParsedModelData {
  const lines = text.split(/\r?\n/);
  const sample = [
    ...lines.slice(0, 180),
    ...lines.slice(Math.max(180, lines.length - 180)),
  ].join('\n');

  let weightGrams = 0;
  let totalMinutes = 0;
  let slicerDetected = 'Fatiador G-code';

  if (/BambuStudio/i.test(sample)) slicerDetected = 'Bambu Studio';
  else if (/OrcaSlicer/i.test(sample)) slicerDetected = 'OrcaSlicer';
  else if (/PrusaSlicer/i.test(sample)) slicerDetected = 'PrusaSlicer';
  else if (/Cura_SteamEngine/i.test(sample)) slicerDetected = 'UltiMaker Cura';

  const weightMatch =
    sample.match(/total\s+filament\s+weight\s*\[g\]\s*[:=]\s*([\d.,\s]+)/i) ||
    sample.match(/filament\s+used\s*\[g\]\s*[:=]\s*([\d.,\s]+)/i) ||
    sample.match(/total\s+filament\s+used\s*\[g\]\s*[:=]\s*([\d.,\s]+)/i);

  if (weightMatch) {
    const nums = weightMatch[1]
      .split(',')
      .map((s) => parseFloat(s.trim()))
      .filter((n) => !Number.isNaN(n));
    weightGrams = Math.round(nums.reduce((a, b) => a + b, 0) * 10) / 10;
  } else {
    const curaMeters = sample.match(/Filament\s+used\s*:\s*([\d.]+)\s*m/i);
    if (curaMeters) {
      weightGrams = Math.round(parseFloat(curaMeters[1]) * 2.98 * 10) / 10;
    }
  }

  const timeStrMatch =
    sample.match(/estimated\s+printing\s+time[^:=]*[:=]\s*([^\r\n]+)/i) ||
    sample.match(/total\s+estimated\s+time\s*[:=]\s*([^\r\n]+)/i);

  if (timeStrMatch) {
    totalMinutes = parseTimeStringToMinutes(timeStrMatch[1]);
  } else {
    const curaSec = sample.match(/^;TIME:(\d+)/m);
    if (curaSec) {
      totalMinutes = Math.max(1, Math.round(Number(curaSec[1]) / 60));
    }
  }

  const materialMatch = sample.match(/filament_type\s*[:=]\s*([^\r\n]+)/i);
  const material = materialMatch ? detectMaterial(materialMatch[1]) : detectMaterial(sample);
  const imageUrl = extractGcodeThumbnail(text.slice(0, 120000));

  const cleanName = fileName.replace(/\.(gcode|gco|g)$/i, '').replace(/[_-]+/g, ' ').trim();
  const printHours = Math.floor(totalMinutes / 60);
  const printMinutes = totalMinutes % 60;

  return {
    projectName: cleanName || 'Peça G-code',
    sourceLabel: `Arquivo ${fileName}`,
    weightGrams: weightGrams > 0 ? weightGrams : 45,
    printHours: totalMinutes > 0 ? printHours : 2,
    printMinutes: totalMinutes > 0 ? printMinutes : 15,
    material,
    slicerDetected,
    imageUrl,
    note:
      weightGrams > 0 || totalMinutes > 0
        ? `Metadados extraídos de ${slicerDetected} automaticamente.`
        : `Arquivo lido, mas sem comentários de peso/tempo — valores estimados preenchidos.`,
  };
}

async function extract3mfThumbnail(zip: JSZip): Promise<string | undefined> {
  const candidates = [
    zip.file(/Metadata\/plate_1\.png$/i)[0],
    zip.file(/Metadata\/thumbnail\.png$/i)[0],
    zip.file(/Auxiliaries\/\.thumbnails\/.*\.png$/i)[0],
    zip.file(/\.png$/i)[0],
  ].filter(Boolean);

  const imgFile = candidates[0];
  if (!imgFile) return undefined;
  try {
    const b64 = await imgFile.async('base64');
    return `data:image/png;base64,${b64}`;
  } catch {
    return undefined;
  }
}

export async function parseUploadedFile(file: File): Promise<ParsedModelData> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.gcode') || lower.endsWith('.gco') || lower.endsWith('.g')) {
    const text = await file.text();
    return extractGcodeMetadata(text, file.name);
  }

  if (lower.endsWith('.3mf')) {
    try {
      const zip = await JSZip.loadAsync(file);
      const thumb = await extract3mfThumbnail(zip);
      const sliceInfo = zip.file(/slice_info\.config$/i)[0];
      if (sliceInfo) {
        const xml = await sliceInfo.async('string');
        const weightMatch = xml.match(/key="weight"\s+value="([\d.]+)"/i);
        const predMatch = xml.match(/key="prediction"\s+value="(\d+)"/i);
        const typeMatch = xml.match(/type="([^"]+)"/i);

        const weightGrams = weightMatch ? Math.round(parseFloat(weightMatch[1]) * 10) / 10 : 0;
        const totalSeconds = predMatch ? parseInt(predMatch[1], 10) : 0;
        const totalMinutes = Math.max(1, Math.round(totalSeconds / 60));

        if (weightGrams > 0 || totalSeconds > 0) {
          return {
            projectName: file.name.replace(/\.3mf$/i, '').replace(/[_-]+/g, ' ').trim(),
            sourceLabel: `Projeto 3MF (${file.name})`,
            weightGrams: weightGrams || 60,
            printHours: Math.floor(totalMinutes / 60),
            printMinutes: totalMinutes % 60,
            material: typeMatch ? detectMaterial(typeMatch[1]) : 'PLA',
            slicerDetected: '3MF Fatiado (Bambu / Orca)',
            imageUrl: thumb,
            note: 'Peso, tempo e miniatura extraídos do arquivo 3MF fatiado.',
          };
        }
      }

      const gcodeFile = zip.file(/\.gcode$/i)[0];
      if (gcodeFile) {
        const gcodeText = await gcodeFile.async('string');
        const parsed = extractGcodeMetadata(gcodeText, file.name);
        return { ...parsed, imageUrl: parsed.imageUrl ?? thumb };
      }

      const estGrams = Math.max(15, Math.min(350, Math.round(file.size / 18000)));
      const estMins = Math.max(30, Math.round(estGrams * 2.4));
      return {
        projectName: file.name.replace(/\.3mf$/i, '').replace(/[_-]+/g, ' ').trim(),
        sourceLabel: `Malha 3MF (${file.name})`,
        weightGrams: estGrams,
        printHours: Math.floor(estMins / 60),
        printMinutes: estMins % 60,
        material: 'PLA',
        imageUrl: thumb,
        note: '3MF sem fatiamento interno — peso e tempo estimados (ajuste se necessário).',
      };
    } catch {
      // Fallback below
    }
  }

  const estGrams = Math.max(12, Math.min(400, Math.round(file.size / 22000)));
  const estMins = Math.max(25, Math.round(estGrams * 2.5));
  return {
    projectName: file.name.replace(/\.(stl|obj|3mf)$/i, '').replace(/[_-]+/g, ' ').trim(),
    sourceLabel: `Malha 3D (${file.name})`,
    weightGrams: estGrams,
    printHours: Math.floor(estMins / 60),
    printMinutes: estMins % 60,
    material: 'PLA',
    note: 'Arquivo de malha lido. Para precisão exata, envie o .gcode ou .3mf fatiado.',
  };
}

export interface ExtractedLinkResponse {
  platform: string;
  title?: string;
  imageUrl?: string;
  weightGrams?: number;
  printHours?: number;
  printMinutes?: number;
  material?: FilamentMaterial;
  sourceUrl: string;
  note: string;
}

/**
 * Calls the local Express backend (/api/extract-link) to fetch real HTML/OpenGraph/Next.js
 * metadata from MakerWorld, Printables, Thingiverse, Cults3D, etc. without browser CORS limits.
 */
export async function extractLinkViaBackend(
  rawUrl: string
): Promise<ExtractedLinkResponse | null> {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const res = await fetch('/api/extract-link', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: trimmed }),
  });

  if (!res.ok) {
    return null;
  }
  return (await res.json()) as ExtractedLinkResponse;
}

/**
 * Fetches preview image + title via local backend extractor (falls back cleanly if offline).
 */
export async function fetchImageFromLink(rawUrl: string): Promise<{
  imageUrl?: string;
  title?: string;
}> {
  const normalized = rawUrl.trim().startsWith('http')
    ? rawUrl.trim()
    : `https://${rawUrl.trim()}`;

  if (/\.(png|jpe?g|webp|gif|avif)(\?.*)?$/i.test(normalized)) {
    return { imageUrl: normalized };
  }

  try {
    const extracted = await extractLinkViaBackend(normalized);
    if (extracted) {
      return { imageUrl: extracted.imageUrl, title: extracted.title };
    }
  } catch {
    // fallback below
  }

  return {};
}

export function parseModelLink(rawUrl: string): ParsedModelData | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = url.hostname.toLowerCase();
    const segments = url.pathname.split('/').filter(Boolean);
    const lastSlug = segments[segments.length - 1] || 'modelo-3d';

    let platform = 'Link Externo';
    if (host.includes('makerworld')) platform = 'MakerWorld';
    else if (host.includes('printables')) platform = 'Printables';
    else if (host.includes('thingiverse')) platform = 'Thingiverse';
    else if (host.includes('cults3d')) platform = 'Cults3D';
    else if (host.includes('thangs')) platform = 'Thangs';

    const readableName = lastSlug
      .replace(/^\d+-/, '')
      .replace(/-\d+$/, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .trim();

    const hash = Array.from(lastSlug).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const weightGrams = 35 + (hash % 145);
    const totalMinutes = Math.round(weightGrams * 2.3);

    return {
      projectName: readableName || `Modelo ${platform}`,
      sourceLabel: `${platform} (Link)`,
      weightGrams,
      printHours: Math.floor(totalMinutes / 60),
      printMinutes: totalMinutes % 60,
      material: 'PLA',
      note: `Link ${platform} identificado! Tentando puxar a primeira imagem da página...`,
    };
  } catch {
    return null;
  }
}

function makePresetSvgThumb(svgBody: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="14" fill="#F9EFE6"/>${svgBody}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const DEMO_MODEL_PRESETS: Array<ParsedModelData & { url: string; tag: string }> = [
  {
    tag: 'MakerWorld • Suporte Headset',
    url: 'https://makerworld.com/en/models/418290-suporte-headset-minimalista',
    projectName: 'Suporte Headset Minimalista',
    sourceLabel: 'MakerWorld (Demo)',
    weightGrams: 118,
    printHours: 3,
    printMinutes: 45,
    material: 'PLA+',
    imageUrl: makePresetSvgThumb(
      `<path d="M34 96h52l-6-8H40z" fill="#0369A1"/><path d="M56 36h8v52h-8z" fill="#0EA5E9"/><path d="M36 42c0-13 11-22 24-22s24 9 24 22v10h-8V42c0-8-7-14-16-14s-16 6-16 14v10h-8z" fill="#1E293B"/>`
    ),
    note: 'Preset MakerWorld carregado (PLA+, 118g, 3h45).',
  },
  {
    tag: 'Printables • Suporte Roteador',
    url: 'https://www.printables.com/model/294102-suporte-parede-roteador-petg',
    projectName: 'Suporte Parede Roteador',
    sourceLabel: 'Printables (Demo)',
    weightGrams: 64,
    printHours: 2,
    printMinutes: 10,
    material: 'PETG',
    imageUrl: makePresetSvgThumb(
      `<rect x="26" y="64" width="68" height="22" rx="6" fill="#0369A1"/><path d="M38 64V34M60 64V28M82 64V34" stroke="#1E293B" stroke-width="5" stroke-linecap="round"/><circle cx="42" cy="75" r="3" fill="#4ADE80"/><circle cx="52" cy="75" r="3" fill="#BAE6FD"/>`
    ),
    note: 'Preset Printables carregado (PETG, 64g, 2h10).',
  },
  {
    tag: 'Thingiverse • Vaso Geométrico',
    url: 'https://www.thingiverse.com/thing:5829104-vaso-geometrico-espiral',
    projectName: 'Vaso Geométrico Espiral',
    sourceLabel: 'Thingiverse (Demo)',
    weightGrams: 185,
    printHours: 5,
    printMinutes: 20,
    material: 'PLA',
    imageUrl: makePresetSvgThumb(
      `<polygon points="44,24 76,24 88,58 72,96 48,96 32,58" fill="#D97706" opacity="0.9"/><polygon points="44,24 60,58 32,58" fill="#F59E0B"/><polygon points="76,24 88,58 60,58" fill="#B45309"/><polygon points="60,58 72,96 48,96" fill="#92400E"/>`
    ),
    note: 'Preset Thingiverse carregado (PLA, 185g, 5h20).',
  },
];
