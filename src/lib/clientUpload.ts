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

/**
 * Extracts text (and OCR fallback + Page 1 preview thumbnail) from ANY size PDF
 * directly in the browser using unpdf/PDF.js, so even 30+ MB PDFs never hit
 * Vercel's 4.5 MB request body limit.
 */
export async function extractPdfInBrowser(
  file: File,
  onProgress: (msg: string, pct: number | null) => void
): Promise<{ extractedText: string; pageOnePreviewUrl?: string }> {
  onProgress(`Reading PDF (${(file.size / (1024 * 1024)).toFixed(1)} MB)...`, 8);
  const arrayBuffer = await file.arrayBuffer();
  const { getDocumentProxy } = await import('unpdf');
  const pdf = await getDocumentProxy(new Uint8Array(arrayBuffer));

  const totalPages = pdf.numPages || 1;
  const textParts: string[] = [];
  let pageOnePreviewUrl: string | undefined;

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    onProgress(
      `Extracting PDF text (page ${pageNum}/${totalPages})...`,
      Math.round((pageNum / totalPages) * 60)
    );
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const pageText = (content.items as Array<{ str?: string; hasEOL?: boolean }>)
      .filter((item) => item.str != null)
      .map((item) => (item.str ?? '') + (item.hasEOL ? '\n' : ' '))
      .join('')
      .trim();

    if (pageText) {
      textParts.push(pageText);
    }

    // Render Page 1 as a preview thumbnail for the Studio Inspector
    if (pageNum === 1 && typeof document !== 'undefined') {
      try {
        const viewport = page.getViewport({ scale: 1.2 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          await page.render({ canvasContext: ctx, viewport } as never).promise;
          pageOnePreviewUrl = canvas.toDataURL('image/jpeg', 0.8);
        }
      } catch {
        // Ignore thumbnail render error
      }
    }
  }

  let combinedText = textParts.join('\n\n').trim();

  // If the PDF is scanned / rasterized (very little selectable text), OCR pages in browser
  if (combinedText.replace(/\s+/g, '').length < 60 && typeof document !== 'undefined') {
    const pagesToOcr = Math.min(totalPages, 10);
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('eng');
    const ocrParts: string[] = [];

    try {
      for (let pageNum = 1; pageNum <= pagesToOcr; pageNum++) {
        onProgress(
          `Scanning PDF page ${pageNum}/${pagesToOcr} via OCR...`,
          60 + Math.round((pageNum / pagesToOcr) * 35)
        );
        const page = await pdf.getPage(pageNum);
        const viewport = page.getViewport({ scale: 1.6 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        await page.render({ canvasContext: ctx, viewport } as never).promise;
        if (pageNum === 1 && !pageOnePreviewUrl) {
          pageOnePreviewUrl = canvas.toDataURL('image/jpeg', 0.8);
        }
        const ocrRes = await worker.recognize(canvas);
        if (ocrRes.data.text?.trim()) {
          ocrParts.push(ocrRes.data.text.trim());
        }
      }
    } finally {
      await worker.terminate();
    }

    combinedText = [combinedText, ...ocrParts].filter(Boolean).join('\n\n').trim();
  }

  return { extractedText: combinedText, pageOnePreviewUrl };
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
