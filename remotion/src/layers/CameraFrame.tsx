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
  let rotation = 0;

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
    case 'dolly_in':
      scale = interpolate(eased, [0, 1], [1.02, 1.24]);
      y = interpolate(eased, [0, 1], [40, -10]);
      break;
    case 'dolly_out':
      scale = interpolate(eased, [0, 1], [1.24, 1.02]);
      y = interpolate(eased, [0, 1], [-10, 40]);
      break;
    case 'crane_up':
      scale = interpolate(eased, [0, 1], [1.14, 1.02]);
      y = interpolate(eased, [0, 1], [130, -60]);
      break;
    case 'crane_down':
      scale = interpolate(eased, [0, 1], [1.02, 1.14]);
      y = interpolate(eased, [0, 1], [-60, 130]);
      break;
    case 'orbit_left':
      x = Math.sin(eased * Math.PI) * 90;
      scale = 1.16;
      break;
    case 'orbit_right':
      x = Math.sin(eased * Math.PI) * -90;
      scale = 1.16;
      break;
    case 'handheld':
      x = Math.sin(frame * 0.31) * 9 + Math.sin(frame * 0.73) * 4;
      y = Math.cos(frame * 0.27) * 7 + Math.sin(frame * 0.61) * 3;
      scale = 1.07 + Math.sin(frame * 0.19) * 0.008;
      break;
    case 'parallax_push':
      scale = interpolate(eased, [0, 1], [1.08, 1.2]);
      x = interpolate(eased, [0, 1], [-26, 26]);
      break;
    case 'slow_push_rotate':
      scale = interpolate(eased, [0, 1], [1.04, 1.18]);
      rotation = interpolate(eased, [0, 1], [-1.2, 1.2]);
      break;
    case 'zoom_punch':
      scale = interpolate(frame, [0, 3, 10], [1.05, 1.2, 1.08], { extrapolateRight: 'clamp' });
      break;
    case 'drift_slow':
      x = Math.sin(eased * Math.PI * 2) * 40;
      y = Math.cos(eased * Math.PI * 2) * 24;
      scale = 1.06;
      break;
    case 'vertical_pan':
      y = interpolate(eased, [0, 1], [90, -90]);
      scale = 1.14;
      break;
    case 'ken_burns':
      scale = interpolate(eased, [0, 1], [1.05, 1.16]);
      x = interpolate(eased, [0, 1], [16, -16]);
      y = interpolate(eased, [0, 1], [10, -10]);
      break;
    case 'static_hold':
      scale = 1.02;
      break;
    case 'pulse_zoom':
      scale = 1.06 + Math.sin(progress * Math.PI * 6) * 0.05 * (1 - progress);
      break;
    case 'roll_tilt':
      rotation = interpolate(eased, [0, 1], [-2.4, 2.4]);
      scale = 1.1;
      break;
    case 'whip_pan':
      x = interpolate(eased, [0, 0.25, 1], [-320, 320, 40]);
      scale = 1.14;
      break;
    default:
      scale = interpolate(eased, [0, 1], [1.03, 1.13]);
  }

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#000' }}>
      <AbsoluteFill
        style={{
          transform: `translate(${x}px, ${y}px) scale(${scale}) rotate(${rotation}deg)`,
          opacity,
          transformOrigin: 'center center',
        }}
      >
        {children}
      </AbsoluteFill>
      {flash > 0 ? <AbsoluteFill style={{ backgroundColor: '#fff', opacity: flash }} /> : null}
    </AbsoluteFill>
  );
}
