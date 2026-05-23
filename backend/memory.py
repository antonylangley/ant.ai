import json
import os

from dotenv import load_dotenv
from openai import OpenAI

from ml.embedding_model import embed_text
from supabase_client import supabase

load_dotenv()

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))


def retrieve_memories(query: str, match_count: int = 8) -> list[dict]:
    query_embedding = embed_text(query)

    result = supabase.rpc("match_memories", {
        "query_embedding": query_embedding,
        "match_count": match_count
    }).execute()

    return result.data or []


def save_memory(fact: str, category: str = "general", importance: int = 3):
    embedding = embed_text(fact)

    supabase.table("memories").insert({
        "fact": fact,
        "category": category,
        "importance": importance,
        "embedding": embedding
    }).execute()


def extract_memories_from_exchange(user_message: str, assistant_message: str) -> list[dict]:
    model = os.getenv("OPENAI_MODEL")

    prompt = f"""
Extract durable long-term memories about Antony from this exchange.

Only include facts that would be useful in future conversations.
Do not include temporary details, generic statements, or one-time tasks.

Return valid JSON only in this exact format:
[
  {{
    "fact": "Antony is building a personal AI assistant called Ant.AI.",
    "category": "project",
    "importance": 4
  }}
]

If there is nothing worth remembering, return [].

User message:
{user_message}

Assistant message:
{assistant_message}
"""

    response = client.responses.create(
        model=model,
        input=prompt
    )

    text = response.output_text.strip()

    try:
        data = json.loads(text)
        if isinstance(data, list):
            return data
        return []
    except Exception:
        return []