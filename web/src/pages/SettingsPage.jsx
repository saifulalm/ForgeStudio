import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Autocomplete,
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
  FormControlLabel,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Slider,
  Snackbar,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import UploadIcon from '@mui/icons-material/Upload';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SaveIcon from '@mui/icons-material/Save';
import { api, errorMessage } from '../api.js';
import { withBase } from '../basePath.js';
import { useAuth } from '../AuthContext.jsx';
import PreferencesForm from '../components/PreferencesForm.jsx';
import { VOICES } from '../constants.js';

const PROMPT_PRESETS = [
  {
    label: 'Sinematik',
    text: 'Kamu penulis naskah video vertikal sinematik berbahasa Indonesia. Setiap scene punya detail visual konkret, ritme tenang, dan akhir yang menyentuh. Balas hanya JSON valid.',
  },
  {
    label: 'Dokumenter',
    text: 'Kamu penulis naskah dokumenter pendek berbahasa Indonesia. Gunakan fakta, sudut pandang narator, dan struktur sebab-akibat. Balas hanya JSON valid.',
  },
  {
    label: 'Edukasi',
    text: 'Kamu penulis naskah edukasi 30 detik berbahasa Indonesia. Satu ide per scene, bahasa sederhana, penjelasan konkret. Balas hanya JSON valid.',
  },
  {
    label: 'Horor halus',
    text: 'Kamu penulis cerita horor halus berbahasa Indonesia tanpa jumpscare murah. Bangun ketegangan lewat detail kecil dan keheningan. Balas hanya JSON valid.',
  },
];

const MODEL_OPTIONS = {
  anthropic: [
    'auto',
    'claude-fable-5-2',
    'claude-sonnet-5-5',
    'claude-opus-5-5',
    'claude-opus-4-5',
    'claude-sonnet-4-5',
    'claude-haiku-4-5',
    'claude-opus-4-1',
    'claude-sonnet-4-20250514',
    'claude-3-7-sonnet-latest',
    'claude-3-5-sonnet-latest',
    'claude-3-5-haiku-latest',
  ],
  openai: ['auto', 'gpt-5', 'gpt-5-mini', 'gpt-5-nano', 'gpt-4.1', 'gpt-4.1-mini', 'gpt-4o', 'gpt-4o-mini', 'o3', 'o3-pro', 'o3-mini', 'o4-mini'],
};

const MODEL_LABELS = {
  auto: 'Otomatis (model terkuat)',
  'claude-fable-5-2': 'Claude Fable 5.2',
  'claude-sonnet-5-5': 'Claude Sonnet 5.5',
  'claude-opus-5-5': 'Claude Opus 5.5',
  'claude-opus-4-5': 'Claude Opus 4.5',
  'claude-sonnet-4-5': 'Claude Sonnet 4.5',
  'claude-haiku-4-5': 'Claude Haiku 4.5',
  'claude-opus-4-1': 'Claude Opus 4.1',
};

const modelOptionLabel = (id) => (MODEL_LABELS[id] ? `${MODEL_LABELS[id]} — ${id}` : id);

const emptyBrand = {
  name: '',
  subtitleTemplate: '{brand} • {scene}',
  palette: { background: '#0b0f19', accent: '#e4572e', text: '#f5efe6', secondary: '#1a2433' },
  font: 'Montserrat',
  highlights: { categories: [{ name: 'penting', color: '#ffd166', words: [] }] },
};

export default function SettingsPage() {
  const { user } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isAdmin = user?.role === 'admin';
  const prefTab = isAdmin ? 6 : 1;
  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [ai, setAi] = useState(null);
  const [aiDefaults, setAiDefaults] = useState({});
  const [tts, setTts] = useState(null);
  const [render, setRender] = useState(null);
  const [general, setGeneral] = useState(null);
  const [brands, setBrands] = useState([]);
  const [brandFonts, setBrandFonts] = useState(['Montserrat', 'Poppins', 'Inter', 'Nunito', 'Lora', 'Playfair Display', 'Bebas Neue', 'Merriweather']);
  const [bgm, setBgm] = useState([]);
  const [brandDialog, setBrandDialog] = useState(null);
  const [deleteBrand, setDeleteBrand] = useState(null);
  const [testResult, setTestResult] = useState('');
  const [aiModels, setAiModels] = useState([]);
  const [playground, setPlayground] = useState({ topic: '', busy: false, result: null, error: '' });
  const [previewAudio, setPreviewAudio] = useState('');
  const [busy, setBusy] = useState('');
  const [socialAccounts, setSocialAccounts] = useState([]);
  const [socialPlatforms, setSocialPlatforms] = useState([]);
  const [socialDialog, setSocialDialog] = useState(null);

  const modelOptions = useMemo(() => {
    const provider = ai?.provider === 'anthropic' ? 'anthropic' : 'openai';
    return [...new Set([...(MODEL_OPTIONS[provider] ?? []), ...aiModels, ai?.model].filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));
  }, [ai?.provider, ai?.model, aiModels]);

  const applySettings = (payload) => {
    const raw = payload.ai ?? {};
    const provider = raw.provider === 'anthropic' ? 'anthropic' : 'openai';
    const active = provider === 'anthropic'
      ? { baseUrl: raw.anthropic?.baseUrl ?? '', model: raw.anthropic?.model ?? '', hasKey: Boolean(raw.anthropic?.hasKey) }
      : { baseUrl: raw.baseUrl ?? '', model: raw.model ?? '', hasKey: Boolean(raw.hasKey) };
    setAi({
      ...raw,
      provider,
      baseUrl: active.baseUrl,
      model: active.model,
      hasKey: active.hasKey,
      apiKey: '',
      thinkingEnabled: raw.thinkingEnabled ?? Boolean(raw.thinking?.enabled),
      thinkingBudget: raw.thinkingBudget ?? raw.thinking?.budgetTokens ?? 4000,
      reasoningEffort: raw.reasoningEffort ?? '',
    });
    setAiDefaults({
      openai: { baseUrl: raw.baseUrl ?? '', model: raw.model ?? '' },
      anthropic: { baseUrl: raw.anthropic?.baseUrl ?? '', model: raw.anthropic?.model ?? '' },
    });
    setTts(payload.tts);
    setRender(payload.render);
    setGeneral(payload.general);
  };

  const load = async () => {
    try {
      if (isAdmin) {
        const [settingsResponse, brandsResponse, bgmResponse, socialResponse] = await Promise.all([
          api.get('/settings'),
          api.get('/settings/brands'),
          api.get('/settings/bgm'),
          api.get('/social/platforms'),
        ]);
        applySettings(settingsResponse.data);
        setBrands(brandsResponse.data.brands ?? []);
        if (brandsResponse.data.fonts?.length) setBrandFonts(brandsResponse.data.fonts);
        setBgm(bgmResponse.data.files ?? []);
        setSocialPlatforms(socialResponse.data.platforms ?? []);
        setSocialAccounts(socialResponse.data.accounts ?? []);
      } else {
        const aiResponse = await api.get('/settings/ai');
        setAi((current) => ({ ...current, ...aiResponse.data, apiKey: '' }));
        setAiDefaults(aiResponse.data.defaults ?? {});
        const { data: pub } = await api.get('/settings/public');
        setBrands(pub.brands ?? []);
        setTts((current) => ({ ...current, ...(pub.tts ?? {}) }));
        setGeneral((current) => ({ ...current, ...(pub.general ?? {}) }));
      }
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [isAdmin]);

  const saveSocialAccount = async () => {
    if (!socialDialog) return;
    setBusy('social');
    try {
      const payload = {
        label: socialDialog.label,
        accountName: socialDialog.accountName,
        config: socialDialog.config ?? {},
      };
      if (socialDialog.accessToken) payload.accessToken = socialDialog.accessToken;
      if (socialDialog.refreshToken) payload.refreshToken = socialDialog.refreshToken;
      if (socialDialog.id) {
        await api.put(`/social/accounts/${socialDialog.id}`, payload);
      } else {
        await api.post('/social/accounts', { ...payload, platform: socialDialog.platform });
      }
      setSocialDialog(null);
      setToast('Akun sosial disimpan.');
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const deleteSocialAccount = async (id) => {
    try {
      await api.delete(`/social/accounts/${id}`);
      setToast('Akun sosial dihapus.');
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const saveSection = async (key, value) => {
    setBusy(key);
    try {
      const { data } = await api.put(`/settings/${key}`, value);
      applySettings(data);
      setToast('Pengaturan disimpan.');
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const savePersonalAi = async () => {
    setBusy('ai');
    try {
      const payload = {
        provider: ai.provider ?? 'openai',
        baseUrl: ai.baseUrl,
        model: ai.model,
        temperature: Number(ai.temperature) || 0,
        maxTokens: Number(ai.maxTokens) || 1600,
        thinkingEnabled: Boolean(ai.thinkingEnabled),
        thinkingBudget: Number(ai.thinkingBudget) || 4000,
        reasoningEffort: ai.reasoningEffort ?? '',
      };
      if (ai.apiKey) payload.apiKey = ai.apiKey;
      const { data } = await api.put('/settings/me/ai', payload);
      setAi((current) => ({ ...current, ...data, apiKey: '' }));
      setAiDefaults(data.defaults ?? {});
      setToast('Pengaturan AI disimpan.');
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const changeProvider = (provider) => {
    const preset = aiDefaults?.[provider] ?? {};
    setAi((current) => ({
      ...current,
      provider,
      baseUrl: preset.baseUrl || (provider === 'anthropic' ? 'https://ai.bluepack.my.id/anthropic' : 'https://ai.bluepack.my.id/v1'),
      model: preset.model || (provider === 'anthropic' ? 'claude-sonnet-4-5' : 'gpt-4o-mini'),
      apiKey: '',
      hasKey: false,
    }));
    setAiModels([]);
    setTestResult('');
  };

  const saveAi = () => {
    if (!isAdmin) return savePersonalAi();
    const base = {
      provider: ai.provider ?? 'openai',
      temperature: Number(ai.temperature) || 0,
      maxTokens: Number(ai.maxTokens) || 1600,
      systemPrompt: ai.systemPrompt ?? '',
      thinking: { enabled: Boolean(ai.thinkingEnabled), budgetTokens: Number(ai.thinkingBudget) || 4000 },
      reasoningEffort: ai.reasoningEffort ?? '',
    };
    if (ai.provider === 'anthropic') {
      return saveSection('ai', {
        ...base,
        anthropic: { baseUrl: ai.baseUrl, model: ai.model, ...(ai.apiKey ? { apiKey: ai.apiKey } : {}) },
      });
    }
    return saveSection('ai', {
      ...base,
      baseUrl: ai.baseUrl,
      model: ai.model,
      ...(ai.apiKey ? { apiKey: ai.apiKey } : {}),
    });
  };

  const resetPersonalAi = async () => {
    setBusy('ai');
    try {
      const { data } = await api.put('/settings/me/ai', {
        clearApiKey: true,
        baseUrl: '',
        model: '',
        temperature: null,
        maxTokens: null,
        thinkingEnabled: false,
        thinkingBudget: null,
        reasoningEffort: '',
      });
      setAi((current) => ({ ...current, ...data, apiKey: '' }));
      setAiDefaults(data.defaults ?? {});
      setToast('Kembali memakai konfigurasi global.');
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const testAi = async () => {
    setBusy('ai-test');
    setTestResult('');
    try {
      const { data } = await api.post('/settings/ai/test');
      setTestResult(`Berhasil · ${data.model} · ${data.latencyMs} ms · balasan: ${data.reply || '(kosong)'}`);
    } catch (err) {
      setTestResult(errorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const loadAiModels = async () => {
    setBusy('ai-models');
    try {
      const { data } = await api.get('/settings/ai/models');
      setAiModels(data.models ?? []);
      setTestResult(`Berhasil memuat ${data.models?.length ?? 0} model dari ${data.baseUrl}`);
    } catch (err) {
      setTestResult(errorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const runPlayground = async () => {
    if (playground.topic.trim().length < 3) return;
    setPlayground((current) => ({ ...current, busy: true, error: '', result: null }));
    try {
      const { data } = await api.post('/settings/ai/playground', { topic: playground.topic, duration: 30 });
      setPlayground((current) => ({ ...current, busy: false, result: data }));
    } catch (err) {
      setPlayground((current) => ({ ...current, busy: false, error: errorMessage(err) }));
    }
  };

  const previewVoice = async () => {
    setBusy('tts-test');
    try {
      const { data } = await api.post('/settings/tts/preview');
      setPreviewAudio(`${withBase(data.audioUrl)}?t=${Date.now()}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const uploadBgm = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    setBusy('bgm-upload');
    try {
      await api.post('/settings/bgm', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      const { data } = await api.get('/settings/bgm');
      setBgm(data.files ?? []);
      setToast('BGM diunggah.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
      event.target.value = '';
    }
  };

  const removeBgm = async (name) => {
    try {
      await api.delete(`/settings/bgm/${encodeURIComponent(name)}`);
      const { data } = await api.get('/settings/bgm');
      setBgm(data.files ?? []);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const saveBrand = async () => {
    if (!brandDialog) return;
    setBusy('brand');
    try {
      const payload = {
        ...brandDialog,
        highlights: {
          categories: (brandDialog.highlights?.categories ?? []).map((category) => ({
            ...category,
            words: Array.isArray(category.words)
              ? category.words
              : String(category.words ?? '').split(',').map((word) => word.trim()).filter(Boolean),
          })),
        },
      };
      const response = brandDialog.id
        ? await api.put(`/settings/brands/${brandDialog.id}`, payload)
        : await api.post('/settings/brands', payload);
      setBrands(response.data.brands ?? []);
      setBrandDialog(null);
      setToast('Brand preset disimpan.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const confirmDeleteBrand = async () => {
    try {
      const { data } = await api.delete(`/settings/brands/${deleteBrand.id}`);
      setBrands(data.brands ?? []);
      setDeleteBrand(null);
    } catch (err) {
      setError(errorMessage(err));
      setDeleteBrand(null);
    }
  };

  const makeBrandDefault = async (brand) => {
    try {
      const { data } = await api.post(`/settings/brands/${brand.id}/default`);
      setBrands(data.brands ?? []);
      setToast(`"${brand.name}" jadi preset default proyek baru.`);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (loading || !ai) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', py: 12 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Settings
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        {isAdmin
          ? 'Konfigurasi AI, brand, suara, dan render untuk seluruh studio.'
          : 'Atur endpoint AI pribadi Anda (base URL, key, model) dan preferensi studio.'}
      </Typography>

      {error ? <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert> : null}

      <Paper variant="outlined" sx={{ borderColor: 'rgba(255,255,255,0.08)' }}>
        <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" scrollButtons="auto" sx={{ px: 1, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <Tab label="AI" />
          {isAdmin ? <Tab label="Brand preset" /> : null}
          {isAdmin ? <Tab label="Suara & BGM" /> : null}
          {isAdmin ? <Tab label="Render" /> : null}
          {isAdmin ? <Tab label="Umum" /> : null}
          {isAdmin ? <Tab label="Sosial" /> : null}
          <Tab label="Preferensi" />
        </Tabs>

        <Box sx={{ p: { xs: 2, md: 3 } }}>
          {tab === 0 && (
            <Stack spacing={3} maxWidth={860}>
              <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
                  <Box>
                    <Typography variant="overline" color="text.secondary">Koneksi</Typography>
                    <Typography variant="h6">Provider AI</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {ai.provider === 'anthropic'
                        ? 'Endpoint Anthropic (Messages API), misalnya ai.bluepack.my.id/anthropic.'
                        : 'Endpoint OpenAI-compatible, misalnya ai.bluepack.my.id.'}
                    </Typography>
                  </Box>
                  <Chip
                    size="small"
                    variant="outlined"
                    color={ai.apiKey || ai.hasKey ? 'success' : 'default'}
                    label={(ai.apiKey || ai.hasKey) ? `Key tersimpan · ${isAdmin ? 'global' : ai.source === 'personal' ? 'pribadi' : 'global'}` : 'Belum ada key'}
                  />
                </Stack>
                <Stack spacing={2} mt={2.5}>
                  <TextField
                    select
                    label="Provider"
                    value={ai.provider ?? 'openai'}
                    onChange={(event) => changeProvider(event.target.value)}
                    helperText={isAdmin ? 'Berlaku untuk seluruh studio.' : 'Konfigurasi ini hanya untuk akun Anda.'}
                    sx={{ maxWidth: 320 }}
                  >
                    <MenuItem value="openai">OpenAI-compatible</MenuItem>
                    <MenuItem value="anthropic">Anthropic (Claude)</MenuItem>
                  </TextField>
                  <TextField
                    label={ai.provider === 'anthropic' ? 'Base URL Anthropic' : 'Base URL'}
                    value={ai.baseUrl ?? ''}
                    onChange={(event) => setAi({ ...ai, baseUrl: event.target.value })}
                    placeholder={ai.provider === 'anthropic' ? 'https://ai.bluepack.my.id/anthropic' : 'https://ai.bluepack.my.id/v1'}
                    helperText={ai.provider === 'anthropic'
                      ? 'Tanpa /v1/messages — server menambahkan /v1/messages otomatis.'
                      : (isAdmin ? 'Berakhir di /v1, tanpa /chat/completions.' : 'Kosongkan untuk memakai base URL global admin.')}
                    fullWidth
                    inputProps={{ sx: { fontFamily: 'monospace', fontSize: 14 } }}
                  />
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField
                      label={ai.provider === 'anthropic' ? 'Auth token' : 'API key'}
                      type="password"
                      value={ai.apiKey ?? ''}
                      onChange={(event) => setAi({ ...ai, apiKey: event.target.value })}
                      helperText={ai.hasKey ? `Key ${ai.source === 'personal' ? 'pribadi' : 'global'} aktif — kosongkan untuk mempertahankan.` : 'Belum ada key tersimpan.'}
                      fullWidth
                    />
                    <Autocomplete
                      freeSolo
                      options={modelOptions}
                      value={ai.model ?? ''}
                      getOptionLabel={modelOptionLabel}
                      onChange={(_, value) => setAi({ ...ai, model: value ?? '' })}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Model"
                          placeholder={ai.provider === 'anthropic' ? 'claude-sonnet-4-5' : 'gpt-4o-mini'}
                          helperText="Pilih dari daftar atau ketik nama model lain."
                          fullWidth
                        />
                      )}
                    />
                  </Stack>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    {!isAdmin ? (
                      <Button size="small" onClick={resetPersonalAi} disabled={busy === 'ai'}>
                        Pakai global
                      </Button>
                    ) : null}
                    <Button size="small" variant="outlined" onClick={loadAiModels} disabled={busy === 'ai-models'}>
                      {busy === 'ai-models' ? 'Memuat…' : 'Muat model'}
                    </Button>
                    <Button size="small" variant="outlined" onClick={testAi} disabled={busy === 'ai-test'}>
                      {busy === 'ai-test' ? 'Menguji…' : 'Tes koneksi'}
                    </Button>
                    <Button size="small" variant="contained" startIcon={<SaveIcon />} onClick={() => saveAi()} disabled={busy === 'ai'}>
                      Simpan
                    </Button>
                  </Stack>
                  {testResult ? <Alert severity={testResult.startsWith('Berhasil') ? 'success' : 'error'}>{testResult}</Alert> : null}
                </Stack>
              </Paper>

              <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
                <Typography variant="overline" color="text.secondary">Perilaku</Typography>
                <Typography variant="h6">Nada & batas keluaran</Typography>
                <Stack spacing={3} mt={2.5}>
                  <Box>
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="body2">Temperature</Typography>
                      <Typography variant="body2" color="text.secondary">{Number(ai.temperature).toFixed(1)}</Typography>
                    </Stack>
                    <Slider
                      value={Number(ai.temperature) || 0}
                      min={0}
                      max={1.5}
                      step={0.1}
                      marks={[{ value: 0, label: '0' }, { value: 0.8, label: '0.8' }, { value: 1.5, label: '1.5' }]}
                      onChange={(_, value) => setAi({ ...ai, temperature: value })}
                    />
                  </Box>
                  <TextField
                    label="Max tokens"
                    type="number"
                    value={ai.maxTokens ?? 1600}
                    onChange={(event) => setAi({ ...ai, maxTokens: Number(event.target.value) })}
                    inputProps={{ min: 256, max: 8000, step: 64 }}
                    sx={{ maxWidth: 200 }}
                  />
                  <Divider />
                  <Box>
                    <FormControlLabel
                      control={(
                        <Switch
                          checked={Boolean(ai.thinkingEnabled)}
                          onChange={(event) => setAi({ ...ai, thinkingEnabled: event.target.checked })}
                        />
                      )}
                      label="Extended thinking"
                    />
                    <Typography variant="body2" color="text.secondary">
                      Model menalar dulu sebelum menulis. Cerita lebih runtut, respons lebih lambat.
                    </Typography>
                    {ai.thinkingEnabled ? (
                      <Box mt={2}>
                        <Stack direction="row" justifyContent="space-between">
                          <Typography variant="body2">Budget thinking</Typography>
                          <Typography variant="body2" color="text.secondary">{Number(ai.thinkingBudget) || 4000} token</Typography>
                        </Stack>
                        <Slider
                          value={Number(ai.thinkingBudget) || 4000}
                          min={1024}
                          max={16000}
                          step={512}
                          marks={[{ value: 1024, label: '1k' }, { value: 8000, label: '8k' }, { value: 16000, label: '16k' }]}
                          onChange={(_, value) => setAi({ ...ai, thinkingBudget: value })}
                        />
                        <Typography variant="caption" color="text.secondary">
                          Budget minimal 1024 token; max tokens harus lebih besar dari budget.
                        </Typography>
                      </Box>
                    ) : null}
                    {ai.provider === 'openai' ? (
                      <TextField
                        select
                        label="Reasoning effort"
                        value={ai.reasoningEffort ?? ''}
                        onChange={(event) => setAi({ ...ai, reasoningEffort: event.target.value })}
                        helperText="Dipakai model o-series dan gpt-5."
                        sx={{ maxWidth: 260, mt: 2 }}
                      >
                        <MenuItem value="">Nonaktif</MenuItem>
                        <MenuItem value="low">Low</MenuItem>
                        <MenuItem value="medium">Medium</MenuItem>
                        <MenuItem value="high">High</MenuItem>
                      </TextField>
                    ) : null}
                  </Box>
                  {isAdmin ? (
                    <>
                      <TextField
                        label="System prompt"
                        value={ai.systemPrompt ?? ''}
                        onChange={(event) => setAi({ ...ai, systemPrompt: event.target.value })}
                        multiline
                        minRows={4}
                        fullWidth
                      />
                      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                        {PROMPT_PRESETS.map((preset) => (
                          <Chip
                            key={preset.label}
                            label={preset.label}
                            variant="outlined"
                            clickable
                            onClick={() => setAi({ ...ai, systemPrompt: preset.text })}
                          />
                        ))}
                      </Stack>
                      <Button variant="contained" startIcon={<SaveIcon />} onClick={() => saveAi()} disabled={busy === 'ai'} sx={{ alignSelf: 'flex-start' }}>
                        Simpan perilaku
                      </Button>
                    </>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      System prompt dan perilaku AI global diatur admin. Perubahan Anda hanya berlaku untuk akun ini.
                    </Typography>
                  )}
                </Stack>
              </Paper>

              <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
                <Typography variant="overline" color="text.secondary">Playground</Typography>
                <Typography variant="h6">Uji prompt jadi storyboard</Typography>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} mt={2}>
                  <TextField
                    fullWidth
                    label="Topik"
                    value={playground.topic}
                    onChange={(event) => setPlayground((current) => ({ ...current, topic: event.target.value }))}
                  />
                  <Button variant="outlined" startIcon={<PlayArrowIcon />} onClick={runPlayground} disabled={playground.busy}>
                    {playground.busy ? 'Membuat…' : 'Coba'}
                  </Button>
                </Stack>
                {playground.error ? <Alert severity="error" sx={{ mt: 2 }}>{playground.error}</Alert> : null}
                {playground.result ? (
                  <Stack spacing={1} mt={2}>
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                      <Chip size="small" label={playground.result.storyboard?.title ?? 'Storyboard'} />
                      <Chip size="small" variant="outlined" label={`${playground.result.latencyMs} ms`} />
                      <Chip size="small" variant="outlined" label={`${playground.result.storyboard?.scenes?.length ?? 0} scene`} />
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      {playground.result.storyboard?.logline ?? ''}
                    </Typography>
                  </Stack>
                ) : null}
              </Paper>
            </Stack>
          )}

          {isAdmin && tab === 1 && (
            <Box>
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={1.5} mb={2}>
                <Box>
                  <Typography variant="h6">Brand preset</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Palet warna, template subtitle, dan kategori kata highlight.
                  </Typography>
                </Box>
                <Button variant="contained" startIcon={<AddIcon />} onClick={() => setBrandDialog({ ...emptyBrand, palette: { ...emptyBrand.palette }, highlights: { categories: [] } })} sx={{ width: { xs: '100%', sm: 'auto' } }}>
                  Brand baru
                </Button>
              </Stack>
              <Stack spacing={1.5}>
                {brands.map((brand) => (
                  <Paper key={brand.id} variant="outlined" sx={{ p: 2, borderColor: 'rgba(255,255,255,0.08)' }}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1.5}>
                      <Box>
                        <Stack direction="row" spacing={1} alignItems="center" mb={0.5} flexWrap="wrap" useFlexGap>
                          <Typography fontWeight={700}>{brand.name}</Typography>
                          {brand.isDefault ? <Chip size="small" color="primary" label="Default" /> : null}
                          <Box sx={{ display: 'flex', gap: 0.5 }}>
                            {['background', 'secondary', 'accent', 'text'].map((key) => (
                              <Box key={key} sx={{ width: 14, height: 14, borderRadius: 0.5, bgcolor: brand.palette?.[key], border: '1px solid rgba(255,255,255,0.15)' }} />
                            ))}
                          </Box>
                        </Stack>
                        <Typography variant="caption" color="text.secondary" display="block">
                          {brand.font ?? 'Montserrat'} · {brand.subtitleTemplate}
                        </Typography>
                        <Stack direction="row" spacing={0.5} mt={1} flexWrap="wrap" useFlexGap>
                          {(brand.highlights?.categories ?? []).map((category) => (
                            <Chip key={category.name} size="small" label={category.name} sx={{ bgcolor: `${category.color}22`, color: category.color }} />
                          ))}
                        </Stack>
                      </Box>
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        {brand.isDefault ? null : (
                          <Button size="small" onClick={() => makeBrandDefault(brand)}>
                            Jadikan default
                          </Button>
                        )}
                        <IconButton onClick={() => setBrandDialog({ ...brand, palette: { ...brand.palette }, highlights: { categories: (brand.highlights?.categories ?? []).map((category) => ({ ...category, words: [...category.words] })) } })}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton color="error" onClick={() => setDeleteBrand(brand)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    </Stack>
                  </Paper>
                ))}
              </Stack>
            </Box>
          )}

          {isAdmin && tab === 2 && (
            <Stack spacing={2.5} maxWidth={720}>
              <Typography variant="h6">Narasi & audio</Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <FormControl fullWidth>
                  <InputLabel>Suara</InputLabel>
                  <Select label="Suara" value={tts.voice} onChange={(event) => setTts({ ...tts, voice: event.target.value })}>
                    {VOICES.map((voice) => (
                      <MenuItem key={voice.value} value={voice.value}>
                        {voice.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField label="Rate" value={tts.rate} onChange={(event) => setTts({ ...tts, rate: event.target.value })} sx={{ maxWidth: { sm: 160 } }} />
                <TextField label="Pitch" value={tts.pitch} onChange={(event) => setTts({ ...tts, pitch: event.target.value })} sx={{ maxWidth: { sm: 160 } }} />
              </Stack>

              <FormControl fullWidth>
                <InputLabel>BGM</InputLabel>
                <Select label="BGM" value={tts.bgmFile ?? ''} onChange={(event) => setTts({ ...tts, bgmFile: event.target.value })}>
                  <MenuItem value="">Tanpa BGM</MenuItem>
                  {bgm.map((file) => (
                    <MenuItem key={file.name} value={file.name}>
                      {file.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Box>
                <Typography variant="body2" gutterBottom>
                  Volume BGM: {Math.round((tts.bgmVolume ?? 0.15) * 100)}%
                </Typography>
                <Slider
                  value={tts.bgmVolume ?? 0.15}
                  min={0}
                  max={1}
                  step={0.01}
                  onChange={(_, value) => setTts({ ...tts, bgmVolume: value })}
                />
                <Typography variant="body2" gutterBottom mt={1}>
                  Fade out: {tts.fadeOut ?? 2} detik
                </Typography>
                <Slider value={tts.fadeOut ?? 2} min={0} max={10} step={0.5} onChange={(_, value) => setTts({ ...tts, fadeOut: value })} />
              </Box>

              <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
                <Button variant="contained" startIcon={<SaveIcon />} onClick={() => saveSection('tts', tts)} disabled={busy === 'tts'}>
                  Simpan
                </Button>
                <Button variant="outlined" startIcon={<PlayArrowIcon />} onClick={previewVoice} disabled={busy === 'tts-test'}>
                  {busy === 'tts-test' ? 'Menyintesis…' : 'Tes suara'}
                </Button>
                <Button variant="outlined" component="label" startIcon={<UploadIcon />} disabled={busy === 'bgm-upload'}>
                  Unggah BGM
                  <input type="file" hidden accept=".mp3,.wav,.m4a,.ogg" onChange={uploadBgm} />
                </Button>
              </Stack>
              {previewAudio ? <audio controls src={previewAudio} style={{ width: '100%' }} /> : null}

              <Divider />
              <Typography variant="subtitle2">Pustaka BGM</Typography>
              {bgm.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  Belum ada file. Unggah mp3/wav/m4a/ogg (maks 25 MB).
                </Typography>
              ) : (
                <Stack spacing={1}>
                  {bgm.map((file) => (
                    <Stack key={file.name} direction="row" alignItems="center" spacing={1.5}>
                      <audio controls src={file.url} style={{ height: 36, flex: 1, maxWidth: 340 }} />
                      <Typography variant="caption" sx={{ flex: 1 }}>
                        {file.name}
                      </Typography>
                      <IconButton size="small" color="error" onClick={() => removeBgm(file.name)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  ))}
                </Stack>
              )}
            </Stack>
          )}

          {isAdmin && tab === 3 && (
            <Stack spacing={2.5} maxWidth={720}>
              <Typography variant="h6">Render video</Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField label="Lebar" type="number" value={render.width} onChange={(event) => setRender({ ...render, width: Number(event.target.value) })} fullWidth />
                <TextField label="Tinggi" type="number" value={render.height} onChange={(event) => setRender({ ...render, height: Number(event.target.value) })} fullWidth />
                <TextField label="FPS" type="number" value={render.fps} onChange={(event) => setRender({ ...render, fps: Number(event.target.value) })} fullWidth />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField label="CRF" type="number" value={render.crf} onChange={(event) => setRender({ ...render, crf: Number(event.target.value) })} fullWidth helperText="Makin kecil makin jernih" />
                <TextField label="Concurrency" type="number" value={render.concurrency} onChange={(event) => setRender({ ...render, concurrency: Number(event.target.value) })} fullWidth />
                <FormControl fullWidth>
                  <InputLabel>Codec</InputLabel>
                  <Select label="Codec" value={render.codec} onChange={(event) => setRender({ ...render, codec: event.target.value })}>
                    <MenuItem value="h264">H.264</MenuItem>
                  </Select>
                </FormControl>
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField label="Path Python" value={render.pythonPath} onChange={(event) => setRender({ ...render, pythonPath: event.target.value })} fullWidth helperText="Mis. python atau C:\\Python312\\python.exe" />
                <TextField label="Path FFmpeg" value={render.ffmpegPath} onChange={(event) => setRender({ ...render, ffmpegPath: event.target.value })} fullWidth />
              </Stack>
              <Button variant="contained" startIcon={<SaveIcon />} onClick={() => saveSection('render', render)} disabled={busy === 'render'} sx={{ alignSelf: 'flex-start' }}>
                Simpan
              </Button>
            </Stack>
          )}

          {isAdmin && tab === 4 && (
            <Stack spacing={2.5} maxWidth={720}>
              <Typography variant="h6">Umum</Typography>
              <TextField label="Nama aplikasi" value={general.appName} onChange={(event) => setGeneral({ ...general, appName: event.target.value })} fullWidth />
              <TextField label="Tagline" value={general.tagline ?? ''} onChange={(event) => setGeneral({ ...general, tagline: event.target.value })} fullWidth />
              <FormControlLabel
                control={<Switch checked={Boolean(general.allowRegistration)} onChange={(event) => setGeneral({ ...general, allowRegistration: event.target.checked })} />}
                label="Izinkan pendaftaran publik"
              />
              <Button variant="contained" startIcon={<SaveIcon />} onClick={() => saveSection('general', general)} disabled={busy === 'general'} sx={{ alignSelf: 'flex-start' }}>
                Simpan
              </Button>
            </Stack>
          )}

          {isAdmin && tab === 5 && (
            <Stack spacing={2.5} maxWidth={860}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="h6">Akun media sosial</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Token disimpan terenkripsi. Publikasi memakai akun aktif per platform.
                  </Typography>
                </Box>
                <Button variant="contained" startIcon={<AddIcon />} onClick={() => setSocialDialog({ platform: 'youtube', label: '', accountName: '', accessToken: '', config: {} })}>
                  Tambah akun
                </Button>
              </Stack>
              {socialAccounts.length === 0 ? (
                <Alert severity="info">Belum ada akun terhubung. Tambahkan token platform untuk bisa publikasi.</Alert>
              ) : (
                <Stack spacing={1.5}>
                  {socialAccounts.map((account) => (
                    <Paper key={account.id} variant="outlined" sx={{ p: 2, borderColor: 'rgba(255,255,255,0.08)' }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2} flexWrap="wrap" useFlexGap>
                        <Box>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Chip size="small" label={socialPlatforms.find((item) => item.key === account.platform)?.label ?? account.platform} />
                            <Typography>{account.label}</Typography>
                            <Chip size="small" variant="outlined" label={account.status} color={account.status === 'active' ? 'success' : 'default'} />
                          </Stack>
                          <Typography variant="caption" color="text.secondary">
                            {account.accountName} · token {account.hasToken ? 'tersimpan' : 'belum ada'}
                          </Typography>
                        </Box>
                        <Stack direction="row" spacing={1}>
                          <IconButton onClick={() => setSocialDialog({ ...account, accessToken: '', refreshToken: '', config: account.config ?? {} })}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                          <IconButton color="error" onClick={() => deleteSocialAccount(account.id)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Stack>
                      </Stack>
                    </Paper>
                  ))}
                </Stack>
              )}
            </Stack>
          )}

          {tab === prefTab && (
            <Box>
              <Typography variant="h6" gutterBottom>
                Preferensi studio
              </Typography>
              <Typography variant="body2" color="text.secondary" mb={2}>
                Berlaku untuk akun Anda sendiri.
              </Typography>
              <PreferencesForm />
            </Box>
          )}
        </Box>
      </Paper>

      <Dialog open={Boolean(socialDialog)} onClose={() => setSocialDialog(null)} maxWidth="sm" fullWidth fullScreen={isMobile}>
        <DialogTitle>{socialDialog?.id ? 'Edit akun sosial' : 'Akun sosial baru'}</DialogTitle>
        <DialogContent>
          {socialDialog ? (
            <Stack spacing={2} mt={1}>
              <FormControl fullWidth disabled={Boolean(socialDialog.id)}>
                <InputLabel>Platform</InputLabel>
                <Select
                  label="Platform"
                  value={socialDialog.platform}
                  onChange={(event) => setSocialDialog({ ...socialDialog, platform: event.target.value, config: {} })}
                >
                  {socialPlatforms.map((item) => (
                    <MenuItem key={item.key} value={item.key}>
                      {item.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField label="Label akun" value={socialDialog.label} onChange={(event) => setSocialDialog({ ...socialDialog, label: event.target.value })} fullWidth />
              <TextField label="Nama akun / channel" value={socialDialog.accountName} onChange={(event) => setSocialDialog({ ...socialDialog, accountName: event.target.value })} fullWidth />
              <TextField
                label="Access token"
                value={socialDialog.accessToken}
                onChange={(event) => setSocialDialog({ ...socialDialog, accessToken: event.target.value })}
                helperText={socialDialog.id ? 'Kosongkan untuk mempertahankan token lama.' : 'Token disimpan terenkripsi AES-256-GCM.'}
                fullWidth
              />
              {(socialPlatforms.find((item) => item.key === socialDialog.platform)?.fields ?? []).map((field) => (
                <TextField
                  key={field.key}
                  label={field.label}
                  required={field.required}
                  value={socialDialog.config?.[field.key] ?? ''}
                  onChange={(event) => setSocialDialog({ ...socialDialog, config: { ...socialDialog.config, [field.key]: event.target.value } })}
                  fullWidth
                />
              ))}
              <Typography variant="caption" color="text.secondary">
                {socialPlatforms.find((item) => item.key === socialDialog.platform)?.hint}
              </Typography>
            </Stack>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSocialDialog(null)}>Batal</Button>
          <Button variant="contained" onClick={saveSocialAccount} disabled={busy === 'social'}>
            Simpan
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(brandDialog)} onClose={() => setBrandDialog(null)} maxWidth="sm" fullWidth fullScreen={isMobile}>
        <DialogTitle>{brandDialog?.id ? 'Edit brand preset' : 'Brand preset baru'}</DialogTitle>
        <DialogContent>
          {brandDialog ? (
            <Stack spacing={2} mt={1}>
              <TextField label="Nama brand" value={brandDialog.name} onChange={(event) => setBrandDialog({ ...brandDialog, name: event.target.value })} fullWidth />
              <TextField
                label="Template subtitle"
                value={brandDialog.subtitleTemplate}
                onChange={(event) => setBrandDialog({ ...brandDialog, subtitleTemplate: event.target.value })}
                helperText="Pakai {brand} dan {scene}"
                fullWidth
              />
              <FormControl fullWidth>
                <InputLabel>Font subtitle</InputLabel>
                <Select label="Font subtitle" value={brandDialog.font ?? 'Montserrat'} onChange={(event) => setBrandDialog({ ...brandDialog, font: event.target.value })}>
                  {brandFonts.map((font) => (
                    <MenuItem key={font} value={font}>
                      {font}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Box
                sx={{
                  p: 2,
                  borderRadius: 2,
                  bgcolor: brandDialog.palette?.background ?? '#0b0f19',
                  border: '1px solid rgba(255,255,255,0.12)',
                }}
              >
                <Typography variant="overline" sx={{ color: brandDialog.palette?.text ?? '#f7f3ee', opacity: 0.6 }}>
                  Preview subtitle
                </Typography>
                <Typography
                  sx={{
                    fontFamily: `"${brandDialog.font ?? 'Montserrat'}", sans-serif`,
                    fontWeight: 800,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    fontSize: 19,
                    lineHeight: 1.3,
                    mt: 0.5,
                    color: brandDialog.palette?.text ?? '#f7f3ee',
                  }}
                >
                  {(brandDialog.subtitleTemplate || '{brand} • {scene}')
                    .replace('{brand}', brandDialog.name || 'Saiful Studio')
                    .replace('{scene}', '01')}
                </Typography>
                <Box sx={{ mt: 1.2, display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                  {(brandDialog.highlights?.categories ?? []).slice(0, 4).map((category) => (
                    <Chip
                      key={category.name}
                      size="small"
                      label={category.words?.[0] || category.name}
                      sx={{ bgcolor: `${category.color}33`, color: category.color, fontWeight: 700 }}
                    />
                  ))}
                  <Chip size="small" label="accent" sx={{ bgcolor: brandDialog.palette?.accent, color: brandDialog.palette?.background, fontWeight: 700 }} />
                </Box>
              </Box>
              <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
                {['background', 'secondary', 'accent', 'text'].map((key) => (
                  <Box key={key} sx={{ flex: '1 1 120px' }}>
                    <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
                      {key}
                    </Typography>
                    <TextField
                      type="color"
                      value={brandDialog.palette?.[key] ?? '#000000'}
                      onChange={(event) => setBrandDialog({
                        ...brandDialog,
                        palette: { ...brandDialog.palette, [key]: event.target.value },
                      })}
                      fullWidth
                      size="small"
                    />
                  </Box>
                ))}
              </Stack>

              <Box>
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                  <Typography variant="subtitle2">Kategori highlight subtitle</Typography>
                  <Button
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={() => setBrandDialog({
                      ...brandDialog,
                      highlights: {
                        categories: [...(brandDialog.highlights?.categories ?? []), { name: 'kategori', color: '#ffd166', words: [] }],
                      },
                    })}
                  >
                    Tambah
                  </Button>
                </Stack>
                <Stack spacing={1.5}>
                  {(brandDialog.highlights?.categories ?? []).map((category, index) => (
                    <Stack key={index} direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }}>
                      <TextField
                        size="small"
                        label="Nama"
                        value={category.name}
                        onChange={(event) => {
                          const categories = [...brandDialog.highlights.categories];
                          categories[index] = { ...category, name: event.target.value };
                          setBrandDialog({ ...brandDialog, highlights: { categories } });
                        }}
                        sx={{ width: { sm: 130 } }}
                      />
                      <TextField
                        size="small"
                        type="color"
                        value={category.color}
                        onChange={(event) => {
                          const categories = [...brandDialog.highlights.categories];
                          categories[index] = { ...category, color: event.target.value };
                          setBrandDialog({ ...brandDialog, highlights: { categories } });
                        }}
                        sx={{ width: { sm: 70 } }}
                      />
                      <TextField
                        size="small"
                        label="Kata (pisahkan koma)"
                        value={Array.isArray(category.words) ? category.words.join(', ') : category.words ?? ''}
                        onChange={(event) => {
                          const categories = [...brandDialog.highlights.categories];
                          categories[index] = { ...category, words: event.target.value };
                          setBrandDialog({ ...brandDialog, highlights: { categories } });
                        }}
                        fullWidth
                      />
                      <IconButton
                        color="error"
                        onClick={() => {
                          const categories = brandDialog.highlights.categories.filter((_, i) => i !== index);
                          setBrandDialog({ ...brandDialog, highlights: { categories } });
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  ))}
                </Stack>
              </Box>
            </Stack>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setBrandDialog(null)}>Batal</Button>
          <Button variant="contained" onClick={saveBrand} disabled={busy === 'brand'}>
            Simpan
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(deleteBrand)} onClose={() => setDeleteBrand(null)}>
        <DialogTitle>Hapus brand preset?</DialogTitle>
        <DialogContent>
          <Typography>“{deleteBrand?.name}” tidak bisa dihapus jika masih dipakai proyek.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteBrand(null)}>Batal</Button>
          <Button color="error" variant="contained" onClick={confirmDeleteBrand}>
            Hapus
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={Boolean(toast)} autoHideDuration={3000} onClose={() => setToast('')} message={toast} />
    </Box>
  );
}
