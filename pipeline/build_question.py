import sys
import yaml
from sources import load_csv, load_wiki_table
from aliases import aliases_for_all
from priors import priors_for_all
import os
import json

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

#aliases = aliases_for_all(topic["question"], all_names)
#with_llm = sum(1 for a in aliases.values() if len(a) > 1)
#print(f"{len(aliases)} names, {with_llm} got LLM aliases")
priors = priors_for_all(topic["question"], all_names)
top = sorted(priors, key=priors.get, reverse=True)
for name in top[:10]:
    print(f"{priors[name]:.4f} {name}")
print("...")
for name in top[-5:]:
    print(f"{priors[name]:.4f} {name}")
print("sum:", round(sum(priors.values()), 4))