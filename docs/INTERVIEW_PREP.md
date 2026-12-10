# CopperChain · interview prep sheet

## The 30-second pitch

> "CopperChain is a global copper-market intelligence website with an India deep-dive. I built a SQLite star-schema database from UN Comtrade, World Bank and company data, with automated quality checks. On top of it sit analysis views, machine-learning early warnings, scenario models and an AI analyst that turns plain-English questions into SQL. It runs entirely free: GitHub Actions refreshes the data and redeploys a one-file site to GitHub Pages. A small Cloudflare Worker keeps the AI key off the browser."

## The 2-minute walkthrough (do it live on the site)

1. **Homepage.** "Global first: prices on four exchanges, who mines copper, and five burning signals, three global and two India."
2. **Supplier concentration.** "Japan supplies 76.9% of India's refined copper, an HHI of 6,063. Regulators call anything above 2,500 highly concentrated."
3. **Early-warning models.** "An Isolation Forest plus robust z-scores watch 34 supplier series. It flagged the UAE rod collapse in April 2026 at z = −9.9, two months after Hormuz closed."
4. **Margin planner.** Click *Worst case*. "Copper +40%, rupee ₹105, only 40% passed on: 10 of 11 companies get squeezed. Only Hindustan Copper gains, because it sells copper."
5. **Ask CopperChain.** "Watch it write the SQL; you can check every step. The database runs inside your browser, so no data leaves the device."
6. **Data health.** "Every source, its freshness, and 9 quality checks that run on every refresh."

## Questions you will get, with simple answers

**Why SQLite and a star schema?**
Facts (trade by month, prices, company quarters) sit in the middle, with dimensions (date, country, product, company) around them. Every question becomes a join plus a group-by. SQLite is one file, so it can be shipped to the browser.

**What is HHI and why use it?**
Square each supplier's percentage share and add them up. One supplier = 10,000; many small ones = close to 0. It's the standard concentration measure used by competition regulators. Above 2,500 = few suppliers dominate.

**How do you know the data is right?**
9 automated checks run on every rebuild:
- totals match UN Comtrade's world figures
- no gaps in months
- every HS code maps to a chain stage
- shares add to 100%
- outliers are flagged

Raw downloads are archived untouched, so everything can be rebuilt.

**How does the anomaly detector work?**
For each supplier × stage series:
- a robust z-score (median and MAD, so one spike doesn't distort the baseline)
- plus an Isolation Forest on recent features

A flag needs a big move on a supplier that actually matters (share of imports). Result: 0.37 flags per month and 14 historical flags, each explainable.

**Your direction model loses to momentum. Isn't that bad?**
"No, it's honest. Over 203 walk-forward test months, momentum gets 59.1%, logistic regression 57.1% (AUC 0.574) and gradient boosting 55.2%. Monthly copper direction is close to random. I show the baseline so nobody over-trusts the model. In finance, beating a naive baseline is the real test."

**What is walk-forward validation?**
Train only on the past, predict the next month, slide forward, repeat. The model never sees the future, so there's no look-ahead bias.

**How does text-to-SQL stay safe?**
- Only a single read-only `SELECT` is allowed (checked in code).
- It runs on a local copy in the browser.
- The model sees the schema, not the data, until it queries.
- Every query is shown.
- The API key lives in a Cloudflare Worker that only accepts requests from my site, forwards only the `run_sql` tool, and rate-limits visitors.

**How do exposure scores work?**
Three parts:
1. copper intensity (copper's share of costs)
2. measured sensitivity, from an OLS regression of quarter-on-quarter margin change on the change in log rupee copper price
3. supplier concentration of the company's inputs

R² is low, and I say so, which is why the regression is only one part of the score.

**How does the shock simulator calculate?**
Stage cost change = (1 + global price change) × (1 + rupee change) × (1 + share of supply lost × replacement premium) − 1. Company margins then use each company's latest margin and copper share of costs, with a pass-through setting.

**What would you do next?**
- **Better data:** licensed LME daily data, or an exchange API.
- **Better models:** quantile forecasts instead of direction, and company-level copper intensity from annual reports.
- **More users:** alerts by email when a risk signal turns red.

**What was hardest?**
- **Mismatched trade data:** reconciling Comtrade's revisions and HS codes across stages.
- **A static site that does real work:** making it run SQL, ML outputs and 3D without a backend.
- **Honest evaluation:** resisting the urge to show an impressive accuracy number.

## Numbers to remember

| Fact | Value |
|---|---|
| India copper import bill FY26 | $18.4 bn (+30%) |
| Refined copper: Japan share / HHI | 76.9% / 6,063 |
| UAE rod imports after Hormuz | about −97% |
| Rupee copper price, 12 months | +46% (≈21% from the weaker rupee) |
| World mine output 2025 | ≈23 Mt; Chile 23% |
| Trade rows / tables / views | 36,909 / 18 / 18 |
| Tests | 15 Python + 11 worker + site check |
| Languages on the site | 12 |
| Direction model vs momentum | 57.1% vs 59.1% |

## Skills this project shows (for the resume)

- **SQL:** star-schema design, window functions, analytical views
- **Python:** data engineering with pandas, automated data-quality testing, scikit-learn (Isolation Forest, logistic regression, gradient boosting, walk-forward validation)
- **AI:** LLM tool use and text-to-SQL agent design
- **JavaScript:** data visualisation (Canvas, three.js, D3-geo)
- **Automation:** CI/CD with GitHub Actions, serverless (Cloudflare Workers)
- **Product:** internationalisation (12 languages), accessibility (light/dark mode, plain-language tooltips)
