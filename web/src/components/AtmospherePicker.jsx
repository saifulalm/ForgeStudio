import { memo } from 'react';
import { Box, Chip, Paper, Stack, Tooltip, Typography } from '@mui/material';
import CloudIcon from '@mui/icons-material/Cloud';
import CheckIcon from '@mui/icons-material/Check';

export const ATMOSPHERES = [
  { value: 'none', label: 'Tanpa atmosfer', hint: 'Tidak ada partikel tambahan.' },
  { value: 'rain', label: 'Hujan deras', hint: 'Butiran hujan cepat dengan gerakan jatuh.' },
  { value: 'snow', label: 'Salju turun', hint: 'Butiran salju putih yang melayang pelan.' },
  { value: 'embers', label: 'Percikan api', hint: 'Bara naik dari bawah dengan cahaya hangat.' },
  { value: 'dust_motes', label: 'Debu melayang', hint: 'Debu halus yang menangkap cahaya.' },
  { value: 'fireflies', label: 'Kunang-kunang', hint: 'Titik cahaya hijau yang berkedip.' },
  { value: 'fog', label: 'Kabut tebal', hint: 'Kabut bergulir di seluruh frame.' },
  { value: 'sparkles', label: 'Kilau bintang', hint: 'Bintang berkedip empat arah.' },
  { value: 'leaves', label: 'Daun berguguran', hint: 'Daun berguguran dengan warna hangat.' },
];

export function atmosphereLabel(value) {
  return ATMOSPHERES.find((item) => item.value === value)?.label ?? 'Tanpa atmosfer';
}

const AtmosphereChip = memo(function AtmosphereChip({ item, selected, onClick }) {
  return (
    <Tooltip title={item.hint} enterDelay={500}>
      <Paper
        component="button"
        type="button"
        role="radio"
        aria-checked={selected}
        onClick={onClick}
        elevation={0}
        sx={{
          position: 'relative',
          px: 1.25,
          py: 0.6,
          cursor: 'pointer',
          color: 'text.primary',
          bgcolor: selected ? 'action.selected' : 'background.paper',
          border: 1,
          borderColor: selected ? 'primary.main' : 'divider',
          borderRadius: 2,
          transition: 'border-color 120ms ease, background-color 120ms ease',
          '&:hover': { borderColor: 'primary.light' },
          '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 1 },
        }}
      >
        <Typography variant="caption" sx={{ fontWeight: selected ? 700 : 500, whiteSpace: 'nowrap' }}>
          {item.label}
        </Typography>
        {selected ? <CheckIcon sx={{ fontSize: 13, ml: 0.5, verticalAlign: 'middle', color: 'primary.main' }} /> : null}
      </Paper>
    </Tooltip>
  );
});

export default function AtmospherePicker({ value = 'none', onChange, hint = '' }) {
  return (
    <Box>
      <Stack direction="row" alignItems="center" spacing={0.75} mb={1}>
        <CloudIcon fontSize="small" color="primary" />
        <Typography variant="overline" color="text.secondary">
          Atmosfer
        </Typography>
      </Stack>
      <Box
        role="radiogroup"
        aria-label="Atmosfer partikel"
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}
      >
        {ATMOSPHERES.map((item) => (
          <AtmosphereChip
            key={item.value}
            item={item}
            selected={item.value === value}
            onClick={() => onChange?.(item.value)}
          />
        ))}
      </Box>
      <Typography variant="caption" color="text.secondary" display="block" mt={1}>
        {hint || ATMOSPHERES.find((item) => item.value === value)?.hint}
      </Typography>
    </Box>
  );
}
