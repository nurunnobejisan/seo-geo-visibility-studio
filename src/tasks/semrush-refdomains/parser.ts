import { REFDOMAIN_HEADER_ALIASES } from './config';
import {
  detectHeaderRow,
  parseCleanNumber,
  parseExcelDate,
  readWorkbookMatrix,
} from '../shared/workbookParser';

export interface RawRefDomainRow {
  domain: string;
  ascore: number | null;
  backlinks: number | null;
  firstSeen: string | null;
  lastSeen: string | null;
  lostDate: string | null;
  status: string;
  category: string;
}

export interface ParseResult {
  rows: RawRefDomainRow[];
  warnings: string[];
  detectedColumns: Record<string, string>;
}

export function cleanDomain(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .split('?')[0]
    .trim();
}

export function parseSemrushRefDomains(buffer: Buffer, filename: string): ParseResult {
  const warnings: string[] = [];
  const matrix = readWorkbookMatrix(buffer, filename);

  const aliasesRecord: Record<string, string[]> = { ...REFDOMAIN_HEADER_ALIASES };
  const { headerRowIdx, detectedColumns: cols } = detectHeaderRow(
    matrix,
    aliasesRecord,
    ['domain', 'ascore']
  );

  if (headerRowIdx === -1) {
    throw new Error(
      'Invalid file format: Missing required Semrush Referring Domains columns ("Domain" and "Domain ascore" / "Authority Score").'
    );
  }

  const detectedColumns: Record<string, string> = {};
  for (const [k, v] of Object.entries(cols)) {
    detectedColumns[k] = String(v);
  }

  if (!('backlinks' in cols)) {
    warnings.push('Column "Backlinks" was not found; backlink counts will be left blank.');
  }
  if (!('lastSeen' in cols) && !('lostDate' in cols)) {
    warnings.push(
      'Date columns ("Last seen" / "Lost") were not found; 2025 lost domain detection may be incomplete.'
    );
  }

  const rows: RawRefDomainRow[] = [];
  for (let r = headerRowIdx + 1; r < matrix.length; r++) {
    const line = matrix[r];
    const rawDomain = String(line[cols.domain] ?? '').trim();
    if (!rawDomain) continue;

    const domain = cleanDomain(rawDomain);
    if (!domain || !domain.includes('.')) continue;

    rows.push({
      domain,
      ascore: parseCleanNumber(line[cols.ascore]),
      backlinks: 'backlinks' in cols ? parseCleanNumber(line[cols.backlinks]) : null,
      firstSeen: 'firstSeen' in cols ? parseExcelDate(line[cols.firstSeen]) : null,
      lastSeen: 'lastSeen' in cols ? parseExcelDate(line[cols.lastSeen]) : null,
      lostDate: 'lostDate' in cols ? parseExcelDate(line[cols.lostDate]) : null,
      status: 'status' in cols ? String(line[cols.status] ?? '').trim() : '',
      category: 'category' in cols ? String(line[cols.category] ?? '').trim() : '',
    });
  }

  return { rows, warnings, detectedColumns };
}
