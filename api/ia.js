// Respaldo de la IA del panel: reenvía el pedido a Pollinations (gratis, sin clave) desde
// el servidor, para cuando la conexión de la usuaria llegó al límite gratis (1 respuesta cada ~45 s).
// Solo responde a una sesión de admin del panel (verifica el token de Supabase).
// El texto del pedido lo arma js/alve.js (AD.ia).

const IA_URL = 'https://text.pollinations.ai/openai';

async function esAdmin(token) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key || !token) return false;
  try {
    const r = await fetch(url + '/rest/v1/rpc/es_admin', { method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: '{}' });
    return r.ok && (await r.json()) === true;
  } catch (e) { return false; }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usá POST.' });

  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!(await esAdmin(token))) return res.status(401).json({ error: 'Tu sesión venció. Salí y volvé a entrar al panel.' });

  const body = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch (e) { return {}; } })() : (req.body || {});
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .filter(m => m && (m.role === 'system' || m.role === 'user') && typeof m.content === 'string')
    .slice(0, 4).map(m => ({ role: m.role, content: m.content.slice(0, 6000) }));
  if (!messages.length) return res.status(400).json({ error: 'Falta el texto.' });

  try {
    const r = await fetch(IA_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'openai', messages, response_format: { type: 'json_object' } }) });
    if (!r.ok) return res.status(503).json({ error: 'La IA gratis está ocupada.', espera: parseInt(r.headers.get('retry-after'), 10) || 45 });
    const j = await r.json();
    const content = (((j.choices || [])[0] || {}).message || {}).content || '';
    if (!content) return res.status(502).json({ error: 'La IA no respondió.' });
    return res.status(200).json({ content });
  } catch (e) {
    return res.status(502).json({ error: 'La IA no respondió.' });
  }
}
