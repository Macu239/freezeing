import os
import json
from dotenv import load_dotenv
from groq import Groq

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
    print(f"  tokens: in {resp.usage.prompt_tokens}, out {resp.usage.completion_tokens}")
    return resp.choices[0].message.content


def parse_json(reply):
    """Strip code fences from an LLM reply and parse it as JSON; return None if it fails."""
    text = reply.strip().removeprefix("```json").removeprefix("```").removesuffix("```")
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        print("could not parse reply:", reply[:200])
        return None
