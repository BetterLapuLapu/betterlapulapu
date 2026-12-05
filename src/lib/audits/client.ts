/**
 * A small client for the BetterGov.ph audits API (audits.bettergov.ph), which
 * serves the Commission on Audit's Annual Financial Reports on Local
 * Governments: audited financial statements (CY 2002–2025), COA audit
 * opinions and the findings behind them. The API is read-only, CORS-open and
 * edge-cached, so the browser calls it directly.
 *
 * API reference: https://audits.bettergov.ph/api/v1/openapi.json
 */

export const DEFAULT_AUDITS_API = 'https://audits.bettergov.ph';
export const AUDITS_API_BASE = (
  import.meta.env.VITE_AUDITS_API_BASE || DEFAULT_AUDITS_API
).replace(/\/+$/, '');
/** The City's slug on audits.bettergov.ph. */
export const AUDITS_LGU_SLUG =
  import.meta.env.VITE_AUDITS_LGU_SLUG || 'city-lapu-lapu-cebu';
/** The City's page on the audits explorer, for "see the source" links. */
export const AUDITS_LGU_URL = `${DEFAULT_AUDITS_API}/lgu/${AUDITS_LGU_SLUG}`;

/** One year of audited statements. Amounts are in pesos. */
export interface AuditStatement {
  fy: number;
  /** Accounting standard: NGAS (to 2014), PPSAS (2015–2019), IPSAS (2020+). */
  std: string;
  /** 1 when 2015–2019 revenue includes transfers from other governments. */
  revInclTransfers: number;
  submitted: number;
  assets: number | null;
  liabilities: number | null;
  equity: number | null;
  revenue: number | null;
  expenses: number | null;
  subsidies: number | null;
  nonOp: number | null;
  surplus: number | null;
  cashBeg: number | null;
  netCf: number | null;
  cashEnd: number | null;
  /** The COA report volume ("2025_Volume_I.pdf") and page. */
  sourceFile: string;
  sourcePage: number;
}

export interface AuditFinding {
  cat: string;
  text: string;
  /** The largest peso amount the finding names, if any. */
  amt: number | null;
  pg?: number | null;
}

export interface AuditOpinion {
  fy: number;
  /** Unmodified, Qualified, Adverse, Disclaimer or Not Audited. */
  opinion: string;
  /** As printed, e.g. "Qualified Modified". */
  rawOpinion: string;
  sourceFile: string;
  sourcePage: number;
  findings: AuditFinding[];
}

export interface PerCapitaMetrics {
  reference_population: number;
  assets_per_capita_php: number;
  revenue_per_capita_php: number;
  expenses_per_capita_php: number;
  debt_to_assets_pct: number;
  peer_benchmark_group: string;
  peer_benchmark: {
    count: number;
    medianAssetsPc: number;
    medianRevPc: number;
    medianDebtRatio: number;
  };
}

export interface LguAudit {
  meta: {
    slug: string;
    url: string;
    inspected_year: number;
    years_available: number[];
  };
  data: {
    profile: {
      name: string;
      province: string;
      incomeClass: string;
      cityClass: string;
      pop2024: number | null;
    };
    per_capita_metrics: PerCapitaMetrics;
    timeline_financials: AuditStatement[];
    audit_opinions: AuditOpinion[];
  };
}

export interface OpinionYearCounts {
  year: number;
  total: number;
  Unmodified: number;
  Qualified: number;
  Adverse: number;
  Disclaimer: number;
  'Not Audited': number;
}

export interface NationalOpinions {
  data: { opinions_by_year: OpinionYearCounts[] };
}

const cache = new Map<string, Promise<unknown>>();

/** GET an API path once per page load. */
function get<T>(path: string): Promise<T> {
  if (!cache.has(path)) {
    const request = fetch(`${AUDITS_API_BASE}${path}`, {
      headers: { Accept: 'application/json' },
    }).then(res => {
      if (!res.ok) throw new Error(`audits API: HTTP ${res.status}`);
      return res.json();
    });
    request.catch(() => cache.delete(path));
    cache.set(path, request);
  }
  return cache.get(path) as Promise<T>;
}

/** The City's 24-year audit dossier. */
export const fetchLguAudit = () =>
  get<LguAudit>(`/api/v1/lgus/${encodeURIComponent(AUDITS_LGU_SLUG)}`);

/** Opinions given to every local government, counted by year. */
export const fetchNationalOpinions = () =>
  get<NationalOpinions>('/api/v1/opinions?limit=1');

/** "2025_Volume_II.pdf" → "CY 2025 Volume II". */
export function volumeLabel(sourceFile: string) {
  const m = sourceFile.match(/^(\d{4})_Volume_([\w-]+)\.pdf$/i);
  return m ? `CY ${m[1]} Volume ${m[2]}` : sourceFile;
}
