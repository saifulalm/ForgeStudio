import {
  Box,
  Chip,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import DeleteIcon from '@mui/icons-material/Delete';
import { ACTORS, CAMERAS, ENVIRONMENTS, MOODS, SKIES } from '../constants.js';

function Picker({ label, value, options, onChange }) {
  return (
    <FormControl size="small" fullWidth>
      <InputLabel>{label}</InputLabel>
      <Select label={label} value={value ?? ''} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}

export default function SceneEditor({ scene, index, total, onChange, onMove, onDelete }) {
  const patch = (values) => onChange({ ...scene, ...values });
  const toggleActor = (actor) => {
    const current = new Set(scene.actors ?? []);
    if (current.has(actor)) current.delete(actor);
    else current.add(actor);
    patch({ actors: [...current] });
  };

  return (
    <Paper variant="outlined" sx={{ p: 2, borderColor: 'rgba(255,255,255,0.08)' }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1.5}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: 2,
              display: 'grid',
              placeItems: 'center',
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              fontWeight: 800,
            }}
          >
            {index + 1}
          </Box>
          <Box>
            <Typography variant="subtitle2" fontWeight={700}>
              Scene {index + 1} dari {total}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {(Number(scene.duration) || 0).toFixed(1)} detik
            </Typography>
          </Box>
        </Stack>
        <Stack direction="row" spacing={0.5}>
          <Tooltip title="Naik">
            <span>
              <IconButton size="small" disabled={index === 0} onClick={() => onMove(index, -1)}>
                <ArrowUpwardIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Turun">
            <span>
              <IconButton size="small" disabled={index === total - 1} onClick={() => onMove(index, 1)}>
                <ArrowDownwardIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Hapus scene">
            <IconButton size="small" color="error" disabled={total <= 1} onClick={() => onDelete(index)}>
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      <Stack spacing={1.5}>
        <TextField
          label="Narasi"
          value={scene.narration ?? ''}
          onChange={(event) => patch({ narration: event.target.value })}
          multiline
          minRows={2}
          fullWidth
          size="small"
        />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <TextField
            label="Durasi (detik)"
            type="number"
            size="small"
            value={scene.duration ?? 5}
            onChange={(event) => patch({ duration: Math.max(0.5, Number(event.target.value) || 0.5) })}
            inputProps={{ step: 0.5, min: 0.5 }}
            sx={{ maxWidth: { sm: 160 } }}
          />
          <Picker label="Mood" value={scene.mood} options={MOODS} onChange={(value) => patch({ mood: value })} />
          <Picker label="Kamera" value={scene.camera} options={CAMERAS} onChange={(value) => patch({ camera: value })} />
        </Stack>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <Picker label="Langit" value={scene.background} options={SKIES} onChange={(value) => patch({ background: value })} />
          <Picker label="Lingkungan" value={scene.environment} options={ENVIRONMENTS} onChange={(value) => patch({ environment: value })} />
        </Stack>

        <Box>
          <Typography variant="caption" color="text.secondary" display="block" mb={1}>
            Aktor / properti
          </Typography>
          <Stack direction="row" flexWrap="wrap" useFlexGap spacing={0.75}>
            {ACTORS.map((actor) => {
              const active = (scene.actors ?? []).includes(actor.value);
              return (
                <Chip
                  key={actor.value}
                  label={actor.label}
                  size="small"
                  color={active ? 'primary' : 'default'}
                  variant={active ? 'filled' : 'outlined'}
                  onClick={() => toggleActor(actor.value)}
                />
              );
            })}
          </Stack>
        </Box>

        <TextField
          label="Kata kunci highlight (pisahkan koma)"
          value={(scene.highlightKeywords ?? []).join(', ')}
          onChange={(event) => patch({
            highlightKeywords: event.target.value.split(',').map((item) => item.trim()).filter(Boolean),
          })}
          size="small"
          fullWidth
          helperText="Kata ini akan diberi warna sesuai brand preset saat muncul di subtitle."
        />
      </Stack>
    </Paper>
  );
}
