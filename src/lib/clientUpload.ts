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
