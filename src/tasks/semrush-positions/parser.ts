import { POSITIONS_HEADER_ALIASES } from './config';
import {
  detectHeaderRow,
  parseCleanNumber,
  readWorkbookMatrix,
} from '../shared/workbookParser';

export interface RawPositionRow {
  keyword: string;
  ranking: number;
  previousRanking: number | null;
  volume: number | null;
  keywordDifficulty: number | null;
  cpc: number | null;
  url: string;
  positionType: string;
}

export interface PositionsParseResult {
  rows: RawPositionRow[];
  warnings: string[];
  detectedColumns: Record<string, string>;
}

function parseCleanCurrency(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  const cleaned = String(val).replace(/[$,%\s]/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function parseSemrushPositions(buffer: Buffer, filename: string): PositionsParseResult {
  const warnings: string[] = [];
  const matrix = readWorkbookMatrix(buffer, filename);

  const { headerRowIdx, detectedColumns: cols } = detectHeaderRow(
    matrix,
    POSITIONS_HEADER_ALIASES,
    ['keyword', 'position']
  );

  if (headerRowIdx === -1) {
    throw new Error(
      'Invalid file format: Missing required Semrush Organic Positions columns ("Keyword" and "Position").'
    );
  }

  const detectedColumns: Record<string, string> = {};
  for (const [k, v] of Object.entries(cols)) {
    detectedColumns[k] = String(v);
  }

  if (!('searchVolume' in cols)) {
    warnings.push('Column "Search Volume" was not found; volume fields will remain blank.');
  }
  if (!('keywordDifficulty' in cols)) {
    warnings.push('Column "Keyword Difficulty" was not found; difficulty fields will remain blank.');
  }
  if (!('cpc' in cols)) {
    warnings.push('Column "CPC" was not found; CPC fields will remain blank.');
  }

  const rows: RawPositionRow[] = [];
  for (let r = headerRowIdx + 1; r < matrix.length; r++) {
    const line = matrix[r];
    const keyword = String(line[cols.keyword] ?? '').trim();
    const ranking = parseCleanNumber(line[cols.position]);
    if (!keyword || ranking === null || ranking <= 0) continue;

    rows.push({
      keyword,
      ranking,
      previousRanking:
        'previousPosition' in cols ? parseCleanNumber(line[cols.previousPosition]) : null,
      volume: 'searchVolume' in cols ? parseCleanNumber(line[cols.searchVolume]) : null,
      keywordDifficulty:
        'keywordDifficulty' in cols ? parseCleanNumber(line[cols.keywordDifficulty]) : null,
      cpc: 'cpc' in cols ? parseCleanCurrency(line[cols.cpc]) : null,
      url: 'url' in cols ? String(line[cols.url] ?? '').trim() : '',
      positionType:
        'positionType' in cols ? String(line[cols.positionType] ?? '').trim() : '',
    });
  }

  return { rows, warnings, detectedColumns };
}
