-- =====================================================================
-- CopperChain India: schema (SQLite)
-- Demand, imports and margins across India's copper value chain
-- Conventions
--   * Fiscal year stored as the year it ends in (FY27 = 2027, Apr 2026 - Mar 2027)
--   * Money in INR crore unless a column name says otherwise
--   * Every fact row points to dim_source; every estimate points to assumptions
--   * Findings are tagged High / Medium / Low confidence in finding_register
-- =====================================================================
PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------
-- 1. Reference and dimension tables
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dim_source (
    source_id      INTEGER PRIMARY KEY,
    name           TEXT NOT NULL,            -- e.g. 'ICA India annual demand report'
    publisher      TEXT,
    url            TEXT,
    accessed_date  TEXT,                     -- ISO date you downloaded it
    notes          TEXT
);

CREATE TABLE IF NOT EXISTS dim_date (
    month_date     TEXT PRIMARY KEY,         -- first day of month, ISO 'YYYY-MM-01'
    cal_year       INTEGER NOT NULL,
    cal_month      INTEGER NOT NULL,
    fiscal_year    INTEGER NOT NULL,         -- FY ends in this year
    fiscal_quarter INTEGER NOT NULL CHECK (fiscal_quarter BETWEEN 1 AND 4)
);

CREATE TABLE IF NOT EXISTS dim_sector (
    sector_id      INTEGER PRIMARY KEY,
    sector_name    TEXT NOT NULL UNIQUE,     -- align names with ICA India categories
    in_scope       INTEGER NOT NULL DEFAULT 0 CHECK (in_scope IN (0,1)),
    notes          TEXT
);

CREATE TABLE IF NOT EXISTS dim_company (
    company_id     INTEGER PRIMARY KEY,
    company_name   TEXT NOT NULL UNIQUE,
    ticker         TEXT,
    chain_stage    TEXT NOT NULL CHECK (chain_stage IN
                   ('mining','smelting_refining','fabrication','end_user')),
    is_listed      INTEGER NOT NULL DEFAULT 1 CHECK (is_listed IN (0,1))
);

-- A company can serve several sectors (e.g. cable makers: building + infrastructure)
CREATE TABLE IF NOT EXISTS bridge_sector_company (
    sector_id      INTEGER NOT NULL REFERENCES dim_sector(sector_id),
    company_id     INTEGER NOT NULL REFERENCES dim_company(company_id),
    weight         REAL NOT NULL DEFAULT 1.0 CHECK (weight > 0 AND weight <= 1),
    rationale      TEXT,
    PRIMARY KEY (sector_id, company_id)
);

CREATE TABLE IF NOT EXISTS dim_product (
    hs_code        TEXT PRIMARY KEY,         -- HS code at the level loaded (4-digit from UN Comtrade; 8-digit ITC-HS if loaded from TradeStat)
    hs_group       TEXT NOT NULL,            -- 4-digit, e.g. '7403'
    description    TEXT,
    chain_stage    TEXT NOT NULL CHECK (chain_stage IN
                   ('ore_concentrate','anode_blister','refined','scrap',
                    'semi_fabricated','end_product'))
);

CREATE TABLE IF NOT EXISTS dim_country (
    country_id     INTEGER PRIMARY KEY,
    country_name   TEXT NOT NULL UNIQUE,
    region         TEXT
);

-- ---------------------------------------------------------------------
-- 2. Assumptions register (every estimate lives here)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assumptions (
    assumption_id  TEXT PRIMARY KEY,         -- 'A01', 'A02' ...
    description    TEXT NOT NULL,
    value_low      REAL,
    value_base     REAL,
    value_high     REAL,
    unit           TEXT,
    source_id      INTEGER REFERENCES dim_source(source_id),
    confidence     TEXT NOT NULL CHECK (confidence IN ('High','Medium','Low')),
    affects        TEXT                      -- which modules or findings depend on it
);

-- HS code -> sector mapping is a judgment call, so it carries its rationale
CREATE TABLE IF NOT EXISTS bridge_hs_sector (
    hs_code        TEXT NOT NULL REFERENCES dim_product(hs_code),
    sector_id      INTEGER NOT NULL REFERENCES dim_sector(sector_id),
    weight         REAL NOT NULL CHECK (weight > 0 AND weight <= 1),
    is_shared_use  INTEGER NOT NULL DEFAULT 0 CHECK (is_shared_use IN (0,1)),
    rationale      TEXT NOT NULL,
    assumption_id  TEXT REFERENCES assumptions(assumption_id),
    PRIMARY KEY (hs_code, sector_id)
);

-- ---------------------------------------------------------------------
-- 3. Fact tables
-- ---------------------------------------------------------------------
-- Monthly trade, from the Commerce Ministry portal (commodity x country)
CREATE TABLE IF NOT EXISTS fact_trade_monthly (
    month_date     TEXT NOT NULL REFERENCES dim_date(month_date),
    hs_code        TEXT NOT NULL REFERENCES dim_product(hs_code),
    country_id     INTEGER NOT NULL REFERENCES dim_country(country_id),
    flow           TEXT NOT NULL CHECK (flow IN ('import','export')),
    quantity       REAL,
    quantity_unit  TEXT,                     -- keep the unit as published
    value_usd_mn   REAL,
    value_inr_cr   REAL,                     -- left NULL for Comtrade (USD source); use view v_trade_inr
    is_final       INTEGER NOT NULL DEFAULT 1,  -- provisional vs revised/final
    source_id      INTEGER NOT NULL REFERENCES dim_source(source_id),
    PRIMARY KEY (month_date, hs_code, country_id, flow)
);

CREATE TABLE IF NOT EXISTS fact_price_monthly (
    month_date     TEXT PRIMARY KEY REFERENCES dim_date(month_date),
    copper_usd_t   REAL NOT NULL,            -- monthly average, USD per tonne
    aluminium_usd_t REAL,                    -- monthly average, USD per tonne (same World Bank file)
    usd_inr        REAL,                     -- monthly average exchange rate
    copper_inr_t   REAL GENERATED ALWAYS AS (copper_usd_t * usd_inr) VIRTUAL,
    source_id      INTEGER NOT NULL REFERENCES dim_source(source_id)
);

-- Annual demand by sector (ICA India). Estimates are flagged, not hidden.
CREATE TABLE IF NOT EXISTS fact_sector_demand_annual (
    fiscal_year    INTEGER NOT NULL,
    sector_id      INTEGER NOT NULL REFERENCES dim_sector(sector_id),
    demand_kt      REAL,
    share_pct      REAL,
    yoy_growth_pct REAL,
    is_estimated   INTEGER NOT NULL DEFAULT 0 CHECK (is_estimated IN (0,1)),
    assumption_id  TEXT REFERENCES assumptions(assumption_id),
    source_id      INTEGER NOT NULL REFERENCES dim_source(source_id),
    PRIMARY KEY (fiscal_year, sector_id)
);

-- Company results, one row per company per quarter (and per segment if needed)
CREATE TABLE IF NOT EXISTS fact_company_quarterly (
    company_id         INTEGER NOT NULL REFERENCES dim_company(company_id),
    fiscal_year        INTEGER NOT NULL,
    fiscal_quarter     INTEGER NOT NULL CHECK (fiscal_quarter BETWEEN 1 AND 4),
    segment            TEXT NOT NULL DEFAULT 'consolidated',  -- e.g. 'copper'
    revenue_cr         REAL,
    raw_material_cr    REAL,                 -- proxy for copper exposure
    ebitda_cr          REAL,
    pat_cr             REAL,
    volume             REAL,                 -- only where the company discloses it
    volume_unit        TEXT,                 -- 'KT', 'units' ...
    source_id          INTEGER NOT NULL REFERENCES dim_source(source_id),
    PRIMARY KEY (company_id, fiscal_year, fiscal_quarter, segment)
);

-- Sector operating metrics in long format (EV registrations, RE capacity added, AC volumes ...)
CREATE TABLE IF NOT EXISTS fact_sector_metric (
    sector_id      INTEGER NOT NULL REFERENCES dim_sector(sector_id),
    month_date     TEXT NOT NULL REFERENCES dim_date(month_date),
    metric         TEXT NOT NULL,            -- e.g. 'ev_registrations', 'solar_capacity_added_mw'
    value          REAL NOT NULL,
    unit           TEXT NOT NULL,
    source_id      INTEGER NOT NULL REFERENCES dim_source(source_id),
    PRIMARY KEY (sector_id, month_date, metric, source_id)
);

-- ---------------------------------------------------------------------
-- 4. Data centre spotlight (scenario module)
-- ---------------------------------------------------------------------
-- Capacity estimates differ by publisher and definition, so keep each one
CREATE TABLE IF NOT EXISTS fact_dc_capacity (
    as_of_date         TEXT NOT NULL,
    source_id          INTEGER NOT NULL REFERENCES dim_source(source_id),
    operational_mw     REAL,
    under_construction_mw REAL,
    planned_mw         REAL,
    capacity_basis     TEXT NOT NULL CHECK (capacity_basis IN ('IT_load','total_power','unclear')),
    PRIMARY KEY (as_of_date, source_id)
);

CREATE TABLE IF NOT EXISTS dc_scenario (
    scenario_id        INTEGER PRIMARY KEY,
    scenario_name      TEXT NOT NULL UNIQUE,     -- 'low', 'base', 'high'
    capacity_added_mw  REAL NOT NULL,
    intensity_t_per_mw REAL NOT NULL,            -- tonnes of copper per MW
    horizon_years      REAL NOT NULL,
    assumption_id      TEXT REFERENCES assumptions(assumption_id)
);

-- ---------------------------------------------------------------------
-- 5. Findings register (confidence tiers for the write-up)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS finding_register (
    finding_id     INTEGER PRIMARY KEY,
    module         TEXT NOT NULL,            -- 'demand_map', 'supply_dependence', ...
    statement      TEXT NOT NULL,
    tier           TEXT NOT NULL CHECK (tier IN ('Observed','Derived','Scenario')),
    confidence     TEXT NOT NULL CHECK (confidence IN ('High','Medium','Low')),
    depends_on     TEXT                      -- assumption ids, comma separated
);

-- ---------------------------------------------------------------------
-- 6. Indexes
-- ---------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_trade_hs_month  ON fact_trade_monthly (hs_code, month_date);
CREATE INDEX IF NOT EXISTS idx_trade_country   ON fact_trade_monthly (country_id, flow);
CREATE INDEX IF NOT EXISTS idx_company_period  ON fact_company_quarterly (fiscal_year, fiscal_quarter);
CREATE INDEX IF NOT EXISTS idx_metric_name     ON fact_sector_metric (metric, month_date);
CREATE INDEX IF NOT EXISTS idx_date_fy         ON dim_date (fiscal_year, fiscal_quarter);

-- ---------------------------------------------------------------------
-- 7. Seed rows (structure only; fill values from the sources you verify)
-- ---------------------------------------------------------------------
INSERT OR IGNORE INTO dim_sector (sector_id, sector_name, in_scope, notes) VALUES
 (1, 'Building & Construction', 1, 'Proxied via wires & cables companies'),
 (2, 'Infrastructure',          1, 'Proxied via wires & cables companies; CEA transmission plan as context'),
 (3, 'Consumer Durables',       1, 'ACs and appliances'),
 (4, 'Automotive & EV',         1, 'Vehicle registrations, EV share'),
 (5, 'Renewable Energy',        1, 'MNRE capacity additions'),
 (6, 'Industrial',              0, 'In ICA totals; out of scope for company analysis'),
 (7, 'Other / Unallocated',     0, 'Remainder so shares sum to 100%'),
 (8, 'Total',                   0, 'ICA total demand row');

INSERT OR IGNORE INTO dim_source (source_id, name, publisher) VALUES
 (1, 'Annual Copper Demand in India', 'International Copper Association India'),
 (2, 'Monthly trade statistics (commodity x country)', 'Ministry of Commerce, DGCI&S'),
 (3, 'Commodity Price Data (Pink Sheet)', 'World Bank'),
 (4, 'Physical progress (installed RE capacity)', 'MNRE'),
 (5, 'Vehicle registrations', 'FADA / Vahan dashboard'),
 (6, 'Quarterly results and investor presentations', 'Company filings (BSE/NSE)'),
 (7, 'Data centre market reports', 'Broker / consultancy reports (record each publisher separately)');

-- Placeholder assumptions: confirm every value against its source before use
INSERT OR IGNORE INTO assumptions
 (assumption_id, description, value_low, value_base, value_high, unit, source_id, confidence, affects) VALUES
 ('A01', 'HS code to sector mapping (shared-use codes weighted)', NULL, NULL, NULL, 'weight', NULL, 'Low',    'Import-by-sector views'),
 ('A02', 'Sector shares not published in source are filled by estimate', -5, 0, 5, 'percentage points', 1, 'Low', 'Sector demand map, sensitivity check'),
 ('A03', 'Price pass-through lag from copper price to margins', 0, 1, 3, 'months', 6, 'Medium', 'Margin exposure module'),
 ('A04', 'Data centre capacity added over horizon', NULL, NULL, NULL, 'MW', 7, 'Low', 'Data centre scenario'),
 ('A05', 'Copper intensity of data centres (high case includes refits; definitions differ)', 10, 27, 66, 'tonnes per MW', NULL, 'Low', 'Data centre scenario');

-- ---------------------------------------------------------------------
-- 8. Analysis views
-- ---------------------------------------------------------------------
-- Import mix by chain stage and month (value basis avoids unit mismatches)
CREATE VIEW IF NOT EXISTS v_import_mix_monthly AS
SELECT t.month_date,
       p.chain_stage,
       SUM(t.value_usd_mn)                                   AS value_usd_mn,
       ROUND(100.0 * SUM(t.value_usd_mn) /
             SUM(SUM(t.value_usd_mn)) OVER (PARTITION BY t.month_date), 2) AS share_pct
FROM fact_trade_monthly t
JOIN dim_product p ON p.hs_code = t.hs_code
WHERE t.flow = 'import'
GROUP BY t.month_date, p.chain_stage;

-- Supplier concentration (HHI, 0-10,000) per product group and fiscal year
CREATE VIEW IF NOT EXISTS v_supplier_hhi AS
WITH by_country AS (
    SELECT d.fiscal_year, p.hs_group, t.country_id,
           SUM(t.value_usd_mn) AS v
    FROM fact_trade_monthly t
    JOIN dim_date d    ON d.month_date = t.month_date
    JOIN dim_product p ON p.hs_code = t.hs_code
    WHERE t.flow = 'import'
    GROUP BY d.fiscal_year, p.hs_group, t.country_id
), shares AS (
    SELECT fiscal_year, hs_group, country_id,
           100.0 * v / SUM(v) OVER (PARTITION BY fiscal_year, hs_group) AS share_pct
    FROM by_country
)
SELECT fiscal_year, hs_group,
       ROUND(SUM(share_pct * share_pct), 0) AS hhi
FROM shares
GROUP BY fiscal_year, hs_group;

-- Quarterly average copper price with prior-quarter value, for lag tests
CREATE VIEW IF NOT EXISTS v_price_quarterly AS
WITH q AS (
    SELECT d.fiscal_year, d.fiscal_quarter,
           AVG(p.copper_inr_t) AS avg_inr_t,
           AVG(p.copper_usd_t) AS avg_usd_t
    FROM fact_price_monthly p
    JOIN dim_date d ON d.month_date = p.month_date
    GROUP BY d.fiscal_year, d.fiscal_quarter
)
SELECT fiscal_year, fiscal_quarter, avg_inr_t, avg_usd_t,
       LAG(avg_inr_t) OVER (ORDER BY fiscal_year, fiscal_quarter) AS prev_q_avg_inr_t
FROM q;

-- Company margins and raw material share, with sector roll-up
CREATE VIEW IF NOT EXISTS v_company_margin_quarterly AS
SELECT s.sector_name, c.company_name, f.fiscal_year, f.fiscal_quarter, f.segment,
       f.revenue_cr,
       ROUND(100.0 * f.ebitda_cr / NULLIF(f.revenue_cr, 0), 2)      AS ebitda_margin_pct,
       ROUND(100.0 * f.raw_material_cr / NULLIF(f.revenue_cr, 0), 2) AS rm_share_pct
FROM fact_company_quarterly f
JOIN dim_company c ON c.company_id = f.company_id
JOIN bridge_sector_company b ON b.company_id = c.company_id
JOIN dim_sector s ON s.sector_id = b.sector_id;

-- Data centre scenario: implied copper vs latest total demand
CREATE VIEW IF NOT EXISTS v_dc_scenario AS
WITH latest AS (
    SELECT demand_kt
    FROM fact_sector_demand_annual
    WHERE sector_id = (SELECT sector_id FROM dim_sector WHERE sector_name = 'Total')
    ORDER BY fiscal_year DESC
    LIMIT 1
)
SELECT sc.scenario_name,
       sc.capacity_added_mw,
       sc.intensity_t_per_mw,
       ROUND(sc.capacity_added_mw * sc.intensity_t_per_mw, 0)                         AS implied_total_tonnes,
       ROUND(sc.capacity_added_mw * sc.intensity_t_per_mw / sc.horizon_years, 0)      AS implied_tonnes_per_year,
       ROUND(100.0 * (sc.capacity_added_mw * sc.intensity_t_per_mw / sc.horizon_years)
             / (latest.demand_kt * 1000.0), 2)                                        AS pct_of_annual_demand
FROM dc_scenario sc, latest;

-- ---------------------------------------------------------------------
-- 9. Data-quality checks (run after every load; each should return zero rows)
-- ---------------------------------------------------------------------
-- Q1: negative or missing trade values
--   SELECT * FROM fact_trade_monthly WHERE value_usd_mn < 0 OR quantity < 0;
-- Q2: sector shares that do not sum to ~100% in a year
--   SELECT fiscal_year, SUM(share_pct) FROM fact_sector_demand_annual
--   WHERE sector_id <> (SELECT sector_id FROM dim_sector WHERE sector_name='Total')
--   GROUP BY fiscal_year HAVING ABS(SUM(share_pct) - 100) > 1;
-- Q3: months with no copper price (only up to the latest loaded month; future months are expected to be empty)
--   SELECT d.month_date FROM dim_date d LEFT JOIN fact_price_monthly p USING (month_date)
--   WHERE p.month_date IS NULL AND d.month_date <= (SELECT MAX(month_date) FROM fact_price_monthly);
-- (src/load_all.py runs these plus Q6-Q9 automatically)
-- Q4: HS codes with no sector mapping
--   SELECT p.hs_code FROM dim_product p LEFT JOIN bridge_hs_sector b USING (hs_code)
--   WHERE b.hs_code IS NULL;
-- Q5: company-quarters where EBITDA exceeds revenue (data entry error)
--   SELECT * FROM fact_company_quarterly WHERE ebitda_cr > revenue_cr;
