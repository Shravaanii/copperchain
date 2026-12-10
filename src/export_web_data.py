"""Refreshes the website's data snapshots from the database and the World Bank file.

    python src/export_web_data.py

Writes (in web/data/):
  data.js       India desk: monthly prices, company quarters, UAE rod, suppliers, stages, 15 risk signals
  wb.json       World Bank monthly prices for 11 metals and oil, 1960 → latest month
  sqlinfo.json  table sizes, view names, showcase SQL and its result (Data & SQL page)
  schema.txt    the database layout given to the Ask AI model

Hand-made reference values (each company's copper share of costs, country map coordinates,
short notes per stage) live in web/data/config.json, so the numbers stay reproducible.
Run after:  python src/load_all.py   (and before:  python web/build.py)
"""
import json, sqlite3, re
from pathlib import Path
import openpyxl

ROOT = Path(__file__).resolve().parents[1]
DB, WEB = ROOT / "data" / "copperchain.db", ROOT / "web" / "data"
WB_XLSX = ROOT / "data" / "raw" / "price" / "CMO-Historical-Data-Monthly.xlsx"
STAGE_NAMES = {"ore_concentrate": "Ore & concentrate", "semi_fabricated": "Rod, wire & semis", "scrap": "Scrap",
               "refined": "Refined cathode", "anode_blister": "Anode & blister"}
SHORT = {"ore_concentrate": "Ore", "semi_fabricated": "Rod & semis", "scrap": "Scrap", "refined": "Refined copper", "anode_blister": "Anode"}
HS = {"ore_concentrate": "2603", "semi_fabricated": "7407-08", "scrap": "7404", "refined": "7403", "anode_blister": "7402"}
WB_SERIES = {"BRENT": "Crude oil, Brent", "AL": "Aluminum", "FE": "Iron ore, cfr spot", "CU": "Copper", "PB": "Lead", "SN": "Tin",
             "NI": "Nickel", "ZN": "Zinc", "AU": "Gold", "PT": "Platinum", "AG": "Silver"}
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()


def q(con, sql, *a):
    return con.execute(sql, a).fetchall()


def fmt(v, d=0):
    return f"{v:,.{d}f}"


def mname(m):  # '2026-08-01' -> 'Aug 2026'
    return f"{MONTHS[int(m[5:7]) - 1]} {m[:4]}"


def complete_fy(con):
    return q(con, "SELECT MAX(fiscal_year) FROM v_import_stage_fy WHERE months_loaded = 12")[0][0]


def prices(con):
    return [{"m": m[:7], "usd": u, "fx": None if fx is None else round(fx, 2), "inr": inr}
            for m, u, fx, inr in q(con, "SELECT month_date, copper_usd_t, usd_inr, copper_lakh_inr_t FROM v_price_monthly "
                                        "WHERE month_date >= '2023-01-01' ORDER BY month_date")]


def companies(con, cfg):
    out = {}
    for name, tk, stage in q(con, "SELECT company_name, ticker, chain_stage FROM dim_company ORDER BY company_id"):
        rows = q(con, "SELECT fiscal_year, fiscal_quarter, revenue_cr, ebitda_margin_pct, revenue_yoy_pct FROM v_company_quarter "
                      "WHERE ticker = ? ORDER BY fiscal_year, fiscal_quarter", tk)[-8:]
        out[tk] = {"name": name, "stage": stage, "cs": cfg["copper_share"][tk],
                   "q": [[f"FY{fy % 100:02d} Q{fq}", rev, m, yoy] for fy, fq, rev, m, yoy in rows]}
    return out


def rod(con):
    return [{"m": m[:7], "uae": u, "oth": o} for m, u, o in q(con, "SELECT month_date, uae_kt, others_kt FROM v_rod_uae_monthly ORDER BY month_date")[-24:]]


def suppliers(con, fy, cfg):
    out = {}
    for k in STAGE_NAMES:
        out[k] = []
        for c, v, s in q(con, "SELECT country_name, value_usd_mn, share_pct FROM v_supplier_share_fy WHERE chain_stage = ? AND fiscal_year = ? "
                              "ORDER BY supplier_rank LIMIT 6", k, fy):
            c = cfg["country_alias"].get(c, c); lat, lon = cfg["coords"].get(c, [None, None])
            out[k].append({"c": c, "v": round(v, 1), "s": round(s, 1), "lat": lat, "lon": lon})
    return out


def stages(con, fy, cfg):
    hhi = {k: h for k, h in q(con, "SELECT chain_stage, hhi FROM v_supplier_hhi_fy WHERE fiscal_year = ?", fy)}
    rows = q(con, "SELECT chain_stage, value_usd_mn, kilotonnes FROM v_import_stage_fy WHERE fiscal_year = ? ORDER BY value_usd_mn DESC", fy)
    return [{"k": k, "n": STAGE_NAMES[k], "hs": HS[k], "usd": round(v, 1), "kt": round(kt, 1), "hhi": int(round(hhi[k])),
             "ch": cfg["stage_note"].get(k, "")} for k, v, kt in rows if k in STAGE_NAMES]


def risks(con, fy, sup, P, co):
    """The 15 rule-based signals shown on the risk monitor. Rules: HHI > 2,500 red, > 1,500 amber;
    volume drop vs a year earlier > 25% red; rupee copper price +30% y/y red; rupee −8% y/y red; margins below a year ago amber."""
    R = []
    lvl = lambda h: "red" if h > 2500 else "amb" if h > 1500 else "grn"
    hh = {k: (h, top, ts, n) for k, h, top, ts, n in q(con, "SELECT chain_stage, hhi, top_supplier, top_share_pct, supplier_countries FROM v_supplier_hhi_fy WHERE fiscal_year = ?", fy)}
    order = sorted(STAGE_NAMES, key=lambda k: -hh[k][0])
    for k in order[:2]:
        h, top, ts, n = hh[k]
        if lvl(h) == "red":
            R.append({"s": "red", "cat": "supply", "n": f"{SHORT[k]}: supplier concentration", "v": f"HHI {fmt(h)}",
                      "d": f"{top} supplies {ts:.1f}% of {STAGE_NAMES[k].lower().replace('&', 'and')}. Limit 2,500."})
    r = q(con, "SELECT month_date, uae_kt, others_kt FROM v_rod_uae_monthly ORDER BY month_date")
    now3, yr3 = sum(x[1] for x in r[-3:]) / 3, sum(x[1] for x in r[-15:-12]) / 3; last = r[-1]
    drop = (now3 / yr3 - 1) * 100 if yr3 else 0
    R.append({"s": "red" if drop < -40 else "amb" if drop < -25 else "grn", "cat": "supply", "n": "UAE copper rod: supply shock", "v": f"{drop:+.0f}%".replace("-", "−"),
              "d": f"Rod imports from the UAE collapsed after Hormuz closed on 28 Feb 2026. {last[1]:.2f} kt in {mname(last[0])[:3]} vs ~{yr3:.0f} kt/month a year earlier."})
    p = [x for x in P if x["inr"] is not None]; a, b = p[-13], p[-1]
    up = (b["inr"] / a["inr"] - 1) * 100; fxu = (b["fx"] / a["fx"] - 1) * 100
    usd_part = (b["usd"] / a["usd"] - 1) * 100
    import math
    share = max(0, min(100, math.log(b['fx'] / a['fx']) / math.log(b['inr'] / a['inr']) * 100)) if up > 0 else 0
    R.append({"s": "red" if up > 30 else "amb" if up > 15 else "grn", "cat": "price", "n": "Copper cost in rupees: 12 months", "v": f"{up:+.1f}%",
              "d": f"₹{b['inr']:.2f} lakh/t in {mname(b['m'] + '-01')}. About {share:.0f}% of the rise is the weaker rupee."})
    R.append({"s": "red" if fxu > 8 else "amb" if fxu > 4 else "grn", "cat": "price", "n": "Rupee weakness: 12 months", "v": f"{fxu:+.1f}%",
              "d": f"₹{b['fx']:.2f} per US$ in {mname(b['m'] + '-01')}."})
    for k in order[2:]:
        h, top, ts, n = hh[k]; tops = sup[k][:3]
        d = f"Spread across {n} countries. {tops[0]['c']} {tops[0]['s']:.1f}%." if lvl(h) == "grn" else ", ".join(f"{x['c']} {x['s']:.1f}%" for x in tops) + "."
        R.append({"s": lvl(h), "cat": "supply", "n": f"{SHORT[k]}: supplier concentration", "v": f"HHI {fmt(h)}", "d": d})
    for k, label in [("refined", "Refined copper imports"), ("anode_blister", "Anode imports"), ("ore_concentrate", "Ore imports")]:
        m = q(con, "SELECT t.month_date, SUM(t.quantity)/1e6 FROM fact_trade_monthly t JOIN dim_product p USING (hs_code) "
                   "WHERE p.chain_stage = ? AND t.flow = 'import' GROUP BY t.month_date ORDER BY t.month_date", k)
        now, prev = sum(x[1] for x in m[-3:]), sum(x[1] for x in m[-15:-12])
        ch = (now / prev - 1) * 100 if prev else 0
        s = "red" if ch < -40 else "amb" if ch < -25 else "grn"
        R.append({"s": s, "cat": "volume", "n": f"{label}: volume", "v": "in range" if s == "grn" else f"{ch:+.0f}%".replace("-", "−"),
                  "d": f"Last 3 months vs a year earlier: {ch:+.0f}% (trigger −25%).".replace("-", "−")})
    u = [x for x in P if x["usd"] is not None]; m3 = (u[-1]["usd"] / u[-4]["usd"] - 1) * 100
    R.append({"s": "red" if abs(m3) > 25 else "amb" if abs(m3) > 15 else "grn", "cat": "price", "n": "Copper price momentum: 3 months",
              "v": "in range" if abs(m3) <= 15 else f"{m3:+.0f}%", "d": f"US$ price {'rose' if m3 > 0 else 'fell'} to ${fmt(u[-1]['usd'])} in {mname(u[-1]['m'] + '-01')} ({m3:+.1f}% in 3 months).".replace("-", "−")})
    for label, ks, txt in [("Cable & wire makers", ["POLYCAB", "KEI", "FINCABLES", "RRKABEL", "PRECWIRE"], "Average of five makers"),
                           ("AC makers", ["VOLTAS", "BLUESTARCO", "AMBER"], "Average of three AC makers")]:
        now = sum(co[k]["q"][-1][2] for k in ks) / len(ks); yr = sum(co[k]["q"][-5][2] for k in ks) / len(ks)
        s = "amb" if now < yr - 1 else "grn"
        R.append({"s": s, "cat": "margin", "n": f"{label}: margin", "v": f"{now:.1f}%", "d": f"{txt}, vs {yr:.1f}% a year ago."})
    lt = q(con, "SELECT MAX(month_date) FROM fact_trade_monthly")[0][0]; lp = u[-1]["m"]
    R.append({"s": "grn", "cat": "data", "n": "Trade data freshness", "v": mname(lt), "d": f"Latest trade month {mname(lt)}; prices to {mname(lp + '-01')}."})
    return R


def world_bank():
    ws = openpyxl.load_workbook(WB_XLSX, read_only=True, data_only=True)["Monthly Prices"]
    rows = list(ws.iter_rows(values_only=True))
    head, units = rows[4], rows[5]
    col = {k: head.index(v) for k, v in WB_SERIES.items()}
    M, S = [], {k: [] for k in WB_SERIES}
    for r in rows[6:]:
        if not r[0] or not re.match(r"^\d{4}M\d{2}$", str(r[0])): continue
        M.append(f"{r[0][:4]}-{r[0][5:]}")
        for k, c in col.items():
            v = r[c]; S[k].append(round(float(v), 1) if isinstance(v, (int, float)) else None)
    return {"M": M, "S": S, "U": {k: units[c] for k, c in col.items()}}


def sqlinfo(con, old):
    tabs = [[n, q(con, f'SELECT COUNT(*) FROM "{n}"')[0][0]] for (n,) in q(con, "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")]
    views = [n for (n,) in q(con, "SELECT name FROM sqlite_master WHERE type='view' ORDER BY name")]
    fy = complete_fy(con); res = dict(old.get("res", {}))
    res["hhi"] = [list(r) for r in q(con, "SELECT fiscal_year, chain_stage, hhi, top_supplier, top_share_pct, top3_share_pct, supplier_countries FROM v_supplier_hhi_fy WHERE fiscal_year = ? ORDER BY chain_stage", fy)]
    return {**old, "tabs": tabs, "views": views, "res": res}


def schema(con):
    out = []
    for n, t in q(con, "SELECT name, type FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%' ORDER BY type DESC, name"):
        cols = ", ".join(f"{c[1]}:{c[2] or 'ANY'}" for c in q(con, f'PRAGMA table_info("{n}")'))
        cnt = q(con, f'SELECT COUNT(*) FROM "{n}"')[0][0]
        out.append(f"{t} {n} ({cnt} rows): {cols}")
    return "\n".join(out) + "\n"


def main():
    con = sqlite3.connect(DB)
    cfg = json.loads((WEB / "config.json").read_text(encoding="utf-8"))
    raw = (WEB / "data.js").read_text(encoding="utf-8"); D = json.loads(raw[raw.index("=") + 1:].strip().rstrip(";"))
    fy = complete_fy(con)
    D["P"] = prices(con); D["co"] = companies(con, cfg); D["rod"] = rod(con)
    D["sup"] = suppliers(con, fy, cfg); D["stages"] = stages(con, fy, cfg); D["risks"] = risks(con, fy, D["sup"], D["P"], D["co"])
    (WEB / "data.js").write_text("window.CC=" + json.dumps(D, ensure_ascii=False, separators=(",", ":")) + ";", encoding="utf-8")
    if WB_XLSX.exists(): (WEB / "wb.json").write_text(json.dumps(world_bank(), separators=(",", ":")), encoding="utf-8")
    old = json.loads((WEB / "sqlinfo.json").read_text(encoding="utf-8"))
    (WEB / "sqlinfo.json").write_text(json.dumps(sqlinfo(con, old), ensure_ascii=False), encoding="utf-8")
    (WEB / "schema.txt").write_text(schema(con), encoding="utf-8")
    reds = sum(r["s"] == "red" for r in D["risks"])
    print(f"web data refreshed: FY{fy} stages, {len(D['P'])} price months, {len(D['risks'])} risk signals ({reds} red)")


if __name__ == "__main__":
    main()
