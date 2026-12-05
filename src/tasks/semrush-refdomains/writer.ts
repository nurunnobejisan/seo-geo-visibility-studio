import ExcelJS from 'exceljs';
import { styleDataRow, styleHeaderRow } from '../shared/excelStyles';
import { RefDomainsTransformOutput } from './transformer';

export async function writeRefDomainsWorkbook(data: RefDomainsTransformOutput): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'SEO & GEO Visibility Studio';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Referring Domains');
  sheet.views = [{ state: 'frozen', ySplit: 1 }];

  const headers = ['Domain ascore', 'Domain', 'Backlinks', 'First seen', 'Last seen'];
  styleHeaderRow(sheet.addRow(headers));

  data.activeAndNewDomains.forEach((item, idx) => {
    const row = sheet.addRow([
      item.ascore,
      item.domain,
      item.backlinks ?? '',
      item.firstSeen,
      item.lastSeen,
    ]);
    styleDataRow(row, idx, [1, 3]);
  });

  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, data.activeAndNewDomains.length + 1), column: headers.length },
  };

  [16, 36, 14, 16, 16].forEach((w, i) => {
    sheet.getColumn(i + 1).width = w;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
