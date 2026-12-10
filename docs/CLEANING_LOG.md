# Cleaning log
Every step taken between source and database. Add a row whenever you change, derive or override anything.

| Date | File or table | Step | Reason |
|---|---|---|---|
| 2026-11-25 | dim_sector | Renamed 'Consumer Durables' to 'Consumer Goods', 'Automotive & EV' to 'Transportation', 'Other / Unallocated' to 'Diverse' | Match ICA India's six demand categories so shares sum to 100% |
| 2026-11-25 | dim_sector | 'Renewable Energy' kept, but with no demand rows | ICA counts renewables inside Infrastructure; the sector is used only for MNRE metrics |
| 2026-11-25 | sector_demand_annual (FY23, FY24) | Sector kt read from the ICA FY24 infographic; mapping checked against the printed growth % and the 43% B&C+Infra statement | Chart text extracts out of order (assumption A07) |
| 2026-11-25 | sector_demand_annual (FY25) | Sector kt estimated = FY24 x (1 + ICA growth); Industrial and Diverse split the remainder in FY24 proportion | ICA's FY25 release gives growth rates only (A06); replace with report values when available |
| 2026-11-25 | fact_sector_demand_annual | share_pct and yoy_growth_pct computed by load_all.py from demand_kt | Avoids typing derived numbers by hand |
| 2026-11-25 | dim_product | HS codes stored at 4-digit level | UN Comtrade publishes HS 2/4/6-digit; 8-digit ITC-HS lines exist only on TradeStat |
| 2026-11-25 | fact_trade_monthly | Source switched from TradeStat Excel downloads to the UN Comtrade API (India-reported, DGCI&S origin) | Same underlying data, scriptable and rebuildable |
| 2026-11-25 | fact_trade_monthly | Partner 'World' (code 0) excluded from the fact table and stored in ref_trade_world_total | Avoid double counting; used for QA check Q8 |
| 2026-11-25 | fact_trade_monthly | value_usd_mn = primaryValue / 1e6; quantity = netWgt in kg; value_inr_cr left NULL (see v_trade_inr) | Keep values as published; convert only in views |
| 2026-11-25 | fact_trade_monthly | is_final = 0 for the latest 12 months loaded | Recent months get revised (A08) |
| 2026-11-25 | usd_inr_monthly.csv | India rows taken from github.com/datasets/exchange-rates (FRED EXINUS monthly average) | Documented, scriptable FX source |
| 2026-11-25 | assumptions A05 | Intensity changed from 10/27/66 to 12/27/40 t per MW | Every value now has a source (WEF, BHP, SMM) |
| 2026-11-27 | company_quarterly.csv | 143 company-quarters (11 companies x 13 quarters) taken from Screener.in quarterly tables; every row passed two arithmetic checks (Sales - Expenses = Operating Profit; OP + Other income - Interest - Depreciation = PBT, within Rs 3 cr rounding) | Faster than manual filing entry; Screener compiles from the same BSE filings |
| 2026-11-27 | company_quarterly.csv | Hindalco, Hindustan Copper and Precision Wires loaded as standalone; others consolidated (segment column says which) | Hindalco consolidated is mostly Novelis (overseas aluminium) |
| 2026-11-27 | company_quarterly.csv | raw_material_cr left empty | Not in Screener's quarterly table; margin analysis uses EBITDA margin |
| 2026-12-03 | fact_trade_monthly | 265 Comtrade files loaded: 128 from the free preview API (ore, early anode), 137 with a free subscription key. Exports of 7411 and 7413, and 7409 exports after Mar 2023, did not download before the daily limit; left out | Not used in any finding; listed on the site's Limits panel |
| 2026-12-03 | QA check Q9 | Now flags gaps only for flows traded in at least 90% of months | Ore and anode exports are sporadic: an empty month means nothing was shipped, not missing data |
| 2026-12-03 | fact_price_monthly | Added aluminium_usd_t from the same World Bank file | Needed for the copper-vs-aluminium calculator |
| 2026-12-03 | fact_price_monthly | Nov 2026 has a copper price but no USD/INR yet; rupee figures stop at Oct 2026 | The FRED mirror publishes with a lag; no value is guessed |
