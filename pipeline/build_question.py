import sys
import yaml
from sources import load_csv, load_wiki_table, load_wiki_navbox, load_manual, load_wiki_award
from aliases import aliases_for_all
from priors import priors_for_all
import os
import json

topic_path = sys.argv[1]
with open(topic_path, encoding="utf-8") as f:
    topic = yaml.safe_load(f)
HERE = os.path.dirname(os.path.abspath(__file__))
out_name = os.path.basename(topic_path).replace(".yaml", ".json")
out_path = os.path.join(HERE, "..", "data", "questions", out_name)
if os.path.exists(out_path):
    raise SystemExit(f"{out_path} already exists; delete it first to rebuild")

all_names = set()
source_aliases = {}
for src in topic["sources"]:
    if src["type"] == "csv":
        names = load_csv(src)
    elif src["type"] == "wiki_table":
        found = load_wiki_table(src)
        names = sorted(found)
        for name, extra in found.items():
            source_aliases.setdefault(name, []).extend(extra)
    elif src["type"] == "wiki_navbox":
        names = load_wiki_navbox(src)
    elif src["type"] == "manual":
        names = load_manual(src)
    elif src["type"] == "wiki_award":
        names = load_wiki_award(src)
    else:
        raise ValueError(f"unknown source type: {src['type']}")
    print(src["type"], len(names))
    all_names.update(names)

for name in topic.get("exclude", []):
    if name not in all_names:
        raise SystemExit(f"exclude: {name} is not in the sources")
    all_names.remove(name)

rename = topic.get("rename", {})
for old, new in rename.items():
    if old not in all_names:
        raise SystemExit(f"rename: {old} is not in the sources")
    all_names.remove(old)
    all_names.add(new)

print("total unique:", len(all_names), "expected:", topic["expected_count"])
if len(all_names) != topic["expected_count"]:
    raise SystemExit("count mismatch: check the sources or update expected_count")

# getting aliases from the LLM
aliases = aliases_for_all(topic["question"], all_names, suffix=topic.get("suffix", ""))
with_llm = sum(1 for a in aliases.values() if len(a) > 1)
print(f"{len(aliases)} names, {with_llm} got LLM aliases")

for old, new in rename.items():
    if old not in aliases[new]:
        aliases[new].append(old)
for name, extra in source_aliases.items():
    if name not in aliases:
        continue
    for alias in extra:
        if alias not in aliases[name] and alias not in all_names:
            aliases[name].append(alias)

owner = {}
for name in sorted(aliases):
    kept = []
    for alias in aliases[name]:
        if alias in owner:
            print(f"  alias {alias} on both {owner[alias]} and {name}, dropped from {name}")
            continue
        owner[alias] = name
        kept.append(alias)
    aliases[name] = kept
    


#Calculating priors from the LLM
priors = priors_for_all(topic["question"], all_names)
top = sorted(priors, key=priors.get, reverse=True)
for name in top[:10]:
    print(f"{priors[name]:.4f} {name}")
print("...")
for name in top[-5:]:
    print(f"{priors[name]:.4f} {name}")
print("sum:", round(sum(priors.values()), 4))

#Generate the final JSON file
order = sorted(all_names, key=priors.get, reverse=True)
answers = []
for i, name in enumerate(order, start=1):
    answers.append({
        "id": f"{i:02d}",
        "canonical": name,
        "aliases": aliases[name],
        "prior": round(priors[name], 4),
    })
with open(out_path, "w", encoding="utf-8") as f:
    json.dump({"question": topic["question"], "answers": answers}, f, ensure_ascii=False, indent=2)
print("wrote", out_path)