import { AbsoluteFill } from 'remotion';
import type { BrandPalette } from '../types';

export function Actors({ actors, palette }: { actors: string[]; palette: BrandPalette }) {
  const list = Array.isArray(actors) && actors.length > 0 ? actors : ['protagonist_flashlight'];
  const accent = palette.accent ?? '#e4572e';
  const ink = '#03060a';

  return (
    <AbsoluteFill>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="actor-rim" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={accent} stopOpacity="0.55" />
            <stop offset="55%" stopColor={ink} stopOpacity="0" />
          </linearGradient>
          <linearGradient id="torch-beam" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffe9b8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#ffe9b8" stopOpacity="0" />
          </linearGradient>
        </defs>

        {list.slice(0, 3).map((actor, index) => {
          const scale = index === 0 ? 1 : 0.72;
          const x = index === 0 ? 280 : index === 1 ? 60 : 720;
          const y = index === 0 ? 1080 : index === 1 ? 1300 : 1220;
          return (
            <g key={`${actor}-${index}`} transform={`translate(${x} ${y}) scale(${scale})`} opacity={index === 0 ? 1 : 0.85}>
              <ActorShape name={actor} ink={ink} accent={accent} />
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
}

function ActorShape({ name, ink, accent }: { name: string; ink: string; accent: string }) {
  switch (name) {
    case 'silhouette_prophet_staff':
      return (
        <g fill={ink}>
          <path d="M150 720 q 10 -260 90 -320 q 80 60 90 320 q -90 40 -180 0 Z" />
          <circle cx="240" cy="360" r="52" />
          <path d="M120 500 q -40 40 -30 120 q 40 -20 60 -60 Z" />
          <rect x="352" y="120" width="14" height="600" rx="7" fill="#0b0f14" />
          <path d="M352 130 q 40 -60 74 -6 q -34 -14 -56 10 Z" fill={accent} opacity="0.55" />
        </g>
      );
    case 'caravan':
      return (
        <g fill={ink}>
          <path d="M80 620 q -20 -120 60 -140 q 30 -90 110 -80 q 70 10 70 100 l 20 120 q -80 30 -140 10 q -50 20 -120 -10 Z" />
          <path d="M300 620 q -10 -90 40 -100 q 40 10 30 100 Z" />
          <rect x="120" y="620" width="12" height="90" />
          <rect x="240" y="620" width="12" height="90" />
          <rect x="300" y="610" width="10" height="80" />
          <path d="M210 420 q 30 -70 60 -20 q -20 60 -60 20 Z" />
          <circle cx="330" cy="440" r="20" />
        </g>
      );
    case 'pharaoh_army':
      return (
        <g fill={ink}>
          {[0, 90, 180, 270].map((offset, index) => (
            <g key={offset} transform={`translate(${offset} ${index % 2 === 0 ? 0 : 30})`}>
              <circle cx="40" cy="300" r="26" />
              <path d="M8 340 h 64 l 12 220 h -88 Z" />
              <rect x="46" y="150" width="8" height="330" />
              <path d="M50 120 l 22 32 l -44 0 Z" fill={accent} opacity="0.5" />
              <rect x="30" y="560" width="16" height="120" />
              <rect x="56" y="560" width="16" height="120" />
            </g>
          ))}
        </g>
      );
    case 'horror_shadow_tall':
      return (
        <g>
          <path
            d="M240 760 q -70 -140 -40 -300 q 20 -120 40 -140 q 20 20 40 140 q 30 160 -40 300 Z"
            fill={ink}
          />
          <path d="M180 760 q 60 -20 120 0 l 30 120 h -180 Z" fill={ink} />
          <circle cx="222" cy="330" r="7" fill={accent} />
          <circle cx="258" cy="330" r="7" fill={accent} />
          <path d="M226 366 q 14 8 28 0" stroke={accent} strokeWidth="4" fill="none" opacity="0.6" />
        </g>
      );
    case 'horror_shadow_tall_extra':
      return null;
    case 'astronaut_suit':
      return (
        <g>
          <path d="M300 1140 L560 840 L820 1140 Z" fill="url(#torch-beam)" opacity="0.7" />
          <g fill={ink}>
            <circle cx="300" cy="420" r="52" />
            <path d="M248 470 q 52 -46 104 0 l 30 300 h -164 Z" />
            <rect x="252" y="560" width="96" height="120" rx="18" fill="#101922" />
            <rect x="272" y="770" width="24" height="180" />
            <rect x="316" y="770" width="24" height="180" />
            <rect x="252" y="470" width="30" height="150" rx="14" />
            <rect x="322" y="470" width="30" height="150" rx="14" />
          </g>
          <circle cx="300" cy="412" r="30" fill="#8fd4ff" opacity="0.35" />
          <circle cx="300" cy="412" r="16" fill="#d6f0ff" opacity="0.55" />
          <rect x="352" y="520" width="46" height="14" rx="7" fill="#1b2430" />
          <circle cx="400" cy="527" r="8" fill="#7fe6ff" opacity="0.9" />
        </g>
      );
    case 'warrior_sword':
      return (
        <g>
          <g fill={ink}>
            <circle cx="230" cy="380" r="48" />
            <path d="M182 430 q 48 -32 96 0 l 18 250 h -132 Z" />
            <path d="M170 470 q 60 -20 120 0 l 6 40 q -66 -22 -132 0 Z" fill="#0b0f14" />
            <rect x="196" y="680" width="22" height="130" />
            <rect x="238" y="680" width="22" height="130" />
            <rect x="318" y="500" width="16" height="330" rx="8" fill="#0b0f14" />
            <rect x="306" y="486" width="40" height="18" rx="6" fill={accent} opacity="0.7" />
          </g>
          <path d="M326 470 L352 120 L378 470 Z" fill="#cfe0ee" opacity="0.75" />
        </g>
      );
    case 'diver_mask':
      return (
        <g>
          <path d="M300 1140 L560 840 L820 1140 Z" fill="url(#torch-beam)" opacity="0.5" />
          <g fill={ink}>
            <circle cx="300" cy="430" r="50" />
            <path d="M248 480 q 52 -44 104 0 l 28 280 h -160 Z" />
            <rect x="262" y="760" width="22" height="180" />
            <rect x="308" y="760" width="22" height="180" />
          </g>
          <rect x="248" y="392" width="104" height="58" rx="16" fill="#0e3a46" opacity="0.9" />
          <rect x="258" y="402" width="84" height="38" rx="12" fill="#5fd7e8" opacity="0.35" />
          <circle cx="282" cy="420" r="7" fill="#bff2ff" opacity="0.7" />
          <circle cx="356" cy="520" r="14" fill="#8fd4ff" opacity="0.4" />
          <circle cx="356" cy="580" r="9" fill="#8fd4ff" opacity="0.3" />
          <circle cx="356" cy="630" r="5" fill="#8fd4ff" opacity="0.25" />
        </g>
      );
    case 'scribe_kitab':
      return (
        <g fill={ink}>
          <circle cx="220" cy="400" r="46" />
          <path d="M172 448 q 48 -30 96 0 l 16 250 h -128 Z" />
          <rect x="188" y="698" width="22" height="120" />
          <rect x="224" y="698" width="22" height="120" />
          <path d="M286 540 q 60 -30 120 0 l 0 90 q -60 30 -120 0 Z" fill="#241608" />
          <path d="M286 540 q 60 -30 120 0 l 0 24 q -60 -26 -120 0 Z" fill="#f0e2c4" opacity="0.6" />
        </g>
      );
    case 'kite_boy':
      return (
        <g>
          <g fill={ink}>
            <circle cx="240" cy="560" r="42" />
            <path d="M198 604 q 42 -24 84 0 l 14 200 h -112 Z" />
            <rect x="208" y="800" width="20" height="120" />
            <rect x="250" y="800" width="20" height="120" />
          </g>
          <path d="M420 300 L600 180 L560 420 L440 470 Z" fill={accent} opacity="0.7" />
          <path d="M440 470 Q520 560 600 640" stroke={ink} strokeWidth="6" fill="none" opacity="0.7" />
          <path d="M600 640 q 30 40 0 70 q -30 -30 0 -70 Z" fill="#f2c8b8" opacity="0.8" />
        </g>
      );
    case 'crow_perched':
      return (
        <g>
          <g fill={ink}>
            <ellipse cx="300" cy="520" rx="78" ry="48" transform="rotate(-10 300 520)" />
            <circle cx="372" cy="482" r="30" />
            <path d="M398 484 l 34 6 l -32 10 Z" />
            <path d="M250 520 q -52 -34 -80 12 q 54 26 86 8 Z" />
            <rect x="296" y="556" width="9" height="46" />
            <rect x="318" y="556" width="9" height="46" />
          </g>
          <rect x="150" y="596" width="300" height="18" rx="9" fill="#0b0f14" />
          <circle cx="380" cy="476" r="5" fill={accent} opacity="0.9" />
        </g>
      );
    case 'lantern_bearer':
      return (
        <g>
          <g fill={ink}>
            <circle cx="270" cy="420" r="48" />
            <path d="M222 470 q 48 -32 96 0 l 20 280 h -136 Z" />
            <rect x="238" y="750" width="22" height="170" />
            <rect x="280" y="750" width="22" height="170" />
            <rect x="352" y="520" width="14" height="140" rx="7" />
          </g>
          <rect x="322" y="650" width="76" height="90" rx="8" fill="#241608" stroke={ink} strokeWidth="8" />
          <rect x="336" y="666" width="48" height="58" rx="4" fill="#ffc46b" opacity="0.85" />
          <circle cx="360" cy="694" r="70" fill="#ff9d4d" opacity="0.16" />
        </g>
      );
    case 'samurai_armor':
      return (
        <g>
          <g fill={ink}>
            <path d="M300 1160 L560 860 L820 1160 Z" fill="url(#torch-beam)" opacity="0.45" />
            <circle cx="280" cy="410" r="50" />
            <path d="M228 462 q 52 -40 104 0 l 24 250 h -152 Z" />
            <path d="M216 500 q 64 -26 128 0 l 0 60 h -128 Z" fill="#0b0f14" />
            <path d="M226 520 q 54 -22 108 0 l 0 14 h -108 Z" fill={accent} opacity="0.55" />
            <rect x="246" y="712" width="22" height="190" />
            <rect x="292" y="712" width="22" height="190" />
            <rect x="332" y="620" width="14" height="280" rx="7" fill="#0b0f14" />
          </g>
          <path d="M339 610 L361 300 L383 610 Z" fill="#dce8f2" opacity="0.7" />
        </g>
      );
    case 'protagonist_flashlight':
      return (
        <g>
          <path d="M300 1140 L560 840 L820 1140 Z" fill="url(#torch-beam)" />
          <g fill={ink}>
            <circle cx="300" cy="420" r="48" />
            <path d="M250 470 q 50 -40 100 0 l 24 280 h -148 Z" />
            <rect x="270" y="740" width="22" height="180" />
            <rect x="312" y="740" width="22" height="180" />
            <rect x="344" y="500" width="60" height="18" rx="9" fill="#1b2430" />
          </g>
          <circle cx="406" cy="509" r="10" fill="#ffe9b8" opacity="0.9" />
        </g>
      );
    case 'child_sitting':
      return (
        <g fill={ink}>
          <circle cx="200" cy="560" r="44" />
          <path d="M140 610 q 60 -30 120 0 q 20 60 -20 90 h -80 q -40 -30 -20 -90 Z" />
          <rect x="170" y="690" width="20" height="60" />
          <rect x="220" y="690" width="20" height="60" />
          <path d="M250 590 q 40 0 50 40" stroke={ink} strokeWidth="16" fill="none" />
        </g>
      );
    case 'mother_praying':
      return (
        <g fill={ink}>
          <path d="M150 780 q -10 -180 80 -210 q 90 30 80 210 q -80 30 -160 0 Z" />
          <circle cx="230" cy="520" r="46" />
          <path d="M180 540 q 50 40 100 0 l 10 60 q -60 30 -120 0 Z" />
          <path d="M210 620 q 20 40 40 0" stroke={accent} strokeWidth="4" fill="none" opacity="0.4" />
        </g>
      );
    case 'hudhud_bird':
      return (
        <g fill={ink}>
          <ellipse cx="230" cy="470" rx="90" ry="54" transform="rotate(-12 230 470)" />
          <circle cx="330" cy="430" r="34" />
          <path d="M330 400 q 10 -70 46 -80 q -6 60 -30 84 Z" fill={accent} opacity="0.6" />
          <path d="M360 436 l 40 6 l -38 12 Z" />
          <path d="M180 470 q -60 -40 -90 10 q 60 30 96 10 Z" />
          <path d="M234 520 l 12 60 l 20 -60" />
        </g>
      );
    case 'throne':
      return (
        <g fill={ink}>
          <path d="M120 780 V480 q 0 -60 60 -60 h 120 q 60 0 60 60 v300 Z" />
          <path d="M100 780 h 280 v 40 h -280 Z" />
          <path d="M170 420 q 70 -120 140 0 Z" fill="#0b0f14" />
          <path d="M240 300 l 10 -80 l 10 80 Z" fill={accent} opacity="0.7" />
          <circle cx="200" cy="420" r="10" fill={accent} opacity="0.45" />
          <circle cx="280" cy="420" r="10" fill={accent} opacity="0.45" />
        </g>
      );
    default:
      return (
        <g fill={ink}>
          <circle cx="200" cy="380" r="46" />
          <path d="M150 430 q 50 -30 100 0 l 16 260 h -132 Z" />
          <rect x="176" y="690" width="20" height="120" />
          <rect x="212" y="690" width="20" height="120" />
        </g>
      );
  }
}
