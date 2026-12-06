import React from 'react';

const STARS = [
  [320, 70], [410, 130], [520, 60], [610, 150], [700, 90], [760, 210], [350, 210], [470, 190], [880, 70], [260, 150],
];

const TOWER_X = [60, 132, 202];

/** Distinct SVG structure art for each of the 5 castle defense buildings, anchored at (0, 0) = battlement floor. */
function DefenseStructure({ code, x, index }) {
  const boltDelay = `${index * -0.55}s`;
  switch (code) {
    case 'archer-tower':
      return (
        <g transform={`translate(${x} 232)`}>
          <rect x="-24" y="-74" width="48" height="74" rx="2" fill="#4f436e" stroke="#2c2448" strokeWidth="2" />
          <rect x="-28" y="-82" width="56" height="12" rx="2" fill="#7a5230" />
          <polygon points="-32,-82 0,-112 32,-82" fill="#9a5139" stroke="#5c2d20" strokeWidth="2" />
          <rect x="-6" y="-58" width="12" height="20" rx="6" fill="#181230" />
          {/* Bow & arrow */}
          <path d="M18 -64 Q30 -52 18 -40" fill="none" stroke="#ddb55f" strokeWidth="3" strokeLinecap="round" />
          <line x1="18" y1="-64" x2="18" y2="-40" stroke="#e4def2" strokeWidth="1.2" />
          <path
            d="M24 -52 C190 -96 420 120 620 326"
            transform={`translate(${-x} -232)`}
            fill="none"
            stroke="#ddb55f"
            strokeWidth="3"
            strokeDasharray="10 14"
            className="battle__bolt"
            style={{ animationDelay: boltDelay }}
          />
        </g>
      );

    case 'wizard-tower':
      return (
        <g transform={`translate(${x} 232)`}>
          <path d="M-22 0 L-16 -88 L16 -88 L22 0 Z" fill="#3b2f86" stroke="#231957" strokeWidth="2" />
          <polygon points="-24,-88 0,-124 24,-88" fill="#5b46b8" />
          <circle cx="0" cy="-136" r="18" fill="#2fe0a8" opacity="0.22" />
          <circle cx="0" cy="-136" r="10" fill="#2fe0a8" />
          <circle cx="0" cy="-48" r="7" fill="#2fe0a8" opacity="0.85" />
          <path
            d={`M${x} 96 C${x + 150} 40 500 130 644 338`}
            transform={`translate(${-x} -232)`}
            fill="none"
            stroke="#2fe0a8"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="2 12"
            className="battle__bolt"
            style={{ animationDelay: boltDelay }}
          />
        </g>
      );

    case 'crossbow-tower':
      return (
        <g transform={`translate(${x} 232)`}>
          <rect x="-24" y="-66" width="48" height="66" rx="3" fill="#3f3b64" stroke="#242042" strokeWidth="2" />
          <rect x="-28" y="-76" width="56" height="12" rx="2" fill="#6b4a3a" />
          {/* Mounted repeating crossbow */}
          <rect x="-12" y="-92" width="38" height="8" rx="2" fill="#8b6543" />
          <path d="M12 -108 Q26 -88 12 -68" fill="none" stroke="#9fb0c9" strokeWidth="4" strokeLinecap="round" />
          <line x1="12" y1="-108" x2="12" y2="-68" stroke="#cfe0ee" strokeWidth="1.5" />
          <path
            d={`M${x + 26} 144 L646 336`}
            transform={`translate(${-x} -232)`}
            fill="none"
            stroke="#7ad7ff"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="12 10"
            className="battle__bolt"
            style={{ animationDelay: boltDelay }}
          />
        </g>
      );

    case 'ballista':
      return (
        <g transform={`translate(${x} 232)`}>
          <rect x="-28" y="-44" width="56" height="44" rx="3" fill="#593f2d" stroke="#2c1d13" strokeWidth="2" />
          <line x1="-18" y1="-44" x2="18" y2="-76" stroke="#8a5a2b" strokeWidth="7" strokeLinecap="round" />
          <line x1="18" y1="-44" x2="-18" y2="-76" stroke="#8a5a2b" strokeWidth="7" strokeLinecap="round" />
          <path d="M-24 -84 Q10 -66 28 -84" fill="none" stroke="#d8c28a" strokeWidth="5" strokeLinecap="round" />
          <line x1="-10" y1="-72" x2="34" y2="-82" stroke="#cfe0ee" strokeWidth="5" strokeLinecap="round" />
          <polygon points="32,-88 46,-84 34,-76" fill="#e4def2" />
          <path
            d={`M${x + 36} 148 C${x + 210} 120 480 210 652 342`}
            transform={`translate(${-x} -232)`}
            fill="none"
            stroke="#f5a35c"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="18 18"
            className="battle__bolt battle__bolt--slow"
            style={{ animationDelay: boltDelay }}
          />
        </g>
      );

    case 'tesla-tower':
      return (
        <g transform={`translate(${x} 232)`}>
          <rect x="-20" y="-70" width="40" height="70" rx="3" fill="#323b5e" stroke="#1b213b" strokeWidth="2" />
          <rect x="-26" y="-82" width="52" height="9" rx="4" fill="#c77d48" />
          <rect x="-22" y="-98" width="44" height="9" rx="4" fill="#c77d48" />
          <line x1="0" y1="-98" x2="0" y2="-122" stroke="#9fb0c9" strokeWidth="6" />
          <circle cx="0" cy="-130" r="22" fill="#63d8ff" opacity="0.22" />
          <circle cx="0" cy="-130" r="12" fill="#a8f0ff" />
          <path
            d={`M${x} 102 L${x + 130} 150 L${x + 210} 125 L${x + 330} 225 L${x + 410} 210 L650 335`}
            transform={`translate(${-x} -232)`}
            fill="none"
            stroke="#8be9ff"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="16 10"
            className="battle__bolt"
            style={{ animationDelay: boltDelay }}
          />
        </g>
      );

    default:
      return null;
  }
}

/**
 * The idle-battle picture: renders the defense structures placed on the player's castle
 * (Archer Tower, Wizard Tower, Crossbow Tower, Ballista, Tesla Tower). If no defense structures
 * are placed on the castle, leaves only the weak lone Wizard on the wall.
 */
export default function BattleScene({ defense }) {
  const structures = defense?.structures || [];
  const isFallbackWizard = structures.length === 0;
  const totalDps = defense?.totalDps ?? 5;
  const primaryDmg = isFallbackWizard ? 3 : Math.max(12, Math.round(totalDps * 0.9));
  const secondaryDmg = isFallbackWizard ? 2 : Math.max(8, Math.round(totalDps * 0.45));

  return (
    <svg
      className="battle__scene"
      viewBox="0 0 930 520"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={
        isFallbackWizard
          ? 'Your weak Wizard defending from the castle wall'
          : `Castle defense structures (${structures.map((s) => s.name).join(', ')}) defending the wall`
      }
    >
      <defs>
        <linearGradient id="bs-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#150c2b" />
          <stop offset="0.6" stopColor="#27153f" />
          <stop offset="1" stopColor="#47214f" />
        </linearGradient>
        <g id="bs-grunt">
          <line x1="-34" y1="-34" x2="-34" y2="50" stroke="#6b4a3a" strokeWidth="4" strokeLinecap="round" />
          <path d="M-38 -34 -34 -48 -30 -34Z" fill="#9fb0c9" />
          <path d="M-28 52 -14 -28Q0 -56 14 -28L28 52Z" fill="#4a1f33" />
          <circle cx="-7" cy="-22" r="2.6" fill="#f5a35c" />
          <circle cx="7" cy="-22" r="2.6" fill="#f5a35c" />
        </g>
      </defs>

      <rect width="930" height="520" fill="url(#bs-sky)" />
      {STARS.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="#cdbfe8" opacity="0.7" className="battle__star" />
      ))}
      <circle cx="802" cy="98" r="30" fill="#d9cdb9" />

      <path d="M250 340C420 290 560 335 700 322 800 313 880 332 930 324V520H250Z" fill="#2a1648" />
      <rect x="250" y="385" width="680" height="135" fill="#170e2c" />
      <line x1="250" y1="385" x2="930" y2="385" stroke="#2f2152" strokeWidth="2" />

      {/* Castle wall */}
      <g fill="#2c2a66">
        <rect x="0" y="262" width="250" height="258" />
        {[0, 52, 104, 156, 208].map((x) => (
          <rect key={x} x={x} y="232" width="40" height="32" />
        ))}
      </g>
      <g fill="#14102e">
        {[40, 100, 160].map((x) => (
          <rect key={x} x={x} y="360" width="22" height="52" rx="11" />
        ))}
      </g>

      {isFallbackWizard ? (
        /* Weak Lone Wizard fallback when no defense structures exist on the castle */
        <g>
          <ellipse cx="145" cy="264" rx="44" ry="8" fill="#120a22" />
          <path d="M114 264 124 192Q145 180 166 192L176 264Z" fill="#3b2f86" />
          <circle cx="145" cy="226" r="8" fill="#2fe0a8" opacity="0.55" />
          <line x1="164" y1="202" x2="188" y2="174" stroke="#f0cfae" strokeWidth="7" strokeLinecap="round" />
          <line x1="192" y1="262" x2="192" y2="132" stroke="#8a5a2b" strokeWidth="5" strokeLinecap="round" />
          <circle cx="192" cy="128" r="18" fill="#2fe0a8" opacity="0.14" />
          <circle cx="192" cy="128" r="10" fill="#2fe0a8" opacity="0.75" />
          <circle cx="145" cy="176" r="15" fill="#f0cfae" />
          <path d="M118 176 145 106 172 176Q145 168 118 176Z" fill="#5b46b8" />
          <ellipse cx="145" cy="174" rx="31" ry="7" fill="#6a52c9" />
          {/* Weak slow bolt */}
          <path
            d="M192 128C330 140 520 210 646 340"
            fill="none"
            stroke="#2fe0a8"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="2 18"
            opacity="0.65"
            className="battle__bolt battle__bolt--slow"
          />
        </g>
      ) : (
        /* Active castle defense structures */
        structures.slice(0, 3).map((structure, idx) => (
          <DefenseStructure
            key={structure.slotId || `${structure.code}-${idx}`}
            code={structure.code}
            x={TOWER_X[idx] ?? 132}
            index={idx}
          />
        ))
      )}

      {/* Enemies */}
      <g className="battle__enemy">
        <use href="#bs-grunt" x="655" y="395" />
      </g>
      <g className="battle__enemy battle__enemy--late">
        <g transform="translate(770 428) scale(0.88)">
          <use href="#bs-grunt" />
        </g>
      </g>
      <g className="battle__enemy">
        <g transform="translate(868 392) scale(1.4)">
          <use href="#bs-grunt" />
          <path d="M-14 -28Q-30 -34 -28 -56Q-20 -42 -9 -38Z" fill="#d8c28a" />
          <path d="M14 -28Q30 -34 28 -56Q20 -42 9 -38Z" fill="#d8c28a" />
        </g>
      </g>

      {/* Impact & damage numbers */}
      <path
        d="m646 322 6 14 14 6-14 6-6 14-6-14-14-6 14-6Z"
        fill={isFallbackWizard ? '#7ff0cf' : '#ffd98a'}
        opacity={isFallbackWizard ? 0.55 : 1}
        className="battle__spark"
      />
      <text x="632" y="304" className="battle__dmg">-{primaryDmg}</text>
      <text x="742" y="318" className="battle__dmg battle__dmg--faint">-{secondaryDmg}</text>
    </svg>
  );
}
