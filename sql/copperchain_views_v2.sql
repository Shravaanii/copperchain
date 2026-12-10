-- =====================================================================
-- CopperChain India: extra views (run automatically by src/load_all.py)
-- =====================================================================

-- Trade values converted to INR crore inside a view (raw facts stay in USD, as published)
-- 1 crore = 10,000,000, so INR crore = USD mn * 1,000,000 * usd_inr / 10,000,000 = USD mn * usd_inr / 10
CREATE VIEW IF NOT EXISTS v_trade_inr AS
SELECT t.month_date, t.hs_code, t.country_id, t.flow, t.value_usd_mn,
       p.usd_inr,
       ROUND(t.value_usd_mn * p.usd_inr / 10.0, 2) AS value_inr_cr,
       t.is_final
FROM fact_trade_monthly t
LEFT JOIN fact_price_monthly p ON p.month_date = t.month_date;

-- Imports allocated to sectors through bridge_hs_sector weights (Derived tier; depends on A01)
CREATE VIEW IF NOT EXISTS v_import_by_sector_fy AS
SELECT d.fiscal_year, s.sector_name,
       ROUND(SUM(t.value_usd_mn * b.weight), 1) AS allocated_import_usd_mn
FROM fact_trade_monthly t
JOIN dim_date d         ON d.month_date = t.month_date
JOIN bridge_hs_sector b ON b.hs_code = t.hs_code
JOIN dim_sector s       ON s.sector_id = b.sector_id
WHERE t.flow = 'import'
GROUP BY d.fiscal_year, s.sector_name;

-- Implied unit value (USD per tonne) of imports by stage: compare with the LME price
CREATE VIEW IF NOT EXISTS v_import_unit_value AS
SELECT t.month_date, p.chain_stage,
       SUM(t.value_usd_mn) AS value_usd_mn,
       SUM(t.quantity) / 1000.0 AS tonnes,
       ROUND(1e6 * SUM(t.value_usd_mn) / NULLIF(SUM(t.quantity) / 1000.0, 0), 0) AS usd_per_tonne,
       pr.copper_usd_t AS lme_proxy_usd_t
FROM fact_trade_monthly t
JOIN dim_product p ON p.hs_code = t.hs_code
LEFT JOIN fact_price_monthly pr ON pr.month_date = t.month_date
WHERE t.flow = 'import' AND t.quantity_unit LIKE 'kg%'
GROUP BY t.month_date, p.chain_stage;

-- Net imports (imports minus exports) by HS code and fiscal year
CREATE VIEW IF NOT EXISTS v_net_trade_fy AS
SELECT d.fiscal_year, t.hs_code,
       ROUND(SUM(CASE WHEN t.flow = 'import' THEN t.value_usd_mn ELSE 0 END), 1) AS import_usd_mn,
       ROUND(SUM(CASE WHEN t.flow = 'export' THEN t.value_usd_mn ELSE 0 END), 1) AS export_usd_mn,
       ROUND(SUM(CASE WHEN t.flow = 'import' THEN t.value_usd_mn ELSE -t.value_usd_mn END), 1) AS net_import_usd_mn
FROM fact_trade_monthly t
JOIN dim_date d ON d.month_date = t.month_date
GROUP BY d.fiscal_year, t.hs_code;
