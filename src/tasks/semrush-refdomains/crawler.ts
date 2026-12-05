import { BAD_DOMAIN_KEYWORDS, BAD_TLDS, PARKED_HTML_SIGNATURES } from './config';

export interface DomainCrawlResult {
  domain: string;
  isValidWebsite: boolean;
  httpStatus: number | null;
  pageTitle: string;
  rejectionReason: string | null;
}

export type DomainValidatorFn = (domain: string) => Promise<DomainCrawlResult>;

export function checkStaticBrandSafety(domain: string, category = ''): string | null {
  const lower = `${domain} ${category}`.toLowerCase();

  for (const tld of BAD_TLDS) {
    if (domain.endsWith(tld)) {
      return `Blocked high-risk TLD (${tld})`;
    }
  }

  for (const kw of BAD_DOMAIN_KEYWORDS) {
    if (lower.includes(kw)) {
      return `Blocked brand-safety keyword (${kw})`;
    }
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(domain)) {
    return 'Raw IP host rejected';
  }
  if ((domain.match(/-/g) || []).length >= 4) {
    return 'Spam-like multi-hyphen domain structure';
  }

  return null;
}

export async function crawlAndValidateDomain(
  domain: string,
  timeoutMs = 3000
): Promise<DomainCrawlResult> {
  const staticBlock = checkStaticBrandSafety(domain);
  if (staticBlock) {
    return {
      domain,
      isValidWebsite: false,
      httpStatus: null,
      pageTitle: '',
      rejectionReason: staticBlock,
    };
  }

  const candidateUrls = [`https://${domain}`, `http://${domain}`];

  for (const url of candidateUrls) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; HospitalitySEOBot/2.0; +https://seo-geo-visibility-studio.local)',
          Accept: 'text/html,application/xhtml+xml',
        },
      });
      clearTimeout(timer);

      if (response.status >= 400) {
        continue;
      }

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
        return {
          domain,
          isValidWebsite: false,
          httpStatus: response.status,
          pageTitle: '',
          rejectionReason: `Non-HTML content-type (${contentType || 'unknown'})`,
        };
      }

      const htmlSnippet = (await response.text()).slice(0, 24_576);
      const lowerHtml = htmlSnippet.toLowerCase();

      for (const sig of PARKED_HTML_SIGNATURES) {
        if (lowerHtml.includes(sig)) {
          return {
            domain,
            isValidWebsite: false,
            httpStatus: response.status,
            pageTitle: '',
            rejectionReason: `Parked or for-sale domain (${sig})`,
          };
        }
      }

      for (const kw of BAD_DOMAIN_KEYWORDS) {
        if (lowerHtml.includes(kw)) {
          return {
            domain,
            isValidWebsite: false,
            httpStatus: response.status,
            pageTitle: '',
            rejectionReason: `Unsafe page content (${kw})`,
          };
        }
      }

      const titleMatch = htmlSnippet.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const pageTitle = titleMatch?.[1]
        ? titleMatch[1].replace(/\s+/g, ' ').trim().slice(0, 140)
        : '';

      return {
        domain,
        isValidWebsite: true,
        httpStatus: response.status,
        pageTitle,
        rejectionReason: null,
      };
    } catch {
      clearTimeout(timer);
    }
  }

  return {
    domain,
    isValidWebsite: false,
    httpStatus: null,
    pageTitle: '',
    rejectionReason: 'Unreachable / DNS or TLS failure',
  };
}

export async function crawlDomainsBatch(
  domains: string[],
  validator: DomainValidatorFn = crawlAndValidateDomain,
  concurrency = 16,
  onProgress?: (completed: number, total: number, domain: string) => void
): Promise<Map<string, DomainCrawlResult>> {
  const unique = Array.from(new Set(domains));
  const results = new Map<string, DomainCrawlResult>();
  let cursor = 0;
  let completed = 0;

  async function worker() {
    while (cursor < unique.length) {
      const idx = cursor++;
      const domain = unique[idx];
      if (!domain) continue;
      const res = await validator(domain);
      results.set(domain, res);
      completed++;
      onProgress?.(completed, unique.length, domain);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, Math.max(unique.length, 1)) }, () =>
      unique.length > 0 ? worker() : Promise.resolve()
    )
  );
  return results;
}
