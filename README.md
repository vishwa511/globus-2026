# ⚽ Globus 2026 — The Autonomous World Cup Logistics Agent

> **Don't build a chatbot. Build a do-er.**
> Globus doesn't suggest a plan — it executes one: booking transport, rebalancing vendor stock, and rerouting fans in real time, pausing for human approval before anything irreversible, and **pivoting autonomously when a tool fails**.

Built for the **Google Cloud Rapid Agent Hackathon** · Track: *2026 World Cup* · Partner: **MongoDB MCP** (operational state) + Fivetran-ready ingestion.

## The triple threat

1. **Technical sophistication** — Gemini reasoning engine behind a streaming agentic loop (chain-of-thought → tool calls → proposal → execution), MongoDB as the persistent fan/vendor state store via the MongoDB MCP pattern.
2. **High-stakes utility** — missed transit before an 87,000-seat kickoff and vendor stockouts are problems where a wrong move costs real money and real matches.
3. **Human-in-the-loop** — the agent always proposes exactly 3 options and **pauses** for approval before touching the database. After approval it executes end-to-end, and if a booking fails mid-mission (shuttle sold out), it **pivots on its own** — no "try again" prompt needed.

## Architecture

```
┌─────────────────────────┐      NDJSON stream       ┌──────────────────────────────┐
│  React + Vite frontend   │ ◂──────────────────────  │  FastAPI on Cloud Run         │
│  "The Gaffer's Board"    │   POST /api/missions     │  ┌────────────────────────┐  │
│  · tactics-map SVG       │   POST /…/{id}/approve   │  │  Agent orchestrator     │  │
│  · live MongoDB panel    │  ──────────────────────▸ │  │  think → tool → propose │  │
│  · HITL approval cards   │                          │  │  → pause → execute      │  │
└─────────────────────────┘                          │  │  → pivot on failure     │  │
                                                      │  └───────┬───────┬────────┘  │
                                                      │   Gemini ▾       ▾ MongoDB   │
                                                      │  (reasoning)   MCP / Atlas   │
                                                      │                (fan & vendor │
                                                      │                 state)       │
                                                      └──────────────────────────────┘
```

The agent loop streams every internal event to the UI, so judges watch the chain-of-thought, the raw tool calls, the MongoDB documents mutating, and the autonomous pivot — live, side by side.

## Quick start (zero config — demo mode)

```bash
# backend
cd backend
pip install -r requirements.txt
uvicorn app.main:app --port 8000

# frontend (new terminal)
cd frontend
npm install
npm run dev          # → http://localhost:5173
```

No keys needed: without `GEMINI_API_KEY` / `MONGODB_URI` the app runs on a deterministic mock reasoner and an in-memory store with identical semantics — every flow works instantly.

## Switching on the real stack

```bash
cp .env.example .env   # fill in GEMINI_API_KEY and MONGODB_URI
export $(grep -v '^#' .env | xargs)
uvicorn app.main:app --port 8000
```

`GET /api/health` confirms what's live: `{"llm": "gemini", "db": "mongodb-atlas"}`. Atlas collections are auto-seeded on first run. Connection strings belong in **GCP Secret Manager** in production (see Deploy).

## The two demo missions

| Mission | Say | What you'll see |
|---|---|---|
| **Fan reroute** | *"I missed my train to the stadium!"* | Agent pulls the fan doc from MongoDB → checks kickoff/budget constraints → proposes 3 shuttles → **pauses for approval** → books → if the pick sold out, **pivots automatically** to the next-best route. Watch the fan token travel the chalk map and the `bookings` collection appear. |
| **Vendor surge** | *"Scarf stall is running low — handle it"* | Agent sweeps vendor stock vs thresholds → projects stockout before halftime → proposes restock / surge pricing / cross-vendor transfer → executes the approved play and mutates the `vendors` doc live. |

### 3-minute demo script

0:00–0:45 the problem · 0:45–2:15 live mission with the MongoDB panel updating in real time (the sold-out pivot is the money shot) · 2:15–3:00 this architecture diagram.

## API

| Endpoint | Purpose |
|---|---|
| `GET /api/health` | which engines are live (mock vs real) |
| `GET /api/state` | full snapshot of all collections (powers the live DB panel) |
| `POST /api/missions` | start a mission; streams NDJSON agent events until `awaiting_approval` |
| `POST /api/missions/{id}/approve` | HITL approval; streams execution (incl. pivots) until `done` |

Event kinds: `thinking · tool_call · tool_result · proposal · awaiting_approval · executing · pivot · action · done · state`.

## Deploy

**Backend → Cloud Run**

```bash
cd backend
gcloud run deploy globus-agent --source . --region us-central1 \
  --set-secrets "GEMINI_API_KEY=gemini-key:latest,MONGODB_URI=mongo-uri:latest"
```

**Frontend → Firebase Hosting**

```bash
cd frontend && npm run build
firebase deploy --only hosting   # serve dist/, rewrite /api/** → Cloud Run service
```

## Project layout

```
backend/
  app/main.py              FastAPI routes + NDJSON streaming
  app/agent/orchestrator.py  the agentic loop, HITL pause/resume, pivot logic
  app/services/llm.py      Gemini (or deterministic mock) reasoning
  app/services/db.py       MongoDB Atlas (or in-memory twin) state store
  app/data/seed.py         fans, shuttles, vendors, matches
frontend/
  src/components/PitchMap.jsx       hand-chalked SVG tactics map
  src/components/MissionConsole.jsx chain-of-thought feed + approval cards
  src/components/DataPanel.jsx      live MongoDB collection viewer
  src/components/SketchFrame.jsx    wobbly hand-drawn panel borders
```

Built with the **MongoDB MCP server pattern for persistent fan state management**, Gemini for multi-step reasoning, and Cloud Run for the tool bridge.

## License

MIT — see [LICENSE](LICENSE).
