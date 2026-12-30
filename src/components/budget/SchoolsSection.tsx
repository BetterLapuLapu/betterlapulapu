/**
 * The City's DepEd schools division: what each version of the national budget
 * gives its schools, from the bicam data's Department of Education lines.
 */
import { useMemo } from 'react';
import DataTable, { type Column } from '../reports/DataTable';
import { Heading } from '../ui/Heading';
import { Text } from '../ui/Text';
import { php, phpFull } from '../../lib/budget/format';
import { stageTotals, type SchoolLine } from '../../lib/budget/scope';
import { STAGES, STAGE_LABELS } from '../../lib/budget/types';
import StageCards from './StageCards';

const COLUMNS: Column<SchoolLine>[] = [
  {
    key: 'name',
    header: 'School or program',
    value: s => s.name,
    className: 'min-w-[16rem]',
    mobile: 'lead',
  },
  ...STAGES.map((v): Column<SchoolLine> => {
    const amount = (s: SchoolLine) => s[`${v}_php` as const];
    return {
      key: v,
      header: STAGE_LABELS[v].split(' ')[0],
      align: 'right',
      mobile: 'stat',
      value: amount,
      render: s => <span title={phpFull(amount(s))}>{php(amount(s))}</span>,
    };
  }),
];

export default function SchoolsSection({ schools }: { schools: SchoolLine[] }) {
  const totals = useMemo(() => stageTotals(schools), [schools]);
  if (!schools.length) return null;
  const same = schools.every(s =>
    STAGES.every(v => s[`${v}_php` as const] === s.nep_php)
  );
  return (
    <section
      id="schools"
      aria-labelledby="schools-h"
      className="scroll-mt-5 lg:scroll-mt-28"
    >
      <Heading level={2} size="l" id="schools-h">
        Public schools: {php(totals.bicam.php)} for the City’s schools division
      </Heading>
      <Text className="max-w-[640px]">
        The Department of Education’s budget lists the Division of Lapu-Lapu
        City on its own: staff pay and running costs for its schools and
        division office.{' '}
        {same && 'All four versions give every line the same amount. '}
        These amounts are not part of the project totals above.
      </Text>
      <StageCards totals={totals} unit="line" />
      <div className="mt-[30px]">
        <DataTable
          columns={COLUMNS}
          rows={schools}
          rowKey={s => s.name}
          searchPlaceholder="School…"
          pageSize={10}
          initialSort={{ key: 'bicam', dir: 'desc' }}
        />
      </div>
      <Text size="sm" className="mt-[20px] max-w-[760px] text-ink-secondary">
        Elementary schools are printed as one amount for the whole division, and
        most senior high school money is under the division office.
      </Text>
    </section>
  );
}
