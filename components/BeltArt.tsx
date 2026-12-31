type Props = { strap: string; buckle: string; accent?: string; id: string };

/** Simple product render: a coiled strap with a rectangular buckle. */
export default function BeltArt({ strap, buckle, accent = "#f4e2a6", id }: Props) {
  return (
    <svg viewBox="0 0 300 240" className="belt-art" aria-hidden="true">
      <defs>
        <linearGradient id={`b-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={accent} />
          <stop offset="0.45" stopColor={buckle} />
          <stop offset="1" stopColor="#1b1b1b" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id={`s-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={strap} />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      {/* coil */}
      <ellipse cx="150" cy="140" rx="112" ry="62" fill="none" stroke={`url(#s-${id})`} strokeWidth="26" />
      <ellipse cx="150" cy="140" rx="80" ry="40" fill="none" stroke={`url(#s-${id})`} strokeWidth="24" opacity="0.92" />
      <ellipse cx="150" cy="140" rx="112" ry="62" fill="none" stroke="#fff" strokeOpacity="0.08" strokeWidth="1" strokeDasharray="3 5" />
      {/* tail */}
      <path d="M40 140 C 40 190, 120 210, 180 202" fill="none" stroke={strap} strokeWidth="24" strokeLinecap="round" />
      {/* buckle */}
      <g transform="translate(196 92) rotate(-8)">
        <rect x="0" y="0" width="74" height="58" rx="8" fill={`url(#b-${id})`} />
        <rect x="10" y="10" width="54" height="38" rx="4" fill="none" stroke="#000" strokeOpacity="0.18" />
        <rect x="6" y="6" width="62" height="6" rx="3" fill="#fff" opacity="0.25" />
      </g>
    </svg>
  );
}
