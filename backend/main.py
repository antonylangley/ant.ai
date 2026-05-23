import io
import os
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
    retrieve_relevant_chunks
)
from memory import (
    retrieve_memories,
    extract_memories_from_exchange,
    save_memory
)

load_dotenv()

app = FastAPI(title="Ant.AI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
OPENAI_MODEL = os.getenv("OPENAI_MODEL")


class ChatRequest(BaseModel):
    conversation_id: Optional[str] = None
    message: str


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "Ant.AI Backend"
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


@app.get("/memories")
def list_memories():
    result = (
        supabase
        .table("memories")
        .select("id, fact, category, importance, created_at")
        .order("created_at", desc=True)
        .limit(50)
        .execute()
    )

    return {
        "memories": result.data or []
    }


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
        detail="Unsupported file type. Upload .pdf, .txt, or .md."
    )


@app.post("/documents/upload")
async def upload_document(file: UploadFile = File(...)):
    file_bytes = await file.read()
    text = extract_text_from_upload(file, file_bytes)

    if not text.strip():
        raise HTTPException(
            status_code=400,
            detail="No text could be extracted from this file."
        )

    document_id = create_document(
        title=file.filename,
        file_name=file.filename
    )

    chunks = chunk_text(text, chunk_size=500, overlap=75)
    chunk_count = save_document_chunks(document_id, chunks)

    return {
        "document_id": document_id,
        "file_name": file.filename,
        "chunks_saved": chunk_count
    }


def create_conversation_if_needed(conversation_id: Optional[str], first_message: str) -> str:
    if conversation_id:
        return conversation_id

    result = supabase.table("conversations").insert({
        "title": first_message[:80]
    }).execute()

    return result.data[0]["id"]


def save_chat_message(conversation_id: str, role: str, content: str):
    supabase.table("messages").insert({
        "conversation_id": conversation_id,
        "role": role,
        "content": content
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
        sections.append(
            f"[Source {index} | similarity={chunk.get('similarity')} | rerank={chunk.get('rerank_score')}]\n"
            f"{chunk['content']}"
        )

    return "\n\n".join(sections)


def format_memories(memories: list[dict]) -> str:
    if not memories:
        return "No relevant memories found."

    return "\n".join([
        f"- {memory['fact']}"
        for memory in memories
    ])


def generate_answer(
    user_message: str,
    recent_messages: list[dict],
    chunks: list[dict],
    memories: list[dict]
) -> str:
    if not OPENAI_MODEL:
        raise RuntimeError("OPENAI_MODEL is missing from backend/.env")

    system_prompt = """
You are Ant.AI, Antony's personal AI assistant.

You help Antony think, plan, build projects, debug code, study, and manage information.

Use long-term memories when useful.
Use uploaded document context when relevant.
If uploaded documents do not contain the answer, say that clearly.
Do not invent sources.
Keep the tone direct, natural, and practical.
"""

    user_prompt = f"""
LONG-TERM MEMORY:
{format_memories(memories)}

UPLOADED DOCUMENT CONTEXT:
{format_chunks(chunks)}

RECENT CHAT:
{format_recent_messages(recent_messages)}

CURRENT MESSAGE:
{user_message}
"""

    response = client.responses.create(
        model=OPENAI_MODEL,
        instructions=system_prompt,
        input=user_prompt
    )

    return response.output_text


@app.post("/chat")
def chat(req: ChatRequest):
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    conversation_id = create_conversation_if_needed(
        req.conversation_id,
        req.message
    )

    save_chat_message(conversation_id, "user", req.message)

    recent_messages = get_recent_messages(conversation_id)
    chunks = retrieve_relevant_chunks(req.message, match_count=20, top_k=5)
    memories = retrieve_memories(req.message, match_count=8)

    answer = generate_answer(
        user_message=req.message,
        recent_messages=recent_messages,
        chunks=chunks,
        memories=memories
    )

    save_chat_message(conversation_id, "assistant", answer)

    extracted_memories = extract_memories_from_exchange(req.message, answer)

    for memory in extracted_memories:
        fact = memory.get("fact")
        category = memory.get("category", "general")
        importance = int(memory.get("importance", 3))

        if fact:
            save_memory(
                fact=fact,
                category=category,
                importance=importance
            )

    sources = [
        {
            "chunk_id": chunk["id"],
            "document_id": chunk["document_id"],
            "similarity": chunk.get("similarity"),
            "rerank_score": chunk.get("rerank_score"),
            "preview": chunk["content"][:220]
        }
        for chunk in chunks
    ]

    return {
        "conversation_id": conversation_id,
        "answer": answer,
        "sources": sources,
        "memories_used": memories,
        "memories_saved": extracted_memories
    }