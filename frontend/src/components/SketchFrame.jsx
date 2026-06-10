import { useMemo, useId } from "react";

/* A panel whose border is a hand-wobbled SVG rectangle — every frame is
   drawn slightly differently, like chalk lines on the gaffer's board. */

function wobblePath(w, h, seed, inset = 4) {
  let s = seed;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280 - 0.5;
  };
  const j = () => (rnd() * 5).toFixed(1);
  const pts = [];
  const steps = 7;
  for (let i = 0; i <= steps; i++) pts.push([inset + ((w - 2 * inset) * i) / steps, inset]);
  for (let i = 1; i <= steps; i++) pts.push([w - inset, inset + ((h - 2 * inset) * i) / steps]);
  for (let i = 1; i <= steps; i++) pts.push([w - inset - ((w - 2 * inset) * i) / steps, h - inset]);
  for (let i = 1; i <= steps; i++) pts.push([inset, h - inset - ((h - 2 * inset) * i) / steps]);
  return (
    pts
      .map(([x, y], i) => `${i === 0 ? "M" : "L"}${(x + +j()).toFixed(1)},${(y + +j()).toFixed(1)}`)
      .join(" ") + " Z"
  );
}

export default function SketchFrame({ children, className = "", label, labelColor = "var(--volt)", seed = 7, tone = "rgba(240,234,216,0.75)" }) {
  const id = useId().replace(/:/g, "");
  const d1 = useMemo(() => wobblePath(400, 300, seed), [seed]);
  const d2 = useMemo(() => wobblePath(400, 300, seed * 3 + 11), [seed]);
  return (
    <div className={`relative ${className}`}>
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 400 300"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <filter id={`rough-${id}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed={seed} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3.5" />
        </filter>
        <path d={d1} fill="rgba(10,32,20,0.55)" stroke={tone} strokeWidth="2.2" filter={`url(#rough-${id})`} vectorEffect="non-scaling-stroke" />
        <path d={d2} fill="none" stroke={tone} strokeWidth="1" opacity="0.35" filter={`url(#rough-${id})`} vectorEffect="non-scaling-stroke" />
      </svg>
      {label && (
        <span
          className="font-chalk absolute -top-4 left-5 z-10 -rotate-2 px-2 text-xl"
          style={{ color: labelColor, background: "var(--board)" }}
        >
          {label}
        </span>
      )}
      <div className="relative z-[1] h-full p-4">{children}</div>
    </div>
  );
}
