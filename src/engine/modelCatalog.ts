// Selective single-model catalog for Lingyun.
// Currently only the built-in PeSTO fallback (0 B) and the single Flagship LY-Net v1
// model (HM16-H1536-PW-OB8, distributed exclusively via GitHub Releases) exist.

export type CatalogModelId = 'pesto-builtin' | 'hm16-h1536';

export interface CatalogModelProfile {
  id: CatalogModelId;
  name: string;
  sizeBytes: number;
  sizeLabel: string;
  ramEstimate: string;
  targetDevices: string;
  topology: string;
  defaultFileName: string;
  localCliPath: string;
  directUrl: string | null;
  releasePageUrl: string;
}

export const LINGYUN_RELEASES_URL = 'https://github.com/fahzan1296/lingyun/releases';
export const LINGYUN_FLAGSHIP_ASSET_URL =
  'https://github.com/fahzan1296/lingyun/releases/latest/download/lingyun-model.ly1';

export const LINGYUN_MODEL_CATALOG: CatalogModelProfile[] = [
  {
    id: 'pesto-builtin',
    name: 'Model Bawaan (PeSTO)',
    sizeBytes: 0,
    sizeLabel: 'Tertanam di aplikasi',
    ramEstimate: '< 4 MiB',
    targetDevices: 'Langsung siap pakai di semua perangkat tanpa unduhan',
    topology: 'Built-in',
    defaultFileName: 'builtin-pesto',
    localCliPath: '',
    directUrl: null,
    releasePageUrl: LINGYUN_RELEASES_URL,
  },
  {
    id: 'hm16-h1536',
    name: 'Lingyun Flagship (LY-Net v1)',
    sizeBytes: 37_776_480,
    sizeLabel: '36,03 MiB',
    ramEstimate: '~96 MiB',
    targetDevices: 'Model utama resmi dari GitHub Releases (lingyun-model.ly1)',
    topology: 'Flagship',
    defaultFileName: 'lingyun-model.ly1',
    localCliPath: 'models/lingyun-1.ly1',
    directUrl: LINGYUN_FLAGSHIP_ASSET_URL,
    releasePageUrl: LINGYUN_RELEASES_URL,
  },
];

export interface ModelFetchProgress {
  loadedBytes: number;
  totalBytes: number | null;
  percent: number | null;
}

export async function fetchSingleModelWithProgress(
  rawUrl: string,
  onProgress: (progress: ModelFetchProgress) => void,
  signal: AbortSignal
): Promise<{ fileName: string; buffer: ArrayBuffer }> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Invalid URL. Please enter a full https:// or http:// link to a .ly1 file.');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only http:// or https:// URLs are supported for single-model fetching.');
  }

  const isOfficialRelease =
    parsed.hostname.toLowerCase() === 'github.com' &&
    parsed.pathname.startsWith('/fahzan1296/lingyun/releases/');

  let response: Response;
  if (isOfficialRelease) {
    try {
      const bundled = await fetch('/models/lingyun-model.ly1', { signal });
      const bundledType = bundled.headers.get('content-type') || '';
      if (bundled.ok && !bundledType.includes('text/html')) {
        response = bundled;
      } else {
        response = await fetch(`/api/model?url=${encodeURIComponent(parsed.toString())}`, {
          method: 'GET',
          mode: 'same-origin',
          signal,
        });
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') throw err;
      throw new Error(
        'Bundled model is unavailable and browser fetch was blocked. Run the local server, or load lingyun-model.ly1 from local storage.'
      );
    }
  } else {
    try {
      response = await fetch(parsed.toString(), { method: 'GET', mode: 'cors', signal });
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') throw err;
      throw new Error(
        'Direct browser fetch was blocked by CORS or network rules. Download the .ly1 file and load it locally.'
      );
    }
  }

  const contentType = response.headers.get('content-type') || '';
  if (isOfficialRelease && response.ok && contentType.includes('text/html')) {
    throw new Error(
      'Model proxy is unavailable in this build. Download lingyun-model.ly1 from GitHub Releases and load it locally.'
    );
  }

  if (!response.ok) {
    throw new Error(
      `HTTP ${response.status} — Could not fetch this .ly1 file directly. Open GitHub Releases (${LINGYUN_RELEASES_URL}) to download lingyun-model.ly1 manually and load it locally.`
    );
  }

  const contentLengthHeader = response.headers.get('content-length');
  const totalBytes = contentLengthHeader ? Number(contentLengthHeader) : null;
  const validTotal = totalBytes && Number.isFinite(totalBytes) && totalBytes > 0 ? totalBytes : null;

  const pathSeg = parsed.pathname.split('/').filter(Boolean).pop() ?? 'lingyun-model.ly1';
  const fileName = pathSeg.endsWith('.ly1') ? pathSeg : `${pathSeg}.ly1`;

  if (!response.body) {
    const buffer = await response.arrayBuffer();
    onProgress({ loadedBytes: buffer.byteLength, totalBytes: buffer.byteLength, percent: 100 });
    return { fileName, buffer };
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loadedBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loadedBytes += value.byteLength;
      onProgress({
        loadedBytes,
        totalBytes: validTotal,
        percent: validTotal ? Math.min(100, Math.round((loadedBytes / validTotal) * 100)) : null,
      });
    }
  }

  const merged = new Uint8Array(loadedBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  onProgress({ loadedBytes, totalBytes: loadedBytes, percent: 100 });
  return { fileName, buffer: merged.buffer };
}
