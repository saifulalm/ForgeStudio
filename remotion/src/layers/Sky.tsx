import { AbsoluteFill } from 'remotion';
import type { BrandPalette } from '../types';

const P = (palette: BrandPalette) => ({
  background: palette.background ?? '#070b12',
  accent: palette.accent ?? '#e4572e',
  text: palette.text ?? '#f5efe6',
  secondary: palette.secondary ?? '#1a2433',
});

const stars = Array.from({ length: 54 }, (_, index) => ({
  x: (index * 197.3) % 1050 + 15,
  y: (index * 137.7) % 1180 + 40,
  r: 1 + ((index * 7) % 5) * 0.45,
  o: 0.35 + ((index * 13) % 6) * 0.1,
}));

/**
 * Registrasi latar baru. Layer ini dirender setelah Sky utama sehingga
 *Background lama tetap utuh dan tidak perlu disentuh.
 */
const EXTRA_SCENES: Record<string, (c: ReturnType<typeof P>) => JSX.Element> = {
  arctic_tundra: (c) => (
    <>
      <rect width="1080" height="1920" fill="url(#sky-arctic)" />
      <circle cx="300" cy="260" r="120" fill="url(#sun-glow)" opacity="0.28" />
      {Array.from({ length: 6 }, (_, index) => (
        <path
          key={index}
          d={`M${index * 220 - 60} ${1180 + index * 40} L${index * 220 + 120} ${1080 + index * 40} L${index * 220 + 300} ${1180 + index * 40} Z`}
          fill="#dbe9f5"
          opacity={0.24 + index * 0.04}
        />
      ))}
      <path d="M0 1420 Q300 1340 640 1410 T1080 1380 V1920 H0 Z" fill="#e6f0f8" opacity="0.5" />
      <path d="M0 1600 Q340 1520 700 1590 T1080 1560 V1920 H0 Z" fill="#f4f9fd" opacity="0.6" />
      <rect width="1080" height="1920" fill={c.accent} opacity="0.03" />
    </>
  ),
  volcano_rift: (c) => (
    <>
      <rect width="1080" height="1920" fill="url(#sky-volcano)" />
      <path d="M0 900 L280 620 L520 860 L760 560 L1080 820 V1920 H0 Z" fill="#1a0a08" />
      <path d="M280 620 L360 700 L240 720 Z" fill="#ff8a3c" opacity="0.85" />
      <path d="M760 560 L840 640 L720 660 Z" fill="#ffd27a" opacity="0.9" />
      <path d="M180 700 Q120 900 220 1080" stroke="#ff7a2a" strokeWidth="16" fill="none" opacity="0.28" />
      <path d="M820 660 Q900 860 800 1040" stroke="#ff7a2a" strokeWidth="12" fill="none" opacity="0.2" />
      <ellipse cx="540" cy="1660" rx="640" ry="220" fill="url(#room-light)" opacity="0.3" />
      <rect width="1080" height="1920" fill={c.accent} opacity="0.05" />
    </>
  ),
  neon_city: (c) => (
    <>
      <rect width="1080" height="1920" fill="url(#sky-neon)" />
      {Array.from({ length: 9 }, (_, index) => {
        const x = 30 + index * 118;
        const height = 520 + ((index * 173) % 460);
        const hue = (index * 47) % 360;
        return (
          <g key={index}>
            <rect x={x} y={1920 - height} width="86" height={height} fill="#080a16" />
            {Array.from({ length: 14 }, (_, row) => (
              <rect
                key={row}
                x={x + 12}
                y={1920 - height + 26 + row * 42}
                width="62"
                height="16"
                fill={`hsl(${hue}, 95%, 62%)`}
                opacity={0.16 + ((row + index) % 4) * 0.18}
              />
            ))}
            <rect x={x + 30} y={1920 - height - 40} width="26" height="42" fill="#0b0d1c" />
            <circle cx={x + 43} cy={1920 - height - 52} r="8" fill="#ff2e88" opacity="0.9" />
          </g>
        );
      })}
      <ellipse cx="540" cy="1740" rx="760" ry="200" fill="#1b1030" opacity="0.6" />
    </>
  ),
  underwater_deep: (c) => (
    <>
      <rect width="1080" height="1920" fill="url(#sky-underwater)" />
      {Array.from({ length: 9 }, (_, index) => (
        <path
          key={index}
          d={`M${index * 150 - 40} -100 L${index * 150 + 60} -100 L${index * 150 + 260} 1920 L${index * 150 + 140} 1920 Z`}
          fill="#5fd7e8"
          opacity={0.03 + index * 0.008}
        />
      ))}
      {Array.from({ length: 24 }, (_, index) => (
        <circle
          key={index}
          cx={(index * 173) % 1060 + 10}
          cy={(index * 251) % 1900 + 10}
          r={2 + ((index * 3) % 5)}
          fill="#bff2ff"
          opacity={0.14 + ((index * 7) % 5) * 0.06}
        />
      ))}
      <path d="M0 1640 Q280 1560 560 1620 T1080 1580 V1920 H0 Z" fill="#031a24" opacity="0.85" />
      <rect width="1080" height="1920" fill={c.accent} opacity="0.03" />
    </>
  ),
  rain_street: (c) => (
    <>
      <rect width="1080" height="1920" fill="url(#sky-rain)" />
      <rect x="80" y="300" width="180" height="1000" fill="#0a0d14" opacity="0.9" />
      <rect x="820" y="420" width="200" height="880" fill="#0a0d14" opacity="0.85" />
      <rect x="330" y="900" width="420" height="400" fill="#0d1218" opacity="0.7" />
      <ellipse cx="540" cy="1500" rx="360" ry="140" fill="url(#room-light)" opacity="0.42" />
      {Array.from({ length: 70 }, (_, index) => {
        const x = (index * 197) % 1080;
        const y = (index * 331) % 1900;
        return (
          <line
            key={index}
            x1={x}
            y1={y}
            x2={x - 14}
            y2={y + 54}
            stroke="#cfe6f5"
            strokeWidth="2"
            opacity={0.08 + ((index * 5) % 5) * 0.05}
          />
        );
      })}
      <rect y="1560" width="1080" height="360" fill="#060a10" />
      <rect y="1552" width="1080" height="10" fill="#1b2530" opacity="0.6" />
    </>
  ),
  temple_courtyard: (c) => (
    <>
      <rect width="1080" height="1920" fill="url(#sky-temple)" />
      {[70, 350, 630, 880].map((x, index) => (
        <g key={x}>
          <rect x={x} y="640" width="52" height="880" fill="#241505" />
          <rect x={x - 18} y="600" width="88" height="46" fill="#3a2108" />
          <rect x={x - 18} y="1440" width="88" height="40" fill="#3a2108" />
          <rect x={x + 8} y="720" width="36" height="620" fill="#120a03" opacity={0.4 + index * 0.1} />
        </g>
      ))}
      <path d="M0 1520 H1080 V1920 H0 Z" fill="#1c1105" />
      <path d="M0 1520 H1080 V1570 H0 Z" fill="#4a2c0c" opacity="0.6" />
      <ellipse cx="540" cy="1640" rx="560" ry="140" fill="url(#room-light)" opacity="0.28" />
      <rect width="1080" height="1920" fill={c.accent} opacity="0.04" />
    </>
  ),
  cosmic_void: (c) => (
    <>
      <rect width="1080" height="1920" fill="url(#sky-cosmic)" />
      {Array.from({ length: 120 }, (_, index) => {
        const x = (index * 197.3) % 1080;
        const y = (index * 137.7) % 1920;
        const r = 0.6 + ((index * 5) % 7) * 0.35;
        return (
          <circle
            key={index}
            cx={x}
            cy={y}
            r={r}
            fill={index % 5 === 0 ? '#ffd7c0' : '#dbe9ff'}
            opacity={0.25 + ((index * 11) % 7) * 0.08}
          />
        );
      })}
      <ellipse cx="540" cy="700" rx="520" ry="360" fill="url(#sun-glow)" opacity="0.18" />
      <ellipse cx="540" cy="700" rx="240" ry="160" fill="#1a0f2e" opacity="0.85" />
      <ellipse cx="540" cy="700" rx="300" ry="60" fill="#c98a3c" opacity="0.22" transform="rotate(-18 540 700)" />
      <rect width="1080" height="1920" fill={c.accent} opacity="0.03" />
    </>
  ),
  library_amber: (c) => (
    <>
      <rect width="1080" height="1920" fill="url(#sky-library)" />
      {Array.from({ length: 5 }, (_, index) => {
        const x = 40 + index * 210;
        return (
          <g key={index}>
            <rect x={x} y="420" width="150" height="1100" fill="#170d05" />
            {Array.from({ length: 9 }, (_, row) => (
              <rect key={row} x={x + 12} y={452 + row * 118} width="126" height="96" fill="#2b1809" />
            ))}
          </g>
        );
      })}
      <ellipse cx="540" cy="900" rx="480" ry="420" fill="url(#room-light)" opacity="0.3" />
      <path d="M0 1520 H1080 V1920 H0 Z" fill="#120a04" />
      <rect width="1080" height="1920" fill={c.accent} opacity="0.05" />
    </>
  ),
};

export function Sky({ name, palette }: { name: string; palette: BrandPalette }) {
  const c = P(palette);
  const gradient = (id: string, from: string, middle: string, to: string) => (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={from} />
      <stop offset="52%" stopColor={middle} />
      <stop offset="100%" stopColor={to} />
    </linearGradient>
  );

  const extra = EXTRA_SCENES[name];
  const known = [
    'night_stars',
    'maghrib_to_night',
    'red_dawn',
    'desert_dusk',
    'wood_room',
    'palace_hall',
    'dark_forest',
    ...Object.keys(EXTRA_SCENES),
  ];

  return (
    <AbsoluteFill>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
        <defs>
          {gradient('sky-night', '#02040a', c.secondary, '#0a1424')}
          {gradient('sky-maghrib', '#120f33', '#4a2364', '#c05a55')}
          {gradient('sky-dawn', '#160609', '#5a1410', '#d4894a')}
          {gradient('sky-desert', '#140f08', '#4c3312', '#c98a3c')}
          {gradient('sky-room', '#0b0704', '#1d130b', '#2a1a10')}
          {gradient('sky-palace', '#080502', '#140c04', '#241505')}
          {gradient('sky-forest', '#020605', '#06120f', '#0b1d18')}
          {gradient('sky-arctic', '#8fb6d6', '#dceaf5', '#f6fbff')}
          {gradient('sky-volcano', '#12050a', '#3d0f08', '#7a2208')}
          {gradient('sky-neon', '#05041a', '#1b0b38', '#3a0f4a')}
          {gradient('sky-underwater', '#01131d', '#043040', '#0a5f70')}
          {gradient('sky-rain', '#080b12', '#141c26', '#26313d')}
          {gradient('sky-temple', '#2a1706', '#5a3210', '#8a5320')}
          {gradient('sky-cosmic', '#02030a', '#0d0722', '#1a0f38')}
          {gradient('sky-library', '#150b04', '#3a200a', '#6b3f14')}
          <radialGradient id="sun-glow">
            <stop offset="0%" stopColor="#ffd9a0" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#ff9d4d" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#ff9d4d" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="room-light">
            <stop offset="0%" stopColor="#ffd9a0" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#ffd9a0" stopOpacity="0" />
          </radialGradient>
        </defs>

        {name === 'night_stars' && (
          <>
            <rect width="1080" height="1920" fill="url(#sky-night)" />
            {stars.map((star, index) => (
              <circle key={index} cx={star.x} cy={star.y} r={star.r} fill="#e8f0ff" opacity={star.o} />
            ))}
            <circle cx="812" cy="300" r="150" fill="url(#sun-glow)" opacity="0.35" />
            <circle cx="812" cy="300" r="64" fill="#f4f1e6" opacity="0.92" />
            <circle cx="836" cy="282" r="58" fill="#0a1424" opacity="0.9" />
            <path d="M0 1360 Q260 1290 540 1345 T1080 1320 V1920 H0 Z" fill={c.background} opacity="0.85" />
          </>
        )}

        {name === 'maghrib_to_night' && (
          <>
            <rect width="1080" height="1920" fill="url(#sky-maghrib)" />
            <circle cx="540" cy="1320" r="300" fill="url(#sun-glow)" />
            <circle cx="540" cy="1320" r="110" fill="#ffcf95" opacity="0.9" />
            <path d="M0 1180 Q220 1120 430 1175 T1080 1150 V1920 H0 Z" fill="#1b1430" opacity="0.55" />
            <path d="M0 1420 Q300 1350 560 1410 T1080 1380 V1920 H0 Z" fill="#0f0b20" opacity="0.85" />
            <ellipse cx="260" cy="520" rx="220" ry="34" fill="#f2c8b8" opacity="0.12" />
            <ellipse cx="760" cy="680" rx="260" ry="30" fill="#f2c8b8" opacity="0.1" />
          </>
        )}

        {name === 'red_dawn' && (
          <>
            <rect width="1080" height="1920" fill="url(#sky-dawn)" />
            <circle cx="720" cy="1180" r="360" fill="url(#sun-glow)" opacity="0.9" />
            <path d="M0 1240 L160 1090 L300 1240 Z" fill="#1d0808" opacity="0.8" />
            <path d="M240 1280 L460 1040 L700 1280 Z" fill="#160606" opacity="0.9" />
            <path d="M0 1460 Q300 1360 620 1440 T1080 1400 V1920 H0 Z" fill="#0d0505" />
          </>
        )}

        {name === 'desert_dusk' && (
          <>
            <rect width="1080" height="1920" fill="url(#sky-desert)" />
            <circle cx="760" cy="1080" r="260" fill="url(#sun-glow)" opacity="0.85" />
            <circle cx="760" cy="1080" r="88" fill="#ffe2b0" opacity="0.9" />
            <ellipse cx="320" cy="500" rx="300" ry="26" fill="#f0cfa0" opacity="0.12" />
            <ellipse cx="700" cy="760" rx="360" ry="22" fill="#f0cfa0" opacity="0.1" />
          </>
        )}

        {name === 'wood_room' && (
          <>
            <rect width="1080" height="1920" fill="url(#sky-room)" />
            {Array.from({ length: 8 }, (_, index) => (
              <rect key={index} x="0" y={index * 150} width="1080" height="6" fill="#000" opacity="0.35" />
            ))}
            <rect x="700" y="300" width="290" height="420" fill="#ffe9c2" opacity="0.16" />
            <rect x="714" y="314" width="262" height="392" fill="none" stroke="#000" strokeWidth="14" opacity="0.6" />
            <line x1="845" y1="314" x2="845" y2="706" stroke="#000" strokeWidth="10" opacity="0.6" />
            <line x1="714" y1="510" x2="976" y2="510" stroke="#000" strokeWidth="10" opacity="0.6" />
            <ellipse cx="845" cy="900" rx="420" ry="360" fill="url(#room-light)" opacity="0.35" />
            <rect x="0" y="1580" width="1080" height="340" fill="#0a0603" />
            <rect x="0" y="1572" width="1080" height="12" fill="#1c1108" />
            <rect x="120" y="1080" width="300" height="500" fill="#0d0906" stroke="#000" strokeWidth="8" />
            <rect x="700" y="1120" width="260" height="460" fill="#0b0704" stroke="#000" strokeWidth="8" />
          </>
        )}

        {name === 'palace_hall' && (
          <>
            <rect width="1080" height="1920" fill="url(#sky-palace)" />
            {[120, 390, 660].map((x, index) => (
              <g key={x}>
                <path d={`M${x} 1500 V780 Q${x + 120} 620 ${x + 240} 780 V1500 Z`} fill="#0a0602" stroke="#000" strokeWidth="6" />
                <path d={`M${x + 20} 1480 V800 Q${x + 120} 680 ${x + 220} 800 V1480 Z`} fill="#1a1005" opacity={0.55 - index * 0.08} />
                <rect x={x - 40} y="1490" width="330" height="60" fill="#0a0602" />
              </g>
            ))}
            <ellipse cx="540" cy="1560" rx="520" ry="120" fill="#2a1a08" opacity="0.4" />
            <rect x="0" y="1600" width="1080" height="320" fill="#070402" />
          </>
        )}

        {name === 'dark_forest' && (
          <>
            <rect width="1080" height="1920" fill="url(#sky-forest)" />
            {Array.from({ length: 9 }, (_, index) => {
              const x = 40 + index * 122;
              const height = 900 + ((index * 173) % 420);
              return (
                <g key={index} opacity={0.75}>
                  <rect x={x} y={1920 - height} width={16 + (index % 3) * 6} height={height} fill="#020806" />
                  <path
                    d={`M${x - 90} ${1920 - height + 120} L${x + 10} ${1920 - height - 40} L${x + 110} ${1920 - height + 120} Z`}
                    fill="#03100c"
                    opacity="0.8"
                  />
                </g>
              );
            })}
            <ellipse cx="540" cy="1700" rx="700" ry="220" fill="#0e2420" opacity="0.35" />
          </>
        )}

        {extra ? extra(c) : null}

        {!known.includes(name) && (
          <rect width="1080" height="1920" fill={c.background} />
        )}

        {!extra && <rect width="1080" height="1920" fill={c.accent} opacity="0.05" />}
      </svg>
    </AbsoluteFill>
  );
}
