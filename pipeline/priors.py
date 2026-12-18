import time
import random
from groq import RateLimitError
from llm import ask_llm, parse_json


def score_batch(question, batch):
    """Ask the LLM to score each name 1-5 by how many players would think of it."""
    name_list = "\n".join(batch)
    prompt = f"""題目：「{question}」
以下每一行是一個正確答案：
{name_list}
請想像一般台灣玩家看到這題，替每個答案打分數，代表有多少人會回答它：
5 = 幾乎每個人都知道，很多人第一個就想到
4 = 很有名，很多人會想到
3 = 常聽到，有些人會想到
2 = 住附近或常搭的人才會想到
1 = 很少人會想到
規則：
- 每個答案都要打分數，答案的字不要改
- 只輸出 JSON，不要任何其他文字

格式範例：
{{"答案1": 5, "答案2": 2}}"""
    reply = ask_llm(prompt, max_tokens=1500)
    data = parse_json(reply)
    if not isinstance(data, dict):
        data = {}
    scores = {}
    for name in batch:
        score = data.get(name)
        if not isinstance(score, int) or not 1 <= score <= 5:
            print(f"  no valid score for {name}, using 1")
            score = 1
        scores[name] = score
    return scores

def rank_top(question, names):
    """Ask the LLM to order a small group of names from most to least commonly answered."""
    shuffled = sorted(names)
    random.Random(0).shuffle(shuffled)
    name_list = "\n".join(shuffled)
    prompt = f"""題目：「{question}」
以下每一行是一個正確答案：
{name_list}
請想像一般台灣玩家看到這題時，第一個會想到的答案。
把這些答案從「最多人會回答」排到「最少人會回答」。
規則：
- 每個答案都要出現剛好一次，答案的字不要改
- 只輸出 JSON 陣列，不要任何其他文字

格式範例：
["答案1", "答案2", "答案3"]"""
    reply = ask_llm(prompt, max_tokens=3000)
    data = parse_json(reply)
    if not isinstance(data, list):
        data = []
    ranked = []
    for name in data:
        if isinstance(name, str) and name in names and name not in ranked:
            ranked.append(name)
    if len(ranked) < len(names):
        print(f"  top ranking matched {len(ranked)} of {len(names)}, the rest stay tied")
    return ranked


def priors_for_all(question, names, runs=3, batch_size=25, pause=15, s=1.0):
    """Score names in shuffled batches several times, then turn the totals into Zipf priors."""
    names = sorted(names)
    totals = {name: 0 for name in names}
    calls = 0
    for run in range(runs):
        shuffled = names[:]
        random.Random(run).shuffle(shuffled)
        for start in range(0, len(shuffled), batch_size):
            batch = shuffled[start:start + batch_size]
            if calls > 0:
                time.sleep(pause)
            calls += 1
            print(f"run {run + 1}/{runs}, batch {start // batch_size + 1}: {len(batch)} names")
            try:
                scores = score_batch(question, batch)
            except RateLimitError:
                print(f"rate limited, waiting 60s and retrying once")
                time.sleep(60)
                scores = score_batch(question, batch)
            for name, score in scores.items():
                totals[name] += score

    best = max(totals.values())
    top_names = [name for name in names if totals[name] == best]
    top_order = []
    if len(top_names) > 1:
        time.sleep(pause)
        print(f"ranking the top {len(top_names)} names")
        try:
            top_order = rank_top(question, top_names)
        except RateLimitError:
            print("rate limited, waiting 60s and retrying once")
            time.sleep(60)
            top_order = rank_top(question, top_names)
    tiebreak = {name: i for i, name in enumerate(top_order)}

    def sort_key(name):
        """Sort by total score (high first), then by the top-group ranking."""
        return (-totals[name], tiebreak.get(name, len(top_order)))

    return zipf_priors(names, sort_key, s)


def zipf_priors(names, sort_key, s=1.0):
    """Sort names by sort_key and give Zipf priors; names with equal keys share their weights."""
    order = sorted(names, key=sort_key)
    weights = [1 / r ** s for r in range(1, len(order) + 1)]
    total_weight = sum(weights)
    priors = {}
    i = 0
    while i < len(order):
        j = i
        while j < len(order) and sort_key(order[j]) == sort_key(order[i]):
            j += 1
        shared = sum(weights[i:j]) / (j - i)
        for name in order[i:j]:
            priors[name] = 0.95 * shared / total_weight
        i = j
    return priors