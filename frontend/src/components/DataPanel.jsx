import { useEffect, useRef, useState } from "react";

/* The team sheet — a live view of the MongoDB collections, so judges can
   watch documents mutate in real time as the agent acts. */

const TABS = ["fans", "shuttles", "vendors", "bookings", "events_log"];

export default function DataPanel({ snapshot }) {
  const [tab, setTab] = useState("fans");
  const prevRef = useRef({});
  const [changed, setChanged] = useState(new Set());

  useEffect(() => {
    if (!snapshot) return;
    const prev = prevRef.current;
    const hot = new Set();
    for (const coll of TABS) {
      for (const doc of snapshot[coll] || []) {
        const before = (prev[coll] || []).find((d) => d._id === doc._id);
        if (!before || JSON.stringify(before) !== JSON.stringify(doc)) hot.add(`${coll}:${doc._id}`);
      }
    }
    if (Object.keys(prev).length) {
      setChanged(hot);
      const next = TABS.find((c) => [...hot].some((k) => k.startsWith(c + ":")));
      if (next) setTab(next);
    }
    prevRef.current = snapshot;
  }, [snapshot]);

  if (!snapshot) {
    return <p className="font-chalk p-4 text-xl chalk-pulse" style={{ color: "var(--chalk-dim)" }}>warming up the team sheet…</p>;
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap gap-1 pb-2">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`font-chalk rounded-t-sm px-2.5 pt-1 text-base transition ${tab === t ? "-rotate-1" : "opacity-50 hover:opacity-80"}`}
            style={{
              color: tab === t ? "var(--board-deep)" : "var(--chalk-dim)",
              background: tab === t ? "var(--tape)" : "transparent",
            }}>
            {t.replace("_", " ")} <span className="text-xs">({(snapshot[t] || []).length})</span>
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
        {(snapshot[tab] || []).length === 0 && (
          <p className="font-chalk pt-3 text-center text-lg" style={{ color: "var(--chalk-dim)" }}>
            — empty page, nothing scribbled here yet —
          </p>
        )}
        {(snapshot[tab] || []).map((doc) => (
          <Doc key={doc._id} doc={doc} hot={changed.has(`${tab}:${doc._id}`)} />
        ))}
      </div>
    </div>
  );
}

function Doc({ doc, hot }) {
  const { _id, ...rest } = doc;
  return (
    <div className={`rounded-sm border border-dashed p-2 text-[11px] leading-relaxed ${hot ? "flash-row" : ""}`}
      style={{ borderColor: hot ? "var(--volt)" : "rgba(240,234,216,0.2)" }}>
      <span className="font-bold" style={{ color: "var(--sky)" }}>{_id}</span>
      <span style={{ color: "var(--chalk-dim)" }}>
        {" "}
        {Object.entries(rest).map(([k, v]) => (
          <span key={k} className="mr-2 inline-block">
            <em style={{ color: "rgba(240,234,216,0.45)" }}>{k}:</em>{" "}
            <span style={{ color: "var(--chalk)" }}>{typeof v === "object" ? JSON.stringify(v) : String(v)}</span>
          </span>
        ))}
      </span>
    </div>
  );
}
