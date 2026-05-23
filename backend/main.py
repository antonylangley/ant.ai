from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from supabase_client import supabase

app = FastAPI(title="Ant.AI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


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