-- =====================================================================
-- CopperChain India: first 10 queries (SQLite)
-- Run copperchain_schema.sql first, then load data (see the loading plan).
-- Each query lists the module it belongs to and the finding tier it can support.
-- Caution: a fiscal year that is still in progress is partial, so exclude it
-- from year-over-year comparisons or compare like-for-like months only.
-- =====================================================================

-- Helper view used by Q7 and Q8: quarterly margin change vs quarterly copper price change
CREATE VIEW IF NOT EXISTS v_margin_price_deltas AS
WITH m AS (
    SELECT c.company_name, f.fiscal_year, f.fiscal_quarter,
           100.0 * f.ebitda_cr / NULLIF(f.revenue_cr, 0) AS margin_pct
    FROM fact_company_quarterly f
    JOIN dim_company c ON c.company_id = f.company_id
    WHERE f.segment = 'consolidated'
), j AS (
    SELECT m.*, p.avg_inr_t, p.prev_q_avg_inr_t,
           m.margin_pct - LAG(m.margin_pct) OVER (
               PARTITION BY m.company_name ORDER BY m.fiscal_year, m.fiscal_quarter
           ) AS margin_change_pp
    FROM m
    JOIN v_price_quarterly p
      ON p.fiscal_year = m.fiscal_year AND p.fiscal_quarter = m.fiscal_quarter
)
SELECT company_name, fiscal_year, fiscal_quarter,
       ROUND(margin_pct, 2)        AS margin_pct,
       ROUND(margin_change_pp, 2)  AS margin_change_pp,
       ROUND(100.0 * (avg_inr_t - prev_q_avg_inr_t) / NULLIF(prev_q_avg_inr_t, 0), 2) AS price_change_pct
FROM j;

-- ---------------------------------------------------------------------
-- MODULE 1: DEMAND MAP (Observed)
-- ---------------------------------------------------------------------
-- Q1. Sector share of copper demand, latest year (flag estimated rows)
SELECT s.sector_name, f.demand_kt, f.share_pct, f.yoy_growth_pct, f.is_estimated
FROM fact_sector_demand_annual f
JOIN dim_sector s ON s.sector_id = f.sector_id
WHERE f.fiscal_year = (SELECT MAX(fiscal_year) FROM fact_sector_demand_annual)
  AND s.sector_name <> 'Total'
ORDER BY f.demand_kt DESC;

-- Q2. Contribution of each sector to total demand growth, by year
WITH d AS (
    SELECT sector_id, fiscal_year, demand_kt,
           LAG(demand_kt) OVER (PARTITION BY sector_id ORDER BY fiscal_year) AS prev_kt
    FROM fact_sector_demand_annual
), total_change AS (
    SELECT d.fiscal_year, d.demand_kt - d.prev_kt AS total_change_kt
    FROM d
    JOIN dim_sector s ON s.sector_id = d.sector_id
    WHERE s.sector_name = 'Total' AND d.prev_kt IS NOT NULL
)
SELECT s.sector_name, d.fiscal_year,
       ROUND(d.demand_kt - d.prev_kt, 1) AS change_kt,
       ROUND(100.0 * (d.demand_kt - d.prev_kt) / t.total_change_kt, 1) AS contribution_pct
FROM d
JOIN dim_sector s ON s.sector_id = d.sector_id
JOIN total_change t ON t.fiscal_year = d.fiscal_year
WHERE d.prev_kt IS NOT NULL AND s.sector_name <> 'Total'
ORDER BY d.fiscal_year DESC, contribution_pct DESC;

-- ---------------------------------------------------------------------
-- MODULE 2: SUPPLY DEPENDENCE (Observed)
-- ---------------------------------------------------------------------
-- Q3. Import mix by chain stage per fiscal year, with year-over-year change
WITH fy AS (
    SELECT d.fiscal_year, p.chain_stage, SUM(t.value_usd_mn) AS v
    FROM fact_trade_monthly t
    JOIN dim_date d    ON d.month_date = t.month_date
    JOIN dim_product p ON p.hs_code = t.hs_code
    WHERE t.flow = 'import'
    GROUP BY d.fiscal_year, p.chain_stage
)
SELECT fiscal_year, chain_stage, ROUND(v, 1) AS value_usd_mn,
       ROUND(100.0 * v / SUM(v) OVER (PARTITION BY fiscal_year), 2) AS share_pct,
       ROUND(100.0 * (v - LAG(v) OVER (PARTITION BY chain_stage ORDER BY fiscal_year))
             / NULLIF(LAG(v) OVER (PARTITION BY chain_stage ORDER BY fiscal_year), 0), 1) AS yoy_pct
FROM fy
ORDER BY fiscal_year, chain_stage;

-- Q4. Top 5 supplier countries of refined copper (HS 7403) per fiscal year
WITH c AS (
    SELECT d.fiscal_year, co.country_name, SUM(t.value_usd_mn) AS v
    FROM fact_trade_monthly t
    JOIN dim_date d     ON d.month_date = t.month_date
    JOIN dim_product p  ON p.hs_code = t.hs_code
    JOIN dim_country co ON co.country_id = t.country_id
    WHERE t.flow = 'import' AND p.hs_group = '7403'
    GROUP BY d.fiscal_year, co.country_name
), r AS (
    SELECT fiscal_year, country_name, v,
           RANK() OVER (PARTITION BY fiscal_year ORDER BY v DESC) AS rk,
           100.0 * v / SUM(v) OVER (PARTITION BY fiscal_year)     AS share_pct
    FROM c
)
SELECT fiscal_year, rk, country_name, ROUND(v, 1) AS value_usd_mn, ROUND(share_pct, 1) AS share_pct
FROM r
WHERE rk <= 5
ORDER BY fiscal_year, rk;

-- Q5. Supplier concentration (HHI) trend by product group, with year-over-year change
SELECT fiscal_year, hs_group, hhi,
       hhi - LAG(hhi) OVER (PARTITION BY hs_group ORDER BY fiscal_year) AS hhi_change
FROM v_supplier_hhi
ORDER BY hs_group, fiscal_year;

-- Q6. Rolling 3-month average of refined-copper import value
WITH m AS (
    SELECT t.month_date, SUM(t.value_usd_mn) AS v
    FROM fact_trade_monthly t
    JOIN dim_product p ON p.hs_code = t.hs_code
    WHERE t.flow = 'import' AND p.chain_stage = 'refined'
    GROUP BY t.month_date
)
SELECT month_date, ROUND(v, 1) AS value_usd_mn,
       ROUND(AVG(v) OVER (ORDER BY month_date ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 1) AS rolling_3m_avg
FROM m
ORDER BY month_date;

-- ---------------------------------------------------------------------
-- MODULE 4: MARGIN EXPOSURE (Derived; depends on assumption A03)
-- ---------------------------------------------------------------------
-- Q7. Quarterly margin change next to copper price change, per company
SELECT * FROM v_margin_price_deltas
ORDER BY company_name, fiscal_year, fiscal_quarter;

-- Q8. Price sensitivity: percentage-point change in margin per 1% change in price
--     (regression slope; association, not proof of causation; needs >= 6 quarters)
WITH d AS (
    SELECT company_name, price_change_pct AS x, margin_change_pp AS y
    FROM v_margin_price_deltas
    WHERE price_change_pct IS NOT NULL AND margin_change_pp IS NOT NULL
)
SELECT company_name, COUNT(*) AS n_quarters,
       ROUND((COUNT(*) * SUM(x * y) - SUM(x) * SUM(y))
             / NULLIF(COUNT(*) * SUM(x * x) - SUM(x) * SUM(x), 0), 3) AS margin_pp_per_1pct_price
FROM d
GROUP BY company_name
HAVING COUNT(*) >= 6
ORDER BY margin_pp_per_1pct_price;

-- Q9. Revenue growth vs copper price growth, same quarter year over year.
--     Screening metric only: a large positive gap suggests growth beyond price effects,
--     a negative gap suggests growth that is mostly price. It is not a volume measure.
WITH r AS (
    SELECT c.company_name, f.fiscal_year, f.fiscal_quarter, f.revenue_cr
    FROM fact_company_quarterly f
    JOIN dim_company c ON c.company_id = f.company_id
    WHERE f.segment = 'consolidated'
), rev AS (
    SELECT cur.company_name, cur.fiscal_year, cur.fiscal_quarter,
           100.0 * (cur.revenue_cr - prev.revenue_cr) / NULLIF(prev.revenue_cr, 0) AS rev_growth_pct
    FROM r cur
    JOIN r prev ON prev.company_name = cur.company_name
               AND prev.fiscal_quarter = cur.fiscal_quarter
               AND prev.fiscal_year = cur.fiscal_year - 1
), pr AS (
    SELECT cur.fiscal_year, cur.fiscal_quarter,
           100.0 * (cur.avg_inr_t - prev.avg_inr_t) / NULLIF(prev.avg_inr_t, 0) AS price_growth_pct
    FROM v_price_quarterly cur
    JOIN v_price_quarterly prev ON prev.fiscal_quarter = cur.fiscal_quarter
                               AND prev.fiscal_year = cur.fiscal_year - 1
)
SELECT rev.company_name, rev.fiscal_year, rev.fiscal_quarter,
       ROUND(rev.rev_growth_pct, 1)                       AS rev_growth_pct,
       ROUND(pr.price_growth_pct, 1)                      AS price_growth_pct,
       ROUND(rev.rev_growth_pct - pr.price_growth_pct, 1) AS gap_pp
FROM rev
JOIN pr ON pr.fiscal_year = rev.fiscal_year AND pr.fiscal_quarter = rev.fiscal_quarter
ORDER BY rev.company_name, rev.fiscal_year, rev.fiscal_quarter;

-- ---------------------------------------------------------------------
-- MODULE 5: SCENARIOS (Scenario tier; depends on A04 and A05)
-- ---------------------------------------------------------------------
-- Q10. Data centre copper scenarios as a share of annual demand
SELECT * FROM v_dc_scenario ORDER BY implied_total_tonnes;
