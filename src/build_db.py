"""Kept for backwards compatibility: builds the database with no data loaded.
Use `python src/load_all.py` for the full rebuild."""
from load_all import build_empty

if __name__ == "__main__":
    build_empty().commit()
