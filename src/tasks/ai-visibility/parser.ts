import * as XLSX from 'xlsx';
import { AI_HEADER_ALIASES } from './config';
import {
  detectHeaderRow,
  normalizeHeader,
  parseCleanNumber,
} from '../shared/workbookParser';
import { cleanDomain } from '../semrush-refdomains/parser';

export interface RawAiPromptRow {
  prompt: string;
  topic: string;
  platform: string;
  mentioned: boolean;
  sentimentScore: number | null;
  mentionsCount: number;
  citedUrls: string[];
  citedDomains: string[];
}

export interface RawCompetitorMention {
  hotelName: string;
  mentions: number;
  isClient: boolean;
}

export interface AiVisibilityParseResult {
  promptRows: RawAiPromptRow[];
  competitorMentions: RawCompetitorMention[];
  explicitCitedDomains: Array<{ domain: string; citations: number }>;
  explicitTopics: Array<{ topic: string; visibilityPct: number }>;
  warnings: string[];
}

function parseBooleanFlag(val: unknown): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val > 0;
  const s = String(val ?? '').trim().toLowerCase();
  return ['yes', 'true', '1', 'y', 'mentioned', 'visible', 'cited'].includes(s);
}

function parseSentimentValue(val: unknown): number | null {
  const num = parseCleanNumber(val);
  if (num !== null) {
    return Math.max(0, Math.min(100, num));
  }
  const s = String(val ?? '').trim().toLowerCase();
  if (!s) return null;
  if (s.includes('very positive')) return 85;
  if (s.includes('positive')) return 70;
  if (s.includes('neutral') || s.includes('factual')) return 50;
  if (s.includes('negative')) return 30;
  return null;
}

function splitList(raw: unknown): string[] {
  const s = String(raw ?? '').trim();
  if (!s) return [];
  return s
    .split(/[,;\n|]+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

export function parseAiVisibilityWorkbook(
  buffer: Buffer,
  filename: string,
  propertyName: string
): AiVisibilityParseResult {
  const warnings: string[] = [];
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  if (!workbook.SheetNames.length) {
    throw new Error(`Uploaded AI Visibility file "${filename}" contains no worksheets.`);
  }

  const promptRows: RawAiPromptRow[] = [];
  const competitorMentions: RawCompetitorMention[] = [];
  const explicitCitedDomains: Array<{ domain: string; citations: number }> = [];
  const explicitTopics: Array<{ topic: string; visibilityPct: number }> = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
    if (matrix.length < 2) continue;

    // 1. Check if this sheet is a prompt-level AI audit table
    const promptMatch = detectHeaderRow(matrix, AI_HEADER_ALIASES, ['prompt']);
    if (promptMatch.headerRowIdx !== -1) {
      const cols = promptMatch.detectedColumns;
      for (let r = promptMatch.headerRowIdx + 1; r < matrix.length; r++) {
        const line = matrix[r];
        const prompt = String(line[cols.prompt] ?? '').trim();
        if (!prompt) continue;

        const urls = 'citedUrl' in cols ? splitList(line[cols.citedUrl]) : [];
        const rawDomains = 'citedDomain' in cols ? splitList(line[cols.citedDomain]) : [];
        const derivedDomains = urls.map((u) => cleanDomain(u)).filter((d) => d.includes('.'));
        const citedDomains = Array.from(
          new Set([
            ...rawDomains.map((d) => cleanDomain(d)).filter((d) => d.includes('.')),
            ...derivedDomains,
          ])
        );

        const mentioned =
          'mentioned' in cols
            ? parseBooleanFlag(line[cols.mentioned])
            : ('mentionsCount' in cols ? (parseCleanNumber(line[cols.mentionsCount]) ?? 0) > 0 : false);

        const mentionsCount =
          'mentionsCount' in cols
            ? (parseCleanNumber(line[cols.mentionsCount]) ?? (mentioned ? 1 : 0))
            : (mentioned ? 1 : 0);

        promptRows.push({
          prompt,
          topic: 'topic' in cols ? String(line[cols.topic] ?? '').trim() || 'General Stay' : 'General Stay',
          platform: 'platform' in cols ? String(line[cols.platform] ?? '').trim() || 'AI Search' : 'AI Search',
          mentioned,
          sentimentScore: 'sentiment' in cols ? parseSentimentValue(line[cols.sentiment]) : null,
          mentionsCount,
          citedUrls: urls,
          citedDomains,
        });
      }
      continue;
    }

    // 2. Check if this sheet is a Competitor Share of Voice table
    const header0 = matrix[0].map(normalizeHeader);
    const hasCompetitorCol = header0.some((h) => AI_HEADER_ALIASES.competitor.includes(h));
    const hasMentionsCol = header0.some((h) =>
      ['mentions', 'brand mentions', 'share of voice', 'sov', 'sov %'].includes(h)
    );
    if (hasCompetitorCol && hasMentionsCol) {
      const nameIdx = header0.findIndex((h) => AI_HEADER_ALIASES.competitor.includes(h));
      const valIdx = header0.findIndex((h) =>
        ['mentions', 'brand mentions', 'share of voice', 'sov', 'sov %'].includes(h)
      );
      const clientIdx = header0.findIndex((h) => ['is client', 'client', 'target'].includes(h));

      for (let r = 1; r < matrix.length; r++) {
        const hotelName = String(matrix[r][nameIdx] ?? '').trim();
        const mentions = parseCleanNumber(matrix[r][valIdx]);
        if (!hotelName || mentions === null) continue;
        const isClient =
          clientIdx !== -1
            ? parseBooleanFlag(matrix[r][clientIdx])
            : hotelName.toLowerCase().includes(propertyName.toLowerCase().split(' ')[0] || '');
        competitorMentions.push({ hotelName, mentions, isClient });
      }
      continue;
    }

    // 3. Check if this sheet is a Cited Domains summary table
    const hasDomainCol = header0.some((h) => ['domain', 'cited domain', 'source'].includes(h));
    const hasCitCol = header0.some((h) => ['citations', 'count', 'mentions'].includes(h));
    if (hasDomainCol && hasCitCol) {
      const dIdx = header0.findIndex((h) => ['domain', 'cited domain', 'source'].includes(h));
      const cIdx = header0.findIndex((h) => ['citations', 'count', 'mentions'].includes(h));
      for (let r = 1; r < matrix.length; r++) {
        const domain = cleanDomain(String(matrix[r][dIdx] ?? ''));
        const citations = parseCleanNumber(matrix[r][cIdx]);
        if (domain && domain.includes('.') && citations !== null) {
          explicitCitedDomains.push({ domain, citations });
        }
      }
      continue;
    }

    // 4. Check if this sheet is a Topic Visibility table
    const hasTopicCol = header0.some((h) => AI_HEADER_ALIASES.topic.includes(h));
    const hasVisCol = header0.some((h) =>
      ['visibility', 'visibility %', 'visibility score', 'score'].includes(h)
    );
    if (hasTopicCol && hasVisCol) {
      const tIdx = header0.findIndex((h) => AI_HEADER_ALIASES.topic.includes(h));
      const vIdx = header0.findIndex((h) =>
        ['visibility', 'visibility %', 'visibility score', 'score'].includes(h)
      );
      for (let r = 1; r < matrix.length; r++) {
        const topic = String(matrix[r][tIdx] ?? '').trim();
        const visibilityPct = parseCleanNumber(matrix[r][vIdx]);
        if (topic && visibilityPct !== null) {
          explicitTopics.push({ topic, visibilityPct });
        }
      }
    }
  }

  if (
    promptRows.length === 0 &&
    competitorMentions.length === 0 &&
    explicitTopics.length === 0
  ) {
    throw new Error(
      `Invalid AI Visibility file "${filename}": could not locate Prompt/Query, Share of Voice, or Topic Visibility columns.`
    );
  }

  if (competitorMentions.length === 0) {
    warnings.push(
      'No competitor Share of Voice sheet was detected; Share of Voice table will only list the target property.'
    );
  }

  return {
    promptRows,
    competitorMentions,
    explicitCitedDomains,
    explicitTopics,
    warnings,
  };
}
