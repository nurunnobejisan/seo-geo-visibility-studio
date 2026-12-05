import { cleanDomain } from '../semrush-refdomains/parser';
import { AiVisibilitySummary, normalizeShareOfVoice, ShareOfVoiceEntry } from './transformer';

export interface TextParseOutput {
  partial: Partial<AiVisibilitySummary>;
  warnings: string[];
}

const KNOWN_NOISE_DOMAINS = new Set([
  'semrush.com',
  'localhost',
  'example.com',
  'vercel.app',
  'w3.org',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
]);

function stripBenchmarkNotes(text: string): string {
  return text
    .replace(/\(target\s*[><=]*\s*\d+(?:\.\d+)?%?\)/gi, ' ')
    .replace(/benchmark\s*(?:target)?\s*[:\-]?\s*[><=]*\s*\d+(?:\.\d+)?%?/gi, ' ')
    .replace(/\b50\s*=\s*(?:factual\s+)?neutral[^;\n]*/gi, ' ')
    .replace(/\b0\s*[–-]\s*100\s*scale/gi, ' ');
}

function extractFirstNumber(text: string, patterns: RegExp[]): number | null {
  for (const re of patterns) {
    const m = text.match(re);
    if (m && m[1]) {
      const cleaned = m[1].replace(/,/g, '');
      const num = Number(cleaned);
      if (Number.isFinite(num)) return num;
    }
  }
  return null;
}

function extractKpiNearLine(
  lines: string[],
  labelRegex: RegExp,
  valueRegex: RegExp,
  excludeLineRegex?: RegExp
): number | null {
  for (let i = 0; i < lines.length; i++) {
    if (excludeLineRegex && excludeLineRegex.test(lines[i])) continue;
    if (!labelRegex.test(lines[i])) continue;
    // Check same line and next 2 lines (typical KPI card layout)
    for (let offset = 0; offset <= 2 && i + offset < lines.length; offset++) {
      const candidateLine =
        offset === 0 ? lines[i].replace(labelRegex, ' ') : lines[i + offset];
      const match = candidateLine.match(valueRegex);
      if (match && match[1]) {
        const num = Number(match[1].replace(/,/g, ''));
        if (Number.isFinite(num)) return num;
      }
    }
  }
  return null;
}

function isPropertyMatch(candidateName: string, propertyName: string): boolean {
  const propTokens = propertyName
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 4);
  const lower = candidateName.toLowerCase();
  if (propTokens.length === 0) return false;
  const matches = propTokens.filter((t) => lower.includes(t));
  return matches.length >= Math.min(2, propTokens.length);
}

/**
 * Deterministically parses AI Visibility KPIs, Share of Voice, Cited Domains,
 * and Topic Visibility scores from PDF text or screenshot OCR text.
 * Never fabricates missing metrics.
 */
export function parseAiVisibilityText(
  rawText: string,
  propertyName: string
): TextParseOutput {
  const warnings: string[] = [];
  const cleanedText = stripBenchmarkNotes(rawText.replace(/\r\n/g, '\n'));
  const lines = cleanedText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  // 1. Visibility Score %
  const visibilityScorePct =
    extractFirstNumber(cleanedText, [
      /(?:ai\s+)?visibility\s*(?:score|rate|%)?[:\s\-–|]*([0-9]{1,3}(?:\.[0-9]+)?)\s*%/i,
      /([0-9]{1,3}(?:\.[0-9]+)?)\s*%\s*(?:ai\s+)?visibility/i,
    ]) ??
    extractKpiNearLine(
      lines,
      /\b(?:ai\s+)?visibility(?:\s+score)?\b/i,
      /\b([0-9]{1,3}(?:\.[0-9]+)?)\s*%/,
      /topic|breakdown/i
    );

  // 2. Brand Sentiment (0–100; 50 = neutral)
  const brandSentimentScore =
    extractFirstNumber(cleanedText, [
      /(?:brand\s+)?sentiment(?:\s+score)?[:\s\-–|]*([0-9]{1,3}(?:\.[0-9]+)?)(?:\s*\/\s*100)?/i,
      /([0-9]{1,3}(?:\.[0-9]+)?)\s*\/\s*100\s*(?:brand\s+)?sentiment/i,
    ]) ??
    extractKpiNearLine(
      lines,
      /\b(?:brand\s+)?sentiment(?:\s+score)?\b/i,
      /\b([0-9]{1,3}(?:\.[0-9]+)?)(?:\s*\/\s*100|\s*%)?/
    );

  // 3. Brand Mentions
  const brandMentions =
    extractFirstNumber(cleanedText, [
      /(?:brand|total)\s+mentions[:\s\-–|]*([0-9][0-9,]*)/i,
      /mentions(?:\s*\([^)]*\))?[:\s\-–|]*([0-9][0-9,]*)/i,
    ]) ??
    extractKpiNearLine(
      lines,
      /\b(?:brand|total)?\s*mentions\b/i,
      /\b([0-9][0-9,]*)\b/
    );

  // 4. Pages Cited
  const pagesCited =
    extractFirstNumber(cleanedText, [
      /(?:unique\s+)?(?:pages|urls)\s+cited[:\s\-–|]*([0-9][0-9,]*)/i,
      /cited\s+(?:pages|urls)[:\s\-–|]*([0-9][0-9,]*)/i,
    ]) ??
    extractKpiNearLine(
      lines,
      /\b(?:pages\s+cited|cited\s+pages|unique\s+(?:source\s+)?urls)\b/i,
      /\b([0-9][0-9,]*)\b/
    );

  // 5. Cited Domains (domain + optional count on same line)
  const domainCounts = new Map<string, number>();
  const domainLineRegex =
    /(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|org|net|edu|gov|io|co|travel|info|us|ai|biz))(?:\b|\/)/gi;

  for (const line of lines) {
    let match: RegExpExecArray | null;
    domainLineRegex.lastIndex = 0;
    while ((match = domainLineRegex.exec(line)) !== null) {
      const dom = cleanDomain(match[1]);
      if (!dom || KNOWN_NOISE_DOMAINS.has(dom) || dom.length < 4) continue;
      const tail = line.slice(match.index + match[0].length);
      const countMatch = tail.match(/^\s*[:\-–|()\s]*([0-9]{1,4})\b(?!\s*%)/);
      const count = countMatch ? Number(countMatch[1]) : 1;
      const existing = domainCounts.get(dom) ?? 0;
      domainCounts.set(dom, Math.max(existing, count));
    }
  }

  const top10CitedDomains = Array.from(domainCounts.entries())
    .map(([domain, citations]) => ({ domain, citations }))
    .sort((a, b) => b.citations - a.citations || a.domain.localeCompare(b.domain))
    .slice(0, 10);

  // 6. Share of Voice & Topic Visibility lines
  const sovRaw: Array<{ hotelName: string; sovPct: number; isClient: boolean }> = [];
  const topicScores: Array<{ topic: string; visibilityPct: number }> = [];

  let currentSection: 'none' | 'sov' | 'topics' = 'none';
  for (const line of lines) {
    const lower = line.toLowerCase();
    if (/share\s+of\s+voice|\bsov\b|competitor/i.test(lower)) {
      currentSection = 'sov';
      continue;
    }
    if (/topic\s+visibility|guest\s+search\s+topic|topics?\s+breakdown/i.test(lower)) {
      currentSection = 'topics';
      continue;
    }

    const pctMatch =
      line.match(/^([A-Za-z0-9&/'\-.,\s]{4,70}?)\s*[:\-–|\t]+\s*([0-9]{1,3}(?:\.[0-9]+)?)\s*%$/) ??
      line.match(/^([A-Za-z0-9&/'\-.,\s]{4,70}?)\s+([0-9]{1,3}(?:\.[0-9]+)?)\s*%$/);

    if (!pctMatch) continue;
    const label = pctMatch[1].trim();
    const pct = Number(pctMatch[2]);
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) continue;
    if (/visibility\s+score|target|benchmark/i.test(label)) continue;

    if (currentSection === 'sov') {
      sovRaw.push({
        hotelName: label,
        sovPct: pct,
        isClient: isPropertyMatch(label, propertyName),
      });
    } else if (currentSection === 'topics') {
      topicScores.push({ topic: label, visibilityPct: pct });
    } else if (
      /(?:hotel|inn|suites|marriott|hilton|hyatt|courtyard|hampton|holiday|residence|springhill|homewood)/i.test(
        label
      )
    ) {
      sovRaw.push({
        hotelName: label,
        sovPct: pct,
        isClient: isPropertyMatch(label, propertyName),
      });
    }
  }

  let shareOfVoice: ShareOfVoiceEntry[] = [];
  if (sovRaw.length > 0) {
    shareOfVoice = normalizeShareOfVoice(
      sovRaw.map((s) => ({
        hotelName: s.hotelName,
        mentions: s.sovPct,
        isClient: s.isClient,
      }))
    );
  }

  if (visibilityScorePct === null) {
    warnings.push('Could not detect Visibility Score (%) from the uploaded PDF/image text.');
  }
  if (brandSentimentScore === null) {
    warnings.push('Could not detect Brand Sentiment (0–100) from the uploaded PDF/image text.');
  }
  if (brandMentions === null) {
    warnings.push('Could not detect Brand Mentions count from the uploaded PDF/image text.');
  }

  return {
    partial: {
      propertyName,
      visibilityScorePct: visibilityScorePct ?? 0,
      brandSentimentScore:
        brandSentimentScore !== null ? Math.max(0, Math.min(100, brandSentimentScore)) : null,
      brandMentions: brandMentions ?? 0,
      pagesCited: pagesCited ?? 0,
      shareOfVoice,
      top10CitedDomains,
      topicScores,
      platformBreakdown: [],
    },
    warnings,
  };
}
