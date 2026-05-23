import os
import re

from ml.embedding_model import embed_text, embed_texts, rerank_chunks
from supabase_client import supabase


def chunk_text(text: str, chunk_size: int = 500, overlap: int = 75) -> list[str]:
    words = text.split()

    if not words:
        return []

    chunks = []
    start = 0

    while start < len(words):
        end = start + chunk_size
        chunk = " ".join(words[start:end])
        chunks.append(chunk)

        if end >= len(words):
            break

        start = end - overlap

    return chunks


def create_document(title: str, file_name: str) -> str:
    result = supabase.table("documents").insert({
        "title": title,
        "file_name": file_name,
        "source_type": "upload"
    }).execute()

    return result.data[0]["id"]


def save_document_chunks(document_id: str, chunks: list[str]) -> int:
    if not chunks:
        return 0

    embeddings = embed_texts(chunks)
    rows = []

    for index, chunk in enumerate(chunks):
        rows.append({
            "document_id": document_id,
            "chunk_index": index,
            "content": chunk,
            "embedding": embeddings[index],
            "metadata": {
                "chunk_index": index
            }
        })

    supabase.table("document_chunks").insert(rows).execute()
    return len(rows)


def find_documents_mentioned_in_query(query: str) -> list[dict]:
    query_lower = query.lower()

    result = (
        supabase
        .table("documents")
        .select("id, title, file_name")
        .execute()
    )

    documents = result.data or []
    matches = []

    for doc in documents:
        file_name = (doc.get("file_name") or "").lower()
        title = (doc.get("title") or "").lower()
        stem = os.path.splitext(file_name)[0]

        if not file_name and not title:
            continue

        if file_name in query_lower or title in query_lower or stem in query_lower:
            matches.append(doc)

    return matches


def get_chunks_for_document(document: dict, limit: int = 5) -> list[dict]:
    result = (
        supabase
        .table("document_chunks")
        .select("id, document_id, chunk_index, content")
        .eq("document_id", document["id"])
        .order("chunk_index")
        .limit(limit)
        .execute()
    )

    chunks = result.data or []

    for chunk in chunks:
        chunk["similarity"] = 1.0
        chunk["rerank_score"] = None
        chunk["file_name"] = document.get("file_name")
        chunk["title"] = document.get("title")
        chunk["retrieval_type"] = "filename_match"

    return chunks


def retrieve_filename_matched_chunks(query: str, limit_per_doc: int = 5) -> list[dict]:
    matched_docs = find_documents_mentioned_in_query(query)
    chunks = []

    for doc in matched_docs:
        chunks.extend(get_chunks_for_document(doc, limit=limit_per_doc))

    return chunks


def retrieve_relevant_chunks(query: str, match_count: int = 20, top_k: int = 5) -> list[dict]:
    filename_chunks = retrieve_filename_matched_chunks(query, limit_per_doc=top_k)

    query_embedding = embed_text(query)

    result = supabase.rpc("match_document_chunks", {
        "query_embedding": query_embedding,
        "match_count": match_count
    }).execute()

    vector_chunks = result.data or []
    vector_chunks = rerank_chunks(query, vector_chunks, top_k=top_k)

    combined = []
    seen = set()

    for chunk in filename_chunks + vector_chunks:
        chunk_id = chunk.get("id")

        if chunk_id in seen:
            continue

        seen.add(chunk_id)
        combined.append(chunk)

    return combined[:top_k]