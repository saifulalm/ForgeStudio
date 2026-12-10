import { AbsoluteFill } from 'remotion';
import type { BrandPreset, Scene } from './types';
import { paletteOf } from './lib/subtitles';
import { filterCss } from './lib/filters';
import { FilterLayer } from './layers/FilterLayer';
import { Sky } from './layers/Sky';
import { Environment } from './layers/Environment';
import { Actors } from './layers/Actors';
import { CameraFrame } from './layers/CameraFrame';
import './fonts.css';

const FPS = 30;

export const SceneCard = ({ scene, brandPreset, filter }: { scene: Scene; brandPreset?: BrandPreset | null; filter?: string | null }) => {
  const palette = paletteOf(brandPreset);
  const caption = String((scene as Scene & { caption?: string }).caption || scene.narration || '');

  return (
    <AbsoluteFill style={{ backgroundColor: palette.background }}>
      <AbsoluteFill style={{ filter: filterCss(filter) }}>
        <CameraFrame preset={scene.camera} durationInFrames={FPS}>
          <Sky name={scene.background} palette={palette} />
          <Environment name={scene.environment} palette={palette} />
          <Actors actors={scene.actors} palette={palette} />
        </CameraFrame>
      </AbsoluteFill>
      <FilterLayer filter={filter} />
      <AbsoluteFill
        style={{
          background: 'linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(0,0,0,0.72) 100%)',
          pointerEvents: 'none',
        }}
      />
      {caption ? (
        <div
          style={{
            position: 'absolute',
            left: 24,
            right: 24,
            bottom: 48,
            opacity: 1,
            color: palette.text,
            fontFamily: `"${brandPreset?.font ?? 'Montserrat'}", sans-serif`,
            fontWeight: 800,
            fontSize: 26,
            lineHeight: 1.25,
            textAlign: 'center',
            textTransform: 'uppercase',
            textShadow: '0 2px 12px rgba(0,0,0,0.55)',
          }}
        >
          {caption.slice(0, 90)}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
