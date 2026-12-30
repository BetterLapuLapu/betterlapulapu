/**
 * What the FY 2027 budget projects section lists, and why. Adapted from the
 * configuration contract of github.com/bettergovph/transparency-portal.
 *
 * Lapu-Lapu City's DPWH office (Cebu 6th District Engineering Office) also
 * serves Mandaue City and Cebu's 6th district, so the office's whole ledger
 * is not brought in: that would list other places' projects as the City's.
 * Projects are found by title instead, and the office is shown whole (never
 * split) on its card, with a link to all of its lines.
 */

/** The four programs the FY 2027 House bill lists project by project. */
export type DatasetKey = 'dpwh' | 'fmr' | 'hfep' | 'nia';
export const DATASET_KEYS: readonly DatasetKey[] = [
  'dpwh',
  'fmr',
  'hfep',
  'nia',
];

/** A place whose name, in a project's title, brings the project in. */
export interface PlaceQuery {
  /** What readers see. */
  label: string;
  /** The API search: every word must appear. Defaults to `label`. */
  q?: string;
  /** A region key ("VII") to keep a common name to one region. */
  region?: string;
  /** Programs to search. Defaults to all four. */
  datasets?: DatasetKey[];
  /**
   * The same place in the bicam data, whose search matches a run of
   * characters instead of words: a broad `q`, then the exact `title` test.
   */
  bicam: { q: string; title: RegExp };
}

/** A project that matters to the City but is not the City's alone. */
export interface RelatedProject {
  /** `<dataset>:<id>`, as in the bicam data. */
  key: string;
  /** The search that finds it in the bicam data. */
  q: string;
  /** Why it is shown, and not counted, in a sentence a reader can check. */
  reason: string;
}

/** A line removed by hand. Every exclusion is published on the About page. */
export interface Exclusion {
  /** `<dataset>:<id>`, e.g. "dpwh:house-reading:848". */
  key: string;
  /** Why, in a sentence a reader can check. */
  reason: string;
}

export interface PortalConfig {
  id: string;
  name: string;
  shortName: string;
  scope: {
    /** DPWH offices, named exactly as the documents publish them. */
    offices?: string[];
    places?: PlaceQuery[];
    /** Legislative districts to show cards for: "leg:lapu-lapu-city:lone". */
    districts?: string[];
    exclude?: Exclusion[];
    /** Shown on their own, never added to the City's totals. */
    related?: RelatedProject[];
    /** The DepEd schools division, as the documents print it. */
    schoolsDivision?: string;
  };
}

export const portalConfig: PortalConfig = {
  id: 'lapu-lapu-city',
  name: 'Lapu-Lapu City',
  shortName: 'Lapu-Lapu City',
  scope: {
    // "Lapu Lapu" (both words) also matches "Lapu-Lapu" and "Lapu- Lapu".
    places: [
      {
        label: 'Lapu-Lapu',
        q: 'Lapu Lapu',
        region: 'VII',
        bicam: { q: 'Lapu', title: /lapu[\s-]*lapu/i },
      },
    ],
    districts: ['leg:lapu-lapu-city:lone'],
    exclude: [
      {
        key: 'dpwh:house-reading:539',
        reason:
          'Camp Lapu-Lapu Road is a road in Cebu City, maintained by the Cebu City District Engineering Office.',
      },
      {
        key: 'dpwh:house-reading:1174',
        reason:
          'Lapu-Lapu Street is a street in Cebu City, maintained by the Cebu City District Engineering Office.',
      },
    ],
    related: [
      {
        key: 'dpwh:house-reading:16',
        q: 'Mactan',
        reason:
          'It links Mactan Island to mainland Cebu, so its cost is not the City’s alone.',
      },
      {
        key: 'dpwh:house-reading:536',
        q: 'Mactan',
        reason:
          'Its title names Mactan, the island the City shares with Cordova, and not the City.',
      },
    ],
    schoolsDivision: 'Division of Lapu-lapu City',
  },
};

export const DEFAULT_API = 'https://budget.bettergov.ph';
export const API_BASE = (
  import.meta.env.VITE_BUDGET_API_BASE || DEFAULT_API
).replace(/\/+$/, '');

/** Where the open-source portal this section is built on lives. */
export const SOURCE_CODE_URL =
  'https://github.com/bettergovph/transparency-portal';
/** The national FY 2027 bicam section on budget.bettergov.ph. */
export const NATIONAL_URL = 'https://budget.bettergov.ph/bicam/2027/overview';
/** Where the Senate's documents are listed. */
export const SENATE_SOURCES_URL =
  'https://budget.bettergov.ph/senate/2027/sources';

/**
 * Where the bill stands. Update this (and BUDGET_DESCRIPTION, the budget
 * entries in src/data/government*.yaml and the note in Reports.tsx) once the
 * President signs it: vetoed items would change the final amounts.
 */
export const BILL_STAGE =
  'Both chambers of Congress ratified the bicameral conference committee report on December 23, 2026. It becomes law when the President signs it, and the President may veto items, so these amounts can still change.';

export const BUDGET_PATH = '/government/budget-projects';
export const BUDGET_TITLE = 'FY 2027 Budget Projects';
export const BUDGET_DESCRIPTION =
  'What the FY 2027 national budget holds for Lapu-Lapu City, compared across the NEP, the House bill, the Senate version and the bicam report that Congress ratified: projects, schools and the source page for each amount.';

export const projectPath = (dataset: string, id: string) =>
  `${BUDGET_PATH}/projects/${dataset}/${encodeURIComponent(id)}`;
