import PptxGenJS from 'pptxgenjs';
import { Slide3BacklinkSummary } from '../semrush-refdomains/transformer';
import { buildDeliverableFilename } from '../shared/filename';

export interface FinalSeoGeoPayload {
  propertyName: string;
  topKeywords: Array<{
    keyword: string;
    ranking: number;
    volume: number | null;
    positionGain?: number | null;
  }>;
  rankBuckets?: {
    top3: number;
    pos4_10: number;
    pos11_20: number;
    pos21_40: number;
  };
  backlinks: Slide3BacklinkSummary;
  aiVisibility: {
    visibilityScorePct: number; // Target > 30%
    brandSentimentScore: number | null; // 50 = neutral factual, >50 = positive
    brandMentions: number;
    pagesCited: number;
    shareOfVoice: Array<{ hotelName: string; sovPct: number; isClient: boolean }>;
    top10CitedDomains: Array<{ domain: string; citations: number }>;
    topicScores: Array<{ topic: string; visibilityPct: number }>;
  };
}

export function buildFinalReportFilename(propertyName: string): string {
  return buildDeliverableFilename(propertyName, 'Final SEO-GEO Analysis Report', 'pptx');
}

export async function generateFinalSeoGeoDeck(payload: FinalSeoGeoPayload): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.title = `${payload.propertyName} — Final SEO/GEO Analysis Report`;
  pptx.author = 'SEO & AI Visibility Studio';

  const positionsFilename = buildDeliverableFilename(
    payload.propertyName,
    'Organic Positions',
    'xlsx'
  );
  const refDomainsFilename = buildDeliverableFilename(
    payload.propertyName,
    'Referring Domains',
    'xlsx'
  );

  // SLIDE 1: Cover
  const s1 = pptx.addSlide();
  s1.background = { color: '1B365D' };
  s1.addShape(pptx.ShapeType.rect, {
    x: 0.8,
    y: 1.85,
    w: 1.2,
    h: 0.08,
    fill: { color: '63B3ED' },
    line: { color: '63B3ED' },
  });
  s1.addText(payload.propertyName, {
    x: 0.8,
    y: 2.1,
    w: 11.7,
    h: 1.2,
    fontSize: 34,
    bold: true,
    color: 'FFFFFF',
    fontFace: 'Calibri',
  });
  s1.addText('Final SEO/GEO Analysis Report', {
    x: 0.8,
    y: 3.4,
    w: 11.7,
    h: 0.7,
    fontSize: 20,
    color: '90CDF4',
    fontFace: 'Calibri',
  });
  s1.addText('Organic Search • Backlinking & Authority • AI Visibility (GEO)', {
    x: 0.8,
    y: 4.3,
    w: 11.7,
    h: 0.4,
    fontSize: 12,
    color: 'CBD5E0',
    fontFace: 'Calibri',
  });

  // SLIDE 2: Total Keyword Ranking Summary
  const s2 = pptx.addSlide();
  s2.addText('Total Keyword Ranking Summary', {
    x: 0.6,
    y: 0.4,
    w: 12,
    h: 0.6,
    fontSize: 24,
    bold: true,
    color: '1B365D',
    fontFace: 'Calibri',
  });
  const kwRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Top Keywords Gained', options: { bold: true, color: 'FFFFFF', fill: { color: '1B365D' } } },
      { text: 'Ranking', options: { bold: true, color: 'FFFFFF', fill: { color: '1B365D' }, align: 'right' } },
      { text: 'Search Volume', options: { bold: true, color: 'FFFFFF', fill: { color: '1B365D' }, align: 'right' } },
    ],
    ...payload.topKeywords.slice(0, 11).map((k, idx) => [
      { text: k.keyword, options: { fill: { color: idx % 2 === 1 ? 'F7FAFC' : 'FFFFFF' } } },
      { text: String(k.ranking), options: { align: 'right' as const, fill: { color: idx % 2 === 1 ? 'F7FAFC' : 'FFFFFF' } } },
      {
        text: k.volume !== null ? k.volume.toLocaleString() : '—',
        options: { align: 'right' as const, fill: { color: idx % 2 === 1 ? 'F7FAFC' : 'FFFFFF' } },
      },
    ]),
  ];
  s2.addTable(kwRows, {
    x: 0.6,
    y: 1.25,
    w: 12.1,
    colW: [7.6, 2.0, 2.5],
    fontSize: 11,
    fontFace: 'Calibri',
    border: { pt: 0.5, color: 'CBD5E0' },
  });
  s2.addText(`Full Workbook Reference: ${positionsFilename}`, {
    x: 0.6,
    y: 6.85,
    w: 12.1,
    h: 0.35,
    fontSize: 10,
    italic: true,
    color: '4A5568',
  });

  // SLIDE 3: Backlinking & Referring Domains
  const s3 = pptx.addSlide();
  s3.addText('Backlinking & Referring Domains', {
    x: 0.6,
    y: 0.4,
    w: 12,
    h: 0.6,
    fontSize: 24,
    bold: true,
    color: '1B365D',
    fontFace: 'Calibri',
  });
  s3.addText(`Progress Analysis: ${payload.backlinks.progressAnalysisText}`, {
    x: 0.6,
    y: 1.1,
    w: 12.1,
    h: 1.0,
    fontSize: 12,
    color: '2D3748',
    fontFace: 'Calibri',
  });
  s3.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 2.2,
    w: 5.8,
    h: 1.65,
    fill: { color: 'F0FFF4' },
    line: { color: 'C6F6D5' },
  });
  s3.addText(
    `New Referring Domains (Top 3 Live):\n${
      payload.backlinks.topNewReferringDomains.join('\n') || 'None'
    }`,
    {
      x: 0.8,
      y: 2.35,
      w: 5.4,
      h: 1.4,
      fontSize: 12,
      bold: true,
      color: '22543D',
      fontFace: 'Calibri',
    }
  );
  s3.addShape(pptx.ShapeType.rect, {
    x: 6.9,
    y: 2.2,
    w: 5.8,
    h: 1.65,
    fill: { color: 'FFF5F5' },
    line: { color: 'FED7D7' },
  });
  s3.addText(
    `Lost Referring Domains (2025):\n${
      payload.backlinks.topLostReferringDomains2025.join('\n') || 'None'
    }`,
    {
      x: 7.1,
      y: 2.35,
      w: 5.4,
      h: 1.4,
      fontSize: 12,
      bold: true,
      color: '742A2A',
      fontFace: 'Calibri',
    }
  );
  s3.addTable(
    [
      [
        { text: 'Backlinks & Referring Domains', options: { bold: true, color: 'FFFFFF', fill: { color: '1B365D' } } },
        { text: 'Backlinks', options: { bold: true, color: 'FFFFFF', fill: { color: '1B365D' }, align: 'right' } },
        { text: 'Referring Domains', options: { bold: true, color: 'FFFFFF', fill: { color: '1B365D' }, align: 'right' } },
      ],
      [
        { text: 'Project Start' },
        { text: String(payload.backlinks.projectStartBacklinks ?? '—'), options: { align: 'right' } },
        { text: String(payload.backlinks.projectStartRefDomains ?? '—'), options: { align: 'right' } },
      ],
      [
        { text: 'Project End' },
        { text: String(payload.backlinks.projectEndBacklinks ?? '—'), options: { align: 'right' } },
        { text: String(payload.backlinks.projectEndRefDomains), options: { align: 'right' } },
      ],
      [
        { text: 'Gain', options: { bold: true } },
        { text: String(payload.backlinks.backlinksGain ?? '—'), options: { bold: true, align: 'right' } },
        { text: String(payload.backlinks.refDomainsGain ?? '—'), options: { bold: true, align: 'right' } },
      ],
    ],
    {
      x: 0.6,
      y: 4.15,
      w: 7.2,
      colW: [3.2, 2.0, 2.0],
      fontSize: 12,
      fontFace: 'Calibri',
      border: { pt: 0.5, color: 'CBD5E0' },
    }
  );
  s3.addShape(pptx.ShapeType.rect, {
    x: 8.1,
    y: 4.15,
    w: 4.6,
    h: 1.75,
    fill: { color: 'EDF2F7' },
    line: { color: 'CBD5E0' },
  });
  s3.addText(String(payload.backlinks.highAuthorityCount20to100), {
    x: 8.1,
    y: 4.35,
    w: 4.6,
    h: 0.8,
    fontSize: 32,
    bold: true,
    align: 'center',
    color: '1B365D',
  });
  s3.addText('Referring Domains with Authority Score 20–100', {
    x: 8.3,
    y: 5.2,
    w: 4.2,
    h: 0.5,
    fontSize: 11,
    align: 'center',
    color: '4A5568',
  });
  s3.addText(`Full Workbook Reference: ${refDomainsFilename}`, {
    x: 0.6,
    y: 6.85,
    w: 12.1,
    h: 0.35,
    fontSize: 10,
    italic: true,
    color: '4A5568',
  });

  // SLIDE 4: AI Visibility KPI Scorecard
  const s4 = pptx.addSlide();
  s4.addText('AI Visibility Progress — Executive Scorecard', {
    x: 0.6,
    y: 0.4,
    w: 12,
    h: 0.6,
    fontSize: 24,
    bold: true,
    color: '1B365D',
    fontFace: 'Calibri',
  });
  s4.addText('Monitored weekly across 4 AI platforms using 20 fixed guest queries', {
    x: 0.6,
    y: 1.0,
    w: 12,
    h: 0.4,
    fontSize: 12,
    color: '4A5568',
  });
  const kpis = [
    { label: 'Visibility Score (Target >30%)', val: `${payload.aiVisibility.visibilityScorePct}%` },
    {
      label: 'Brand Sentiment (50 = Neutral)',
      val:
        payload.aiVisibility.brandSentimentScore !== null
          ? `${payload.aiVisibility.brandSentimentScore} / 100`
          : '—',
    },
    { label: 'Brand Mentions (4 Platforms)', val: String(payload.aiVisibility.brandMentions) },
    { label: 'Pages Cited (Unique URLs)', val: String(payload.aiVisibility.pagesCited) },
  ];
  kpis.forEach((kpi, i) => {
    const xPos = 0.6 + i * 3.1;
    s4.addShape(pptx.ShapeType.rect, {
      x: xPos,
      y: 1.65,
      w: 2.9,
      h: 2.1,
      fill: { color: 'EDF2F7' },
      line: { color: 'CBD5E0' },
    });
    s4.addText(kpi.val, {
      x: xPos,
      y: 1.95,
      w: 2.9,
      h: 0.85,
      fontSize: 26,
      bold: true,
      align: 'center',
      color: '1B365D',
    });
    s4.addText(kpi.label, {
      x: xPos + 0.1,
      y: 2.9,
      w: 2.7,
      h: 0.65,
      fontSize: 10,
      align: 'center',
      color: '4A5568',
    });
  });

  // SLIDE 5: Share of Voice & Top 10 Cited Domains
  const s5 = pptx.addSlide();
  s5.addText('AI Visibility Progress — Share of Voice & Top Cited Domains', {
    x: 0.6,
    y: 0.4,
    w: 12,
    h: 0.6,
    fontSize: 22,
    bold: true,
    color: '1B365D',
    fontFace: 'Calibri',
  });
  s5.addTable(
    [
      [
        { text: 'Property / Competitor', options: { bold: true, color: 'FFFFFF', fill: { color: '1B365D' } } },
        { text: 'Share of Voice %', options: { bold: true, color: 'FFFFFF', fill: { color: '1B365D' }, align: 'right' } },
      ],
      ...(payload.aiVisibility.shareOfVoice.length > 0
        ? payload.aiVisibility.shareOfVoice.map((c) => [
            {
              text: c.hotelName,
              options: { bold: c.isClient, fill: { color: c.isClient ? 'EBF8FF' : 'FFFFFF' } },
            },
            {
              text: `${c.sovPct.toFixed(1)}%`,
              options: {
                bold: c.isClient,
                align: 'right' as const,
                fill: { color: c.isClient ? 'EBF8FF' : 'FFFFFF' },
              },
            },
          ])
        : [[{ text: 'No competitor SOV data provided' }, { text: '—', options: { align: 'right' as const } }]]),
    ],
    {
      x: 0.6,
      y: 1.3,
      w: 6.2,
      colW: [4.3, 1.9],
      fontSize: 11,
      border: { pt: 0.5, color: 'CBD5E0' },
    }
  );
  s5.addTable(
    [
      [
        { text: 'Top 10 Cited Domains', options: { bold: true, color: 'FFFFFF', fill: { color: '2C5282' } } },
        { text: 'Citations', options: { bold: true, color: 'FFFFFF', fill: { color: '2C5282' }, align: 'right' } },
      ],
      ...(payload.aiVisibility.top10CitedDomains.length > 0
        ? payload.aiVisibility.top10CitedDomains.slice(0, 10).map((d) => [
            { text: d.domain },
            { text: String(d.citations), options: { align: 'right' as const } },
          ])
        : [[{ text: 'No cited domains extracted yet' }, { text: '—', options: { align: 'right' as const } }]]),
    ],
    {
      x: 7.1,
      y: 1.3,
      w: 5.6,
      colW: [4.0, 1.6],
      fontSize: 11,
      border: { pt: 0.5, color: 'CBD5E0' },
    }
  );

  // SLIDE 6: Topic-Level AI Visibility
  const s6 = pptx.addSlide();
  s6.addText('AI Visibility Progress — Topic Visibility Breakdown', {
    x: 0.6,
    y: 0.4,
    w: 12,
    h: 0.6,
    fontSize: 22,
    bold: true,
    color: '1B365D',
    fontFace: 'Calibri',
  });
  s6.addTable(
    [
      [
        { text: 'Guest Search Topic', options: { bold: true, color: 'FFFFFF', fill: { color: '1B365D' } } },
        { text: 'Visibility Score (Target >30%)', options: { bold: true, color: 'FFFFFF', fill: { color: '1B365D' }, align: 'right' } },
      ],
      ...(payload.aiVisibility.topicScores.length > 0
        ? payload.aiVisibility.topicScores.map((t, idx) => [
            { text: t.topic, options: { fill: { color: idx % 2 === 1 ? 'F7FAFC' : 'FFFFFF' } } },
            {
              text: `${t.visibilityPct}%`,
              options: {
                align: 'right' as const,
                bold: t.visibilityPct >= 30,
                color: t.visibilityPct >= 30 ? '22543D' : '2D3748',
                fill: { color: idx % 2 === 1 ? 'F7FAFC' : 'FFFFFF' },
              },
            },
          ])
        : [[{ text: 'No topic visibility breakdown extracted yet' }, { text: '—', options: { align: 'right' as const } }]]),
    ],
    {
      x: 0.6,
      y: 1.3,
      w: 12.1,
      colW: [8.6, 3.5],
      fontSize: 12,
      border: { pt: 0.5, color: 'CBD5E0' },
    }
  );

  const out = await pptx.write({ outputType: 'nodebuffer' });
  return Buffer.from(out as ArrayBuffer);
}
