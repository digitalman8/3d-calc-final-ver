import type { FilamentFinish } from '../types/calculator';

interface SpoolSvgProps {
  colorHex: string;
  material: string;
  finish?: FilamentFinish;
  fillPct?: number; // 0..100
  size?: number;
  className?: string;
}

function isLightColor(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.72;
}

export function SpoolSvg({
  colorHex,
  material,
  finish = 'Padrão',
  fillPct = 80,
  size = 88,
  className = '',
}: SpoolSvgProps) {
  const clampedPct = Math.max(0, Math.min(100, fillPct));
  const minR = 20;
  const maxR = 41;
  const filamentR = minR + ((maxR - minR) * clampedPct) / 100;
  const light = isLightColor(colorHex);
  const glossy = finish === 'Seda' || finish === 'Brilhante' || finish === 'Metálico';
  const translucent = finish === 'Translúcido';

  // Generate subtle concentric coil lines inside the remaining filament band
  const coilRadii: number[] = [];
  for (let r = minR + 3.5; r < filamentR - 1.5; r += 3.5) {
    coilRadii.push(r);
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`overflow-visible ${className}`}
      aria-hidden="true"
    >
      {/* Subtle loose filament strand */}
      {clampedPct > 2 && (
        <path
          d={`M ${50 + filamentR - 2} 52 Q ${50 + filamentR + 8} 60 ${50 + filamentR + 5} 78`}
          fill="none"
          stroke={colorHex}
          strokeWidth="2.6"
          strokeLinecap="round"
          opacity={translucent ? 0.7 : 0.95}
        />
      )}

      {/* Outer spool flange (dark warm slate plastic rim) */}
      <circle cx="50" cy="50" r="46" fill="#2A2F37" stroke="#1E242B" strokeWidth="1.5" />
      <circle cx="50" cy="50" r="43.5" fill="#3B424D" />

      {/* Flange cutout windows (gives real 3D spool look) */}
      <circle cx="50" cy="50" r="42" fill="#232830" />

      {/* Wound filament body (scales with remaining stock %) */}
      {clampedPct > 0 ? (
        <g>
          <circle
            cx="50"
            cy="50"
            r={filamentR}
            fill={colorHex}
            opacity={translucent ? 0.72 : 1}
            stroke={light ? '#CBD5E1' : 'rgba(0,0,0,0.22)'}
            strokeWidth="1"
          />

          {/* Concentric filament strand texture */}
          {coilRadii.map((r) => (
            <circle
              key={r}
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke={light ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.14)'}
              strokeWidth="0.7"
            />
          ))}

          {/* Specular sheen for Silk / Glossy / Metallic finishes */}
          {glossy && (
            <path
              d={`M ${50 - filamentR * 0.7} ${50 - filamentR * 0.45} A ${filamentR * 0.82} ${filamentR * 0.82} 0 0 1 ${50 + filamentR * 0.45} ${50 - filamentR * 0.7}`}
              fill="none"
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          )}
        </g>
      ) : (
        <circle cx="50" cy="50" r={minR + 2} fill="#1E242B" />
      )}

      {/* Subtle transparent outer spoke notches */}
      <g stroke="rgba(255,255,255,0.16)" strokeWidth="2.5" strokeLinecap="round">
        <line x1="50" y1="6.5" x2="50" y2="11" />
        <line x1="50" y1="89" x2="50" y2="93.5" />
        <line x1="6.5" y1="50" x2="11" y2="50" />
        <line x1="89" y1="50" x2="93.5" y2="50" />
      </g>

      {/* Center cardboard/plastic hub */}
      <circle cx="50" cy="50" r="19.5" fill="#FFFBF6" stroke="#D9C2AF" strokeWidth="1.5" />
      <circle cx="50" cy="50" r="8.5" fill="#E4D0BF" stroke="#C5A992" strokeWidth="1.2" />

      {/* Tiny material label curved/placed on hub */}
      <text
        x="50"
        y="37.5"
        textAnchor="middle"
        fontSize="7"
        fontWeight="700"
        fontFamily="Fira Code, monospace"
        fill="#1E242B"
      >
        {material}
      </text>
      <text
        x="50"
        y="66.5"
        textAnchor="middle"
        fontSize="6.5"
        fontWeight="600"
        fontFamily="Fira Code, monospace"
        fill="#5C5550"
      >
        {Math.round(clampedPct)}%
      </text>
    </svg>
  );
}
