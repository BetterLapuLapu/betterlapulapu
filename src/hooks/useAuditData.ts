import { useEffect, useState } from 'react';
import {
  fetchLguAudit,
  fetchNationalOpinions,
  type LguAudit,
  type OpinionYearCounts,
} from '../lib/audits/client';

export interface AuditData {
  lgu: LguAudit;
  /** Nationwide opinion counts by year; empty if that request failed. */
  national: OpinionYearCounts[];
}

interface State {
  data: AuditData | null;
  loading: boolean;
  error: string | null;
}

/**
 * The City's COA audit record from the BetterGov.ph audits API. Loaded apart
 * from the FDP datasets, so the rest of Reports and Statistics still shows
 * when the API is down.
 */
export function useAuditData(): State {
  const [state, setState] = useState<State>({
    data: null,
    loading: true,
    error: null,
  });
  useEffect(() => {
    let active = true;
    Promise.all([
      fetchLguAudit(),
      fetchNationalOpinions()
        .then(r => r.data.opinions_by_year)
        .catch(() => []),
    ])
      .then(
        ([lgu, national]) =>
          active &&
          setState({ data: { lgu, national }, loading: false, error: null })
      )
      .catch(
        (err: Error) =>
          active && setState({ data: null, loading: false, error: err.message })
      );
    return () => {
      active = false;
    };
  }, []);
  return state;
}
