"""Globus 2026 — FastAPI bridge between the frontend, the agent loop, and MongoDB.
Streams agent missions as NDJSON; pauses for human-in-the-loop approval."""
import json

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from .agent import orchestrator
from .config import USE_REAL_DB, USE_REAL_LLM
from .services.db import snapshot

app = FastAPI(title="Globus 2026 — Autonomous World Cup Logistics Agent")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class MissionRequest(BaseModel):
    message: str
    fan_id: str = "fan-001"


class ApprovalRequest(BaseModel):
    option_id: str


def _ndjson(gen):
    async def stream():
        async for evt in gen:
            yield json.dumps(evt) + "\n"
    return StreamingResponse(stream(), media_type="application/x-ndjson")


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "llm": "gemini" if USE_REAL_LLM else "mock",
        "db": "mongodb-atlas" if USE_REAL_DB else "in-memory",
    }


@app.get("/api/state")
def state():
    return snapshot()


@app.post("/api/missions")
def start_mission(req: MissionRequest):
    mission = orchestrator.create_mission(req.message, req.fan_id)
    gen = orchestrator.run_phase1(mission)

    async def stream():
        yield json.dumps({"kind": "mission_started", "mission_id": mission["id"],
                          "scenario": mission["scenario"]}) + "\n"
        async for evt in gen:
            yield json.dumps(evt) + "\n"

    return StreamingResponse(stream(), media_type="application/x-ndjson")


@app.post("/api/missions/{mission_id}/approve")
def approve(mission_id: str, req: ApprovalRequest):
    mission = orchestrator.MISSIONS.get(mission_id)
    if not mission:
        raise HTTPException(404, "mission not found")
    if mission["status"] != "awaiting_approval":
        raise HTTPException(409, f"mission is {mission['status']}, not awaiting approval")
    if req.option_id not in {o["id"] for o in mission["proposals"]}:
        raise HTTPException(422, "unknown option")
    mission["approved_option"] = req.option_id
    return _ndjson(orchestrator.run_phase2(mission))
