import { AbsoluteFill } from 'remotion';
import { filterById, grainBackground } from '../lib/filters';

export function FilterLayer({ filter: filterId }: { filter?: string | null }) {
  const filter = filterById(filterId);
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
      {filter.grain ? (
        <AbsoluteFill
          style={{
            backgroundImage: grainBackground(),
            opacity: filter.grain,
            mixBlendMode: 'overlay',
          }}
        />
      ) : null}
      {filter.vignette ? (
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 42%, rgba(0,0,0,${filter.vignette}) 100%)`,
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
}
