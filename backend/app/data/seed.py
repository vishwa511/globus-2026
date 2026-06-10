"""Seed data for the Globus 2026 demo — World Cup fans, shuttles, vendors, matches."""

FANS = [
    {
        "_id": "fan-001",
        "name": "Mateo Alvarez",
        "country": "Argentina",
        "ticket_id": "WC26-AZT-19443",
        "budget_usd": 180,
        "location": "Coyoacán, Mexico City",
        "match": "match-mex-01",
        "preferences": {"transport": "fastest", "language": "es"},
        "status": "in_transit",
    },
    {
        "_id": "fan-002",
        "name": "Yuki Tanaka",
        "country": "Japan",
        "ticket_id": "WC26-ATT-55121",
        "budget_usd": 420,
        "location": "Downtown Dallas",
        "match": "match-dal-02",
        "preferences": {"transport": "cheapest", "language": "en"},
        "status": "at_hotel",
    },
    {
        "_id": "fan-003",
        "name": "Amara Okafor",
        "country": "Nigeria",
        "ticket_id": "WC26-MET-88210",
        "budget_usd": 95,
        "location": "Harrison, NJ",
        "match": "match-nyc-03",
        "preferences": {"transport": "cheapest", "language": "en"},
        "status": "in_transit",
    },
]

SHUTTLES = [
    {"_id": "shuttle-101", "route": "Coyoacán → Estadio Azteca", "departs_in_min": 12, "seats_left": 0, "price_usd": 14, "eta_min": 38, "operator": "MetroFan Express"},
    {"_id": "shuttle-102", "route": "Coyoacán → Estadio Azteca", "departs_in_min": 24, "seats_left": 7, "price_usd": 18, "eta_min": 41, "operator": "Copa Shuttle Co."},
    {"_id": "shuttle-103", "route": "Xochimilco Hub → Estadio Azteca", "departs_in_min": 9, "seats_left": 3, "price_usd": 26, "eta_min": 33, "operator": "VoltRide"},
    {"_id": "shuttle-201", "route": "Downtown Dallas → AT&T Stadium", "departs_in_min": 30, "seats_left": 22, "price_usd": 12, "eta_min": 45, "operator": "Lone Star Lines"},
    {"_id": "shuttle-301", "route": "Harrison PATH → MetLife Stadium", "departs_in_min": 18, "seats_left": 11, "price_usd": 9, "eta_min": 27, "operator": "Garden State Gameday"},
]

VENDORS = [
    {"_id": "vendor-azteca-food", "name": "Tacos del Estadio", "stadium": "Estadio Azteca", "item": "Taco combos", "stock": 320, "reorder_threshold": 150, "surge_factor": 1.0},
    {"_id": "vendor-azteca-merch", "name": "Azteca Kits & Scarves", "stadium": "Estadio Azteca", "item": "Team scarves", "stock": 80, "reorder_threshold": 100, "surge_factor": 1.0},
    {"_id": "vendor-att-bev", "name": "Big D Beverages", "stadium": "AT&T Stadium", "item": "Cold drinks", "stock": 950, "reorder_threshold": 400, "surge_factor": 1.0},
    {"_id": "vendor-met-food", "name": "Meadowlands Grill", "stadium": "MetLife Stadium", "item": "Burger combos", "stock": 210, "reorder_threshold": 180, "surge_factor": 1.0},
]

MATCHES = [
    {"_id": "match-mex-01", "fixture": "Argentina vs Mexico", "stadium": "Estadio Azteca", "kickoff_in_min": 95, "gate_status": "open", "expected_attendance": 87000, "weather": "Clear, 24°C"},
    {"_id": "match-dal-02", "fixture": "Japan vs Germany", "stadium": "AT&T Stadium", "kickoff_in_min": 240, "gate_status": "open", "expected_attendance": 80000, "weather": "Hot, 34°C"},
    {"_id": "match-nyc-03", "fixture": "Nigeria vs France", "stadium": "MetLife Stadium", "kickoff_in_min": 150, "gate_status": "open", "expected_attendance": 82500, "weather": "Light rain, 19°C"},
]

BOOKINGS = []
EVENTS_LOG = []
