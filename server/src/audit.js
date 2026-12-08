import { q, nowIso, uid } from './db.js';

export function audit(req, action, target = '', meta = {}) {
  try {
    q.run(
      'INSERT INTO audit_logs (id, user_id, actor_email, action, target, meta, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      uid(),
      req.user?.id ?? null,
      req.user?.email ?? 'system',
      action,
      target,
      JSON.stringify(meta ?? {}),
      nowIso(),
    );
  } catch (error) {
    console.error('[audit] failed', error.message);
  }
}
