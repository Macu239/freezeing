import pandas as pd
import requests
from io import StringIO

HEADERS = {"User-Agent": "niche-guide-pipeline/0.1 (personal project)"}


def load_csv(src):
    """Read the MRT CSV and return the unique Chinese station names."""
    df = pd.read_csv(src["path"], encoding="utf-8-sig")
    parts = df[src["column"]].str.extract(r"\{([^,]+),([^}]+)\}")
    names = parts[0].str.strip()
    return sorted(set(names.dropna()))


def load_wiki_table(src):
    """Read one Wikipedia table and return the names of operating stations."""
    html = requests.get(src["url"], headers=HEADERS, timeout=30).text
    t = pd.read_html(StringIO(html))[src["table"]]
    names = t[tuple(src["column"])]
    if "opened_column" in src:
        opened = t[tuple(src["opened_column"])].astype(str)
        mask = opened.str.contains("年") & ~opened.str.startswith("預計")
        names = names[mask]
    return sorted(set(names.dropna().str.strip()))
