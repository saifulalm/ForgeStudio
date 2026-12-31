import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { dustMotes, filterById, grainBackground, glitchBars } from '../lib/filters';

export function FilterLayer({ filter: filterId }: { filter?: string | null }) {
  const filter = filterById(filterId);
  const frame = useCurrentFrame();
  if (filter.id === 'none') return null;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {filter.wash ? (
        <AbsoluteFill
          style={{
            background: filter.wash,
            opacity: filter.washOpacity ?? 0.9,
            mixBlendMode: filter.washBlend ?? 'soft-light',
          }}
        />
      ) : null}

      {filter.bloom ? (
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(ellipse at 50% 38%, rgba(255,246,225,0.55) 0%, rgba(255,220,170,0.18) 38%, rgba(255,200,140,0) 70%)',
            opacity: filter.bloom,
            mixBlendMode: 'screen',
          }}
        />
      ) : null}

      {filter.lightLeak ? (
        <AbsoluteFill
          style={{
            background: filter.lightLeak.background,
            opacity: filter.lightLeak.opacity ?? 0.45,
            mixBlendMode: filter.lightLeak.blend ?? 'screen',
          }}
        />
      ) : null}

      {filter.grain ? (
        <AbsoluteFill
          style={{
            backgroundImage: grainBackground(),
            opacity: filter.grain,
            mixBlendMode: 'overlay',
          }}
        />
      ) : null}

      {filter.dust ? (
        <AbsoluteFill style={{ mixBlendMode: 'screen' }}>
          <svg width="100%" height="100%" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
            {dustMotes(46).map((mote, index) => (
              <circle
                key={index}
                cx={mote.x}
                cy={(mote.y + frame * 0.6) % 1920}
                r={mote.r}
                fill="#fff6e0"
                opacity={mote.o}
              />
            ))}
          </svg>
        </AbsoluteFill>
      ) : null}

      {filter.scanlines ? (
        <AbsoluteFill
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(0,0,0,0.85) 0px, rgba(0,0,0,0.85) 1px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 4px)',
            opacity: filter.scanlines,
          }}
        />
      ) : null}

      {filter.glitch ? (
        <AbsoluteFill style={{ mixBlendMode: 'screen' }}>
          {glitchBars(frame).map((bar, index) => (
            <div
              key={index}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: `${bar.top}%`,
                height: `${bar.height}%`,
                background: `hsl(${bar.hue}, 90%, 60%)`,
                opacity: bar.o * filter.glitch! * 0.5,
                transform: `translateX(${bar.shift}px)`,
              }}
            />
          ))}
        </AbsoluteFill>
      ) : null}

      {filter.vignette ? (
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 42%, rgba(0,0,0,${filter.vignette}) 100%)`,
          }}
        />
      ) : null}

      {filter.letterbox ? (
        <>
          <AbsoluteFill
            style={{
              top: 0,
              height: `${filter.letterbox * 100}%`,
              bottom: 'auto',
              background: '#000',
            }}
          />
          <AbsoluteFill
            style={{
              top: 'auto',
              bottom: 0,
              height: `${filter.letterbox * 100}%`,
              background: '#000',
            }}
          />
        </>
      ) : null}
    </AbsoluteFill>
  );
}
