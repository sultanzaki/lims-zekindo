// Decorative petri dish for the sign-in page. Positions are fixed so the server
// and browser render the same drawing.
const COLONIES: [x: number, y: number, r: number, opacity: number][] = [
  [132, 118, 26, 0.9], [176, 92, 9, 0.55], [98, 166, 12, 0.6], [232, 134, 17, 0.75],
  [268, 196, 30, 0.85], [204, 214, 8, 0.45], [152, 246, 21, 0.7], [112, 280, 7, 0.4],
  [214, 290, 34, 0.9], [284, 264, 10, 0.5], [308, 144, 7, 0.4], [180, 168, 5, 0.35],
  [86, 226, 16, 0.55], [244, 82, 6, 0.4], [256, 318, 13, 0.6], [164, 322, 9, 0.45],
  [320, 228, 5, 0.35], [130, 204, 4, 0.3], [228, 246, 4, 0.3], [190, 124, 3, 0.3],
];

export default function ColonyPlate({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" aria-hidden="true" className={className}>
      <circle cx="200" cy="200" r="190" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
      <circle cx="200" cy="200" r="172" fill="none" stroke="rgba(255,255,255,0.10)" />
      {COLONIES.map(([x, y, r, opacity], i) => (
        <g key={i} className="drift" style={{ animationDuration: `${6 + (i % 5)}s`, animationDelay: `${-i * 0.7}s` }}>
        <g className="colony" style={{ animationDelay: `${i * 70}ms` }}>
          {/* Matte colony: faint spreading edge, body, denser centre */}
          <circle cx={x} cy={y} r={r * 1.22} fill="#e9e3c8" opacity={opacity * 0.12} />
          <circle cx={x} cy={y} r={r} fill="#e9e3c8" opacity={opacity * 0.62} />
          <circle cx={x + r * 0.08} cy={y + r * 0.06} r={r * 0.55} fill="#f6f1da" opacity={opacity * 0.55} />
          <circle cx={x + r * 0.08} cy={y + r * 0.06} r={r * 0.2} fill="#cfc59a" opacity={opacity * 0.8} />
        </g>
        </g>
      ))}
    </svg>
  );
}
