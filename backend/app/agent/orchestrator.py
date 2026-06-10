"""The Globus agentic loop.

A mission streams NDJSON events: thinking → tool_call → tool_result → proposal →
awaiting_approval, then (after human approval) executing → pivot (on failure) →
action → done. Missions are held in memory so the HITL pause/resume works.
"""
import asyncio
import time
import uuid

from ..config import STEP_DELAY
from ..services.db import db, log_event, snapshot
from ..services import llm

MISSIONS = {}


def _evt(kind, **payload):
    return {"kind": kind, "ts": time.time(), **payload}


async def _pace():
    await asyncio.sleep(STEP_DELAY)


def detect_scenario(message: str) -> str:
    m = message.lower()
    if any(w in m for w in ["missed", "train", "stuck", "late", "transport", "shuttle", "stadium", "get to"]):
        return "fan_reroute"
    if any(w in m for w in ["stock", "inventory", "vendor", "surge", "sold", "merch", "supply"]):
        return "vendor_surge"
    return "fan_reroute"


def create_mission(message: str, fan_id: str = "fan-001"):
    mission_id = f"mis-{uuid.uuid4().hex[:8]}"
    MISSIONS[mission_id] = {
        "id": mission_id,
        "message": message,
        "fan_id": fan_id,
        "scenario": detect_scenario(message),
        "status": "running",
        "proposals": [],
        "approved_option": None,
        "approval_event": asyncio.Event(),
    }
    return MISSIONS[mission_id]


# ---------------------------------------------------------------- scenarios

async def _fan_reroute(mission):
    fan = db.find_one("fans", {"_id": mission["fan_id"]})
    match = db.find_one("matches", {"_id": fan["match"]})

    yield _evt("thinking", text=llm.reason(
        f"Fan said: '{mission['message']}'. Fan doc: {fan}. Plan your first step.",
        f"Distress signal from {fan['name']} ({fan['country']}). Step 1 — pull their live "
        f"profile from MongoDB: location, budget, ticket, match assignment."))
    await _pace()

    yield _evt("tool_call", tool="mongodb.fans.find_one", args={"_id": fan["_id"]})
    await _pace()
    yield _evt("tool_result", tool="mongodb.fans.find_one",
               result={"location": fan["location"], "budget_usd": fan["budget_usd"],
                       "ticket_id": fan["ticket_id"], "status": fan["status"]})
    await _pace()

    yield _evt("thinking", text=llm.reason(
        f"Check match constraints for {match}.",
        f"Step 2 — constraint check. {match['fixture']} kicks off in {match['kickoff_in_min']} min "
        f"at {match['stadium']}. Gates: {match['gate_status']}. Weather: {match['weather']}. "
        f"Budget ceiling: ${fan['budget_usd']}. I need a route that beats kickoff."))
    await _pace()

    yield _evt("tool_call", tool="mongodb.shuttles.find", args={"route": f"*→ {match['stadium']}"})
    await _pace()
    shuttles = [s for s in db.find("shuttles") if match["stadium"].split()[-1] in s["route"] or
                match["stadium"] in s["route"]]
    yield _evt("tool_result", tool="mongodb.shuttles.find",
               result=[{k: s[k] for k in ("_id", "route", "departs_in_min", "seats_left", "price_usd", "eta_min")}
                       for s in shuttles])
    await _pace()

    options = []
    for i, s in enumerate(sorted(shuttles, key=lambda x: x["eta_min"])[:3]):
        total_min = s["departs_in_min"] + s["eta_min"]
        options.append({
            "id": f"opt-{i+1}",
            "shuttle_id": s["_id"],
            "title": f"{s['operator']}",
            "detail": f"{s['route']} · departs in {s['departs_in_min']} min · ${s['price_usd']} · arrives ~{total_min} min before checks",
            "price_usd": s["price_usd"],
            "arrival_min": total_min,
            "risk": "sold out risk" if s["seats_left"] == 0 else f"{s['seats_left']} seats left",
        })
    mission["proposals"] = options

    yield _evt("thinking", text=llm.reason(
        f"Propose 3 options from {options}.",
        f"Step 3 — I have {len(options)} viable routes inside the ${fan['budget_usd']} budget. "
        f"Per protocol, I pause for human approval before booking anything."))
    await _pace()

    yield _evt("proposal", options=options)
    mission["status"] = "awaiting_approval"
    yield _evt("awaiting_approval", mission_id=mission["id"])


async def _fan_execute(mission):
    fan = db.find_one("fans", {"_id": mission["fan_id"]})
    chosen = next(o for o in mission["proposals"] if o["id"] == mission["approved_option"])
    shuttle = db.find_one("shuttles", {"_id": chosen["shuttle_id"]})

    yield _evt("executing", text=f"Approval received. Booking {chosen['title']} for {fan['name']}…")
    await _pace()

    yield _evt("tool_call", tool="transport.book_seat", args={"shuttle_id": shuttle["_id"], "fan_id": fan["_id"]})
    await _pace()

    if shuttle["seats_left"] <= 0:
        # --- the agentic pivot: tool fails, agent recovers without being asked ---
        yield _evt("tool_result", tool="transport.book_seat",
                   result={"error": "SOLD_OUT", "shuttle_id": shuttle["_id"]})
        await _pace()
        yield _evt("pivot", text=llm.reason(
            "The chosen shuttle is sold out. Pivot.",
            f"⚠ {chosen['title']} just sold out. Pivoting autonomously — re-ranking remaining "
            f"options by arrival time within budget. No need to ask again; mission objective unchanged."))
        await _pace()
        alternatives = [o for o in mission["proposals"] if o["id"] != chosen["id"]]
        alt = sorted(alternatives, key=lambda o: o["arrival_min"])[0]
        shuttle = db.find_one("shuttles", {"_id": alt["shuttle_id"]})
        chosen = alt
        yield _evt("tool_call", tool="transport.book_seat", args={"shuttle_id": shuttle["_id"], "fan_id": fan["_id"]})
        await _pace()

    db.update_one("shuttles", {"_id": shuttle["_id"]}, {"seats_left": max(shuttle["seats_left"] - 1, 0)})
    booking = {
        "_id": f"bk-{uuid.uuid4().hex[:6]}",
        "fan_id": fan["_id"], "fan_name": fan["name"],
        "shuttle_id": shuttle["_id"], "operator": shuttle["operator"],
        "route": shuttle["route"], "price_usd": shuttle["price_usd"],
        "status": "confirmed",
    }
    db.insert_one("bookings", booking)
    db.update_one("fans", {"_id": fan["_id"]},
                  {"status": "rerouted", "budget_usd": fan["budget_usd"] - shuttle["price_usd"]})
    log_event("booking_confirmed", f"{fan['name']} → {shuttle['route']} (${shuttle['price_usd']})")

    yield _evt("tool_result", tool="transport.book_seat", result={"booking": booking["_id"], "status": "confirmed"})
    await _pace()
    yield _evt("action", text=f"✓ Seat locked on {chosen['title']}. Fan profile updated: status → rerouted, "
                              f"budget → ${fan['budget_usd'] - shuttle['price_usd']}.")
    await _pace()
    yield _evt("done", summary=f"{fan['name']} is rerouted via {shuttle['operator']}, arriving ~{chosen['arrival_min']} "
                               f"min before gate checks for ${shuttle['price_usd']}. Booking {booking['_id']} written to MongoDB.")


async def _vendor_surge(mission):
    vendors = db.find("vendors")
    low = [v for v in vendors if v["stock"] < v["reorder_threshold"]]
    match = db.find_one("matches", {"stadium": low[0]["stadium"]}) if low else db.find("matches")[0]

    yield _evt("thinking", text=llm.reason(
        f"Vendor surge check. Vendors: {vendors}",
        "Inventory sweep requested. Step 1 — scan all vendor stock levels against reorder thresholds in MongoDB."))
    await _pace()
    yield _evt("tool_call", tool="mongodb.vendors.find", args={})
    await _pace()
    yield _evt("tool_result", tool="mongodb.vendors.find",
               result=[{k: v[k] for k in ("_id", "name", "item", "stock", "reorder_threshold")} for v in vendors])
    await _pace()

    target = low[0] if low else min(vendors, key=lambda v: v["stock"] / v["reorder_threshold"])
    deficit = max(target["reorder_threshold"] * 2 - target["stock"], 50)
    yield _evt("thinking", text=llm.reason(
        f"Analyze {target} against match {match}.",
        f"Step 2 — {target['name']} ({target['item']}) is at {target['stock']} units, below the "
        f"{target['reorder_threshold']} threshold, with {match['expected_attendance']:,} fans expected "
        f"({match['fixture']}, kickoff in {match['kickoff_in_min']} min). Projected stockout before halftime."))
    await _pace()

    options = [
        {"id": "opt-1", "title": "Emergency restock", "detail": f"Order {deficit} units from the stadium depot · arrives in 40 min · $2.1/unit", "risk": "depot stock confirmed"},
        {"id": "opt-2", "title": "Dynamic surge pricing", "detail": "Raise price 15% to slow demand until the scheduled delivery lands", "risk": "fan satisfaction dip"},
        {"id": "opt-3", "title": "Cross-vendor transfer", "detail": f"Pull 120 units from a sister stall in the north concourse · arrives in 15 min", "risk": "thins north stall buffer"},
    ]
    mission["proposals"] = options
    mission["_target_vendor"] = target["_id"]
    mission["_deficit"] = deficit

    yield _evt("thinking", text="Step 3 — three mitigation paths drafted. Pausing for human approval before touching live inventory.")
    await _pace()
    yield _evt("proposal", options=options)
    mission["status"] = "awaiting_approval"
    yield _evt("awaiting_approval", mission_id=mission["id"])


async def _vendor_execute(mission):
    target = db.find_one("vendors", {"_id": mission["_target_vendor"]})
    chosen = next(o for o in mission["proposals"] if o["id"] == mission["approved_option"])
    deficit = mission["_deficit"]

    yield _evt("executing", text=f"Approval received. Executing '{chosen['title']}' for {target['name']}…")
    await _pace()

    if chosen["id"] == "opt-2":
        db.update_one("vendors", {"_id": target["_id"]}, {"surge_factor": 1.15})
        yield _evt("tool_call", tool="vendors.set_surge_pricing", args={"vendor": target["_id"], "factor": 1.15})
        await _pace()
        yield _evt("tool_result", tool="vendors.set_surge_pricing", result={"status": "applied", "factor": 1.15})
        outcome = f"Surge pricing live at {target['name']} (×1.15) until restock lands."
    else:
        added = deficit if chosen["id"] == "opt-1" else 120
        db.update_one("vendors", {"_id": target["_id"]}, {"stock": target["stock"] + added})
        yield _evt("tool_call", tool="inventory.transfer", args={"to": target["_id"], "units": added})
        await _pace()
        yield _evt("tool_result", tool="inventory.transfer", result={"status": "confirmed", "new_stock": target["stock"] + added})
        outcome = f"{added} units inbound to {target['name']}; stock will read {target['stock'] + added}."

    log_event("vendor_action", outcome)
    await _pace()
    yield _evt("action", text=f"✓ {outcome} Vendor doc updated in MongoDB.")
    await _pace()
    yield _evt("done", summary=f"Stockout averted at {target['name']}. {outcome}")


# ---------------------------------------------------------------- public API

async def run_phase1(mission):
    gen = _fan_reroute(mission) if mission["scenario"] == "fan_reroute" else _vendor_surge(mission)
    async for evt in gen:
        yield evt


async def run_phase2(mission):
    mission["status"] = "executing"
    gen = _fan_execute(mission) if mission["scenario"] == "fan_reroute" else _vendor_execute(mission)
    async for evt in gen:
        yield evt
    mission["status"] = "done"
    yield _evt("state", snapshot=snapshot())
