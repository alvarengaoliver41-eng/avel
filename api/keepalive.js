// Cron diario de Vercel: hace una consulta mínima para que Supabase (plan gratis) no pause el proyecto.
export default async function handler(req, res) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return res.status(500).json({ ok: false, error: 'Faltan SUPABASE_URL y SUPABASE_ANON_KEY' });
  try {
    const r = await fetch(url + '/rest/v1/rpc/keepalive', { method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: '{}' });
    return res.status(r.ok ? 200 : 502).json({ ok: r.ok, status: r.status });
  } catch (e) {
    return res.status(502).json({ ok: false, error: String(e && e.message || e) });
  }
}
