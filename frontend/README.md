# VIT Academic Assistant — replacement frontend

A from-scratch React + Vite interface for the existing FastAPI VIT Academic Assistant. The backend, RAG pipeline, prompts, official-record policy, and dataset are not included in this frontend package and are not modified by it.

## Design direction
Midnight academic-intelligence workspace: atmospheric aurora, low-contrast grid/noise, custom CSS/SVG-like AI orb, selective glass surfaces, responsive collapsible history, motion-led prompt cards, refined composer, Markdown answers, backend-provided source cards, and reduced-motion support.

## Requirements
- Node.js 18+
- Existing FastAPI backend running on port 8000 (or configure `VITE_API_BASE_URL`)

## Run (PowerShell)
```powershell
cd path\to\vit-academic-assistant-frontend
Copy-Item .env.example .env
npm install
npm run dev
```
Set `VITE_API_BASE_URL=http://localhost:8000` in `.env` if needed. Vite reads environment variables at startup; restart the dev server after changing `.env`.

## Build
```powershell
npm run build
npm run preview
```

## Backend integration
- `GET /health` is used only to display API reachability.
- `POST /chat` sends `{ "message": "...", "session_id": "..." }`; the UI renders `response` and optional `sources`.
- `POST /clear` sends `{ "session_id": "..." }` when clearing the current conversation.
- This frontend deliberately uses the completed-response `/chat` endpoint. The supplied backend's `/chat/stream` first generates a complete answer and then emits text chunks, so it is not genuine model token streaming.
- Session IDs are retained per locally stored conversation. Conversation titles and messages are stored in this browser's localStorage only; backend session memory remains server-side and is not durable.
- A stop action aborts the browser request, but cannot guarantee that server-side generation is cancelled.

## Notes
- No external image URLs are required: the hero orb and atmospheric decoration are built with CSS.
- Source chips are rendered only when the API returns source metadata.
- Browser history is local to the current browser profile. Clearing a conversation clears its backend session memory and local message list.
