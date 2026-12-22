# Metrics — Tokentrim

*No analytics package, tracking script, or middleware exists (`package.json`, `app/layout.tsx`, `next.config.ts`). All thresholds below are starting assumptions, not observed results.*

## 1. North Star Metric

**Qualified leads per week** — `leads` created in the past 7 days whose linked report has `totalSavingsUsd >= 1000` (the high-savings threshold in `lib/report.ts` `getSavingsTier` and `lib/lead-client.ts` `getLeadKind`).

This fits a tool used a few times a year, where DAU, sessions, and pageviews mislead. Total reports can be padded by sample clicks, and raw emails mix `< $50/mo` price-alert signups with buyers. Qualified leads measure demand for Meterline's 20% committed-use offer. It ignores non-email intent, share reach, and close rate.

**Availability:** `[AVAILABLE NOW from the DB]`

```sql
SELECT count(*) AS qualified_leads_7d
FROM leads l
JOIN reports r ON r.id = l.report_id
WHERE l.created_at >= now() - interval '7 days'
  AND (r.result->'totals'->>'totalSavingsUsd')::numeric >= 1000;
```

## 2. Three Input Metrics

| Metric | Definition & Formula | Why It Moves the North Star | Availability |
| :--- | :--- | :--- | :--- |
| **Visit-to-report rate** | `reports_created / visits` | Tests if intake and the manual form produce saved reports. | Reports: `[AVAILABLE NOW from the DB]`; Visits: `[EXTERNAL TOOL (host analytics)]` |
| **Share-loop rate** | `non_creator_report_views / reports_created` | Tests if `/r/[id]` and `/report/[id]` links attract new visitors. | `[NEEDS INSTRUMENTATION]` |
| **High-savings share & lead rate** | `(reports >= $1k/mo) / reports` and `leads_on_high / (reports >= $1k/mo)` | Confirms right-fit buyers arrive and convert. | `[AVAILABLE NOW from the DB]` |

*Note: AI intake fallback rate is not measurable yet because `/api/intake` does not persist outcomes or fallback reasons (`app/api/intake/route.ts`).*

## 3. What I Would Instrument First

Planned only — none exist in code yet:

1. **Weekly SQL snapshot** on `reports` and `leads` (qualified leads, high-savings share, `email_status`).
2. **Host analytics** (e.g., Vercel Web Analytics) for unique `/` and `/calculator` visits.
3. **Server-side view counter** on `/r/[id]` and `/report/[id]`, excluding bots and creators.
4. **Intake outcome log** persisting fallback reasons (`timeout`, `daily_limit`, `invalid_output`) from `POST /api/intake`.

## 4. What Number Would Make Me Change Direction

*(Starting assumptions, to be revised after real traffic.)*

- **Visit-to-completed-report rate `< 10%` after 200+ visits:** Pause distribution and fix intake friction before sending more traffic.
- **High-savings share `< 15%` of saved reports:** The wrong audience is arriving; change distribution channels rather than the calculator.
- **Lead rate `< 10%` on `$1,000+/mo` reports:** Rewrite the Meterline offer and CTA copy on the owner lead panel.

## 5. Reconciliation

These metrics map directly to `GTM.md` week-1 targets (250 visits, 50 reports at 20%, 15% share rate, 10 emails at 20%, 1–2 calls booked) and the `UNIT_ECONOMICS.md` funnel (20% visit→report, 20% report→lead, 15% lead→call, 25%–35% of reports above `$1,000/mo`).
