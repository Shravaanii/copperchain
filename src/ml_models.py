"""CopperChain early-warning models.

1. Supply anomaly detector: flags sudden changes in India's monthly copper imports
   from each supplier country, for each stage of the chain (robust z-score + Isolation Forest).
2. Copper direction model: predicts whether next month's copper price will be higher,
   tested walk-forward against simple baselines (logistic regression, gradient boosting).

Writes ml.json for the website.
"""
import json, sqlite3, sys, numpy as np, pandas as pd
from sklearn.ensemble import IsolationForest, HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.metrics import accuracy_score, brier_score_loss, roc_auc_score
from sklearn.inspection import permutation_importance

DB = sys.argv[1] if len(sys.argv) > 1 else "data/copperchain.db"
WB = sys.argv[2] if len(sys.argv) > 2 else "web/data/wb.json"
OUT = sys.argv[3] if len(sys.argv) > 3 else "web/data/ml.json"
STAGE = {"2603": "Ore & concentrate", "7402": "Anode & blister", "7403": "Refined cathode", "7404": "Scrap", "7407": "Rod, wire & semis", "7408": "Rod, wire & semis"}

# ---------------- 1. Supply anomaly detector ----------------
con = sqlite3.connect(DB)
t = pd.read_sql("""select f.month_date m, f.hs_code hs, c.country_name country, sum(f.value_usd_mn) v, sum(f.quantity)/1e6 kt
                   from fact_trade_monthly f join dim_country c using(country_id)
                   where f.flow='import' and f.hs_code in ('2603','7402','7403','7404','7407','7408')
                   group by 1,2,3""", con)
t["stage"] = t.hs.map(STAGE)
t = t.groupby(["stage", "country", "m"], as_index=False)[["v", "kt"]].sum()
months = pd.date_range(t.m.min(), t.m.max(), freq="MS").strftime("%Y-%m-%d")
rows = []
for (st, ct), g in t.groupby(["stage", "country"]):
    s = g.set_index("m").v.reindex(months, fill_value=0.0)
    if s.mean() < 2 or (s > 0).sum() < 24:        # skip tiny / sparse suppliers
        continue
    stage_tot = t[t.stage == st].groupby("m").v.sum().reindex(months, fill_value=0.0)
    ls = np.log1p(s)
    for i in range(15, len(s)):
        base = ls.iloc[i - 12:i]
        med = base.median(); mad = (base - med).abs().median() * 1.4826 + 0.15
        z = (ls.iloc[i] - med) / mad
        r3 = np.log1p(s.iloc[i - 2:i + 1].mean()) - np.log1p(s.iloc[i - 14:i - 11].mean())   # 3m vs same 3m a year ago
        share = s.iloc[i] / stage_tot.iloc[i] * 100 if stage_tot.iloc[i] else 0
        share12 = (s.iloc[i - 12:i].sum() / stage_tot.iloc[i - 12:i].sum() * 100) if stage_tot.iloc[i - 12:i].sum() else 0
        rows.append(dict(stage=st, country=ct, m=months[i], v=float(s.iloc[i]), z=float(z), r3=float(r3), share=share, share12=share12, dshare=share - share12, base=float(np.expm1(med))))
A = pd.DataFrame(rows)
X = A[["z", "r3", "dshare"]].values
iso = IsolationForest(n_estimators=300, contamination=0.04, random_state=42).fit(X[A.m < "2025-04-01"])
A["iso"] = -iso.score_samples(X)
thr = np.quantile(A.loc[A.m < "2025-04-01", "iso"], 0.96)
A["flag"] = (A.iso > thr) & (A.z.abs() > 2.5) & (A.share12 > 3) & ((A.v - A.base).abs() > 3) & (A.base > 3)
A["dir"] = np.where(A.z < 0, "drop", "surge")

latest = A.m.max()
recent = A[(A.m > (pd.Timestamp(latest) - pd.DateOffset(months=6)).strftime("%Y-%m-%d")) & A.flag]
alerts = []
for (st, ct), g in recent.groupby(["stage", "country"]):
    g = g.sort_values("m"); last = g.iloc[-1]
    series = t[(t.stage == st) & (t.country == ct)].set_index("m").v.reindex(months, fill_value=0.0)
    alerts.append(dict(stage=st, country=ct, dir=last.dir, first=g.m.iloc[0][:7], last=last.m[:7], months=int(len(g)),
                       v=round(last.v, 2), base=round(last.base, 2), share12=round(last.share12, 1), z=round(last.z, 1), score=round(float(g.iso.max()), 3),
                       s=[round(x, 2) for x in series.iloc[-36:].tolist()]))
alerts.sort(key=lambda a: -a["score"])
# backtest: Hormuz / UAE rod
uae = A[(A.country.str.contains("United Arab")) & (A.stage == "Rod, wire & semis")].sort_values("m")
uae_flag = uae[(uae.flag) & (uae.m >= "2026-03-01")]
hist_flags = A[A.flag].groupby("m").size()
hist = []
for (st, ct), g in A[A.flag].sort_values("m").groupby(["stage", "country"]):
    prev = None
    for _, rw in g.iterrows():
        mm = pd.Timestamp(rw.m)
        if prev is None or (mm - prev).days > 100:
            hist.append(dict(stage=st, country=ct, m=rw.m[:7], dir=rw.dir, z=round(rw.z, 1), v=round(rw.v, 1), base=round(rw.base, 1), share12=round(rw.share12, 1)))
        prev = mm
hist.sort(key=lambda h: h["m"], reverse=True)
anomaly = dict(history=hist[:30], latest=latest[:7], months=[m[:7] for m in months[-36:]], alerts=alerts[:12],
               n_series=int(A.groupby(["stage", "country"]).ngroups), n_obs=int(len(A)),
               flags_per_month=round(float(hist_flags.reindex(A.m.unique(), fill_value=0).mean()), 2),
               uae_first=(uae_flag.m.iloc[0][:7] if len(uae_flag) else None), uae_z=(round(float(uae_flag.z.iloc[0]), 1) if len(uae_flag) else None))

# ---------------- 2. Copper direction model ----------------
w = json.load(open(WB)); M = w["M"]; S = w["S"]
df = pd.DataFrame({k: S[k] for k in ["CU", "AL", "ZN", "NI", "PB", "SN", "AU", "AG", "BRENT"]}, index=pd.to_datetime([m + "-01" for m in M])).astype(float)
df = df[df.index >= "1990-01-01"]
r = np.log(df).diff()
F = pd.DataFrame(index=df.index)
for L in [1, 3, 6, 12]:
    F[f"cu_ret_{L}m"] = np.log(df.CU).diff(L)
for k in ["AL", "ZN", "NI", "AU", "BRENT"]:
    F[f"{k.lower()}_ret_1m"] = r[k]
F["cu_vs_ma12"] = np.log(df.CU / df.CU.rolling(12).mean())
F["cu_vol_6m"] = r.CU.rolling(6).std()
F["cu_au_ratio_chg"] = np.log(df.CU / df.AU).diff(3)
y = (r.CU.shift(-1) > 0).astype(int)
D = F.join(y.rename("y")).dropna()
Xf, yf = D.drop(columns="y"), D.y
test_idx = D.index[D.index >= "2010-01-01"]
models = {"logit": make_pipeline(StandardScaler(), LogisticRegression(C=0.5, max_iter=1000)),
          "gbm": HistGradientBoostingClassifier(max_depth=3, learning_rate=0.05, max_iter=200, l2_regularization=1.0, random_state=0)}
pred = {k: [] for k in models}; truth = []
for i, d in enumerate(test_idx):
    tr = D.index < d
    if i % 12 == 0:   # refit once a year (walk-forward, expanding window)
        fitted = {k: m.fit(Xf[tr], yf[tr]) for k, m in models.items()}
    for k, m in fitted.items():
        pred[k].append(float(m.predict_proba(Xf.loc[[d]])[0, 1]))
    truth.append(int(yf.loc[d]))
truth = np.array(truth)
mom = (Xf.loc[test_idx, "cu_ret_1m"] > 0).astype(int).values
base_up = np.ones_like(truth)
res = {"always_up": dict(acc=accuracy_score(truth, base_up), auc=0.5, brier=brier_score_loss(truth, np.full(len(truth), yf[D.index < "2010-01-01"].mean()))),
       "momentum": dict(acc=accuracy_score(truth, mom), auc=None, brier=None)}
for k in models:
    p = np.array(pred[k]); res[k] = dict(acc=accuracy_score(truth, (p > .5).astype(int)), auc=roc_auc_score(truth, p), brier=brier_score_loss(truth, p))
full = {k: m.fit(Xf, yf) for k, m in models.items()}
gb_hold = HistGradientBoostingClassifier(max_depth=3, learning_rate=0.05, max_iter=200, l2_regularization=1.0, random_state=0).fit(Xf[Xf.index < "2018-01-01"], yf[Xf.index < "2018-01-01"])
pi = permutation_importance(gb_hold, Xf[Xf.index >= "2018-01-01"], yf[Xf.index >= "2018-01-01"], n_repeats=30, random_state=0)
imp = sorted(zip(Xf.columns, pi.importances_mean), key=lambda x: -x[1])
lastX = F.dropna().iloc[[-1]]
latest_p = {k: float(m.predict_proba(lastX)[0, 1]) for k, m in full.items()}
roll = pd.Series((np.array(pred["gbm"]) > .5).astype(int) == truth, index=test_idx).rolling(36).mean().dropna()
direction = dict(n_test=int(len(truth)), test_from=str(test_idx[0].date())[:7], test_to=str(test_idx[-1].date())[:7], up_share=round(float(truth.mean()), 3),
                 results={k: {a: (round(float(b), 3) if b is not None else None) for a, b in v.items()} for k, v in res.items()},
                 importance=[[a, round(float(b), 4)] for a, b in imp], features=list(Xf.columns),
                 latest_month=str(lastX.index[0].date())[:7], latest_p={k: round(v, 3) for k, v in latest_p.items()},
                 roll=dict(m=[str(d.date())[:7] for d in roll.index], v=[round(float(x), 3) for x in roll.values]))
json.dump(dict(anomaly=anomaly, direction=direction), open(OUT, "w"))
print(json.dumps(dict(anomaly={k: v for k, v in anomaly.items() if k not in ("alerts", "months")}, top=[(a["stage"], a["country"], a["dir"], a["first"], a["z"]) for a in alerts[:8]], direction={k: v for k, v in direction.items() if k not in ("roll", "importance", "features")}, imp=imp[:6]), indent=1, default=str))
