# Permission request for LME daily prices (Westmetall)

The site's daily LME cash, 3-month and stock figures (Sep–Dec 2026) were copied from Westmetall's public LME page. Westmetall republishes LME official prices. Ask before showing them on a public site.

**Send to:** the contact address on https://www.westmetall.com (Impressum / Kontakt page)
**Subject:** Permission to show LME copper prices from your site in a student portfolio project

> Dear Westmetall team,
>
> I am a computer science graduate from Mumbai building a free, non-commercial portfolio website about the copper market ("CopperChain", https://shravaanii.github.io/copperchain).
>
> I would like to show a small table and chart of daily LME copper cash, 3-month prices and LME stocks for September–December 2026, taken from your public LME page, with a clear credit and link to westmetall.com on every chart. There are no ads and no paid features, and I will not redistribute bulk data.
>
> Could you let me know whether this is acceptable, and whether you would like the credit worded in a particular way? If you prefer I do not use it, I will remove it right away.
>
> Thank you for your time.
>
> Kind regards,
> Shravani Chavan
> shravanichavan308@gmail.com · linkedin.com/in/shravani-chavan-

## If they say no (or don't reply in 2 weeks)

1. Open `web/data/gx.json`.
2. Set `"lme": []` and change `"lmeSrc"` to `"LME daily data removed; showing World Bank monthly averages"`.
3. Commit and push. The dashboard falls back to World Bank monthly prices, which are free to republish with credit.
