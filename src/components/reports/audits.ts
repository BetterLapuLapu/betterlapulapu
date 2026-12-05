import type { LguAudit } from '../../lib/audits/client';

export const opinionFor = (lgu: LguAudit, year: number) =>
  lgu.data.audit_opinions.find(o => o.fy === year);

/** The latest opinion on or before a year (COA audits a year after it ends). */
export const latestOpinionBy = (lgu: LguAudit, year: number) =>
  lgu.data.audit_opinions
    .filter(o => o.fy <= year)
    .sort((a, b) => b.fy - a.fy)[0];

export const statementFor = (lgu: LguAudit, year: number) =>
  lgu.data.timeline_financials.find(s => s.fy === year);

/** Every year with audited statements or an opinion, newest first. */
export function auditYears(lgu: LguAudit) {
  return [
    ...new Set([
      ...lgu.data.timeline_financials.map(s => s.fy),
      ...lgu.data.audit_opinions.map(o => o.fy),
    ]),
  ].sort((a, b) => b - a);
}

/** StatCard tone for an opinion: clean is green, qualified amber, worse red. */
export function opinionTone(opinion: string | undefined) {
  if (opinion === 'Unmodified') return 'income' as const;
  if (opinion === 'Qualified') return 'accent' as const;
  if (opinion === 'Adverse' || opinion === 'Disclaimer')
    return 'expense' as const;
  return 'neutral' as const;
}
