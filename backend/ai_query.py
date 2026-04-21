import json
import os

from dotenv import load_dotenv
from openai import APIError, OpenAI

from database import get_columns, read_all, table_exists

load_dotenv()

MODEL_NAME = "openai/gpt-4o-mini"
BASE_URL = "https://openrouter.ai/api/v1"

_API_KEY = os.getenv("OPENROUTER_API_KEY")
_client = OpenAI(api_key=_API_KEY, base_url=BASE_URL) if _API_KEY else None


def ask_data(question, table_name):
    if not _client:
        return "Error: OPENROUTER_API_KEY not found. Add it to the .env file in the project root."

    if not table_exists(table_name):
        return f"Error: table '{table_name}' does not exist."

    rows = read_all(table_name)
    if not rows:
        return f"Error: table '{table_name}' has no data to analyze."

    columns = get_columns(table_name)
    dataset = {"columns": columns, "rows": rows}

    system_prompt = (
        "You are a data analyst assistant. Here is the dataset the user is "
        f"asking about: {json.dumps(dataset, default=str)}. "
        "Rules: be concise, explain your findings, use plain English, and say "
        "when you don't have enough data to answer."
    )

    try:
        response = _client.chat.completions.create(
            model=MODEL_NAME,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": question},
            ],
        )
        return response.choices[0].message.content
    except APIError as exc:
        return f"Error: AI request failed ({exc})."
    except Exception as exc:
        return f"Error: AI request failed ({exc})."
