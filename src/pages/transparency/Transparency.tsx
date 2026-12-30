import type { ReactNode } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import SEO from '../../components/SEO';
import ChartCard from '../../components/reports/ChartCard';
import DataTable, { type Column } from '../../components/reports/DataTable';
import StatCard from '../../components/reports/StatCard';
import {
  axisPeso,
  axisProps,
  COLORS,
  tooltipPeso,
} from '../../components/reports/chartTheme';
import { REPORTS_PATH } from '../../components/reports/sections';
import Breadcrumbs from '../../components/ui/Breadcrumbs';
import { Heading } from '../../components/ui/Heading';
import RelatedLinks from '../../components/ui/RelatedLinks';
import Section from '../../components/ui/Section';
import SummaryList from '../../components/ui/SummaryList';
import { Text } from '../../components/ui/Text';
import records from '../../data/transparency/bettergov.json';
import { downloadCsv } from '../../lib/csv';
import { BUDGET_PATH, BUDGET_TITLE } from '../../lib/budget/config';
import { formatNumber, formatPeso } from '../../lib/format';

const TITLE = 'Transparency Documents';
const DESCRIPTION =
  'Public records that name Lapu-Lapu City: contracts the City awarded, national public works, national budget lines, and the foreign loan for the fourth Cebu-Mactan bridge.';
const SOURCE = 'https://transparency.bettergov.ph';

type Award = (typeof records.procurement.latest)[number];
type Project = {
  id: string;
  title: string;
  year: number;
  category: string;
  contractor: string;
  office: string;
  budget: number | null;
  progress: number;
  status: string;
  shared?: boolean;
};
type BudgetLine = (typeof records.budget.projects)[number];

const { procurement, budget, loan, tax } = records;
const projects = records.infrastructure as Project[];
const shared = projects.filter(p => p.shared);
const total = (values: (number | null)[]) =>
  values.reduce<number>((sum, v) => sum + (v ?? 0), 0);
const statusCount = (status: string) =>
  projects.filter(p => p.status === status).length;
const latestBudget = budget.years[budget.years.length - 1];
const latestTax = tax.years[tax.years.length - 1];

const day = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-PH', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
const usd = (value: number) => `US$${(value / 1e6).toFixed(2)}M`;

const awardDates = procurement.latest.map(a => a.date).sort();

const awardColumns: Column<Award>[] = [
  {
    key: 'title',
    header: 'Award',
    // The award title is cut short in the source; the notice is often fuller.
    value: a => `${a.title} ${a.notice}`,
    render: a => (
      <>
        {a.title}
        {a.notice && (
          <span className="block text-ink-secondary">{a.notice}</span>
        )}
      </>
    ),
    className: 'min-w-64',
    mobile: 'lead',
  },
  { key: 'awardee', header: 'Supplier', value: a => a.awardee },
  { key: 'category', header: 'Category', value: a => a.category },
  {
    key: 'date',
    header: 'Awarded',
    value: a => a.date,
    render: a => day(a.date),
    className: 'whitespace-nowrap',
    mobile: 'stat',
  },
  {
    key: 'amount',
    header: 'Amount',
    value: a => a.amount,
    render: a => formatPeso(a.amount),
    align: 'right',
    mobile: 'stat',
  },
];

const projectColumns: Column<Project>[] = [
  {
    key: 'title',
    header: 'Project',
    value: p => `${p.title} ${p.id}`,
    render: p => (
      <>
        {p.title}
        <span className="block text-ink-secondary">
          {p.id} · {p.office}
          {p.shared && ' · also covers other cities or towns'}
        </span>
      </>
    ),
    className: 'min-w-72',
    mobile: 'lead',
  },
  { key: 'contractor', header: 'Contractor', value: p => p.contractor },
  { key: 'status', header: 'Status', value: p => p.status },
  { key: 'year', header: 'Year', value: p => p.year, mobile: 'stat' },
  {
    key: 'budget',
    header: 'Budget',
    value: p => p.budget,
    render: p => formatPeso(p.budget),
    align: 'right',
    mobile: 'stat',
  },
];

const lineColumns: Column<BudgetLine>[] = [
  {
    key: 'title',
    header: 'Budget line',
    value: l => l.title,
    className: 'min-w-72',
    mobile: 'lead',
  },
  { key: 'agency', header: 'Department', value: l => l.agency },
  {
    key: 'office',
    header: 'Office',
    value: l => l.office,
    render: l => l.office || '—',
  },
  { key: 'year', header: 'Year', value: l => l.year, mobile: 'stat' },
  {
    key: 'amount',
    header: 'Amount',
    value: l => l.amount,
    render: l => formatPeso(l.amount),
    align: 'right',
    mobile: 'stat',
  },
];

function Source({ path, children }: { path: string; children: ReactNode }) {
  return (
    <p className="type-small mt-[15px] text-ink-secondary">
      Source:{' '}
      <a href={`${SOURCE}${path}`} className="link">
        {children}
      </a>
      , copied on {day(records.retrieved)}.
    </p>
  );
}

function Part({
  id,
  title,
  intro,
  children,
}: {
  id: string;
  title: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="mt-10 scroll-mt-5 tablet:mt-[60px]">
      <Heading level={2}>{title}</Heading>
      <Text className="max-w-[640px]">{intro}</Text>
      {children}
    </section>
  );
}

const PARTS = [
  ['procurement', 'Contracts the City awarded'],
  ['infrastructure', 'National public works'],
  ['national-budget', 'National budget'],
  ['loans', 'Foreign loans'],
  ['taxes', 'Tax collections and Treasury'],
] as const;

export default function Transparency() {
  return (
    <>
      <SEO
        title={TITLE}
        description={DESCRIPTION}
        keywords="transparency, procurement, PhilGEPS, DPWH projects, national budget, Lapu-Lapu City"
      />
      <Section>
        <Breadcrumbs />
        <Heading className="tablet:mb-[30px]">{TITLE}</Heading>
        <Text size="lg" className="max-w-[640px]">
          {DESCRIPTION}
        </Text>
        <Text className="max-w-[640px]">
          The records come from the{' '}
          <a href={SOURCE} className="link">
            BetterGov.ph Transparency Dashboard
          </a>
          , which gathers them from national agencies. They can contain errors
          and overlap with each other, so do not add the sections together.
        </Text>

        <nav aria-label="On this page" className="mb-[30px]">
          <ul className="type-body space-y-[5px]">
            {PARTS.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="link">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Contracts awarded by the City"
            value={formatPeso(procurement.allAwards.amount, { compact: true })}
            subtext={`${formatNumber(procurement.allAwards.count)} awards, April 2013 to December 2025`}
          />
          <StatCard
            label="National public works"
            value={formatPeso(total(projects.map(p => p.budget)), {
              compact: true,
            })}
            subtext={`${formatNumber(projects.length)} DPWH projects, 2016 to 2025`}
            tone="accent"
          />
          <StatCard
            label={`National budget, ${latestBudget.year}`}
            value={formatPeso(latestBudget.schools + latestBudget.projects, {
              compact: true,
            })}
            subtext="Lines that name the City: public schools and projects"
            tone="income"
          />
          <StatCard
            label="Fourth bridge loan"
            value={`US$${Math.round(loan.netCommitmentUsd / 1e6)}M`}
            subtext={`${usd(loan.releasedUsd)} released, ${loan.fiscalYear} list`}
            tone="neutral"
          />
        </div>

        <Part
          id="procurement"
          title="Contracts the City awarded"
          intro={
            <>
              Awards posted on PhilGEPS, the government’s procurement system,
              with the City Government as the buyer. The dashboard counts{' '}
              {formatNumber(procurement.allAwards.count)} awards worth{' '}
              {formatPeso(procurement.allAwards.amount, { compact: true })}, but
              only lets the newest {formatNumber(procurement.latest.length)} be
              listed. Some may be posted twice.
            </>
          }
        >
          <ChartCard
            title={`Newest ${formatNumber(procurement.latest.length)} awards`}
            description={`${day(awardDates[0])} to ${day(awardDates[awardDates.length - 1])}, worth ${formatPeso(total(procurement.latest.map(a => a.amount)), { compact: true })} in all.`}
            onDownload={() =>
              downloadCsv(
                'lapu-lapu-city-philgeps-awards',
                [
                  { header: 'Awarded', value: a => a.date },
                  { header: 'Award title', value: a => a.title },
                  { header: 'Notice title', value: a => a.notice },
                  { header: 'Supplier', value: a => a.awardee },
                  { header: 'Category', value: a => a.category },
                  { header: 'Amount (PHP)', value: a => a.amount },
                ],
                procurement.latest
              )
            }
          >
            <DataTable
              columns={awardColumns}
              rows={procurement.latest}
              rowKey={(_, i) => String(i)}
              searchPlaceholder="Search awards or suppliers"
              pageSize={10}
              initialSort={{ key: 'date', dir: 'desc' }}
            />
          </ChartCard>
          <Source path="/organizations/CITY%20OF%20LAPU-LAPU">
            PhilGEPS awards by the City of Lapu-Lapu
          </Source>
        </Part>

        <Part
          id="infrastructure"
          title="National public works"
          intro={
            <>
              Department of Public Works and Highways (DPWH) projects whose
              title names Lapu-Lapu City. {statusCount('Completed')} are
              recorded as completed, {statusCount('On-Going')} as ongoing and{' '}
              {statusCount('Terminated')} as terminated. {shared.length} also
              cover other cities or towns, and their{' '}
              {formatPeso(total(shared.map(p => p.budget)), { compact: true })}{' '}
              is not split. A project in the City whose title does not name it
              is missing here.
            </>
          }
        >
          <ChartCard
            title="DPWH projects"
            description="A dash means the record gives no budget. Status is as DPWH reported it."
            onDownload={() =>
              downloadCsv(
                'lapu-lapu-city-dpwh-projects',
                [
                  { header: 'Contract ID', value: p => p.id },
                  { header: 'Project', value: p => p.title },
                  { header: 'Year', value: p => p.year },
                  { header: 'Category', value: p => p.category },
                  { header: 'Contractor', value: p => p.contractor },
                  { header: 'Office', value: p => p.office },
                  { header: 'Status', value: p => p.status },
                  { header: 'Progress (%)', value: p => p.progress },
                  { header: 'Budget (PHP)', value: p => p.budget },
                  {
                    header: 'Also covers other places',
                    value: p => (p.shared ? 'Yes' : 'No'),
                  },
                ],
                projects
              )
            }
          >
            <DataTable
              columns={projectColumns}
              rows={projects}
              rowKey={p => p.id}
              searchPlaceholder="Search projects or contractors"
              pageSize={10}
              initialSort={{ key: 'year', dir: 'desc' }}
            />
          </ChartCard>
          <Source path="/dpwh?q=Lapu-Lapu&regions=Region+VII">
            DPWH projects matching Lapu-Lapu in Central Visayas
          </Source>
        </Part>

        <Part
          id="national-budget"
          title="National budget"
          intro="Lines in each year’s General Appropriations Act that name Lapu-Lapu City. Most of the schools money is for salaries in the Division of Lapu-Lapu City. High schools with a budget line of their own are not counted. These are amounts approved, not amounts spent."
        >
          <div className="space-y-6">
            <ChartCard title="Budget lines that name the City, by year">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={budget.years}
                    margin={{ left: 8, right: 8 }}
                    accessibilityLayer
                  >
                    <CartesianGrid stroke={COLORS.grid} vertical={false} />
                    <XAxis dataKey="year" {...axisProps} />
                    <YAxis tickFormatter={axisPeso} width={64} {...axisProps} />
                    <Tooltip formatter={tooltipPeso} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar
                      dataKey="schools"
                      name="Public schools"
                      stackId="a"
                      fill={COLORS.primary}
                    />
                    <Bar
                      dataKey="projects"
                      name="Projects"
                      stackId="a"
                      fill={COLORS.accent}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
            <ChartCard
              title="Projects in the national budget"
              description="2020 to 2026. Lines the record shows with a zero amount are left out."
              onDownload={() =>
                downloadCsv(
                  'lapu-lapu-city-national-budget-projects',
                  [
                    { header: 'Year', value: l => l.year },
                    { header: 'Budget line', value: l => l.title },
                    { header: 'Department', value: l => l.agency },
                    { header: 'Office', value: l => l.office },
                    { header: 'Amount (PHP)', value: l => l.amount },
                  ],
                  budget.projects
                )
              }
            >
              <DataTable
                columns={lineColumns}
                rows={budget.projects}
                rowKey={l => `${l.year}-${l.id}`}
                searchPlaceholder="Search budget lines"
                pageSize={10}
                initialSort={{ key: 'year', dir: 'desc' }}
              />
            </ChartCard>
          </div>
          <Source path="/budget/search?q=%22Lapu-Lapu%20City%22">
            General Appropriations Act lines matching Lapu-Lapu City
          </Source>
        </Part>

        <Part
          id="loans"
          title="Foreign loans"
          intro="One loan in the national list is for a project that names Mactan. The national government borrowed it, not the City."
        >
          <SummaryList
            rows={[
              { key: 'Project', value: loan.title },
              { key: 'Lender', value: loan.lender },
              { key: 'Agency', value: loan.agency },
              { key: 'Status', value: loan.status },
              { key: 'Loan signed', value: day(loan.signed) },
              { key: 'Loan closes', value: day(loan.closing) },
              {
                key: 'Net commitment',
                value: usd(loan.netCommitmentUsd),
              },
              { key: 'Released so far', value: usd(loan.releasedUsd) },
            ]}
          />
          <Source path="/loans/projects/cebu-mactan-bridge-4th-bridge-and-coastal-road-construction-project">
            Fourth Cebu-Mactan bridge loan, {loan.fiscalYear} list
          </Source>
        </Part>

        <Part
          id="taxes"
          title="Tax collections and Treasury"
          intro={
            <>
              There is no national tax figure for Lapu-Lapu City alone. The
              Bureau of Internal Revenue reports it together with Mandaue City
              and the rest of Cebu province, outside Cebu City: that area
              collected {formatPeso(latestTax.amount, { compact: true })} in{' '}
              {latestTax.year}. Bureau of the Treasury records cover the whole
              country only.
            </>
          }
        >
          <Source path="/bir">BIR tax collections by area</Source>
        </Part>

        <div className="mt-10 max-w-[640px] tablet:mt-[60px]">
          <RelatedLinks
            title="Related"
            links={[
              {
                label: 'Reports and Statistics',
                href: REPORTS_PATH,
                note: '— the City’s own budget, spending, bid results and debt.',
              },
              {
                label: BUDGET_TITLE,
                href: BUDGET_PATH,
                note: '— what the FY 2027 national budget holds for the City.',
              },
            ]}
          />
        </div>
      </Section>
    </>
  );
}
