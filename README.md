# CopperChain · global copper intelligence, with an India deep-dive

**Live site:** https://shravaanii.github.io/copperchain  ·  **Author:** Shravani Chavan ([LinkedIn](https://linkedin.com/in/shravani-chavan-) · shravanichavan308@gmail.com)

CopperChain shows the whole copper market in one place: prices on four exchanges, mine supply, trade flows, warehouse stocks, forecasts and company exposure. Its deep-dive explains India, a fast-growing buyer that imports most of its copper.

It started as a SQL analysis of India's copper value chain and grew into a 25-page web platform with machine learning, an AI analyst that writes SQL, scenario models, 3D visuals, 12 languages and automated data updates. Everything is free to run.

![Languages](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white) ![SQL](https://img.shields.io/badge/SQL-SQLite-003B57?logo=sqlite&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=black) ![HTML](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white) ![CSS](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white) ![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-YAML-2088FF?logo=githubactions&logoColor=white) ![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-JS-F38020?logo=cloudflare&logoColor=white)

---

## What it answers

| Question | Where on the site |
|---|---|
| What is copper doing today, on LME, COMEX, SHFE and MCX? | Markets → Market dashboard, Prices & exchanges |
| Who produces the world's copper, and where is supply at risk? | Supply chain → Mining & production, Trade intelligence |
| Is there enough copper? | Supply chain → Supply & demand (ICSG balance + simulator) |
| Where does India's copper come from, and how risky is that? | India → Supplier concentration, Risk monitor, Supply globe |
| If copper jumps 20% or the rupee falls, whose margins break? | India → Margin planner (3D factory), Shock simulator, Exposure scores |
| Can a model spot a supply shock before people notice? | Markets → Early-warning models |
| Can I just ask a question? | Insights → Ask CopperChain (AI writes SQL on the real database) |

## Key findings

- **India's copper bill reached $18.4 bn in FY26 (up 30%).** Ore & concentrate is the biggest stage at $5.9 bn.
- **Refined copper is the riskiest stage.** Japan supplies 76.9% of it, giving a concentration score (HHI) of 6,063; anything above 2,500 counts as risky.
- **The Hormuz shock:** India's rod imports from the UAE fell about 97% after the strait closed on 28 Feb 2026. The anomaly model flagged it automatically in April (z = −9.9).
- **Copper in rupees rose 46% in a year.** About 21% of that rise came from the weaker rupee, not the metal.
- **Honest ML result:** the next-month direction models (logistic 57.1%, gradient boosting 55.2%) do *not* beat a simple momentum rule (59.1%) over 203 test months. The site says so.

## Features

**Platform.** 25 pages in 5 menus with a professional homepage:
- a 3D copper-spool hero
- a "crystal of signals" (five burning risks: 3 global, 2 India)
- a market strip, headlines, global supply charts, and an India deep-dive
- dark and warm-light modes
- 12 languages (English, Hindi, Chinese, Japanese, Spanish, French, German, Portuguese, Arabic, Korean, Indonesian, Russian)
- plain-English tooltips for jargon
- Ctrl K search and keyboard navigation

**The five advanced features:**
1. **Shock simulator.** Pick an event (Chile output −10%, Hormuz closes, rupee −5%) and trace it through the supply stages to every company's margin.
2. **Exposure scores.** A copper-risk score per company. It combines copper intensity, an OLS regression of margin changes on rupee copper price changes, and supplier concentration.
3. **Early-warning ML.** An Isolation Forest plus robust z-scores watch 34 supplier series, alongside walk-forward direction models that are compared honestly against baselines.
4. **Ask CopperChain (AI).** A text-to-SQL agent:
   - The model writes SQL; it runs on an in-browser SQLite copy of the database (sql.js / WebAssembly).
   - Every step is shown, and the final query becomes a table and chart.
   - Three modes: Claude (preview), a free server function (public site), or offline answers with built-in SQL.
5. **Data health & pipeline.** Source freshness, quality checks and automated jobs, all visible on the site.

**Margin planner with a 3D factory.** Towers are India's import stages (height = value) and bars are company margins. Drag the sliders and every bar re-sizes.

## Architecture

```
           ┌──────────────── GitHub Actions (free) ────────────────┐
 Mondays   │ fetch_prices.py ─┐                                     │
           │ fetch_comtrade.py├─▶ load_all.py ─▶ data/copperchain.db │──┐
           │ (raw archived)   ┘   (star schema + 9 quality checks)  │  │
           │ export_web_data.py ─▶ web/data/*.json (risks, prices)  │  │
           │ ml_models.py ───────▶ web/data/ml.json                 │  │
 3× daily  │ news_pipeline.py ───▶ web/data/news.json (AI summaries)│  │
           └───────────────────────────────┬────────────────────────┘  │
                                            ▼                           │
  web/src (HTML/CSS/JS) + web/data + DB ─▶ web/build.py ─▶ site/index.html (one file, 3.7 MB)
                                                              │  GitHub Pages
                                                              ▼
                    Visitor's browser: charts, 3D (three.js), SQL engine + database (sql.js)
                                                              │  Ask AI only
                                                              ▼
                    worker/ask-worker.js (Cloudflare, free) ─▶ Groq open model (free)
```

- **Database:** SQLite star schema. 18 tables (facts: monthly trade, prices, company quarters, sector demand; dimensions: date, country, product/HS code, company, sector, source) and 18 analysis views, for example supplier share, HHI, import stage by fiscal year, and UAE rod.
- **Data:** UN Comtrade (36,909 India trade rows, Apr 2018–Aug 2026), World Bank monthly prices (1960–Nov 2026), RBI rupee rates, company filings, USGS, ICSG, Cochilco, and LME daily prices via Westmetall (see [docs/DATA_GUIDE.md](docs/DATA_GUIDE.md)).
- **One-file website:** `web/build.py` embeds the data, the compressed database and the SQL engine, so the site runs on any static host with no backend. The only server is the optional Ask AI function, which holds the API key so it never reaches the browser.

## Languages and tools used

| Language | Used for | Main files |
|---|---|---|
| **Python** | Data download, cleaning, database build, quality checks, web-data export, ML models, news pipeline, site build, tests | `src/`, `scripts/`, `web/build.py`, `tests/` |
| **SQL (SQLite)** | Star schema, 18 analysis views, showcase queries, AI-generated queries | `sql/`, `data/copperchain.db` |
| **JavaScript** | All interactivity: charts (Canvas), 3D (three.js), routing, scenario models, text-to-SQL agent loop, translations, theme | `web/src/*.js` |
| **HTML** | Page shell and components | `web/src/shell.html` |
| **CSS** | Dark/light design system, layouts, responsive rules | `web/src/*.css` |
| **YAML** | GitHub Actions automation (tests, deploy, data refresh, news) | `.github/workflows/` |
| **JavaScript (Cloudflare Workers) + TOML** | Ask AI server function and its config | `worker/` |

**Libraries:** pandas, NumPy, scikit-learn, openpyxl, pytest, three.js, sql.js, D3-geo (map projection).

## Tests

```bash
pip install -r requirements.txt
pytest -q                      # 15 tests: data quality, models, web data, translations
node worker/test-worker.mjs    # 11 tests: Ask AI server security and forwarding
python web/build.py            # builds site/index.html
python tests/check_site.py     # every inline script is valid JavaScript, all parts embedded
```

All four run on every push, before deploying.

## Run it locally

```bash
git clone https://github.com/Shravaanii/copperchain.git
cd copperchain
pip install -r requirements.txt
python web/build.py            # then open site/index.html in a browser
```

Rebuild everything from raw data: `python src/load_all.py && python src/export_web_data.py && python src/ml_models.py && python web/build.py`.

## Honest limits

- **Prices are end-of-day or monthly, never live.** Daily LME prices come via Westmetall and are a dated snapshot until permission is confirmed ([docs/WESTMETALL_EMAIL.md](docs/WESTMETALL_EMAIL.md)).
- **Company coverage is limited.** Company-level models (shock simulator, exposure, planner) cover 11 listed Indian companies, and each company's copper share of costs is an estimate.
- **Weak statistics are reported as such.** The exposure regression has low R², and momentum beats the ML direction models. Both are stated on the site.
- **Offline Ask AI only covers common questions.** It answers common question types; full free-form answers need the server function ([worker/README.md](worker/README.md)).
- **Translations cover the interface.** Menus, headings and explanations are translated; some data notes, news and source names stay in English.

## Repository map

```
.github/workflows/   ci.yml (test + deploy), monthly-refresh.yml, news.yml
data/                copperchain.db, clean/, raw/ (archived downloads), seed/ (hand-built dimensions)
docs/                DATA_GUIDE, FINDINGS, CLEANING_LOG, SETUP_GITHUB, INTERVIEW_PREP, WESTMETALL_EMAIL
scripts/             news_pipeline.py
site/                index.html (built, served by GitHub Pages)
sql/                 schema, views, showcase queries
src/                 fetch_*, load_all, build_db, export_web_data, ml_models, config, rawstore
tests/               pytest suites + check_site.py
web/                 src/ (HTML, CSS, JS), data/ (JSON snapshots), i18n/ (11 languages), vendor/ (sql.js), build.py
worker/              Cloudflare Worker for Ask AI + tests + guide
```

Data sources are credited on every chart. Nothing here is investment advice.
