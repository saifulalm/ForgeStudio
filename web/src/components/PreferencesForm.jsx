import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Stack,
  Switch,
  TextField,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import { useAuth } from '../AuthContext.jsx';
import { api, errorMessage } from '../api.js';

const EMPTY = {
  defaultMode: 'topic',
  defaultVoice: 'id-ID-ArdiNeural',
  captionSuffix: '',
  autosave: true,
  reduceMotion: false,
};

export default function PreferencesForm() {
  const { user, refresh } = useAuth();
  const [values, setValues] = useState({ ...EMPTY, ...(user?.preferences ?? {}) });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    setValues({ ...EMPTY, ...(user?.preferences ?? {}) });
  }, [user]);

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await api.patch('/auth/preferences', values);
      if (refresh) await refresh();
      setToast('Preferensi disimpan.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3, maxWidth: 720 }}>
      <Stack spacing={2.5}>
        {error ? <Alert severity="error">{error}</Alert> : null}
        <FormControl fullWidth>
          <InputLabel>Mode awal proyek</InputLabel>
          <Select
            label="Mode awal proyek"
            value={values.defaultMode}
            onChange={(event) => setValues({ ...values, defaultMode: event.target.value })}
          >
            <MenuItem value="script">Naskah sendiri</MenuItem>
            <MenuItem value="topic">Topik + AI</MenuItem>
          </Select>
        </FormControl>
        <TextField
          label="Voice TTS default"
          value={values.defaultVoice}
          onChange={(event) => setValues({ ...values, defaultVoice: event.target.value })}
          helperText="Contoh: id-ID-ArdiNeural atau id-ID-GadisNeural."
          fullWidth
        />
        <TextField
          label="Tambahan caption"
          value={values.captionSuffix}
          onChange={(event) => setValues({ ...values, captionSuffix: event.target.value })}
          helperText="Ditempel di akhir caption saat publikasi sosial."
          fullWidth
        />
        <FormControlLabel
          control={<Switch checked={Boolean(values.autosave)} onChange={(event) => setValues({ ...values, autosave: event.target.checked })} />}
          label="Simpan storyboard otomatis saat berpindah scene"
        />
        <FormControlLabel
          control={<Switch checked={Boolean(values.reduceMotion)} onChange={(event) => setValues({ ...values, reduceMotion: event.target.checked })} />}
          label="Kurangi animasi antarmuka"
        />
        <Button variant="contained" startIcon={<SaveIcon />} onClick={save} disabled={saving} sx={{ alignSelf: 'flex-start' }}>
          Simpan preferensi
        </Button>
      </Stack>
      <Snackbar open={Boolean(toast)} autoHideDuration={3000} onClose={() => setToast('')} message={toast} />
    </Paper>
  );
}
