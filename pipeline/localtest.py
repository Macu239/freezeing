import os
from dotenv import load_dotenv
from groq import Groq

load_dotenv()  # reads pipeline/.env
client = Groq(api_key=os.environ["GROQ_API_KEY"])
resp = client.chat.completions.create(
    model=os.environ.get("GROQ_MODEL", "qwen/qwen3.8-27b"),
    messages=[{"role": "user", "content": "用一句話說：台北捷運有幾條主要路線？"}],
    max_tokens=300,
    reasoning_effort="low", 
)
print(resp.choices[0].message.content)