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
  traffic: number | null;
  url: string;
  positionType: string;
}

export interface PositionsParseResult {
  rows: RawPositionRow[];
  warnings: string[];
  detectedColumns: Record<string, string>;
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
  if (!('previousPosition' in cols)) {
    warnings.push('Column "Previous position" was not found; ranking gain cannot be computed.');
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
      traffic: 'traffic' in cols ? parseCleanNumber(line[cols.traffic]) : null,
      url: 'url' in cols ? String(line[cols.url] ?? '').trim() : '',
      positionType:
        'positionType' in cols ? String(line[cols.positionType] ?? '').trim() : '',
    });
  }

  return { rows, warnings, detectedColumns };
}
