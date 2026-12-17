// Small line drawings of what each framework asks you to fill in (a tree, a
// 2x2, a chart…), so the Library can be scanned by shape. Decorative only.
const FILL = "var(--color-glow-1)";

const SHAPES = {
  tree: (
    <>
      <rect x="2" y="12" width="7" height="6" rx="1.5" />
      <rect x="20" y="3" width="8" height="6" rx="1.5" />
      <rect x="20" y="12" width="8" height="6" rx="1.5" fill={FILL} />
      <rect x="20" y="21" width="8" height="6" rx="1.5" />
      <path d="M9 15h5M14 6v18M14 6h6M14 15h6M14 24h6" />
    </>
  ),
  matrix: (
    <>
      <rect x="3" y="3" width="11" height="11" rx="2" />
      <rect x="16" y="3" width="11" height="11" rx="2" />
      <rect x="3" y="16" width="11" height="11" rx="2" />
      <rect x="16" y="16" width="11" height="11" rx="2" fill={FILL} />
    </>
  ),
  canvas: (
    <>
      <rect x="3" y="4" width="24" height="22" rx="2" />
      <path d="M9 4v14M15 4v14M21 4v14M3 18h24M15 18v8" />
      <rect x="15" y="4" width="6" height="14" fill={FILL} stroke="none" />
    </>
  ),
  chart: (
    <>
      <path d="M4 26V4M4 26h22" />
      <path d="M8 20l5-6 4 3 8-9" />
      <circle cx="25" cy="8" r="1.8" fill={FILL} />
    </>
  ),
  list: <path d="M5 6h20M5 12h14M5 18h20M5 24h10" />,
  table: (
    <>
      <rect x="3" y="5" width="24" height="20" rx="2" />
      <path d="M3 11h24M3 18h24M12 5v20" />
      <rect x="3" y="5" width="24" height="6" rx="2" fill={FILL} stroke="none" opacity=".7" />
    </>
  ),
  timeline: (
    <>
      <path d="M3 15h24" />
      <circle cx="7" cy="15" r="2.5" fill={FILL} />
      <circle cx="15" cy="15" r="2.5" />
      <circle cx="23" cy="15" r="2.5" />
      <path d="M7 9v3M15 18v3M23 9v3" />
    </>
  ),
  cycle: (
    <>
      <path d="M22 8a10 10 0 1 0 3 7" />
      <polyline points="25 4 25 9 20 9" />
      <circle cx="15" cy="15" r="3" fill={FILL} />
    </>
  ),
  funnel: (
    <>
      <path d="M3 5h24l-9 10v9l-6 3V15z" />
      <path d="M8 10h14" />
      <polygon points="3,5 27,5 22.5,10 7.5,10" fill={FILL} stroke="none" />
    </>
  ),
  pyramid: (
    <>
      <path d="M15 3L27 26H3z" />
      <path d="M9 15h12M6 21h18" />
      <polygon points="15,3 21,15 9,15" fill={FILL} stroke="none" />
    </>
  ),
  radar: (
    <>
      <polygon points="15,3 27,12 22,26 8,26 3,12" />
      <polygon points="15,9 21,13 19,21 11,21 9,13" fill={FILL} />
      <path d="M15 3v12M27 12l-12 3M3 12l12 3" />
    </>
  ),
};

export default function Glyph({ kind, size = 30, className = "" }) {
  return (
    <svg
      viewBox="0 0 30 30"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={className}
      fill="none"
      stroke="var(--color-accent)"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {SHAPES[kind] || SHAPES.canvas}
    </svg>
  );
}
