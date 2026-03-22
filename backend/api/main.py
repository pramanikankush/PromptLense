"""
PromptLens — FastAPI Server
POST /analyse  → full prompt analysis
GET  /health   → health check
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import sys, os

# Ensure the backend directory is on sys.path so engine imports work
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from engines.token_engine import analyse_tokens
from engines.cost_engine import estimate_costs, recommend_model
from engines.efficiency_engine import analyse_efficiency
from engines.compression_engine import generate_compressions

app = FastAPI(title="PromptLens", version="1.0.0")

# CORS — allow all origins for local dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AnalyseRequest(BaseModel):
    prompt: str
    calls_per_day: int = Field(default=1000, ge=1)


@app.post("/analyse")
def analyse(req: AnalyseRequest):
    if not req.prompt.strip():
        raise HTTPException(status_code=400, detail="Prompt must not be empty.")

    # 1. Tokens
    token_info = analyse_tokens(req.prompt)

    # 2. Costs
    costs = estimate_costs(token_info["token_count"], req.calls_per_day)
    model_rec = recommend_model(costs)

    # 3. Efficiency
    efficiency = analyse_efficiency(req.prompt, token_info["token_count"])

    # 4. Compressions
    compressions = generate_compressions(req.prompt)

    return {
        "token_count": token_info["token_count"],
        "char_count": token_info["char_count"],
        "word_count": token_info["word_count"],
        "tokens_per_word": token_info["tokens_per_word"],
        "token_spans": token_info["token_spans"],
        "cost": costs,
        "efficiency": efficiency,
        "compressions": compressions,
        "model_recommendation": model_rec,
    }


@app.get("/health")
def health():
    return {"status": "ok"}
