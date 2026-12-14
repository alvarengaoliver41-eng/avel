// Respaldo de la IA del panel: reenvía el pedido a Pollinations (gratis, sin clave) desde
// el servidor, para cuando la conexión de la usuaria llegó al límite gratis (1 respuesta cada ~45 s).
// Solo responde a una sesión de admin del panel (verifica el token de Supabase).
// El texto del pedido lo arma js/alve.js (AD.ia).
// Con { buscar: 'nombre' } busca el producto en INCIDecoder (ingredientes reales) y devuelve lo que encontró.

const IA_URL = 'https://text.pollinations.ai/openai';

async function esAdmin(token) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key || !token) return false;
  try {
    const r = await fetch(url + '/rest/v1/rpc/es_admin', { method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: '{}' });
    return r.ok && (await r.json()) === true;
  } catch (e) { return false; }
}

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const INCI = 'https://incidecoder.com';
const plano = h => String(h || '').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#x?[0-9a-f]+;/gi, ' ')
  .replace(/\u200b/g, '').replace(/\s+/g, ' ').trim();
const pedir = async (url, ms) => {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms || 8000);
  try { const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'en,es;q=0.8' }, redirect: 'follow', signal: c.signal }); return r.ok ? { html: await r.text(), url: r.url } : null; }
  catch (e) { return null; } finally { clearTimeout(t); }
};
const palabras = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 1);

// Busca el producto en INCIDecoder y devuelve marca, nombre, descripción e ingredientes.
async function buscarProducto(nombre) {
  const q = String(nombre || '').slice(0, 150);
  const bus = await pedir(INCI + '/search?query=' + encodeURIComponent(q));
  if (!bus) return null;
  const base = new URL(bus.url).origin;
  const links = [...new Set([...bus.html.matchAll(/href="(\/products\/[a-z0-9-]+)"/g)].map(m => m[1]).filter(l => l !== '/products/create'))].slice(0, 12);
  if (!links.length) return null;
  const qw = palabras(q);
  // Cuántas palabras de lo que escribió coinciden; a igual puntaje gana el orden de INCIDecoder.
  const puntaje = l => { const lw = palabras(l.replace('/products/', '')); return qw.filter(w => lw.includes(w)).length - lw.filter(w => !qw.includes(w) && !/^\d+$/.test(w)).length * 0.1; };
  const mejor = links.map((l, i) => ({ l, p: puntaje(l) - i * 0.001 })).sort((a, b) => b.p - a.p)[0].l;
  if (puntaje(mejor) < Math.min(2, qw.length)) return null;
  const pg = await pedir(base + mejor);
  if (!pg) return null;
  const h = pg.html;
  const uno = re => { const m = re.exec(h); return m ? plano(m[1]) : ''; };
  const marca = uno(/id="product-brand-title"[^>]*>([\s\S]*?)<\/(?:a|span|div)>/);
  const titulo = uno(/id="product-title"[^>]*>([\s\S]*?)<\/(?:span|h1|div)>/);
  const detalle = uno(/id="product-details"[^>]*>([\s\S]*?)<\/div>/);
  const lista = uno(/id="showmore-section-ingredlist-short"([\s\S]*?)<\/div>/).replace(/^[^>]*>/, '').replace(/\s+,/g, ',').replace(/\[(more|less)\]/g, '').trim();
  const todo = plano(h);
  const i = todo.indexOf('Skim through');
  const resumen = i >= 0 ? todo.slice(i + 12, i + 1600).replace(/\[(more|less)\]/g, '').trim() : '';
  if (!titulo) return null;
  return { fuente: 'INCIDecoder', url: 'https://incidecoder.com' + mejor, marca, nombre: titulo, detalle: detalle.slice(0, 500), ingredientes: lista.slice(0, 1500), funciones: resumen };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usá POST.' });

  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!(await esAdmin(token))) return res.status(401).json({ error: 'Tu sesión venció. Salí y volvé a entrar al panel.' });

  const body = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch (e) { return {}; } })() : (req.body || {});
  if (body.buscar) {
    try { return res.status(200).json({ info: await buscarProducto(body.buscar) }); }
    catch (e) { return res.status(200).json({ info: null }); }
  }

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
