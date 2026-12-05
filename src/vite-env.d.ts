/// <reference types="vite/client" />

interface ImportMetaEnv {
  // Pesos spent building the site so far, shown in the footer
  readonly VITE_BUILD_COST?: string;
  // Facebook app ID added to pages as fb:app_id
  readonly VITE_FACEBOOK_APP_ID?: string;
  // BetterGov.ph Budget API host for /government/budget-projects
  readonly VITE_BUDGET_API_BASE?: string;
  // BetterGov.ph audits API host and the City's slug on it, for the COA
  // audits section of /government/reports-and-statistics
  readonly VITE_AUDITS_API_BASE?: string;
  readonly VITE_AUDITS_LGU_SLUG?: string;
}
