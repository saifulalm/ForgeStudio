import { memo, useMemo, useState } from 'react';
import { Box, Paper, Tooltip, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { Player } from '@remotion/player';
import { SceneCard } from '@storyforge/remotion/StoryboardCard';
import { VIDEO_FILTERS } from '../constants.js';

const FPS = 30;

const ScenePreview = memo(function ScenePreview({ scene, brandPreset, filter }) {
  return (
    <Player
      component={SceneCard}
      inputProps={{ scene, brandPreset, filter }}
      durationInFrames={Math.max(1, Math.round((Number(scene.duration) || 3) * FPS))}
      compositionWidth={360}
      compositionHeight={640}
      fps={FPS}
      controls={false}
      clickToPlay={false}
      doubleClickToFullscreen={false}
      loop
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  );
});

export default function FilterPicker({ value = 'none', onChange, scene = null, brandPreset = null, hint = '' }) {
  const [hovered, setHovered] = useState('');
  const preview = hovered || value;
  const active = useMemo(() => VIDEO_FILTERS.find((item) => item.value === preview) ?? VIDEO_FILTERS[0], [preview]);

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: scene ? '116px minmax(0, 1fr)' : '1fr' }, gap: 1.5, alignItems: 'start' }}>
      {scene ? (
        <Box>
          <Box
            sx={{
              position: 'relative',
              aspectRatio: '9 / 16',
              borderRadius: 2,
              overflow: 'hidden',
              bgcolor: 'action.hover',
              border: 1,
              borderColor: 'divider',
            }}
          >
            <ScenePreview scene={scene} brandPreset={brandPreset} filter={preview} />
          </Box>
          <Typography variant="caption" color="text.secondary" display="block" mt={0.5} noWrap title={active.label}>
            {active.label}
          </Typography>
        </Box>
      ) : null}

      <Box
        role="radiogroup"
        aria-label="Filter visual"
        onMouseLeave={() => setHovered('')}
        sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(132px, 1fr))', gap: 0.75 }}
      >
        {VIDEO_FILTERS.map((item) => {
          const isSelected = item.value === value;
          return (
            <Tooltip key={item.value} title={item.label} enterDelay={600}>
              <Paper
                component="button"
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onChange?.(item.value)}
                onMouseEnter={() => setHovered(item.value)}
                onFocus={() => setHovered(item.value)}
                onBlur={() => setHovered('')}
                elevation={0}
                sx={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.75,
                  p: 0.75,
                  textAlign: 'left',
                  cursor: 'pointer',
                  color: 'text.primary',
                  bgcolor: isSelected ? 'action.selected' : 'background.paper',
                  border: 1,
                  borderColor: isSelected ? 'primary.main' : 'divider',
                  borderRadius: 2,
                  transition: 'border-color 120ms ease, background-color 120ms ease',
                  '&:hover': { borderColor: 'primary.light' },
                  '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 1 },
                }}
              >
                <Box sx={{ width: 22, height: 22, borderRadius: 1, flexShrink: 0, background: item.swatch, border: '1px solid rgba(255,255,255,0.16)' }} />
                <Typography variant="caption" sx={{ lineHeight: 1.2, fontWeight: isSelected ? 700 : 500 }}>
                  {item.label}
                </Typography>
                {isSelected ? <CheckCircleIcon color="primary" sx={{ fontSize: 14, position: 'absolute', top: 4, right: 4 }} /> : null}
              </Paper>
            </Tooltip>
          );
        })}
      </Box>

      {hint || !scene ? (
        <Typography variant="caption" color="text.secondary" sx={{ gridColumn: '1 / -1' }}>
          {hint || 'Preview dari scene asli muncul setelah storyboard dibuat. Pilihan filter tetap tersimpan.'}
        </Typography>
      ) : null}
    </Box>
  );
}
