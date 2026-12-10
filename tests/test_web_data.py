"""Checks the website data snapshots and translations are complete and consistent."""
import json, pathlib, re
W = pathlib.Path(__file__).resolve().parents[1] / "web"
D = json.loads((W / "data" / "data.js").read_text(encoding="utf-8").split("=", 1)[1].rstrip(";"))

def test_stages_and_suppliers():
    assert len(D["stages"]) == 5
    for s in D["stages"]:
        sup = D["sup"][s["k"]]
        assert sup and all(x["lat"] is not None for x in sup), f"missing map coordinates for {s['k']}"
        assert 0 < sum(x["s"] for x in sup) <= 100.5

def test_fifteen_risk_signals():
    assert len(D["risks"]) == 15 and {r["s"] for r in D["risks"]} <= {"red", "amb", "grn"}

def test_companies_have_quarters():
    assert len(D["co"]) == 11 and all(len(c["q"]) >= 5 and 0 < c["cs"] < 1 for c in D["co"].values())

def test_world_bank_series_aligned():
    wb = json.loads((W / "data" / "wb.json").read_text())
    assert all(len(v) == len(wb["M"]) for v in wb["S"].values()) and wb["M"][0] == "1960-01"

def test_translations_point_at_real_strings():
    n = len(json.loads((W / "i18n" / "strings_en.json").read_text(encoding="utf-8")))
    for p in (W / "i18n").glob("*.txt"):
        idx = [int(l.split("\t")[0]) for l in p.read_text(encoding="utf-8").splitlines() if "\t" in l]
        assert idx and max(idx) < n and len(idx) == len(set(idx)), p.name
