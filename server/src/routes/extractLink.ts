import { Router } from 'express';

export const extractLinkRouter = Router();

interface ExtractedLinkResult {
  platform: string;
  title?: string;
  imageUrl?: string;
  weightGrams?: number;
  printHours?: number;
  printMinutes?: number;
  material?: 'PLA' | 'PLA+' | 'PETG' | 'ABS' | 'ASA' | 'TPU' | 'Resina';
  sourceUrl: string;
  note: string;
}

function isBlockedHostname(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '::1' ||
    h === '0.0.0.0' ||
    h.endsWith('.local') ||
    h.startsWith('10.') ||
    h.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(h)
  ) {
    return true;
  }
  return false;
}

function detectPlatform(hostname: string): string {
  const h = hostname.toLowerCase();
  if (h.includes('makerworld')) return 'MakerWorld';
  if (h.includes('printables')) return 'Printables';
  if (h.includes('thingiverse')) return 'Thingiverse';
  if (h.includes('cults3d')) return 'Cults3D';
  if (h.includes('thangs')) return 'Thangs';
  if (h.includes('myminifactory')) return 'MyMiniFactory';
  if (h.includes('bambulab')) return 'Bambu Lab';
  if (h.includes('creality')) return 'Creality';
  if (h.includes('mercadolivre') || h.includes('mercadolibre')) return 'Mercado Livre';
  if (h.includes('amazon')) return 'Amazon';
  return hostname.replace(/^www\./, '');
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)));
}

function cleanTitle(raw: string): string {
  return decodeHtmlEntities(raw)
    .replace(/\s*[-|–—]\s*(Free 3D Print Model|MakerWorld|Printables\.com|Thingiverse|Cults3D|Thangs|3D model).*$/i, '')
    .replace(/\s+by\s+[^-|]+$/i, '')
    .trim();
}

function getMetaContent(html: string, attrName: string, attrValue: string): string | undefined {
  const escaped = attrValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const r1 = new RegExp(
    `<meta[^>]*${attrName}=["']${escaped}["'][^>]*content=["']([^"']+)["'][^>]*>`,
    'i'
  );
  const r2 = new RegExp(
    `<meta[^>]*content=["']([^"']+)["'][^>]*${attrName}=["']${escaped}["'][^>]*>`,
    'i'
  );
  const m = html.match(r1) || html.match(r2);
  return m?.[1] ? decodeHtmlEntities(m[1].trim()) : undefined;
}

function resolveUrl(candidate: string | undefined, baseUrl: string): string | undefined {
  if (!candidate) return undefined;
  try {
    return new URL(candidate, baseUrl).toString();
  } catch {
    return undefined;
  }
}

function detectMaterialInText(
  text: string
): 'PLA' | 'PLA+' | 'PETG' | 'ABS' | 'ASA' | 'TPU' | 'Resina' | undefined {
  if (/\bPLA\+/i.test(text)) return 'PLA+';
  if (/\bPETG\b/i.test(text)) return 'PETG';
  if (/\bASA\b/i.test(text)) return 'ASA';
  if (/\bABS\b/i.test(text)) return 'ABS';
  if (/\bTPU\b/i.test(text)) return 'TPU';
  if (/\b(RESIN|RESINA|SLA)\b/i.test(text)) return 'Resina';
  if (/\bPLA\b/i.test(text)) return 'PLA';
  return undefined;
}

function extractWeightAndTime(html: string): {
  weightGrams?: number;
  printHours?: number;
  printMinutes?: number;
  material?: 'PLA' | 'PLA+' | 'PETG' | 'ABS' | 'ASA' | 'TPU' | 'Resina';
} {
  let weightGrams: number | undefined;
  let totalMinutes: number | undefined;
  let material: 'PLA' | 'PLA+' | 'PETG' | 'ABS' | 'ASA' | 'TPU' | 'Resina' | undefined;

  // 1. Check Next.js __NEXT_DATA__ JSON (used by MakerWorld, Printables, etc.)
  const nextDataMatch = html.match(
    /<script[^>]*id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i
  );
  const searchPool = nextDataMatch ? nextDataMatch[1] : html;

  // MakerWorld / Printables JSON keys for weight in grams
  const jsonWeight =
    searchPool.match(/"(?:weight|filamentWeight|totalWeight|filament_weight)"\s*:\s*([\d.]+)/i);
  if (jsonWeight) {
    const w = parseFloat(jsonWeight[1]);
    if (w > 1 && w < 10000) weightGrams = Math.round(w * 10) / 10;
  }

  // MakerWorld / Printables JSON keys for print time in seconds (e.g. "prediction": 13500 or "printTime": 7200)
  const jsonTimeSec =
    searchPool.match(/"(?:prediction|printTime|print_time|estimatedTime|duration)"\s*:\s*(\d+)/i);
  if (jsonTimeSec) {
    const sec = parseInt(jsonTimeSec[1], 10);
    // Sanity check: between 3 minutes and 200 hours
    if (sec >= 180 && sec <= 720000) {
      totalMinutes = Math.round(sec / 60);
    }
  }

  // JSON material key
  const jsonMat = searchPool.match(/"(?:material|filamentType|filament_type)"\s*:\s*"([^"]+)"/i);
  if (jsonMat) {
    material = detectMaterialInText(jsonMat[1]);
  }

  // 2. Fallback: look for readable patterns in OG description / page text (e.g. "118 g", "3h 45m")
  const desc = getMetaContent(html, 'property', 'og:description') || getMetaContent(html, 'name', 'description') || '';
  if (!weightGrams && desc) {
    const gMatch = desc.match(/(\d+(?:[.,]\d+)?)\s*(?:g|grams|gramas)\b/i);
    if (gMatch) {
      const w = parseFloat(gMatch[1].replace(',', '.'));
      if (w > 1 && w < 10000) weightGrams = Math.round(w * 10) / 10;
    }
  }
  if (!totalMinutes && desc) {
    const hmMatch = desc.match(/(\d+)\s*h(?:ours?|oras?)?\s*(?:(\d+)\s*m)?/i);
    if (hmMatch) {
      const h = parseInt(hmMatch[1], 10);
      const m = hmMatch[2] ? parseInt(hmMatch[2], 10) : 0;
      if (h > 0 || m > 0) totalMinutes = h * 60 + m;
    }
  }
  if (!material && desc) {
    material = detectMaterialInText(desc);
  }

  return {
    weightGrams,
    printHours: totalMinutes !== undefined ? Math.floor(totalMinutes / 60) : undefined,
    printMinutes: totalMinutes !== undefined ? totalMinutes % 60 : undefined,
    material,
  };
}

extractLinkRouter.post('/', async (req, res) => {
  const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
  if (!rawUrl) {
    res.status(400).json({ error: 'Informe uma URL válida.' });
    return;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
  } catch {
    res.status(400).json({ error: 'Formato de link inválido.' });
    return;
  }

  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    res.status(400).json({ error: 'Apenas links HTTP/HTTPS são aceitos.' });
    return;
  }

  if (isBlockedHostname(parsedUrl.hostname)) {
    res.status(400).json({ error: 'Endereço não permitido.' });
    return;
  }

  const platform = detectPlatform(parsedUrl.hostname);

  // Direct image link shortcut
  if (/\.(png|jpe?g|webp|gif|avif)(\?.*)?$/i.test(parsedUrl.pathname)) {
    const result: ExtractedLinkResult = {
      platform,
      imageUrl: parsedUrl.toString(),
      sourceUrl: parsedUrl.toString(),
      note: 'Imagem direta carregada do link!',
    };
    res.json(result);
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(parsedUrl.toString(), {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',
      },
    });

    if (!response.ok) {
      // Fallback: extract readable title from URL slug
      const slug = parsedUrl.pathname.split('/').filter(Boolean).pop() || '';
      const fallbackTitle = slug
        .replace(/^\d+-/, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .trim();

      res.json({
        platform,
        title: fallbackTitle || undefined,
        sourceUrl: parsedUrl.toString(),
        note: `${platform} retornou HTTP ${response.status} (proteção anti-bot). Nome extraído da URL — você pode colar a imagem com Ctrl+V e informar peso/tempo.`,
      } satisfies ExtractedLinkResult);
      return;
    }

    const html = await response.text();
    const baseUrl = response.url || parsedUrl.toString();

    const rawTitle =
      getMetaContent(html, 'property', 'og:title') ||
      getMetaContent(html, 'name', 'twitter:title') ||
      html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1];
    const title = rawTitle ? cleanTitle(rawTitle) : undefined;

    const rawImage =
      getMetaContent(html, 'property', 'og:image') ||
      getMetaContent(html, 'property', 'og:image:secure_url') ||
      getMetaContent(html, 'name', 'twitter:image') ||
      html.match(/<img[^>]+src=["'](https?:\/\/[^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i)?.[1];
    const imageUrl = resolveUrl(rawImage, baseUrl);

    const metrics = extractWeightAndTime(html);

    const foundParts: string[] = [];
    if (title) foundParts.push('título');
    if (imageUrl) foundParts.push('imagem');
    if (metrics.weightGrams) foundParts.push(`peso (${metrics.weightGrams}g)`);
    if (metrics.printHours !== undefined) {
      foundParts.push(`tempo (${metrics.printHours}h${metrics.printMinutes ?? 0}m)`);
    }

    const note =
      foundParts.length > 0
        ? `${platform}: extraído ${foundParts.join(', ')}${
            !metrics.weightGrams
              ? '. Peso/tempo não expostos no HTML — ajuste manualmente ou suba o .gcode/.3mf.'
              : '!'
          }`
        : `Página lida (${platform}), mas sem metadados abertos. Preencha peso/tempo ou suba o .gcode/.3mf.`;

    const result: ExtractedLinkResult = {
      platform,
      title,
      imageUrl,
      ...metrics,
      sourceUrl: baseUrl,
      note,
    };

    res.json(result);
  } catch (err) {
    const slug = parsedUrl.pathname.split('/').filter(Boolean).pop() || '';
    const fallbackTitle = slug
      .replace(/^\d+-/, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .trim();

    res.json({
      platform,
      title: fallbackTitle || undefined,
      sourceUrl: parsedUrl.toString(),
      note:
        err instanceof Error && err.name === 'AbortError'
          ? `Tempo esgotado ao acessar ${platform}. Nome lido da URL — cole a imagem com Ctrl+V se desejar.`
          : `Não foi possível ler o HTML de ${platform} diretamente. Nome lido da URL — cole a foto com Ctrl+V e ajuste peso/tempo.`,
    } satisfies ExtractedLinkResult);
  } finally {
    clearTimeout(timeout);
  }
});
