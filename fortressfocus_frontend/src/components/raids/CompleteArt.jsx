import React from 'react';

const SPARKLES = [
  [120, 190, 9, '#ddb55f'], [340, 130, 7, '#2fe0a8'], [560, 190, 9, '#2fe0a8'], [650, 270, 8, '#ddb55f'],
  [80, 300, 8, '#ddb55f'], [250, 150, 6, '#2fe0a8'], [470, 130, 6, '#ddb55f'], [660, 410, 7, '#2fe0a8'],
];

function Sparkle({ x, y, r, color, i }) {
  const d = `M${x} ${y - r}L${x + r * 0.28} ${y - r * 0.28}L${x + r} ${y}L${x + r * 0.28} ${y + r * 0.28}L${x} ${y + r}L${x - r * 0.28} ${y + r * 0.28}L${x - r} ${y}L${x - r * 0.28} ${y - r * 0.28}Z`;
  return <path d={d} fill={color} className="complete-art__sparkle" style={{ animationDelay: `${i * 0.35}s` }} />;
}

/** The outcome picture: defense alongside a glowing chest of Coins on victory, or dimmed on defeat. */
export default function CompleteArt({ defense, defeat = false }) {
  const structures = defense?.structures || [];
  const isFallbackWizard = structures.length === 0;

  return (
    <svg
      className="complete-art"
      viewBox="0 0 720 760"
      role="img"
      aria-label={
        defeat
          ? 'Your overwhelmed defense after a failed raid'
          : isFallbackWizard
            ? 'Your Wizard beside an open chest of coins'
            : 'Your defense structures beside an open chest of coins'
      }
    >
      <defs>
        <radialGradient id="ca-glow" cx="0.55" cy="0.6" r="0.4">
          <stop offset="0" stopColor={defeat ? '#e0604c' : '#ddb55f'} stopOpacity={defeat ? '0.28' : '0.5'} />
          <stop offset="0.55" stopColor="#8a5cd0" stopOpacity="0.14" />
          <stop offset="1" stopColor="#8a5cd0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="720" height="760" fill="url(#ca-glow)" />

      {!defeat && (
        <>
          <g fill="#cdbfe8" opacity="0.07">
            <polygon points="410,590 250,130 330,130" />
            <polygon points="410,590 360,110 450,110" />
            <polygon points="410,590 480,120 580,150" />
          </g>

          {SPARKLES.map(([x, y, r, color], i) => (
            <Sparkle key={`${x}-${y}`} x={x} y={y} r={r} color={color} i={i} />
          ))}
        </>
      )}

      <ellipse cx="260" cy="728" rx="200" ry="26" fill="#0a0616" opacity="0.8" />

      {isFallbackWizard ? (
        /* Lone Wizard fallback */
        <g>
          <path d="M170 726 196 540Q250 512 304 540L330 726Z" fill="#3b2f86" />
          <path d="M170 726 176 690H324L330 726Z" fill="#2d2468" />
          <circle cx="250" cy="632" r="22" fill="#2fe0a8" opacity="0.7" />
          <line x1="298" y1="570" x2="334" y2="494" stroke="#f0cfae" strokeWidth="14" strokeLinecap="round" />
          <line x1="350" y1="726" x2="350" y2="356" stroke="#8a5a2b" strokeWidth="9" strokeLinecap="round" />
          <circle cx="350" cy="340" r="28" fill="#2fe0a8" opacity="0.2" />
          <circle cx="350" cy="340" r="18" fill="#2fe0a8" opacity="0.8" />
          <circle cx="250" cy="496" r="34" fill="#f0cfae" />
          <path d="M180 496 250 330 320 496Q250 478 180 496Z" fill="#5b46b8" />
          <ellipse cx="250" cy="492" rx="74" ry="16" fill="#6a52c9" />
        </g>
      ) : (
        /* Castle defense tower monument */
        <g>
          <rect x="130" y="420" width="210" height="306" rx="6" fill="#2c2a66" stroke="#4c4799" strokeWidth="4" />
          {[130, 180, 230, 280].map((x) => (
            <rect key={x} x={x} y="388" width="38" height="34" fill="#3a377d" />
          ))}
          <rect x="176" y="290" width="118" height="100" fill="#4f436e" stroke="#2c2448" strokeWidth="3" />
          <polygon points="164,290 235,208 306,290" fill="#9a5139" stroke="#5c2d20" strokeWidth="3" />
          <circle cx="235" cy="192" r="24" fill="#2fe0a8" opacity="0.25" />
          <circle cx="235" cy="192" r="14" fill="#ddb55f" />
          <rect x="212" y="540" width="46" height="90" rx="23" fill="#14102e" />
        </g>
      )}

      {/* Coin Chest */}
      <ellipse cx="500" cy="720" rx="130" ry="16" fill="#0a0616" opacity="0.7" />
      <rect x="420" y="612" width="170" height="108" rx="6" fill="#7a5230" stroke="#ddb55f" strokeWidth="5" />
      <rect x="486" y="612" width="34" height="108" fill="#ddb55f" />
      <rect x="492" y="650" width="22" height="26" rx="5" fill="#2b1a0c" />
      <g transform="rotate(-38 420 612)">
        <rect x="414" y="548" width="176" height="64" rx="6" fill="#7a5230" stroke="#ddb55f" strokeWidth="5" />
        <rect x="480" y="548" width="34" height="64" fill="#ddb55f" />
      </g>
      {!defeat && (
        <>
          <ellipse cx="505" cy="612" rx="80" ry="12" fill="#ffd98a" opacity="0.65" />

          {/* Floating Gold Coins */}
          <g className="complete-art__loot">
            <circle cx="470" cy="520" r="34" fill="#ddb55f" stroke="#ffd98a" strokeWidth="5" />
            <circle cx="470" cy="520" r="22" fill="none" stroke="#9e7424" strokeWidth="3" />
            <circle cx="556" cy="554" r="26" fill="#ddb55f" stroke="#ffd98a" strokeWidth="4" />
            <circle cx="556" cy="554" r="16" fill="none" stroke="#9e7424" strokeWidth="2.5" />
            <circle cx="412" cy="574" r="22" fill="#ddb55f" stroke="#ffd98a" strokeWidth="4" />
            <circle cx="614" cy="616" r="20" fill="#ddb55f" stroke="#ffd98a" strokeWidth="4" />
          </g>
        </>
      )}
    </svg>
  );
}
