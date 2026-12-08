import { useState } from 'react';
import { Alert, Box, Button, Paper, Stack, TextField, Typography, Link } from '@mui/material';
import MovieFilterIcon from '@mui/icons-material/MovieFilter';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { errorMessage } from '../api.js';

export default function RegisterPage() {
  const { register, general } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await register(form);
      navigate('/', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        px: 2,
        background: 'radial-gradient(circle at 20% 20%, rgba(228,87,46,0.18), transparent 45%), #080e18',
      }}
    >
      <Paper elevation={0} sx={{ p: { xs: 3, sm: 5 }, width: '100%', maxWidth: 440, border: '1px solid rgba(255,255,255,0.08)' }}>
        <Stack spacing={3} component="form" onSubmit={submit}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <MovieFilterIcon color="primary" sx={{ fontSize: 34 }} />
            <Box>
              <Typography variant="h5">Buat akun</Typography>
              <Typography variant="caption" color="text.secondary">
                {general.appName ?? 'StoryForge Studio'}
              </Typography>
            </Box>
          </Box>
          {general.allowRegistration === false ? (
            <Alert severity="warning">Pendaftaran sedang ditutup. Minta admin membuatkan akun.</Alert>
          ) : null}
          {error ? <Alert severity="error">{error}</Alert> : null}
          <TextField label="Nama" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} fullWidth required />
          <TextField label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} fullWidth required />
          <TextField
            label="Password"
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            helperText="Minimal 8 karakter"
            fullWidth
            required
          />
          <Button type="submit" variant="contained" size="large" disabled={busy || general.allowRegistration === false}>
            {busy ? 'Membuat…' : 'Daftar'}
          </Button>
          <Typography variant="body2" color="text.secondary" textAlign="center">
            Sudah punya akun?{' '}
            <Link component={RouterLink} to="/login" fontWeight={700}>
              Masuk
            </Link>
          </Typography>
        </Stack>
      </Paper>
    </Box>
  );
}
