from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import os
import re
import socket
import urllib.error
import urllib.request


ROOT = Path(__file__).resolve().parent
OPENAI_URL = "https://api.openai.com/v1/responses"
DEFAULT_MODEL = "gpt-5.4-nano"
DEFAULT_RESEARCH_MODEL = "gpt-5.4-mini"
SESSION_API_KEY = None
MODEL_CHOICES = {
    "fast": "gpt-5.4-nano",
    "balanced": "gpt-5.4-mini",
    "deep": "gpt-5.4",
    "code": "gpt-5.4",
}


def load_dotenv():
    # Optional fallback for people who prefer an OS/local env file. The in-app
    # key form below only keeps the key in server memory for this run.
    env_path = ROOT / ".env.local"
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key == "OPENAI_MODEL" and value == "gpt-4.1-mini":
            value = DEFAULT_MODEL
        os.environ.setdefault(key, value)


def get_api_key():
    return SESSION_API_KEY or os.environ.get("OPENAI_API_KEY")


def set_session_api_key(api_key):
    global SESSION_API_KEY
    SESSION_API_KEY = api_key


def save_api_key_to_env(api_key):
    env_path = ROOT / ".env.local"
    existing = {}
    if env_path.exists():
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, value = line.split("=", 1)
                existing[key.strip()] = value.strip()
    existing["OPENAI_API_KEY"] = api_key
    existing.setdefault("OPENAI_MODEL", DEFAULT_MODEL)
    env_path.write_text(
        "\n".join(f"{key}={value}" for key, value in existing.items()) + "\n",
        encoding="utf-8",
    )
    os.environ["OPENAI_API_KEY"] = api_key
    os.environ.setdefault("OPENAI_MODEL", DEFAULT_MODEL)


def clear_session_api_key():
    global SESSION_API_KEY
    SESSION_API_KEY = None


def extract_text(response):
    if isinstance(response.get("output_text"), str):
        return response["output_text"].strip()

    parts = []
    for item in response.get("output", []):
        if item.get("type") != "message":
            continue
        for content in item.get("content", []):
            if content.get("type") == "output_text" and content.get("text"):
                parts.append(content["text"])
    return "\n".join(parts).strip()


def parse_json_object(text):
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if not match:
            raise
        return json.loads(match.group(0))


def research_to_event(result):
    title = result.get("title") or "Application deadline"
    deadline_date = result.get("deadline_date")
    deadline_time = result.get("deadline_time") or "23:59"
    all_day = bool(result.get("all_day", True))

    if deadline_date and re.match(r"^\d{4}-\d{2}-\d{2}$", deadline_date):
        year, month, day = map(int, deadline_date.split("-"))
        if all_day:
            hour, minute = 23, 59
        else:
            hour, minute = map(int, deadline_time.split(":"))
        start = f"{year:04d}-{month:02d}-{day:02d}T{hour:02d}:{minute:02d}:00"
    else:
        start = None

    source_url = result.get("source_url")
    notes = result.get("notes") or ""
    if source_url:
        notes = f"{notes}\nSource: {source_url}".strip()

    return {
        "title": title,
        "start": start,
        "duration": "all day" if all_day else (result.get("duration") or "1 hr"),
        "description": notes or "Research result. Verify before adding.",
        "location": None,
        "attendees": result.get("program") or None,
        "allDay": all_day,
        "sourceUrl": source_url,
        "sourceTitle": result.get("source_title") or "Source",
        "confidence": result.get("confidence") or "unknown",
    }


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        if self.path == "/api/key-status":
            self.send_json({
                "configured": bool(get_api_key()),
                "source": "session" if SESSION_API_KEY else ("environment" if os.environ.get("OPENAI_API_KEY") else None),
            })
            return
        super().do_GET()

    def do_DELETE(self):
        if self.path == "/api/key":
            clear_session_api_key()
            self.send_json({"configured": bool(get_api_key())})
            return
        self.send_error(404, "Not found")

    def do_POST(self):
        if self.path == "/api/key":
            self.handle_key_save()
            return
        if self.path == "/api/chat":
            self.handle_chat()
            return
        if self.path == "/api/research-deadline":
            self.handle_research_deadline()
            return
        self.send_error(404, "Not found")

    def read_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def handle_key_save(self):
        try:
            body = self.read_json()
            api_key = str(body.get("apiKey", "")).strip()
            if not api_key.startswith("sk-"):
                self.send_json({"error": "That does not look like an OpenAI API key."}, 400)
                return
            remember = bool(body.get("remember"))
            if remember:
                save_api_key_to_env(api_key)
                clear_session_api_key()
                self.send_json({"configured": True, "source": "environment"})
            else:
                set_session_api_key(api_key)
                self.send_json({"configured": True, "source": "session"})
        except Exception as exc:
            self.send_json({"error": str(exc)}, 500)

    def handle_chat(self):
        key = get_api_key()
        if not key:
            self.send_json({"needsKey": True, "error": "OpenAI API key is not configured."}, 401)
            return

        try:
            body = self.read_json()
            user_text = str(body.get("message", "")).strip()
            history = body.get("history", [])
            mode = str(body.get("mode", "planner")).strip().lower()
            model_choice = str(body.get("model", "balanced")).strip().lower()
            if not user_text:
                self.send_json({"error": "Message is required."}, 400)
                return

            input_items = []
            for msg in history[-12:]:
                role = msg.get("role")
                content = str(msg.get("content", "")).strip()
                if role in {"user", "assistant"} and content:
                    input_items.append({"role": role, "content": content})
            input_items.append({"role": "user", "content": user_text})

            mode_instruction = (
                "Developer Mode is active. Act like a project/design/code brainstorming partner. "
                "Help shape product ideas, implementation plans, architecture, debugging paths, and UI decisions. "
                "Be practical, ask separated clarifying questions only when they materially change the next step, "
                "and prefer concrete options, tradeoffs, and next actions."
                if mode == "developer"
                else
                "Planner Mode is active. Focus on calendar, deadlines, school, documents, tasks, and personal planning. "
                "Keep scheduling suggestions easy to review before anything is added."
            )

            selected_model = MODEL_CHOICES.get(model_choice, DEFAULT_MODEL)
            payload = {
                "model": os.environ.get("OPENAI_MODEL", selected_model),
                "instructions": (
                    "You are Ant.AI, Antony's warm, concise calendar and productivity copilot. "
                    f"{mode_instruction} "
                    "Answer conversationally in plain text. If the user asks to schedule, remind, "
                    "plan, or add something, explain what you drafted and ask for confirmation. "
                    "Use short paragraphs. When asking multiple questions, put each question on its own numbered line. "
                    "Use **bold** sparingly for key terms. "
                    "Do not claim that you changed a real calendar, sent email, or accessed private docs."
                ),
                "input": input_items,
                "store": False,
            }

            request = urllib.request.Request(
                OPENAI_URL,
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Authorization": f"Bearer {key}",
                    "Content-Type": "application/json",
                },
                method="POST",
            )
            with urllib.request.urlopen(request, timeout=60) as response:
                data = json.loads(response.read().decode("utf-8"))

            reply = extract_text(data)
            self.send_json({"reply": reply or "I got an empty response back from GPT."})
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")
            message = detail
            code = None
            try:
                api_error = json.loads(detail).get("error", {})
                message = api_error.get("message", detail)
                code = api_error.get("code")
            except Exception:
                pass
            if code == "insufficient_quota":
                message = "The key works, but this OpenAI account is out of API quota or billing is not enabled."
            self.send_json({"error": message, "code": code}, 502)
        except Exception as exc:
            self.send_json({"error": str(exc)}, 500)

    def handle_research_deadline(self):
        key = get_api_key()
        if not key:
            self.send_json({"needsKey": True, "error": "OpenAI API key is not configured."}, 401)
            return

        try:
            body = self.read_json()
            query = str(body.get("message", "")).strip()
            if not query:
                self.send_json({"error": "Research query is required."}, 400)
                return

            payload = {
                "model": os.environ.get("OPENAI_RESEARCH_MODEL", DEFAULT_RESEARCH_MODEL),
                "tools": [{"type": "web_search"}],
                "tool_choice": "auto",
                "reasoning": {"effort": "medium"},
                "instructions": (
                    "You research admissions and application deadlines. Prefer official university, department, "
                    "graduate school, or application portal pages. If the user asks for an MS/graduate program and does "
                    "not explicitly say online, prefer the on-campus/in-person program over online/CVN. If an official page "
                    "mentions both on-campus and online deadlines, choose the on-campus deadline unless the user explicitly "
                    "asked for online, and explain both dates in notes. If an official page gives the latest published cycle "
                    "but not the user's requested future cycle, still return found=true using the latest published regular/final "
                    "deadline date, set confidence=low, and make the title start with 'Latest published:'. Explain in notes that "
                    "this is not the requested cycle. If an official page gives a recurring annual deadline without a year, infer "
                    "the requested admissions/cycle year when the user gives one, set confidence=medium, and explain that inference "
                    "in notes. If there are priority and regular/final deadlines and the user does not specify priority, choose the "
                    "regular/final deadline for the draft and mention the priority deadline in notes. Only return found=false when "
                    "no official or highly authoritative source supports any relevant deadline date. Return only JSON."
                ),
                "input": (
                    "Find the relevant school/program application deadline in this request and cite the best source. "
                    "Today is 2026-05-22. Return exactly this JSON shape with no markdown: "
                    "{\"found\": boolean, \"school\": string|null, \"program\": string|null, "
                    "\"title\": string|null, \"deadline_date\": \"YYYY-MM-DD\"|null, "
                    "\"deadline_time\": \"HH:MM\"|null, \"timezone\": string|null, \"all_day\": boolean, "
                    "\"confidence\": \"high\"|\"medium\"|\"low\", \"source_url\": string|null, "
                    "\"source_title\": string|null, \"notes\": string}. "
                    f"Request: {query}"
                ),
                "store": False,
            }

            request = urllib.request.Request(
                OPENAI_URL,
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Authorization": f"Bearer {key}",
                    "Content-Type": "application/json",
                },
                method="POST",
            )
            with urllib.request.urlopen(request, timeout=35) as response:
                data = json.loads(response.read().decode("utf-8"))

            text = extract_text(data)
            result = parse_json_object(text)
            event = research_to_event(result) if result.get("found") else None

            if event and not event.get("start"):
                event = None
                result["found"] = False
                result["notes"] = (result.get("notes") or "Found a source, but not a concrete date.")

            reply = (
                f"I found a likely deadline from {result.get('source_title') or 'the source'}."
                if result.get("found")
                else f"I could not find a clear official deadline. {result.get('notes') or 'I would not add this without a better source.'}"
            )
            self.send_json({"reply": reply, "research": result, "event": event})
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")
            message = detail
            code = None
            try:
                api_error = json.loads(detail).get("error", {})
                message = api_error.get("message", detail)
                code = api_error.get("code")
            except Exception:
                pass
            self.send_json({"error": message, "code": code}, 502)
        except (TimeoutError, socket.timeout):
            self.send_json({
                "error": "Research took too long. Try a narrower query, like the exact school, program, and on-campus/online.",
                "code": "research_timeout",
            }, 504)
        except Exception as exc:
            self.send_json({"error": str(exc)}, 500)

    def send_json(self, payload, status=200):
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)


if __name__ == "__main__":
    load_dotenv()
    port = int(os.environ.get("PORT", "5173"))
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"Serving Ant.AI on http://127.0.0.1:{port}/")
    server.serve_forever()
