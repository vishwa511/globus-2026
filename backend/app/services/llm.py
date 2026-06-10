"""Reasoning engine. Uses Gemini when GEMINI_API_KEY is set; otherwise a
deterministic mock that produces realistic chain-of-thought narration."""
from ..config import USE_REAL_LLM, GEMINI_API_KEY, GEMINI_MODEL

SYSTEM_INSTRUCTION = (
    "You are Globus, an autonomous World Cup 2026 logistics agent. "
    "You reason step-by-step: (1) analyze the fan/vendor state from MongoDB, "
    "(2) check external constraints (match schedule, weather, gates), "
    "(3) propose exactly 3 actionable options and wait for human approval, "
    "(4) execute the approved option, pivoting automatically if a tool fails. "
    "Be concise, concrete, and name real numbers (prices, ETAs, stock levels)."
)

_real_model = None
if USE_REAL_LLM:
    try:
        import google.generativeai as genai

        genai.configure(api_key=GEMINI_API_KEY)
        _real_model = genai.GenerativeModel(GEMINI_MODEL, system_instruction=SYSTEM_INSTRUCTION)
    except Exception:
        _real_model = None


def reason(prompt: str, fallback: str) -> str:
    """One reasoning turn. Falls back to the provided canned text in demo mode."""
    if _real_model is not None:
        try:
            resp = _real_model.generate_content(prompt)
            return (resp.text or fallback).strip()
        except Exception:
            return fallback
    return fallback
