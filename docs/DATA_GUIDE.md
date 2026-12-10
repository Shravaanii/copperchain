# CopperChain India: data guide

Where every table's data comes from, what is already done, and exact steps for the rest.

| # | Dataset | Status in this zip | How it gets filled |
|---|---|---|---|
| 1 | Reference tables (sources, sectors, HS codes, companies, mappings, assumptions) | **Done** | `data/seed/*.csv` |
| 2 | Trade, monthly, by country (`fact_trade_monthly`) | Script ready | `python src/fetch_comtrade.py` (automatic) |
| 3 | Copper price (`fact_price_monthly`) | Script ready | `python src/fetch_prices.py` (automatic) |
| 3b | USD/INR monthly | **Done** (Apr 1973 to Oct 2026) | `data/raw/price/usd_inr_monthly.csv` |
| 4 | Sector demand (`fact_sector_demand_annual`) | **Done** for FY21-FY25; FY25 sectors are estimates | `data/seed/sector_demand_annual.csv` |
| 5 | Company quarterly results | **Done** (11 companies x 13 quarters, Sep 2023 to Sep 2026) | `data/raw/company/company_quarterly.csv` (from Screener.in, arithmetic-checked) |
| 6 | Sector metrics (RE capacity, EV registrations) | Template ready | Manual, from MNRE and Vahan (Step 6) |
| 7 | Data centre capacity and scenarios | **Done** | `data/seed/dc_capacity.csv`, `dc_scenario.csv` |

After any step, run:
```
python src/load_all.py        # rebuilds the database and runs 9 QA checks
python src/check_downloads.py # shows what is still missing
```

---

## Step 0: set up (once)

1. Install Python 3.10 or newer. On Windows, tick "Add Python to PATH" during install.
2. Open a terminal in the `copperchain` folder:
   - Windows: open the folder in File Explorer, click the address bar, type `powershell`, press Enter.
   - Mac: right-click the folder in Finder > New Terminal at Folder.
3. (Recommended) create a virtual environment:
   ```
   python -m venv .venv
   .venv\Scripts\activate          # Windows
   source .venv/bin/activate       # Mac/Linux
   ```
4. `pip install -r requirements.txt`
5. Test: `python src/load_all.py`. You should see `0 QA check(s) need attention`, with messages that trade and price files are missing.

---

## Step 2: trade data (automatic)

**What it is:** India's own customs data (compiled by DGCI&S), as reported to UN Comtrade. Monthly, by partner country, for 9 HS codes, imports and exports, from April 2018 onward.

**Why Comtrade and not the TradeStat portal:** it's the same underlying DGCI&S data, but Comtrade has an API, so a script can download it. That keeps the project rebuildable instead of depending on ~200 hand-downloaded Excel files.

1. Run:
   ```
   python src/fetch_comtrade.py
   ```
2. It makes about 600-800 requests with a 1.5-second pause between them, so expect **20-40 minutes**. Each response is saved untouched in `data/raw/trade/comtrade/`, for example `import_7403_202401-202403.json`.
3. If it stops (Wi-Fi drop, laptop sleep, Ctrl+C), **run the same command again**. Files already downloaded are skipped.
4. `HTTP 429` messages mean "slow down". The script waits and retries by itself.
5. Months not yet published (usually the last 2-4) print `no data yet ... will retry next run`. That's normal.
6. Once a month, refresh the recent months, because they get revised:
   ```
   python src/fetch_comtrade.py --refresh-recent 6
   ```
7. Run `python src/load_all.py`. Check the `[trade]` line and QA checks Q8 (partner rows add up to the World total) and Q9 (no missing months).

**Optional, for higher limits:** create a free account at https://comtradeplus.un.org, go to My Account > API subscriptions, subscribe to "comtrade - v1" (free tier), and copy the primary key. Then:
```
$env:COMTRADE_KEY="paste-key-here"; python src/fetch_comtrade.py     # Windows PowerShell
COMTRADE_KEY=paste-key-here python src/fetch_comtrade.py             # Mac/Linux
```

**Units as loaded:** `value_usd_mn` = Comtrade `primaryValue` / 1,000,000 (imports CIF, exports FOB). `quantity` = net weight in **kg**. `value_inr_cr` is left empty; use the view `v_trade_inr`, which converts with the monthly USD/INR.

**Limits to write in your README:**
- These are HS 4-digit totals. 7403 mixes refined cathode with alloys.
- Trade totals include re-imports and re-exports.
- The latest 12 months are flagged `is_final = 0` (assumption A08).
- HS 8544 (insulated cable) is excluded on purpose, because it isn't copper-specific.

**Cross-check (optional, good for the write-up):** on https://tradestat.commerce.gov.in, open Export/Import Data Bank > Import > Commodity-wise, choose HS 7403 and a full year. Compare the total with `SELECT SUM(value_usd_mn) FROM fact_trade_monthly t JOIN dim_date d USING(month_date) WHERE hs_code='7403' AND flow='import' AND fiscal_year=2025`. A gap of a few percent is normal (revisions and exchange-rate timing). Note it in `CLEANING_LOG.md`.

---

## Step 3: copper price (automatic)

1. Run `python src/fetch_prices.py`.
2. If the World Bank download fails (the link sometimes moves):
   1. Go to https://www.worldbank.org/en/research/commodity-markets
   2. Find the **Historical data** or Pink Sheet data section and click **Monthly prices** (an Excel file named like `CMO-Historical-Data-Monthly.xlsx`).
   3. Save it as `data/raw/price/CMO-Historical-Data-Monthly.xlsx`. Don't open and re-save it in Excel, so it stays the raw file.
3. Run `python src/load_all.py`. The `[price]` line should show months from 2018-04 to the latest month.

The loader reads the sheet `Monthly Prices`, finds the column whose header starts with "Copper" (USD per metric tonne, LME grade A cathode), and matches it to the USD/INR series.

---

## Step 4: sector demand (done, verify one thing)

These rows are already in `data/seed/sector_demand_annual.csv`:
- **Totals FY21-FY25:** 978 / 1,311 / 1,522 / 1,718 / 1,878 kt (ICA India).
- **FY23 and FY24 by sector:** read from the ICA FY24 infographic. The chart's text layout is garbled, so the mapping was checked two ways. First, each FY23→FY24 pair matches the growth % printed next to that sector (Building 361→416 = +15%; Transportation 158→183 = +16%; Diverse 276→299 = +8%; and so on). Second, Building + Infrastructure = 42.7%, matching ICA's "43%" statement (assumption A07, Medium confidence).
- **FY25 by sector:** ICA's press release gives only growth rates, so these are **estimates** (`is_estimated = 1`, assumption A06).

**To upgrade FY25 to Observed:**
1. Open https://copperindia.org, then Resources / Publications. Find the FY2025 copper demand report (the October 2025 newsletter links "Download the Complete Report").
2. Find the sector chart or table and read the six sector kt values.
3. In `sector_demand_annual.csv`, overwrite the six FY25 sector rows: new `demand_kt`, `is_estimated` = 0, `assumption_id` empty, `source_id` = 11.
4. While you have the PDF open, check the FY24 values against it too. ICA sometimes restates the previous year; if it did, store the restated value and log it.
5. Run `load_all.py`. QA check Q2 confirms the shares still sum to ~100%.

---

## Step 5: company quarterly results (DONE; instructions kept for adding more quarters or companies)

**File:** `data/raw/company/company_quarterly.csv`, one row per company per quarter.

| column | what to enter |
|---|---|
| ticker | NSE symbol exactly as in `data/seed/dim_company.csv` (e.g. `POLYCAB`) |
| fiscal_year | the year the FY **ends** in. Oct-Dec 2024 is FY2025 |
| fiscal_quarter | 1 = Apr-Jun, 2 = Jul-Sep, 3 = Oct-Dec, 4 = Jan-Mar |
| segment | `consolidated` (or `copper` for Hindalco's copper segment rows) |
| revenue_cr | **Revenue from operations** (not "Total income"), INR crore |
| raw_material_cr | Cost of materials consumed **+** Purchases of stock-in-trade **+** Changes in inventories (keep the sign; a negative change reduces the total) |
| ebitda_cr | Revenue from operations − (raw_material_cr + Employee benefits expense + Other expenses). Excludes other income |
| pat_cr | Net profit after tax (attributable to owners if shown) |
| volume, volume_unit | only if the company discloses it (e.g. Hindalco copper sales in KT, from the investor presentation) |
| source_url | link to the exact PDF you read |

Use this **same definition for every company**. That is what makes the margin comparison valid.

**Where to get the numbers (BSE):**
1. Go to https://www.bseindia.com and type the company name in the search box at the top. Open the company page.
2. Open **Financials > Results** (or Corp Information > Financial Results). You'll see a list of quarters.
3. Pick a quarter, and choose **Consolidated** where both are shown.
4. The results table has "3 months ended" columns. Each filing shows the current quarter, the previous quarter and the same quarter last year. That means one filing gives you three quarters, which is a good way to check your entries.
5. Copy the lines in the table above. Units are usually ₹ crore; if a filing is in ₹ lakh, divide by 100. Note it in `CLEANING_LOG.md`.

**Which quarters:** FY2022 Q1 (Apr-Jun 2021) to the latest published quarter. Q8 (price sensitivity) needs at least 7 consecutive quarters per company.

**Priority order:** Polycab, KEI, Hindalco (consolidated **and** copper segment), Voltas, Havells. Then the rest.
- Hindalco's copper segment: in the filing's "Segment information", take the Copper revenue row. Segment filings give EBIT, not EBITDA. Take copper EBITDA and volumes from the quarterly investor presentation on hindalco.com and write that in `notes`.
- RR Kabel listed in September 2023, so its data starts in FY2024.

Tip: enter 2 quarters, run `load_all.py`, and confirm QA check Q5 passes before typing the rest.

---

## Step 6: sector metrics (manual)

**File:** `data/raw/sector_metrics/sector_metrics.csv` (long format). `sector_name` must match `dim_sector`, and `month_date` is the first day of the month.

### 6a. Renewable capacity (MNRE)
1. Go to https://mnre.gov.in, then Physical Progress. This page shows **cumulative** installed capacity as of a month-end.
2. Past months are in the archive (monthly PDFs or "Physical Progress" reports). For each month-end from Apr 2018, record solar and wind cumulative MW.
3. Enter rows like:
   ```
   Renewable Energy,2025-03-01,solar_capacity_cumulative_mw,<number>,MW,4,MNRE report as of 31-Mar-2025
   Renewable Energy,2025-03-01,wind_capacity_cumulative_mw,<number>,MW,4,MNRE report as of 31-Mar-2025
   ```
4. `load_all.py` automatically creates `solar_capacity_added_mw` and `wind_capacity_added_mw` by differencing month to month.
5. Shortcut if time is short: use only March (fiscal year-end) values. That gives you annual additions.

### 6b. EV registrations (Vahan)
1. Go to https://vahan.parivahan.gov.in/vahan4dashboard/ and open the reports / dashboard view.
2. Set the row (Y-axis) to **Fuel**, the column (X-axis) to **Month Wise**, and pick the calendar year. Leave the state as All India. Refresh, then download the Excel. Save the file untouched in `data/raw/sector_metrics/`, e.g. `vahan_fuel_2025.xlsx`.
3. For each month, enter two rows: total registrations, and electric registrations (the "ELECTRIC(BOV)" fuel row):
   ```
   Transportation,2025-01-01,registrations_total,<number>,vehicles,5,Vahan fuel x month
   Transportation,2025-01-01,registrations_ev,<number>,vehicles,5,Vahan fuel x month
   ```
4. Stick with Vahan for every month. FADA numbers differ slightly, and mixing the two breaks comparisons.

---

## Step 7: data centre (done)

`dc_capacity.csv` keeps each publisher's figure separately: JLL (end-2024, 1,030 MW IT), CBRE (Sep-2025, ~1,530 MW), Savills (end-2025, 1,520 MW IT), Knight Frank (1.6 GW, 322 MW under construction, >8 GW planned), and CBRE (end-2025, >1,700 MW). The spread itself is a finding: definitions differ (IT load vs total power).

Scenarios (5 years) use A04 (capacity: 1,500 / 2,500 / 5,000 MW) × A05 (intensity: 12 / 27 / 40 t per MW). The base case is ~13,500 t a year, about 0.7% of FY25 demand. The Knight Frank row's "as of" date needs checking in the PDF; it is set to 2025-12-31.

Note: A05 was changed from the original 10 / 27 / 66 to sourced values. 12 = WEF's facility-only figure, 27 = the Microsoft Chicago study (BHP), 40 = top of the 20-40 t/MW range for AI sites (SMM).

---

## Changing a judgment call

Every judgment lives in a seed CSV, so you edit the CSV and rerun `load_all.py`:
- HS-to-sector weights: `bridge_hs_sector.csv`. QA check Q6 makes sure each code's weights sum to 1.
- Company-to-sector weights: `bridge_sector_company.csv`.
- Scenario values: `assumptions.csv` and `dc_scenario.csv`.
