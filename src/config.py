"""Shared settings for the CopperChain pipeline. Edit here, not inside the scripts."""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
DB = ROOT / "data" / "copperchain.db"
SCHEMA = ROOT / "sql" / "copperchain_schema.sql"
SEED = ROOT / "data" / "seed"
RAW = ROOT / "data" / "raw"
CLEAN = ROOT / "data" / "clean"

# ---- Trade (UN Comtrade) -------------------------------------------------
INDIA_M49 = 699
# HS 4-digit codes to fetch. 8544 (insulated wire & cable) is NOT copper-specific
# (it includes aluminium and fibre-optic cable), so it is left out on purpose.
HS_CODES = ["2603", "7402", "7403", "7404", "7407", "7408", "7409", "7411", "7413"]
FLOWS = {"M": "import", "X": "export"}
TRADE_START = "2018-04"          # first month (FY2019 starts April 2018)
TRADE_END = "2027-03"            # last month the script will ask for; unreleased months come back empty

# ---- Dates ----------------------------------------------------------------
DATE_START = "2018-04-01"
DATE_END = "2027-03-01"

# ---- Provisional trade data (assumption A08) ------------------------------
PROVISIONAL_MONTHS = 12
