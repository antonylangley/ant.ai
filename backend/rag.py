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


def retrieve_relevant_chunks(query: str, match_count: int = 20, top_k: int = 5) -> list[dict]:
    query_embedding = embed_text(query)

    result = supabase.rpc("match_document_chunks", {
        "query_embedding": query_embedding,
        "match_count": match_count
    }).execute()

    chunks = result.data or []
    return rerank_chunks(query, chunks, top_k=top_k)