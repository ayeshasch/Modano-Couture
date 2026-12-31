interface Props {
  bust: number;
  waist: number;
  hips: number;
  frameMode: "women" | "men" | "neutral";
}

const MIDDLE = 170;
const Y = { bust: 178, waist: 262, hips: 340, hem: 404 };

const half = (cm: number, scale: number) => Math.min(104, Math.max(36, cm * scale));

/** A tailor's dress form drawn to the member's own measurements. */
export default function DressForm({ bust, waist, hips, frameMode }: Props) {
  const men = frameMode === "men";
  const b = half(bust, 0.72);
  const w = half(waist, 0.68);
  const h = half(hips, 0.72);
  const shoulder = Math.max(men ? 78 : frameMode === "women" ? 62 : 68, b * (men ? 1.08 : 0.94));

  /** One side of the body; `s` is 1 for the right and -1 for the left. */
  const side = (s: 1 | -1) => {
    const x = (value: number) => MIDDLE + s * value;
    return [
      `C ${x(20)} 92 ${x(26)} 100 ${x(shoulder * 0.6)} 107`,
      `C ${x(shoulder * 0.85)} 111 ${x(shoulder)} 116 ${x(shoulder)} 128`,
      `C ${x(shoulder * 0.98)} 142 ${x(b * 0.94)} 150 ${x(b)} ${Y.bust}`,
      `C ${x(b * 0.99)} ${Y.bust + 32} ${x(w)} ${Y.waist - 34} ${x(w)} ${Y.waist}`,
      `C ${x(w)} ${Y.waist + 28} ${x(h)} ${Y.hips - 40} ${x(h)} ${Y.hips}`,
      `C ${x(h)} ${Y.hips + 26} ${x(h * 0.95)} ${Y.hem - 14} ${x(h * 0.9)} ${Y.hem}`,
    ].join(" ");
  };
  const body = (s: 1 | -1) => `M ${MIDDLE} 66 L ${MIDDLE + s * 19} 66 L ${MIDDLE + s * 18} 82 ${side(s)} Q ${MIDDLE + s * h * 0.5} ${Y.hem + 13} ${MIDDLE} ${Y.hem + 13} Z`;
  const seam = (s: 1 | -1) =>
    `M ${MIDDLE + s * shoulder * 0.55} 107 C ${MIDDLE + s * b * 0.5} 140 ${MIDDLE + s * b * 0.56} 160 ${MIDDLE + s * b * 0.52} ${Y.bust} ` +
    `S ${MIDDLE + s * w * 0.46} ${Y.waist - 30} ${MIDDLE + s * w * 0.46} ${Y.waist} S ${MIDDLE + s * h * 0.54} ${Y.hips - 20} ${MIDDLE + s * h * 0.52} ${Y.hem + 10}`;

  const tapes: [string, number, number, number][] = [
    [men ? "Chest" : "Bust", bust, b, Y.bust],
    ["Waist", waist, w, Y.waist],
    ["Hips", hips, h, Y.hips],
  ];

  return (
    <svg
      viewBox="0 0 400 600"
      role="img"
      aria-label="Dress form in your size"
      className="reveal h-full w-auto max-w-full"
    >
      <defs>
        <linearGradient id="form-linen" x1="0" x2="1">
          <stop offset="0" stopColor="#B9AD97" />
          <stop offset="0.2" stopColor="#DDD3C1" />
          <stop offset="0.45" stopColor="#F1EADD" />
          <stop offset="0.72" stopColor="#DED4C2" />
          <stop offset="1" stopColor="#AA9D86" />
        </linearGradient>
        <linearGradient id="form-depth" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5B4F3C" stopOpacity="0" />
          <stop offset="0.7" stopColor="#5B4F3C" stopOpacity="0" />
          <stop offset="1" stopColor="#5B4F3C" stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id="form-wood" x1="0" x2="1">
          <stop offset="0" stopColor="#4A3A2A" />
          <stop offset="0.45" stopColor="#8B6E50" />
          <stop offset="1" stopColor="#443425" />
        </linearGradient>
        <radialGradient id="form-shadow">
          <stop offset="0" stopColor="#000" stopOpacity="0.2" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        {/* Both halves share one box, so the light falls across the whole form. */}
        <clipPath id="form-body">
          <path d={body(1)} />
          <path d={body(-1)} />
        </clipPath>
      </defs>

      <ellipse cx={MIDDLE} cy="572" rx="118" ry="15" fill="url(#form-shadow)" />
      <g fill="none" stroke="url(#form-wood)" strokeLinecap="round">
        <path d={`M ${MIDDLE} 520 C ${MIDDLE - 14} 548 ${MIDDLE - 46} 548 ${MIDDLE - 78} 568`} strokeWidth="7" />
        <path d={`M ${MIDDLE} 520 C ${MIDDLE + 14} 548 ${MIDDLE + 46} 548 ${MIDDLE + 78} 568`} strokeWidth="7" />
      </g>
      <rect x={MIDDLE - 4.5} y={Y.hem} width="9" height="166" rx="4" fill="url(#form-wood)" />
      <rect x={MIDDLE - 10} y="506" width="20" height="16" rx="7" fill="url(#form-wood)" />

      <g clipPath="url(#form-body)">
        <rect x={MIDDLE - Math.max(shoulder, b, h)} y="60" width={2 * Math.max(shoulder, b, h)} height="365" fill="url(#form-linen)" />
        <rect x="0" y="60" width="400" height="365" fill="url(#form-depth)" />
        <g fill="none" stroke="#8C7F69" strokeOpacity="0.55" strokeWidth="1">
          <path d={`M ${MIDDLE} 66 V ${Y.hem + 14}`} />
          <path d={seam(1)} />
          <path d={seam(-1)} />
        </g>
        <g fill="none" stroke="#5C6B52" strokeWidth="1.6">
          {tapes.map(([label, , width, y]) => (
            <path key={label} d={`M ${MIDDLE - width} ${y} Q ${MIDDLE} ${y + 13} ${MIDDLE + width} ${y}`} />
          ))}
        </g>
      </g>
      <path d={`M ${MIDDLE - 21} 67 Q ${MIDDLE} 73 ${MIDDLE + 21} 67 L ${MIDDLE + 17} 57 Q ${MIDDLE} 51 ${MIDDLE - 17} 57 Z`} fill="url(#form-wood)" />
      <rect x={MIDDLE - 3} y="42" width="6" height="13" fill="url(#form-wood)" />
      <circle cx={MIDDLE} cy="38" r="7" fill="url(#form-wood)" />

      {tapes.map(([label, value, width, y]) => (
        <g key={label}>
          <path d={`M ${MIDDLE + width + 6} ${y} H 292`} className="stroke-sage" strokeWidth="1" />
          <text x="300" y={y - 2} className="fill-ink-2 text-[14px]">
            {label}
          </text>
          <text x="300" y={y + 17} className="fill-ink text-[17px]">
            {value} cm
          </text>
        </g>
      ))}
    </svg>
  );
}
