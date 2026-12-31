import { AbsoluteFill, Audio, Sequence, useVideoConfig } from 'remotion';
import { useMemo } from 'react';
import type { VideoProps } from './types';
import { paletteOf, parseVtt, wordsFromScenes } from './lib/subtitles';
import { filterCss } from './lib/filters';
import { FilterLayer } from './layers/FilterLayer';
import { AtmosphereLayer } from './layers/AtmosphereLayer';
import { Sky } from './layers/Sky';
import { Environment } from './layers/Environment';
import { Actors } from './layers/Actors';
import { CameraFrame } from './layers/CameraFrame';
import { Overlays } from './layers/Overlays';
import './fonts.css';

export const DynamicStoryVideo = (props: VideoProps) => {
  const { fps, durationInFrames } = useVideoConfig();
  const scenes = props.storyboard?.scenes ?? [];
  const palette = paletteOf(props.brandPreset);

  const words = useMemo(() => {
    if (props.vttText && props.vttText.trim().length > 0) return parseVtt(props.vttText);
    return wordsFromScenes(scenes);
  }, [props.vttText, scenes]);

  const lengths = scenes.map((scene) => Math.max(1, Math.round((Number(scene.duration) || 3) * fps)));
  let cursor = 0;
  const starts = lengths.map((length) => {
    const from = cursor;
    cursor += length;
    return from;
  });

  const bgmVolume = (frame: number) => {
    const base = Math.min(1, Math.max(0, Number(props.bgmVolume ?? 0.15)));
    const fadeFrames = Math.max(1, Math.round((Number(props.fadeOut ?? 2)) * fps));
    const fadeStart = Math.max(0, durationInFrames - fadeFrames);
    if (frame <= fadeStart) return base;
    return Math.max(0, base * (1 - (frame - fadeStart) / fadeFrames));
  };

  return (
    <AbsoluteFill style={{ backgroundColor: palette.background }}>
      <AbsoluteFill style={{ filter: filterCss(props.filter) }}>
        {scenes.map((scene, index) => (
          <Sequence key={`${scene.id}-${index}`} from={starts[index]} durationInFrames={lengths[index]}>
            <CameraFrame preset={scene.camera} durationInFrames={lengths[index]}>
              <Sky name={scene.background} palette={palette} />
              <Environment name={scene.environment} palette={palette} />
              <Actors actors={scene.actors} palette={palette} />
            </CameraFrame>
          </Sequence>
        ))}
        <AtmosphereLayer atmosphere={props.atmosphere} />
      </AbsoluteFill>

      <FilterLayer filter={props.filter} />

      {props.audioUrl ? <Audio src={props.audioUrl} /> : null}
      {props.bgmUrl ? <Audio src={props.bgmUrl} loop volume={bgmVolume} /> : null}

      <Overlays
        scenes={scenes}
        words={words}
        preset={props.brandPreset}
        title={props.storyboard?.title}
      />
    </AbsoluteFill>
  );
};
