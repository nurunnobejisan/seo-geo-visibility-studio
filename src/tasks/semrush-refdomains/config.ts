export interface RefDomainColumnConfig {
  domain: string[];
  ascore: string[];
  backlinks: string[];
  firstSeen: string[];
  lastSeen: string[];
  lostDate: string[];
  status: string[];
  country: string[];
  category: string[];
}

export const REFDOMAIN_HEADER_ALIASES: RefDomainColumnConfig = {
  domain: ['domain', 'referring domain', 'root domain', 'source domain', 'target url'],
  ascore: ['ascore', 'authority score', 'domain ascore', 'as', 'authority'],
  backlinks: ['backlinks', 'links', 'total backlinks', 'backlinks count'],
  firstSeen: ['first seen', 'first_seen', 'discovered', 'new date'],
  lastSeen: ['last seen', 'last_seen', 'updated'],
  lostDate: ['lost', 'lost date', 'lost_date', 'date lost'],
  status: ['status', 'type', 'link status', 'state'],
  country: ['country', 'ip country'],
  category: ['category', 'categories', 'niche'],
};

export const MIN_AUTHORITY_SCORE = 6; // Strict > 6 (keeps 7+)
export const HIGH_AUTHORITY_MIN = 20;
export const HIGH_AUTHORITY_MAX = 100;
export const LOST_TARGET_YEAR = 2025;

export const BAD_DOMAIN_KEYWORDS = [
  'casino', 'poker', 'betting', 'slots', 'gambling', 'jackpot',
  'porn', 'xxx', 'escort', 'adult', 'nsfw', 'camgirl',
  'viagra', 'cialis', 'pharmacy-online', 'payday-loan',
  'warez', 'crack', 'keygen', 'hack-tool', 'phishing',
  'seo-link-farm', 'pbn-', 'buy-backlinks', 'link-directory-spam',
];

export const BAD_TLDS = ['.tk', '.ml', '.ga', '.cf', '.gq', '.xyz', '.top', '.click', '.loan'];

export const PARKED_HTML_SIGNATURES = [
  'this domain is for sale',
  'buy this domain',
  'domain is parked',
  'parked free, courtesy of',
  'hugedomains.com',
  'sedoparking.com',
  'dan.com/buy-domain',
  'godaddy.com/domainsearch',
  'afternic.com',
];

export const EXCEL_THEME = {
  headerFill: 'FF1B365D', // Deep Hospitality Navy
  subHeaderFill: 'FF2C5282',
  zebraFill: 'FFF7FAFC',
  accentGreenFill: 'FFE6FFFA',
  accentRedFill: 'FFFFF5F5',
  borderColor: 'FFD9E2EC',
  fontFamily: 'Calibri',
};
