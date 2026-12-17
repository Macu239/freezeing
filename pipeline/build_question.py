import sys
import yaml
import pandas as pd
import requests
from io import StringIO
from dotenv import load_dotenv
from groq import Groq
import os
import json
import time
from groq import RateLimitError

#helper functions
def load_csv(src):
    """Read the MRT CSV and return the unique Chinese station names."""
    df = pd.read_csv(src["path"], encoding="utf-8-sig")
    parts = df[src["column"]].str.extract(r"\{([^,]+),([^}]+)\}")
    names = parts[0].str.strip()
    return sorted(set(names.dropna()))

HEADERS = {"User-Agent": "niche-guide-pipeline/0.1 (personal project)"}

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


load_dotenv()  # reads pipeline/.env
client = Groq(api_key=os.environ["GROQ_API_KEY"])
MODEL = os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b")
SYSTEM = "你是台灣人。只使用台灣繁體中文回答，不要使用簡體字。"
def ask_llm(prompt, max_tokens=900):
    """Send one prompt to Groq and return the reply text."""
    resp = client.chat.completions.create(
        model=MODEL,
        messages=[
            {"role": "system", "content": SYSTEM},
            {"role": "user", "content": prompt},
        ],
        max_tokens=max_tokens,
        temperature=0,
        reasoning_effort="low",
    )
    return resp.choices[0].message.content
def suggest_aliases(question, names):
    """Ask the LLM to suggest aliases for a question."""
    name_list = "\n".join(names)
    prompt = f"""題目：「{question}」
    以下每一行是一個正確答案：
    {name_list}
    請為每個答案列出台灣玩家「實際上會打的」其他說法，例如常見簡稱或俗稱。
    規則：
    - 只列出真的常見的說法，不要自己發明
    - 不要列出答案本身，也不要只是加上「站」字
    - 不要列出英文
    - 每個答案最多 3 個；沒有就給空陣列
    - 只輸出 JSON，不要任何其他文字

    格式範例：
    {{"台北車站": ["北車"], "動物園": []}}"""
    return ask_llm(prompt, max_tokens=900)



def parse_aliases(reply, batch, all_names):
    """Turn the LLM's JSON reply into {name: [aliases]}, dropping bad aliases."""
    text = reply.strip().removeprefix("```json").removeprefix("```").removesuffix("```")
    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        print("could not parse reply:", reply[:200])
        return {name: [] for name in batch}

    result = {}
    for name in batch:
        suggested = data.get(name, [])
        if not isinstance(suggested, list):
            suggested = []
        clean = []
        for alias in suggested:
            if not isinstance(alias, str):
                continue
            alias = alias.strip()
            if alias == name or alias in all_names:
                continue
            if len(alias) > 12 or any("a" <= c.lower() <= "z" for c in alias):
                continue
            clean.append(alias)
        if not name.endswith("站"):
            clean.append(name + "站")
        result[name] = clean
    return result


def aliases_for_all(question, names, batch_size=25, pause=60):
    """Run suggest_aliases over all names in batches, waiting between batches."""
    names = sorted(names)
    all_aliases = {}
    for start in range(0, len(names), batch_size):
        batch = names[start:start + batch_size]
        print(f"batch {start // batch_size + 1}: {len(batch)} names")
        try:
            reply = suggest_aliases(question, batch)
        except RateLimitError:
            print(f"rate limited, waiting {pause}s and retrying once")
            time.sleep(pause)
            reply = suggest_aliases(question, batch)
        all_aliases.update(parse_aliases(reply, batch, set(names)))
        if start + batch_size < len(names):
            time.sleep(pause)
    return all_aliases

#script
topic_path = sys.argv[1]
with open(topic_path, encoding="utf-8") as f:
    topic = yaml.safe_load(f)

all_names = set()
for src in topic["sources"]:
    if src["type"] == "csv":
        names = load_csv(src)
    elif src["type"] == "wiki_table":
        names = load_wiki_table(src)
    else:
        raise ValueError(f"unknown source type: {src['type']}")
    print(src["type"], len(names))
    all_names.update(names)

print("total unique:", len(all_names), "expected:", topic["expected_count"])
if len(all_names) != topic["expected_count"]:
    raise SystemExit("count mismatch: check the sources or update expected_count")

aliases = aliases_for_all(topic["question"], all_names)
with_llm = sum(1 for a in aliases.values() if len(a) > 1)
print(f"{len(aliases)} names, {with_llm} got LLM aliases")


