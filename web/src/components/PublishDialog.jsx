import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import { api, errorMessage } from '../api.js';

const STATUS_COLOR = { published: 'success', failed: 'error', queued: 'warning' };

export default function PublishDialog({ open, onClose, project }) {
  const [platforms, setPlatforms] = useState([]);
  const [selected, setSelected] = useState([]);
  const [caption, setCaption] = useState('');
  const [loading, setLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState([]);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (!open || !project) return;
    setError('');
    setResults([]);
    setCaption(project.title ?? '');
    setLoading(true);
    Promise.all([api.get('/social/platforms'), api.get('/social/posts', { params: { projectId: project.id } })])
      .then(([platformsRes, postsRes]) => {
        const list = platformsRes.data.platforms ?? [];
        setPlatforms(list);
        setSelected(list.filter((item) => item.accounts.length).map((item) => item.key));
        setHistory(postsRes.data.posts ?? []);
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [open, project]);

  const toggle = (key) => {
    setSelected((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));
  };

  const publish = async () => {
    setPublishing(true);
    setError('');
    try {
      const response = await api.post('/social/publish', {
        projectId: project.id,
        platforms: selected,
        caption,
      });
      setResults(response.data.posts ?? []);
      setHistory((current) => [...(response.data.posts ?? []), ...current]);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPublishing(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Publikasi ke media sosial</DialogTitle>
      <DialogContent dividers>
        {loading ? (
          <Box sx={{ display: 'grid', placeItems: 'center', py: 4 }}>
            <CircularProgress size={28} />
          </Box>
        ) : (
          <Stack spacing={2}>
            {error ? <Alert severity="error">{error}</Alert> : null}
            <Typography variant="body2" color="text.secondary">
              Video: {project?.outputUrl ? 'siap' : 'belum dirender'}
            </Typography>
            <Stack spacing={1}>
              {platforms.map((item) => (
                <Stack key={item.key} direction="row" alignItems="center" justifyContent="space-between">
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={selected.includes(item.key)}
                        onChange={() => toggle(item.key)}
                        disabled={!item.accounts.length}
                      />
                    }
                    label={
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: item.color }} />
                        <Typography>{item.label}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {item.accounts.length ? item.accounts.map((account) => account.label).join(', ') : 'belum terhubung'}
                        </Typography>
                      </Stack>
                    }
                  />
                </Stack>
              ))}
            </Stack>
            <TextField
              label="Caption"
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              multiline
              minRows={3}
              fullWidth
            />
            {results.length ? (
              <Stack spacing={1}>
                {results.map((post) => (
                  <Alert key={post.id} severity={post.status === 'published' ? 'success' : 'error'}>
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                      <Chip size="small" label={post.platform} color={STATUS_COLOR[post.status] ?? 'default'} />
                      <Typography variant="body2">
                        {post.status === 'published'
                          ? 'Berhasil dipublikasikan'
                          : post.error || 'Gagal'}
                      </Typography>
                      {post.remoteUrl ? (
                        <Link href={post.remoteUrl} target="_blank" rel="noreferrer">
                          Buka
                        </Link>
                      ) : null}
                    </Stack>
                  </Alert>
                ))}
              </Stack>
            ) : null}
            {history.length ? (
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Riwayat publikasi
                </Typography>
                <Stack spacing={0.5}>
                  {history.slice(0, 5).map((post) => (
                    <Stack key={post.id} direction="row" spacing={1} alignItems="center">
                      <Chip size="small" label={post.platform} variant="outlined" />
                      <Chip size="small" label={post.status} color={STATUS_COLOR[post.status] ?? 'default'} />
                      <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 260 }}>
                        {post.error || post.remoteUrl || post.caption}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </Box>
            ) : null}
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Tutup</Button>
        <Button
          variant="contained"
          startIcon={<SendIcon />}
          onClick={publish}
          disabled={publishing || !selected.length}
        >
          {publishing ? 'Mengirim…' : 'Publikasikan'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
