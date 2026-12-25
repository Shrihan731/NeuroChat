from __future__ import annotations

import json
import pickle
import re
from pathlib import Path
from typing import Any

import faiss
import numpy as np
from sentence_transformers import SentenceTransformer

ROOT = Path(__file__).resolve().parents[1]
DATA_FOLDER = ROOT / "data" / "vit_docs"
VECTOR_FOLDER = ROOT / "vector_store"
MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"
CHUNK_SIZE = 800
CHUNK_OVERLAP = 150


def chunk_text(text: str, chunk_size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> list[dict[str, Any]]:
    if chunk_size <= 0 or overlap < 0 or overlap >= chunk_size:
        raise ValueError("Require chunk_size > overlap >= 0")
    chunks = []
    start = 0
    while start < len(text):
        end = min(len(text), start + chunk_size)
        if end < len(text):
            window = text[start:end]
            candidates = [window.rfind("\n"), window.rfind(". "), window.rfind("; "), window.rfind(" ")]
            cut = max(candidates)
            if cut >= int(chunk_size * 0.60):
                end = start + cut + 1
        content = text[start:end].strip()
        if content:
            chunks.append({"text": content, "start_char": start, "end_char": end})
        if end >= len(text):
            break
        start = max(start + 1, end - overlap)
    return chunks


def load_documents() -> list[tuple[Path, str]]:
    if not DATA_FOLDER.exists():
        raise FileNotFoundError(f"Document folder not found: {DATA_FOLDER}")
    files = sorted(p for p in DATA_FOLDER.rglob("*.txt") if p.is_file())
    return [(path, path.read_text(encoding="utf-8", errors="replace")) for path in files]


def build_vector_store() -> None:
    docs = load_documents()
    if not docs:
        raise RuntimeError(f"No .txt documents found in {DATA_FOLDER}")
    all_texts: list[str] = []
    metadata: list[dict[str, Any]] = []
    for path, text in docs:
        pieces = chunk_text(text)
        title = re.sub(r"[_-]+", " ", path.stem).strip().title()
        for number, piece in enumerate(pieces, 1):
            all_texts.append(piece["text"])
            metadata.append({
                "source": str(path.relative_to(DATA_FOLDER)).replace("\\", "/"),
                "title": title,
                "chunk_id": f"{path.name}::chunk_{number:04d}",
                "chunk_number": number,
                "start_char": piece["start_char"],
                "end_char": piece["end_char"],
                "document_char_count": len(text),
            })
    print(f"Loaded {len(docs)} documents; created {len(all_texts)} chunks.")
    model = SentenceTransformer(MODEL_NAME)
    vectors = model.encode(all_texts, show_progress_bar=True, convert_to_numpy=True, normalize_embeddings=True)
    vectors = np.asarray(vectors, dtype="float32")
    index = faiss.IndexFlatIP(vectors.shape[1])
    index.add(vectors)
    VECTOR_FOLDER.mkdir(parents=True, exist_ok=True)
    faiss.write_index(index, str(VECTOR_FOLDER / "index.faiss"))
    for filename, value in [("texts.pkl", all_texts), ("metadata.pkl", metadata)]:
        with (VECTOR_FOLDER / filename).open("wb") as f:
            pickle.dump(value, f, protocol=pickle.HIGHEST_PROTOCOL)
    manifest = {"embedding_model": MODEL_NAME, "metric": "cosine_similarity_via_normalized_inner_product", "documents": len(docs), "chunks": len(all_texts), "sources": [str(p.relative_to(DATA_FOLDER)).replace("\\", "/") for p, _ in docs]}
    (VECTOR_FOLDER / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Vector store saved to {VECTOR_FOLDER}")


if __name__ == "__main__":
    build_vector_store()
