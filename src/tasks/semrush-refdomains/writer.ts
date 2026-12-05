import ExcelJS from 'exceljs';
import { EXCEL_THEME } from './config';
import { styleDataRow, styleHeaderRow } from '../shared/excelStyles';
import { CleanRefDomainRecord, RefDomainsTransformOutput } from './transformer';

function populateDomainSheet(
  sheet: ExcelJS.Worksheet,
  rows: CleanRefDomainRecord[],
  isLostSheet: boolean
) {
  sheet.views = [{ state: 'frozen', ySplit: 1 }];

  const headers = isLostSheet
    ? ['Domain', 'Authority Score', 'Backlinks', 'First Seen', 'Last Seen (2025)', 'Status']
    : ['Domain', 'Authority Score', 'Backlinks', 'First Seen', 'Last Seen', 'Status', 'HTTP', 'Website Title'];

  const headerRow = sheet.addRow(headers);
  styleHeaderRow(headerRow);

  const numericCols = isLostSheet ? [2, 3] : [2, 3, 7];

  rows.forEach((item, idx) => {
    const values = isLostSheet
      ? [item.domain, item.ascore, item.backlinks ?? '', item.firstSeen, item.lastSeen, item.status]
      : [
          item.domain,
          item.ascore,
          item.backlinks ?? '',
          item.firstSeen,
          item.lastSeen,
          item.status,
          item.httpStatus ?? '',
          item.pageTitle,
        ];

    const row = sheet.addRow(values);
    styleDataRow(row, idx, numericCols);
  });

  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, rows.length + 1), column: headers.length },
  };

  const widths = isLostSheet ? [34, 18, 14, 15, 18, 16] : [34, 18, 14, 15, 15, 14, 10, 44];
  widths.forEach((w, i) => {
    sheet.getColumn(i + 1).width = w;
  });
}

export async function writeRefDomainsWorkbook(data: RefDomainsTransformOutput): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'SEO & AI Visibility Studio';
  workbook.created = new Date();

  const activeSheet = workbook.addWorksheet('Referring Domains');
  populateDomainSheet(activeSheet, data.activeAndNewDomains, false);

  const lostSheet = workbook.addWorksheet('Lost Referring Domains (2025)');
  populateDomainSheet(lostSheet, data.lostDomains2025, true);

  const summarySheet = workbook.addWorksheet('Slide 3 Summary');
  const s = data.slide3Summary;

  const titleRow = summarySheet.addRow(['Metric', 'Value']);
  styleHeaderRow(titleRow);

  const summaryRows: Array<[string, string | number]> = [
    ['Property Name', s.propertyName],
    ['Project Start Backlinks', s.projectStartBacklinks ?? ''],
    ['Project End Backlinks', s.projectEndBacklinks ?? ''],
    ['Backlinks Gain', s.backlinksGain ?? ''],
    ['Project Start Referring Domains', s.projectStartRefDomains ?? ''],
    ['Project End Referring Domains (ascore > 6, Live)', s.projectEndRefDomains],
    ['Referring Domains Gain', s.refDomainsGain ?? ''],
    ['Referring Domains (Authority Score 20–100)', s.highAuthorityCount20to100],
    ['Top 3 New Referring Domains', s.topNewReferringDomains.join(', ')],
    ['Top 3 Lost Referring Domains (2025)', s.topLostReferringDomains2025.join(', ')],
    ['Slide 3 Progress Analysis Copy', s.progressAnalysisText],
    ['Filtered Out (ascore <= 6)', s.excludedLowAscoreCount],
    ['Filtered Out (Dead / Bad-Type Domains)', s.excludedBadOrDeadCount],
  ];

  summaryRows.forEach(([metric, value]) => {
    const r = summarySheet.addRow([metric, value]);
    r.getCell(1).font = { name: EXCEL_THEME.fontFamily, size: 10, bold: true };
    r.getCell(2).font = { name: EXCEL_THEME.fontFamily, size: 10 };
    r.getCell(2).alignment = { wrapText: true, vertical: 'middle' };
  });

  summarySheet.getColumn(1).width = 44;
  summarySheet.getColumn(2).width = 72;

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
