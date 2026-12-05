import PptxGenJS from 'pptxgenjs';
import { Slide3BacklinkSummary } from '../semrush-refdomains/transformer';
import { buildDeliverableFilename } from '../shared/filename';
import {
  ANALYTICS_LOGO_DATA_URL,
  COGWHEEL_MARKETING_LOGO_DATA_URL,
  COVER_BG_DATA_URL,
  TECH_GEARS_LEFT_DATA_URL,
  TECH_GEARS_RIGHT_DATA_URL,
} from './templateAssets';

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
    slide4Image?: { dataUrl: string; width?: number; height?: number } | null;
    slide5Image?: { dataUrl: string; width?: number; height?: number } | null;
    slide6Image?: { dataUrl: string; width?: number; height?: number } | null;
    shareOfVoice: Array<{ hotelName: string; sovPct: number; isClient: boolean }>;
    top10CitedDomains: Array<{ domain: string; citations: number }>;
    topicScores: Array<{ topic: string; visibilityPct: number }>;
  };
}

const PURPLE_PRIMARY = '4E2D82';
const PURPLE_BORDER = '5E2B97';
const LAVENDER_HEADER = 'D9D2E9';
const TEAL_LINK = '0D9488';
const GREEN_GAIN = '274E13';
const DARK_TEXT = '222222';
const BODY_GRAY = '434343';
const BORDER_SUBTLE = 'D9D9D9';

export function buildFinalReportFilename(propertyName: string): string {
  return buildDeliverableFilename(propertyName, 'AI & SEO Visibility Report', 'pptx');
}

function addTemplateHeaderAndWatermark(slide: PptxGenJS.Slide, title: string) {
  slide.background = { color: 'FFFFFF' };

  // Circuit-gear watermarks placed behind cards/tables matching user's PPTX template
  slide.addImage({
    data: TECH_GEARS_LEFT_DATA_URL,
    x: 0.0,
    y: 0.85,
    w: 1.18,
    h: 2.31,
  });
  slide.addImage({
    data: TECH_GEARS_RIGHT_DATA_URL,
    x: 7.58,
    y: 1.7,
    w: 2.42,
    h: 3.925,
  });

  // Signature full-width #4E2D82 top header bar (h=0.85")
  slide.addShape('rect', {
    x: 0,
    y: 0,
    w: 10.0,
    h: 0.85,
    fill: { color: PURPLE_PRIMARY },
    line: { color: PURPLE_PRIMARY, width: 0 },
  });

  // White left-aligned slide title inside the top purple header bar
  slide.addText(title, {
    x: 0.25,
    y: 0.14,
    w: 7.9,
    h: 0.58,
    fontSize: 25,
    bold: true,
    color: 'FFFFFF',
    fontFace: 'Arial',
    align: 'left',
    valign: 'middle',
    margin: 0,
  });

  // Top-right white Cogwheel Marketing logo inside the top purple header bar
  slide.addImage({
    data: COGWHEEL_MARKETING_LOGO_DATA_URL,
    x: 8.43,
    y: 0.2,
    w: 1.36,
    h: 0.45,
  });
}

function formatContainedPlacement(
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  imgW?: number,
  imgH?: number
) {
  if (!imgW || !imgH || imgW <= 0 || imgH <= 0) {
    return { x: boxX, y: boxY, w: boxW, h: boxH };
  }
  const boxRatio = boxW / boxH;
  const imgRatio = imgW / imgH;
  if (imgRatio > boxRatio) {
    const h = boxW / imgRatio;
    return { x: boxX, y: boxY + (boxH - h) / 2, w: boxW, h };
  }
  const w = boxH * imgRatio;
  return { x: boxX + (boxW - w) / 2, y: boxY, w, h: boxH };
}

function addFramedDashboardImage(
  slide: PptxGenJS.Slide,
  img: { dataUrl: string; width?: number; height?: number }
) {
  slide.addShape('roundRect', {
    x: 0.18,
    y: 1.16,
    w: 6.33,
    h: 4.22,
    rectRadius: 0.08,
    fill: { color: 'FFFFFF' },
    line: { color: 'CBD5E1', width: 1.0 },
    shadow: {
      type: 'outer',
      color: '94A3B8',
      blur: 6,
      offset: 2,
      angle: 90,
      opacity: 0.25,
    },
  });
  const placed = formatContainedPlacement(0.25, 1.23, 6.19, 4.08, img.width, img.height);
  slide.addImage({
    data: img.dataUrl,
    x: placed.x,
    y: placed.y,
    w: placed.w,
    h: placed.h,
  });
}

export async function generateFinalSeoGeoDeck(payload: FinalSeoGeoPayload): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9'; // 10.0" x 5.625"
  pptx.title = `${payload.propertyName} — AI & SEO Visibility Report`;
  pptx.author = 'Cogwheel Analytics';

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

  // =========================================================================
  // SLIDE 1: Cover Slide
  // =========================================================================
  const s1 = pptx.addSlide();
  s1.addImage({
    data: COVER_BG_DATA_URL,
    x: 0,
    y: 0,
    w: 10.0,
    h: 5.625,
  });

  const propLen = payload.propertyName.trim().length;
  const coverTitleFontSize = propLen > 48 ? 30 : propLen > 34 ? 36 : 42;

  s1.addText(payload.propertyName, {
    x: 0.35,
    y: 1.31,
    w: 7.44,
    h: 1.39,
    fontSize: coverTitleFontSize,
    bold: true,
    color: 'FFFFFF',
    fontFace: 'Arial',
    valign: 'bottom',
    margin: 0,
  });

  s1.addText('AI & SEO Visibility Report', {
    x: 0.43,
    y: 2.75,
    w: 6.52,
    h: 1.0,
    fontSize: 31,
    color: 'FFFFFF',
    fontFace: 'Arial',
    valign: 'top',
    margin: 0,
  });

  s1.addImage({
    data: ANALYTICS_LOGO_DATA_URL,
    x: 2.22,
    y: 4.71,
    w: 1.79,
    h: 0.69,
  });

  // =========================================================================
  // SLIDE 2: Total Keyword Ranking Summary
  // =========================================================================
  const s2 = pptx.addSlide();
  addTemplateHeaderAndWatermark(s2, 'Total Keyword Ranking Summary');

  s2.addShape('rect', {
    x: 0.72,
    y: 1.34,
    w: 3.92,
    h: 2.94,
    fill: { color: 'FFFFFF' },
    line: { color: PURPLE_PRIMARY, width: 1.5 },
  });

  s2.addText(
    [
      {
        text: 'Part of the benefit of any SEO strategy project is getting more attention to a website through all of the changes being done.  This attracts the search engines to re-spider the site multiple times during the project.  The result can be new rankings for topics we did not focus on, but the spiders picked up to our benefit.',
        options: { fontSize: 11, color: DARK_TEXT, fontFace: 'Arial', breakLine: true, paraSpaceAfter: 10 },
      },
      {
        text: `These are the top keyword performers as of the end of our project.  For a full list of all keyword rankings, refer to the attached Organic Positions deliverable (${positionsFilename}).`,
        options: { fontSize: 11, color: DARK_TEXT, fontFace: 'Arial' },
      },
    ],
    {
      x: 0.85,
      y: 1.46,
      w: 3.66,
      h: 2.7,
      valign: 'top',
      margin: 0,
    }
  );

  s2.addText('Full Keyword Ranking List', {
    x: 0.8,
    y: 4.55,
    w: 3.7,
    h: 0.35,
    fontSize: 12,
    bold: true,
    underline: { style: 'sng' },
    color: TEAL_LINK,
    fontFace: 'Arial',
    margin: 0,
  });

  const topKw = payload.topKeywords.slice(0, 10);
  const kwRows: PptxGenJS.TableRow[] = [
    [
      {
        text: 'Keyword',
        options: {
          fill: { color: LAVENDER_HEADER },
          bold: true,
          color: '111111',
          fontSize: 11,
          fontFace: 'Arial',
          align: 'left',
          valign: 'middle',
        },
      },
      {
        text: 'Ranking',
        options: {
          fill: { color: LAVENDER_HEADER },
          bold: true,
          color: '111111',
          fontSize: 11,
          fontFace: 'Arial',
          align: 'center',
          valign: 'middle',
        },
      },
      {
        text: 'Search Volume',
        options: {
          fill: { color: LAVENDER_HEADER },
          bold: true,
          color: '111111',
          fontSize: 11,
          fontFace: 'Arial',
          align: 'center',
          valign: 'middle',
        },
      },
    ],
  ];

  if (topKw.length > 0) {
    topKw.forEach((kw) => {
      kwRows.push([
        {
          text: kw.keyword,
          options: { fill: { color: 'FFFFFF' }, color: DARK_TEXT, fontSize: 10.5, fontFace: 'Arial', align: 'left', valign: 'middle' },
        },
        {
          text: String(kw.ranking),
          options: { fill: { color: 'FFFFFF' }, color: DARK_TEXT, fontSize: 10.5, fontFace: 'Arial', align: 'center', valign: 'middle' },
        },
        {
          text: kw.volume !== null ? kw.volume.toLocaleString() : '—',
          options: { fill: { color: 'FFFFFF' }, color: DARK_TEXT, fontSize: 10.5, fontFace: 'Arial', align: 'center', valign: 'middle' },
        },
      ]);
    });
  } else {
    kwRows.push([
      { text: 'No keyword rows uploaded', options: { fill: { color: 'FFFFFF' }, color: '64748B', fontSize: 10.5, fontFace: 'Arial' } },
      { text: '—', options: { fill: { color: 'FFFFFF' }, color: '64748B', fontSize: 10.5, fontFace: 'Arial', align: 'center' } },
      { text: '—', options: { fill: { color: 'FFFFFF' }, color: '64748B', fontSize: 10.5, fontFace: 'Arial', align: 'center' } },
    ]);
  }

  s2.addTable(kwRows, {
    x: 4.92,
    y: 1.06,
    w: 4.45,
    colW: [2.09, 1.05, 1.31],
    rowH: 0.34,
    border: { type: 'solid', pt: 0.5, color: BORDER_SUBTLE },
    margin: [0.04, 0.08, 0.04, 0.08],
  });

  // =========================================================================
  // SLIDE 3: Backlinking & Referring Domains
  // =========================================================================
  const s3 = pptx.addSlide();
  addTemplateHeaderAndWatermark(s3, 'Backlinking & Referring Domains');

  const b = payload.backlinks;
  const hasBaseline = b.projectStartBacklinks !== null && b.projectEndBacklinks !== null;
  const gainDelta = b.backlinksGain ?? 0;
  const gainSign = gainDelta >= 0 ? '' : '-';
  const gainColor = gainDelta >= 0 ? GREEN_GAIN : 'B91C1C';

  // Soft white backing panel behind Progress Analysis for crystal legibility over watermark
  s3.addShape('roundRect', {
    x: 0.45,
    y: 1.12,
    w: 9.1,
    h: 1.48,
    rectRadius: 0.08,
    fill: { color: 'FFFFFF' },
    line: { color: LAVENDER_HEADER, width: 1.2 },
  });

  const progressRuns: PptxGenJS.TextProps[] = [
    { text: 'Progress Analysis: ', options: { bold: true, fontSize: 12, color: PURPLE_PRIMARY, fontFace: 'Arial' } },
  ];

  if (hasBaseline) {
    const startBl = b.projectStartBacklinks!;
    const endBl = b.projectEndBacklinks!;
    const rdStart = b.projectStartRefDomains ?? 0;
    const rdEnd = b.projectEndRefDomains ?? b.topNewReferringDomains.length;
    const rdGain = b.refDomainsGain ?? rdEnd - rdStart;

    progressRuns.push(
      { text: 'During the optimization period, total backlinks changed from ', options: { fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: `${startBl.toLocaleString()} to ${endBl.toLocaleString()}`, options: { bold: true, fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: ', a net change of ', options: { fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: `${Math.abs(gainDelta).toLocaleString()} backlinks`, options: { bold: true, fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: '. Referring domains moved from ', options: { fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: `${rdStart.toLocaleString()} to ${rdEnd.toLocaleString()}`, options: { bold: true, fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: `, ${rdGain >= 0 ? 'adding' : 'changing by'} `, options: { fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: `${Math.abs(rdGain).toLocaleString()} domains`, options: { bold: true, fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: '. Of the ', options: { fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: `${rdEnd.toLocaleString()}`, options: { bold: true, fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: ' referring domains, ', options: { fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: `${b.highAuthorityCount20to100.toLocaleString()}`, options: { bold: true, fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: ' have an Authority Score between ', options: { fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: '20 and 100', options: { bold: true, fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: '.', options: { fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } }
    );
  } else {
    progressRuns.push(
      { text: 'Current crawl verified ', options: { fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: `${b.projectEndRefDomains.toLocaleString()} qualified referring domains`, options: { bold: true, fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: ' and flagged ', options: { fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: `${b.topLostReferringDomains2025.length.toLocaleString()} lost/flagged domains`, options: { bold: true, fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: '. Of the verified referring domains, ', options: { fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: `${b.highAuthorityCount20to100.toLocaleString()}`, options: { bold: true, fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: ' have an Authority Score between ', options: { fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: '20 and 100', options: { bold: true, fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } },
      { text: '.', options: { fontSize: 12, color: DARK_TEXT, fontFace: 'Arial' } }
    );
  }

  s3.addText(progressRuns, {
    x: 0.65,
    y: 1.24,
    w: 8.7,
    h: 1.24,
    valign: 'middle',
    margin: 0,
  });

  // 3 clean bordered cards at y=2.86
  s3.addShape('rect', {
    x: 0.45,
    y: 2.86,
    w: 2.9,
    h: 1.75,
    fill: { color: 'FFFFFF' },
    line: { color: PURPLE_PRIMARY, width: 1.2 },
  });
  const newListRuns: PptxGenJS.TextProps[] = [
    {
      text: 'New Referring Domains:',
      options: { bold: true, fontSize: 13, color: PURPLE_PRIMARY, fontFace: 'Arial', breakLine: true, paraSpaceAfter: 6 },
    },
  ];
  const topNew = b.topNewReferringDomains.slice(0, 4);
  if (topNew.length > 0) {
    topNew.forEach((d) => {
      newListRuns.push({
        text: d,
        options: { fontSize: 12, color: BODY_GRAY, fontFace: 'Arial', breakLine: true, paraSpaceAfter: 3 },
      });
    });
  } else {
    newListRuns.push({
      text: 'None identified',
      options: { fontSize: 12, color: BODY_GRAY, fontFace: 'Arial', italic: true },
    });
  }
  s3.addText(newListRuns, { x: 0.6, y: 2.98, w: 2.6, h: 1.52, valign: 'top', margin: 0 });

  s3.addShape('rect', {
    x: 3.55,
    y: 2.86,
    w: 2.85,
    h: 1.75,
    fill: { color: 'FFFFFF' },
    line: { color: PURPLE_PRIMARY, width: 1.2 },
  });
  const lostListRuns: PptxGenJS.TextProps[] = [
    {
      text: 'Lost Referring Domains:',
      options: { bold: true, fontSize: 13, color: PURPLE_PRIMARY, fontFace: 'Arial', breakLine: true, paraSpaceAfter: 6 },
    },
  ];
  const topLost = b.topLostReferringDomains2025.slice(0, 4);
  if (topLost.length > 0) {
    topLost.forEach((d) => {
      lostListRuns.push({
        text: d,
        options: { fontSize: 12, color: BODY_GRAY, fontFace: 'Arial', breakLine: true, paraSpaceAfter: 3 },
      });
    });
  } else {
    lostListRuns.push({
      text: 'None identified',
      options: { fontSize: 12, color: BODY_GRAY, fontFace: 'Arial', italic: true },
    });
  }
  s3.addText(lostListRuns, { x: 3.7, y: 2.98, w: 2.55, h: 1.52, valign: 'top', margin: 0 });

  s3.addShape('rect', {
    x: 6.6,
    y: 2.86,
    w: 2.95,
    h: 1.75,
    fill: { color: 'FFFFFF' },
    line: { color: PURPLE_PRIMARY, width: 1.2 },
  });
  s3.addText('Backlinks Gained/Lost:', {
    x: 6.75,
    y: 2.98,
    w: 2.65,
    h: 0.3,
    bold: true,
    fontSize: 13,
    color: PURPLE_PRIMARY,
    fontFace: 'Arial',
    margin: 0,
  });

  const statRows: Array<{ label: string; value: string; bold?: boolean; color?: string }> = [
    {
      label: 'Project Start:',
      value: b.projectStartBacklinks !== null ? b.projectStartBacklinks.toLocaleString() : '—',
    },
    {
      label: 'Project End:',
      value: b.projectEndBacklinks !== null ? b.projectEndBacklinks.toLocaleString() : '—',
    },
    {
      label: 'Gain:',
      value:
        b.backlinksGain !== null
          ? `${gainSign}${Math.abs(b.backlinksGain).toLocaleString()}`
          : '—',
      bold: true,
      color: b.backlinksGain !== null ? gainColor : BODY_GRAY,
    },
  ];
  statRows.forEach((row, idx) => {
    const ry = 3.36 + idx * 0.32;
    s3.addText(row.label, {
      x: 6.75,
      y: ry,
      w: 1.4,
      h: 0.26,
      fontSize: 12,
      bold: Boolean(row.bold),
      color: row.color ?? BODY_GRAY,
      fontFace: 'Arial',
      margin: 0,
    });
    s3.addText(row.value, {
      x: 8.2,
      y: ry,
      w: 1.2,
      h: 0.26,
      fontSize: 12,
      bold: Boolean(row.bold),
      color: row.color ?? BODY_GRAY,
      fontFace: 'Arial',
      align: 'right',
      margin: 0,
    });
  });

  s3.addText(
    [
      { text: 'Full list of New and Lost ', options: { fontSize: 12, color: BODY_GRAY, fontFace: 'Arial' } },
      { text: 'referring domains', options: { fontSize: 12, color: TEAL_LINK, underline: { style: 'sng' }, fontFace: 'Arial' } },
      { text: ` (${refDomainsFilename}).`, options: { fontSize: 10.5, color: '64748B', fontFace: 'Arial' } },
    ],
    { x: 0.45, y: 4.88, w: 7.4, h: 0.38, margin: 0 }
  );

  // =========================================================================
  // SLIDE 4: AI Visibility Report — Overview / Uploaded Snapshot + Right Guide
  // =========================================================================
  const s4 = pptx.addSlide();
  addTemplateHeaderAndWatermark(s4, 'AI Visibility Report');

  const s4Img = payload.aiVisibility.slide4Image;
  if (s4Img?.dataUrl) {
    addFramedDashboardImage(s4, s4Img);
  } else {
    const ai = payload.aiVisibility;
    const scoreMeets = ai.visibilityScorePct >= 30;
    const sentimentVal = ai.brandSentimentScore;
    const sentimentDisplay =
      sentimentVal === null
        ? '—'
        : sentimentVal >= 58
          ? 'Above Average'
          : sentimentVal >= 45
            ? 'Average'
            : 'Below Average';

    const kpis: Array<{ title: string; value: string; badge: string; badgeColor: string; sub: string }> = [
      {
        title: 'VISIBILITY SCORE',
        value: `${ai.visibilityScorePct.toFixed(1)}%`,
        badge: scoreMeets ? 'Target >30% Met' : 'Target >30%',
        badgeColor: scoreMeets ? '15803D' : 'B45309',
        sub: `${ai.brandMentions.toLocaleString()} total AI mentions`,
      },
      {
        title: 'BRAND SENTIMENT',
        value: sentimentVal !== null ? `${Math.round(sentimentVal)}` : '—',
        badge: sentimentDisplay,
        badgeColor: sentimentVal !== null && sentimentVal >= 45 ? '15803D' : 'B91C1C',
        sub: '50 = Average / Factual Reference',
      },
      {
        title: 'BRAND MENTIONS',
        value: ai.brandMentions.toLocaleString(),
        badge: '4 Platforms',
        badgeColor: PURPLE_PRIMARY,
        sub: 'ChatGPT • AI Mode • Gemini • AI Overview',
      },
      {
        title: 'PAGES CITED',
        value: ai.pagesCited.toLocaleString(),
        badge: 'Cited URLs',
        badgeColor: '0369A1',
        sub: 'Unique source URLs grounding answers',
      },
    ];

    kpis.forEach((k, idx) => {
      const cx = idx % 2 === 0 ? 0.22 : 3.36;
      const cy = idx < 2 ? 1.32 : 3.25;
      s4.addShape('roundRect', {
        x: cx,
        y: cy,
        w: 2.98,
        h: 1.72,
        rectRadius: 0.1,
        fill: { color: 'FFFFFF' },
        line: { color: 'E2E8F0', width: 1 },
      });
      s4.addText(k.title, {
        x: cx + 0.18,
        y: cy + 0.14,
        w: 2.6,
        h: 0.25,
        fontSize: 9.5,
        bold: true,
        color: '64748B',
        fontFace: 'Arial',
        margin: 0,
      });
      s4.addText(k.value, {
        x: cx + 0.18,
        y: cy + 0.44,
        w: 1.45,
        h: 0.62,
        fontSize: 28,
        bold: true,
        color: '0F172A',
        fontFace: 'Arial',
        margin: 0,
      });
      s4.addText(k.badge, {
        x: cx + 1.55,
        y: cy + 0.58,
        w: 1.28,
        h: 0.28,
        fontSize: 8.5,
        bold: true,
        color: k.badgeColor,
        fontFace: 'Arial',
        align: 'right',
        margin: 0,
      });
      s4.addText(k.sub, {
        x: cx + 0.18,
        y: cy + 1.24,
        w: 2.62,
        h: 0.3,
        fontSize: 8.5,
        color: '64748B',
        fontFace: 'Arial',
        margin: 0,
      });
    });
  }

  // Right purple-bordered "How to Read This Report:" box (matching Slide 5 of user's template)
  s4.addShape('roundRect', {
    x: 6.63,
    y: 1.06,
    w: 3.23,
    h: 4.38,
    rectRadius: 0.12,
    fill: { color: 'FFFFFF' },
    line: { color: PURPLE_BORDER, width: 1.5 },
  });

  s4.addText(
    [
      { text: 'How to Read This Report:', options: { bold: true, fontSize: 8, color: DARK_TEXT, fontFace: 'Arial', breakLine: true, paraSpaceAfter: 4 } },
      { text: 'VISIBILITY SCORE: ', options: { bold: true, fontSize: 6.5, color: '000000', fontFace: 'Arial' } },
      {
        text: 'Every week we monitor each AI using 50 queries.  While there are literally an infinite number of queries that can be monitored, we have selected 50 as a sampling to represent typical questions guests may ask, such as: "What are the best hotels around [location name]?" or "What hotels give me easy access to [location name]?"  This list is fixed and cannot be modified at this time.  ',
        options: { fontSize: 6.5, color: '000000', fontFace: 'Arial' },
      },
      {
        text: 'There is no established KPI target for AI visibility.  For the time being, we are using the historical SEO ranking success rate of >30% as our target.  But the higher the number, the better.',
        options: { bold: true, italic: true, fontSize: 6.5, color: 'FF0000', fontFace: 'Arial', breakLine: true, paraSpaceAfter: 5 },
      },
      { text: 'BRAND SENTIMENT: ', options: { bold: true, fontSize: 6.5, color: '000000', fontFace: 'Arial' } },
      {
        text: 'We monitor the positive/neutral/negative connotations of the AI responses we receive that mention your property.  "Low/Below Average" indicates the AI is using more negative references to you than neutral or positive - e.g. "many people note the hotel is too far from [xyz]".  "Average" indicates the AI is using mostly factual references to you in its answers - e.g. "the hotel is 2 blocks from [xyz] and offers free parking."  "Above Average" or better indicates mostly positive references to you in its answers - e.g., "the hotel offers the best views of [xyz]."',
        options: { fontSize: 6.5, color: '000000', fontFace: 'Arial', breakLine: true, paraSpaceAfter: 5 },
      },
      { text: 'BRAND MENTIONS: ', options: { bold: true, fontSize: 6.5, color: '000000', fontFace: 'Arial' } },
      {
        text: 'This number does NOT correlate to the "Visibility Score".  This number simply adds up the total number of times your property was mentioned across the 4 platforms we monitor.  The higher the number the better.',
        options: { fontSize: 6.5, color: '000000', fontFace: 'Arial', breakLine: true, paraSpaceAfter: 5 },
      },
      { text: 'PAGES CITED: ', options: { bold: true, fontSize: 6.5, color: '000000', fontFace: 'Arial' } },
      {
        text: 'This tells us the total number of URLs the AIs are using to base their answers.  To see a breakout of these pages, you can reference the "Top 10 Cited Domains" box on the next page.  You will see domains like "tripadvisor", "reddit", "Expedia", and various Brand.com domains.  This helps us determine what information we can enhance to make answers better and boost your visibility.',
        options: { fontSize: 6.5, color: '000000', fontFace: 'Arial' },
      },
    ],
    {
      x: 6.71,
      y: 1.12,
      w: 3.07,
      h: 4.26,
      valign: 'top',
      margin: 0,
    }
  );

  // =========================================================================
  // SLIDE 5: AI Visibility Report — Share of Voice & Top 10 Cited Domains
  // =========================================================================
  const s5 = pptx.addSlide();
  addTemplateHeaderAndWatermark(s5, 'AI Visibility Report');

  const s5Img = payload.aiVisibility.slide5Image;
  if (s5Img?.dataUrl) {
    addFramedDashboardImage(s5, s5Img);
  } else {
    s5.addShape('roundRect', {
      x: 0.17,
      y: 1.25,
      w: 3.1,
      h: 3.9,
      rectRadius: 0.08,
      fill: { color: 'FFFFFF' },
      line: { color: 'E2E8F0', width: 1 },
    });
    s5.addText('Share of Voice', {
      x: 0.29,
      y: 1.35,
      w: 2.86,
      h: 0.3,
      fontSize: 11,
      bold: true,
      color: '1E293B',
      fontFace: 'Arial',
      margin: 0,
    });

    const sovList = payload.aiVisibility.shareOfVoice.slice(0, 8);
    const sovRows: PptxGenJS.TableRow[] = [
      [
        { text: 'BRAND', options: { fill: { color: LAVENDER_HEADER }, bold: true, fontSize: 8.5, color: '111111', fontFace: 'Arial' } },
        { text: 'SHARE', options: { fill: { color: LAVENDER_HEADER }, bold: true, fontSize: 8.5, color: '111111', fontFace: 'Arial', align: 'right' } },
      ],
    ];
    if (sovList.length > 0) {
      sovList.forEach((item) => {
        const rowFill = item.isClient ? 'F3E8FF' : 'FFFFFF';
        const rowColor = item.isClient ? PURPLE_PRIMARY : DARK_TEXT;
        sovRows.push([
          {
            text: item.hotelName,
            options: { fill: { color: rowFill }, bold: item.isClient, fontSize: 8.5, color: rowColor, fontFace: 'Arial' },
          },
          {
            text: `${item.sovPct.toFixed(1)}%`,
            options: { fill: { color: rowFill }, bold: true, fontSize: 8.5, color: rowColor, fontFace: 'Arial', align: 'right' },
          },
        ]);
      });
    } else {
      sovRows.push([
        { text: 'No competitor Share of Voice uploaded', options: { fill: { color: 'FFFFFF' }, fontSize: 8.5, color: '64748B', fontFace: 'Arial' } },
        { text: '—', options: { fill: { color: 'FFFFFF' }, fontSize: 8.5, color: '64748B', fontFace: 'Arial', align: 'right' } },
      ]);
    }
    s5.addTable(sovRows, {
      x: 0.27,
      y: 1.7,
      w: 2.9,
      colW: [2.15, 0.75],
      rowH: 0.34,
      border: { type: 'solid', pt: 0.5, color: BORDER_SUBTLE },
      margin: [0.03, 0.06, 0.03, 0.06],
    });

    s5.addShape('roundRect', {
      x: 3.39,
      y: 1.25,
      w: 3.13,
      h: 3.9,
      rectRadius: 0.08,
      fill: { color: 'FFFFFF' },
      line: { color: 'E2E8F0', width: 1 },
    });
    s5.addText('Top 10 Cited Domains', {
      x: 3.51,
      y: 1.35,
      w: 2.89,
      h: 0.3,
      fontSize: 11,
      bold: true,
      color: '1E293B',
      fontFace: 'Arial',
      margin: 0,
    });

    const citedList = payload.aiVisibility.top10CitedDomains.slice(0, 10);
    const citedRows: PptxGenJS.TableRow[] = [
      [
        { text: 'DOMAIN', options: { fill: { color: LAVENDER_HEADER }, bold: true, fontSize: 8.5, color: '111111', fontFace: 'Arial' } },
        { text: 'CITATIONS', options: { fill: { color: LAVENDER_HEADER }, bold: true, fontSize: 8.5, color: '111111', fontFace: 'Arial', align: 'right' } },
      ],
    ];
    if (citedList.length > 0) {
      citedList.forEach((c) => {
        citedRows.push([
          { text: c.domain, options: { fill: { color: 'FFFFFF' }, fontSize: 8.2, color: DARK_TEXT, fontFace: 'Arial' } },
          { text: c.citations.toLocaleString(), options: { fill: { color: 'FFFFFF' }, bold: true, fontSize: 8.2, color: DARK_TEXT, fontFace: 'Arial', align: 'right' } },
        ]);
      });
    } else {
      citedRows.push([
        { text: 'No cited domains uploaded', options: { fill: { color: 'FFFFFF' }, fontSize: 8.5, color: '64748B', fontFace: 'Arial' } },
        { text: '—', options: { fill: { color: 'FFFFFF' }, fontSize: 8.5, color: '64748B', fontFace: 'Arial', align: 'right' } },
      ]);
    }
    s5.addTable(citedRows, {
      x: 3.49,
      y: 1.7,
      w: 2.93,
      colW: [2.13, 0.8],
      rowH: 0.29,
      border: { type: 'solid', pt: 0.5, color: BORDER_SUBTLE },
      margin: [0.02, 0.06, 0.02, 0.06],
    });
  }

  s5.addShape('roundRect', {
    x: 6.64,
    y: 0.97,
    w: 3.23,
    h: 4.5,
    rectRadius: 0.12,
    fill: { color: 'FFFFFF' },
    line: { color: PURPLE_BORDER, width: 1.5 },
  });

  s5.addText(
    [
      { text: 'How to Read This Report:', options: { bold: true, fontSize: 11.5, color: DARK_TEXT, fontFace: 'Arial', breakLine: true, paraSpaceAfter: 6 } },
      { text: 'Share of Voice:  ', options: { bold: true, fontSize: 10, color: '000000', fontFace: 'Arial' } },
      {
        text: 'To put your visibility score in perspective to your competitors, we take all of the mentions we find for you and all of your competitors to get "100". Your mentions and their mentions are then displayed as a % of this whole to see how you compare to each other. If your Visibility Score is low, by example, but your SOV is high, it means you are still capturing more results than your comp set. Like the other metrics, no established benchmark exists yet.  But the higher the number, the better.',
        options: { fontSize: 10, color: '000000', fontFace: 'Arial', breakLine: true, paraSpaceAfter: 8 },
      },
      { text: 'Top 10 Cited Domains:  ', options: { bold: true, fontSize: 10, color: '000000', fontFace: 'Arial' } },
      {
        text: 'Of all of the answers AI is giving about you or your comp set, these are the domains it is citing as the source data for how it made its decisions.  This is useful in ongoing strategies to see what sites should gain more of your attention for content or reviews.',
        options: { fontSize: 10, color: '000000', fontFace: 'Arial' },
      },
    ],
    {
      x: 6.72,
      y: 1.05,
      w: 3.07,
      h: 4.34,
      valign: 'top',
      margin: 0,
    }
  );

  // =========================================================================
  // SLIDE 6: AI Visibility Report — Topic Performance & Visibility Score
  // =========================================================================
  const s6 = pptx.addSlide();
  addTemplateHeaderAndWatermark(s6, 'AI Visibility Report');

  const s6Img = payload.aiVisibility.slide6Image;
  if (s6Img?.dataUrl) {
    addFramedDashboardImage(s6, s6Img);
  } else {
    s6.addShape('roundRect', {
      x: 0.17,
      y: 1.25,
      w: 6.35,
      h: 3.9,
      rectRadius: 0.08,
      fill: { color: 'FFFFFF' },
      line: { color: 'E2E8F0', width: 1 },
    });
    s6.addText('Topic Visibility Performance', {
      x: 0.31,
      y: 1.36,
      w: 6.0,
      h: 0.3,
      fontSize: 11.5,
      bold: true,
      color: '1E293B',
      fontFace: 'Arial',
      margin: 0,
    });

    const topicList = payload.aiVisibility.topicScores.slice(0, 10);
    const topicRows: PptxGenJS.TableRow[] = [
      [
        { text: 'TOPIC', options: { fill: { color: LAVENDER_HEADER }, bold: true, fontSize: 9.5, color: '111111', fontFace: 'Arial' } },
        { text: 'VISIBILITY SCORE', options: { fill: { color: LAVENDER_HEADER }, bold: true, fontSize: 9.5, color: '111111', fontFace: 'Arial', align: 'center' } },
        { text: 'TARGET (>30%)', options: { fill: { color: LAVENDER_HEADER }, bold: true, fontSize: 9.5, color: '111111', fontFace: 'Arial', align: 'center' } },
      ],
    ];

    if (topicList.length > 0) {
      topicList.forEach((t) => {
        const meets = t.visibilityPct >= 30;
        topicRows.push([
          { text: t.topic, options: { fill: { color: 'FFFFFF' }, fontSize: 9.2, color: DARK_TEXT, fontFace: 'Arial' } },
          {
            text: `${t.visibilityPct.toFixed(1)}%`,
            options: { fill: { color: 'FFFFFF' }, bold: true, fontSize: 9.2, color: meets ? '15803D' : PURPLE_PRIMARY, fontFace: 'Arial', align: 'center' },
          },
          {
            text: meets ? 'Meets Target' : 'Below 30%',
            options: { fill: { color: meets ? 'DCFCE7' : 'FEF2F2' }, bold: true, fontSize: 8.5, color: meets ? '15803D' : 'B91C1C', fontFace: 'Arial', align: 'center' },
          },
        ]);
      });
    } else {
      topicRows.push([
        { text: 'No topic visibility rows uploaded', options: { fill: { color: 'FFFFFF' }, fontSize: 9.2, color: '64748B', fontFace: 'Arial' } },
        { text: '—', options: { fill: { color: 'FFFFFF' }, fontSize: 9.2, color: '64748B', fontFace: 'Arial', align: 'center' } },
        { text: '—', options: { fill: { color: 'FFFFFF' }, fontSize: 9.2, color: '64748B', fontFace: 'Arial', align: 'center' } },
      ]);
    }

    s6.addTable(topicRows, {
      x: 0.31,
      y: 1.72,
      w: 6.07,
      colW: [3.62, 1.25, 1.2],
      rowH: 0.3,
      border: { type: 'solid', pt: 0.5, color: BORDER_SUBTLE },
      margin: [0.03, 0.08, 0.03, 0.08],
    });
  }

  s6.addShape('roundRect', {
    x: 6.64,
    y: 0.97,
    w: 3.23,
    h: 4.5,
    rectRadius: 0.12,
    fill: { color: 'FFFFFF' },
    line: { color: PURPLE_BORDER, width: 1.5 },
  });

  s6.addText(
    [
      { text: 'How to Read This Report:', options: { bold: true, fontSize: 11.5, color: DARK_TEXT, fontFace: 'Arial', breakLine: true, paraSpaceAfter: 6 } },
      { text: 'Topic:  ', options: { bold: true, fontSize: 10.5, color: '000000', fontFace: 'Arial' } },
      {
        text: 'We monitor various prompts as an average guest might ask as they are researching your market for hotels.  While it is not possible to monitor every possible prompt a guest may ask, these are intended to represent typical prompts that an average guest may use.  This gives us a basic understanding of how visible your property is in the key areas we monitor.',
        options: { fontSize: 10.5, color: '000000', fontFace: 'Arial', breakLine: true, paraSpaceAfter: 10 },
      },
      { text: 'Visibility Score:  ', options: { bold: true, fontSize: 10.5, color: '000000', fontFace: 'Arial' } },
      {
        text: 'Same as the overall score, this is intended to show your estimated visibility for any given topic.  ',
        options: { fontSize: 10.5, color: '000000', fontFace: 'Arial' },
      },
      {
        text: 'There is no established KPI target for AI visibility.  For the time being, we are using the historical SEO ranking success rate of >30% as our target.  But the higher the number, the better.',
        options: { bold: true, italic: true, fontSize: 10.5, color: '000000', fontFace: 'Arial' },
      },
    ],
    {
      x: 6.72,
      y: 1.12,
      w: 3.07,
      h: 4.2,
      valign: 'top',
      margin: 0,
    }
  );

  const out = await pptx.write({ outputType: 'nodebuffer' });
  return Buffer.from(out as Uint8Array);
}
