import { Composition } from 'remotion';
import { DynamicStoryVideo } from './DynamicStoryVideo';
import type { VideoProps } from './types';

const defaultProps: VideoProps = {
  storyboard: {
    title: 'Contoh Storyboard',
    summary: 'Pratinjau bawaan StoryForge Studio.',
    scenes: [
      {
        id: 1,
        narration: 'Malam itu hujan turun deras di kampung tua.',
        mood: 'tegang',
        background: 'night_stars',
        environment: 'mist_layer',
        actors: ['protagonist_flashlight'],
        camera: 'slow_zoom_in',
        highlightKeywords: ['malam', 'hujan'],
        duration: 5,
      },
    ],
  },
  brandPreset: {
    name: 'StoryForge Studio',
    subtitleTemplate: 'STORYFORGE • {scene}',
    palette: { background: '#070b12', accent: '#e4572e', text: '#f5efe6', secondary: '#1a2433' },
    highlights: { categories: [] },
  },
  audioUrl: null,
  vttUrl: null,
  bgmUrl: null,
  bgmVolume: 0.15,
  fadeOut: 2,
  width: 1080,
  height: 1920,
  fps: 30,
};

export const RemotionRoot = () => {
  return (
    <Composition
      id="StoryForge"
      component={DynamicStoryVideo as unknown as React.ComponentType<Record<string, unknown>>}
      durationInFrames={150}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={defaultProps as unknown as Record<string, unknown>}
      calculateMetadata={({ props }) => {
        const typed = props as unknown as VideoProps;
        const scenes = typed.storyboard?.scenes ?? [];
        const fps = Number(typed.fps ?? 30);
        const seconds = scenes.reduce((total, scene) => total + (Number(scene.duration) || 0), 0) || 30;
        return {
          durationInFrames: Math.max(1, Math.round(seconds * fps)),
          fps,
          width: Number(typed.width ?? 1080),
          height: Number(typed.height ?? 1920),
        };
      }}
    />
  );
};
