import pandas as pd
import requests
from io import StringIO
import re
from urllib.parse import quote
from lxml import html as lxml_html

HEADERS = {"User-Agent": "niche-guide-pipeline/0.1 (personal project)"}


def load_csv(src):
    """Read the MRT CSV and return the unique Chinese station names."""
    df = pd.read_csv(src["path"], encoding="utf-8-sig")
    parts = df[src["column"]].str.extract(r"\{([^,]+),([^}]+)\}")
    names = parts[0].str.strip()
    return sorted(set(names.dropna()))


def clean_cell(text):
    """Remove footnotes like [註 2] and anything in brackets, then trim."""
    text = re.sub(r"\[[^\]]*\]", "", str(text))
    text = re.sub(r"[（(][^）)]*[）)]", "", text)
    return text.strip()


def col(c):
    """A YAML list means a multi-level header (tuple); a string is a normal column."""
    return tuple(c) if isinstance(c, list) else c


def load_wiki_table(src):
    """Read one Wikipedia table and return {name: [aliases from the table]}."""
    html = requests.get(src["url"], headers=HEADERS, timeout=30).text
    t = pd.read_html(StringIO(html))[src["table"]]
    names = t[col(src["column"])]
    keep = pd.Series(True, index=t.index)
    if "opened_column" in src:
        opened = t[col(src["opened_column"])].astype(str)
        keep = opened.str.contains("年") & ~opened.str.startswith("預計")
    alias_col = t[col(src["alias_column"])] if "alias_column" in src else None
    result = {}
    for i in t.index[keep]:
        if pd.isna(names[i]):
            continue
        name = clean_cell(names[i])
        if not name:
            continue
        result.setdefault(name, [])
        if alias_col is not None and pd.notna(alias_col[i]):
            for alias in clean_cell(alias_col[i]).split():
                if alias != name and alias not in result[name]:
                    result[name].append(alias)
    return result
def load_wiki_navbox(src):
    """Read chosen rows of a Wikipedia navbox and return the item names."""
    html = requests.get(src["url"], headers=HEADERS, timeout=30).text
    t = pd.read_html(StringIO(html))[src["table"]]
    names = set()
    for label in src["rows"]:
        match = t[t.iloc[:, 0] == label]
        if match.empty:
            raise ValueError(f"row not found in navbox: {label}")
        cell = match.iloc[0, 1]
        cell = re.sub(r"[（(][^）)]*[）)]", "", cell)
        names.update(cell.split())
    return sorted(names)


def load_manual(src):
    """Return the names written directly in the topic YAML."""
    return sorted(set(name.strip() for name in src["names"]))


CJK = re.compile(r"[一-鿿]")


def chinese_name(text):
    """Drop Latin-letter words from a name; return "" if no Chinese is left."""
    if not CJK.search(text):
        return ""
    return re.sub(r"[A-Za-z][A-Za-z'.\s]*", "", text).strip()


def load_wiki_award(src):
    """Read one award's nominee list from each edition page and return the names."""
    first, last = src["editions"]
    names = set()
    for n in range(first, last + 1):
        title = src["page"].format(n=n)
        url = "https://zh.wikipedia.org/zh-tw/" + quote(title)
        doc = lxml_html.fromstring(requests.get(url, headers=HEADERS, timeout=30).text)
        heads = [h for h in doc.xpath("//h2|//h3|//h4") if h.text_content().strip().startswith(src["heading"])]
        if not heads:
            raise ValueError(f"{title}: heading {src['heading']} not found")
        table = heads[0].xpath("following::table[1]")[0]
        for row in table.xpath(".//tr")[1:]:
            cells = [" ".join(c.text_content().split()) for c in row.xpath("./td|./th")]
            cells = [c for c in cells if c]
            if cells:
                name = chinese_name(cells[0])
                if name:
                    names.add(name)
    return sorted(names)
