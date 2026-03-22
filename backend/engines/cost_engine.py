"""
PromptLens — Cost Engine
Loads pricing from config/pricing.yaml and calculates per-call & monthly costs
for each model × output-scenario combination.
"""

import os
import yaml

_CONFIG_DIR = os.path.join(os.path.dirname(__file__), "..", "config")


def _load_pricing() -> dict:
    """Load pricing.yaml — the single source of truth for model pricing."""
    path = os.path.join(_CONFIG_DIR, "pricing.yaml")
    with open(path, "r", encoding="utf-8") as f:
        return yaml.safe_load(f)


OUTPUT_SCENARIOS = [100, 500, 2000]  # output token counts to estimate


def _cost_for_tokens(token_count: int, per_million: float) -> float:
    """Calculate USD cost for a given number of tokens."""
    return (token_count / 1_000_000) * per_million


def estimate_costs(input_token_count: int, calls_per_day: int = 1000) -> dict:
    """
    Return cost breakdown for every model in pricing.yaml.

    For each model returns:
        input_usd        — cost of the input tokens alone (per call)
        out_100 / 500 / 2000 — total per-call cost (input + output)
        monthly_100 / 500 / 2000 — projected monthly cost (30 days)
    """
    pricing = _load_pricing()
    monthly_calls = calls_per_day * 30
    result = {}

    for model_key, rates in pricing.items():
        input_cost = _cost_for_tokens(input_token_count, rates["input_per_million"])
        model_costs = {"input_usd": round(input_cost, 8)}

        for out_tokens in OUTPUT_SCENARIOS:
            output_cost = _cost_for_tokens(out_tokens, rates["output_per_million"])
            per_call = input_cost + output_cost
            monthly = per_call * monthly_calls

            model_costs[f"out_{out_tokens}"] = round(per_call, 8)
            model_costs[f"monthly_{out_tokens}"] = round(monthly, 6)

        result[model_key] = model_costs

    return result


def recommend_model(costs: dict) -> str:
    """Pick the cheaper model at the 500-output-token scenario."""
    best_model = None
    best_cost = float("inf")
    for model_key, c in costs.items():
        if c["out_500"] < best_cost:
            best_cost = c["out_500"]
            best_model = model_key
    # Return human-friendly names
    name_map = {"gpt4o": "gpt-4o", "claude_sonnet": "claude-sonnet"}
    return name_map.get(best_model, best_model)
