import { AbsoluteFill, useCurrentFrame } from 'remotion';
import type { BrandPalette } from '../types';

export function Environment({ name, palette }: { name: string; palette: BrandPalette }) {
  const frame = useCurrentFrame();
  const accent = palette.accent ?? '#e4572e';
  const silhouette = '#04070a';

  return (
    <AbsoluteFill>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="env-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0a2a35" />
            <stop offset="100%" stopColor="#02080c" />
          </linearGradient>
          <linearGradient id="env-ray" x1="0" y1="0" x2="1" y2="1">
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
                    <rect key={node} x={x + sway - 3} y={1920 - height + 140 + node * (height / 6)} width={22} height={5} fill="#0b1a14" rx="2" />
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

        {!['bamboo_forest', 'desert_dunes', 'sea_walls_split', 'palace_silhouette', 'wood_window', 'mist_layer', 'god_rays'].includes(name) && (
          <rect x="0" y="1600" width="1080" height="320" fill="#05080a" opacity="0.55" />
        )}
      </svg>
    </AbsoluteFill>
  );
}
