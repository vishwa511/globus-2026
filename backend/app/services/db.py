"""Data layer. Uses MongoDB Atlas when MONGODB_URI is set; otherwise an in-memory
store with identical semantics so the demo runs with zero setup."""
import copy
import time
from ..config import USE_REAL_DB, MONGODB_URI, MONGODB_DB
from ..data import seed

COLLECTIONS = ["fans", "shuttles", "vendors", "matches", "bookings", "events_log"]


class MemoryDB:
    """Dict-backed store mimicking the minimal MongoDB surface we use."""

    def __init__(self):
        self.data = {
            "fans": copy.deepcopy(seed.FANS),
            "shuttles": copy.deepcopy(seed.SHUTTLES),
            "vendors": copy.deepcopy(seed.VENDORS),
            "matches": copy.deepcopy(seed.MATCHES),
            "bookings": [],
            "events_log": [],
        }

    def find(self, coll, query=None):
        docs = self.data[coll]
        if not query:
            return copy.deepcopy(docs)
        return [copy.deepcopy(d) for d in docs if all(d.get(k) == v for k, v in query.items())]

    def find_one(self, coll, query):
        res = self.find(coll, query)
        return res[0] if res else None

    def insert_one(self, coll, doc):
        self.data[coll].append(copy.deepcopy(doc))
        return doc

    def update_one(self, coll, query, update_set):
        for d in self.data[coll]:
            if all(d.get(k) == v for k, v in query.items()):
                d.update(update_set)
                return copy.deepcopy(d)
        return None


class AtlasDB:
    """Thin pymongo wrapper, seeded on first run."""

    def __init__(self):
        from pymongo import MongoClient

        self.client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=5000)
        self.db = self.client[MONGODB_DB]
        self._seed_if_empty()

    def _seed_if_empty(self):
        seeds = {
            "fans": seed.FANS, "shuttles": seed.SHUTTLES,
            "vendors": seed.VENDORS, "matches": seed.MATCHES,
        }
        for coll, docs in seeds.items():
            if self.db[coll].count_documents({}) == 0:
                self.db[coll].insert_many(copy.deepcopy(docs))

    def find(self, coll, query=None):
        return list(self.db[coll].find(query or {}))

    def find_one(self, coll, query):
        return self.db[coll].find_one(query)

    def insert_one(self, coll, doc):
        self.db[coll].insert_one(doc)
        return doc

    def update_one(self, coll, query, update_set):
        self.db[coll].update_one(query, {"$set": update_set})
        return self.db[coll].find_one(query)


db = AtlasDB() if USE_REAL_DB else MemoryDB()


def log_event(kind, detail):
    db.insert_one("events_log", {
        "_id": f"evt-{int(time.time() * 1000)}",
        "ts": time.time(),
        "kind": kind,
        "detail": detail,
    })


def snapshot():
    """Full state snapshot for the live 'database panel' in the UI."""
    snap = {c: db.find(c) for c in COLLECTIONS}
    for coll in snap.values():
        for doc in coll:
            doc.pop("ts", None)
            if "_id" in doc:
                doc["_id"] = str(doc["_id"])
    return snap
