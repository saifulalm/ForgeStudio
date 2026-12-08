import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  IconButton,
  Link,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import SendIcon from '@mui/icons-material/Send';
import { Link as RouterLink } from 'react-router-dom';
import { api, errorMessage, formatDate } from '../api.js';

const STATUS_COLOR = { published: 'success', failed: 'error', queued: 'warning' };

export default function PublishPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/social/posts');
      setPosts(data.posts ?? []);
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
        <Box>
          <Typography variant="h4">Publikasi</Typography>
          <Typography variant="body2" color="text.secondary">
            Riwayat kiriman ke media sosial dari proyek Anda.
          </Typography>
        </Box>
        <Tooltip title="Muat ulang">
          <IconButton onClick={load}>
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      </Stack>

      {error ? <Alert severity="error" sx={{ my: 2 }}>{error}</Alert> : null}

      {loading ? (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 10 }}>
          <CircularProgress />
        </Box>
      ) : posts.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 4, borderRadius: 3, textAlign: 'center' }}>
          <SendIcon sx={{ fontSize: 36, color: 'text.secondary', mb: 1 }} />
          <Typography variant="h6">Belum ada publikasi</Typography>
          <Typography variant="body2" color="text.secondary">
            Buka proyek yang sudah dirender, lalu klik Publikasi.
          </Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3, mt: 2 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Proyek</TableCell>
                <TableCell>Platform</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Hasil</TableCell>
                <TableCell>Waktu</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {posts.map((post) => (
                <TableRow key={post.id} hover>
                  <TableCell>
                    <Link component={RouterLink} to={`/projects/${post.projectId}`} underline="hover">
                      {post.projectTitle ?? post.projectId}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Chip size="small" variant="outlined" label={post.platform} />
                  </TableCell>
                  <TableCell>
                    <Chip size="small" label={post.status} color={STATUS_COLOR[post.status] ?? 'default'} />
                  </TableCell>
                  <TableCell sx={{ maxWidth: 380 }}>
                    {post.remoteUrl ? (
                      <Link href={post.remoteUrl} target="_blank" rel="noreferrer" variant="caption">
                        {post.remoteUrl}
                      </Link>
                    ) : (
                      <Typography variant="caption" color={post.status === 'failed' ? 'error' : 'text.secondary'}>
                        {post.error ?? '—'}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>{formatDate(post.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}
