import { useEffect, useState } from 'react';
import { Alert, Box, Button, Paper, Stack, TextField, Typography, Link } from '@mui/material';
import MovieFilterIcon from '@mui/icons-material/MovieFilter';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { errorMessage } from '../api.js';

export default function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) navigate('/', { replace: true });
  }, [user, navigate]);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password);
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
        background: 'radial-gradient(circle at 20% 20%, rgba(228,87,46,0.18), transparent 45%), radial-gradient(circle at 80% 70%, rgba(76,201,240,0.12), transparent 50%), #080e18',
      }}
    >
      <Paper elevation={0} sx={{ p: { xs: 3, sm: 5 }, width: '100%', maxWidth: 440, border: '1px solid rgba(255,255,255,0.08)' }}>
        <Stack spacing={3} component="form" onSubmit={submit}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <MovieFilterIcon color="primary" sx={{ fontSize: 34 }} />
            <Box>
              <Typography variant="h5">StoryForge Studio</Typography>
              <Typography variant="caption" color="text.secondary">
                Masuk untuk mengelola proyek video vertikal.
              </Typography>
            </Box>
          </Box>
          {error ? <Alert severity="error">{error}</Alert> : null}
          <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required fullWidth autoFocus />
          <TextField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required fullWidth />
          <Button type="submit" variant="contained" size="large" disabled={busy}>
            {busy ? 'Memproses…' : 'Masuk'}
          </Button>
          <Typography variant="body2" color="text.secondary" textAlign="center">
            Belum punya akun?{' '}
            <Link component={RouterLink} to="/register" fontWeight={700}>
              Daftar
            </Link>
          </Typography>
        </Stack>
      </Paper>
    </Box>
  );
}
