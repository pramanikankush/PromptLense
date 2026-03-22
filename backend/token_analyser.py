#!/usr/bin/env python3
"""
PromptLens — CLI Token Analyser
Works without starting the FastAPI server — imports engines directly.

Usage:
    python token_analyser.py "What is the capital of France?"
    python token_analyser.py test_prompts/t4_system.txt
    echo "Hello world" | python token_analyser.py --stdin
    python token_analyser.py "prompt text" --format json --no-compress
"""

import argparse
import json
import os
import sys

# Ensure backend dir is on sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich import box

from engines.token_engine import analyse_tokens
from engines.cost_engine import estimate_costs, recommend_model
from engines.efficiency_engine import analyse_efficiency
from engines.compression_engine import generate_compressions

console = Console()


def _read_input(args) -> str:
    """Resolve the prompt string from args / file / stdin."""
    if args.stdin:
        return sys.stdin.read()

    text = args.input
    # If it looks like a file path and exists, read the file
    if os.path.isfile(text):
        with open(text, "r", encoding="utf-8") as f:
            return f.read()
    return text


def _score_colour(score: float) -> str:
    if score >= 70:
        return "green"
    if score >= 40:
        return "yellow"
    return "red"


def _print_rich(analysis: dict, calls_per_day: int, show_compress: bool):
    """Pretty-print analysis with rich."""

    # ── Header panel ─────────────────────────────────────────────────────
    score = analysis["efficiency"]["score"]
    grade = analysis["efficiency"]["grade"]
    colour = _score_colour(score)

    header = (
        f"[bold]Tokens:[/bold] {analysis['token_count']}  │  "
        f"[bold]Words:[/bold] {analysis['word_count']}  │  "
        f"[bold]Chars:[/bold] {analysis['char_count']}  │  "
        f"[bold]Tok/Word:[/bold] {analysis['tokens_per_word']}\n"
        f"[bold]Efficiency:[/bold] [{colour}]{score}/100 (Grade {grade})[/{colour}]  │  "
        f"[bold]Recommended:[/bold] {analysis['model_recommendation']}"
    )
    console.print(Panel(header, title="[bold cyan]PromptLens Analysis[/bold cyan]",
                        border_style="cyan", padding=(1, 2)))

    # ── Cost table ───────────────────────────────────────────────────────
    cost_table = Table(title="Cost Estimates", box=box.ROUNDED,
                       title_style="bold magenta", show_lines=True)
    cost_table.add_column("Model", style="bold")
    cost_table.add_column("Input", justify="right")
    cost_table.add_column("Out 100", justify="right")
    cost_table.add_column("Out 500", justify="right")
    cost_table.add_column("Out 2000", justify="right")
    cost_table.add_column(f"Monthly (500)\n{calls_per_day}/day", justify="right")

    model_labels = {"gpt4o": "GPT-4o", "claude_sonnet": "Claude Sonnet"}
    for model_key, c in analysis["cost"].items():
        label = model_labels.get(model_key, model_key)
        cost_table.add_row(
            label,
            f"${c['input_usd']:.6f}",
            f"${c['out_100']:.6f}",
            f"${c['out_500']:.6f}",
            f"${c['out_2000']:.6f}",
            f"${c['monthly_500']:.4f}",
        )
    console.print(cost_table)

    # ── Waste flags ──────────────────────────────────────────────────────
    flags = analysis["efficiency"]["waste_flags"]
    if flags:
        console.print("\n[bold red]⚠ Waste Flags[/bold red]")
        for i, f in enumerate(flags, 1):
            console.print(
                f"  {i}. [bold]{f['type']}[/bold]  "
                f"({f['token_cost']} tokens)\n"
                f"     [dim]{f['matched_text'][:100]}[/dim]\n"
                f"     → {f['suggestion']}"
            )
    else:
        console.print("\n[green]✓ No waste flags detected[/green]")

    # ── Compression suggestions ──────────────────────────────────────────
    if show_compress and analysis["compressions"]:
        console.print("\n[bold blue]✂ Compression Suggestions[/bold blue]")
        for s in analysis["compressions"]:
            delta_str = f"−{s['delta_tokens']} tokens (−{s['delta_pct']}%)"
            console.print(
                f"\n  {s['id']}. [bold cyan]{s['strategy']}[/bold cyan]  "
                f"[bold green]{delta_str}[/bold green]\n"
                f"     [red strikethrough]{s['original_snippet'][:100]}[/red strikethrough]\n"
                f"     [green]{s['rewrite'][:100] if s['rewrite'] else '(remove)'}[/green]"
            )


def main():
    parser = argparse.ArgumentParser(
        prog="token_analyser",
        description="PromptLens — Analyse LLM prompts for tokens, cost, efficiency.",
    )
    parser.add_argument("input", nargs="?", default="",
                        help="Prompt string or path to .txt/.md/.json file")
    parser.add_argument("--stdin", action="store_true",
                        help="Read prompt from stdin pipe")
    parser.add_argument("--format", choices=["table", "json"], default="table",
                        help="Output format (default: table)")
    parser.add_argument("--calls-per-day", type=int, default=1000,
                        help="Daily calls for monthly cost projection (default: 1000)")
    parser.add_argument("--no-compress", action="store_true",
                        help="Skip compression suggestions")

    args = parser.parse_args()

    if not args.input and not args.stdin:
        parser.error("Provide a prompt string, file path, or use --stdin.")

    prompt = _read_input(args)
    if not prompt.strip():
        parser.error("Prompt is empty.")

    # ── Run the analysis pipeline ────────────────────────────────────────
    token_info = analyse_tokens(prompt)
    costs = estimate_costs(token_info["token_count"], args.calls_per_day)
    model_rec = recommend_model(costs)
    efficiency = analyse_efficiency(prompt, token_info["token_count"])

    compressions = []
    if not args.no_compress:
        compressions = generate_compressions(prompt)

    analysis = {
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

    if args.format == "json":
        print(json.dumps(analysis, indent=2))
    else:
        _print_rich(analysis, args.calls_per_day, not args.no_compress)


if __name__ == "__main__":
    main()
