# NeuroChat – VIT Academic Assistant

An AI-powered academic assistant for **Vellore Institute of Technology (VIT)**, built using Retrieval-Augmented Generation (RAG). NeuroChat retrieves relevant information from indexed VIT documents and uses a locally hosted Large Language Model (LLM) to generate context-grounded answers with source references.

## Features

- **Retrieval-Augmented Generation:** Combines semantic document retrieval with LLM-based response generation.
- **Semantic Search:** Uses Sentence Transformers to generate embeddings and FAISS for efficient similarity search.
- **Source Citations:** Displays retrieved document passages and relevance scores alongside answers.
- **Local LLM Integration:** Uses Ollama with the Phi-3 model for locally hosted response generation.
- **Conversation Memory:** Maintains session-based conversation context.
- **Response Caching:** Caches repeated queries to reduce unnecessary generation.
- **Modern Chat Interface:** React-based interface with Markdown rendering, code blocks, conversation history and session controls.
- **Relevance Filtering:** Avoids generating answers from insufficiently relevant retrieved information.

## Tech Stack

| Component | Technology |
|---|---|
| Frontend | React, JavaScript, Vite, Tailwind CSS |
| Backend | Python, FastAPI |
| Embeddings | Sentence Transformers |
| Vector Search | FAISS |
| Language Model | Ollama – Phi-3 |
| Data Processing | Python |
| API Communication | REST API |

## System Architecture

1. **Document Ingestion:** VIT academic documents are processed, divided into chunks and converted into vector embeddings.
2. **Vector Storage:** Embeddings and associated metadata are stored in a FAISS index.
3. **User Query:** The student submits a question through the React interface.
4. **Semantic Retrieval:** The query is embedded and matched against relevant document chunks using FAISS.
5. **Context Construction:** Retrieved passages are supplied as context to the language model.
6. **Response Generation:** Ollama generates an answer using the retrieved information.
7. **Source Attribution:** The response is returned with relevant document references and displayed in the frontend.

## Project Structure

```text
neurochat/
├── backend/
│   ├── main.py
│   └── requirements.txt
├── core/
│   ├── engine.py
│   ├── ingest.py
│   ├── memory.py
│   └── retriever.py
├── data/
│   └── vit_docs/
├── vector_store/
│   ├── index.faiss
│   ├── manifest.json
│   ├── metadata.pkl
│   └── texts.pkl
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
├── config.py
├── cli.py
├── .env.example
└── README.md
```

## Prerequisites

Install the following before running the application:

- Python 3.11
- Node.js and npm
- Ollama

Pull the configured language model:

```powershell
ollama pull phi3:latest
```

Verify the model installation:

```powershell
ollama list
```

## Installation and Setup

### 1. Clone the repository

```powershell
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd neurochat
```

### 2. Set up the Python backend

Create and activate a virtual environment:

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Install the backend dependencies:

```powershell
python -m pip install --upgrade pip
pip install -r backend\requirements.txt
```

### 3. Set up the frontend

Open another terminal:

```powershell
cd frontend
npm ci
```

### 4. Run the application

**Start the backend** from the project root:

```powershell
python -m uvicorn backend.main:app --reload
```

Backend: `http://127.0.0.1:8000`

**Start the frontend** in a separate terminal:

```powershell
cd frontend
npm run dev
```

Frontend: `http://localhost:5173`

Keep both terminals running while using NeuroChat.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Checks backend availability |
| POST | `/chat` | Processes a user query and returns an answer with sources |
| POST | `/chat/stream` | Returns a generated response in chunks |
| POST | `/clear` | Clears conversation session data |

Interactive API documentation is available at:

`http://127.0.0.1:8000/docs`

## Configuration

The language model is configured in `config.py`.

Default model:

```python
MODEL_NAME = "phi3:latest"
```

To use another model, first download it through Ollama and then update the configuration.

For example:

```powershell
ollama pull mistral:latest
```

Update `MODEL_NAME` accordingly.

## Updating the Knowledge Base

The source documents are stored in:

```text
data/vit_docs/
```

After adding or modifying documents, rebuild the vector index from the project root:

```powershell
python -m core.ingest
```

The ingestion pipeline updates the vector store and associated metadata.

## Important Notes

- Ollama must be running locally, and the configured model must be available.
- The vector store files are required for document retrieval.
- Answers depend on the information available in the indexed documents.
- The current knowledge base should not be treated as a substitute for official university announcements.
- The backend root URL `/` is not a defined webpage route. Use `/health` or `/docs` to verify the API.

---

**NeuroChat – Making VIT academic information easier to access through AI-powered retrieval.**