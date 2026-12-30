/**
 * Ported from github.com/bettergovph/transparency-portal (src/lib/scope.ts),
 * then extended here with the Senate and bicam amounts, the schools division
 * and the projects shown but not counted.
 *
 * Turns the config's scope into the portal's list of projects.
 *
 * A project is in the portal for one or more stated reasons, and every row
 * carries them, so a reader can see why it is here:
 * - "office": the documents list it under one of the scope's DPWH offices;
 * - "place": its title names one of the scope's places.
 * The same line found by several queries appears once, with every reason.
 *
 * Amounts are the API's, row for row. The only things worked out here are the
 * sums and each project's group, which compares its NEP and bicam amounts.
 */
import {
  DATASET_KEYS,
  type DatasetKey,
  type Exclusion,
  type PortalConfig,
} from './config';
import type { Client, Params } from './client';
import { FINAL_GROUPS, finalGroup, type FinalGroup } from './groups';
import type {
  BicamRow,
  Disclaimer,
  DistrictOffice,
  Meta,
  OfficeLens,
  ProjectRow,
  Stage,
} from './types';
import { STAGES } from './types';

export type Reason =
  { kind: 'office'; label: string } | { kind: 'place'; label: string };

/** One project's amount in each version. null means "no such line". */
export interface Amounts {
  nep_php: number | null;
  house_php: number | null;
  senate_php: number | null;
  bicam_php: number | null;
}

export interface ScopedProject extends Amounts {
  /** `<dataset>:<id>`, the key exclusions and reports use. */
  key: string;
  id: string;
  dataset: DatasetKey;
  title: string;
  program: string | null;
  pap: string | null;
  region: string | null;
  office: string | null;
  /** The NEP and House lines were paired on a similar name, not an exact one. */
  held: boolean;
  group: FinalGroup;
  /** What the bicam did, in BetterGov's words ("Restored from House"). */
  bicam_move: string | null;
  pdf: Partial<Record<Stage, string>>;
  url: string;
  reasons: Reason[];
}

/** A school, office or program of the City's schools division. */
export interface SchoolLine extends Amounts {
  name: string;
}

export interface QueryReport {
  kind: Reason['kind'];
  label: string;
  dataset: DatasetKey;
  params: Params;
  /** Place queries: kept to this region key, plus rows that give no region. */
  region?: string;
  /** Rows the API returned. */
  total: number;
  /** Rows kept (after the region rule). */
  kept: number;
  truncated: boolean;
  /** The House comparison, or the bicam data with all four versions. */
  source: 'house' | 'bicam';
  /** The API request, for anyone who wants to check the list. */
  api: string;
  officeLens?: OfficeLens;
}

export interface ScopeResult {
  projects: ScopedProject[];
  /** Shown, never counted: the config says why for each. */
  related: { project: ScopedProject; reason: string }[];
  schools: SchoolLine[];
  excluded: { exclusion: Exclusion; project: ScopedProject | null }[];
  queries: QueryReport[];
  /** Every disclaimer the API attached to the responses used, verbatim, in order. */
  disclaimers: Disclaimer[];
  meta: Meta;
  bicamMeta: Meta | null;
}

/** The department whose bicam lines hold each program's projects. */
const BICAM_DEPARTMENT: Record<DatasetKey, string> = {
  dpwh: 'department-of-public-works-and-highways',
  fmr: 'department-of-agriculture',
  hfep: 'department-of-health',
  nia: 'budgetary-support-to-government-corporations',
};
const SCHOOLS_DEPARTMENT = 'department-of-education';

export const projectKey = (dataset: string, id: string) => `${dataset}:${id}`;

const regionKey = (region: string | null | undefined) =>
  region ? region.replace(/^Region /, '') : null;

/** The bicam data writes 0 where a version has no such line. */
const amount = (n: number | null) => n || null;

const amounts = (r: BicamRow): Amounts => ({
  nep_php: amount(r.nep_php),
  house_php: amount(r.house_php),
  senate_php: amount(r.senate_php),
  bicam_php: amount(r.bicam_php),
});

/** A project from the bicam data, when the House comparison has no such row. */
function fromBicam(row: BicamRow, reasons: Reason[]): ScopedProject {
  const split = row.id.indexOf(':');
  const dataset = row.id.slice(0, split) as DatasetKey;
  const a = amounts(row);
  return {
    ...a,
    key: row.id,
    id: row.id.slice(split + 1),
    dataset,
    title: row.title ?? row.headings[row.headings.length - 1],
    program: row.headings[1] ?? null,
    pap: row.headings[2] ?? null,
    region: row.region ?? null,
    office: row.office ?? null,
    held: false,
    group: finalGroup(a),
    bicam_move: row.bicam_move_label ?? null,
    pdf: row.pdf_pages,
    url: `https://budget.bettergov.ph/bicam/2027/annex/${dataset}`,
    reasons,
  };
}

/** A row of the House comparison, with the bicam data's versions added. */
function fromHouse(
  row: ProjectRow,
  bicam: BicamRow | undefined,
  reasons: Reason[]
): ScopedProject {
  const a: Amounts = {
    nep_php: row.nep_php,
    house_php: row.house_php,
    senate_php: bicam ? amount(bicam.senate_php) : null,
    bicam_php: bicam ? amount(bicam.bicam_php) : null,
  };
  return {
    ...a,
    key: projectKey(row.dataset, row.id),
    id: row.id,
    dataset: row.dataset,
    title: row.title,
    program: row.program,
    pap: row.pap,
    region: row.region,
    office: row.office,
    held: row.held,
    // Without its bicam row, "not in the bicam report" would be a guess.
    group: bicam ? finalGroup(a) : 'unmatched',
    bicam_move: bicam?.bicam_move_label ?? null,
    pdf: {
      nep: row.pdf_url.nep,
      house: row.pdf_url.hgab3 ?? row.pdf_url.hgab2,
      senate: bicam?.pdf_pages.senate,
      bicam: bicam?.pdf_pages.bicam,
    },
    url: row.url,
    reasons,
  };
}

/** What a schools division line pays for, from its headings. */
function schoolName(headings: string[], division: string): string {
  const last = headings[headings.length - 1];
  const at = headings.indexOf(division);
  // [..., program, region, division, school?]
  const program = (headings[at - 2] ?? last).replace(
    /^Operation of Schools - /,
    ''
  );
  if (last === division) return program;
  if (last === 'Division Office - Proper') return `Division office: ${program}`;
  return last;
}

function groupSchools(rows: BicamRow[], division: string): SchoolLine[] {
  const byName = new Map<string, SchoolLine>();
  for (const r of rows) {
    if (!r.headings.includes(division)) continue;
    const name = schoolName(r.headings, division);
    const a = amounts(r);
    const line = byName.get(name);
    if (!line) byName.set(name, { name, ...a });
    else
      for (const v of STAGES) {
        const k = `${v}_php` as const;
        if (a[k] != null) line[k] = (line[k] ?? 0) + a[k];
      }
  }
  return [...byName.values()].sort(
    (a, b) => (b.bicam_php ?? 0) - (a.bicam_php ?? 0)
  );
}

export async function resolveScope(
  client: Client,
  config: PortalConfig
): Promise<ScopeResult> {
  const {
    offices = [],
    places = [],
    exclude = [],
    related = [],
    schoolsDivision,
  } = config.scope;

  type Job = {
    kind: Reason['kind'];
    label: string;
    dataset: DatasetKey;
    params: Params;
    region?: string;
  };
  const jobs: Job[] = [
    ...offices.map((office): Job => ({
      kind: 'office',
      label: office,
      dataset: 'dpwh',
      params: { office },
    })),
    // The region is applied here, not by the API: some lists (irrigation) give
    // no region at all, and the API's region filter would drop every such row.
    // A row with no region cannot be ruled out by region, so it stays.
    ...places.flatMap(p =>
      (p.datasets ?? DATASET_KEYS).map((dataset): Job => ({
        kind: 'place',
        label: p.label,
        dataset,
        params: { q: p.q ?? p.label },
        region: p.region,
      }))
    ),
  ];

  // The same places in the bicam data, which has the Senate and bicam amounts
  // and the projects that only those versions list.
  const bicamJobs = places.flatMap(p =>
    (p.datasets ?? DATASET_KEYS).map(dataset => ({ place: p, dataset }))
  );
  const [results, bicamResults, officeResults, relatedResults, schoolResult] =
    await Promise.all([
      Promise.all(jobs.map(j => client.allProjects(j.dataset, j.params))),
      Promise.all(
        bicamJobs.map(j =>
          client.bicamRows(BICAM_DEPARTMENT[j.dataset], j.place.bicam.q)
        )
      ),
      Promise.all(offices.map(o => client.bicamRows(BICAM_DEPARTMENT.dpwh, o))),
      Promise.all(
        related.map(r =>
          client.bicamRows(
            BICAM_DEPARTMENT[r.key.slice(0, r.key.indexOf(':')) as DatasetKey],
            r.q
          )
        )
      ),
      schoolsDivision
        ? client.bicamRows(SCHOOLS_DEPARTMENT, schoolsDivision)
        : null,
    ]);

  const bicamById = new Map<string, BicamRow>();
  for (const { rows } of [...bicamResults, ...officeResults])
    for (const r of rows) if (r.kind === 'project') bicamById.set(r.id, r);

  const byKey = new Map<string, ScopedProject>();
  const add = (key: string, reason: Reason, make: () => ScopedProject) => {
    const seen = byKey.get(key);
    if (!seen) byKey.set(key, make());
    else if (
      !seen.reasons.some(
        r => r.kind === reason.kind && r.label === reason.label
      )
    )
      seen.reasons.push(reason);
  };
  const queries: QueryReport[] = [];
  const disclaimers = new Map<string, Disclaimer>();
  let meta: Meta | null = null;

  for (const [i, job] of jobs.entries()) {
    const { list, rows: fetched, truncated } = results[i];
    const rows = job.region
      ? fetched.filter(r => r.region_key == null || r.region_key === job.region)
      : fetched;
    meta ??= list.meta;
    for (const d of list.disclaimers)
      if (!disclaimers.has(d.id)) disclaimers.set(d.id, d);
    queries.push({
      kind: job.kind,
      label: job.label,
      dataset: job.dataset,
      params: job.params,
      region: job.region,
      total: list.data.total,
      kept: rows.length,
      truncated,
      source: 'house',
      api: client.href(`/datasets/${job.dataset}/projects`, job.params),
      officeLens: list.data.office_lens,
    });
    for (const row of rows) {
      const key = projectKey(row.dataset, row.id);
      const reason: Reason = { kind: job.kind, label: job.label };
      add(key, reason, () => fromHouse(row, bicamById.get(key), [reason]));
    }
  }

  for (const [i, { place, dataset }] of bicamJobs.entries()) {
    const { rows, api } = bicamResults[i];
    const found = rows.filter(
      r =>
        r.kind === 'project' &&
        r.id.startsWith(`${dataset}:`) &&
        place.bicam.title.test(r.title ?? '')
    );
    const kept = place.region
      ? found.filter(r => !r.region || regionKey(r.region) === place.region)
      : found;
    queries.push({
      kind: 'place',
      label: place.label,
      dataset,
      params: { q: place.bicam.q },
      region: place.region,
      total: found.length,
      kept: kept.length,
      truncated: false,
      source: 'bicam',
      api,
    });
    const reason: Reason = { kind: 'place', label: place.label };
    for (const row of kept) add(row.id, reason, () => fromBicam(row, [reason]));
  }
  for (const [i, office] of offices.entries()) {
    const reason: Reason = { kind: 'office', label: office };
    for (const row of officeResults[i].rows)
      if (row.kind === 'project' && row.office === office)
        add(row.id, reason, () => fromBicam(row, [reason]));
  }

  // The disclaimers that apply to every page come first, office ones after,
  // so a list that starts with the general one reads naturally.
  const ordered = [...disclaimers.values()].sort(
    (a, b) =>
      Number(a.id === 'disclaimer-offices') -
      Number(b.id === 'disclaimer-offices')
  );

  const excludedKeys = new Map(exclude.map(e => [e.key, e]));
  const excluded = exclude.map(exclusion => ({
    exclusion,
    project: byKey.get(exclusion.key) ?? null,
  }));
  const projects = [...byKey.values()]
    .filter(p => !excludedKeys.has(p.key))
    .sort(byBicamThenNep);

  if (!meta) {
    // No queries ran (an empty scope): still return the API's meta for the footer.
    meta = (await client.overview()).meta;
  }
  return {
    projects,
    related: related.flatMap(({ key, reason }, i) => {
      const row = relatedResults[i].rows.find(r => r.id === key);
      return row ? [{ project: fromBicam(row, []), reason }] : [];
    }),
    schools:
      schoolResult && schoolsDivision
        ? groupSchools(schoolResult.rows, schoolsDivision)
        : [],
    excluded,
    queries,
    disclaimers: ordered,
    meta,
    bicamMeta: bicamResults[0]?.meta ?? schoolResult?.meta ?? null,
  };
}

/** A district card's DPWH office, named as the budget documents print it. */
export const printedOffice = (office: DistrictOffice): string =>
  office.years?.find(
    y => y.fy === 2027 && y.stage === 'hgab3' && y.matched_label
  )?.matched_label ?? office.name;

export interface OfficeLedger {
  totals: StageTotals;
  groups: Record<FinalGroup, number>;
}

/** A DPWH office's whole ledger of named projects, in all four versions. */
export async function officeLedger(
  client: Client,
  office: string
): Promise<OfficeLedger> {
  const { rows } = await client.bicamRows(BICAM_DEPARTMENT.dpwh, office);
  const own = rows
    .filter(r => r.kind === 'project' && r.office === office)
    .map(amounts);
  const groups = emptyGroups(() => 0);
  for (const a of own) groups[finalGroup(a)]++;
  return { totals: stageTotals(own), groups };
}

function byBicamThenNep(a: ScopedProject, b: ScopedProject): number {
  return (
    (b.bicam_php ?? -1) - (a.bicam_php ?? -1) ||
    (b.nep_php ?? -1) - (a.nep_php ?? -1) ||
    a.title.localeCompare(b.title)
  );
}

/** Per version: rows that have an amount in it, and the sum. Never added across versions. */
export type StageTotals = Record<Stage, { rows: number; php: number }>;

export function stageTotals(rows: readonly Amounts[]): StageTotals {
  const total = (v: Stage) => {
    const listed = rows
      .map(r => r[`${v}_php` as const])
      .filter(n => n !== null);
    return { rows: listed.length, php: listed.reduce((a, b) => a + b, 0) };
  };
  return {
    nep: total('nep'),
    house: total('house'),
    senate: total('senate'),
    bicam: total('bicam'),
  };
}

const emptyGroups = <T>(value: () => T) =>
  Object.fromEntries(FINAL_GROUPS.map(g => [g, value()])) as Record<
    FinalGroup,
    T
  >;

export interface Summary {
  rows: number;
  totals: StageTotals;
  groups: Record<FinalGroup, { rows: number; totals: StageTotals }>;
  /** Rows of each program. */
  byDataset: Partial<Record<DatasetKey, number>>;
}

export function summarise(rows: readonly ScopedProject[]): Summary {
  const byDataset: Summary['byDataset'] = {};
  for (const r of rows) byDataset[r.dataset] = (byDataset[r.dataset] ?? 0) + 1;
  const groups = emptyGroups(() => ({ rows: 0, totals: stageTotals([]) }));
  for (const g of FINAL_GROUPS) {
    const own = rows.filter(r => r.group === g);
    groups[g] = { rows: own.length, totals: stageTotals(own) };
  }
  return { rows: rows.length, totals: stageTotals(rows), groups, byDataset };
}
