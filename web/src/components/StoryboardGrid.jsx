import { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CloseIcon from '@mui/icons-material/Close';
import OpenInFullIcon from '@mui/icons-material/OpenInFull';
import { Player } from '@remotion/player';
import { SceneCard } from '@storyforge/remotion/StoryboardCard';

const FPS = 30;

const ScenePreview = memo(function ScenePreview({ scene, brandPreset, filter, frames }) {
  return (
    <Player
      component={SceneCard}
      inputProps={{ scene, brandPreset, filter }}
      durationInFrames={Math.max(1, frames)}
      compositionWidth={360}
      compositionHeight={640}
      fps={FPS}
      controls={false}
      clickToPlay={false}
      doubleClickToFullscreen={false}
      style={{ width: '100%', aspectRatio: '9 / 16', borderRadius: 12, overflow: 'hidden' }}
    />
  );
});

const LazyScenePreview = memo(function LazyScenePreview({ scene, brandPreset, filter, frames }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (visible || !ref.current) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setVisible(true);
      },
      { rootMargin: '240px' },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <Box ref={ref} sx={{ aspectRatio: '9 / 16', borderRadius: 3, overflow: 'hidden', bgcolor: 'action.hover' }}>
      {visible ? <ScenePreview scene={scene} brandPreset={brandPreset} filter={filter} frames={frames} /> : null}
    </Box>
  );
});

function MetaRow({ label, value }) {
  if (!value) return null;
  return (
    <Stack direction="row" spacing={1} alignItems="baseline">
      <Typography variant="caption" color="text.secondary" sx={{ minWidth: 92 }}>
        {label}
      </Typography>
      <Typography variant="body2">{Array.isArray(value) ? value.join(', ') : value}</Typography>
    </Stack>
  );
}

export default function StoryboardGrid({ scenes, brandPreset, filter }) {
  const [active, setActive] = useState(null);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const scene = active === null ? null : scenes[active];
  const totalDuration = scenes.reduce((sum, item) => sum + (Number(item.duration) || 0), 0);

  const move = useCallback((step) => {
    setActive((current) => {
      if (current === null) return current;
      const next = current + step;
      return next < 0 || next >= scenes.length ? current : next;
    });
  }, [scenes.length]);

  useEffect(() => {
    if (scene === null) return undefined;
    const onKey = (event) => {
      if (event.key === 'ArrowRight') move(1);
      if (event.key === 'ArrowLeft') move(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [scene, move]);

  return (
    <Box>
      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
        <Chip size="small" label={`${scenes.length} scene`} />
        <Chip size="small" variant="outlined" label={`${Math.round(totalDuration)} detik`} />
        <Typography variant="caption" color="text.secondary">
          Klik kartu untuk detail dan navigasi antar-scene.
        </Typography>
      </Stack>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
          gap: { xs: 1.5, md: 2 },
        }}
      >
        {scenes.map((item, index) => (
          <Paper
            key={`${item.id}-${index}`}
            variant="outlined"
            sx={{ p: 1, borderRadius: 3, position: 'relative', '&:hover .preview-action': { opacity: 1 } }}
          >
            <Box sx={{ position: 'relative', cursor: 'pointer' }} onClick={() => setActive(index)}>
              <LazyScenePreview scene={item} brandPreset={brandPreset} filter={filter} frames={Math.max(1, Math.round((Number(item.duration) || 3) * FPS))} />
              <Chip
                size="small"
                label={`Scene ${index + 1}`}
                sx={{ position: 'absolute', top: 8, left: 8, fontWeight: 700 }}
              />
              <Tooltip title="Perbesar">
                <IconButton
                  className="preview-action"
                  size="small"
                  onClick={(event) => {
                    event.stopPropagation();
                    setActive(index);
                  }}
                  sx={{ position: 'absolute', top: 6, right: 6, opacity: { xs: 1, md: 0 }, transition: 'opacity .15s', bgcolor: 'rgba(0,0,0,0.45)', color: '#fff' }}
                >
                  <OpenInFullIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
            <Typography
              variant="caption"
              color="text.secondary"
              component="p"
              sx={{ mt: 1, mb: 0.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: 32 }}
            >
              {item.narration}
            </Typography>
            <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
              <Chip size="small" variant="outlined" label={`${Number(item.duration) || 3}s`} />
              {item.camera ? <Chip size="small" variant="outlined" label={item.camera} /> : null}
              {item.mood ? <Chip size="small" variant="outlined" label={item.mood} /> : null}
            </Stack>
          </Paper>
        ))}
      </Box>

      <Dialog open={scene !== null} onClose={() => setActive(null)} maxWidth="sm" fullWidth fullScreen={isMobile}>
        <DialogTitle sx={{ pr: 6 }}>
          Scene {(active ?? 0) + 1} dari {scenes.length}
          <IconButton onClick={() => setActive(null)} sx={{ position: 'absolute', right: 8, top: 8 }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {scene ? (
            <Stack spacing={2}>
              <Box sx={{ maxWidth: 320, mx: 'auto', width: '100%' }}>
                <ScenePreview
                  scene={scene}
                  brandPreset={brandPreset}
                  filter={filter}
                  frames={Math.max(1, Math.round((Number(scene.duration) || 3) * FPS))}
                />
              </Box>
              <Typography variant="body2">{scene.narration}</Typography>
              <Stack spacing={0.5}>
                <MetaRow label="Durasi" value={`${Number(scene.duration) || 3} detik`} />
                <MetaRow label="Kamera" value={scene.camera} />
                <MetaRow label="Mood" value={scene.mood} />
                <MetaRow label="Latar" value={scene.background} />
                <MetaRow label="Lingkungan" value={scene.environment} />
                <MetaRow label="Aktor" value={scene.actors} />
                <MetaRow label="Kata kunci" value={scene.highlightKeywords} />
              </Stack>
            </Stack>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button startIcon={<ChevronLeftIcon />} onClick={() => move(-1)} disabled={(active ?? 0) <= 0}>
            Sebelumnya
          </Button>
          <Button endIcon={<ChevronRightIcon />} onClick={() => move(1)} disabled={(active ?? 0) >= scenes.length - 1}>
            Berikutnya
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
