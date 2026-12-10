"""Where the raw UN Comtrade responses live.

Every API response is a JSON file. Old ones are packed into one archive,
data/raw/trade/comtrade_raw.zip, so the repository stays small (about 70 MB of JSON
compresses to under 3 MB). New downloads land as loose files in data/raw/trade/comtrade/
until `python src/rawstore.py` packs them in.

A loose file with the same name as one in the archive wins, because it is newer.
"""
import json, zipfile
from config import RAW

FOLDER = RAW / "trade" / "comtrade"
ARCHIVE = RAW / "trade" / "comtrade_raw.zip"


def archive_names():
    if not ARCHIVE.exists():
        return set()
    with zipfile.ZipFile(ARCHIVE) as z:
        return {n for n in z.namelist() if n.endswith(".json")}


def all_names():
    loose = {p.name for p in FOLDER.glob("*.json")} if FOLDER.exists() else set()
    return archive_names() | loose


def read(name):
    """Returns one saved response as a dict (loose file first, then the archive), or None."""
    p = FOLDER / name
    if p.exists():
        return json.loads(p.read_text(encoding="utf-8"))
    if ARCHIVE.exists():
        with zipfile.ZipFile(ARCHIVE) as z:
            if name in z.namelist():
                return json.loads(z.read(name).decode("utf-8"))
    return None


def payloads():
    """Yields (file name, dict) for every saved trade response, loose files overriding the archive."""
    loose = {p.name: p for p in FOLDER.glob("*.json")} if FOLDER.exists() else {}
    if ARCHIVE.exists():
        with zipfile.ZipFile(ARCHIVE) as z:
            for n in sorted(z.namelist()):
                if n.endswith(".json") and n not in loose and n != "partnerAreas.json":
                    yield n, json.loads(z.read(n).decode("utf-8"))
    for n, p in sorted(loose.items()):
        if n != "partnerAreas.json":
            yield n, json.loads(p.read_text(encoding="utf-8"))


def pack():
    """Moves loose JSON files into the archive (replacing older copies) and deletes the loose files."""
    loose = sorted(FOLDER.glob("*.json")) if FOLDER.exists() else []
    if not loose:
        print("[rawstore] nothing to pack")
        return
    keep = {}
    if ARCHIVE.exists():
        with zipfile.ZipFile(ARCHIVE) as z:
            keep = {n: z.read(n) for n in z.namelist()}
    for p in loose:
        keep[p.name] = p.read_bytes()
    tmp = ARCHIVE.with_suffix(".tmp")
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for n in sorted(keep):
            z.writestr(n, keep[n])
    tmp.replace(ARCHIVE)
    for p in loose:
        p.unlink()
    print(f"[rawstore] packed {len(loose)} file(s); archive now holds {len(keep)} ({ARCHIVE.stat().st_size / 1e6:.1f} MB)")


if __name__ == "__main__":
    pack()
