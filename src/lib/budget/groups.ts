import type { Amounts } from './scope';

/**
 * What became of a project between the NEP and the bicam report. Worked out
 * from its two amounts; it says nothing about who asked for a change.
 */
export type FinalGroup =
  | 'added'
  | 'increased'
  | 'unchanged'
  | 'decreased'
  | 'dropped'
  | 'not_final'
  | 'unmatched';
export const FINAL_GROUPS: readonly FinalGroup[] = [
  'added',
  'increased',
  'unchanged',
  'decreased',
  'dropped',
  'not_final',
  'unmatched',
];

export const GROUP_LABELS: Record<FinalGroup, string> = {
  added: 'Added by Congress',
  increased: 'Higher than the NEP',
  unchanged: 'Same amount as the NEP',
  decreased: 'Lower than the NEP',
  dropped: 'In the NEP, not in the bicam report',
  not_final: 'In the House or Senate version only',
  unmatched: 'Not found in the bicam data',
};

export function finalGroup({ nep_php, bicam_php }: Amounts): FinalGroup {
  if (nep_php === null) return bicam_php === null ? 'not_final' : 'added';
  if (bicam_php === null) return 'dropped';
  if (bicam_php === nep_php) return 'unchanged';
  return bicam_php > nep_php ? 'increased' : 'decreased';
}

/** The dot beside each status, in the design system's colours. */
export const GROUP_DOT: Record<FinalGroup, string> = {
  added: 'bg-primary-600',
  increased: 'bg-go',
  unchanged: 'bg-rule',
  decreased: 'bg-alert',
  dropped: 'bg-white ring-2 ring-inset ring-ink-secondary',
  not_final: 'bg-white ring-2 ring-inset ring-rule',
  unmatched: 'bg-accent-500',
};

/** The bar across the top of each status tile, in the same colours. */
export const GROUP_BAR: Record<FinalGroup, string> = {
  added: 'border-t-primary-600',
  increased: 'border-t-go',
  unchanged: 'border-t-rule',
  decreased: 'border-t-alert',
  dropped: 'border-t-ink-secondary',
  not_final: 'border-t-rule',
  unmatched: 'border-t-accent-500',
};
