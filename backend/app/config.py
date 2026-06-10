"""Central configuration. Real services activate automatically when env vars are present."""
import os

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-2.0-flash")
MONGODB_URI = os.environ.get("MONGODB_URI", "")
MONGODB_DB = os.environ.get("MONGODB_DB", "globus2026")

USE_REAL_LLM = bool(GEMINI_API_KEY)
USE_REAL_DB = bool(MONGODB_URI)

# Artificial pacing (seconds) between agent events so demos read naturally.
STEP_DELAY = float(os.environ.get("STEP_DELAY", "0.9"))
