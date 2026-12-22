# Unit Economics — Tokentrim for Meterline

*All customer, margin, conversion, and CAC numbers below are **assumptions** used for planning, not actuals. Tool running costs are derived from defaults in `.env.example` and `lib/env.ts`.*

## 1. Value of a Converted Customer (LTV)

Meterline sells committed-use LLM API capacity at a **flat 20% discount** (`COMMITTED_DISCOUNT_RATE = 0.2` in `lib/engine/committed.ts`).

**Assumptions (worked example):**
- Customer baseline spend before Meterline: **$10,000/mo** list price.
- Customer pays Meterline (after 20% discount): `$10,000 × 0.80 = $8,000/mo`.
- Meterline's wholesale committed-capacity cost (assumed 35% discount off list): `$10,000 × 0.65 = $6,500/mo`.
- Gross profit per customer per month: `$8,000 - $6,500 = $1,500/mo` (**18.75% gross margin** on revenue).
- Expected customer lifetime (assumed 24 months, ~4% monthly churn):

```text
LTV (gross profit) = $1,500/mo × 24 months = $36,000
Annual revenue per customer = $8,000/mo × 12 = $96,000 ARR
```

If Meterline instead buys wholesale at only 30% off list, gross profit drops to `$1,000/mo` (12.5% margin) and LTV drops to **$24,000**.

## 2. CAC per Channel (`GTM.md`)

Assumed operator time value: **$100/hr**.

| Channel | Monthly Cost | Customers/Mo | Implied CAC |
| :--- | :--- | :--- | :--- |
| Organic social | 8 hrs × $100 = $800 | 0.5 | **$1,600** |
| Communities | 10 hrs × $100 = $1,000 | 1.0 | **$1,000** |
| Direct outreach | 12 hrs × $100 = $1,200 | 1.5 | **$800** |
| Shared-report loop | 2 hrs × $100 = $200 | 0.5 | **$400** |
| Gateway benchmarks | 4 hrs × $100 = $400 | 1.0 | **$400** |

Blended CAC: `$3,600 / 4.5 = $800`. **LTV/CAC = $36,000 / $800 = 45×** (founder-led; paid channels would raise CAC).

## 3. Funnel & Break-Even for LTV/CAC ≥ 3

Max CAC for **LTV/CAC ≥ 3** at `$36,000` LTV is `$12,000`. At `$3,600/mo` spend, break-even is **0.3 customers/month**.

| Funnel Stage | Assumed Rate | Per 1,000 Visits/Mo |
| :--- | :--- | :--- |
| Visits | — | 1,000 |
| Reports created | 20% | 200 |
| Leads captured | 20% | 40 |
| Calls booked (`>= $1k/mo` saved) | 15% | 6 |
| Paying customers | 20% | 1.2 |

End-to-end rate: `0.20 × 0.20 × 0.15 × 0.20 = 0.12%`. Break-even rate at 1,000 visits/mo: `0.3 / 1,000 = 0.03%`.

## 4. What Must Be True for $1M ARR in 18 Months

At **$96,000 ARR** per customer (`$8,000/mo`):

```text
Active customers = $1,000,000 / $96,000 ≈ 11 (10.42)
With 20% cumulative churn over 18 mo ≈ 13 signed
```

Working backward (`0.12%` visit → customer):

```text
Calls   = 13 / 0.20  = 65
Leads   = 65 / 0.15  = 434
Reports = 434 / 0.20 = 2,170 (~121/mo)
Visits  = 2,170 / 0.20 = 10,850 (~603/mo)
```

For calls to equal 15% of leads, roughly **25%–35% of reports** must exceed `$1,000/mo` savings (`getLeadKind` in `lib/lead-client.ts`).

**Least believable assumptions:**
1. **35% wholesale discount:** Needs buying power Meterline lacks early on.
2. **20% call-to-close rate:** Cold leads rarely close 1 in 5 without strong SLAs.
3. **24-month lifetime:** Switching costs are low when providers cut list prices.

## 5. Tokentrim's Own Running Costs

Defaults in `.env.example` and `lib/env.ts` keep operating cost low:
- **LLM intake:** `LLM_DAILY_BUDGET_USD = $2` (max **$60/mo**; `$5/day` hard ceiling).
- **Email:** `EMAIL_DAILY_CAP = 80/day` (fits Resend free tier, `$0/mo` assumption).
- **Hosting & DB:** Vercel and Supabase (`$0–$45/mo` assumption).
