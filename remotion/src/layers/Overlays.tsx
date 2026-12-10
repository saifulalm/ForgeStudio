import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { BrandPreset, Scene, SubtitleWord } from '../types';
import { categoryColor, groupLines, paletteOf } from '../lib/subtitles';

interface OverlayProps {
  scenes: Scene[];
  words: SubtitleWord[];
  preset?: BrandPreset | null;
  title?: string;
}

function sceneAtTime(scenes: Scene[], time: number): Scene | null {
  let cursor = 0;
  for (const scene of scenes) {
    const duration = Number(scene.duration) || 3;
    if (time < cursor + duration) return scene;
    cursor += duration;
  }
  return scenes[scenes.length - 1] ?? null;
}

export function Overlays({ scenes, words, preset, title }: OverlayProps) {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const palette = paletteOf(preset);
  const time = frame / fps;
  const scene = sceneAtTime(scenes, time);
  const sceneIndex = scene ? scenes.indexOf(scene) : 0;
  const lines = groupLines(words);
  const activeIndex = lines.findIndex((line) => time >= line.start && time <= line.end);
  const lastStarted = lines.reduce((found, line, index) => (time >= line.start ? index : found), 0);
  const currentLine = lines[activeIndex >= 0 ? activeIndex : lastStarted];
  const nextLine = lines[(activeIndex >= 0 ? activeIndex : lastStarted) + 1];
  const subtitleTemplate = (preset?.subtitleTemplate ?? '{brand} • {scene}')
    .replace('{scene}', String(sceneIndex + 1).padStart(2, '0'))
    .replace('{brand}', preset?.name ?? 'SAIFUL STUDIO');
  const introOpacity = interpolate(frame, [0, 12, 40, 55], [0, 1, 1, 0], {
    extrapolateRight: 'clamp',
  });
  const progress = durationInFrames > 1 ? frame / (durationInFrames - 1) : 0;

  return (
    <AbsoluteFill style={{ fontFamily: `"${preset?.font ?? 'Montserrat'}", sans-serif` }}>
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 42%, rgba(0,0,0,0.55) 78%, rgba(0,0,0,0.82) 100%)',
        }}
      />

      <div
        style={{
          position: 'absolute',
          top: 78,
          left: 64,
          right: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: palette.text,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              width: 26,
              height: 26,
              background: palette.accent,
              transform: 'rotate(45deg)',
              boxShadow: `0 0 24px ${palette.accent}66`,
            }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: 4, textTransform: 'uppercase' }}>
              {preset?.name ?? 'SAIFUL STUDIO'}
            </div>
            <div style={{ fontSize: 18, fontWeight: 600, letterSpacing: 2, opacity: 0.65, textTransform: 'uppercase' }}>
              {subtitleTemplate}
            </div>
          </div>
        </div>
        <div
          style={{
            fontSize: 20,
            fontWeight: 800,
            padding: '8px 16px',
            border: `2px solid ${palette.accent}88`,
            borderRadius: 999,
            color: palette.accent,
            letterSpacing: 2,
          }}
        >
          {String(sceneIndex + 1).padStart(2, '0')}/{String(scenes.length).padStart(2, '0')}
        </div>
      </div>

      <div style={{ position: 'absolute', top: 0, left: 0, height: 6, width: `${progress * 100}%`, background: palette.accent, opacity: 0.85 }} />

      {title ? (
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: introOpacity, padding: '0 90px' }}>
          <div
            style={{
              fontSize: 34,
              fontWeight: 700,
              letterSpacing: 12,
              textTransform: 'uppercase',
              color: palette.accent,
              marginBottom: 28,
            }}
          >
            {(preset?.name ?? 'SAIFUL STUDIO').toUpperCase()}
          </div>
          <div
            style={{
              fontSize: 84,
              fontWeight: 900,
              lineHeight: 1.06,
              textAlign: 'center',
              color: palette.text,
              textTransform: 'uppercase',
              textShadow: '0 10px 40px rgba(0,0,0,0.75)',
            }}
          >
            {title}
          </div>
        </AbsoluteFill>
      ) : null}

      <div
        style={{
          position: 'absolute',
          left: 60,
          right: 60,
          bottom: 250,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
        }}
      >
        {currentLine ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px 10px' }}>
            {currentLine.words.map((word, index) => {
              const isSpoken = time >= word.start;
              const color = categoryColor(word.text, scene, preset);
              const isActive = isSpoken && time <= word.end + 0.12;
              return (
                <span
                  key={`${word.text}-${index}`}
                  style={{
                    fontSize: 64,
                    fontWeight: 900,
                    lineHeight: 1.08,
                    textTransform: 'uppercase',
                    color: isActive ? palette.background : color ?? palette.text,
                    backgroundColor: isActive ? palette.accent : 'transparent',
                    padding: isActive ? '0 10px' : 0,
                    borderRadius: 8,
                    opacity: isSpoken ? 1 : 0.72,
                    textShadow: '0 6px 26px rgba(0,0,0,0.8)',
                    transform: isActive ? 'translateY(-4px) scale(1.04)' : 'none',
                    transition: 'none',
                  }}
                >
                  {word.text}
                </span>
              );
            })}
          </div>
        ) : null}
        {nextLine ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '4px 8px', opacity: 0.45 }}>
            {nextLine.words.map((word, index) => (
              <span
                key={`next-${word.text}-${index}`}
                style={{ fontSize: 40, fontWeight: 700, lineHeight: 1.1, textTransform: 'uppercase', color: palette.text }}
              >
                {word.text}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 90,
          left: 0,
          right: 0,
          textAlign: 'center',
          fontSize: 18,
          fontWeight: 700,
          letterSpacing: 6,
          textTransform: 'uppercase',
          color: palette.text,
          opacity: 0.35,
        }}
      >
        {scene?.mood ?? 'cinematic'}
      </div>
    </AbsoluteFill>
  );
}
