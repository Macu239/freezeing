import time
from groq import RateLimitError
from llm import ask_llm, parse_json


def suggest_aliases(question, names, suffix):
    """Ask the LLM to suggest aliases for a question."""
    name_list = "\n".join(names)
    suffix_rule = f"\n- 不要只是加上「{suffix}」字" if suffix else ""
    prompt = f"""題目：「{question}」
以下每一行是一個正確答案：
{name_list}
請為每個答案列出台灣玩家「實際上會打的」其他說法，例如常見簡稱或俗稱。
規則：
- 只列出真的常見的說法，不要自己發明
- 不要列出答案本身{suffix_rule}
- 不要列出英文
- 每個答案最多 3 個；沒有就給空陣列
- 只輸出 JSON，不要任何其他文字

格式範例：
{{"答案1": ["簡稱1"], "答案2": []}}"""
    return ask_llm(prompt, max_tokens=2000)


def parse_aliases(reply, batch, all_names, suffix):
    """Turn the LLM's JSON reply into {name: [aliases]}, dropping bad aliases."""
    data = parse_json(reply)
    if not isinstance(data, dict):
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
            if alias == name or alias in all_names or alias in clean:
                continue
            if len(alias) > 12 or any("a" <= c.lower() <= "z" for c in alias):
                continue
            clean.append(alias)
        if suffix and not name.endswith(suffix) and name + suffix not in clean:
            clean.append(name + suffix)
        result[name] = clean
    return result


def aliases_for_all(question, names, suffix="", batch_size=25, pause=60):
    """Run suggest_aliases over all names in batches, waiting between batches."""
    names = sorted(names)
    all_aliases = {}
    for start in range(0, len(names), batch_size):
        batch = names[start:start + batch_size]
        print(f"batch {start // batch_size + 1}: {len(batch)} names")
        try:
            reply = suggest_aliases(question, batch, suffix)
        except RateLimitError:
            print(f"rate limited, waiting {pause}s and retrying once")
            time.sleep(pause)
            reply = suggest_aliases(question, batch, suffix)
        all_aliases.update(parse_aliases(reply, batch, set(names), suffix))
        if start + batch_size < len(names):
            time.sleep(pause)
    return all_aliases
