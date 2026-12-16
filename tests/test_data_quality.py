"""Data quality tests, run by build.yml on every update (pytest)."""
import sqlite3, pathlib, pytest
DB = pathlib.Path(__file__).resolve().parents[1] / "data" / "copperchain.db"

@pytest.fixture(scope="module")
def con():
    return sqlite3.connect(DB)

def one(con, q):
    return con.execute(q).fetchone()[0]

def test_q1_no_negative_trade(con):
    assert one(con, "select count(*) from fact_trade_monthly where value_usd_mn < 0 or quantity < 0") == 0

def test_q3_no_missing_price_months(con):
    n = one(con, "select count(*) from fact_price_monthly")
    span = one(con, "select (cast(strftime('%Y',max(month_date)) as int)-cast(strftime('%Y',min(month_date)) as int))*12 + cast(strftime('%m',max(month_date)) as int)-cast(strftime('%m',min(month_date)) as int) + 1 from fact_price_monthly")
    assert n == span

def test_q4_every_hs_code_mapped(con):
    assert one(con, "select count(distinct hs_code) from fact_trade_monthly where hs_code not in (select hs_code from dim_product)") == 0

def test_q5_ebitda_not_above_revenue(con):
    assert one(con, "select count(*) from fact_company_quarterly where ebitda_cr > revenue_cr") == 0

def test_q6_hs_sector_weights_sum_to_one(con):
    bad = con.execute("select hs_code, sum(weight) w from bridge_hs_sector group by hs_code having abs(w-1) > 0.001").fetchall()
    assert bad == []

def test_q7_every_company_mapped(con):
    assert one(con, "select count(*) from dim_company where company_id not in (select company_id from bridge_sector_company)") == 0

def test_q8_partner_sum_matches_world_total(con):
    rows = con.execute("""select t.month_date, t.hs_code, t.flow, sum(t.value_usd_mn) s, w.world_value_usd_mn wv
        from fact_trade_monthly t join ref_trade_world_total w using(month_date, hs_code, flow)
        group by 1,2,3 having wv > 1 and abs(s - wv) / wv > 0.02""").fetchall()
    assert len(rows) == 0, rows[:5]

def test_q9_no_missing_trade_months(con):
    n = one(con, "select count(distinct month_date) from fact_trade_monthly where flow='import'")
    assert n == one(con, "select count(*) from dim_date where month_date <= (select max(month_date) from fact_trade_monthly)")

def test_q10_prices_not_older_than_trade(con):
    """Freshness: World Bank prices publish ~1 month after month-end, Comtrade ~3 months,
    so the latest price month should never be older than the latest trade month.
    Catches an old price file replacing a newer one (happened on 14 Dec 2026)."""
    p = one(con, "select max(month_date) from fact_price_monthly")
    t = one(con, "select max(month_date) from fact_trade_monthly")
    assert p >= t, f"copper prices end {p} but trade data runs to {t}: was an old price file downloaded?"
