import ExcelJS from 'exceljs';
import { EXCEL_THEME } from '../semrush-refdomains/config';
import { styleDataRow, styleHeaderRow } from '../shared/excelStyles';
import { PositionsTransformOutput } from './transformer';

export async function writePositionsWorkbook(data: PositionsTransformOutput): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'SEO & AI Visibility Studio';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Organic Positions');
  sheet.views = [{ state: 'frozen', ySplit: 1 }];

  const headers = [
    'Keyword',
    'Ranking',
    'Previous Ranking',
    'Position Gain',
    'Search Volume',
    'Traffic',
    'Status',
    'URL',
  ];
  styleHeaderRow(sheet.addRow(headers));

  data.records.forEach((rec, idx) => {
    const row = sheet.addRow([
      rec.keyword,
      rec.ranking,
      rec.previousRanking ?? '',
      rec.positionGain ?? '',
      rec.volume ?? '',
      rec.traffic ?? '',
      rec.status,
      rec.url,
    ]);
    styleDataRow(row, idx, [2, 3, 4, 5, 6]);
  });

  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, data.records.length + 1), column: headers.length },
  };

  [42, 12, 18, 15, 16, 12, 14, 48].forEach((w, i) => {
    sheet.getColumn(i + 1).width = w;
  });

  const summarySheet = workbook.addWorksheet('Slide 2 Summary');
  const s = data.slide2Summary;
  styleHeaderRow(summarySheet.addRow(['Metric', 'Value']));

  const metaRows: Array<[string, string | number]> = [
    ['Property Name', s.propertyName],
    ['Total Tracked Keywords', s.totalTrackedKeywords],
    ['Improved / New Keywords', s.improvedKeywordsCount],
    ['Top 10 Ranking Keywords', s.top10KeywordsCount],
  ];
  metaRows.forEach(([metric, val]) => {
    const r = summarySheet.addRow([metric, val]);
    r.getCell(1).font = { name: EXCEL_THEME.fontFamily, size: 10, bold: true };
    r.getCell(2).font = { name: EXCEL_THEME.fontFamily, size: 10 };
  });

  summarySheet.addRow([]);
  styleHeaderRow(summarySheet.addRow(['Top Keywords Gained', 'Ranking', 'Search Volume', 'Gain']));
  s.topKeywords.forEach((k, idx) => {
    const row = summarySheet.addRow([
      k.keyword,
      k.ranking,
      k.volume ?? '',
      k.positionGain ?? '',
    ]);
    styleDataRow(row, idx, [2, 3, 4]);
  });

  [42, 14, 18, 14].forEach((w, i) => {
    summarySheet.getColumn(i + 1).width = w;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
