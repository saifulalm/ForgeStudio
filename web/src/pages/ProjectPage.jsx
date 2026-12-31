import { useCallback, useEffect, useMemo, useState } from 'react';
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
  Divider,
  FormControl,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import GraphicEqIcon from '@mui/icons-material/GraphicEq';
import MovieIcon from '@mui/icons-material/Movie';
import SaveIcon from '@mui/icons-material/Save';
import AddIcon from '@mui/icons-material/Add';
import DownloadIcon from '@mui/icons-material/Download';
import ShareIcon from '@mui/icons-material/Share';
import DeleteIcon from '@mui/icons-material/Delete';
import { Player } from '@remotion/player';
import { DynamicStoryVideo } from '@storyforge/remotion/DynamicStoryVideo';
import { useNavigate, useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { api, errorMessage, formatDate } from '../api.js';
import { withBase } from '../basePath.js';
import { statusMeta, DURATION_MIN, DURATION_MAX, DURATION_PRESETS, filterLabel, clampDuration, formatSeconds } from '../constants.js';
import SceneEditor from '../components/SceneEditor.jsx';
import StoryboardGrid from '../components/StoryboardGrid.jsx';
import FilterPicker from '../components/FilterPicker.jsx';
import LookPicker, { lookById } from '../components/LookPicker.jsx';
import AtmospherePicker from '../components/AtmospherePicker.jsx';
import PublishDialog from '../components/PublishDialog.jsx';

export default function ProjectPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [storyboard, setStoryboard] = useState(null);
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState(60);
  const [filter, setFilter] = useState('none');
  const [look, setLook] = useState('none');
  const [atmosphere, setAtmosphere] = useState('none');
  const [brandPresetId, setBrandPresetId] = useState('');
  const [vttText, setVttText] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState('');
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [visualPreview, setVisualPreview] = useState(null);

  const loadVisualPreview = useCallback(async () => {
    try {
      const { data: preview } = await api.get(`/projects/${id}/storyboard`);
      setVisualPreview(preview);
    } catch {
      setVisualPreview(null);
    }
  }, [id]);

  const load = useCallback(async () => {
    try {
      const { data: payload } = await api.get(`/projects/${id}`);
      setData(payload);
      setStoryboard(payload.project.storyboard);
      setTitle(payload.project.title);
      setDuration(payload.project.duration);
      setFilter(payload.project.filter ?? 'none');
      setLook(payload.project.look ?? 'none');
      setAtmosphere(payload.project.atmosphere ?? 'none');
      setBrandPresetId(payload.project.brandPresetId ?? '');
      setVttText(payload.vttText ?? null);
      loadVisualPreview();
      const lastJob = payload.jobs?.[0];
      if (lastJob && ['queued', 'running'].includes(lastJob.status)) {
        setProgress({ stage: lastJob.stage, percent: lastJob.progress, message: lastJob.message });
      }
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const socket = io(withBase('/socket.io'), { withCredentials: true });
    socket.on('render:progress', (payload) => {
      if (payload.projectId !== id) return;
      setProgress(payload);
      if (payload.stage === 'done' || payload.stage === 'error') {
        setTimeout(() => load(), 400);
      }
    });
    socket.on('project:updated', (payload) => {
      if (payload.projectId === id) load();
    });
    return () => socket.disconnect();
  }, [id, load]);

  const project = data?.project ?? null;
  const scenes = storyboard?.scenes ?? [];
  const fps = data?.renderSettings?.fps ?? 30;
  const preset = useMemo(
    () => (data?.presets ?? []).find((item) => item.id === brandPresetId) ?? data?.preset ?? null,
    [data, brandPresetId],
  );
  const previewScene = visualPreview?.scenes?.[0] ?? scenes[0] ?? null;
  const previewPreset = visualPreview?.preset ?? preset;

  const totalSeconds = useMemo(
    () => scenes.reduce((sum, scene) => sum + (Number(scene.duration) || 0), 0),
    [scenes],
  );

  const videoProps = useMemo(() => {
    const pickedLook = lookById(look);
    // Pratinjau harus mencerminkan hasil render: look menimpa kamera & filter.
    const previewScenes = pickedLook.camera
      ? scenes.map((scene) => ({ ...scene, camera: pickedLook.camera }))
      : scenes;
    return {
      storyboard: { ...(storyboard ?? { scenes: [] }), scenes: previewScenes },
      brandPreset: preset,
      audioUrl: project?.audioUrl ?? null,
      vttText,
      bgmUrl: project?.bgmUrl ?? null,
      bgmVolume: 0.15,
      fadeOut: 2,
      filter: pickedLook.filter ?? filter,
      atmosphere,
    };
  }, [storyboard, scenes, preset, project?.audioUrl, project?.bgmUrl, vttText, look, filter, atmosphere]);

  const durationInFrames = Math.max(1, Math.round((totalSeconds || 1) * fps));

  const updateScene = (index, next) => {
    setStoryboard((prev) => ({
      ...prev,
      scenes: prev.scenes.map((scene, sceneIndex) => (sceneIndex === index ? { ...next, id: sceneIndex + 1 } : scene)),
    }));
  };

  const moveScene = (index, direction) => {
    setStoryboard((prev) => {
      const next = [...prev.scenes];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, scenes: next.map((scene, sceneIndex) => ({ ...scene, id: sceneIndex + 1 })) };
    });
  };

  const addScene = () => {
    setStoryboard((prev) => ({
      ...prev,
      scenes: [
        ...(prev?.scenes ?? []),
        {
          id: (prev?.scenes?.length ?? 0) + 1,
          narration: 'Scene baru. Tulis narasinya di sini.',
          mood: 'tenang',
          background: 'night_stars',
          environment: 'mist_layer',
          actors: ['protagonist_flashlight'],
          camera: 'slow_zoom_in',
          highlightKeywords: [],
          duration: 5,
        },
      ],
    }));
  };

  const removeScene = (index) => {
    setStoryboard((prev) => ({
      ...prev,
      scenes: prev.scenes.filter((_, sceneIndex) => sceneIndex !== index)
        .map((scene, sceneIndex) => ({ ...scene, id: sceneIndex + 1 })),
    }));
  };

  const runAction = async (key, path, successMessage) => {
    setBusy(key);
    setError('');
    try {
      await api.post(`/projects/${id}/${path}`);
      await load();
      if (successMessage) setToast(successMessage);
    } catch (err) {
      setError(errorMessage(err));
      await load();
    } finally {
      setBusy('');
    }
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const payload = {
        title,
        duration: clampDuration(duration),
        filter,
        look,
        atmosphere,
        brandPresetId,
        storyboard: storyboard ? { ...storyboard, scenes } : undefined,
      };
      const { data: response } = await api.put(`/projects/${id}`, payload);
      setData((prev) => ({ ...prev, project: response.project }));
      setStoryboard(response.project.storyboard);
      setToast('Perubahan disimpan.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await api.delete(`/projects/${id}`);
      navigate('/');
    } catch (err) {
      setError(errorMessage(err));
      setDeleteOpen(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', py: 12 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!project) {
    return (
      <Box>
        <Alert severity="error">{error || 'Proyek tidak ditemukan.'}</Alert>
        <Button sx={{ mt: 2 }} onClick={() => navigate('/')} startIcon={<ArrowBackIcon />}>
          Kembali ke daftar
        </Button>
      </Box>
    );
  }

  const meta = statusMeta(project.status);
  const rendering = busy === 'render' || progress?.stage === 'rendering' || project.status === 'rendering';

  return (
    <Box>
      <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'center' }} spacing={2} mb={3}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/')} sx={{ alignSelf: 'flex-start' }}>
          Proyek
        </Button>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <TextField
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            variant="standard"
            fullWidth
            InputProps={{ sx: { fontSize: 26, fontWeight: 800 } }}
          />
          <Stack direction="row" spacing={1} mt={1} flexWrap="wrap" useFlexGap>
            <Chip size="small" label={meta.label} color={meta.color} />
            <Chip size="small" variant="outlined" label={`${scenes.length} scene`} />
            <Chip size="small" variant="outlined" label={`${totalSeconds.toFixed(1)} detik`} />
            {project.ownerEmail ? <Chip size="small" variant="outlined" label={project.ownerEmail} /> : null}
          </Stack>
        </Box>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ width: { xs: '100%', sm: 'auto' } }}>
          <Button variant="outlined" startIcon={<ShareIcon />} onClick={() => setPublishOpen(true)}>
            Publikasi
          </Button>
          <Button variant="contained" startIcon={<SaveIcon />} onClick={save} disabled={saving || scenes.length === 0}>
            {saving ? 'Menyimpan…' : 'Simpan'}
          </Button>
          <Button color="error" startIcon={<DeleteIcon />} onClick={() => setDeleteOpen(true)}>
            Hapus
          </Button>
        </Stack>
      </Stack>

      {error ? <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert> : null}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.15fr) minmax(340px, 0.85fr)' }, gap: 3, alignItems: 'start' }}>
        <Box>
          <Paper variant="outlined" sx={{ p: 2.5, mb: 3, borderColor: 'rgba(255,255,255,0.08)' }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
              <FormControl size="small" fullWidth>
                <InputLabel>Brand preset</InputLabel>
                <Select label="Brand preset" value={brandPresetId} onChange={(event) => setBrandPresetId(event.target.value)}>
                  {(data?.presets ?? []).map((item) => (
                    <MenuItem key={item.id} value={item.id}>
                      {item.name}
                      {item.isDefault ? ' · default' : ''}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                size="small"
                label="Durasi target (detik)"
                type="number"
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
                onBlur={(event) => setDuration(clampDuration(event.target.value))}
                inputProps={{ min: DURATION_MIN, max: DURATION_MAX, step: 1 }}
                helperText={`${DURATION_MIN}–${DURATION_MAX} detik · ${formatSeconds(duration)}`}
                sx={{ width: { xs: '100%', sm: 200 } }}
              />
              <FormControl size="small" fullWidth sx={{ maxWidth: { sm: 240 } }}>
                <InputLabel>Brand preset</InputLabel>
                <Select label="Brand preset" value={brandPresetId} onChange={(event) => setBrandPresetId(event.target.value)}>
                  {(data?.presets ?? []).map((item) => (
                    <MenuItem key={item.id} value={item.id}>
                      {item.name}
                      {item.isDefault ? ' · default' : ''}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
            <Box mt={2}>
              <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                <AtmospherePicker
                  value={atmosphere}
                  onChange={setAtmosphere}
                  hint="Partikel atmosfer ditambahkan di atas scene dan ikut tersimpan ke render."
                />
              </Paper>
            </Box>
            <Box mt={2}>
              <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                <LookPicker
                  value={look}
                  onChange={(next) => {
                    setLook(next);
                    const picked = lookById(next);
                    if (picked.filter) setFilter(picked.filter);
                  }}
                  hint="Gaya visual mengatur filter dan kamera sekaligus khusus saat render. Filter per scene tetap bisa dipakai manual."
                />
              </Paper>
            </Box>
            <Box mt={2}>
              <Typography variant="overline" color="text.secondary" display="block">
                Filter visual
              </Typography>
              <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                <FilterPicker
                  value={filter}
                  onChange={setFilter}
                  scene={previewScene}
                  brandPreset={previewPreset}
                  hint="Arahkan kursor ke filter untuk melihat hasilnya pada scene asli proyek ini."
                />
              </Paper>
            </Box>
            <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap mt={1.5}>
              {DURATION_PRESETS.map((value) => (
                <Chip
                  key={value}
                  size="small"
                  label={`${value}s`}
                  color={Number(duration) === value ? 'primary' : 'default'}
                  variant={Number(duration) === value ? 'filled' : 'outlined'}
                  onClick={() => setDuration(value)}
                />
              ))}
            </Stack>
            {previewPreset ? (
              <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap mt={2}>
                <Box sx={{ display: 'flex', gap: 0.5 }}>
                  {[previewPreset.palette?.background, previewPreset.palette?.accent, previewPreset.palette?.secondary, previewPreset.palette?.text]
                    .filter(Boolean)
                    .map((color) => (
                      <Box key={color} title={color} sx={{ width: 18, height: 18, borderRadius: '50%', bgcolor: color, border: '1px solid rgba(255,255,255,0.2)' }} />
                    ))}
                </Box>
                <Typography variant="caption" color="text.secondary">
                  {previewPreset.font} · {previewPreset.subtitleTemplate || '{brand} • {scene}'} · {previewPreset.highlights?.categories?.length ?? 0} kategori highlight
                </Typography>
              </Stack>
            ) : null}
            <Divider sx={{ my: 2 }} />
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Button
                variant="outlined"
                startIcon={<AutoAwesomeIcon />}
                onClick={() => runAction('generate', 'generate', 'Storyboard dibuat ulang.')}
                disabled={Boolean(busy) || rendering}
              >
                {busy === 'generate' ? 'Membuat…' : 'Buat storyboard'}
              </Button>
              <Button
                variant="outlined"
                startIcon={<GraphicEqIcon />}
                onClick={() => runAction('audio', 'audio', 'Narasi audio selesai dibuat.')}
                disabled={Boolean(busy) || scenes.length === 0 || rendering}
              >
                {busy === 'audio' ? 'Menyintesis suara…' : 'Buat narasi'}
              </Button>
              <Button
                variant="contained"
                color="secondary"
                startIcon={<MovieIcon />}
                onClick={() => runAction('render', 'render', 'Render dimulai.')}
                disabled={Boolean(busy) || !project.audioUrl || rendering}
              >
                Render MP4
              </Button>
            </Stack>
            {!project.audioUrl ? (
              <Typography variant="caption" color="text.secondary" display="block" mt={1.5}>
                Render butuh narasi audio. Buat narasi dulu.
              </Typography>
            ) : null}

            {progress || project.status === 'rendering' ? (
              <Box mt={2}>
                <Stack direction="row" justifyContent="space-between" mb={0.5}>
                  <Typography variant="caption" color="text.secondary">
                    {progress?.message ?? 'Merender…'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {Math.round(progress?.percent ?? 0)}%
                  </Typography>
                </Stack>
                <LinearProgress
                  variant={progress?.percent ? 'determinate' : 'indeterminate'}
                  value={progress?.percent ?? 0}
                  color={progress?.stage === 'error' ? 'error' : 'primary'}
                />
              </Box>
            ) : null}
          </Paper>

          {scenes.length > 0 ? (
            <Box mb={4}>
              <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1} flexWrap="wrap" gap={1}>
                <Box>
                  <Typography variant="h6">Storyboard visual</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {visualPreview?.sceneCount ?? scenes.length} scene · {Math.round(visualPreview?.totalSeconds ?? totalSeconds)} detik — klik kartu untuk memperbesar.
                  </Typography>
                </Box>
                <Chip size="small" variant="outlined" label={(visualPreview ? visualPreview.preset?.name : preset?.name) ?? 'Tanpa brand preset'} />
              </Stack>
              <StoryboardGrid scenes={visualPreview?.scenes ?? scenes} brandPreset={visualPreview ? visualPreview.preset : preset} filter={filter} />
              <Typography variant="caption" color="text.secondary" display="block" mt={1}>
                Filter aktif: {filterLabel(filter)}
                {look !== 'none' ? ` · Gaya: ${lookById(look).label}` : ''} · simpan proyek untuk menerapkan ke render
              </Typography>
            </Box>
          ) : null}

          <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
            <Typography variant="h6">Scene &amp; shot</Typography>
            <Button size="small" startIcon={<AddIcon />} onClick={addScene}>
              Tambah scene
            </Button>
          </Stack>

          {scenes.length === 0 ? (
            <Paper variant="outlined" sx={{ p: 5, textAlign: 'center', borderStyle: 'dashed' }}>
              <Typography variant="body1" gutterBottom>
                Storyboard belum ada.
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Klik “Buat storyboard” untuk memetakan naskah menjadi scene, atau tambahkan scene manual.
              </Typography>
            </Paper>
          ) : (
            <Stack spacing={2}>
              {scenes.map((scene, index) => (
                <SceneEditor
                  key={`${scene.id}-${index}`}
                  scene={scene}
                  index={index}
                  total={scenes.length}
                  onChange={(next) => updateScene(index, next)}
                  onMove={moveScene}
                  onDelete={removeScene}
                />
              ))}
            </Stack>
          )}
        </Box>

        <Box sx={{ position: { lg: 'sticky' }, top: { lg: 96 } }}>
          <Paper variant="outlined" sx={{ p: 2.5, borderColor: 'rgba(255,255,255,0.08)' }}>
            <Typography variant="subtitle2" color="text.secondary" mb={1.5}>
              PRATINJAU LANGSUNG
            </Typography>
            <Box sx={{ borderRadius: 3, overflow: 'hidden', bgcolor: '#000', maxWidth: 380, mx: 'auto' }}>
              {scenes.length > 0 ? (
                <Player
                  component={DynamicStoryVideo}
                  inputProps={videoProps}
                  durationInFrames={durationInFrames}
                  compositionWidth={1080}
                  compositionHeight={1920}
                  fps={fps}
                  controls
                  style={{ width: '100%', height: 'auto' }}
                />
              ) : (
                <Box sx={{ aspectRatio: '9 / 16', display: 'grid', placeItems: 'center', color: 'text.secondary', p: 3, textAlign: 'center' }}>
                  <Typography variant="body2">Pratinjau muncul setelah storyboard dibuat.</Typography>
                </Box>
              )}
            </Box>

            {project.audioUrl ? (
              <Box mt={2}>
                <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
                  Narasi audio
                </Typography>
                <audio controls src={withBase(project.audioUrl)} style={{ width: '100%' }} />
              </Box>
            ) : null}

            {project.outputUrl ? (
              <Box mt={2}>
                <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
                  Hasil render
                </Typography>
                <video controls src={withBase(project.outputUrl)} style={{ width: '100%', borderRadius: 12, maxHeight: 280 }} />
                <Button
                  fullWidth
                  sx={{ mt: 1 }}
                  variant="outlined"
                  startIcon={<DownloadIcon />}
                  component="a"
                  href={withBase(`/api/projects/${project.id}/download`)}
                >
                  Unduh MP4
                </Button>
              </Box>
            ) : null}

            <Divider sx={{ my: 2 }} />
            <Typography variant="caption" color="text.secondary">
              Terakhir diubah {formatDate(project.updatedAt)}
            </Typography>
            {project.error ? (
              <Alert severity="warning" sx={{ mt: 1.5 }}>
                {project.error}
              </Alert>
            ) : null}
          </Paper>

          {(data?.jobs ?? []).length > 0 ? (
            <Paper variant="outlined" sx={{ p: 2, mt: 2, borderColor: 'rgba(255,255,255,0.08)' }}>
              <Typography variant="subtitle2" mb={1}>
                Riwayat render
              </Typography>
              <Stack spacing={1}>
                {data.jobs.slice(0, 5).map((job) => (
                  <Stack key={job.id} direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                    <Typography variant="caption" color="text.secondary">
                      {formatDate(job.createdAt)}
                    </Typography>
                    <Chip
                      size="small"
                      label={job.status === 'done' ? 'Selesai' : job.status === 'error' ? 'Gagal' : job.status}
                      color={job.status === 'done' ? 'success' : job.status === 'error' ? 'error' : 'default'}
                      variant="outlined"
                    />
                  </Stack>
                ))}
              </Stack>
            </Paper>
          ) : null}
        </Box>
      </Box>

      <PublishDialog open={publishOpen} onClose={() => setPublishOpen(false)} project={data?.project} />

      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <DialogTitle>Hapus proyek ini?</DialogTitle>
        <DialogContent>
          <Typography>Semua file audio dan video di workspace akan ikut terhapus.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteOpen(false)}>Batal</Button>
          <Button color="error" variant="contained" onClick={remove}>
            Hapus
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={Boolean(toast)} autoHideDuration={3500} onClose={() => setToast('')} message={toast} />
    </Box>
  );
}
