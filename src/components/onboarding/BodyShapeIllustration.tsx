import Svg, { ClipPath, Defs, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

type Props = { id: string };

const SKIN = '#F2C6A4';
const INK = '#1F1D1B';
const FLOOR = '#DEDAD5';

/** Half-widths (from centre line x=50) of shoulders, waist and hips per shape. */
const PROPORTIONS: Record<string, { s: number; w: number; h: number }> = {
  hourglass: { s: 14, w: 8.5, h: 14.5 },
  triangle: { s: 11, w: 9.5, h: 15.5 },
  round: { s: 13, w: 14, h: 13.5 },
  rectangle: { s: 12, w: 11, h: 12 },
  inverted_triangle: { s: 16, w: 10, h: 11 },
};

/**
 * Flat-style figure (skin tone, black sports bra + bike shorts, bun, glasses)
 * standing on a soft floor shadow. Only shoulder / waist / hip widths change
 * between shapes, so the silhouettes are easy to compare side by side.
 */
export function BodyShapeIllustration({ id }: Props) {
  const { s, w, h } = PROPORTIONS[id] ?? PROPORTIONS.rectangle;
  const L = (d: number) => 50 - d;
  const R = (d: number) => 50 + d;
  const clipId = `torso-${id}`;

  const torso = `M${L(s)} 38
    C${L(s)} 46 ${L(w)} 52 ${L(w)} 62
    C${L(w)} 68 ${L(h)} 72 ${L(h)} 82
    L${R(h)} 82
    C${R(h)} 72 ${R(w)} 68 ${R(w)} 62
    C${R(w)} 52 ${R(s)} 46 ${R(s)} 38
    Q${R(s) - 2} 35 ${R(4)} 35
    L${L(4)} 35
    Q${L(s) + 2} 35 ${L(s)} 38 Z`;

  const handD = Math.max(s, h) + 4.5;
  const arm = (side: -1 | 1) => {
    const x = (d: number) => 50 + side * d;
    return `M${x(s - 3)} 37
      C${x(s + 2)} 37 ${x(s + 3.5)} 44 ${x(s + 3)} 52
      C${x(handD)} 68 ${x(handD + 0.5)} 82 ${x(handD)} 93
      Q${x(handD - 2)} 98 ${x(handD - 4)} 92
      C${x(handD - 4)} 82 ${x(s - 1)} 66 ${x(s - 1.5)} 52
      L${x(s - 4)} 42 Z`;
  };

  const leg = (side: -1 | 1) => {
    const x = (d: number) => 50 + side * d;
    return `M${x(h - 1.5)} 98
      C${x(h - 2)} 112 ${x(7)} 126 ${x(6)} 146
      L${x(2)} 146
      C${x(2)} 130 ${x(1.5)} 112 ${x(1)} 98 Z`;
  };

  const band = w + (h - w) * 0.35;
  const shorts = `M${L(band)} 68
    L${R(band)} 68
    C${R(h)} 74 ${R(h + 0.5)} 80 ${R(h)} 88
    L${R(h - 1.5)} 104
    L${R(1)} 104
    L50 90
    L${L(1)} 104
    L${L(h - 1.5)} 104
    L${L(h)} 88
    C${L(h + 0.5)} 80 ${L(h)} 74 ${L(band)} 68 Z`;

  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 156" preserveAspectRatio="xMidYMax meet">
      <Defs>
        <ClipPath id={clipId}>
          <Path d={torso} />
        </ClipPath>
      </Defs>

      <Ellipse cx="50" cy="148" rx="17" ry="4" fill={FLOOR} />

      {/* legs + feet */}
      <Path d={leg(-1)} fill={SKIN} />
      <Path d={leg(1)} fill={SKIN} />
      <Ellipse cx={L(4.5)} cy="147" rx="3.6" ry="1.6" fill={SKIN} />
      <Ellipse cx={R(4.5)} cy="147" rx="3.6" ry="1.6" fill={SKIN} />

      {/* arms */}
      <Path d={arm(-1)} fill={SKIN} />
      <Path d={arm(1)} fill={SKIN} />

      {/* neck + torso */}
      <Rect x="47" y="28" width="6" height="9" rx="2" fill={SKIN} />
      <Path d={torso} fill={SKIN} />

      {/* sports bra, clipped to the torso outline */}
      <G clipPath={`url(#${clipId})`}>
        <Path d="M0 41 Q50 50 100 41 L100 55 L0 55 Z" fill={INK} />
      </G>
      <Line x1={L(s - 4)} y1="36" x2={L(s - 3)} y2="43" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
      <Line x1={R(s - 4)} y1="36" x2={R(s - 3)} y2="43" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />

      {/* bike shorts */}
      <Path d={shorts} fill={INK} />

      {/* head: bun, hair, face, glasses */}
      <Ellipse cx="50" cy="9" rx="4.2" ry="4" fill={INK} />
      <Ellipse cx="50" cy="20" rx="8" ry="7.6" fill={INK} />
      <Ellipse cx="50" cy="23.5" rx="6.6" ry="7.4" fill={SKIN} />
      <Ellipse cx="47.2" cy="23.5" rx="2.1" ry="1.9" stroke={INK} strokeWidth="0.6" fill="none" />
      <Ellipse cx="52.8" cy="23.5" rx="2.1" ry="1.9" stroke={INK} strokeWidth="0.6" fill="none" />
      <Line x1="49.3" y1="23.3" x2="50.7" y2="23.3" stroke={INK} strokeWidth="0.5" />
      <Path d="M48.6 28.2 Q50 29 51.4 28.2" stroke="#B5786A" strokeWidth="0.5" fill="none" strokeLinecap="round" />
    </Svg>
  );
}
