-- =====================================================================
-- CopperChain India: analysis views used by the website (run by src/load_all.py)
-- Each view answers one question. Read the comment above it first.
-- =====================================================================

-- Copper price each month, in dollars and in rupees, with the change from a year earlier.
-- LAG(…, 12) looks 12 rows back inside the ordered list, so it compares each month with the same month last year.
CREATE VIEW IF NOT EXISTS v_price_monthly AS
SELECT month_date,
       copper_usd_t,
       usd_inr,
       ROUND(copper_usd_t * usd_inr / 100000.0, 2) AS copper_lakh_inr_t,
       ROUND(100.0 * (copper_usd_t / LAG(copper_usd_t, 12) OVER (ORDER BY month_date) - 1), 1) AS usd_yoy_pct,
       ROUND(100.0 * (copper_usd_t * usd_inr / (LAG(copper_usd_t, 12) OVER (ORDER BY month_date)
                                                * LAG(usd_inr, 12) OVER (ORDER BY month_date)) - 1), 1) AS inr_yoy_pct
FROM fact_price_monthly;

-- How many months of trade data each fiscal year has (FY = April to March; the latest year is still running).
CREATE VIEW IF NOT EXISTS v_trade_months_fy AS
SELECT d.fiscal_year, COUNT(DISTINCT t.month_date) AS months_loaded
FROM fact_trade_monthly t JOIN dim_date d USING (month_date)
GROUP BY d.fiscal_year;

-- What India imports at each stage of the chain (ore → anode → refined → scrap → semi-finished), per fiscal year.
-- Tonnes are the physical weight shipped (ore concentrate is only about a quarter copper).
CREATE VIEW IF NOT EXISTS v_import_stage_fy AS
SELECT d.fiscal_year, p.chain_stage,
       ROUND(SUM(t.value_usd_mn), 1)       AS value_usd_mn,
       ROUND(SUM(t.quantity) / 1e6, 1)     AS kilotonnes,
       m.months_loaded
FROM fact_trade_monthly t
JOIN dim_date d    USING (month_date)
JOIN dim_product p USING (hs_code)
JOIN v_trade_months_fy m ON m.fiscal_year = d.fiscal_year
WHERE t.flow = 'import'
GROUP BY d.fiscal_year, p.chain_stage;

-- Each supplier country's share of India's imports, by stage and fiscal year.
-- The window function SUM() OVER (PARTITION BY …) adds up all countries in the same stage and year,
-- so every row can be divided by its own total without a second query.
CREATE VIEW IF NOT EXISTS v_supplier_share_fy AS
WITH s AS (
  SELECT d.fiscal_year, p.chain_stage, c.country_name, SUM(t.value_usd_mn) AS usd
  FROM fact_trade_monthly t
  JOIN dim_date d    USING (month_date)
  JOIN dim_product p USING (hs_code)
  JOIN dim_country c USING (country_id)
  WHERE t.flow = 'import'
  GROUP BY 1, 2, 3)
SELECT fiscal_year, chain_stage, country_name,
       ROUND(usd, 1) AS value_usd_mn,
       ROUND(100.0 * usd / SUM(usd) OVER (PARTITION BY fiscal_year, chain_stage), 2) AS share_pct,
       RANK() OVER (PARTITION BY fiscal_year, chain_stage ORDER BY usd DESC) AS supplier_rank
FROM s;

-- How concentrated supply is: HHI = the sum of squared percentage shares (0 to 10,000).
-- Rule of thumb (US competition guidelines): under 1,500 = spread out, 1,500–2,500 = moderate, over 2,500 = concentrated.
CREATE VIEW IF NOT EXISTS v_supplier_hhi_fy AS
SELECT fiscal_year, chain_stage,
       ROUND(SUM(share_pct * share_pct)) AS hhi,
       MAX(CASE WHEN supplier_rank = 1 THEN country_name END) AS top_supplier,
       MAX(CASE WHEN supplier_rank = 1 THEN share_pct END)    AS top_share_pct,
       ROUND(SUM(CASE WHEN supplier_rank <= 3 THEN share_pct ELSE 0 END), 1) AS top3_share_pct,
       COUNT(*) AS supplier_countries
FROM v_supplier_share_fy
GROUP BY fiscal_year, chain_stage;

-- Copper wire rod (HS 7408) imports each month: from the UAE versus everyone else.
-- Used for the "duty went to zero" case study. Tonnes, not dollars, so price changes don't blur the picture.
CREATE VIEW IF NOT EXISTS v_rod_uae_monthly AS
SELECT t.month_date,
       ROUND(SUM(CASE WHEN c.country_name = 'United Arab Emirates' THEN t.quantity ELSE 0 END) / 1e6, 2) AS uae_kt,
       ROUND(SUM(CASE WHEN c.country_name <> 'United Arab Emirates' THEN t.quantity ELSE 0 END) / 1e6, 2) AS others_kt
FROM fact_trade_monthly t JOIN dim_country c USING (country_id)
WHERE t.flow = 'import' AND t.hs_code = '7408'
GROUP BY t.month_date;

-- Copper scrap (HS 7404): tonnes and value by fiscal year, imports and exports.
CREATE VIEW IF NOT EXISTS v_scrap_fy AS
SELECT d.fiscal_year,
       ROUND(SUM(CASE WHEN flow = 'import' THEN quantity END) / 1e6, 1)     AS import_kt,
       ROUND(SUM(CASE WHEN flow = 'import' THEN value_usd_mn END), 1)       AS import_usd_mn,
       ROUND(SUM(CASE WHEN flow = 'export' THEN quantity END) / 1e6, 1)     AS export_kt,
       m.months_loaded
FROM fact_trade_monthly t JOIN dim_date d USING (month_date)
JOIN v_trade_months_fy m ON m.fiscal_year = d.fiscal_year
WHERE t.hs_code = '7404'
GROUP BY d.fiscal_year;

-- Company results next to the copper price of the same quarter.
-- EBITDA margin = operating profit ÷ revenue. Year-on-year uses LAG(…, 4): four quarters back.
CREATE VIEW IF NOT EXISTS v_company_quarter AS
WITH price_q AS (
  SELECT d.fiscal_year, d.fiscal_quarter, AVG(p.copper_usd_t * p.usd_inr) / 100000.0 AS copper_lakh_inr_t
  FROM fact_price_monthly p JOIN dim_date d USING (month_date)
  WHERE p.usd_inr IS NOT NULL
  GROUP BY 1, 2)
SELECT c.company_name, c.ticker, c.chain_stage, q.fiscal_year, q.fiscal_quarter,
       q.revenue_cr, q.ebitda_cr, q.pat_cr,
       ROUND(100.0 * q.ebitda_cr / q.revenue_cr, 1) AS ebitda_margin_pct,
       ROUND(pq.copper_lakh_inr_t, 2) AS copper_lakh_inr_t,
       ROUND(100.0 * (q.revenue_cr / LAG(q.revenue_cr, 4) OVER w - 1), 1) AS revenue_yoy_pct,
       ROUND(100.0 * (pq.copper_lakh_inr_t / LAG(pq.copper_lakh_inr_t, 4) OVER w - 1), 1) AS copper_yoy_pct
FROM fact_company_quarterly q
JOIN dim_company c USING (company_id)
LEFT JOIN price_q pq ON pq.fiscal_year = q.fiscal_year AND pq.fiscal_quarter = q.fiscal_quarter
WINDOW w AS (PARTITION BY q.company_id ORDER BY q.fiscal_year, q.fiscal_quarter);

-- What India actually paid per tonne of imported refined copper, next to the world price.
-- If the two lines track each other, the trade data and the price data agree (a data check).
CREATE VIEW IF NOT EXISTS v_cathode_check AS
SELECT t.month_date,
       ROUND(1e6 * SUM(t.value_usd_mn) / (SUM(t.quantity) / 1000.0)) AS india_paid_usd_t,
       p.copper_usd_t AS world_usd_t
FROM fact_trade_monthly t JOIN fact_price_monthly p USING (month_date)
WHERE t.flow = 'import' AND t.hs_code = '7403' AND t.quantity > 0
GROUP BY t.month_date;
