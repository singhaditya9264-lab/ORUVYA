import "../style/HeroVisual.css";

// Brand colours (Home.css ke maroon theme se match)
const MAROON = "#8b1e3f";
const ROSE = "#c2476a";
const GOLD = "#d4a24c";
const INK = "#2d1a20";

const CX = 260; // arch ka center-x
const CY = 230; // arch ke arc ka center-y
const R = 200; // arch radius

// Arch ke upar marigold garland ke points
const garland = Array.from({ length: 23 }, (_, i) => {
  const a = Math.PI + (Math.PI * i) / 22;
  return {
    x: CX + R * Math.cos(a),
    y: CY + R * Math.sin(a),
    big: i % 2 === 0,
  };
});

const Sparkle = ({ x, y, s = 10, fill = GOLD }) => (
  <path
    d={`M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s}Z`}
    fill={fill}
  />
);

const Pill = ({ x, y, w, label }) => (
  <g>
    <rect x={x - w / 2} y={y - 15} width={w} height="30" rx="15" fill="#fff" stroke={GOLD} strokeWidth="1.5" />
    <text x={x} y={y + 5} textAnchor="middle" fontSize="13" fontWeight="700" fill={MAROON}>
      {label}
    </text>
  </g>
);

export const HeroVisual = () => (
  <div className="hero-visual" aria-hidden="true">
    <svg viewBox="0 0 520 580" role="img" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="hvArch" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fde8ec" />
          <stop offset="1" stopColor="#f2b8c5" />
        </linearGradient>
        <radialGradient id="hvGlow" cx="0.5" cy="0.45" r="0.55">
          <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <filter id="hvShadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor={MAROON} floodOpacity="0.25" />
        </filter>
      </defs>

      {/* Arch (jharokha) */}
      <path d="M60 560 V230 A200 200 0 0 1 460 230 V560 Z" fill="url(#hvArch)" stroke={GOLD} strokeWidth="3" />
      <path
        d="M78 560 V230 A182 182 0 0 1 442 230 V560"
        fill="none"
        stroke={GOLD}
        strokeWidth="1.5"
        strokeDasharray="3 7"
        strokeLinecap="round"
      />
      <circle cx={CX} cy="250" r="165" fill="url(#hvGlow)" />

      {/* Mandala */}
      <g fill="none" stroke={GOLD} opacity="0.55">
        <circle cx={CX} cy="250" r="150" strokeWidth="1.2" strokeDasharray="2 6" strokeLinecap="round" />
        <circle cx={CX} cy="250" r="112" strokeWidth="1" />
      </g>
      <g fill={GOLD} opacity="0.28">
        {Array.from({ length: 12 }, (_, i) => (
          <ellipse key={i} cx={CX} cy="168" rx="14" ry="42" transform={`rotate(${i * 30} ${CX} 250)`} />
        ))}
      </g>

      {/* Marigold garland */}
      {garland.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r={p.big ? 11 : 8} fill={p.big ? "#f39c12" : "#e67e22"} />
          <circle cx={p.x} cy={p.y} r={p.big ? 5 : 3.5} fill="#ffd36b" />
        </g>
      ))}

      {/* Photographer (center) */}
      <g filter="url(#hvShadow)">
        <circle cx={CX} cy="250" r="80" fill={MAROON} />
        <circle cx={CX} cy="250" r="72" fill="none" stroke={GOLD} strokeWidth="1.5" />
        <rect x="213" y="232" width="94" height="64" rx="11" fill="#fff" />
        <rect x="238" y="218" width="44" height="18" rx="5" fill="#fff" />
        <circle cx={CX} cy="265" r="22" fill={INK} />
        <circle cx={CX} cy="265" r="14" fill={ROSE} />
        <circle cx={CX} cy="265" r="6" fill="#fff" opacity="0.85" />
        <circle cx="293" cy="244" r="3.5" fill={MAROON} />
      </g>
      <Pill x={CX} y={352} w={126} label="Photographers" />

      {/* Makeup artist (bottom-left) */}
      <g className="hv-float hv-float-a" filter="url(#hvShadow)">
        <circle cx="105" cy="465" r="52" fill="#fff7ee" stroke={GOLD} strokeWidth="3" />
        <rect x="93" y="466" width="24" height="24" rx="3" fill="#b8862f" />
        <rect x="95" y="450" width="20" height="17" rx="2" fill={INK} />
        <path d="M96 450 V434 Q105 420 114 434 V450 Z" fill="#c2185b" />
        <path d="M130 440 l4 -10 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 z" fill={GOLD} />
      </g>
      <Pill x={105} y={538} w={128} label="Makeup Artists" />

      {/* Mehndi artist (bottom-right) */}
      <g className="hv-float hv-float-b" filter="url(#hvShadow)">
        <circle cx="415" cy="465" r="52" fill="#fff7ee" stroke={GOLD} strokeWidth="3" />
        <g fill="#f3cfae" stroke="#b9805a" strokeWidth="1">
          <rect x="396" y="456" width="38" height="32" rx="13" />
          <rect x="396" y="434" width="7.5" height="30" rx="3.75" />
          <rect x="405" y="428" width="7.5" height="34" rx="3.75" />
          <rect x="414" y="428" width="7.5" height="34" rx="3.75" />
          <rect x="423" y="434" width="7.5" height="30" rx="3.75" />
          <rect x="430" y="458" width="7.5" height="22" rx="3.75" transform="rotate(-35 433 470)" />
        </g>
        <g fill="none" stroke="#7a2e1d" strokeWidth="1.4" strokeLinecap="round">
          <circle cx="415" cy="472" r="5" />
          {Array.from({ length: 6 }, (_, i) => (
            <ellipse key={i} cx="415" cy="464" rx="2.2" ry="3.6" transform={`rotate(${i * 60} 415 472)`} />
          ))}
        </g>
        <g fill="#7a2e1d">
          <circle cx="399.7" cy="442" r="1.4" />
          <circle cx="408.7" cy="437" r="1.4" />
          <circle cx="417.7" cy="437" r="1.4" />
          <circle cx="426.7" cy="442" r="1.4" />
          <circle cx="408.7" cy="448" r="1.4" />
          <circle cx="417.7" cy="448" r="1.4" />
        </g>
      </g>
      <Pill x={415} y={538} w={128} label="Mehndi Artists" />

      {/* Sparkles */}
      <Sparkle x={92} y={120} s={12} />
      <Sparkle x={440} y={100} s={9} fill={ROSE} />
      <Sparkle x={478} y={330} s={11} />
      <Sparkle x={40} y={360} s={8} fill={ROSE} />
    </svg>
  </div>
);