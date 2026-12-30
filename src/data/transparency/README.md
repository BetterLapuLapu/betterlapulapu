# BetterGov.ph transparency records for Lapu-Lapu City

`bettergov.json` is a snapshot of the records on
<https://transparency.bettergov.ph> that name Lapu-Lapu City, taken on the
date in `retrieved`. It feeds `/government/transparency-documents`
(`src/pages/transparency/Transparency.tsx`). The dashboard has no public API
for these, so a refresh means exporting them again from its pages.

| Key              | Where it comes from                                                         | What is kept                                                                                                                              |
| ---------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `procurement`    | `/organizations/CITY OF LAPU-LAPU` (PhilGEPS)                               | `allAwards` is the directory's own total. `latest` is the CSV export, which stops at the newest 1,000 awards.                             |
| `infrastructure` | `/dpwh?q=Lapu-Lapu`, Region VII (DPWH)                                      | Titles naming the City. Left out: Camp Lapu-Lapu in Cebu City and a school in Carmen, Bohol. `shared` marks titles naming other LGUs too. |
| `budget`         | `/budget/search?q="Lapu-Lapu City"`, amounts above zero, 2020 to 2026 (GAA) | Lines whose title or operating unit names the City. The source is in thousands of pesos; these are pesos.                                 |
| `loan`           | `/loans` (DEPDev ODA portfolio, FY 2025 list)                               | The only loan whose title names Mactan or Lapu-Lapu. US dollars.                                                                          |
| `tax`            | `/bir`                                                                      | The area "Cebu (includes Cities of Lapu-Lapu and Mandaue)". There is no figure for the City alone.                                        |

The dashboard's Treasury data is national only, so nothing from it is here.
