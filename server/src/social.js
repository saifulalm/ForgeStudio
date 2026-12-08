import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { PROJECTS_DIR, getSetting, nowIso, q, uid } from './db.js';

export const PLATFORMS = {
  youtube: {
    label: 'YouTube',
    color: '#ff0033',
    fields: [{ key: 'channelTitle', label: 'Nama channel', required: false }],
    hint: 'Access token OAuth 2.0 dengan scope youtube.upload dan refresh token.',
  },
  facebook: {
    label: 'Facebook',
    color: '#1877f2',
    fields: [{ key: 'pageId', label: 'Page ID', required: true }],
    hint: 'Page access token dari Meta Graph API (pages_manage_posts, pages_read_engagement).',
  },
  instagram: {
    label: 'Instagram',
    color: '#e1306c',
    fields: [{ key: 'igUserId', label: 'Instagram Business User ID', required: true }],
    hint: 'Token Meta dengan scope instagram_content_publish. Video harus bisa diakses publik.',
  },
  tiktok: {
    label: 'TikTok',
    color: '#25f4ee',
    fields: [],
    hint: 'Access token dari TikTok Content Posting API (video.publish).',
  },
  x: {
    label: 'X / Twitter',
    color: '#111111',
    fields: [],
    hint: 'User access token OAuth 2.0 dengan scope tweet.write dan media.write.',
  },
  linkedin: {
    label: 'LinkedIn',
    color: '#0a66c2',
    fields: [{ key: 'ownerUrn', label: 'Owner URN (urn:li:organization:...)', required: true }],
    hint: 'Token dengan scope w_member_social atau w_organization_social.',
  },
  telegram: {
    label: 'Telegram',
    color: '#229ed9',
    fields: [{ key: 'chatId', label: 'Chat / channel ID', required: true }],
    hint: 'Bot token dari @BotFather; bot harus admin di channel tujuan.',
  },
};

function secretKey() {
  const row = q.get("SELECT value FROM settings WHERE key = 'secret'");
  if (row?.value) {
    const parsed = JSON.parse(row.value);
    if (parsed?.key) return Buffer.from(parsed.key, 'base64');
  }
  const key = crypto.randomBytes(32);
  q.run(
    "INSERT INTO settings (key, value) VALUES ('secret', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    JSON.stringify({ key: key.toString('base64') }),
  );
  return key;
}

export function encryptToken(plain) {
  if (!plain) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', secretKey(), iv);
  const data = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  return [iv.toString('base64'), cipher.getAuthTag().toString('base64'), data.toString('base64')].join('.');
}

export function decryptToken(stored) {
  if (!stored) return '';
  const [iv, tag, data] = String(stored).split('.');
  const decipher = crypto.createDecipheriv('aes-256-gcm', secretKey(), Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64')), decipher.final()]).toString('utf8');
}

export function publicAccount(row) {
  return {
    id: row.id,
    platform: row.platform,
    label: row.label,
    accountName: row.account_name,
    config: row.config ? JSON.parse(row.config) : {},
    status: row.status,
    tokenExpiresAt: row.token_expires_at,
    hasToken: Boolean(row.access_token),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function videoFileFor(project) {
  if (!project.output_url) return null;
  const rel = project.output_url.replace(/^\/media\//, '');
  const full = path.join(PROJECTS_DIR, rel.replace(/^projects\//, ''));
  return fs.existsSync(full) ? full : null;
}

function ensureToken(account) {
  const token = decryptToken(account.access_token);
  if (!token) throw new Error(`${PLATFORMS[account.platform]?.label ?? account.platform}: access token belum diisi.`);
  return token;
}

async function apiError(response, label) {
  let detail = '';
  try {
    detail = (await response.text()).slice(0, 400);
  } catch {
    detail = response.statusText;
  }
  throw new Error(`${label} menolak permintaan (${response.status}): ${detail}`);
}

async function publishYouTube(account, file, caption) {
  const token = ensureToken(account);
  const size = fs.statSync(file).size;
  const init = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json; charset=UTF-8',
      'x-upload-content-type': 'video/mp4',
      'x-upload-content-length': String(size),
    },
    body: JSON.stringify({
      snippet: { title: caption.slice(0, 100) || 'StoryForge Studio', description: caption },
      status: { privacyStatus: getSetting('render').youtubePrivacy || 'private' },
    }),
  });
  if (!init.ok) await apiError(init, 'YouTube');
  const uploadUrl = init.headers.get('location');
  if (!uploadUrl) throw new Error('YouTube tidak mengembalikan URL upload.');
  const upload = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'content-type': 'video/mp4', 'content-length': String(size) },
    body: fs.createReadStream(file),
    duplex: 'half',
  });
  if (!upload.ok) await apiError(upload, 'YouTube');
  const data = await upload.json();
  return { remoteId: data.id, remoteUrl: `https://youtu.be/${data.id}` };
}

async function publishFacebook(account, file, caption) {
  const token = ensureToken(account);
  const config = account.config ? JSON.parse(account.config) : {};
  if (!config.pageId) throw new Error('Facebook: Page ID belum diisi.');
  const form = new FormData();
  form.append('access_token', token);
  form.append('description', caption);
  form.append('source', new Blob([fs.readFileSync(file)], { type: 'video/mp4' }), 'storyforge.mp4');
  const response = await fetch(`https://graph-video.facebook.com/v20.0/${config.pageId}/videos`, { method: 'POST', body: form });
  if (!response.ok) await apiError(response, 'Facebook');
  const data = await response.json();
  return { remoteId: data.id, remoteUrl: `https://facebook.com/${data.id}` };
}

async function publishInstagram(account, file, caption) {
  const token = ensureToken(account);
  const config = account.config ? JSON.parse(account.config) : {};
  if (!config.igUserId) throw new Error('Instagram: IG User ID belum diisi.');
  const publicBase = getSetting('render').publicBaseUrl;
  if (!publicBase) throw new Error('Instagram butuh URL publik. Isi "Public base URL" di Settings → Render.');
  const videoUrl = new URL(account.videoPath, publicBase).toString();
  const create = await fetch(`https://graph.facebook.com/v20.0/${config.igUserId}/media`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ media_type: 'REELS', video_url: videoUrl, caption, access_token: token }),
  });
  if (!create.ok) await apiError(create, 'Instagram');
  const container = await create.json();
  const publish = await fetch(`https://graph.facebook.com/v20.0/${config.igUserId}/media_publish`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ creation_id: container.id, access_token: token }),
  });
  if (!publish.ok) await apiError(publish, 'Instagram');
  const data = await publish.json();
  return { remoteId: data.id, remoteUrl: `https://instagram.com/p/${data.id}` };
}

async function publishTikTok(account, file, caption) {
  const token = ensureToken(account);
  const size = fs.statSync(file).size;
  const init = await fetch('https://open.tiktokapis.com/v2/post/publish/video/init/', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json; charset=UTF-8' },
    body: JSON.stringify({
      post_info: { title: caption.slice(0, 150), privacy_level: 'SELF_ONLY' },
      source_info: { source: 'FILE_UPLOAD', video_size: size, chunk_size: size, total_chunk_count: 1 },
    }),
  });
  if (!init.ok) await apiError(init, 'TikTok');
  const data = await init.json();
  const uploadUrl = data?.data?.upload_url;
  if (!uploadUrl) throw new Error('TikTok tidak mengembalikan URL upload: ' + JSON.stringify(data).slice(0, 200));
  const upload = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'content-type': 'video/mp4', 'content-range': `bytes 0-${size - 1}/${size}` },
    body: fs.readFileSync(file),
  });
  if (!upload.ok) await apiError(upload, 'TikTok');
  return { remoteId: data.data.publish_id, remoteUrl: null };
}

async function publishX(account, file, caption) {
  const token = ensureToken(account);
  const form = new FormData();
  form.append('media', new Blob([fs.readFileSync(file)], { type: 'video/mp4' }), 'storyforge.mp4');
  form.append('media_category', 'tweet_video');
  form.append('media_type', 'video/mp4');
  const media = await fetch('https://api.x.com/2/media/upload', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
    body: form,
  });
  if (!media.ok) await apiError(media, 'X');
  const mediaData = await media.json();
  const mediaId = mediaData?.data?.id ?? mediaData?.media_id_string;
  if (!mediaId) throw new Error('X tidak mengembalikan media id: ' + JSON.stringify(mediaData).slice(0, 200));
  const tweet = await fetch('https://api.x.com/2/tweets', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ text: caption.slice(0, 280), media: { media_ids: [String(mediaId)] } }),
  });
  if (!tweet.ok) await apiError(tweet, 'X');
  const data = await tweet.json();
  return { remoteId: data?.data?.id, remoteUrl: `https://x.com/i/web/status/${data?.data?.id}` };
}

async function publishLinkedIn(account, file, caption) {
  const token = ensureToken(account);
  const config = account.config ? JSON.parse(account.config) : {};
  if (!config.ownerUrn) throw new Error('LinkedIn: Owner URN belum diisi.');
  const init = await fetch('https://api.linkedin.com/rest/videos?action=initializeUpload', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      'linkedin-version': '202405',
      'x-restli-protocol-version': '2.0.0',
    },
    body: JSON.stringify({ initializeUploadRequest: { owner: config.ownerUrn, fileSizeBytes: fs.statSync(file).size } }),
  });
  if (!init.ok) await apiError(init, 'LinkedIn');
  const upload = (await init.json())?.value;
  const instruction = upload?.uploadInstructions?.[0];
  if (!instruction) throw new Error('LinkedIn tidak mengembalikan instruksi upload.');
  const put = await fetch(instruction.uploadUrl, {
    method: 'PUT',
    headers: { 'content-type': 'application/octet-stream' },
    body: fs.readFileSync(file),
  });
  if (!put.ok) await apiError(put, 'LinkedIn');
  const finalize = await fetch('https://api.linkedin.com/rest/videos?action=finalizeUpload', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      'linkedin-version': '202405',
    },
    body: JSON.stringify({ finalizeUploadRequest: { video: upload.video, uploadToken: '', uploadedPartIds: [instruction.firstByte + '-' + instruction.lastByte] } }),
  });
  if (!finalize.ok) await apiError(finalize, 'LinkedIn');
  const post = await fetch('https://api.linkedin.com/rest/posts', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      'linkedin-version': '202405',
      'x-restli-protocol-version': '2.0.0',
    },
    body: JSON.stringify({
      author: config.ownerUrn,
      commentary: caption,
      visibility: 'PUBLIC',
      distribution: { feedDistribution: 'MAIN_FEED' },
      content: { media: { id: upload.video } },
    }),
  });
  if (!post.ok) await apiError(post, 'LinkedIn');
  return { remoteId: post.headers.get('x-restli-id'), remoteUrl: null };
}

async function publishTelegram(account, file, caption) {
  const token = ensureToken(account);
  const config = account.config ? JSON.parse(account.config) : {};
  if (!config.chatId) throw new Error('Telegram: Chat ID belum diisi.');
  const form = new FormData();
  form.append('chat_id', config.chatId);
  form.append('caption', caption.slice(0, 1024));
  form.append('supports_streaming', 'true');
  form.append('video', new Blob([fs.readFileSync(file)], { type: 'video/mp4' }), 'storyforge.mp4');
  const response = await fetch(`https://api.telegram.org/bot${token}/sendVideo`, { method: 'POST', body: form });
  if (!response.ok) await apiError(response, 'Telegram');
  const data = await response.json();
  const messageId = data?.result?.message_id;
  return { remoteId: messageId ? String(messageId) : null, remoteUrl: null };
}

const ADAPTERS = {
  youtube: publishYouTube,
  facebook: publishFacebook,
  instagram: publishInstagram,
  tiktok: publishTikTok,
  x: publishX,
  linkedin: publishLinkedIn,
  telegram: publishTelegram,
};

export async function publishToPlatform({ account, file, caption, publicVideoPath }) {
  const adapter = ADAPTERS[account.platform];
  if (!adapter) throw new Error('Platform tidak didukung: ' + account.platform);
  const enriched = { ...account, videoPath: publicVideoPath };
  return adapter(enriched, file, String(caption ?? '').trim());
}

export function recordPost({ projectId, userId, platform, accountId, caption }) {
  const id = uid();
  q.run(
    'INSERT INTO social_posts (id, project_id, user_id, platform, account_id, caption, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    id, projectId, userId, platform, accountId ?? null, caption ?? '', 'queued', nowIso(),
  );
  return q.get('SELECT * FROM social_posts WHERE id = ?', id);
}

export function finishPost(id, { status, remoteId, remoteUrl, error }) {
  q.run(
    'UPDATE social_posts SET status = ?, remote_id = ?, remote_url = ?, error = ?, published_at = ? WHERE id = ?',
    status, remoteId ?? null, remoteUrl ?? null, error ?? null, status === 'published' ? nowIso() : null, id,
  );
  return q.get('SELECT * FROM social_posts WHERE id = ?', id);
}

export function mapPost(row) {
  if (!row) return null;
  return {
    id: row.id,
    projectId: row.project_id,
    projectTitle: row.project_title ?? null,
    userId: row.user_id,
    platform: row.platform,
    accountId: row.account_id,
    caption: row.caption,
    status: row.status,
    remoteId: row.remote_id,
    remoteUrl: row.remote_url,
    error: row.error,
    createdAt: row.created_at,
    publishedAt: row.published_at,
  };
}
