import { RawPositionRow } from './parser';

export interface CleanPositionRecord {
  keyword: string;
  ranking: number;
  previousRanking: number | null;
  positionGain: number | null;
  volume: number | null;
  traffic: number | null;
  url: string;
  status: 'New' | 'Improved' | 'Steady' | 'Declined';
}

export interface Slide2KeywordSummary {
  propertyName: string;
  totalTrackedKeywords: number;
  improvedKeywordsCount: number;
  top10KeywordsCount: number;
  topKeywords: Array<{
    keyword: string;
    ranking: number;
    volume: number | null;
    positionGain: number | null;
  }>;
}

export interface PositionsTransformOutput {
  records: CleanPositionRecord[];
  slide2Summary: Slide2KeywordSummary;
}

export function transformPositions(
  propertyName: string,
  rawRows: RawPositionRow[]
): PositionsTransformOutput {
  // Deduplicate by keyword keeping best (lowest) ranking
  const deduped = new Map<string, RawPositionRow>();
  for (const row of rawRows) {
    const key = row.keyword.toLowerCase();
    const existing = deduped.get(key);
    if (!existing || row.ranking < existing.ranking) {
      deduped.set(key, row);
    }
  }

  const records: CleanPositionRecord[] = Array.from(deduped.values()).map((row) => {
    const isNew =
      row.positionType.toLowerCase().includes('new') ||
      (row.previousRanking !== null && row.previousRanking === 0);

    const positionGain =
      row.previousRanking !== null && row.previousRanking > 0
        ? row.previousRanking - row.ranking
        : null;

    let status: CleanPositionRecord['status'] = 'Steady';
    if (isNew) status = 'New';
    else if (positionGain !== null && positionGain > 0) status = 'Improved';
    else if (positionGain !== null && positionGain < 0) status = 'Declined';

    return {
      keyword: row.keyword,
      ranking: row.ranking,
      previousRanking: row.previousRanking && row.previousRanking > 0 ? row.previousRanking : null,
      positionGain,
      volume: row.volume,
      traffic: row.traffic,
      url: row.url,
      status,
    };
  });

  // Sort for Slide 2: highest positive gain first, then search volume DESC, then ranking ASC
  records.sort((a, b) => {
    const gainA = a.positionGain ?? -9999;
    const gainB = b.positionGain ?? -9999;
    if (gainB !== gainA) return gainB - gainA;
    const volDiff = (b.volume ?? 0) - (a.volume ?? 0);
    if (volDiff !== 0) return volDiff;
    return a.ranking - b.ranking;
  });

  const improvedKeywordsCount = records.filter(
    (r) => r.status === 'Improved' || r.status === 'New'
  ).length;
  const top10KeywordsCount = records.filter((r) => r.ranking <= 10).length;

  // Slide 2 contract: Top 8–11 gained keywords (default 10)
  const gainedPool = records.filter(
    (r) => (r.positionGain !== null && r.positionGain > 0) || r.status === 'New'
  );
  const selectedPool = gainedPool.length >= 8 ? gainedPool : records;

  const topKeywords = selectedPool.slice(0, 10).map((r) => ({
    keyword: r.keyword,
    ranking: r.ranking,
    volume: r.volume,
    positionGain: r.positionGain,
  }));

  return {
    records,
    slide2Summary: {
      propertyName,
      totalTrackedKeywords: records.length,
      improvedKeywordsCount,
      top10KeywordsCount,
      topKeywords,
    },
  };
}
