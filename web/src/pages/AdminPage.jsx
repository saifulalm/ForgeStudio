import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  Link,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import KeyIcon from '@mui/icons-material/Key';
import RefreshIcon from '@mui/icons-material/Refresh';
import { api, errorMessage, formatBytes, formatDate } from '../api.js';
import { statusMeta } from '../constants.js';
import { useAuth } from '../AuthContext.jsx';

const emptyUser = { name: '', email: '', password: '', role: 'user', brandPresetId: '' };

function ColorField({ label, value, onChange }) {
  return (
    <TextField
      label={label}
      type="color"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      fullWidth
      size="small"
      sx={{ '& input': { height: 32, cursor: 'pointer' } }}
    />
  );
}

function PresetDetail({ preset, onCustomize, onMakeDefault }) {
  if (!preset) {
    return (
      <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'action.hover' }}>
        <Typography variant="body2" color="text.secondary">
          Belum ada brand preset. Buat dulu — preset terbaik akan jadi default dan dipakai user ini otomatis.
        </Typography>
      </Paper>
    );
  }
  const swatches = ['background', 'accent', 'text', 'secondary'];
  return (
    <Paper variant="outlined" sx={{ p: 1.5 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
        <Typography variant="subtitle2" noWrap>
          {preset.name}
          {preset.isDefault ? ' · Default' : ''}
        </Typography>
        <Stack direction="row" spacing={0.5}>
          {onMakeDefault && !preset.isDefault ? (
            <Button size="small" onClick={onMakeDefault}>
              Jadikan default
            </Button>
          ) : null}
          {onCustomize ? (
            <Button size="small" variant="outlined" onClick={onCustomize}>
              Sesuaikan
            </Button>
          ) : null}
        </Stack>
      </Stack>
      <Stack direction="row" spacing={1} mt={1}>
        {swatches.map((key) => (
          <Tooltip key={key} title={key}>
            <Box sx={{ width: 32, height: 20, borderRadius: 1, border: '1px solid', borderColor: 'divider', bgcolor: preset.palette?.[key] ?? 'transparent' }} />
          </Tooltip>
        ))}
      </Stack>
      <Typography variant="caption" color="text.secondary" display="block" mt={1}>
        Font: {preset.font || '-'} · Template: {preset.subtitleTemplate || '-'} · {preset.highlights?.categories?.length ?? 0} kategori highlight
      </Typography>
    </Paper>
  );
}

export default function AdminPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState(() => {
    const value = Number(searchParams.get('tab'));
    return Number.isInteger(value) && value >= 0 && value <= 7 ? value : 0;
  });

  useEffect(() => {
    const value = Number(searchParams.get('tab'));
    if (Number.isInteger(value) && value >= 0 && value <= 7) setTab(value);
  }, [searchParams]);

  const changeTab = (value) => {
    setTab(value);
    const next = new URLSearchParams(searchParams);
    next.set('tab', String(value));
    setSearchParams(next, { replace: true });
  };
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [logs, setLogs] = useState([]);
  const [system, setSystem] = useState(null);
  const [posts, setPosts] = useState([]);
  const [serverErrors, setServerErrors] = useState([]);
  const [brands, setBrands] = useState([]);
  const [brandFonts, setBrandFonts] = useState([]);
  const [presetEdit, setPresetEdit] = useState(null);
  const [userDialog, setUserDialog] = useState(null);
  const [resetUser, setResetUser] = useState(null);
  const [resetPassword, setResetPassword] = useState('');
  const [deleteUser, setDeleteUser] = useState(null);
  const [deleteProject, setDeleteProject] = useState(null);
  const [busy, setBusy] = useState('');

  const load = async () => {
    try {
      const [statsRes, usersRes, projectsRes, jobsRes, auditRes, systemRes, postsRes, errorsRes, brandsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
        api.get('/admin/projects'),
        api.get('/admin/jobs'),
        api.get('/admin/audit', { params: { limit: 120 } }),
        api.get('/admin/system'),
        api.get('/admin/posts'),
        api.get('/admin/errors', { params: { limit: 50 } }),
        api.get('/settings/brands'),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data.users ?? []);
      setProjects(projectsRes.data.projects ?? []);
      setJobs(jobsRes.data.jobs ?? []);
      setLogs(auditRes.data.logs ?? []);
      setSystem(systemRes.data);
      setPosts(postsRes.data.posts ?? []);
      setServerErrors(errorsRes.data.errors ?? []);
      setBrands(brandsRes.data.brands ?? []);
      if (brandsRes.data.fonts?.length) setBrandFonts(brandsRes.data.fonts);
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

  const clearErrors = async () => {
    try {
      await api.delete('/admin/errors');
      setServerErrors([]);
      setToast('Log error dibersihkan.');
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const saveUser = async () => {
    if (!userDialog) return;
    setBusy('user');
    try {
      if (userDialog.id) {
        await api.put(`/admin/users/${userDialog.id}`, userDialog);
        setToast('User diperbarui.');
      } else {
        await api.post('/admin/users', userDialog);
        setToast('User baru dibuat.');
      }
      setUserDialog(null);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const openNewUser = () => {
    const defaultPreset = brands.find((brand) => brand.isDefault) ?? brands[0];
    setUserDialog({ ...emptyUser, brandPresetId: defaultPreset?.id ?? '' });
  };

  const selectedPreset = brands.find((brand) => brand.id === userDialog?.brandPresetId) ?? null;

  const savePreset = async () => {
    if (!presetEdit) return;
    setBusy('preset');
    try {
      const { data } = await api.put(`/settings/brands/${presetEdit.id}`, presetEdit);
      setBrands(data.brands ?? []);
      if (data.fonts?.length) setBrandFonts(data.fonts);
      setPresetEdit(null);
      setToast('Brand preset diperbarui.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const makePresetDefault = async (id) => {
    try {
      const { data } = await api.post(`/settings/brands/${id}/default`);
      setBrands(data.brands ?? []);
      setToast('Preset dijadikan default untuk user baru.');
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const submitReset = async () => {
    if (!resetUser) return;
    setBusy('reset');
    try {
      await api.post(`/admin/users/${resetUser.id}/password`, { password: resetPassword });
      setResetUser(null);
      setResetPassword('');
      setToast('Password direset. Semua sesi user tersebut dikeluarkan.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const confirmDeleteUser = async () => {
    try {
      await api.delete(`/admin/users/${deleteUser.id}`);
      setDeleteUser(null);
      setToast('User dihapus.');
      await load();
    } catch (err) {
      setError(errorMessage(err));
      setDeleteUser(null);
    }
  };

  const confirmDeleteProject = async () => {
    try {
      await api.delete(`/admin/projects/${deleteProject.id}`);
      setDeleteProject(null);
      setToast('Proyek dihapus.');
      await load();
    } catch (err) {
      setError(errorMessage(err));
      setDeleteProject(null);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', py: 12 }}>
        <CircularProgress />
      </Box>
    );
  }

  const cards = [
    { label: 'Pengguna', value: stats?.users.total ?? 0, hint: `${stats?.users.admins ?? 0} admin · ${stats?.users.active ?? 0} aktif` },
    { label: 'Proyek', value: stats?.projects.total ?? 0, hint: `${stats?.projects.byStatus?.completed ?? 0} selesai` },
    { label: 'Render job', value: stats?.jobs.total ?? 0, hint: `${stats?.jobs.byStatus?.error ?? 0} gagal` },
    { label: 'Penyimpanan', value: formatBytes((stats?.storage.projectsBytes ?? 0) + (stats?.storage.dbBytes ?? 0)), hint: 'proyek + database' },
  ];

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
        <Box>
          <Typography variant="h4">Admin Panel</Typography>
          <Typography variant="body2" color="text.secondary">
            Kelola pengguna, proyek, render, dan audit aktivitas.
          </Typography>
        </Box>
        <Button startIcon={<RefreshIcon />} onClick={load}>
          Muat ulang
        </Button>
      </Stack>

      {error ? <Alert severity="error" sx={{ my: 2 }} onClose={() => setError('')}>{error}</Alert> : null}

      <Paper variant="outlined" sx={{ mt: 2, borderColor: 'rgba(255,255,255,0.08)' }}>
        <Tabs value={tab} onChange={(_, value) => changeTab(value)} variant="scrollable" scrollButtons="auto" sx={{ px: 1, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <Tab label="Ringkasan" />
          <Tab label={`Pengguna (${users.length})`} />
          <Tab label={`Proyek (${projects.length})`} />
          <Tab label="Render" />
          <Tab label="Audit" />
          <Tab label="Sistem" />
          <Tab label="Publikasi" />
          <Tab label="Error 500" />
        </Tabs>

        <Box sx={{ p: { xs: 2, md: 3 } }}>
          {tab === 0 && (
            <Stack spacing={3}>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2 }}>
                {cards.map((card) => (
                  <Paper key={card.label} variant="outlined" sx={{ p: 2.5, borderColor: 'rgba(255,255,255,0.08)' }}>
                    <Typography variant="caption" color="text.secondary" textTransform="uppercase" letterSpacing={1}>
                      {card.label}
                    </Typography>
                    <Typography variant="h4" mt={0.5}>
                      {card.value}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {card.hint}
                    </Typography>
                  </Paper>
                ))}
              </Box>

              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
                <Box>
                  <Typography variant="h6" gutterBottom>
                    Proyek terbaru
                  </Typography>
                  <Stack spacing={1}>
                    {(stats?.recentProjects ?? []).map((item) => {
                      const meta = statusMeta(item.status);
                      return (
                        <Paper key={item.id} variant="outlined" sx={{ p: 1.5, borderColor: 'rgba(255,255,255,0.08)' }}>
                          <Stack direction="row" justifyContent="space-between" spacing={1}>
                            <Box sx={{ minWidth: 0 }}>
                              <Typography variant="body2" fontWeight={600} noWrap>
                                {item.title}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {item.owner_email} · {formatDate(item.created_at)}
                              </Typography>
                            </Box>
                            <Chip size="small" label={meta.label} color={meta.color} />
                          </Stack>
                        </Paper>
                      );
                    })}
                  </Stack>
                </Box>
                <Box>
                  <Typography variant="h6" gutterBottom>
                    Aktivitas terakhir
                  </Typography>
                  <Stack spacing={1}>
                    {(stats?.recent ?? []).map((item) => (
                      <Stack key={item.id} direction="row" spacing={1.5} alignItems="center">
                        <Chip size="small" variant="outlined" label={item.action} />
                        <Typography variant="caption" color="text.secondary" noWrap sx={{ flex: 1 }}>
                          {item.actor_email}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatDate(item.created_at)}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                </Box>
              </Box>
            </Stack>
          )}

          {tab === 1 && (
            <Box>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                alignItems={{ xs: 'stretch', sm: 'center' }}
                justifyContent="space-between"
                spacing={1.5}
                mb={2}
              >
                <Box>
                  <Typography variant="h6">Daftar Pengguna</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Kelola akun yang boleh masuk, role admin atau kreator, dan brand preset-nya.
                  </Typography>
                </Box>
                <Button variant="contained" startIcon={<AddIcon />} onClick={openNewUser}>
                  Tambah user
                </Button>
              </Stack>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Nama</TableCell>
                      <TableCell>Email</TableCell>
                      <TableCell>Role</TableCell>
                      <TableCell>Brand preset</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Proyek</TableCell>
                      <TableCell>Login terakhir</TableCell>
                      <TableCell align="right">Aksi</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {users.map((item) => (
                      <TableRow key={item.id} hover>
                        <TableCell>{item.name}</TableCell>
                        <TableCell>{item.email}</TableCell>
                        <TableCell>
                          <Chip size="small" label={item.role} color={item.role === 'admin' ? 'primary' : 'default'} variant={item.role === 'admin' ? 'filled' : 'outlined'} />
                        </TableCell>
                        <TableCell>
                          <Chip size="small" label={item.brandPresetName || 'Default'} variant="outlined" />
                        </TableCell>
                        <TableCell>
                          <Chip size="small" label={item.status} color={item.status === 'active' ? 'success' : 'error'} variant="outlined" />
                        </TableCell>
                        <TableCell>{item.projectCount}</TableCell>
                        <TableCell>{formatDate(item.lastLoginAt)}</TableCell>
                        <TableCell align="right">
                          <Tooltip title="Edit">
                            <IconButton size="small" onClick={() => setUserDialog({ ...item })}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Reset password">
                            <IconButton size="small" onClick={() => { setResetUser(item); setResetPassword(''); }}>
                              <KeyIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Hapus">
                            <span>
                              <IconButton size="small" color="error" disabled={item.id === user.id} onClick={() => setDeleteUser(item)}>
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}

          {tab === 2 && (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Judul</TableCell>
                    <TableCell>Pemilik</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Scene</TableCell>
                    <TableCell>Dibuat</TableCell>
                    <TableCell align="right">Aksi</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {projects.map((item) => {
                    const meta = statusMeta(item.status);
                    return (
                      <TableRow key={item.id} hover>
                        <TableCell>{item.title}</TableCell>
                        <TableCell>{item.ownerEmail}</TableCell>
                        <TableCell>
                          <Chip size="small" label={meta.label} color={meta.color} />
                        </TableCell>
                        <TableCell>{item.storyboard?.scenes?.length ?? 0}</TableCell>
                        <TableCell>{formatDate(item.createdAt)}</TableCell>
                        <TableCell align="right">
                          <IconButton size="small" color="error" onClick={() => setDeleteProject(item)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {tab === 3 && (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Proyek</TableCell>
                    <TableCell>Pemilik</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Progress</TableCell>
                    <TableCell>Pesan</TableCell>
                    <TableCell>Waktu</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {jobs.map((job) => (
                    <TableRow key={job.id} hover>
                      <TableCell>{job.title}</TableCell>
                      <TableCell>{job.ownerEmail}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={job.status}
                          color={job.status === 'done' ? 'success' : job.status === 'error' ? 'error' : 'default'}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>{Math.round(job.progress ?? 0)}%</TableCell>
                      <TableCell sx={{ maxWidth: 320 }}>
                        <Typography variant="caption" color="text.secondary" noWrap display="block">
                          {job.message ?? '—'}
                        </Typography>
                      </TableCell>
                      <TableCell>{formatDate(job.createdAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {tab === 4 && (
            <TableContainer sx={{ maxHeight: 560 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell>Waktu</TableCell>
                    <TableCell>Aktor</TableCell>
                    <TableCell>Aksi</TableCell>
                    <TableCell>Target</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id} hover>
                      <TableCell>{formatDate(log.createdAt)}</TableCell>
                      <TableCell>{log.actorEmail}</TableCell>
                      <TableCell>
                        <Chip size="small" variant="outlined" label={log.action} />
                      </TableCell>
                      <TableCell sx={{ maxWidth: 280 }}>
                        <Typography variant="caption" noWrap display="block">
                          {log.target || '—'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {tab === 5 && system ? (
            <Stack spacing={1.5} maxWidth={640}>
              {Object.entries(system).map(([key, value]) => (
                <Stack key={key} direction="row" justifyContent="space-between" spacing={2} sx={{ borderBottom: '1px solid rgba(255,255,255,0.06)', pb: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    {key}
                  </Typography>
                  <Typography variant="body2" sx={{ wordBreak: 'break-all', textAlign: 'right' }}>
                    {typeof value === 'number' && key.endsWith('Bytes') ? formatBytes(value) : String(value)}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          ) : null}

          {tab === 6 && (
            <TableContainer>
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
                        <Typography variant="body2" noWrap sx={{ maxWidth: 240 }}>
                          {post.projectTitle ?? post.projectId}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {post.userEmail}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip size="small" variant="outlined" label={post.platform} />
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={post.status}
                          color={post.status === 'published' ? 'success' : post.status === 'failed' ? 'error' : 'default'}
                        />
                      </TableCell>
                      <TableCell sx={{ maxWidth: 360 }}>
                        {post.remoteUrl ? (
                          <Link href={post.remoteUrl} target="_blank" rel="noreferrer" variant="caption">
                            {post.remoteUrl}
                          </Link>
                        ) : (
                          <Typography variant="caption" color="error" noWrap display="block">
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

          {tab === 7 && (
            <Box>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="body2" color="text.secondary">
                  Error 5xx yang dicatat server beserta rute dan user pelakunya.
                </Typography>
                <Button size="small" color="error" onClick={clearErrors} disabled={!serverErrors.length}>
                  Bersihkan log
                </Button>
              </Stack>
              <TableContainer sx={{ maxHeight: 560 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell>Waktu</TableCell>
                      <TableCell>Rute</TableCell>
                      <TableCell>User</TableCell>
                      <TableCell>Pesan</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {serverErrors.map((item) => (
                      <TableRow key={item.id} hover>
                        <TableCell>{formatDate(item.createdAt)}</TableCell>
                        <TableCell>
                          <Typography variant="caption">
                            {item.method} {item.path}
                          </Typography>
                        </TableCell>
                        <TableCell>{item.actorEmail ?? '—'}</TableCell>
                        <TableCell sx={{ maxWidth: 420 }}>
                          <Typography variant="caption" color="error" display="block">
                            {item.message}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" noWrap display="block">
                            {item.stack ?? ''}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}
        </Box>
      </Paper>

      <Dialog open={Boolean(userDialog)} onClose={() => setUserDialog(null)} maxWidth="sm" fullWidth>
        <DialogTitle>{userDialog?.id ? 'Edit user' : 'Tambah user'}</DialogTitle>
        <DialogContent>
          {userDialog ? (
            <Stack spacing={2} mt={1}>
              <Typography variant="overline" color="text.secondary">
                Detail akun
              </Typography>
              <TextField
                label="Nama"
                value={userDialog.name}
                onChange={(event) => setUserDialog({ ...userDialog, name: event.target.value })}
                helperText="Nama yang tampil di header dan audit log. Kosong = pakai bagian depan email."
                fullWidth
              />
              <TextField
                label="Email"
                type="email"
                value={userDialog.email}
                onChange={(event) => setUserDialog({ ...userDialog, email: event.target.value })}
                helperText="Email ini yang dipakai untuk login."
                fullWidth
                disabled={Boolean(userDialog.id)}
              />
              {!userDialog.id ? (
                <TextField
                  label="Password awal"
                  type="password"
                  value={userDialog.password}
                  onChange={(event) => setUserDialog({ ...userDialog, password: event.target.value })}
                  helperText="Minimal 8 karakter. Berikan ke user, lalu minta ganti di Pengaturan › Profil."
                  fullWidth
                />
              ) : null}
              <Stack direction="row" spacing={2}>
                <FormControl fullWidth>
                  <InputLabel>Role</InputLabel>
                  <Select label="Role" value={userDialog.role} onChange={(event) => setUserDialog({ ...userDialog, role: event.target.value })}>
                    <MenuItem value="user">User — hanya proyek sendiri</MenuItem>
                    <MenuItem value="admin">Admin — akses panel admin</MenuItem>
                  </Select>
                </FormControl>
                {userDialog.id ? (
                  <FormControl fullWidth>
                    <InputLabel>Status</InputLabel>
                    <Select label="Status" value={userDialog.status} onChange={(event) => setUserDialog({ ...userDialog, status: event.target.value })}>
                      <MenuItem value="active">Aktif</MenuItem>
                      <MenuItem value="disabled">Nonaktif</MenuItem>
                    </Select>
                  </FormControl>
                ) : null}
              </Stack>
              <Typography variant="overline" color="text.secondary" sx={{ pt: 1 }}>
                Brand preset
              </Typography>
              <FormControl fullWidth>
                <InputLabel>Brand preset</InputLabel>
                <Select
                  label="Brand preset"
                  value={userDialog.brandPresetId}
                  onChange={(event) => setUserDialog({ ...userDialog, brandPresetId: event.target.value })}
                >
                  <MenuItem value="">
                    <em>Tanpa preset (pakai default)</em>
                  </MenuItem>
                  {brands.map((brand) => (
                    <MenuItem key={brand.id} value={brand.id}>
                      {brand.name}
                      {brand.isDefault ? ' · Default' : ''}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Typography variant="caption" color="text.secondary">
                Preset ini otomatis dipakai setiap user ini membuat proyek baru, dan tetap bisa diganti per proyek.
              </Typography>
              <PresetDetail
                preset={selectedPreset}
                onCustomize={() => setPresetEdit(JSON.parse(JSON.stringify(selectedPreset)))}
                onMakeDefault={selectedPreset ? () => makePresetDefault(selectedPreset.id) : undefined}
              />
            </Stack>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setUserDialog(null)}>Batal</Button>
          <Button variant="contained" onClick={saveUser} disabled={busy === 'user'}>
            Simpan
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(presetEdit)} onClose={() => setPresetEdit(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Sesuaikan brand preset</DialogTitle>
        <DialogContent>
          {presetEdit ? (
            <Stack spacing={2} mt={1}>
              <TextField label="Nama preset" value={presetEdit.name ?? ''} onChange={(event) => setPresetEdit({ ...presetEdit, name: event.target.value })} fullWidth />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                {['background', 'accent', 'text', 'secondary'].map((key) => (
                  <ColorField
                    key={key}
                    label={key}
                    value={presetEdit.palette?.[key] ?? '#000000'}
                    onChange={(value) => setPresetEdit({ ...presetEdit, palette: { ...presetEdit.palette, [key]: value } })}
                  />
                ))}
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <FormControl fullWidth>
                  <InputLabel>Font subtitle</InputLabel>
                  <Select label="Font subtitle" value={presetEdit.font ?? ''} onChange={(event) => setPresetEdit({ ...presetEdit, font: event.target.value })}>
                    {brandFonts.map((font) => (
                      <MenuItem key={font} value={font}>
                        {font}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  label="Template subtitle"
                  value={presetEdit.subtitleTemplate ?? ''}
                  onChange={(event) => setPresetEdit({ ...presetEdit, subtitleTemplate: event.target.value })}
                  helperText="Contoh: {highlight} — pakai {highlight} untuk kata kunci."
                  fullWidth
                />
              </Stack>
              <Box sx={{ p: 2, borderRadius: 2, bgcolor: presetEdit.palette?.background ?? '#000', border: '1px solid', borderColor: 'divider' }}>
                <Typography variant="caption" sx={{ color: presetEdit.palette?.accent ?? '#fff', fontFamily: presetEdit.font, letterSpacing: 1 }}>
                  {presetEdit.name || 'Pratinjau preset'}
                </Typography>
                <Typography variant="h6" sx={{ color: presetEdit.palette?.text ?? '#fff', fontFamily: presetEdit.font }}>
                  {(presetEdit.subtitleTemplate || '{highlight}').replace('{highlight}', 'Cahaya di ujung lorong')}
                </Typography>
              </Box>
              <Typography variant="caption" color="text.secondary">
                Perubahan tersimpan ke preset ini dan langsung dipakai semua proyek yang memakainya.
              </Typography>
            </Stack>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setPresetEdit(null)}>Batal</Button>
          <Button variant="contained" onClick={savePreset} disabled={busy === 'preset'}>
            Simpan preset
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(resetUser)} onClose={() => setResetUser(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Reset password</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Password baru untuk {resetUser?.email}. Semua sesi aktif user ini akan keluar.
          </Typography>
          <TextField
            label="Password baru"
            type="password"
            value={resetPassword}
            onChange={(event) => setResetPassword(event.target.value)}
            helperText="Minimal 8 karakter"
            fullWidth
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setResetUser(null)}>Batal</Button>
          <Button variant="contained" onClick={submitReset} disabled={resetPassword.length < 8 || busy === 'reset'}>
            Reset
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(deleteUser)} onClose={() => setDeleteUser(null)}>
        <DialogTitle>Hapus user?</DialogTitle>
        <DialogContent>
          <Typography>
            {deleteUser?.email} beserta {deleteUser?.projectCount ?? 0} proyek dan semua file render-nya akan dihapus permanen.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteUser(null)}>Batal</Button>
          <Button color="error" variant="contained" onClick={confirmDeleteUser}>
            Hapus
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(deleteProject)} onClose={() => setDeleteProject(null)}>
        <DialogTitle>Hapus proyek?</DialogTitle>
        <DialogContent>
          <Typography>“{deleteProject?.title}” akan dihapus dari semua pengguna.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteProject(null)}>Batal</Button>
          <Button color="error" variant="contained" onClick={confirmDeleteProject}>
            Hapus
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={Boolean(toast)} autoHideDuration={3000} onClose={() => setToast('')} message={toast} />
    </Box>
  );
}
