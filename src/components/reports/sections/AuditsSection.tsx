import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AuditData } from '../../../hooks/useAuditData';
import {
  AUDITS_LGU_URL,
  volumeLabel,
  type AuditOpinion,
  type AuditStatement,
} from '../../../lib/audits/client';
import { downloadCsv } from '../../../lib/csv';
import {
  formatNumber,
  formatPercent,
  formatPeso,
  isNumber,
} from '../../../lib/format';
import { cn } from '../../../lib/utils';
import NotificationBanner from '../../ui/NotificationBanner';
import { AboutThisData } from '../AboutThisData';
import ChartCard, { EmptyState } from '../ChartCard';
import StatCard from '../StatCard';
import { axisPeso, axisProps, COLORS, tooltipPeso } from '../chartTheme';
import { REPORTS_PATH } from '../sections';
import { opinionFor, opinionTone, statementFor } from '../audits';

const chipTones: Record<string, string> = {
  income: 'bg-success-100 text-success-800',
  accent: 'bg-accent-100 text-accent-800',
  expense: 'bg-secondary-100 text-secondary-800',
  neutral: 'bg-surface text-ink',
};

/** "COA, CY 2025 Volume II, p. 270" */
function Cite({ file, page }: { file: string; page: number | null }) {
  return (
    <p className="text-xs text-gray-500">
      Source: Commission on Audit, Annual Financial Report on Local Governments,{' '}
      {volumeLabel(file)}
      {page ? `, p. ${page}` : ''}, via{' '}
      <a
        href={AUDITS_LGU_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary-600 hover:text-primary-700 hover:underline"
      >
        audits.bettergov.ph
      </a>
    </p>
  );
}

function Findings({ opinion }: { opinion: AuditOpinion }) {
  if (!opinion.findings.length)
    return (
      <EmptyState>
        COA’s findings for {opinion.fy} have not been itemised. Itemised
        findings are available from CY 2017. See{' '}
        {volumeLabel(opinion.sourceFile)}, p. {opinion.sourcePage}.
      </EmptyState>
    );
  return (
    <ol className="space-y-4">
      {opinion.findings.map((f, i) => (
        <li key={i} className="border-l-[5px] border-rule pl-[15px]">
          <span className="mb-1.5 inline-block rounded bg-tag px-2 py-0.5 text-xs font-medium text-tag-text">
            {f.cat}
          </span>
          <p className="text-sm text-gray-800">{f.text}</p>
          <Cite file={opinion.sourceFile} page={f.pg ?? opinion.sourcePage} />
        </li>
      ))}
    </ol>
  );
}

const statementCsv = (rows: AuditStatement[]) =>
  downloadCsv(
    'lapu-lapu-coa-audited-statements',
    [
      { header: 'Year', value: r => r.fy },
      { header: 'Accounting standard', value: r => r.std },
      { header: 'Total assets (PHP)', value: r => r.assets },
      { header: 'Total liabilities (PHP)', value: r => r.liabilities },
      { header: 'Equity (PHP)', value: r => r.equity },
      { header: 'Revenue (PHP)', value: r => r.revenue },
      { header: 'Expenses (PHP)', value: r => r.expenses },
      { header: 'Surplus or deficit (PHP)', value: r => r.surplus },
      { header: 'Cash at year end (PHP)', value: r => r.cashEnd },
      { header: 'COA source', value: r => volumeLabel(r.sourceFile) },
      { header: 'Page', value: r => r.sourcePage },
    ],
    rows
  );

export default function AuditsSection({
  data,
  loading,
  error,
  year,
}: {
  data: AuditData | null;
  loading: boolean;
  error: string | null;
  year: number;
}) {
  if (loading)
    return (
      <div className="flex min-h-64 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-primary-600" />
      </div>
    );
  if (error || !data)
    return (
      <NotificationBanner title="There is a problem" tone="error">
        <p>
          The audit data could not be loaded from audits.bettergov.ph
          {error ? ` (${error})` : ''}. Please try again later, or see{' '}
          <a href={AUDITS_LGU_URL} className="link">
            the City’s page on audits.bettergov.ph
          </a>
          .
        </p>
      </NotificationBanner>
    );

  const { lgu, national } = data;
  const statements = [...lgu.data.timeline_financials].sort(
    (a, b) => a.fy - b.fy
  );
  const opinions = [...lgu.data.audit_opinions].sort((a, b) => a.fy - b.fy);
  const opinion = opinionFor(lgu, year);
  const statement = statementFor(lgu, year);
  const pc = lgu.data.per_capita_metrics;
  const peerYear = lgu.meta.inspected_year;
  const nationalYear = national.find(n => n.year === year);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="COA audit opinion"
          value={opinion?.opinion ?? '—'}
          subtext={
            opinion
              ? `On the City’s ${year} financial statements`
              : `No opinion on record for ${year}`
          }
          tone={opinionTone(opinion?.opinion)}
        />
        <StatCard
          label="Audit findings"
          value={
            opinion?.findings.length ? String(opinion.findings.length) : '—'
          }
          subtext={
            opinion?.findings.length
              ? 'Matters behind the opinion'
              : 'Itemised from CY 2017'
          }
          tone="neutral"
        />
        <StatCard
          label="Surplus or deficit"
          value={formatPeso(statement?.surplus, { compact: true })}
          subtext="Revenue less expenses, audited"
          tone={
            isNumber(statement?.surplus) && statement.surplus < 0
              ? 'expense'
              : 'income'
          }
          title={formatPeso(statement?.surplus)}
        />
        <StatCard
          label="Total assets"
          value={formatPeso(statement?.assets, { compact: true })}
          subtext={`As of 31 December ${year}`}
          title={formatPeso(statement?.assets)}
        />
        <StatCard
          label="Total liabilities"
          value={formatPeso(statement?.liabilities, { compact: true })}
          subtext={
            isNumber(statement?.assets) && isNumber(statement?.liabilities)
              ? `${formatPercent((statement.liabilities / statement.assets) * 100)} of assets. All the City owes, not only loans`
              : `As of 31 December ${year}`
          }
          tone="expense"
          title={formatPeso(statement?.liabilities)}
        />
        <StatCard
          label="Revenue"
          value={formatPeso(statement?.revenue, { compact: true })}
          subtext={`Expenses: ${formatPeso(statement?.expenses, { compact: true })}`}
          tone="income"
          title={formatPeso(statement?.revenue)}
        />
      </div>

      <ChartCard
        title="Audit opinions by year"
        description="The Commission on Audit’s opinion on the City’s financial statements. Years not shown have no opinion in the digitised COA reports."
      >
        <ul className="flex flex-wrap gap-2">
          {opinions.map(o => (
            <li key={o.fy}>
              <Link
                to={`${REPORTS_PATH}/audits?year=${o.fy}`}
                aria-current={o.fy === year ? 'true' : undefined}
                className={cn(
                  'link-plain inline-flex flex-col rounded-md px-3 py-1.5 text-sm',
                  chipTones[opinionTone(o.opinion)],
                  o.fy === year && 'ring-2 ring-ink'
                )}
              >
                <span className="font-semibold tabular-nums">{o.fy}</span>
                <span>{o.opinion}</span>
              </Link>
            </li>
          ))}
        </ul>
        {nationalYear && (
          <p className="mt-4 text-sm text-gray-600">
            Nationwide in {year}, {formatNumber(nationalYear.Unmodified)} of{' '}
            {formatNumber(nationalYear.total)} local governments received an
            unmodified (clean) opinion, {formatNumber(nationalYear.Qualified)} a
            qualified opinion, {formatNumber(nationalYear.Adverse)} an adverse
            opinion and {formatNumber(nationalYear.Disclaimer)} a disclaimer.
          </p>
        )}
      </ChartCard>

      <ChartCard
        title={`Audit findings, ${year}`}
        description={
          opinion
            ? `Why COA gave ${/^[AEIOU]/i.test(opinion.rawOpinion) ? 'an' : 'a'} ${opinion.rawOpinion.toLowerCase()} opinion: the matters it reported on the ${year} statements.`
            : undefined
        }
      >
        {opinion ? (
          <Findings opinion={opinion} />
        ) : (
          <EmptyState>No COA audit opinion is on record for {year}.</EmptyState>
        )}
      </ChartCard>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="Assets and liabilities"
          description="Year-end totals from the audited statement of financial position. Liabilities are everything the City owes, of which loans are a small part."
          onDownload={() => statementCsv(statements)}
        >
          <div className="h-64">
            <ResponsiveContainer>
              <LineChart data={statements} margin={{ left: 8, right: 16 }}>
                <CartesianGrid stroke={COLORS.grid} vertical={false} />
                <XAxis dataKey="fy" {...axisProps} />
                <YAxis tickFormatter={axisPeso} width={64} {...axisProps} />
                <Tooltip formatter={tooltipPeso} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  dataKey="assets"
                  name="Total assets"
                  stroke={COLORS.primary}
                  strokeWidth={2}
                  dot={false}
                  connectNulls
                />
                <Line
                  dataKey="liabilities"
                  name="Total liabilities"
                  stroke={COLORS.expense}
                  strokeWidth={2}
                  dot={false}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
        <ChartCard
          title="Revenue and expenses"
          description="From the audited statement of financial performance. 2015–2019 revenue includes transfers from other governments."
        >
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={statements} margin={{ left: 8, right: 8 }}>
                <CartesianGrid stroke={COLORS.grid} vertical={false} />
                <XAxis dataKey="fy" {...axisProps} />
                <YAxis tickFormatter={axisPeso} width={64} {...axisProps} />
                <Tooltip formatter={tooltipPeso} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="revenue"
                  name="Revenue"
                  fill={COLORS.income}
                  radius={[3, 3, 0, 0]}
                />
                <Bar
                  dataKey="expenses"
                  name="Expenses"
                  fill={COLORS.expense}
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {year === peerYear && (
        <ChartCard
          title={`Compared with other ${lgu.data.profile.incomeClass}-class cities, ${peerYear}`}
          description={`Per resident, using the 2024 census population of ${formatNumber(pc.reference_population)}. Peers are the median of ${pc.peer_benchmark.count} ${lgu.data.profile.incomeClass}-class cities.`}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              label="Assets per resident"
              value={formatPeso(pc.assets_per_capita_php, { compact: true })}
              subtext={`Peer median: ${formatPeso(pc.peer_benchmark.medianAssetsPc, { compact: true })}`}
              tone="neutral"
            />
            <StatCard
              label="Revenue per resident"
              value={formatPeso(pc.revenue_per_capita_php, { compact: true })}
              subtext={`Peer median: ${formatPeso(pc.peer_benchmark.medianRevPc, { compact: true })}`}
              tone="neutral"
            />
            <StatCard
              label="Liabilities to assets"
              value={formatPercent(pc.debt_to_assets_pct)}
              subtext={`Peer median: ${formatPercent(pc.peer_benchmark.medianDebtRatio)}`}
              tone="neutral"
            />
          </div>
        </ChartCard>
      )}

      {statement && (
        <Cite file={statement.sourceFile} page={statement.sourcePage} />
      )}

      <AboutThisData>
        <p>
          Every year the Commission on Audit (COA) audits the City’s financial
          statements and gives an opinion on them. <strong>Unmodified</strong>{' '}
          (a clean opinion) means they present the City’s finances fairly.{' '}
          <strong>Qualified</strong> means they do, except for the matters COA
          lists as findings. <strong>Adverse</strong> means they do not, and a{' '}
          <strong>disclaimer</strong> means COA could not get enough evidence to
          form an opinion.
        </p>
        <p>
          These figures are COA’s, from its Annual Financial Reports on Local
          Governments, extracted by BetterGov.ph and served live by the{' '}
          <a
            href={AUDITS_LGU_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="link"
          >
            audits.bettergov.ph
          </a>{' '}
          API. The accounting standard changed in 2015 (NGAS to PPSAS) and 2020
          (PPSAS to IPSAS), so totals are not strictly comparable across those
          years. Audited statements cover the full year and can differ from the
          quarterly Full Disclosure Policy reports on the other tabs. The COA
          volume and page are cited for each figure; that report is the
          authoritative record.
        </p>
        <p>
          <strong>Total liabilities are not the same as debt.</strong> They are
          everything the City owes: unpaid bills to suppliers and contractors,
          taxes and GSIS, PhilHealth and Pag-IBIG contributions due to other
          agencies, deposits and bonds it holds for others, and income received
          in advance. Loans are a small part. The City’s borrowings are on the{' '}
          <Link to={`${REPORTS_PATH}/debt`} className="link">
            Debt
          </Link>{' '}
          tab, from its Statement of Indebtedness.
        </p>
      </AboutThisData>
    </div>
  );
}
