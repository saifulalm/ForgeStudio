import { AbsoluteFill, useCurrentFrame } from 'remotion';

export type AtmosphereId =
  | 'none'
  | 'rain'
  | 'snow'
  | 'embers'
  | 'dust_motes'
  | 'fireflies'
  | 'fog'
  | 'sparkles'
  | 'leaves';

export interface AtmosphereDefinition {
  id: AtmosphereId;
  label: string;
}

export const ATMOSPHERES: AtmosphereDefinition[] = [
  { id: 'none', label: 'Tanpa atmosfer' },
  { id: 'rain', label: 'Hujan deras' },
  { id: 'snow', label: 'Salju turun' },
  { id: 'embers', label: 'Percikan api' },
  { id: 'dust_motes', label: 'Debu melayang' },
  { id: 'fireflies', label: 'Kunang-kunang' },
  { id: 'fog', label: 'Kabut tebal' },
  { id: 'sparkles', label: 'Kilau bintang' },
  { id: 'leaves', label: 'Daun berguguran' },
];

export function atmosphereById(id?: string | null): AtmosphereDefinition {
  return ATMOSPHERES.find((item) => item.id === id) ?? ATMOSPHERES[0];
}

/** Pseudo-random stabil: nilai identik untuk frame yang sama agar render reproducible. */
function rand(index: number, salt: number): number {
  const value = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

interface Particle {
  x: number;
  y: number;
  r: number;
  o: number;
  speed: number;
  sway: number;
  hue?: number;
}

function particles(kind: AtmosphereId, count: number): Particle[] {
  const list: Particle[] = [];
  for (let index = 0; index < count; index += 1) {
    const a = rand(index, 1);
    const b = rand(index, 2);
    const c = rand(index, 3);
    const d = rand(index, 4);
    list.push({
      x: a * 1080,
      y: b * 1920,
      r: 1.4 + c * 4,
      o: 0.25 + d * 0.6,
      speed: 0.6 + a * 1.4,
      sway: (b - 0.5) * 2,
      hue: Math.floor(c * 360),
    });
  }
  return list;
}

/**
 * Layer atmosfer full-frame. Semua posisi dihitung deterministik dari frame
 * sehingga dua render menghasilkan video yang identik (syarat Remotion).
 */
export function AtmosphereLayer({ atmosphere }: { atmosphere?: string | null }) {
  const frame = useCurrentFrame();
  const kind = atmosphereById(atmosphere).id;
  if (kind === 'none') return null;

  const rain = kind === 'rain' ? particles(kind, 130) : null;
  const snow = kind === 'snow' ? particles(kind, 110) : null;
  const embers = kind === 'embers' ? particles(kind, 60) : null;
  const dust = kind === 'dust_motes' ? particles(kind, 70) : null;
  const flies = kind === 'fireflies' ? particles(kind, 34) : null;
  const leaves = kind === 'leaves' ? particles(kind, 40) : null;
  const sparkles = kind === 'sparkles' ? particles(kind, 60) : null;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {kind === 'fog' ? (
        <>
          {Array.from({ length: 7 }, (_, index) => {
            const drift = ((frame * (0.35 + index * 0.06)) % 1600) - 800;
            return (
              <div
                key={index}
                style={{
                  position: 'absolute',
                  left: `${-20 + drift}px`,
                  top: `${300 + index * 190}px`,
                  width: 1500,
                  height: 340,
                  borderRadius: '50%',
                  background: 'radial-gradient(ellipse at center, rgba(226,234,242,0.20) 0%, rgba(226,234,242,0) 70%)',
                  filter: 'blur(18px)',
                }}
              />
            );
          })}
        </>
      ) : null}

      {rain ? (
        <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
          {rain.map((p, index) => {
            const y = (p.y + frame * 22 * p.speed) % 1960;
            const x = p.x + p.sway * 6;
            return (
              <line
                key={index}
                x1={x}
                y1={y}
                x2={x - 9}
                y2={y + 42}
                stroke="#cfe6f5"
                strokeWidth={1.4}
                opacity={p.o * 0.6}
              />
            );
          })}
        </svg>
      ) : null}

      {snow ? (
        <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
          {snow.map((p, index) => {
            const y = (p.y + frame * 3.2 * p.speed) % 1960;
            const x = p.x + Math.sin((frame + index) * 0.045) * 26;
            return (
              <circle key={index} cx={x} cy={y} r={p.r} fill="#ffffff" opacity={p.o * 0.85} />
            );
          })}
        </svg>
      ) : null}

      {embers ? (
        <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
          {embers.map((p, index) => {
            const y = 1920 - ((p.y + frame * 4.4 * p.speed) % 1960);
            const x = p.x + Math.sin((frame + index) * 0.06) * 18;
            return (
              <g key={index}>
                <circle cx={x} cy={y} r={p.r} fill="#ffb457" opacity={p.o} />
                <circle cx={x} cy={y} r={p.r * 4.5} fill="#ff8a2a" opacity={p.o * 0.12} />
              </g>
            );
          })}
        </svg>
      ) : null}

      {dust ? (
        <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
          {dust.map((p, index) => {
            const y = (p.y + frame * 0.7 * p.speed) % 1960;
            const x = p.x + Math.sin((frame + index) * 0.02) * 40;
            return <circle key={index} cx={x} cy={y} r={p.r * 0.9} fill="#f6e6c8" opacity={p.o * 0.4} />;
          })}
        </svg>
      ) : null}

      {flies ? (
        <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
          {flies.map((p, index) => {
            const y = p.y + Math.sin((frame + index * 3) * 0.03) * 40;
            const x = p.x + Math.cos((frame + index * 5) * 0.025) * 55;
            const pulse = 0.5 + Math.sin((frame + index) * 0.12) * 0.5;
            return (
              <g key={index}>
                <circle cx={x} cy={y} r={p.r * 1.5} fill="#d8ff8a" opacity={p.o * pulse * 0.9} />
                <circle cx={x} cy={y} r={p.r * 7} fill="#b6ff4d" opacity={p.o * pulse * 0.1} />
              </g>
            );
          })}
        </svg>
      ) : null}

      {sparkles ? (
        <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
          {sparkles.map((p, index) => {
            const twinkle = Math.max(0, Math.sin((frame + index * 11) * 0.16));
            const x = p.x;
            const y = p.y;
            const size = p.r * (1 + twinkle * 1.8);
            return (
              <g key={index} opacity={p.o * twinkle}>
                <path
                  d={`M${x} ${y - size * 2.2} L${x + size * 0.7} ${y} L${x} ${y + size * 2.2} L${x - size * 0.7} ${y} Z`}
                  fill="#ffffff"
                />
              </g>
            );
          })}
        </svg>
      ) : null}

      {leaves ? (
        <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
          {leaves.map((p, index) => {
            const y = (p.y + frame * 2.6 * p.speed) % 1960;
            const x = p.x + Math.sin((frame + index) * 0.035) * 70;
            const spin = Math.sin((frame + index) * 0.05) * 40;
            return (
              <ellipse
                key={index}
                cx={x}
                cy={y}
                rx={p.r * 2.6}
                ry={p.r}
                fill={`hsl(${28 + (p.hue ?? 0) % 40}, 68%, 52%)`}
                opacity={p.o * 0.85}
                transform={`rotate(${spin} ${x} ${y})`}
              />
            );
          })}
        </svg>
      ) : null}
    </AbsoluteFill>
  );
}
