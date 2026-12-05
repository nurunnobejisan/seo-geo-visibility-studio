import {
  HIGH_AUTHORITY_MAX,
  HIGH_AUTHORITY_MIN,
  LOST_TARGET_YEAR,
  MIN_AUTHORITY_SCORE,
} from './config';
import { checkStaticBrandSafety, DomainCrawlResult } from './crawler';
import { RawRefDomainRow } from './parser';

export interface CleanRefDomainRecord {
  domain: string;
  ascore: number;
  backlinks: number | null;
  firstSeen: string;
  lastSeen: string;
  status: 'New' | 'Active' | 'Lost (2025)';
  httpStatus: number | null;
  pageTitle: string;
}

export interface Slide3BacklinkSummary {
  propertyName: string;
  projectStartBacklinks: number | null;
  projectEndBacklinks: number | null;
  backlinksGain: number | null;
  projectStartRefDomains: number | null;
  projectEndRefDomains: number;
  refDomainsGain: number | null;
  highAuthorityCount20to100: number;
  topNewReferringDomains: string[];
  topLostReferringDomains2025: string[];
  progressAnalysisText: string;
  excludedLowAscoreCount: number;
  excludedBadOrDeadCount: number;
}

export interface RefDomainsTransformOutput {
  activeAndNewDomains: CleanRefDomainRecord[];
  lostDomains2025: CleanRefDomainRecord[];
  slide3Summary: Slide3BacklinkSummary;
}

function isYear2025(dateStr: string | null): boolean {
  if (!dateStr) return false;
  return dateStr.startsWith(`${LOST_TARGET_YEAR}-`) || dateStr.includes(`${LOST_TARGET_YEAR}`);
}

export function transformRefDomains(
  propertyName: string,
  rawRows: RawRefDomainRow[],
  crawlMap: Map<string, DomainCrawlResult>,
  baseline?: { startBacklinks?: number | null; startRefDomains?: number | null }
): RefDomainsTransformOutput {
  let excludedLowAscoreCount = 0;
  let excludedBadOrDeadCount = 0;

  const activeAndNewDomains: CleanRefDomainRecord[] = [];
  const lostDomains2025: CleanRefDomainRecord[] = [];

  for (const row of rawRows) {
    // Rule 1: Exclude Domain ascore <= 6 (strictly require > 6)
    if (row.ascore === null || row.ascore <= MIN_AUTHORITY_SCORE) {
      excludedLowAscoreCount++;
      continue;
    }

    // Rule 2: Brand safety check (applies to both active and 2025 lost domains)
    const staticReason = checkStaticBrandSafety(row.domain, row.category);
    if (staticReason) {
      excludedBadOrDeadCount++;
      continue;
    }

    const isLostStatus = row.status.toLowerCase().includes('lost') || Boolean(row.lostDate);
    const effectiveLostDate = row.lostDate || (isLostStatus ? row.lastSeen : null);

    // Route 2025 Lost Referring Domains
    if (isLostStatus && isYear2025(effectiveLostDate)) {
      lostDomains2025.push({
        domain: row.domain,
        ascore: row.ascore,
        backlinks: row.backlinks,
        firstSeen: row.firstSeen ?? '',
        lastSeen: effectiveLostDate ?? '',
        status: 'Lost (2025)',
        httpStatus: null,
        pageTitle: '',
      });
      continue;
    }

    // Skip non-2025 lost domains
    if (isLostStatus) continue;

    // Rule 3: Active/New domains MUST pass live website crawl validation
    const crawl = crawlMap.get(row.domain);
    if (!crawl || !crawl.isValidWebsite) {
      excludedBadOrDeadCount++;
      continue;
    }

    const isNew =
      row.status.toLowerCase().includes('new') ||
      (row.firstSeen !== null && row.firstSeen >= '2025-01-01');

    activeAndNewDomains.push({
      domain: row.domain,
      ascore: row.ascore,
      backlinks: row.backlinks,
      firstSeen: row.firstSeen ?? '',
      lastSeen: row.lastSeen ?? '',
      status: isNew ? 'New' : 'Active',
      httpStatus: crawl.httpStatus,
      pageTitle: crawl.pageTitle,
    });
  }

  // Deterministic sort: Authority Score DESC, then Backlinks DESC, then Domain ASC
  const sorter = (a: CleanRefDomainRecord, b: CleanRefDomainRecord) =>
    b.ascore - a.ascore ||
    (b.backlinks ?? 0) - (a.backlinks ?? 0) ||
    a.domain.localeCompare(b.domain);

  activeAndNewDomains.sort(sorter);
  lostDomains2025.sort(sorter);

  const highAuthorityCount20to100 = activeAndNewDomains.filter(
    (d) => d.ascore >= HIGH_AUTHORITY_MIN && d.ascore <= HIGH_AUTHORITY_MAX
  ).length;

  const endRefDomains = activeAndNewDomains.length;
  const endBacklinks = activeAndNewDomains.reduce((sum, d) => sum + (d.backlinks ?? 0), 0);

  const startBacklinks = baseline?.startBacklinks ?? null;
  const startRefDomains = baseline?.startRefDomains ?? null;
  const backlinksGain = startBacklinks !== null ? endBacklinks - startBacklinks : null;
  const refDomainsGain = startRefDomains !== null ? endRefDomains - startRefDomains : null;

  const newCandidates = activeAndNewDomains.filter((d) => d.status === 'New');
  const topNewPool = newCandidates.length >= 3 ? newCandidates : activeAndNewDomains;
  const topNewReferringDomains = topNewPool.slice(0, 3).map((d) => d.domain);
  const topLostReferringDomains2025 = lostDomains2025.slice(0, 3).map((d) => d.domain);

  const progressAnalysisText =
    startBacklinks !== null && startRefDomains !== null
      ? `During the optimization period, total backlinks increased from ${startBacklinks} to ${endBacklinks}, representing a gain of ${backlinksGain} backlinks. Referring domains grew from ${startRefDomains} to ${endRefDomains}, an increase of ${refDomainsGain} domains. Notably, ${highAuthorityCount20to100} referring domains have an Authority Score between 20 and 100.`
      : `At project completion, ${propertyName} achieved ${endBacklinks} verified backlinks across ${endRefDomains} live, brand-safe referring domains (Authority Score > 6). Notably, ${highAuthorityCount20to100} referring domains have an Authority Score between 20 and 100.`;

  return {
    activeAndNewDomains,
    lostDomains2025,
    slide3Summary: {
      propertyName,
      projectStartBacklinks: startBacklinks,
      projectEndBacklinks: endBacklinks,
      backlinksGain,
      projectStartRefDomains: startRefDomains,
      projectEndRefDomains: endRefDomains,
      refDomainsGain,
      highAuthorityCount20to100,
      topNewReferringDomains,
      topLostReferringDomains2025,
      progressAnalysisText,
      excludedLowAscoreCount,
      excludedBadOrDeadCount,
    },
  };
}
