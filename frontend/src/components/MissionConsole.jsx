import { useEffect, useRef, useState } from "react";

/* The dugout radio: chat input, the agent's running chain-of-thought as
   taped notes & ticket stubs, and the HITL approval cards. */

const QUICK_PLAYS = [
  { label: "🚆 \"I missed my train to the stadium!\"", msg: "I missed my train to the stadium!" },
  { label: "📦 \"Scarf stall is running low — handle it\"", msg: "Vendor inventory surge — scarves running low at the stadium, handle it" },
];

export default function MissionConsole({ events, busy, awaiting, options, onSend, onApprove }) {
  const [text, setText] = useState("");
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [events, awaiting]);

  const send = (msg) => {
    if (!msg.trim() || busy) return;
    setText("");
    onSend(msg.trim());
  };

  return (
    <div className="flex h-full flex-col">
      <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1 pt-2">
        {events.length === 0 && (
          <div className="font-chalk mt-6 -rotate-1 text-center text-2xl" style={{ color: "var(--chalk-dim)" }}>
            radio silence… send a play, gaffer ↓
          </div>
        )}
        {events.map((e, i) => (
          <EventCard key={i} evt={e} />
        ))}

        {awaiting && (
          <div className="pop-in space-y-2 pt-2">
            <p className="font-chalk text-xl" style={{ color: "var(--tape)" }}>
              ✋ agent paused — pick the play to execute:
            </p>
            {options.map((o) => (
              <button key={o.id} onClick={() => onApprove(o.id)}
                className="tape-card block w-full rounded-sm border border-dashed p-3 text-left transition-transform hover:-rotate-1 hover:scale-[1.015]"
                style={{ borderColor: "rgba(217,255,63,0.5)" }}>
                <span className="font-bold" style={{ color: "var(--volt)" }}>{o.title}</span>
                <span className="ml-2 text-xs" style={{ color: "var(--alert)" }}>{o.risk}</span>
                <p className="mt-1 text-sm" style={{ color: "var(--chalk)" }}>{o.detail}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="pt-3">
        <div className="mb-2 flex flex-wrap gap-2">
          {QUICK_PLAYS.map((q) => (
            <button key={q.msg} onClick={() => send(q.msg)} disabled={busy}
              className="font-chalk rounded-full border border-dashed px-3 py-0.5 text-base transition hover:rotate-1 disabled:opacity-40"
              style={{ borderColor: "rgba(240,234,216,0.4)", color: "var(--chalk-dim)" }}>
              {q.label}
            </button>
          ))}
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(text); }}>
          <input value={text} onChange={(e) => setText(e.target.value)} disabled={busy}
            placeholder={busy ? "agent on the pitch…" : "shout to the agent…"}
            className="min-w-0 flex-1 rounded-sm border border-dashed bg-transparent px-3 py-2 outline-none placeholder:italic"
            style={{ borderColor: "rgba(240,234,216,0.4)", color: "var(--chalk)" }} />
          <button type="submit" disabled={busy || !text.trim()}
            className="font-chalk rounded-sm px-4 text-xl font-bold transition hover:-rotate-2 disabled:opacity-40"
            style={{ background: "var(--volt)", color: "var(--board-deep)" }}>
            play ▸
          </button>
        </form>
      </div>
    </div>
  );
}

function EventCard({ evt }) {
  switch (evt.kind) {
    case "user":
      return (
        <div className="pop-in ml-8 rounded-sm border border-dashed p-2.5 text-sm"
          style={{ borderColor: "rgba(127,212,255,0.5)", background: "rgba(127,212,255,0.07)" }}>
          <span className="font-chalk text-base" style={{ color: "var(--sky)" }}>you · </span>
          {evt.text}
        </div>
      );
    case "thinking":
      return (
        <div className="pop-in font-chalk -rotate-[0.4deg] pl-1 text-lg leading-snug" style={{ color: "var(--chalk)" }}>
          <span style={{ color: "var(--chalk-dim)" }}>✎ </span>{evt.text}
        </div>
      );
    case "tool_call":
      return (
        <Stub color="var(--sky)" tag="TOOL ▸">
          <code className="text-xs">{evt.tool}({JSON.stringify(evt.args)})</code>
        </Stub>
      );
    case "tool_result": {
      const isErr = evt.result && evt.result.error;
      return (
        <Stub color={isErr ? "var(--alert)" : "rgba(240,234,216,0.6)"} tag={isErr ? "FAIL ◂" : "DATA ◂"}>
          <code className="block max-h-24 overflow-hidden text-ellipsis text-xs">
            {JSON.stringify(evt.result)}
          </code>
        </Stub>
      );
    }
    case "pivot":
      return (
        <div className="pop-in whistle-shake rounded-sm border-2 border-dashed p-2.5"
          style={{ borderColor: "var(--alert)", background: "rgba(255,107,87,0.08)" }}>
          <span className="font-chalk text-xl" style={{ color: "var(--alert)" }}>⟳ autonomous pivot — </span>
          <span className="text-sm">{evt.text}</span>
        </div>
      );
    case "executing":
      return <p className="pop-in font-chalk text-lg" style={{ color: "var(--volt)" }}>▶ {evt.text}</p>;
    case "action":
      return <p className="pop-in pl-1 text-sm font-medium" style={{ color: "var(--volt)" }}>{evt.text}</p>;
    case "done":
      return (
        <div className="pop-in tape-card mt-2 rounded-sm p-3" style={{ outline: "2px dashed rgba(217,255,63,0.6)" }}>
          <span className="font-chalk text-2xl" style={{ color: "var(--volt)" }}>FULL TIME ⚽ </span>
          <p className="mt-1 text-sm">{evt.summary}</p>
        </div>
      );
    default:
      return null;
  }
}

function Stub({ color, tag, children }) {
  return (
    <div className="pop-in flex items-start gap-2 border-l-2 border-dashed py-1 pl-3" style={{ borderColor: color }}>
      <span className="shrink-0 text-[10px] font-bold tracking-widest" style={{ color }}>{tag}</span>
      <div className="min-w-0" style={{ color: "var(--chalk-dim)" }}>{children}</div>
    </div>
  );
}
