/* The tactics board — a hand-chalked map of the matchday city.
   Routes light up as the agent plans; the sold-out route gets the red
   scribble; the fan token physically travels the winning route. */

const ROUTES = {
  A: "M150,205 C 280,150 480,140 612,196", // Coyoacán → stadium (MetroFan, sells out)
  B: "M150,205 C 250,300 460,310 615,235", // Coyoacán → stadium (Copa Shuttle)
  C: "M138,352 C 330,400 520,330 618,242", // Xochimilco hub → stadium (VoltRide)
};

export default function PitchMap({ phase, pivoted, scenario }) {
  const executing = phase === "executing" || phase === "done";
  const planning = phase === "planning" || phase === "awaiting";
  const winner = pivoted ? "C" : "A";

  return (
    <svg viewBox="0 0 800 520" className="h-full w-full" role="img" aria-label="Matchday tactics map">
      <defs>
        <filter id="chalkR">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="9" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="4" />
        </filter>
        <filter id="chalkSoft">
          <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" seed="2" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.5" />
        </filter>
      </defs>

      {/* ── faint half-pitch chalk markings, purely decorative */}
      <g filter="url(#chalkSoft)" stroke="rgba(240,234,216,0.13)" fill="none" strokeWidth="2">
        <rect x="30" y="30" width="740" height="460" rx="8" />
        <circle cx="400" cy="260" r="90" />
        <line x1="400" y1="30" x2="400" y2="490" />
        <rect x="30" y="150" width="120" height="220" />
        <rect x="650" y="150" width="120" height="220" />
      </g>

      {/* ── scattered tactical doodles */}
      <g className="font-chalk" fill="rgba(240,234,216,0.35)" fontSize="26" fontFamily="Caveat">
        <text x="330" y="70" transform="rotate(-3 330 70)">matchday · Argentina vs Mexico</text>
        <text x="640" y="478" transform="rotate(2 640 478)">kickoff 95'</text>
      </g>
      {/* sun doodle */}
      <g filter="url(#chalkSoft)" stroke="rgba(217,255,63,0.5)" fill="none" strokeWidth="2">
        <circle cx="735" cy="75" r="16" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <line key={a}
            x1={735 + 24 * Math.cos((a * Math.PI) / 180)} y1={75 + 24 * Math.sin((a * Math.PI) / 180)}
            x2={735 + 32 * Math.cos((a * Math.PI) / 180)} y2={75 + 32 * Math.sin((a * Math.PI) / 180)} />
        ))}
      </g>

      {/* ── the three routes */}
      <g fill="none" strokeLinecap="round">
        <Route d={ROUTES.A} active={planning || (executing && winner === "A")}
          dead={pivoted} label="MetroFan Express · $14" lx="320" ly="150" />
        <Route d={ROUTES.B} active={planning} label="Copa Shuttle · $18" lx="340" ly="330" />
        <Route d={ROUTES.C} active={planning || (executing && winner === "C")}
          label="VoltRide · $26" lx="380" ly="402" />
      </g>

      {/* red scribble over the sold-out route */}
      {pivoted && (
        <g filter="url(#chalkR)" stroke="var(--alert)" strokeWidth="3.5" fill="none" className="pop-in">
          <path d="M350,128 l 36 40 m 2 -42 l -40 44" />
          <text x="395" y="135" fontFamily="Caveat" fontSize="26" fill="var(--alert)" stroke="none"
            transform="rotate(-4 395 135)">sold out!</text>
        </g>
      )}

      {/* ── origin nodes */}
      <Node x={150} y={205} label="Coyoacán" sub="fan #10 last seen" hot={phase !== "idle"} />
      <Node x={138} y={352} label="Xochimilco Hub" sub="shuttle depot" hot={pivoted} />

      {/* ── the stadium: hand-sketched bowl */}
      <g filter="url(#chalkR)" stroke="var(--chalk)" fill="none" strokeWidth="2.6">
        <ellipse cx="672" cy="228" rx="78" ry="34" />
        <ellipse cx="672" cy="218" rx="78" ry="34" opacity="0.85" />
        <ellipse cx="672" cy="222" rx="42" ry="16" stroke="var(--volt)" strokeWidth="2" />
        <path d="M594 228 v-10 M750 228 v-10" />
        {/* floodlights */}
        <path d="M600 178 l -10 -26 m 10 26 l 6 -27 M744 178 l 10 -26 m -10 26 l -6 -27" strokeWidth="2" />
        <circle cx="588" cy="148" r="5" fill="var(--tape)" stroke="none" opacity="0.9" />
        <circle cx="757" cy="148" r="5" fill="var(--tape)" stroke="none" opacity="0.9" />
      </g>
      <text x="672" y="296" textAnchor="middle" fontFamily="Caveat" fontSize="28" fill="var(--chalk)"
        transform="rotate(-1.5 672 296)">Estadio Azteca</text>
      <text x="672" y="318" textAnchor="middle" fontFamily="Caveat" fontSize="19" fill="rgba(240,234,216,0.5)">
        87,000 expected · gates open
      </text>

      {/* vendor stall — flashes during vendor missions */}
      <g filter="url(#chalkSoft)" className={scenario === "vendor_surge" && phase !== "idle" ? "whistle-shake" : ""}>
        <g stroke={scenario === "vendor_surge" && phase !== "idle" ? "var(--volt)" : "rgba(240,234,216,0.55)"}
          fill="none" strokeWidth="2.2">
          <path d="M560 360 h 56 l -6 34 h -44 Z" />
          <path d="M554 360 q 34 -22 68 0" />
          <path d="M566 374 h 44 M568 384 h 40" opacity="0.6" />
        </g>
        <text x="588" y="424" textAnchor="middle" fontFamily="Caveat" fontSize="19"
          fill={scenario === "vendor_surge" && phase !== "idle" ? "var(--volt)" : "rgba(240,234,216,0.5)"}>
          merch stall · stock watch
        </text>
      </g>

      {/* ── fan token #10 travels the winning route */}
      {executing && (
        <g key={winner}>
          <circle r="13" fill="var(--volt)" stroke="var(--board-deep)" strokeWidth="3">
            <animateMotion dur="4s" fill="freeze" path={ROUTES[winner]} rotate="0" />
          </circle>
          <text fontSize="13" fontWeight="700" fill="var(--board-deep)" textAnchor="middle" dy="4.5"
            fontFamily="Space Grotesk">
            10
            <animateMotion dur="4s" fill="freeze" path={ROUTES[winner]} />
          </text>
        </g>
      )}
      {!executing && (
        <g className={phase !== "idle" ? "chalk-pulse" : ""}>
          <circle cx="150" cy="205" r="13" fill="var(--volt)" stroke="var(--board-deep)" strokeWidth="3" />
          <text x="150" y="209.5" fontSize="13" fontWeight="700" fill="var(--board-deep)" textAnchor="middle"
            fontFamily="Space Grotesk">10</text>
        </g>
      )}
    </svg>
  );
}

function Route({ d, active, dead, label, lx, ly }) {
  const color = dead ? "rgba(255,107,87,0.65)" : active ? "var(--volt)" : "rgba(240,234,216,0.28)";
  return (
    <g filter="url(#chalkR)">
      <path d={d} stroke={color} strokeWidth={active && !dead ? 3.2 : 2.2}
        strokeDasharray="10 9" className={active && !dead ? "march" : ""} />
      <text x={lx} y={ly} fontFamily="Caveat" fontSize="20" fill={color} stroke="none"
        transform={`rotate(-2 ${lx} ${ly})`}>{label}</text>
    </g>
  );
}

function Node({ x, y, label, sub, hot }) {
  return (
    <g>
      <g filter="url(#chalkSoft)">
        <circle cx={x} cy={y} r="22" fill="none" stroke={hot ? "var(--sky)" : "rgba(240,234,216,0.4)"} strokeWidth="2.4" />
        <circle cx={x} cy={y} r="4" fill={hot ? "var(--sky)" : "rgba(240,234,216,0.4)"} />
      </g>
      <text x={x} y={y + 46} textAnchor="middle" fontFamily="Caveat" fontSize="22" fill="var(--chalk)">{label}</text>
      <text x={x} y={y + 64} textAnchor="middle" fontFamily="Caveat" fontSize="16" fill="rgba(240,234,216,0.5)">{sub}</text>
    </g>
  );
}
