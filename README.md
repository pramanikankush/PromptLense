# PromptLens 🔍

A React + Python tool that analyses LLM prompts for **token count**, **cost estimation**, **efficiency scoring**, and **compression suggestions** — all locally, with zero external API calls.

## Features

- 🪙 **Token Analysis** — tiktoken (cl100k_base) tokenization with per-word heatmap
- 💰 **Cost Estimation** — GPT-4o vs Claude Sonnet across 3 output scenarios
- 📊 **Efficiency Scoring** — 0–100 score with waste flag detection (filler, verbosity, duplicates)
- ✂️ **Compression Suggestions** — 3 actionable rewrites with token savings
- 🖥️ **CLI** — Rich terminal output, works without a server
- 🌗 **Dark/Light Mode** — Beautiful responsive UI

## Quick Start

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn api.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**

### CLI (no server needed)
```bash
cd backend
python token_analyser.py "What is the capital of France?"
python token_analyser.py ../test_prompts/t4_system.txt
python token_analyser.py ../test_prompts/t4_system.txt --format json
```

### Docker
```bash
docker-compose up
```

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Backend | Python, FastAPI, tiktoken, Rich |
| Frontend | React 18, Vite, Tailwind CSS v4, Recharts |
| Infra | Docker Compose |
