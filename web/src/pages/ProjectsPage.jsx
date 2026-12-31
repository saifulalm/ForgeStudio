import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Snackbar,
  Stack,
  Switch,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { useNavigate } from 'react-router-dom';
import { api, errorMessage, formatDate } from '../api.js';
import { statusMeta, DURATION_MIN, DURATION_MAX, DURATION_PRESETS, filterLabel, clampDuration, formatSeconds } from '../constants.js';
import FilterPicker from '../components/FilterPicker.jsx';
import LookPicker, { lookById } from '../components/LookPicker.jsx';
import AtmospherePicker from '../components/AtmospherePicker.jsx';
import { useAuth } from '../AuthContext.jsx';

const emptyForm = { mode: 'topic', title: '', topic: '', script: '', duration: 60, filter: 'cinematic', look: 'none', atmosphere: 'none', brandPresetId: '' };

function defaultPresetId(list, user) {
  const mine = user?.brandPresetId && list.find((brand) => brand.id === user.brandPresetId);
  return (mine ?? list.find((brand) => brand.isDefault) ?? list[0])?.id ?? '';
}

export default function ProjectsPage() {
  const { user, brands } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...emptyForm, brandPresetId: defaultPresetId(brands, user) });
  const openCreate = () => {
    setForm({ ...emptyForm, brandPresetId: defaultPresetId(brands, user) });
    setOpen(true);
  };
  const [creating, setCreating] = useState(false);
  const [allUsers, setAllUsers] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState('');

  const load = async (all = allUsers) => {
    setLoading(true);
    try {
      const { data } = await api.get('/projects', { params: all ? { all: 1 } : {} });
      setProjects(data.projects ?? []);
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(allUsers);
  }, [allUsers]);

  useEffect(() => {
    if (!form.brandPresetId && brands[0]?.id) setForm((prev) => ({ ...prev, brandPresetId: brands[0].id }));
  }, [brands]);

  const valid = useMemo(() => {
    if (form.mode === 'topic') return form.topic.trim().length > 3;
    return form.script.trim().length > 20;
  }, [form]);

  const create = async () => {
    setCreating(true);
    try {
      const { data } = await api.post('/projects', { ...form, duration: clampDuration(form.duration) });
      setOpen(false);
      setForm({ ...emptyForm, brandPresetId: defaultPresetId(brands, user) });
      navigate(`/projects/${data.project.id}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/projects/${deleteTarget.id}`);
      setDeleteTarget(null);
      setToast('Proyek dihapus.');
      load();
    } catch (err) {
      setError(errorMessage(err));
      setDeleteTarget(null);
    }
  };

  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} mb={3}>
        <Box>
          <Typography variant="h4">Proyek</Typography>
          <Typography variant="body2" color="text.secondary">
            Storyboard, narasi, dan render video vertikal 1080×1920.
          </Typography>
        </Box>
        <Stack direction="row" spacing={2} alignItems="center">
          {user?.role === 'admin' ? (
            <FormControlLabel
              control={<Switch checked={allUsers} onChange={(e) => setAllUsers(e.target.checked)} size="small" />}
              label={<Typography variant="body2">Semua pengguna</Typography>}
            />
          ) : null}
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            Proyek baru
          </Button>
        </Stack>
      </Stack>

      {error ? <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert> : null}

      {loading ? (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 10 }}>
          <CircularProgress />
        </Box>
      ) : projects.length === 0 ? (
        <Card variant="outlined" sx={{ p: 6, textAlign: 'center', borderStyle: 'dashed' }}>
          <Typography variant="h6" gutterBottom>
            Belum ada proyek
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            Mulai dari topik dengan AI atau tempel naskah yang sudah kamu tulis.
          </Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            Buat proyek pertama
          </Button>
        </Card>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' }, gap: 2.5 }}>
          {projects.map((project) => {
            const meta = statusMeta(project.status);
            return (
              <Box key={project.id}>
                <Card variant="outlined" sx={{ height: '100%', display: 'flex', flexDirection: 'column', '&:hover': { borderColor: 'primary.main' } }}>
                  <CardContent sx={{ flex: 1 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="start" spacing={1} mb={1.5}>
                      <Typography variant="h6" sx={{ lineHeight: 1.3 }}>
                        {project.title}
                      </Typography>
                      <Chip size="small" label={meta.label} color={meta.color} />
                    </Stack>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {project.storyboard?.summary || (project.mode === 'script' ? 'Dari naskah sendiri' : project.topic)}
                    </Typography>
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                      <Chip size="small" variant="outlined" label={`${project.sceneCount ?? project.storyboard?.scenes?.length ?? 0} scene`} />
                      <Chip size="small" variant="outlined" label={`${project.storyboardSeconds || Math.round(project.duration)} detik`} />
                      <Chip size="small" variant="outlined" label={filterLabel(project.filter)} />
                      {project.look && project.look !== 'none' ? (
                        <Chip size="small" variant="outlined" label={lookById(project.look).label} />
                      ) : null}
                      <Chip size="small" variant="outlined" label={project.mode === 'script' ? 'Naskah' : 'AI'} />
                    </Stack>
                    <Typography variant="caption" color="text.secondary" display="block" mt={2}>
                      {project.ownerEmail && project.ownerEmail !== user?.email ? `${project.ownerEmail} · ` : ''}
                      Diperbarui {formatDate(project.updatedAt)}
                    </Typography>
                    {project.error ? (
                      <Typography variant="caption" color="error" display="block" mt={1}>
                        {project.error}
                      </Typography>
                    ) : null}
                  </CardContent>
                  <CardActions sx={{ px: 2, pb: 2, pt: 0, justifyContent: 'space-between' }}>
                    <Button size="small" startIcon={<OpenInNewIcon />} onClick={() => navigate(`/projects/${project.id}`)}>
                      Buka editor
                    </Button>
                    <Button size="small" color="error" startIcon={<DeleteIcon />} onClick={() => setDeleteTarget(project)}>
                      Hapus
                    </Button>
                  </CardActions>
                </Card>
              </Box>
            );
          })}
        </Box>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth fullScreen={isMobile}>
        <DialogTitle>Proyek baru</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} mt={1}>
            <RadioGroup
              row
              value={form.mode}
              onChange={(e) => setForm({ ...form, mode: e.target.value })}
            >
              <FormControlLabel value="topic" control={<Radio />} label="Dari topik (AI)" />
              <FormControlLabel value="script" control={<Radio />} label="Naskah sendiri" />
            </RadioGroup>

            <TextField label="Judul" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} fullWidth />

            {form.mode === 'topic' ? (
              <TextField
                label="Topik cerita"
                placeholder="Contoh: seorang anak yang tersesat di hutan saat maghrib"
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                multiline
                minRows={3}
                fullWidth
              />
            ) : (
              <TextField
                label="Naskah"
                placeholder={'Tempel naskah. Kamu bisa memakai penanda "# SCENE 1" untuk memisahkan scene.'}
                value={form.script}
                onChange={(e) => setForm({ ...form, script: e.target.value })}
                multiline
                minRows={8}
                fullWidth
                helperText="Narasi tidak akan diubah oleh sistem."
              />
            )}

            <Stack spacing={1}>
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Durasi (detik)"
                  type="number"
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  onBlur={(e) => setForm({ ...form, duration: clampDuration(e.target.value) })}
                  inputProps={{ min: DURATION_MIN, max: DURATION_MAX, step: 1 }}
                  helperText={`Bebas ${DURATION_MIN}–${DURATION_MAX} detik. Sekitar ${formatSeconds(Number(form.duration) || 0)}.`}
                  fullWidth
                />
                <FormControl fullWidth>
                  <InputLabel>Brand preset</InputLabel>
                  <Select label="Brand preset" value={form.brandPresetId} onChange={(e) => setForm({ ...form, brandPresetId: e.target.value })}>
                    {brands.map((brand) => (
                      <MenuItem key={brand.id} value={brand.id}>
                        {brand.name} · {brand.font}
                        {brand.isDefault ? ' · default' : ''}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Stack>
              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                {DURATION_PRESETS.map((value) => (
                  <Chip
                    key={value}
                    size="small"
                    label={`${value}s`}
                    color={Number(form.duration) === value ? 'primary' : 'default'}
                    variant={Number(form.duration) === value ? 'filled' : 'outlined'}
                    onClick={() => setForm({ ...form, duration: value })}
                  />
                ))}
              </Stack>
              <Box>
                <LookPicker
                  value={form.look}
                  onChange={(next) => {
                    const picked = lookById(next);
                    setForm({ ...form, look: next, filter: picked.filter ?? form.filter });
                  }}
                />
              </Box>
              <Box>
                <AtmospherePicker value={form.atmosphere} onChange={(next) => setForm({ ...form, atmosphere: next })} />
              </Box>
              <Box>
                <Typography variant="overline" color="text.secondary" display="block">
                  Filter visual
                </Typography>
                <FilterPicker value={form.filter} onChange={(next) => setForm({ ...form, filter: next })} />
              </Box>
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setOpen(false)}>Batal</Button>
          <Button variant="contained" onClick={create} disabled={!valid || creating}>
            {creating ? 'Membuat…' : 'Buat proyek'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)}>
        <DialogTitle>Hapus proyek?</DialogTitle>
        <DialogContent>
          <Typography>
            “{deleteTarget?.title}” beserta audio dan video hasil render akan dihapus permanen.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Batal</Button>
          <Button color="error" variant="contained" onClick={remove}>
            Hapus
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={Boolean(toast)} autoHideDuration={3000} onClose={() => setToast('')} message={toast} />
    </Box>
  );
}
