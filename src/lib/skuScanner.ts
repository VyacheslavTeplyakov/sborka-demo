import { extractSkuCandidates } from '@/domain/skuParser';

export interface ScanOutcome {
  source: 'barcode' | 'ocr' | 'none';
  best: string;
  candidates: string[];
  rawText: string;
  previewDataUrl: string;
}

type ProgressCallback = (status: string, progress: number) => void;

// Lazy-loaded singleton Tesseract worker so OCR loads only on first use
let workerPromise: Promise<import('tesseract.js').Worker> | null = null;
let activeProgressCb: ProgressCallback | null = null;

async function getOcrWorker(): Promise<import('tesseract.js').Worker> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const Tesseract = await import('tesseract.js');
      const worker = await Tesseract.createWorker('eng', Tesseract.OEM.LSTM_ONLY, {
        logger: (m) => {
          if (!activeProgressCb) return;
          if (m.status === 'loading tesseract core' || m.status === 'loading language traineddata') {
            activeProgressCb('Загрузка словаря…', Math.round((m.progress ?? 0) * 100));
          } else if (m.status === 'recognizing text') {
            activeProgressCb('Распознавание номера…', Math.round((m.progress ?? 0) * 100));
          }
        },
      });
      await worker.setParameters({
        tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-./ ',
        tessedit_pageseg_mode: Tesseract.PSM.SINGLE_BLOCK,
      });
      return worker;
    })().catch((err) => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

/**
 * Contrast-stretched grayscale preprocessing to make labels and stamped numbers
 * much cleaner for client-side Tesseract OCR.
 */
export function preprocessForOcr(source: HTMLCanvasElement): HTMLCanvasElement {
  const targetWidth = Math.min(1000, Math.max(480, source.width * 2));
  const scale = targetWidth / source.width;
  const targetHeight = Math.max(80, Math.round(source.height * scale));

  const out = document.createElement('canvas');
  out.width = targetWidth;
  out.height = targetHeight;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return source;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, targetWidth, targetHeight);

  const img = ctx.getImageData(0, 0, targetWidth, targetHeight);
  const data = img.data;

  // Convert to luminance & build histogram for 5%–95% contrast stretch
  const hist = new Uint32Array(256);
  const luma = new Uint8Array(targetWidth * targetHeight);
  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const y = Math.round(
      0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    );
    luma[p] = y;
    hist[y] += 1;
  }

  const total = luma.length;
  const lowTarget = Math.floor(total * 0.04);
  const highTarget = Math.floor(total * 0.96);

  let acc = 0;
  let minVal = 0;
  for (let v = 0; v < 256; v += 1) {
    acc += hist[v];
    if (acc >= lowTarget) {
      minVal = v;
      break;
    }
  }
  acc = 0;
  let maxVal = 255;
  for (let v = 0; v < 256; v += 1) {
    acc += hist[v];
    if (acc >= highTarget) {
      maxVal = v;
      break;
    }
  }

  const span = Math.max(16, maxVal - minVal);
  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const stretched = Math.max(
      0,
      Math.min(255, Math.round(((luma[p] - minVal) * 255) / span))
    );
    data[i] = stretched;
    data[i + 1] = stretched;
    data[i + 2] = stretched;
  }

  ctx.putImageData(img, 0, 0);
  return out;
}

interface NativeBarcodeDetector {
  detect(source: HTMLCanvasElement): Promise<Array<{ rawValue?: string }>>;
}

declare global {
  interface Window {
    BarcodeDetector?: new (opts?: { formats?: string[] }) => NativeBarcodeDetector;
  }
}

export async function tryDecodeBarcodeFromCanvas(
  canvas: HTMLCanvasElement
): Promise<string | null> {
  // 1. Try native BarcodeDetector first when supported (very fast on Android/Chrome)
  if (typeof window !== 'undefined' && typeof window.BarcodeDetector === 'function') {
    try {
      const detector = new window.BarcodeDetector({
        formats: [
          'code_128',
          'code_39',
          'code_93',
          'ean_13',
          'ean_8',
          'data_matrix',
          'qr_code',
          'upc_a',
          'itf',
        ],
      });
      const hits = await detector.detect(canvas);
      const val = hits.find((h) => h.rawValue && h.rawValue.trim())?.rawValue?.trim();
      if (val) return val;
    } catch {
      // Fall through to ZXing
    }
  }

  // 2. Fallback to @zxing/library pure JS decoder (works on iOS Safari & desktop!)
  try {
    const {
      BinaryBitmap,
      HybridBinarizer,
      MultiFormatReader,
      RGBLuminanceSource,
    } = await import('@zxing/library');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    const { width, height } = canvas;
    const rgba = ctx.getImageData(0, 0, width, height).data;
    const luminances = new Uint8ClampedArray(width * height);
    for (let i = 0, p = 0; i < rgba.length; i += 4, p += 1) {
      luminances[p] = (rgba[i] + rgba[i + 1] * 2 + rgba[i + 2]) >> 2;
    }

    const source = new RGBLuminanceSource(luminances, width, height);
    const bitmap = new BinaryBitmap(new HybridBinarizer(source));
    const reader = new MultiFormatReader();
    const decoded = reader.decode(bitmap);
    const text = decoded.getText()?.trim();
    return text || null;
  } catch {
    return null;
  }
}

export async function recognizeSkuFromCanvas(
  canvas: HTMLCanvasElement,
  onProgress?: ProgressCallback
): Promise<ScanOutcome> {
  const previewDataUrl = canvas.toDataURL('image/jpeg', 0.85);

  onProgress?.('Проверка штрихкода…', 10);
  const barcode = await tryDecodeBarcodeFromCanvas(canvas);
  if (barcode) {
    const parsed = extractSkuCandidates(barcode);
    const best = parsed.best || barcode;
    const candidates = Array.from(new Set([best, barcode, ...parsed.candidates])).filter(
      Boolean
    );
    return {
      source: 'barcode',
      best,
      candidates,
      rawText: barcode,
      previewDataUrl,
    };
  }

  onProgress?.('Подготовка кадра…', 20);
  const processed = preprocessForOcr(canvas);

  activeProgressCb = onProgress ?? null;
  try {
    const worker = await getOcrWorker();
    const { data } = await worker.recognize(processed);
    const rawText = data.text ?? '';
    const parsed = extractSkuCandidates(rawText);

    if (parsed.best) {
      return {
        source: 'ocr',
        best: parsed.best,
        candidates: parsed.candidates,
        rawText,
        previewDataUrl,
      };
    }

    const fallbackClean = rawText
      .toUpperCase()
      .replace(/[^A-Z0-9\-./\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    return {
      source: fallbackClean ? 'ocr' : 'none',
      best: fallbackClean,
      candidates: fallbackClean ? [fallbackClean] : [],
      rawText,
      previewDataUrl,
    };
  } finally {
    activeProgressCb = null;
  }
}

export function captureVideoReticleToCanvas(
  video: HTMLVideoElement
): HTMLCanvasElement | null {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;

  // Match the centered horizontal reticle (86% width x 32% height)
  const cropW = Math.round(vw * 0.86);
  const cropH = Math.round(vh * 0.32);
  const sx = Math.round((vw - cropW) / 2);
  const sy = Math.round((vh - cropH) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = cropW;
  canvas.height = cropH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(video, sx, sy, cropW, cropH, 0, 0, cropW, cropH);
  return canvas;
}

export async function fileToCanvas(file: File): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Не удалось прочитать изображение'));
      el.src = url;
    });
    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas недоступен');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}
