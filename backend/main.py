import io
import os
import re
import json
from datetime import datetime
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from openai import OpenAI
from pydantic import BaseModel
from pypdf import PdfReader

from supabase_client import supabase
from rag import (
    chunk_text,
    create_document,
    save_document_chunks,
    retrieve_relevant_chunks,
)
from memory import (
    retrieve_memories,
    extract_memories_from_exchange,
    save_memory,
)

load_dotenv()

app = FastAPI(title="Ant.AI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
OPENAI_MODEL = os.getenv("OPENAI_MODEL")


class ChatRequest(BaseModel):
    conversation_id: Optional[str] = None
    message: str


class CalendarDraftRequest(BaseModel):
    message: str
    conversation_id: Optional[str] = None


class CalendarEventDraft(BaseModel):
    title: str
    start: str
    duration: str = "1 hr"
    location: Optional[str] = None
    attendees: Optional[str] = None
    description: str = ""
    allDay: bool = False


class CalendarDraftResponse(BaseModel):
    conversation_id: str
    event: CalendarEventDraft
    sources: list[dict] = []
    memories_used: list[dict] = []


class CalendarEventCreateRequest(BaseModel):
    title: str
    start: str
    duration: str = "1 hr"
    location: Optional[str] = None
    attendees: Optional[str] = None
    description: str = ""
    allDay: bool = False
    conversation_id: Optional[str] = None
    source_message: Optional[str] = None
    metadata: dict = {}


class WorkspaceFileCreateRequest(BaseModel):
    name: str
    content: str = ""


class WorkspaceFileUpdateRequest(BaseModel):
    content: str


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "Ant.AI Backend",
    }


@app.get("/documents")
def list_documents():
    result = (
        supabase
        .table("documents")
        .select("id, title, file_name, source_type, created_at")
        .order("created_at", desc=True)
        .execute()
    )

    return {
        "documents": result.data or []
    }


@app.get("/documents/{document_id}")
def get_document_detail(document_id: str):
    if not is_valid_uuid(document_id):
        raise HTTPException(status_code=400, detail="Invalid document_id.")

    doc_result = (
        supabase
        .table("documents")
        .select("id, title, file_name, source_type, created_at")
        .eq("id", document_id)
        .execute()
    )

    documents = doc_result.data or []

    if not documents:
        raise HTTPException(status_code=404, detail="Document not found.")

    document = documents[0]

    chunks_result = (
        supabase
        .table("document_chunks")
        .select("id, chunk_index, content, created_at")
        .eq("document_id", document_id)
        .order("chunk_index")
        .execute()
    )

    chunks = chunks_result.data or []

    return {
        "document": {
            **document,
            "chunk_count": len(chunks),
            "preview": chunks[0]["content"][:500] if chunks else "",
        },
        "chunks": chunks,
    }


@app.get("/memories")
def list_memories():
    result = (
        supabase
        .table("memories")
        .select("id, fact, category, importance, created_at")
        .order("created_at", desc=True)
        .limit(100)
        .execute()
    )

    return {
        "memories": result.data or []
    }


@app.get("/conversations")
def list_conversations():
    result = (
        supabase
        .table("conversations")
        .select("id, title, created_at")
        .order("created_at", desc=True)
        .limit(50)
        .execute()
    )

    return {
        "conversations": result.data or []
    }


@app.get("/conversations/{conversation_id}/messages")
def list_conversation_messages(conversation_id: str):
    if not is_valid_uuid(conversation_id):
        raise HTTPException(status_code=400, detail="Invalid conversation_id.")

    result = (
        supabase
        .table("messages")
        .select("id, role, content, created_at")
        .eq("conversation_id", conversation_id)
        .order("created_at", desc=False)
        .execute()
    )

    return {
        "conversation_id": conversation_id,
        "messages": result.data or []
    }


@app.delete("/conversations/{conversation_id}")
def delete_conversation(conversation_id: str):
    if not is_valid_uuid(conversation_id):
        raise HTTPException(status_code=400, detail="Invalid conversation_id.")

    supabase.table("messages").delete().eq("conversation_id", conversation_id).execute()

    result = (
        supabase
        .table("conversations")
        .delete()
        .eq("id", conversation_id)
        .execute()
    )

    return {
        "message": "Conversation deleted.",
        "conversation_id": conversation_id,
        "result": result.data,
    }


@app.delete("/documents/{document_id}")
def delete_document(document_id: str):
    if not is_valid_uuid(document_id):
        raise HTTPException(status_code=400, detail="Invalid document_id.")

    supabase.table("document_chunks").delete().eq("document_id", document_id).execute()

    result = (
        supabase
        .table("documents")
        .delete()
        .eq("id", document_id)
        .execute()
    )

    return {
        "message": "Document deleted.",
        "document_id": document_id,
        "result": result.data,
    }


@app.delete("/documents")
def delete_all_documents():
    result = (
        supabase
        .table("documents")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000")
        .execute()
    )

    return {
        "message": "All documents deleted.",
        "result": result.data,
    }


def delete_existing_document_by_filename(file_name: str):
    """
    Delete old copies of a document with the same filename.
    Because document_chunks has ON DELETE CASCADE, related chunks are deleted too.
    """
    supabase.table("documents").delete().eq("file_name", file_name).execute()


def extract_text_from_pdf(file_bytes: bytes) -> str:
    reader = PdfReader(io.BytesIO(file_bytes))
    pages = []

    for page in reader.pages:
        text = page.extract_text() or ""
        pages.append(text)

    return "\n".join(pages)


def extract_text_from_upload(file: UploadFile, file_bytes: bytes) -> str:
    filename = file.filename.lower()

    if filename.endswith(".pdf"):
        return extract_text_from_pdf(file_bytes)

    if filename.endswith(".txt") or filename.endswith(".md"):
        return file_bytes.decode("utf-8", errors="ignore")

    raise HTTPException(
        status_code=400,
        detail="Unsupported file type. Upload .pdf, .txt, or .md.",
    )


@app.post("/documents/upload")
async def upload_document(
    file: UploadFile = File(...),
    replace_existing: bool = True,
):
    file_bytes = await file.read()
    text = extract_text_from_upload(file, file_bytes)

    if not text.strip():
        raise HTTPException(
            status_code=400,
            detail="No text could be extracted from this file.",
        )

    if replace_existing:
        delete_existing_document_by_filename(file.filename)

    document_id = create_document(
        title=file.filename,
        file_name=file.filename,
    )

    chunks = chunk_text(text, chunk_size=500, overlap=75)
    chunk_count = save_document_chunks(document_id, chunks)

    return {
        "document_id": document_id,
        "file_name": file.filename,
        "chunks_saved": chunk_count,
        "replace_existing": replace_existing,
    }


@app.post("/calendar/draft")
def draft_calendar_event(req: CalendarDraftRequest):
    conversation_id = create_conversation_if_needed(
        req.conversation_id,
        req.message
    )

    chunks = retrieve_relevant_chunks(req.message)
    memories = retrieve_memories(req.message)

    event = draft_calendar_event_with_context(req.message, chunks, memories)

    sources = [
        {
            "chunk_id": chunk["id"],
            "document_id": chunk["document_id"],
            "file_name": chunk.get("file_name") or chunk.get("title"),
            "similarity": chunk.get("similarity"),
            "rerank_score": chunk.get("rerank_score"),
            "retrieval_type": chunk.get("retrieval_type", "vector"),
            "preview": chunk["content"][0:220],
        }
        for chunk in chunks
    ]

    save_chat_message(conversation_id, "user", req.message)
    save_chat_message(
        conversation_id,
        "assistant",
        f"Drafted calendar event: {event.get('title', 'Untitled event')}"
    )

    return {
        "conversation_id": conversation_id,
        "event": event,
        "sources": sources,
        "memories_used": memories,
    }


@app.get("/calendar/events")
def list_calendar_events():
    result = (
        supabase
        .table("calendar_events")
        .select("*")
        .eq("status", "active")
        .order("start_time", desc=False)
        .execute()
    )

    return {
        "events": result.data or []
    }


@app.post("/calendar/events")
def create_calendar_event(req: CalendarEventCreateRequest):
    conversation_id = req.conversation_id if is_valid_uuid(req.conversation_id) else None

    result = (
        supabase
        .table("calendar_events")
        .insert({
            "title": req.title,
            "start_time": req.start,
            "duration": req.duration,
            "location": req.location,
            "attendees": req.attendees,
            "description": req.description,
            "all_day": req.allDay,
            "conversation_id": conversation_id,
            "source_message": req.source_message,
            "metadata": req.metadata or {},
            "status": "active",
        })
        .execute()
    )

    return {
        "event": result.data[0] if result.data else None
    }


@app.get("/calendar/events/{event_id}")
def get_calendar_event(event_id: str):
    if not is_valid_uuid(event_id):
        raise HTTPException(status_code=400, detail="Invalid event_id.")

    result = (
        supabase
        .table("calendar_events")
        .select("*")
        .eq("id", event_id)
        .execute()
    )

    events = result.data or []

    if not events:
        raise HTTPException(status_code=404, detail="Calendar event not found.")

    return {
        "event": events[0]
    }


@app.delete("/calendar/events/{event_id}")
def delete_calendar_event(event_id: str):
    if not is_valid_uuid(event_id):
        raise HTTPException(status_code=400, detail="Invalid event_id.")

    result = (
        supabase
        .table("calendar_events")
        .update({
            "status": "deleted",
            "updated_at": datetime.now().isoformat(),
        })
        .eq("id", event_id)
        .execute()
    )

    return {
        "message": "Calendar event deleted.",
        "event_id": event_id,
        "result": result.data,
    }


def create_conversation_if_needed(
    conversation_id: Optional[str],
    first_message: str,
) -> str:
    if conversation_id:
        return conversation_id

    result = supabase.table("conversations").insert({
        "title": first_message[:80],
    }).execute()

    return result.data[0]["id"]


def save_chat_message(conversation_id: str, role: str, content: str):
    supabase.table("messages").insert({
        "conversation_id": conversation_id,
        "role": role,
        "content": content,
    }).execute()


def get_recent_messages(conversation_id: str, limit: int = 8) -> list[dict]:
    result = (
        supabase
        .table("messages")
        .select("role, content, created_at")
        .eq("conversation_id", conversation_id)
        .order("created_at", desc=True)
        .limit(limit)
        .execute()
    )

    messages = result.data or []
    messages.reverse()
    return messages


def format_recent_messages(messages: list[dict]) -> str:
    if not messages:
        return "No recent messages."

    return "\n".join([
        f"{message['role'].upper()}: {message['content']}"
        for message in messages
    ])


def format_chunks(chunks: list[dict]) -> str:
    if not chunks:
        return "No relevant uploaded document context found."

    sections = []

    for index, chunk in enumerate(chunks, start=1):
        file_name = chunk.get("file_name") or chunk.get("title") or "unknown document"

        sections.append(
            f"[Source {index} | file={file_name} | similarity={chunk.get('similarity')} | "
            f"rerank={chunk.get('rerank_score')} ]\n"
            f"{chunk['content']}"
        )

    return "\n\n".join(sections)


def format_workspace_files(files: list[dict]) -> str:
    if not files:
        return "No workspace file context found."

    sections = []
    for index, file in enumerate(files, start=1):
        content = file.get("content") or ""
        preview = content[:1800].replace("\n", " \n ")
        sections.append(
            f"[Workspace File {index} | name={file.get('name', 'unknown')} | updated_at={file.get('updated_at')} ]\n"
            f"{preview}"
        )

    return "\n\n".join(sections)


def fetch_workspace_files_for_context(limit: int = 5, max_chars: int = 1800) -> list[dict]:
    result = (
        supabase
        .table("workspace_files")
        .select("id, name, content, updated_at")
        .order("updated_at", desc=True)
        .limit(limit)
        .execute()
    )

    files = result.data or []
    for file in files:
        file["content"] = (file.get("content") or "")[:max_chars]

    return files


def draft_calendar_event_with_context(message: str, chunks: list[dict], memories: list[dict]) -> dict:
    context = format_chunks(chunks)
    workspace_files = fetch_workspace_files_for_context()

    memory_text = "\n".join([
        f"- {memory.get('fact')}"
        for memory in memories
        if memory.get('fact')
    ]) or "No relevant memories found."

    today = datetime.now().strftime("%Y-%m-%d")

    system_prompt = f"""
You are Ant.AI's calendar drafting engine.

Today is {today}.

Your job is to convert the user's request into a structured calendar event.

Use the retrieved context, memories, and workspace files to resolve vague references.
Examples:
- If the user says "my girlfriend" and context/memory says girlfriend is Neta, use Neta.
- If the user says "airport" and mentions JFK, location should be JFK Airport.
- If the user gives a date without a year, use the current year unless that date has already passed, then use next year.
- If the user gives a time like 10pm, preserve that exact time.
- Do not invent details that are not supported.
- Return JSON only.

JSON shape:
{{
  "title": "string",
  "start": "ISO datetime string",
  "duration": "string",
  "location": "string or null",
  "attendees": "string or null",
  "description": "string",
  "allDay": false
}}
"""

    user_prompt = f"""
User request:
{message}

Relevant memories:
{memory_text}

Retrieved document/source context:
{context}

Workspace file context:
{format_workspace_files(workspace_files)}

Draft the calendar event JSON now.
"""

    response = client.chat.completions.create(
        model=OPENAI_MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        response_format={"type": "json_object"},
        temperature=0.1,
    )

    raw = response.choices[0].message.content

    try:
        event = json.loads(raw)
    except Exception:
        event = {
            "title": message[:80],
            "start": datetime.now().isoformat(),
            "duration": "1 hr",
            "location": None,
            "attendees": None,
            "description": "Drafted from user request.",
            "allDay": False,
        }

    return event


def format_memories(memories: list[dict]) -> str:
    if not memories:
        return "No relevant memories found."

    return "\n".join([
        f"- {memory['fact']}"
        for memory in memories
    ])


def memory_exists_exact(fact: str) -> bool:
    """
    Prevents exact duplicate memories from being stored repeatedly.
    Later we can upgrade this to semantic duplicate detection.
    """
    result = (
        supabase
        .table("memories")
        .select("id")
        .eq("fact", fact)
        .limit(1)
        .execute()
    )

    return bool(result.data)


def is_valid_uuid(value: str) -> bool:
    """Quick UUID validation to guard route params."""
    if not value or not isinstance(value, str):
        return False
    try:
        import uuid
        uuid.UUID(value)
        return True
    except Exception:
        return False


def generate_answer(
    user_message: str,
    recent_messages: list[dict],
    chunks: list[dict],
    memories: list[dict],
) -> str:
    if not OPENAI_MODEL:
        raise RuntimeError("OPENAI_MODEL is missing from backend/.env")

    workspace_files = fetch_workspace_files_for_context()

    system_prompt = """
You are Ant.AI, Antony's personal AI assistant.

You help Antony think, plan, build projects, debug code, study, and manage information.

Use long-term memories when useful.
Use uploaded document context when relevant.
Use workspace file context when relevant.
If uploaded documents or workspace files do not contain the answer, say that clearly.
Do not invent sources.
Keep the tone direct, natural, and practical.
"""

    user_prompt = f"""
LONG-TERM MEMORY:
{format_memories(memories)}

UPLOADED DOCUMENT CONTEXT:
{format_chunks(chunks)}

WORKSPACE FILE CONTEXT:
{format_workspace_files(workspace_files)}

RECENT CHAT:
{format_recent_messages(recent_messages)}

CURRENT MESSAGE:
{user_message}
"""

    response = client.responses.create(
        model=OPENAI_MODEL,
        instructions=system_prompt,
        input=user_prompt,
    )

    return response.output_text


# ============================================================
# WORKSPACE FILE MANAGEMENT
# ============================================================

@app.get("/workspace/files")
def list_workspace_files():
    """List all files in the workspace."""
    result = (
        supabase
        .table("workspace_files")
        .select("id, name, size, created_at, updated_at")
        .order("updated_at", desc=True)
        .execute()
    )
    
    return {
        "files": result.data or []
    }


@app.get("/workspace/files/{file_id}")
def get_workspace_file(file_id: str):
    """Get a specific workspace file with its content."""
    if not is_valid_uuid(file_id):
        raise HTTPException(status_code=400, detail="Invalid file_id.")
    
    result = (
        supabase
        .table("workspace_files")
        .select("id, name, content, size, created_at, updated_at")
        .eq("id", file_id)
        .execute()
    )
    
    files = result.data or []
    
    if not files:
        raise HTTPException(status_code=404, detail="File not found.")
    
    return {
        "file": files[0]
    }


@app.post("/workspace/files")
def create_workspace_file(req: WorkspaceFileCreateRequest):
    """Create a new workspace file."""
    if not req.name.strip():
        raise HTTPException(status_code=400, detail="File name cannot be empty.")
    
    content = req.content or ""
    size = len(content.encode("utf-8"))
    
    result = (
        supabase
        .table("workspace_files")
        .insert({
            "name": req.name,
            "content": content,
            "size": size,
        })
        .execute()
    )
    
    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to create file.")
    
    return {
        "file": result.data[0]
    }


@app.put("/workspace/files/{file_id}")
def update_workspace_file(file_id: str, req: WorkspaceFileUpdateRequest):
    """Update a workspace file's content."""
    if not is_valid_uuid(file_id):
        raise HTTPException(status_code=400, detail="Invalid file_id.")
    
    size = len(req.content.encode("utf-8"))
    
    result = (
        supabase
        .table("workspace_files")
        .update({
            "content": req.content,
            "size": size,
            "updated_at": datetime.now().isoformat(),
        })
        .eq("id", file_id)
        .execute()
    )
    
    if not result.data:
        raise HTTPException(status_code=404, detail="File not found.")
    
    return {
        "file": result.data[0]
    }


@app.delete("/workspace/files/{file_id}")
def delete_workspace_file(file_id: str):
    """Delete a workspace file."""
    if not is_valid_uuid(file_id):
        raise HTTPException(status_code=400, detail="Invalid file_id.")
    
    result = (
        supabase
        .table("workspace_files")
        .delete()
        .eq("id", file_id)
        .execute()
    )
    
    return {
        "message": "File deleted.",
        "file_id": file_id,
    }


@app.post("/workspace/files/upload")
async def upload_workspace_file(file: UploadFile = File(...)):
    """Upload a file to the workspace."""
    file_bytes = await file.read()
    content = file_bytes.decode("utf-8", errors="replace")
    size = len(file_bytes)
    
    result = (
        supabase
        .table("workspace_files")
        .insert({
            "name": file.filename,
            "content": content,
            "size": size,
        })
        .execute()
    )
    
    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to upload file.")
    
    return {
        "file": result.data[0]
    }


@app.post("/chat")
def chat(req: ChatRequest):
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    conversation_id = create_conversation_if_needed(
        conversation_id=req.conversation_id,
        first_message=req.message,
    )

    save_chat_message(conversation_id, "user", req.message)

    recent_messages = get_recent_messages(conversation_id)
    chunks = retrieve_relevant_chunks(req.message, match_count=20, top_k=5)
    memories = retrieve_memories(req.message, match_count=8)

    answer = generate_answer(
        user_message=req.message,
        recent_messages=recent_messages,
        chunks=chunks,
        memories=memories,
    )

    save_chat_message(conversation_id, "assistant", answer)

    extracted_memories = []
    saved_memories = []
    skipped_memories = []

    try:
        extracted_memories = extract_memories_from_exchange(req.message, answer)

        for memory in extracted_memories:
            fact = memory.get("fact")
            category = memory.get("category", "general")
            importance = int(memory.get("importance", 3))

            if not fact:
                continue

            if memory_exists_exact(fact):
                skipped_memories.append({
                    "fact": fact,
                    "reason": "duplicate_exact_match",
                })
                continue

            save_memory(
                fact=fact,
                category=category,
                importance=importance,
            )

            saved_memories.append({
                "fact": fact,
                "category": category,
                "importance": importance,
            })

    except Exception as error:
        skipped_memories.append({
            "reason": "memory_extraction_or_save_failed",
            "error": str(error),
        })

    sources = [
        {
            "chunk_id": chunk["id"],
            "document_id": chunk["document_id"],
            "file_name": chunk.get("file_name") or chunk.get("title"),
            "similarity": chunk.get("similarity"),
            "rerank_score": chunk.get("rerank_score"),
            "retrieval_type": chunk.get("retrieval_type", "vector"),
            "preview": chunk["content"][:220],
        }
        for chunk in chunks
    ]

    return {
        "conversation_id": conversation_id,
        "answer": answer,
        "sources": sources,
        "memories_used": memories,
        "memories_saved": saved_memories,
        "memories_skipped": skipped_memories,
    }