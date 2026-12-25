from __future__ import annotations

import contextlib
import io
import logging
import pickle
from pathlib import Path
from typing import Any

import faiss
import numpy as np
from sentence_transformers import SentenceTransformer
from huggingface_hub.utils import disable_progress_bars

ROOT = Path(__file__).resolve().parents[1]
VECTOR_FOLDER = ROOT / "vector_store"
INDEX_PATH = VECTOR_FOLDER / "index.faiss"
TEXT_PATH = VECTOR_FOLDER / "texts.pkl"
METADATA_PATH = VECTOR_FOLDER / "metadata.pkl"
MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"
DEFAULT_MIN_SIMILARITY = 0.30
_MODEL = None
_QUERY_CACHE: dict[str, np.ndarray] = {}
_QUERY_CACHE_ORDER: list[str] = []
_QUERY_CACHE_MAX = 256
logging.getLogger("huggingface_hub").setLevel(logging.ERROR)
disable_progress_bars()


def _load_store():
    missing = [str(p) for p in (INDEX_PATH, TEXT_PATH, METADATA_PATH) if not p.exists()]
    if missing:
        raise RuntimeError("Vector store files are missing: " + ", ".join(missing) + ". Run: python -m core.ingest")
    index = faiss.read_index(str(INDEX_PATH))
    with TEXT_PATH.open("rb") as f:
        texts = pickle.load(f)
    with METADATA_PATH.open("rb") as f:
        metadata = pickle.load(f)
    if index.ntotal != len(texts) or len(texts) != len(metadata):
        raise RuntimeError("Vector store mismatch. Rebuild it with: python -m core.ingest")
    return index, texts, metadata


index, documents, metadata = _load_store()


def _get_model():
    global _MODEL
    if _MODEL is None:
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            _MODEL = SentenceTransformer(MODEL_NAME, local_files_only=True)
    return _MODEL


def retrieve_with_sources(query: str, top_k: int = 5, min_similarity: float = DEFAULT_MIN_SIMILARITY) -> list[dict[str, Any]]:
    q = (query or "").strip()
    if not q:
        return []
    if q not in _QUERY_CACHE:
        vector = _get_model().encode([q], convert_to_numpy=True, normalize_embeddings=True)
        _QUERY_CACHE[q] = np.asarray(vector, dtype="float32")
        _QUERY_CACHE_ORDER.append(q)
        if len(_QUERY_CACHE_ORDER) > _QUERY_CACHE_MAX:
            old = _QUERY_CACHE_ORDER.pop(0)
            _QUERY_CACHE.pop(old, None)
    scores, indices = index.search(_QUERY_CACHE[q], min(max(1, int(top_k)), index.ntotal))
    results = []
    for score, idx in zip(scores[0], indices[0]):
        if idx < 0 or float(score) < min_similarity:
            continue
        item = dict(metadata[idx])
        item.update(text=documents[idx], score=float(score))
        results.append(item)
    return results


def retrieve(query: str, top_k: int = 5, min_results: int = 3) -> list[str]:
    # Keep the legacy API while intentionally avoiding unrelated low-score fallbacks.
    return [item["text"] for item in retrieve_with_sources(query, top_k=top_k)]
