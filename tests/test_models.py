"""Sanity tests for the early-warning model output (ml.json)."""
import json, pathlib
ML = pathlib.Path(__file__).resolve().parents[1] / "web" / "data" / "ml.json"

def test_ml_output_shape():
    m = json.load(open(ML))
    d = m["direction"]["results"]
    for k in ("always_up", "momentum", "logit", "gbm"):
        assert 0 <= d[k]["acc"] <= 1
    assert m["direction"]["n_test"] > 100
    assert m["anomaly"]["n_series"] > 10

def test_hormuz_shock_detected():
    """Backtest guard: the detector must keep catching the UAE rod collapse after the Feb 2026 Hormuz closure."""
    m = json.load(open(ML))
    assert m["anomaly"]["uae_first"] is not None and m["anomaly"]["uae_first"] >= "2026-03"
