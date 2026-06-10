export default function Header({ health }) {
  return (
    <header className="flex items-center justify-between px-6 pt-5 pb-2">
      <div className="flex items-center gap-4">
        {/* hand-sketched globe-as-football logo */}
        <svg width="58" height="58" viewBox="0 0 100 100" aria-label="Globus logo">
          <filter id="logoRough">
            <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" seed="4" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="3" />
          </filter>
          <g filter="url(#logoRough)" fill="none" stroke="var(--chalk)" strokeWidth="2.6" strokeLinecap="round">
            <circle cx="50" cy="50" r="34" />
            <path d="M50 16 C 38 34, 38 66, 50 84 M50 16 C 62 34, 62 66, 50 84" opacity="0.8" />
            <path d="M18 42 Q 50 30 82 42 M18 60 Q 50 70 82 60" opacity="0.8" />
            {/* pentagon patch — the football tell */}
            <path d="M50 40 l 9 7 l -3.5 11 h -11 L 41 47 Z" fill="var(--volt)" stroke="var(--board-deep)" strokeWidth="2" />
            {/* orbit swoosh */}
            <path d="M8 62 Q 50 96 94 50" stroke="var(--volt)" strokeWidth="3" strokeDasharray="1 7" />
          </g>
        </svg>
        <div>
          <h1 className="font-splash text-3xl leading-none tracking-wide" style={{ color: "var(--chalk)" }}>
            Globus <span style={{ color: "var(--volt)" }}>2026</span>
          </h1>
          <p className="font-chalk text-lg leading-tight" style={{ color: "var(--chalk-dim)" }}>
            the gaffer's board · autonomous World Cup logistics agent
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 text-xs" style={{ color: "var(--chalk-dim)" }}>
        <Badge ok={!!health} label={health ? `brain: ${health.llm}` : "brain: …"} />
        <Badge ok={!!health} label={health ? `store: ${health.db}` : "store: …"} />
        <span className="font-chalk -rotate-2 text-base" style={{ color: "var(--tape)" }}>
          Gemini 3 · MongoDB MCP · Cloud Run
        </span>
      </div>
    </header>
  );
}

function Badge({ ok, label }) {
  return (
    <span className="flex items-center gap-1.5 rounded-full border border-dashed px-2.5 py-1"
      style={{ borderColor: "rgba(240,234,216,0.35)" }}>
      <span className={`h-2 w-2 rounded-full ${ok ? "" : "chalk-pulse"}`}
        style={{ background: ok ? "var(--volt)" : "var(--alert)" }} />
      {label}
    </span>
  );
}
