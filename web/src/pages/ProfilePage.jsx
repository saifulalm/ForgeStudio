import { useState } from 'react';
import { Alert, Box, Button, Chip, Paper, Snackbar, Stack, TextField, Typography } from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import LockResetIcon from '@mui/icons-material/LockReset';
import { api, errorMessage, formatDate } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

export default function ProfilePage() {
  const { user, refresh } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState('');

  const saveName = async () => {
    setBusy('name');
    try {
      await api.patch('/auth/profile', { name });
      await refresh();
      setToast('Nama diperbarui.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const savePassword = async () => {
    setBusy('password');
    try {
      await api.post('/auth/password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      setToast('Password diganti. Sesi lain otomatis keluar.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
    }
  };

  return (
    <Box maxWidth={680}>
      <Typography variant="h4" gutterBottom>
        Profil
      </Typography>
      <Stack direction="row" spacing={1} mb={3}>
        <Chip size="small" label={user?.role === 'admin' ? 'Admin' : 'Kreator'} color={user?.role === 'admin' ? 'primary' : 'default'} />
        <Chip size="small" variant="outlined" label={user?.email} />
        <Chip size="small" variant="outlined" label={`Dibuat ${formatDate(user?.createdAt)}`} />
      </Stack>

      {error ? <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert> : null}

      <Paper variant="outlined" sx={{ p: 3, mb: 3, borderColor: 'rgba(255,255,255,0.08)' }}>
        <Typography variant="h6" gutterBottom>
          Nama tampilan
        </Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField value={name} onChange={(event) => setName(event.target.value)} fullWidth />
          <Button variant="contained" startIcon={<SaveIcon />} onClick={saveName} disabled={busy === 'name' || !name.trim()}>
            Simpan
          </Button>
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: 3, borderColor: 'rgba(255,255,255,0.08)' }}>
        <Typography variant="h6" gutterBottom>
          Ganti password
        </Typography>
        <Stack spacing={2}>
          <TextField
            label="Password saat ini"
            type="password"
            value={passwords.currentPassword}
            onChange={(event) => setPasswords({ ...passwords, currentPassword: event.target.value })}
            fullWidth
          />
          <TextField
            label="Password baru"
            type="password"
            value={passwords.newPassword}
            onChange={(event) => setPasswords({ ...passwords, newPassword: event.target.value })}
            helperText="Minimal 8 karakter"
            fullWidth
          />
          <Button
            variant="contained"
            startIcon={<LockResetIcon />}
            onClick={savePassword}
            disabled={busy === 'password' || passwords.newPassword.length < 8 || !passwords.currentPassword}
            sx={{ alignSelf: 'flex-start' }}
          >
            Ganti password
          </Button>
        </Stack>
      </Paper>

      <Snackbar open={Boolean(toast)} autoHideDuration={3000} onClose={() => setToast('')} message={toast} />
    </Box>
  );
}
