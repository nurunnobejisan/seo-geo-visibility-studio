'use client';

/**
 * Safely parses JSON from a fetch Response without throwing raw SyntaxError
 * on 413 Request Entity Too Large or gateway plain-text/HTML responses.
 */
export async function parseJsonResponseSafe<T = Record<string, unknown>>(
  res: Response,
  fallbackMessage: string
): Promise<T> {
  const rawText = await res.text();
  let parsed: Record<string, unknown> | null = null;
  try {
    parsed = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    if (res.status === 413 || /Request Entity Too Large/i.test(rawText)) {
      throw new Error(
        'Upload exceeded the 4.5 MB server limit. Please upload fewer files at once or use "+ Add More Files" to add 1–2 files per batch.'
      );
    }
    throw new Error(rawText.slice(0, 180) || fallbackMessage);
  }

  if (!res.ok) {
    throw new Error(String(parsed?.error || fallbackMessage));
  }

  return parsed as T;
}

export function isImageFileClient(file: File): boolean {
  return (
    file.type.startsWith('image/') ||
    /\.(png|jpe?g|webp|gif|bmp|tiff?|avif|svg)$/i.test(file.name)
  );
}

export function isPdfFileClient(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

export interface ExtractedSlideImage {
  label: string;
  dataUrl: string;
  width: number;
  height: number;
  suggestedSlide?: 4 | 5 | 6;
}

/**
 * Classifies extracted PDF or OCR screenshot text to the best-matching Cogwheel slide (4, 5, or 6).
 */
export function classifySlideSlotFromText(text: string): 4 | 5 | 6 | undefined {
  const clean = text.trim();
  if (!clean) return undefined;

  const hasOverview =
    /visibility score|platform visibility|brand sentiment|brand reputation|brand mentions|pages cited|website citations/i.test(
      clean
    );
  const hasSovOrCited =
    /share of voice|\bsov\b|top\s*10\s*cited|cited domains|cited websites/i.test(clean);
  const hasTopics = /\bprompts\b|\bai platforms\b|\btopics?\b/i.test(clean);

  if (hasSovOrCited && !hasOverview) return 5;
  if (hasTopics && !hasOverview && !hasSovOrCited) return 6;
  if (hasOverview) return 4;
  if (hasSovOrCited) return 5;
  if (hasTopics) return 6;
  return undefined;
}

/**
 * Computes a 16x16 grayscale pixel fingerprint for duplicate PDF page detection.
 */
function computeCanvasFingerprint(canvas: HTMLCanvasElement): number[] {
  const thumb = document.createElement('canvas');
  thumb.width = 16;
  thumb.height = 16;
  const ctx = thumb.getContext('2d');
  if (!ctx) return [];
  ctx.drawImage(canvas, 0, 0, 16, 16);
  const imgData = ctx.getImageData(0, 0, 16, 16).data;
  const gray: number[] = [];
  for (let i = 0; i < imgData.length; i += 4) {
    gray.push(Math.round(0.299 * imgData[i] + 0.587 * imgData[i + 1] + 0.114 * imgData[i + 2]));
  }
  return gray;
}

function areFingerprintsDuplicate(a: number[], b: number[]): boolean {
  if (a.length === 0 || a.length !== b.length) return false;
  let diffSum = 0;
  for (let i = 0; i < a.length; i++) {
    diffSum += Math.abs(a[i] - b[i]);
  }
  return diffSum / a.length < 4.5;
}

/**
 * Detects page corner background color (pure white OR subtle light-gray dashboard canvas)
 * so white/gray margins and gutters trim/split accurately without clipping card content.
 */
function samplePageBackground(data: Uint8ClampedArray, width: number, height: number): [number, number, number] {
  const idx = (Math.min(2, height - 1) * width + Math.min(2, width - 1)) * 4;
  const r = data[idx];
  const g = data[idx + 1];
  const b = data[idx + 2];
  // Only treat bright neutral corners as page background
  if (r > 225 && g > 225 && b > 225) {
    return [r, g, b];
  }
  return [255, 255, 255];
}

function isPixelContent(
  r: number,
  g: number,
  b: number,
  a: number,
  bg: [number, number, number]
): boolean {
  if (a <= 10) return false;
  const nearWhite = r >= 244 && g >= 244 && b >= 244;
  if (nearWhite) return false;
  const diffBg =
    Math.abs(r - bg[0]) + Math.abs(g - bg[1]) + Math.abs(b - bg[2]);
  return diffBg > 24;
}

/**
 * Crops excess solid-white or uniform light-gray borders from rendered PDF dashboard screenshots
 * so they fill Slides 4, 5, and 6 cleanly inside their frames.
 */
function trimCanvasWhitespace(source: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = source.getContext('2d');
  if (!ctx) return source;
  const { width, height } = source;
  const data = ctx.getImageData(0, 0, width, height).data;
  const bg = samplePageBackground(data, width, height);

  let top = height;
  let bottom = 0;
  let left = width;
  let right = 0;

  // Sample every 2px for speed
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      const idx = (y * width + x) * 4;
      if (isPixelContent(data[idx], data[idx + 1], data[idx + 2], data[idx + 3], bg)) {
        if (y < top) top = y;
        if (y > bottom) bottom = y;
        if (x < left) left = x;
        if (x > right) right = x;
      }
    }
  }

  if (bottom <= top || right <= left) return source;

  const pad = 14;
  const cropX = Math.max(0, left - pad);
  const cropY = Math.max(0, top - pad);
  const cropW = Math.min(width - cropX, right - left + pad * 2);
  const cropH = Math.min(height - cropY, bottom - top + pad * 2);

  if (cropW < 100 || cropH < 100) return source;

  const out = document.createElement('canvas');
  out.width = cropW;
  out.height = cropH;
  const outCtx = out.getContext('2d');
  if (!outCtx) return source;
  outCtx.fillStyle = '#ffffff';
  outCtx.fillRect(0, 0, cropW, cropH);
  outCtx.drawImage(source, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  return out;
}

function scaleCanvasForDeck(canvas: HTMLCanvasElement, maxWidth = 1650): HTMLCanvasElement {
  if (canvas.width <= maxWidth) return canvas;
  const scale = maxWidth / canvas.width;
  const out = document.createElement('canvas');
  out.width = Math.round(canvas.width * scale);
  out.height = Math.round(canvas.height * scale);
  const ctx = out.getContext('2d');
  if (!ctx) return canvas;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(canvas, 0, 0, out.width, out.height);
  return out;
}

/**
 * Encodes dashboard screenshot cleanly: prefers lossless PNG for crisp small text/icons
 * while keeping per-slide payload compact under Vercel's 4.5 MB request cap.
 */
function encodeCanvasSharp(canvas: HTMLCanvasElement): string {
  const pngUrl = canvas.toDataURL('image/png');
  if (pngUrl.length <= 1_150_000) {
    return pngUrl;
  }
  return canvas.toDataURL('image/jpeg', 0.94);
}

/**
 * Splits a tall portrait dashboard PDF canvas along clean horizontal background gutters
 * so multi-section Semrush PDF pages become crisp horizontal Slide 4 / 5 / 6 crops.
 */
function splitTallCanvasAtWhitespace(source: HTMLCanvasElement): HTMLCanvasElement[] {
  if (source.height <= source.width * 1.15) {
    return [scaleCanvasForDeck(source, 1650)];
  }
  const ctx = source.getContext('2d');
  if (!ctx) return [scaleCanvasForDeck(source, 1650)];

  const { width, height } = source;
  const data = ctx.getImageData(0, 0, width, height).data;
  const bg = samplePageBackground(data, width, height);

  // Measure content pixel density per horizontal scanline
  const isRowBlank = (y: number): boolean => {
    let darkCount = 0;
    let totalSamples = 0;
    for (let x = 0; x < width; x += 4) {
      totalSamples++;
      const idx = (y * width + x) * 4;
      if (isPixelContent(data[idx], data[idx + 1], data[idx + 2], data[idx + 3], bg)) {
        darkCount++;
      }
    }
    return totalSamples > 0 && darkCount / totalSamples < 0.012;
  };

  const gutters: Array<{ start: number; end: number }> = [];
  let inBlank = false;
  let blankStart = 0;
  for (let y = 0; y < height; y += 2) {
    const blank = isRowBlank(y);
    if (blank && !inBlank) {
      inBlank = true;
      blankStart = y;
    } else if (!blank && inBlank) {
      inBlank = false;
      if (y - blankStart >= 22) {
        gutters.push({ start: blankStart, end: y });
      }
    }
  }

  if (gutters.length === 0) {
    return [scaleCanvasForDeck(source, 1650)];
  }

  const splitYs: number[] = [0];
  for (const g of gutters) {
    const mid = Math.round((g.start + g.end) / 2);
    if (mid - splitYs[splitYs.length - 1] >= 200 && height - mid >= 180) {
      splitYs.push(mid);
    }
  }
  splitYs.push(height);

  if (splitYs.length <= 2) {
    return [scaleCanvasForDeck(source, 1650)];
  }

  const crops: HTMLCanvasElement[] = [];
  for (let i = 0; i < splitYs.length - 1 && crops.length < 3; i++) {
    const y0 = splitYs[i];
    const h0 = splitYs[i + 1] - y0;
    if (h0 < 180) continue;
    const band = document.createElement('canvas');
    band.width = width;
    band.height = h0;
    const bCtx = band.getContext('2d');
    if (!bCtx) continue;
    bCtx.fillStyle = '#ffffff';
    bCtx.fillRect(0, 0, width, h0);
    bCtx.drawImage(source, 0, y0, width, h0, 0, 0, width, h0);
    crops.push(scaleCanvasForDeck(trimCanvasWhitespace(band), 1650));
  }

  return crops.length > 0 ? crops : [scaleCanvasForDeck(source, 1650)];
}

/**
 * Extracts text, deduplicates identical PDF pages, and captures crisp framed
 * dashboard image(s) in the browser from ANY size PDF (30+ MB supported).
 */
export async function extractPdfInBrowser(
  file: File,
  onProgress: (msg: string, pct: number | null) => void
): Promise<{
  extractedText: string;
  pageOnePreviewUrl?: string;
  uniqueImages: ExtractedSlideImage[];
  skippedDuplicatePages: number;
}> {
  onProgress(`Reading PDF (${(file.size / (1024 * 1024)).toFixed(1)} MB)...`, 8);
  const arrayBuffer = await file.arrayBuffer();
  const { getDocumentProxy } = await import('unpdf');
  const pdf = await getDocumentProxy(new Uint8Array(arrayBuffer));

  const totalPages = pdf.numPages || 1;
  const textParts: string[] = [];
  const uniqueImages: ExtractedSlideImage[] = [];
  const seenFingerprints: number[][] = [];
  let skippedDuplicatePages = 0;

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    onProgress(
      `Inspecting PDF page ${pageNum}/${totalPages}...`,
      Math.round((pageNum / totalPages) * 55)
    );
    const page = await pdf.getPage(pageNum);

    let trimmedCanvas: HTMLCanvasElement | null = null;
    if (typeof document !== 'undefined') {
      try {
        const viewport = page.getViewport({ scale: 2.25 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport } as never).promise;
          const fp = computeCanvasFingerprint(canvas);
          if (seenFingerprints.some((prev) => areFingerprintsDuplicate(prev, fp))) {
            skippedDuplicatePages++;
            continue; // Exclude duplicate page completely!
          }
          seenFingerprints.push(fp);
          trimmedCanvas = trimCanvasWhitespace(canvas);
        }
      } catch {
        // Fallback to text-only if canvas render fails
      }
    }

    const content = await page.getTextContent();
    let pageOrOcrText = (content.items as Array<{ str?: string; hasEOL?: boolean }>)
      .filter((item) => item.str != null)
      .map((item) => (item.str ?? '') + (item.hasEOL ? '\n' : ' '))
      .join('')
      .trim();

    if (pageOrOcrText) {
      textParts.push(pageOrOcrText);
    } else if (trimmedCanvas && typeof document !== 'undefined') {
      // Image-only page -> run OCR on the unique rendered page
      onProgress(
        `Scanning PDF page ${pageNum}/${totalPages} via OCR...`,
        60 + Math.round((pageNum / totalPages) * 30)
      );
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng');
      try {
        const ocrRes = await worker.recognize(scaleCanvasForDeck(trimmedCanvas, 1500));
        if (ocrRes.data.text?.trim()) {
          pageOrOcrText = ocrRes.data.text.trim();
          textParts.push(pageOrOcrText);
        }
      } finally {
        await worker.terminate();
      }
    }

    if (trimmedCanvas && uniqueImages.length < 9) {
      const bands = splitTallCanvasAtWhitespace(trimmedCanvas);
      const pageHint = classifySlideSlotFromText(pageOrOcrText);
      bands.forEach((band, bandIdx) => {
        if (uniqueImages.length >= 9) return;
        const hint: 4 | 5 | 6 | undefined =
          bands.length > 1
            ? (([4, 5, 6] as const)[bandIdx] ?? pageHint)
            : pageHint;
        uniqueImages.push({
          label:
            bands.length > 1
              ? `${file.name} (Page ${pageNum} • Part ${bandIdx + 1})`
              : `${file.name} (Page ${pageNum})`,
          dataUrl: encodeCanvasSharp(band),
          width: band.width,
          height: band.height,
          suggestedSlide: hint,
        });
      });
    }
  }

  return {
    extractedText: textParts.join('\n\n').trim(),
    pageOnePreviewUrl: uniqueImages[0]?.dataUrl,
    uniqueImages,
    skippedDuplicatePages,
  };
}

/**
 * Converts an uploaded screenshot File into a crisp, size-optimized dataUrl
 * suitable for Slide 4 embedding in both Web Preview and PPTX.
 */
export async function imageFileToSlideImage(
  file: File,
  maxWidth = 1650
): Promise<ExtractedSlideImage | null> {
  if (!isImageFileClient(file) || typeof document === 'undefined') return null;

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const trimmed = trimCanvasWhitespace(canvas);
      resolve({
        label: file.name,
        dataUrl: encodeCanvasSharp(trimmed),
        width: trimmed.width,
        height: trimmed.height,
      });
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };

    img.src = objectUrl;
  });
}

/**
 * Compresses large screenshots/images in the browser via HTML5 Canvas before upload
 * so multi-image uploads stay well below Vercel's 4.5 MB request limit.
 * OCR should be executed on the original file beforehand for maximum sharpness.
 */
export async function compressImageForUpload(
  file: File,
  maxWidth = 1400,
  quality = 0.78
): Promise<File> {
  if (!isImageFileClient(file) || file.size <= 350 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, '');
          resolve(new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }));
        },
        'image/jpeg',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

/**
 * Compresses large Semrush XLSX/CSV files (> 2.2 MB) client-side by keeping
 * only essential worksheet rows/columns so serverless payloads never hit 413.
 */
export async function slimSpreadsheetIfLarge(file: File): Promise<File> {
  const lower = file.name.toLowerCase();
  if (
    file.size <= 2_200_000 ||
    (!lower.endsWith('.xlsx') && !lower.endsWith('.xls') && !lower.endsWith('.csv'))
  ) {
    return file;
  }

  try {
    const XLSX = await import('xlsx');
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    const firstSheet = wb.SheetNames[0];
    if (!firstSheet) return file;

    const matrix = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[firstSheet], {
      header: 1,
      defval: '',
    });
    if (matrix.length < 2) return file;

    const newWb = XLSX.utils.book_new();
    const newWs = XLSX.utils.aoa_to_sheet(matrix);
    XLSX.utils.book_append_sheet(newWb, newWs, 'Data');
    const outArray = XLSX.write(newWb, {
      bookType: 'xlsx',
      type: 'array',
      compression: true,
    });
    const slimBlob = new Blob([outArray], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    if (slimBlob.size >= file.size) return file;
    return new File([slimBlob], file.name.replace(/\.csv$/i, '.xlsx'), {
      type: slimBlob.type,
    });
  } catch {
    return file;
  }
}
