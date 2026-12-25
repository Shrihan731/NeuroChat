import asyncio
import logging
import re
import time
from typing import Any, AsyncGenerator, Dict

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field

from config import SYSTEM_TEMPLATE
from core.engine import LLMEngine
from core.memory import ConversationMemory
from core.retriever import retrieve_with_sources

logger = logging.getLogger("vit_academic_assistant")
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(name)s - %(message)s")

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    session_id: str = Field(..., min_length=1)

class SourceCitation(BaseModel):
    source: str
    title: str
    chunk_id: str
    snippet: str
    score: float

class ChatResponse(BaseModel):
    response: str
    sources: list[SourceCitation] = Field(default_factory=list)

class ClearRequest(BaseModel):
    session_id: str = Field(..., min_length=1)

app = FastAPI(title="VIT Academic Assistant API", version="1.1.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
engine = LLMEngine()
sessions: Dict[str, ConversationMemory] = {}
GENERATION_TIMEOUT_SECONDS = 150
MAX_CONTEXT_CHARS = 2200
MAX_QUERY_CHARS = 300
_response_cache: Dict[tuple[str, str], dict] = {}
_response_cache_order: list[tuple[str, str]] = []
RESPONSE_CACHE_MAX = 256
_generation_semaphore = asyncio.Semaphore(1)
_rate_limits: Dict[str, list[float]] = {}
RATE_LIMIT_MAX_REQUESTS = 5
RATE_LIMIT_WINDOW_SECONDS = 30
UNAVAILABLE = "Information not available in official VIT records."
CLARIFICATION = (
    "I can help with VIT academics. Please ask a specific question about "
    "FFCS registration, attendance, CAT or final examinations, GPA, credits, "
    "or re-evaluation."
)
_VAGUE_ACADEMIC_REQUESTS = {
    "vit academic",
    "vit academics",
    "academic",
    "academics",
    "academic details",
    "academic information",
}


def is_greeting(text: str) -> bool:
    return text.lower().strip() in {"hi", "hello", "hey", "good morning", "good afternoon", "good evening"}


def needs_clarification(text: str) -> bool:
    """Avoid asking the model to invent an answer for a broad topic label."""
    normalized = re.sub(r"[^a-z0-9 ]+", " ", text.lower()).strip()
    normalized = re.sub(r"\s+", " ", normalized)
    if normalized in _VAGUE_ACADEMIC_REQUESTS:
        return True
    words = set(normalized.split())
    vague_words = {"vit", "academic", "academics", "about", "details", "information"}
    return bool(words) and words <= vague_words and {"academic", "academics"}.intersection(words)

async def enforce_rate_limit(session_id: str) -> None:
    now = time.time()
    history = [ts for ts in _rate_limits.get(session_id, []) if ts >= now - RATE_LIMIT_WINDOW_SECONDS]
    if len(history) >= RATE_LIMIT_MAX_REQUESTS:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail="Too many requests for this session. Please slow down.")
    history.append(now)
    _rate_limits[session_id] = history

@app.middleware("http")
async def logging_middleware(request: Request, call_next):
    start = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        logger.exception("Unhandled error while processing request")
        return JSONResponse(status_code=500, content={"detail": "Internal server error."})
    elapsed = (time.perf_counter() - start) * 1000
    logger.info("%s %s - %d - %.2fms", request.method, request.url.path, response.status_code, elapsed)
    response.headers["X-Response-Time-ms"] = f"{elapsed:.2f}"
    return response

@app.exception_handler(HTTPException)
async def http_exception_handler(_: Request, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})

@app.get("/health")
async def health():
    return {"status": "ok", "retrieval": "ready", "llm_host": "http://127.0.0.1:11434"}

def _get_or_create_session(session_id: str) -> ConversationMemory:
    if session_id not in sessions:
        sessions[session_id] = ConversationMemory(max_turns=3)
    return sessions[session_id]

async def _generate_response(system_prompt: str, memory_history: list[Dict[str, Any]], user_query: str) -> str:
    loop = asyncio.get_running_loop()
    return await asyncio.wait_for(loop.run_in_executor(None, engine.generate, system_prompt, memory_history, user_query), timeout=GENERATION_TIMEOUT_SECONDS)

def _citations(docs: list[dict]) -> list[SourceCitation]:
    return [SourceCitation(source=d["source"], title=d.get("title", ""), chunk_id=d["chunk_id"], snippet=d["text"][:500], score=round(float(d["score"]), 4)) for d in docs]

async def _answer(message: str, session_id: str) -> dict:
    memory = _get_or_create_session(session_id)
    if is_greeting(message):
        greeting = "Hello! I'm your VIT Academic Assistant. What would you like to know about VIT?"
        memory.add("user", message); memory.add("assistant", greeting)
        return {"response": greeting, "sources": []}
    if needs_clarification(message):
        memory.add("user", message); memory.add("assistant", CLARIFICATION)
        return {"response": CLARIFICATION, "sources": []}
    cache_key = (session_id, message.lower())
    if cache_key in _response_cache:
        return _response_cache[cache_key]
    docs = retrieve_with_sources(message, top_k=5)
    if not docs:
        result = {"response": UNAVAILABLE, "sources": []}
        return result
    context_parts, selected, total = [], [], 0
    for doc in docs:
        passage = doc["text"].strip()
        if not passage: continue
        room = MAX_CONTEXT_CHARS - total
        if room <= 0: break
        passage = passage[:room]
        selected.append(doc); context_parts.append(passage); total += len(passage) + 2
    if not selected:
        return {"response": UNAVAILABLE, "sources": []}
    context = "\n\n".join(context_parts)
    try:
        async with _generation_semaphore:
            response_text = await _generate_response(SYSTEM_TEMPLATE.format(context=context), memory.get(), message)
        if not response_text.strip():
            response_text = UNAVAILABLE
    except asyncio.TimeoutError:
        logger.warning("LLM generation timed out; returning retrieved context fallback")
        response_text = "Here is the relevant text from the official records:\n\n" + context[:1200]
    except Exception as exc:
        logger.exception("Error during LLM generation")
        raise HTTPException(status_code=503, detail=f"LLM generation failed. Check that Ollama is running and model '{__import__('config').MODEL_NAME}' is available.") from exc
    sources = [s.model_dump() for s in _citations(selected)]
    result = {"response": response_text, "sources": sources}
    memory.add("user", message); memory.add("assistant", response_text)
    _response_cache[cache_key] = result; _response_cache_order.append(cache_key)
    if len(_response_cache_order) > RESPONSE_CACHE_MAX:
        old = _response_cache_order.pop(0); _response_cache.pop(old, None)
    return result

@app.post("/chat", response_model=ChatResponse)
async def chat(payload: ChatRequest) -> ChatResponse:
    await enforce_rate_limit(payload.session_id.strip())
    message = payload.message.strip()[:MAX_QUERY_CHARS]
    session_id = payload.session_id.strip()
    if not message: raise HTTPException(status_code=400, detail="Message cannot be empty.")
    return ChatResponse(**(await _answer(message, session_id)))

@app.post("/chat/stream")
async def chat_stream(payload: ChatRequest) -> StreamingResponse:
    await enforce_rate_limit(payload.session_id.strip())
    message = payload.message.strip()[:MAX_QUERY_CHARS]
    session_id = payload.session_id.strip()
    if not message: raise HTTPException(status_code=400, detail="Message cannot be empty.")
    result = await _answer(message, session_id)
    async def stream() -> AsyncGenerator[bytes, None]:
        text = result["response"]
        for i in range(0, len(text), 64):
            yield text[i:i + 64].encode("utf-8")
            await asyncio.sleep(0)
    return StreamingResponse(stream(), media_type="text/plain")

@app.post("/clear")
async def clear_session(payload: ClearRequest):
    session_id = payload.session_id.strip()
    if session_id in sessions: sessions[session_id].clear()
    _rate_limits.pop(session_id, None)
    for key in list(_response_cache):
        if key[0] == session_id: _response_cache.pop(key, None)
    _response_cache_order[:] = [key for key in _response_cache_order if key[0] != session_id]
    return {"status": "ok"}
