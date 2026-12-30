import { ArrowDown, Download, Search } from 'lucide-react';
import { useEffect, useMemo, type ReactNode } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import SEO from '../../components/SEO';
import { Heading } from '../../components/ui/Heading';
import { Text } from '../../components/ui/Text';
import DataTable, { type Column } from '../../components/reports/DataTable';
import {
  Await,
  Disclaimers,
  External,
  ReasonTags,
  StatusChip,
  StatusDot,
} from '../../components/budget/Bits';
import BudgetShell from '../../components/budget/BudgetShell';
import OfficesSection from '../../components/budget/OfficesSection';
import SchoolsSection from '../../components/budget/SchoolsSection';
import StageCards from '../../components/budget/StageCards';
import NotificationBanner from '../../components/ui/NotificationBanner';
import {
  BILL_STAGE,
  BUDGET_DESCRIPTION,
  BUDGET_PATH,
  BUDGET_TITLE,
  NATIONAL_URL,
  projectPath,
  type DatasetKey,
} from '../../lib/budget/config';
import { useBudgetPortal } from '../../lib/budget/context';
import {
  count,
  php,
  phpDelta,
  plural,
  shortOffice,
} from '../../lib/budget/format';
import {
  summarise,
  type ScopedProject,
  type ScopeResult,
  type StageTotals,
  type Summary,
} from '../../lib/budget/scope';
import {
  STAGES,
  STAGE_LABELS,
  type DatasetInfo,
  type Disclaimer,
} from '../../lib/budget/types';
import {
  FINAL_GROUPS,
  GROUP_BAR,
  GROUP_LABELS,
  type FinalGroup,
} from '../../lib/budget/groups';
import { downloadCsv, type CsvColumn } from '../../lib/csv';
import { cn } from '../../lib/utils';

export default function BudgetProjects() {
  const { scope, overview } = useBudgetPortal();
  const datasets =
    overview.status === 'ready' ? overview.value.data.datasets : [];
  return (
    <>
      <SEO
        title={BUDGET_TITLE}
        description={BUDGET_DESCRIPTION}
        keywords="FY 2027 budget, national expenditure program, NEP, House Bill 10858, Senate, bicam, bicameral conference committee report, DPWH, projects, transparency, Lapu-Lapu City"
      />
      {scope.status === 'ready' ? (
        <Projects scope={scope.value} datasets={datasets} />
      ) : (
        <BudgetShell title={BUDGET_TITLE} lede={BUDGET_DESCRIPTION}>
          <Await state={scope} what="the projects">
            {() => null}
          </Await>
        </BudgetShell>
      )}
    </>
  );
}

/** The bicam report against the NEP; null unless both list the project. */
const change = (p: ScopedProject) =>
  p.bicam_php != null && p.nep_php != null ? p.bicam_php - p.nep_php : null;

const FILTERS = ['q', 'program', 'status', 'office', 'why'] as const;

function Projects({
  scope,
  datasets,
}: {
  scope: ScopeResult;
  datasets: DatasetInfo[];
}) {
  const { config, districts } = useBudgetPortal();
  const { hash } = useLocation();

  // #offices and #projects links land on their section once it has rendered.
  useEffect(() => {
    if (!hash) return;
    document
      .getElementById(decodeURIComponent(hash.slice(1)))
      ?.scrollIntoView({ block: 'start' });
  }, [hash, districts.status]);

  // The disclaimers of every response on this page.
  const disclaimers = useMemo(() => {
    const byId = new Map<string, Disclaimer>(
      scope.disclaimers.map(d => [d.id, d])
    );
    if (districts.status === 'ready')
      for (const env of districts.value)
        for (const d of env.disclaimers) if (!byId.has(d.id)) byId.set(d.id, d);
    return [...byId.values()];
  }, [scope.disclaimers, districts]);

  const all = scope.projects;
  const summary = useMemo(() => summarise(all), [all]);
  const shownGroups = FINAL_GROUPS.filter(g => summary.groups[g].rows);
  const programName = (k: DatasetKey) =>
    datasets.find(d => d.key === k)?.short ?? k.toUpperCase();

  // Filters live in the URL, so a filtered list can be shared.
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const program = (params.get('program') ?? '') as DatasetKey | '';
  const status = (params.get('status') ?? '') as FinalGroup | '';
  const office = params.get('office') ?? '';
  const why = params.get('why') ?? '';
  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true, preventScrollReset: true });
  };
  const clearFilters = () => {
    const next = new URLSearchParams(params);
    FILTERS.forEach(k => next.delete(k));
    setParams(next, { replace: true, preventScrollReset: true });
  };

  // DPWH offices among the rows, largest first, for the office filter.
  const offices = useMemo(() => {
    const n = new Map<string, number>();
    for (const p of all)
      if (p.office) n.set(p.office, (n.get(p.office) ?? 0) + 1);
    return [...n.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en', { numeric: true })
    );
  }, [all]);

  const reasons = useMemo(() => {
    const seen = new Map<string, string>();
    for (const p of all)
      for (const r of p.reasons)
        seen.set(
          `${r.kind}:${r.label}`,
          r.kind === 'office'
            ? `Office: ${shortOffice(r.label)}`
            : `Title names ${r.label}`
        );
    return [...seen.entries()];
  }, [all]);

  const filtered = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return all.filter(p => {
      if (program && p.dataset !== program) return false;
      if (status && p.group !== status) return false;
      if (why && !p.reasons.some(r => `${r.kind}:${r.label}` === why))
        return false;
      if (office && p.office !== office) return false;
      if (words.length) {
        const hay = [p.title, p.program, p.pap, p.office, p.region]
          .join(' ')
          .toLowerCase();
        if (!words.every(w => hay.includes(w))) return false;
      }
      return true;
    });
  }, [all, q, program, status, why, office]);
  const filteredSummary = useMemo(() => summarise(filtered), [filtered]);
  const narrowed = filtered.length !== all.length;

  const columns: Column<ScopedProject>[] = [
    {
      key: 'title',
      header: 'Project',
      value: p => p.title,
      className: 'min-w-[16rem]',
      mobile: 'lead',
      render: p => (
        <span className="block space-y-1 text-left">
          <Link to={projectPath(p.dataset, p.id)} className="link font-bold">
            {p.title}
          </Link>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
            <span className="font-bold">{programName(p.dataset)}</span>
            {p.office && <span>{shortOffice(p.office)}</span>}
            <ReasonTags reasons={p.reasons} />
          </span>
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      mobile: 'lead',
      value: p => GROUP_LABELS[p.group],
      render: p => <StatusChip group={p.group} held={p.held} />,
    },
    {
      key: 'nep',
      header: 'NEP',
      align: 'right',
      mobile: 'stat',
      value: p => p.nep_php,
      render: p => php(p.nep_php),
    },
    {
      key: 'house',
      header: 'House',
      align: 'right',
      mobile: 'stat',
      value: p => p.house_php,
      render: p => php(p.house_php),
    },
    {
      key: 'senate',
      header: 'Senate',
      align: 'right',
      mobile: 'stat',
      value: p => p.senate_php,
      render: p => php(p.senate_php),
    },
    {
      key: 'bicam',
      header: 'Bicam',
      align: 'right',
      mobile: 'stat',
      value: p => p.bicam_php,
      render: p => <strong>{php(p.bicam_php)}</strong>,
    },
    {
      key: 'change',
      header: 'Change',
      align: 'right',
      value: p => change(p),
      render: p => (
        <span
          className={cn(
            (change(p) ?? 0) > 0 && 'text-go',
            (change(p) ?? 0) < 0 && 'text-alert'
          )}
        >
          {phpDelta(change(p))}
        </span>
      ),
    },
  ];

  const selectClass =
    'w-full rounded-md border border-gray-300 bg-white py-2 pr-6 pl-2 text-base sm:py-1.5 sm:pr-8 sm:text-sm';
  const select = (
    label: string,
    key: string,
    value: string,
    options: [string, string][]
  ) => (
    <label className="min-w-[calc(50%-0.25rem)] flex-1 text-sm sm:min-w-0 sm:flex-none">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={e => setParam(key, e.target.value)}
        className={selectClass}
      >
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <BudgetShell
      eyebrow="FY 2027 · House Bill 10858 as ratified by Congress"
      title={`${plural(summary.rows, 'project')} for ${config.shortName} in the 2027 national budget`}
      lede={<Lede summary={summary} />}
    >
      <div>
        <NotificationBanner title="Not yet law">
          <p>
            {BILL_STAGE}{' '}
            <External href={NATIONAL_URL}>
              The whole budget on budget.bettergov.ph
            </External>
          </p>
        </NotificationBanner>
        {/* A plain anchor keeps any filters in the URL and works when tapped
            again after scrolling back up. */}
        <p className="type-body mb-[20px]">
          <a href="#projects" className="link inline-flex items-center gap-1.5">
            <ArrowDown className="h-4 w-4 shrink-0" aria-hidden />
            Jump to the list of {plural(filtered.length, 'project')}
          </a>
        </p>
        <StageCards totals={summary.totals} unit="project" />
      </div>

      <section aria-labelledby="groups-h">
        <Heading level={2} size="l" id="groups-h">
          What Congress did to them
        </Heading>
        <Text className="max-w-[640px]">
          Each project’s amount in the bicam report against the NEP, the budget
          the President proposed. Choose a status to show only those projects in
          the list.
        </Text>
        <div
          role="group"
          aria-label="Show projects by status"
          className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 lg:grid-cols-4"
        >
          {shownGroups.map(g => {
            const cell = summary.groups[g];
            const active = status === g;
            return (
              <button
                key={g}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setParam('status', active ? '' : g);
                  if (!active)
                    document
                      .getElementById('projects')
                      ?.scrollIntoView({ block: 'start' });
                }}
                className={cn(
                  'group row-span-4 grid cursor-pointer grid-rows-subgrid gap-y-[5px] border-t-[5px] px-[15px] pt-2.5 pb-[15px] text-left tablet:px-5 tablet:pb-5',
                  GROUP_BAR[g],
                  active
                    ? 'bg-primary-50 shadow-[inset_0_0_0_3px_var(--color-primary-600)]'
                    : 'bg-surface hover:bg-[#e8e7e6]'
                )}
              >
                <span className="type-body inline-flex items-baseline gap-2">
                  <StatusDot group={g} />
                  {GROUP_LABELS[g]}
                </span>
                <span className="type-xl tabular-nums">{count(cell.rows)}</span>
                <span className="type-small text-ink-secondary">
                  <span className="whitespace-nowrap tabular-nums">
                    {groupAmount(g, cell.totals)}
                  </span>
                </span>
                <span className="type-small text-link underline underline-offset-[0.1578em] group-hover:decoration-[3px]">
                  {active
                    ? 'Showing in the list · show all'
                    : 'Show in the list'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section
        id="projects"
        aria-labelledby="list-h"
        className="scroll-mt-5 lg:scroll-mt-28"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-5">
          <Heading level={2} size="l" id="list-h">
            {narrowed
              ? `${count(filtered.length)} of ${plural(all.length, 'project')}`
              : `Every project (${count(all.length)})`}
          </Heading>
          <button
            type="button"
            className="button button-secondary"
            onClick={() =>
              downloadCsv(
                `${config.id}-fy2027-budget-projects.csv`,
                CSV_COLUMNS,
                filtered
              )
            }
          >
            <Download className="h-4 w-4" aria-hidden />
            Download CSV{narrowed ? ` (${count(filtered.length)})` : ''}
          </button>
        </div>

        {narrowed && (
          <p className="type-small mb-[15px]">
            These {count(filtered.length)}:{' '}
            {STAGES.map(
              v =>
                `${STAGE_LABELS[v]} ${php(filteredSummary.totals[v].php)} on ${count(filteredSummary.totals[v].rows)}`
            ).join(' · ')}{' '}
            ·{' '}
            <button
              type="button"
              onClick={clearFilters}
              className="link cursor-pointer"
            >
              Clear filters
            </button>
          </p>
        )}

        <DataTable
          columns={columns}
          rows={filtered}
          rowKey={p => p.key}
          searchable={false}
          initialSort={{ key: 'bicam', dir: 'desc' }}
          emptyMessage="No project matches. Try fewer words or clear the filters."
          toolbar={
            <>
              <label className="relative min-w-full flex-1 sm:max-w-xs sm:min-w-64">
                <span className="sr-only">Search projects</span>
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-gray-400"
                  aria-hidden
                />
                <input
                  type="search"
                  value={q}
                  placeholder="Barangay, road, school…"
                  onChange={e => setParam('q', e.target.value)}
                  className="w-full rounded-md border border-gray-300 py-2 pr-3 pl-8 text-base focus:border-primary-500 focus:ring-1 focus:ring-primary-500 focus:outline-none sm:py-1.5 sm:text-sm"
                />
              </label>
              {select('Program', 'program', program, [
                ['', 'All programs'],
                ...(Object.keys(summary.byDataset) as DatasetKey[]).map(
                  (k): [string, string] => [
                    k,
                    `${programName(k)} (${count(summary.byDataset[k]!)})`,
                  ]
                ),
              ])}
              {select('Status', 'status', status, [
                ['', 'Any status'],
                ...FINAL_GROUPS.filter(g => summary.groups[g].rows).map(
                  (g): [string, string] => [
                    g,
                    `${GROUP_LABELS[g]} (${count(summary.groups[g].rows)})`,
                  ]
                ),
              ])}
              {offices.length > 1 &&
                select('DPWH office', 'office', office, [
                  ['', 'Any office'],
                  ...offices.map(([o, n]): [string, string] => [
                    o,
                    `${shortOffice(o)} (${count(n)})`,
                  ]),
                ])}
              {reasons.length > 1 &&
                select('Listed because', 'why', why, [
                  ['', 'Any reason'],
                  ...reasons,
                ])}
            </>
          }
        />

        <Text size="sm" className="mt-[20px] max-w-[760px] text-ink-secondary">
          Amounts are in pesos, as each document publishes them. A dash means
          that document has no such line. The NEP, the House bill, the Senate
          version and the bicam report are four versions of one budget: their
          totals are compared, never added. “Change” is the bicam report against
          the NEP. Projects are listed because their title names the City; a
          project whose title does not is not here.{' '}
          <Link to={`${BUDGET_PATH}/about-the-data`} className="link">
            How this list is made
          </Link>
          .
        </Text>
      </section>

      <Related items={scope.related} />

      <SchoolsSection schools={scope.schools} />

      <OfficesSection />

      <Disclaimers
        items={disclaimers}
        notice={[scope.bicamMeta?.notice, scope.meta.notice]}
      />
    </BudgetShell>
  );
}

/** What the group is worth: its bicam total, its change, or what was lost. */
function groupAmount(g: FinalGroup, totals: StageTotals): string {
  switch (g) {
    case 'dropped':
    case 'unmatched':
      return `${php(totals.nep.php)} in the NEP`;
    case 'not_final':
      return `${php(Math.max(totals.house.php, totals.senate.php))} at most`;
    case 'increased':
    case 'decreased':
      return phpDelta(totals.bicam.php - totals.nep.php);
    default:
      return php(totals.bicam.php);
  }
}

function Lede({ summary }: { summary: Summary }): ReactNode {
  const { nep, bicam } = summary.totals;
  return (
    <>
      The bicam report lists {count(bicam.rows)} of them, for {php(bicam.php)}.
      The President’s proposal, the NEP, had {count(nep.rows)}, for{' '}
      {php(nep.php)}. Congress added {count(summary.groups.added.rows)} and left
      out {count(summary.groups.dropped.rows)}.
    </>
  );
}

/** Projects that matter to the City but are not its own: never in a total. */
function Related({ items }: { items: ScopeResult['related'] }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby="related-h">
      <Heading level={2} size="l" id="related-h">
        Also on Mactan, not counted above
      </Heading>
      <ul className="max-w-[760px] space-y-[30px]">
        {items.map(({ project: p, reason }) => (
          <li key={p.key} className="border-t border-rule pt-[15px]">
            <p className="type-body font-bold">
              <Link to={projectPath(p.dataset, p.id)} className="link">
                {p.title}
              </Link>
            </p>
            <Text className="mb-[10px]">{reason}</Text>
            <dl className="grid grid-cols-2 gap-x-5 gap-y-2.5 sm:grid-cols-4">
              {STAGES.map(v => (
                <div key={v}>
                  <dt className="type-small text-ink-secondary">
                    {STAGE_LABELS[v]}
                  </dt>
                  <dd className="type-body font-bold tabular-nums">
                    {php(p[`${v}_php` as const])}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Every listed project, with exact pesos and source page links. */
const CSV_COLUMNS: CsvColumn<ScopedProject>[] = [
  { header: 'program', value: p => p.dataset },
  { header: 'id', value: p => p.id },
  { header: 'title', value: p => p.title },
  { header: 'program_line', value: p => p.program },
  { header: 'sub_line', value: p => p.pap },
  { header: 'dpwh_office', value: p => p.office },
  { header: 'region', value: p => p.region },
  { header: 'status', value: p => GROUP_LABELS[p.group] },
  { header: 'bicam_action', value: p => p.bicam_move },
  { header: 'unconfirmed_match', value: p => (p.held ? 'yes' : 'no') },
  { header: 'nep (PHP)', value: p => p.nep_php },
  { header: 'house_bill (PHP)', value: p => p.house_php },
  { header: 'senate (PHP)', value: p => p.senate_php },
  { header: 'bicam (PHP)', value: p => p.bicam_php },
  { header: 'change_bicam_vs_nep (PHP)', value: change },
  { header: 'nep_pdf', value: p => p.pdf.nep },
  { header: 'house_bill_pdf', value: p => p.pdf.house },
  { header: 'senate_pdf', value: p => p.pdf.senate },
  { header: 'bicam_pdf', value: p => p.pdf.bicam },
  {
    header: 'why_listed_here',
    value: p =>
      p.reasons
        .map(r =>
          r.kind === 'office' ? `office: ${r.label}` : `title names: ${r.label}`
        )
        .join('; '),
  },
  { header: 'url', value: p => p.url },
];
