# Roth Conversion Tax Planner

A full-stack sample project by **Venkata Lakshmi Kothapalli** (United States) — Full Stack Developer.
Contact: vlakshmik1106@gmail.com

> **Sample data only.** Illustrative tax rates and a sample bracket ceiling —
> not IRS figures, tax advice, or financial advice, and no real customer or
> company data.

## What it does

Converting traditional retirement money to Roth means paying tax now to avoid
tax later. This planner sizes and prices that trade honestly:

- **Bracket-fill sizing** — bracket room = sample bracket ceiling − other
  taxable income; the recommended fill is the lesser of the room and the
  traditional balance. Anything above the ceiling is taxed at the higher
  next rate, so the effective rate climbs visibly.
- **Conversion tax** — federal tax split by bracket portion plus state tax,
  with the effective rate on the whole conversion.
- **Three paths, one horizon** — convert and pay tax from a taxable account,
  convert and withhold tax from the conversion, or don't convert. Traditional
  money left at the horizon is haircut by the future rate so paths compare
  after tax, not by headline balance.
- **Break-even scan** — first year (0–50) converting pulls ahead, or "never"
  when the future rate is not higher.
- **Multi-year plan** — convert up to bracket room each year while balances
  grow, with per-year rows and total tax.
- **RMD impact** — sample first required minimum distribution at the chosen
  RMD age, with and without converting.
- **Warnings** — over-bracket amount, taxable balance too small for the tax,
  under-59½ withholding penalty risk (sample), future rate not higher.
- **Sensitivity** — future rate (12/22/32/37%), growth (0/4/6/10%), and
  conversion size ($25k/$50k/$100k/$150k). Saved scenarios via the REST API
  (in-memory).

### Sample default result

$400,000 traditional, $60,000 Roth, $90,000 taxable, $80,000 conversion,
$90,000 other income, $190,000 sample bracket ceiling, 22% now vs 32% later,
5% state, 6% growth, 20-year horizon:

| Path | Tax now | Total after-tax (yr 20) |
|---|---:|---:|
| Convert, pay tax from outside | $21,600 (27% effective) | **$1,366,240** |
| Convert, withhold tax inside | $21,600 + sample penalty at 58 | $1,359,312 |
| Don't convert | $0 | $1,353,411 |

Bracket room is $100,000, so the $80,000 conversion fits inside the bracket.
Converting is ahead by $12,829 at year 20 and breaks even immediately because
today's 27% all-in rate beats the 32% future rate. A 5-year bracket-fill plan
converts $441,281 (balance plus growth) for $119,146 total sample tax and
empties the traditional account. The sample first RMD at 75 falls from
$43,785 to $35,028 after the single $80,000 conversion. If the future rate
were 12% instead, converting would lose about $38,486 and never break even.

## Tech stack

React.js + TypeScript (`src/`, source), Node.js REST API (`server/`, no
framework dependency), shared calculation engine (`lib/rothConversion.js`,
integer-cents money), Jest-style tests run with the Node test runner
(`tests/`), WCAG-conscious demo page (labels, focus outline, `aria-live`
results).

## Architecture

![Architecture](docs/architecture.svg)

```mermaid
flowchart LR
  A[Demo page<br/>public/index.html] -->|POST /api/analyze| B[Node.js REST API<br/>server/server.js :3044]
  C[React + TypeScript UI<br/>src/ source] --> B
  B --> D[Conversion engine<br/>lib/rothConversion.js]
  D --> E[Bracket fill + tax split<br/>3 paths + break-even + RMD]
  E --> A
```

## How to run

No install step is needed — the server uses only Node.js built-ins.

```bash
npm test    # run the test suite (12 tests)
npm start   # serve the demo page
```

Then open <http://localhost:3044> on the same computer. Try raising the
conversion to 150000: $50,000 converts above the sample bracket ceiling and
the effective rate climbs from 27% to about 30.3%. Stop the server with Ctrl+C.

**Which interface runs?** `npm start` serves the **demo page** in
`public/index.html`. The React/TypeScript UI in `src/` mirrors it as source
only — it is not wired to a build tool, so it is not what runs.

## API

| Method | Route | Purpose |
|---|---|---|
| GET | `/` | Demo page |
| GET | `/api/defaults` | Default sample assumptions |
| POST | `/api/analyze` | Analysis + sensitivity for a plan body |
| GET | `/api/scenarios` | List saved scenarios (in-memory) |
| POST | `/api/scenarios` | Save `{ name, plan }` |
| DELETE | `/api/scenarios/:id` | Delete a saved scenario |
