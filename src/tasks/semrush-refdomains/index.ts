import { crawlDomainsBatch, DomainValidatorFn } from './crawler';
import { buildRefDomainsFilename } from './filename';
import { parseSemrushRefDomains } from './parser';
import {
  LastSeenFallbackMode,
  RefDomainsTransformOutput,
  transformRefDomains,
} from './transformer';
import { writeRefDomainsWorkbook } from './writer';

export interface RunRefDomainsTaskOptions {
  propertyName: string;
  fileBuffer: Buffer;
  originalFilename: string;
  baseline?: {
    startBacklinks?: number | null;
    startRefDomains?: number | null;
    lastSeenFallback?: LastSeenFallbackMode;
  };
  validator?: DomainValidatorFn;
  onProgress?: (completed: number, total: number, domain: string) => void;
}

export interface RunRefDomainsTaskResult {
  outputFilename: string;
  xlsxBuffer: Buffer;
  summary: RefDomainsTransformOutput['slide3Summary'];
  warnings: string[];
}

export async function runSemrushRefDomainsTask(
  options: RunRefDomainsTaskOptions
): Promise<RunRefDomainsTaskResult> {
  if (!options.propertyName?.trim()) {
    throw new Error('Please select a property in the sidebar before uploading a Referring Domains file.');
  }

  const outputFilename = buildRefDomainsFilename(options.propertyName);
  const { rows, warnings } = parseSemrushRefDomains(options.fileBuffer, options.originalFilename);

  const candidateDomains = rows
    .filter((r) => r.ascore !== null && r.ascore > 6 && !r.status.toLowerCase().includes('lost'))
    .map((r) => r.domain);

  const crawlMap = await crawlDomainsBatch(
    candidateDomains,
    options.validator,
    16,
    options.onProgress
  );
  const transformed = transformRefDomains(
    options.propertyName.trim(),
    rows,
    crawlMap,
    options.baseline
  );

  const hasExplicitLost = rows.some(
    (r) => r.status.toLowerCase().includes('lost') || Boolean(r.lostDate)
  );
  if (!hasExplicitLost && transformed.lostDomains2025.length > 0) {
    warnings.push(
      `No explicit "Lost" rows found; populated ${transformed.lostDomains2025.length} Lost Referring Domains from the "Last seen" column.`
    );
  }

  const xlsxBuffer = await writeRefDomainsWorkbook(transformed);

  return {
    outputFilename,
    xlsxBuffer,
    summary: transformed.slide3Summary,
    warnings,
  };
}
