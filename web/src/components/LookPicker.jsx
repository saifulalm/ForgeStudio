import { memo, useMemo, useState } from 'react';
import { Box, Paper, Stack, Tooltip, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';

export const VISUAL_LOOKS = [
  {
    id: 'none',
    label: 'Tanpa gaya khusus',
    description: 'Pakai filter dan kamera per scene apa adanya.',
    filter: null,
    camera: null,
    swatch: 'linear-gradient(135deg,#1f2937,#374151)',
  },
  {
    id: 'thriller_noir',
    label: 'Thriller Noir',
    description: 'Hitam-putih kontras tinggi, kamera masuk perlahan.',
    filter: 'noir',
    camera: 'dolly_in',
    swatch: 'linear-gradient(135deg,#e5e5e5,#0a0a0c)',
  },
  {
    id: 'cinematic_teal',
    label: 'Cinematic Teal',
    description: 'Warna sinematik teal-oranye dengan dorongan kamera halus.',
    filter: 'cinematic',
    camera: 'slow_push_rotate',
    swatch: 'linear-gradient(135deg,#ff8a4c,#1f4a5f)',
  },
  {
    id: 'dreamy',
    label: 'Dreamy Soft',
    description: 'Kabut pastel, gerak mengambang tanpa vibrasi.',
    filter: 'dream_haze',
    camera: 'drift_slow',
    swatch: 'linear-gradient(135deg,#ffebfa,#bfd7ff)',
  },
  {
    id: 'vhs_memories',
    label: 'VHS Memories',
    description: 'Gulungan video lama, glitch dan derau analog.',
    filter: 'vhs_tape',
    camera: 'handheld',
    swatch: 'linear-gradient(135deg,#78b4ff,#ff78c8)',
  },
  {
    id: 'epic_scale',
    label: 'Epic Scale',
    description: 'Crane naik dramatis dengan blok warna blockbusters.',
    filter: 'moody_teal',
    camera: 'crane_up',
    swatch: 'linear-gradient(135deg,#125c6e,#e86e3a)',
  },
  {
    id: 'horror_shiver',
    label: 'Horror Shiver',
    description: 'Getar cepat, kontras gelap, vignette berat.',
    filter: 'matrix_terminal',
    camera: 'scare_shake',
    swatch: 'linear-gradient(135deg,#00ff78,#001408)',
  },
  {
    id: 'warm_documentary',
    label: 'Warm Documentary',
    description: 'Warna hangat, kamera statis stabil.',
    filter: 'golden_hour',
    camera: 'static_hold',
    swatch: 'linear-gradient(135deg,#ffcf8a,#7a3e18)',
  },
  {
    id: 'vaporwave',
    label: 'Vaporwave',
    description: 'Neon ungu-pink, garis pemindai, gerak mengambang.',
    filter: 'vaporwave',
    camera: 'drift_slow',
    swatch: 'linear-gradient(135deg,#ff6ec8,#3cdce6)',
  },
  {
    id: 'blockbuster',
    label: 'Blockbuster 2.39',
    description: 'Letterbox sinematik dengan bloom dan flare biru.',
    filter: 'anamorphic',
    camera: 'parallax_push',
    swatch: 'linear-gradient(135deg,#285aa0,#7830b4)',
  },
  {
    id: 'firelight',
    label: 'Firelight',
    description: 'Cahaya api hangat, kamera naik pelan.',
    filter: 'ember_fire',
    camera: 'crane_up',
    swatch: 'linear-gradient(135deg,#ff7a1a,#2a0a04)',
  },
  {
    id: 'arctic_calm',
    label: 'Arctic Calm',
    description: 'Biru dingin, gerakan sangat halus dan tenang.',
    filter: 'arctic_frost',
    camera: 'slow_zoom_in',
    swatch: 'linear-gradient(135deg,#dceaf5,#3a66a8)',
  },
];

export function lookById(id) {
  return VISUAL_LOOKS.find((look) => look.id === id) ?? VISUAL_LOOKS[0];
}

export default function LookPicker({ value = 'none', onChange, hint = '' }) {
  const [hovered, setHovered] = useState('');
  const preview = hovered || value;
  const active = useMemo(() => lookById(preview), [preview]);

  return (
    <Box>
      <Stack direction="row" alignItems="center" spacing={0.75} mb={1}>
        <AutoAwesomeIcon fontSize="small" color="primary" />
        <Typography variant="overline" color="text.secondary">
          Gaya visual
        </Typography>
      </Stack>
      <Box
        role="radiogroup"
        aria-label="Gaya visual terkurasi"
        onMouseLeave={() => setHovered('')}
        sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 0.75 }}
      >
        {VISUAL_LOOKS.map((item) => {
          const isSelected = item.id === value;
          return (
            <Tooltip key={item.id} title={item.description} enterDelay={400}>
              <Paper
                component="button"
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onChange?.(item.id)}
                onMouseEnter={() => setHovered(item.id)}
                onFocus={() => setHovered(item.id)}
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
                <Box
                  sx={{
                    width: 22,
                    height: 22,
                    borderRadius: 1,
                    flexShrink: 0,
                    background: item.swatch,
                    border: '1px solid rgba(255,255,255,0.16)',
                  }}
                />
                <Typography variant="caption" sx={{ lineHeight: 1.2, fontWeight: isSelected ? 700 : 500 }}>
                  {item.label}
                </Typography>
                {isSelected ? <CheckCircleIcon color="primary" sx={{ fontSize: 14, position: 'absolute', top: 4, right: 4 }} /> : null}
              </Paper>
            </Tooltip>
          );
        })}
      </Box>
      <Typography variant="caption" color="text.secondary" display="block" mt={1}>
        {hint || active.description}
      </Typography>
    </Box>
  );
}
