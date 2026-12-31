import { AbsoluteFill, useCurrentFrame } from 'remotion';
import type { BrandPalette } from '../types';

const EXTRA_SCENES: Record<string, (accent: string, frame: number) => JSX.Element> = {
  glacier_crevasse: (accent, frame) => (
    <g>
      {Array.from({ length: 5 }, (_, index) => (
        <path
          key={index}
          d={`M0 ${1180 + index * 150} L1080 ${1130 + index * 150} L1080 ${1250 + index * 150} L0 ${1300 + index * 150} Z`}
          fill={index % 2 === 0 ? '#cfe6f2' : '#a9cbdf'}
          opacity={0.5 - index * 0.06}
        />
      ))}
      <path d="M420 1000 L660 1000 L600 1920 L480 1920 Z" fill="#062634" opacity="0.8" />
      <path d="M460 1040 L620 1040 L580 1920 L500 1920 Z" fill="#0a3d4f" opacity="0.7" />
      <rect x="0" y="1700" width="1080" height="220" fill="#0a1c26" opacity="0.75" />
    </g>
  ),
  lava_rivers: (accent, frame) => (
    <g>
      <path d="M0 1420 Q260 1340 540 1400 T1080 1360 V1920 H0 Z" fill="#1c0803" />
      <path
        d="M120 1400 Q300 1500 380 1700 Q460 1900 700 1920"
        stroke="#ff6a1a"
        strokeWidth="26"
        fill="none"
        opacity="0.85"
      />
      <path
        d="M120 1400 Q300 1500 380 1700 Q460 1900 700 1920"
        stroke="#ffd27a"
        strokeWidth="8"
        fill="none"
        opacity="0.9"
      />
      <path
        d="M900 1380 Q760 1520 700 1720 Q640 1880 460 1920"
        stroke="#ff8a2a"
        strokeWidth="18"
        fill="none"
        opacity="0.7"
      />
      <circle cx="380" cy="1700" r={40 + (frame % 8) * 2} fill="#ff9d4d" opacity="0.18" />
      <rect x="0" y="1760" width="1080" height="160" fill="#0f0402" opacity="0.9" />
    </g>
  ),
  neon_signs: (accent, frame) => (
    <g>
      {[90, 300, 520, 740, 930].map((x, index) => (
        <g key={x}>
          <rect x={x - 60} y={420 + index * 70} width="120" height="42" rx="8" fill="none" stroke={index % 2 ? '#ff2e88' : '#00e5ff'} strokeWidth="4" opacity="0.8" />
          <rect x={x - 46} y={434 + index * 70} width="92" height="14" rx="4" fill={index % 2 ? '#ff2e88' : '#00e5ff'} opacity={0.35 + (frame % 6) * 0.04} />
        </g>
      ))}
      <path d="M0 1660 H1080 V1920 H0 Z" fill="#0a0716" />
      <ellipse cx="540" cy="1760" rx="520" ry="160" fill="#ff2e88" opacity="0.08" />
    </g>
  ),
  coral_reef: (accent, frame) => (
    <g>
      {Array.from({ length: 8 }, (_, index) => {
        const x = 30 + index * 140;
        const h = 260 + ((index * 97) % 320);
        return (
          <g key={index}>
            <path
              d={`M${x} 1920 V${1920 - h} q ${40 + (index % 3) * 20} -80 0 -140 q -40 60 0 140 Z`}
              fill={index % 2 ? '#0d3f4a' : '#124a52'}
            />
            <path d={`M${x + 30} 1920 V${1920 - h * 0.6}`} stroke="#1d6b6b" strokeWidth="6" opacity="0.6" />
            <circle cx={x + 10} cy={1920 - h - 20} r="14" fill="#ff9ecb" opacity="0.5" />
          </g>
        );
      })}
      {Array.from({ length: 12 }, (_, index) => (
        <path
          key={`f${index}`}
          d={`M${(index * 211) % 1080} ${1700 + ((index * 53) % 220)} q 40 -60 80 0 q -40 30 -80 0 Z`}
          fill="#e07a9c"
          opacity="0.25"
        />
      ))}
      <rect x="0" y="1800" width="1080" height="120" fill="#07222a" opacity="0.85" />
    </g>
  ),
  puddle_reflections: (accent, frame) => (
    <g>
      <rect x="0" y="1420" width="1080" height="500" fill="#0b1016" />
      <ellipse cx="360" cy="1620" rx="240" ry="52" fill="url(#env-ray)" opacity="0.5" />
      <ellipse cx="760" cy="1720" rx="200" ry="44" fill="url(#env-ray)" opacity="0.35" />
      {Array.from({ length: 9 }, (_, index) => (
        <ellipse
          key={index}
          cx={120 + index * 110}
          cy={1460 + ((index * 61) % 380)}
          rx={60 + ((index * 7) % 50)}
          ry={12 + ((index * 5) % 16)}
          fill="#5fd7e8"
          opacity={0.05 + ((index % 4) * 0.03)}
        />
      ))}
      <rect x="0" y="1400" width="1080" height="24" fill="#1b2430" opacity="0.6" />
    </g>
  ),
  torii_gates: (accent, frame) => (
    <g>
      {[520, 900, 1260].map((y, index) => {
        const scale = 1 - index * 0.22;
        const w = 520 * scale;
        const x = 540 - w / 2;
        return (
          <g key={y} opacity={0.95 - index * 0.22}>
            <rect x={x} y={y} width={w} height={18 * scale + 6} fill="#7a1d14" />
            <rect x={x - 30 * scale} y={y + 12} width={w + 60 * scale} height={10 * scale + 4} fill="#5c140d" />
            <rect x={x + 40 * scale} y={y + 12} width={16 * scale + 5} height={300 * scale} fill="#7a1d14" />
            <rect x={x + w - 56 * scale} y={y + 12} width={16 * scale + 5} height={300 * scale} fill="#7a1d14" />
          </g>
        );
      })}
      <rect x="0" y="1560" width="1080" height="360" fill="#1a0d08" />
      <ellipse cx="540" cy="1620" rx="460" ry="120" fill="#ff9d4d" opacity="0.1" />
    </g>
  ),
  nebula_clouds: (accent, frame) => (
    <g>
      {Array.from({ length: 7 }, (_, index) => {
        const x = 100 + ((index * 331) % 900);
        const y = 300 + ((index * 211) % 1200);
        const hue = (index * 53) % 360;
        return (
          <ellipse
            key={index}
            cx={x}
            cy={y}
            rx={180 + ((index * 7) % 180)}
            ry={90 + ((index * 11) % 120)}
            fill={`hsl(${hue}, 80%, 58%)`}
            opacity={0.05 + (index % 3) * 0.025}
            filter="blur(18px)"
          />
        );
      })}
      {Array.from({ length: 30 }, (_, index) => (
        <circle
          key={`s${index}`}
          cx={(index * 197) % 1080}
          cy={(index * 331) % 1920}
          r={1 + ((index * 3) % 4)}
          fill="#ffffff"
          opacity={0.2 + ((index * 7) % 5) * 0.08}
        />
      ))}
    </g>
  ),
  floating_candles: (accent, frame) => (
    <g>
      {Array.from({ length: 9 }, (_, index) => {
        const x = 90 + index * 115;
        const y = 380 + ((index * 173) % 900);
        const flicker = 0.75 + Math.sin(frame * 0.3 + index) * 0.2;
        return (
          <g key={index}>
            <rect x={x - 7} y={y + 22} width="14" height="26" rx="4" fill="#f0e2c4" opacity="0.85" />
            <ellipse cx={x} cy={y + 12} rx={11 * flicker} ry={18 * flicker} fill="#ffc46b" opacity={0.85 * flicker} />
            <circle cx={x} cy={y + 12} r={34 * flicker} fill="#ff9d4d" opacity={0.12 * flicker} />
          </g>
        );
      })}
      <rect x="0" y="1700" width="1080" height="220" fill="#0b0603" opacity="0.85" />
    </g>
  ),
};

export function Environment({ name, palette }: { name: string; palette: BrandPalette }) {
  const frame = useCurrentFrame();
  const accent = palette.accent ?? '#e4572e';
  const silhouette = '#04070a';

  const extra = EXTRA_SCENES[name];
  const known = [
    'bamboo_forest',
    'desert_dunes',
    'sea_walls_split',
    'palace_silhouette',
    'wood_window',
    'mist_layer',
    'god_rays',
    ...Object.keys(EXTRA_SCENES),
  ];

  return (
    <AbsoluteFill>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="env-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0a2a35" />
            <stop offset="100%" stopColor="#02080c" />
          </linearGradient>
          <linearGradient id="env-ray" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor={accent} stopOpacity="0.35" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </linearGradient>
        </defs>

        {name === 'bamboo_forest' && (
          <g>
            {Array.from({ length: 14 }, (_, index) => {
              const x = 20 + index * 78 + ((index * 31) % 24);
              const height = 1100 + ((index * 97) % 500);
              const sway = Math.sin(frame * 0.04 + index) * 4;
              return (
                <g key={index} opacity={0.55 + (index % 3) * 0.12}>
                  <rect x={x + sway} y={1920 - height} width={14 + (index % 4) * 4} height={height} fill={silhouette} rx="7" />
                  {Array.from({ length: 5 }, (_, node) => (
                    <rect key={node} x={x + sway - 3} y={1920 - height + 140 + node * (height / 6)} width="22" height="5" fill="#0b1a14" rx="2" />
                  ))}
                  <path
                    d={`M${x + sway} ${1920 - height + 60} q -60 -30 -90 10 q 55 12 90 -10 Z`}
                    fill={silhouette}
                  />
                  <path
                    d={`M${x + sway + 12} ${1920 - height + 150} q 70 -40 100 0 q -60 20 -100 0 Z`}
                    fill={silhouette}
                  />
                </g>
              );
            })}
            <rect x="0" y="1780" width="1080" height="140" fill="#020807" />
          </g>
        )}

        {name === 'desert_dunes' && (
          <g>
            <path d="M0 1380 Q220 1280 460 1350 T1080 1320 V1920 H0 Z" fill="#20150599" />
            <path d="M0 1520 Q300 1420 600 1500 T1080 1460 V1920 H0 Z" fill="#150e04aa" />
            <path d="M0 1680 Q260 1580 540 1660 T1080 1620 V1920 H0 Z" fill="#0b0702" />
            <path d="M160 1330 l30 -70 l30 70 Z" fill="#0b0803" opacity="0.9" />
            <rect x="186" y="1330" width="6" height="50" fill="#0b0803" />
          </g>
        )}

        {name === 'sea_walls_split' && (
          <g>
            <rect x="0" y="1300" width="1080" height="620" fill="url(#env-water)" />
            <path d="M0 1180 Q140 1130 260 1180 V1920 H0 Z" fill="#050a0d" />
            <path d="M1080 1180 Q940 1130 820 1180 V1920 H1080 Z" fill="#050a0d" />
            <path d="M260 1300 Q400 1240 540 1290 T820 1280 V1360 Q700 1320 540 1360 T260 1350 Z" fill="#0e3a46" opacity="0.8" />
            {Array.from({ length: 7 }, (_, index) => (
              <path
                key={index}
                d={`M${300 + index * 70} ${1450 + (index % 3) * 40} q 40 -18 80 0`}
                stroke="#7fd6e8"
                strokeWidth="5"
                fill="none"
                opacity={0.2 + (index % 4) * 0.06}
              />
            ))}
            <path d="M250 1300 h-40 v620 h40 Z" fill="#0a1216" />
            <path d="M830 1300 h40 v620 h-40 Z" fill="#0a1216" />
          </g>
        )}

        {name === 'palace_silhouette' && (
          <g fill={silhouette}>
            <rect x="60" y="1200" width="220" height="720" />
            <path d="M60 1200 Q170 1040 280 1200 Z" />
            <rect x="800" y="1160" width="220" height="760" />
            <path d="M800 1160 Q910 980 1020 1160 Z" />
            <rect x="430" y="1280" width="220" height="640" />
            <path d="M430 1280 Q540 1120 650 1280 Z" />
            <rect x="520" y="960" width="40" height="330" />
            <path d="M520 960 Q540 900 560 960 Z" />
            <rect x="0" y="1760" width="1080" height="160" />
          </g>
        )}

        {name === 'wood_window' && (
          <g>
            <rect x="0" y="1500" width="1080" height="420" fill="#0a0603" />
            <rect x="0" y="1500" width="1080" height="8" fill="#1a1109" />
            <rect x="730" y="250" width="270" height="430" fill="none" stroke={silhouette} strokeWidth="18" />
            <line x1="865" y1="250" x2="865" y2="680" stroke={silhouette} strokeWidth="10" />
            <line x1="730" y1="465" x2="1000" y2="465" stroke={silhouette} strokeWidth="10" />
            <path d="M740 680 L1010 680 L1080 1920 L520 1920 Z" fill="url(#env-ray)" opacity="0.5" />
            <rect x="120" y="1120" width="360" height="400" fill="#080504" stroke={silhouette} strokeWidth="10" />
            <circle cx="470" cy="1300" r="10" fill={accent} opacity="0.8" />
          </g>
        )}

        {name === 'mist_layer' && (
          <g>
            {Array.from({ length: 6 }, (_, index) => (
              <ellipse
                key={index}
                cx={180 + index * 170}
                cy={1300 + (index % 3) * 150}
                rx={280 + (index % 3) * 80}
                ry={60 + (index % 2) * 24}
                fill="#c9d6e0"
                opacity={0.05 + (index % 3) * 0.02}
              />
            ))}
            <rect x="0" y="1760" width="1080" height="160" fill="#04070a" opacity="0.7" />
          </g>
        )}

        {name === 'god_rays' && (
          <g>
            {Array.from({ length: 5 }, (_, index) => (
              <path
                key={index}
                d={`M${180 + index * 120} -100 L${320 + index * 120} -100 L${760 + index * 80} 1920 L${460 + index * 80} 1920 Z`}
                fill={accent}
                opacity={0.05 + index * 0.012}
              />
            ))}
            <rect x="0" y="1700" width="1080" height="220" fill="#05080a" opacity="0.8" />
          </g>
        )}

        {extra ? extra(accent, frame) : null}

        {!known.includes(name) && (
          <rect x="0" y="1600" width="1080" height="320" fill="#05080a" opacity="0.55" />
        )}
      </svg>
    </AbsoluteFill>
  );
}
