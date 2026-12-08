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

export function Sky({ name, palette }: { name: string; palette: BrandPalette }) {
  const c = P(palette);
  const gradient = (id: string, from: string, middle: string, to: string) => (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={from} />
      <stop offset="52%" stopColor={middle} />
      <stop offset="100%" stopColor={to} />
    </linearGradient>
  );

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

        {!['night_stars', 'maghrib_to_night', 'red_dawn', 'desert_dusk', 'wood_room', 'palace_hall', 'dark_forest'].includes(name) && (
          <rect width="1080" height="1920" fill={c.background} />
        )}

        <rect width="1080" height="1920" fill={c.accent} opacity="0.05" />
      </svg>
    </AbsoluteFill>
  );
}
