import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import SEO from '../../components/SEO';
import { Heading } from '../../components/ui/Heading';
import SummaryList from '../../components/ui/SummaryList';
import { Text } from '../../components/ui/Text';
import {
  Await,
  Disclaimers,
  External,
  ReasonTags,
  StatusChip,
} from '../../components/budget/Bits';
import BudgetShell from '../../components/budget/BudgetShell';
import {
  BILL_STAGE,
  BUDGET_PATH,
  BUDGET_TITLE,
  DATASET_KEYS,
  type DatasetKey,
} from '../../lib/budget/config';
import { ApiError } from '../../lib/budget/client';
import { useBudgetPortal, type Async } from '../../lib/budget/context';
import { phpDelta, phpFull } from '../../lib/budget/format';
import { projectKey, type ScopedProject } from '../../lib/budget/scope';
import {
  STAGES,
  STAGE_LABELS,
  STAGE_NOTES,
  type Envelope,
  type ProjectDetail,
} from '../../lib/budget/types';

export default function BudgetProject() {
  const { dataset = '', id = '' } = useParams();
  const { client, scope } = useBudgetPortal();
  const valid = (DATASET_KEYS as readonly string[]).includes(dataset);
  const [state, setState] = useState<{
    key: string;
    value: Async<Envelope<ProjectDetail>>;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const key = `${dataset}/${id}/${attempt}`;

  useEffect(() => {
    if (!valid) return;
    let live = true;
    client.project(dataset as DatasetKey, id).then(
      value => live && setState({ key, value: { status: 'ready', value } }),
      error =>
        live &&
        setState({
          key,
          value: {
            status: 'error',
            error: error instanceof Error ? error : new Error(String(error)),
          },
        })
    );
    return () => {
      live = false;
    };
  }, [client, dataset, id, key, valid]);

  if (!valid) {
    return (
      <BudgetShell title="Project not found">
        <Text>
          There is no program called “{dataset}”.{' '}
          <Link to={BUDGET_PATH} className="link">
            See every project
          </Link>
        </Text>
      </BudgetShell>
    );
  }
  const current: Async<Envelope<ProjectDetail>> =
    state?.key === key ? state.value : { status: 'loading' };
  // The section's own row has the Senate and bicam amounts. A project that only
  // those versions list is not in the House comparison, which answers 404.
  const notInHouse =
    current.status === 'error' &&
    current.error instanceof ApiError &&
    current.error.status === 404;
  if (scope.status !== 'ready') {
    return (
      <BudgetShell title={BUDGET_TITLE}>
        <Await state={scope} what="the project">
          {() => null}
        </Await>
      </BudgetShell>
    );
  }
  const row = [
    ...scope.value.projects,
    ...scope.value.related.map(r => r.project),
  ].find(x => x.key === projectKey(dataset, id));
  if (notInHouse && row) return <ProjectView env={null} row={row} />;
  if (current.status !== 'ready') {
    return (
      <BudgetShell title={BUDGET_TITLE}>
        <AwaitWithRetry state={current} retry={() => setAttempt(n => n + 1)} />
      </BudgetShell>
    );
  }
  return <ProjectView env={current.value} row={row} />;
}

/** Loading, or the error with a retry that refetches this project. */
function AwaitWithRetry({
  state,
  retry,
}: {
  state: Async<Envelope<ProjectDetail>>;
  retry: () => void;
}) {
  if (
    state.status === 'error' &&
    state.error instanceof ApiError &&
    state.error.status === 404
  ) {
    return (
      <Text>
        This project is not in the FY 2027 data.{' '}
        <Link to={BUDGET_PATH} className="link">
          See every project
        </Link>
      </Text>
    );
  }
  return (
    <Await state={state} what="the project" onRetry={retry}>
      {() => null}
    </Await>
  );
}

function ProjectView({
  env,
  row,
}: {
  /** The House comparison's record; null when it has none. */
  env: Envelope<ProjectDetail> | null;
  /** The section's row; undefined for a project it does not list. */
  row: ScopedProject | undefined;
}) {
  const { overview, scope, client } = useBudgetPortal();
  const detail = env?.data;
  const p = (row ?? detail)!;
  const ov = overview.status === 'ready' ? overview.value.data : null;
  const program = ov?.datasets.find(d => d.key === p.dataset);
  const programShort = program?.short ?? p.dataset.toUpperCase();

  const amounts = STAGES.map(v => ({
    stage: v,
    // Without a row of ours, only the NEP and House amounts are known.
    known: Boolean(row) || v === 'nep' || v === 'house',
    php: row
      ? row[`${v}_php` as const]
      : v === 'nep' || v === 'house'
        ? (detail?.[`${v}_php` as const] ?? null)
        : null,
    pdf: row
      ? row.pdf[v]
      : v === 'nep'
        ? detail?.pdf_url.nep
        : v === 'house'
          ? (detail?.pdf_url.hgab3 ?? detail?.pdf_url.hgab2)
          : undefined,
  }));
  const change =
    row?.bicam_php != null && row.nep_php != null
      ? row.bicam_php - row.nep_php
      : null;

  const details: [string, string | null | undefined][] = [
    ['Program', program?.label ?? p.dataset.toUpperCase()],
    ['Program line', p.program],
    ['Sub-line', p.pap],
    ['DPWH office', p.office],
    ['Region', p.region],
    ['In the bicam report', row?.bicam_move],
    ['How the NEP and House bill were matched', detail?.labels.match?.label],
    ['DPWH transparency website', detail?.labels.dpwh_site?.label],
    [
      'Length',
      detail?.length_m != null
        ? `${Math.round(detail.length_m).toLocaleString('en-PH')} m`
        : null,
    ],
  ];
  const rows = details
    .filter((d): d is [string, string] => Boolean(d[1]))
    .map(([key, value]) => ({ key, value: value as ReactNode }));
  if (detail?.lat != null && detail.lon != null) {
    rows.push({
      key: 'Coordinates in the document',
      value: (
        <External
          href={`https://www.openstreetmap.org/?mlat=${detail.lat}&mlon=${detail.lon}#map=15/${detail.lat}/${detail.lon}`}
        >
          {detail.lat.toFixed(5)}, {detail.lon.toFixed(5)} on the map
        </External>
      ),
    });
  }
  const related =
    scope.status === 'ready'
      ? scope.value.related.find(r => r.project.key === row?.key)
      : undefined;
  rows.push({
    key: 'Why it is listed here',
    value: related ? (
      `${related.reason} It is not counted in the City’s totals.`
    ) : row ? (
      <ReasonTags reasons={row.reasons} />
    ) : (
      <span className="text-ink-secondary">
        It is not among this section’s projects; it is shown because you
        followed a link to it.
      </span>
    ),
  });
  const flags = detail?.labels.flags ?? [];

  return (
    <>
      <SEO
        title={p.title}
        description={`FY 2027 ${programShort} project in the NEP, the House bill, the Senate version and the bicam report, with the source page of each amount.`}
        type="article"
      />
      <BudgetShell
        eyebrow={
          <>
            {programShort} · FY 2027
            {p.office && <> · {p.office}</>}
          </>
        }
        title={p.title}
        lede={row && <StatusChip group={row.group} held={row.held} />}
      >
        <div className="grid grid-cols-1 gap-[40px] lg:grid-cols-3">
          <section aria-labelledby="amounts-h" className="lg:col-span-2">
            <Heading level={2} size="l" id="amounts-h">
              Amount in each version, with the page it is on
            </Heading>
            <table className="type-body mb-[20px] w-full">
              <tbody>
                {amounts.map(({ stage, known, php, pdf }) => {
                  const page = pdf?.match(/#page=(\d+)/)?.[1];
                  return (
                    <tr key={stage} className="border-b border-rule">
                      <th
                        scope="row"
                        className="py-2.5 pr-5 text-left font-bold"
                      >
                        {STAGE_LABELS[stage]}
                        <span className="type-small block font-normal text-ink-secondary">
                          {STAGE_NOTES[stage]}
                        </span>
                      </th>
                      <td className="py-2.5 pr-5 text-right tabular-nums">
                        {php == null ? (
                          <span className="text-ink-secondary">
                            {known ? 'not listed' : 'not loaded here'}
                          </span>
                        ) : (
                          phpFull(php)
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        {pdf && php != null ? (
                          <External href={pdf}>
                            {page ? `Page ${page}` : 'Open the document'}
                          </External>
                        ) : (
                          <span className="text-ink-secondary">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {row && (
                  <tr className="border-b-2 border-ink">
                    <th scope="row" className="py-2.5 pr-5 text-left font-bold">
                      Change, bicam report against the NEP
                    </th>
                    <td className="py-2.5 pr-5 text-right font-bold tabular-nums">
                      {phpDelta(change)}
                    </td>
                    <td />
                  </tr>
                )}
              </tbody>
            </table>
            <Text size="sm" className="text-ink-secondary">
              These are versions of one budget, so the amounts are compared,
              never added. {BILL_STAGE} Open the page to check a figure against
              the document itself.
            </Text>

            {flags.length > 0 && (
              <>
                <Heading level={3} size="m" className="mt-[30px]">
                  Notes on this line
                </Heading>
                <ul className="type-body list-disc space-y-2 pl-5">
                  {flags.map(f => (
                    <li key={f.code}>
                      {f.label}
                      {f.help && (
                        <span className="text-ink-secondary"> {f.help}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <aside aria-label="About this project">
            <div className="border-t-[5px] border-t-primary-600 bg-surface px-[15px] pt-2.5 pb-[15px] tablet:px-5">
              <Heading level={2} size="s">
                Seen this project on the ground?
              </Heading>
              <Text size="sm" className="mb-0">
                Citizen reports will go to one place for every portal,
                budget.bettergov.ph. Reporting is not open yet.
              </Text>
            </div>
            <ul className="type-small mt-[20px] space-y-2">
              <li>
                <External href={p.url}>
                  {env
                    ? 'This project on budget.bettergov.ph'
                    : 'The bicam project list on budget.bettergov.ph'}
                </External>
              </li>
              {detail && (
                <li>
                  <External href={client.href(detail.api_url)}>
                    The House comparison record (JSON)
                  </External>
                </li>
              )}
            </ul>
          </aside>
        </div>

        <section aria-labelledby="details-h">
          <Heading level={2} size="l" id="details-h">
            Details
          </Heading>
          <SummaryList rows={rows} />
        </section>

        <Disclaimers
          items={env?.disclaimers ?? []}
          notice={[
            scope.status === 'ready'
              ? scope.value.bicamMeta?.notice
              : undefined,
            env?.meta.notice,
          ]}
        />
      </BudgetShell>
    </>
  );
}
