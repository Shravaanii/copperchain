"""Checks the built site/index.html: no unfilled placeholders, every inline script is valid JavaScript
(using `node --check`), and the key parts (database, SQL engine, translations) are embedded."""
import re, subprocess, sys, tempfile, pathlib
html = (pathlib.Path(__file__).resolve().parents[1] / "site" / "index.html").read_text(encoding="utf-8")
assert not re.search(r"/\*__[A-Z0-9]+__\*/", html), "unfilled placeholder"
for marker in ["window.CCDB64=", "window.SQLJS_WASM_B64=", "window.I18N=", "window.CC=", "window.ML=", "window.CC_AI_URL="]:
    assert marker in html, f"missing {marker}"
scripts = re.findall(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", html, re.S)
bad = 0
for i, js in enumerate(scripts):
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as f:
        f.write(js)
    r = subprocess.run(["node", "--check", f.name], capture_output=True, text=True)
    if r.returncode:
        bad += 1; print(f"script {i}: {r.stderr[:300]}")
print(f"{len(scripts)} inline scripts checked, {bad} with errors, page {len(html)/1e6:.2f} MB")
sys.exit(1 if bad else 0)
