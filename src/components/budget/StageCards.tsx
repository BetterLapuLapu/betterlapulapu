import StatCard from '../reports/StatCard';
import { php, phpDelta, phpFull, plural } from '../../lib/budget/format';
import type { StageTotals } from '../../lib/budget/scope';
import { STAGES, STAGE_LABELS, STAGE_NOTES } from '../../lib/budget/types';

const TONES = {
  nep: 'neutral',
  house: 'neutral',
  senate: 'neutral',
  bicam: 'primary',
} as const;

/** The four versions side by side, each but the first against the NEP. */
export default function StageCards({
  totals,
  unit,
}: {
  totals: StageTotals;
  unit: string;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
      {STAGES.map(v => {
        const change = totals[v].php - totals.nep.php;
        const against =
          v === 'nep'
            ? ''
            : change === 0
              ? ' · same as the NEP'
              : ` · ${phpDelta(change)} against the NEP`;
        return (
          <StatCard
            key={v}
            label={`${STAGE_LABELS[v]}, ${STAGE_NOTES[v]}`}
            value={php(totals[v].php)}
            subtext={plural(totals[v].rows, unit) + against}
            tone={TONES[v]}
            title={phpFull(totals[v].php)}
          />
        );
      })}
    </div>
  );
}
