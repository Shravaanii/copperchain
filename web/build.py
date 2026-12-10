"""Builds the website: joins web/src (HTML, CSS, JS) + web/data (JSON snapshots) + the SQLite database
into ONE self-contained file, site/index.html, which GitHub Pages serves.

    python web/build.py

Nothing is downloaded at view time except fonts and three.js: the SQL engine (sql.js, MIT licence)
and a compressed copy of data/copperchain.db are embedded, so Data & SQL and Ask AI (offline mode)
work on any static host.
"""
import json, re, gzip, base64, urllib.parse, sqlite3, tempfile, os, glob
from pathlib import Path
W = Path(__file__).resolve().parent          # web/
ROOT = W.parent
DB = ROOT / "data" / "copperchain.db"
OUT = ROOT / "site" / "index.html"
rd = lambda p: (W / p).read_text(encoding="utf-8")

# Colour literals are mapped to CSS variables so one page supports dark and light mode.
VM={'#f5f5f7':'var(--ink)','#f5f2ee':'var(--ink)','#a1a1a6':'var(--mut)','#9d978f':'var(--mut)','#6e6e73':'var(--dim)','#5d5852':'var(--dim)','#050506':'var(--bg)','#050505':'var(--bg)',
 '#0a0a0c':'var(--card)','#0b0b0d':'var(--card)','#0c0c0e':'var(--card)','#0e0d0c':'var(--card)','#090908':'var(--card)','#0f0f12':'var(--card)','#111114':'var(--card)','#060607':'var(--inset)','#070708':'var(--inset)','#141418':'var(--mapnull)','#15130f':'var(--mapnull)',
 '#1d1d22':'var(--track)','#26262b':'var(--track)','#1b120c':'var(--cuwash)','rgba(5,5,6,.82)':'var(--tbg)','rgba(5,5,6,.9)':'var(--tbg)'}
for a in ['.03','.035','.04']: VM['rgba(255,255,255,%s)'%a]='var(--fill1)'
for a in ['.05','.06','.07']: VM['rgba(255,255,255,%s)'%a]='var(--fill2)'
for a in ['.08','.09','.1','.11','.12']: VM['rgba(255,255,255,%s)'%a]='var(--fill3)'
def T(src,full=True):
    src=re.sub(r"(fillStyle|strokeStyle)\s*=\s*'([^'$`]+)'",lambda m:"%s=TC('%s')"%(m[1],m[2]),src)
    src=re.sub(r"addColorStop\(([^,()]+),\s*'([^']+)'\)",lambda m:"addColorStop(%s,TC('%s'))"%(m[1],m[2]),src)
    if not full: return src
    src=re.sub(r'\b(fill|stroke)="(#[0-9a-fA-F]{3,6}|rgba\(255,255,255,[.\d]+\))"',lambda m:'style="%s:%s"'%(m[1],VM[m[2]]) if m[2] in VM else m[0],src)
    for k in sorted(VM,key=len,reverse=True): src=src.replace("TC('%s')"%k,"TC('%s')"%('\x00'+k))
    for k in sorted(VM,key=len,reverse=True): src=src.replace(k,VM[k])
    return src.replace('\x00','')


# If daily LME data is removed (gx.json "lme": []), show the last 9 World Bank monthly averages instead.
LME_FALLBACK = ("if(!GX.lme||!GX.lme.length){const M=WB.M,C=WB.S.CU,n=M.length,st=(GX.stocks&&GX.stocks.lme||343.825)*1000;"
                "GX.lme=[];for(let i=n-9;i<n;i++)GX.lme.push([M[i]+'-15',C[i],C[i],st]);"
                "GX.snap.lmeCash=C[n-1];GX.snap.lme3m=C[n-1];GX.lmeSrc='World Bank monthly average copper price (daily LME data not shown).';}")

def compact_db():
    """VACUUM a copy of the database so the embedded copy is as small as possible."""
    tmp = Path(tempfile.gettempdir()) / "cc_site.db"
    if tmp.exists(): tmp.unlink()
    con = sqlite3.connect(DB); con.execute(f"VACUUM INTO '{tmp}'"); con.close()
    b = tmp.read_bytes(); tmp.unlink(); return b

def strings():
    """i18n: web/i18n/<lang>.txt holds 'index<TAB>translation' lines for web/i18n/strings_en.json."""
    en = [x[0] for x in json.loads(rd("i18n/strings_en.json"))]
    out = {}
    for p in sorted(glob.glob(str(W / "i18n" / "*.txt"))):
        d = {}
        for ln in open(p, encoding="utf-8"):
            ln = ln.rstrip("\n")
            if "\t" not in ln: continue
            i, tx = ln.split("\t", 1); i = int(i)
            if tx.strip() and tx.strip() != en[i]: d[en[i]] = tx.strip()
        out[Path(p).stem] = d
    return out

def main():
    s = T(rd("src/shell.html"))
    s = s.replace("<head>", "<head>\n<script>/* Ask AI server: paste your Cloudflare Worker URL between the quotes (see worker/README.md) */window.CC_AI_URL='';</script>\n<script>/*__THEME__*/</script>", 1)
    s = s.replace("<style>/*__HOMECSS__*/</style>", "<style>/*__HOMECSS__*/</style>\n<style>/*__POLISHCSS__*/</style>\n<style>/*__THEMECSS__*/</style>\n<style>/*__HOME3CSS__*/</style>")
    s = s.replace("<script>/*__HOME2__*/</script>", "<script>/*__HOME2__*/</script>\n<script>/*__HERO3D__*/</script>\n<script>/*__X6__*/</script>\n<script>/*__SQLJS__*/</script>\n<script>/*__X7__*/</script>\n<script>/*__POLISH__*/</script>\n<script>/*__I18ND__*/</script>\n<script>/*__I18N__*/</script>")
    ai_url = os.environ.get("CC_AI_URL", "").strip()
    if ai_url: s = s.replace("window.CC_AI_URL='';", f"window.CC_AI_URL='{ai_url}';")
    news = W / "data" / "news.json"
    rep = {"/*__DATA__*/": rd("data/data.js") + ("\nwindow.NEWS_JSON=" + news.read_text(encoding="utf-8") + ";" if news.exists() else ""),
           "/*__WB__*/": "window.WB=" + rd("data/wb.json") + ";",
           "/*__SQL__*/": "window.SQ=" + rd("data/sqlinfo.json") + ";",
           "/*__GX__*/": "window.GX=" + rd("data/gx.json") + ";" + LME_FALLBACK + "window.TR=" + rd("data/trade.json") + ";window.MAP=" + rd("data/map.json") + ";",
           "/*__ML__*/": "window.ML=" + rd("data/ml.json") + ";window.CCSCHEMA=" + json.dumps(rd("data/schema.txt")) + ';window.CCDB64="' + base64.b64encode(gzip.compress(compact_db(), 9)).decode() + '";',
           "/*__HOMECSS__*/": T(rd("src/home.css")), "/*__POLISHCSS__*/": T(rd("src/polish.css")),
           "/*__THEMECSS__*/": rd("src/theme.css"), "/*__HOME3CSS__*/": rd("src/home3.css"),
           "/*__THEME__*/": rd("src/theme.js"), "/*__HERO3D__*/": rd("src/hero3d.js"), "/*__X6__*/": rd("src/x6.js"),
           "/*__X7__*/": T(rd("src/x7.js")), "/*__POLISH__*/": rd("src/polish.js"), "/*__I18N__*/": rd("src/i18n.js"),
           "/*__I18ND__*/": "window.I18N=" + json.dumps(strings(), ensure_ascii=False, separators=(",", ":")) + ";",
           "/*__SQLJS__*/": rd("vendor/sql-wasm.js").replace("</script", "<\\/script") + ';window.SQLJS_WASM_B64="' + base64.b64encode((W / "vendor" / "sql-wasm.wasm").read_bytes()).decode() + '";',
           "/*__FAV__*/": "data:image/svg+xml," + urllib.parse.quote(rd("fav.svg"))}
    for k in ["core", "s1", "supply", "s2", "s3", "s4a", "s4b", "s4c", "site", "news", "x1", "x2", "x3", "x4", "x5", "home", "home2"]:
        rep["/*__%s__*/" % k.upper()] = T(rd(f"src/{k}.js"), full=(k != "supply"))
    for k, v in rep.items(): s = s.replace(k, v)
    left = re.findall(r"/\*__[A-Z0-9]+__\*/", s)
    assert not left, f"unfilled placeholders: {left}"
    OUT.parent.mkdir(exist_ok=True); OUT.write_text(s, encoding="utf-8")
    print(f"built {OUT.relative_to(ROOT)}  ({len(s)/1e6:.2f} MB)")

if __name__ == "__main__":
    main()
