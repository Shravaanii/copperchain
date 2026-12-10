# Findings

Written for a mid-sized Indian cable maker, in plain words. Data: UN Comtrade trade to Aug 2026, World Bank prices to Nov 2026, company results to Sep 2026 (Q2 FY27). Every number below is on the live site and can be checked with the SQL box there.

---

## 1. The price: rupees made it worse

Copper averaged a record **$14,508 a tonne in Oct 2026**. Over the year to Oct 2026 it rose **35% in dollars** but **46% in rupees**, because the rupee also weakened from ₹88.4 to ₹95.5 per dollar.

**Why it matters:** about **a fifth of the rise** an Indian buyer felt came from the currency, not the metal. A buyer who only watches the LME price misses part of the risk.

*SQL: `v_price_monthly` (LAG over 12 months).*

## 2. Demand: still growing, led by buildings and the grid

ICA India puts India's copper use at **1,878 thousand tonnes in FY25**, up from 978 kt in FY21. Building & construction is the biggest user (about a quarter). In FY25, consumer goods (air conditioners, fans, appliances) grew fastest at 19%, followed by infrastructure (grid, railways, renewables) at 17%.

*Caution: the FY25 split by sector is my estimate from ICA's published growth rates (assumption A06).*

## 3. Imports are moving up the chain

| | FY24 | FY26 | Change |
|---|---|---|---|
| Ore (concentrate) | 1,016 kt | 1,572 kt | **+55%** |
| Refined copper (cathode) | 373 kt | 279 kt | **−25%** |
| Scrap | 310 kt | 467 kt | +51% |

India is buying more raw ore and less finished metal: more of the smelting and refining now happens at home. India's copper import bill was **$18.4 billion in FY26**, up 30%.

*Ore tonnes are mostly rock (roughly a quarter copper), so ore is compared only with itself over time.*

## 4. Some links depend on one country

The concentration score (HHI: sum of squared % shares, 0 to 10,000; above 2,500 is concentrated):

| Stage | Top supplier (FY26) | Share | HHI |
|---|---|---|---|
| Refined copper | Japan | 77% (86% so far in FY27) | 6,063 |
| Anode | Zambia | 72% | 5,344 |
| Ore | Chile | 38% | 1,979 |
| Rods, wire & tubes | UAE | 32% | 1,854 |
| Scrap | USA | 24% | 1,047 |

Refined copper is the most concentrated. One likely reason is the India–Japan trade deal: Japanese cathode enters duty-free while most others pay 5%.

*SQL: `v_supplier_share_fy` (window SUM and RANK), `v_supplier_hhi_fy`.*

## 5. Case study: the duty went to zero, and so did the imports

- The India–UAE trade deal (2022) cut the duty on copper rod in steps: 2% → 1% in May 2025 → **0% in May 2026**.
- From June 2025 to February 2026 India bought about **10 kt a month** of UAE rod, **64%** of its imported rod in FY25. Indian smelters asked the government for limits.
- On **28 February 2026**, war closed the Strait of Hormuz. UAE rod imports went from 9.3 kt in February to 2.3 kt in March and 0.18 kt in April.
- May–Aug 2026: **0.39 kt a month, −97%** on a year earlier. Other countries sent only 19% more, so India's total rod imports fell 65%.

**The honest conclusion:** this data **cannot** say what zero duty alone would have done, because the war hit first. What it does show is risk: about two-thirds of imported rod came through one route, and it shut within weeks.

*SQL: `v_rod_uae_monthly`. Sources for the events: Reuters (May 2026), PTI/Business Standard (Oct 2025), Gulf News and Dawn (Mar 2026).*

## 6. Scrap: the fastest-growing import

Scrap imports rose from 355 kt (FY25) to **467 kt (FY26), +31%**, in the first full year after the import duty on copper scrap was removed (Budget, Feb 2025). In value it was $3.4 billion. It comes from more than 120 countries; the USA is the largest at 24%.

The open question is quality: in 2026, big producers and scrap-based refiners argued over whether rod made from scrap should meet the same official standard (Reuters, May 2026).

## 7. Price vs volume: most "growth" is copper

A cable maker passes the copper price on, so revenue rises with copper even if it sells no more cable.

Real growth ≈ (1 + revenue growth) ÷ (1 + copper share × copper price growth) − 1

| Q2 FY27 vs Q2 FY26 | Revenue | Copper (₹) | Real growth (copper = 55% of sales) |
|---|---|---|---|
| Finolex Cables | +65% | +58% | +25% |
| Precision Wires | +59% | +58% | +21% |
| Polycab | +53% | +58% | +16% |
| RR Kabel | +52% | +58% | +15% |
| KEI | +39% | +58% | +5% |
| Havells | +35% | +58% | +2% |

*Copper's share of sales is not published, so it is a slider on the site. The ranking above doesn't change with the slider; the levels do.*

## 8. Who handles price swings

| Group | EBITDA margin, Q2 FY24 → Q2 FY27 |
|---|---|
| Hindustan Copper (miner) | 32% → 60% |
| Cable & wire makers (average of 5) | 9.8% → 10.4% |
| AC makers (average of 3, first 4 vs last 4 quarters) | 5.9% → 5.9% |

- The **miner** gains almost one-for-one from a higher price, because its costs barely move.
- **Cable makers** pass costs on within weeks, so their margins stayed steady.
- **AC makers'** margins are thin and seasonal, but **did not fall on average**. One AC maker had said it struggled to pass costs on; the numbers don't show it yet. My starting guess was wrong, and the site says so.

## 9. Data centres: small, and the uncertainty is copper per MW

Scenario (5 years): 1,500–5,000 MW built, at 12–40 tonnes of copper per MW.

- Middle case: 2,500 MW × 27 t = **67,500 t**, about **0.7%** of yearly demand.
- High case: about **2%**.

Moving the tonnes-per-MW slider changes the answer as much as moving capacity, so that is where the real uncertainty sits.

---

## Recommendations for a cable maker

1. **Price every order off the copper price.** Pass-through is why cable makers' margins held while copper rose 46% in rupees.
2. **Keep a second rod supplier.** Two-thirds of imported rod came through one route, and it shut within weeks.
3. **Manage the rupee as well as copper.** A fifth of last year's rise in the rupee price was currency.
4. **Use aluminium where size allows.** For the same job, aluminium metal costs about a tenth as much at current prices, but the cable is wider and the joints need care.

## Data check I trust most

What India actually paid per tonne of imported refined copper (trade data) tracks the world price (World Bank) within 10% in 40 of 53 months since Apr 2022. The two come from completely different sources. The gaps are mostly timing: a cargo is priced when bought and counted when it lands.
