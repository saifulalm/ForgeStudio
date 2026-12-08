import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import type { ReactNode } from 'react';

const EASE = (value: number) => value * value * (3 - 2 * value);

export function CameraFrame({
  preset,
  durationInFrames,
  children,
}: {
  preset: string;
  durationInFrames: number;
  children: ReactNode;
}) {
  const frame = useCurrentFrame();
  const progress = Math.min(1, Math.max(0, frame / Math.max(1, durationInFrames - 1)));
  const eased = EASE(progress);
  let scale = 1.03;
  let x = 0;
  let y = 0;
  let opacity = 1;
  let flash = 0;

  switch (preset) {
    case 'slow_zoom_out':
      scale = interpolate(eased, [0, 1], [1.16, 1.02]);
      break;
    case 'pan_left':
      x = interpolate(eased, [0, 1], [70, -70]);
      scale = 1.1;
      break;
    case 'pan_right':
      x = interpolate(eased, [0, 1], [-70, 70]);
      scale = 1.1;
      break;
    case 'pan_up':
      y = interpolate(eased, [0, 1], [80, -80]);
      scale = 1.12;
      break;
    case 'micro_shake':
      x = Math.sin(frame * 0.9) * 4;
      y = Math.cos(frame * 1.3) * 3;
      scale = 1.05;
      break;
    case 'scare_shake':
      x = Math.sin(frame * 2.4) * 12 * (1 - progress);
      y = Math.cos(frame * 2.1) * 9 * (1 - progress);
      scale = interpolate(eased, [0, 1], [1.05, 1.22]);
      break;
    case 'flash_teleport':
      flash = interpolate(frame, [0, 2, 9], [0.9, 0.5, 0], { extrapolateRight: 'clamp' });
      scale = interpolate(eased, [0, 1], [1.02, 1.1]);
      break;
    case 'water_ripple':
      y = Math.sin(frame * 0.16) * 12;
      x = Math.cos(frame * 0.11) * 6;
      scale = 1.07;
      break;
    case 'lamp_flicker':
      opacity = 0.88 + 0.12 * Math.sin(frame * 0.7) * Math.sin(frame * 0.23);
      if (frame % 47 < 2) opacity = 0.45;
      scale = 1.05;
      break;
    case 'fade_to_black':
      opacity = interpolate(progress, [0, 0.65, 1], [1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      scale = 1.06;
      break;
    default:
      scale = interpolate(eased, [0, 1], [1.03, 1.13]);
  }

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#000' }}>
      <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity }}>
        {children}
      </AbsoluteFill>
      {flash > 0 ? <AbsoluteFill style={{ backgroundColor: '#fff', opacity: flash }} /> : null}
    </AbsoluteFill>
  );
}
