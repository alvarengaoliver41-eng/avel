// alve · capa de datos. Único lugar que habla con Supabase; la usan la tienda y el panel.
(function () {
  'use strict';
  const C = window.ALVE_CONFIG || {};
  const sb = window.supabase.createClient(C.url, C.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'alve-admin-auth' }
  });

  const A = { sb };
  const subs = [];
  A.subscribe = fn => { subs.push(fn); return () => { const i = subs.indexOf(fn); if (i > -1) subs.splice(i, 1); }; };
  const emit = () => subs.slice().forEach(fn => { try { fn(); } catch (e) { console.error(e); } });

  // ───────── formato ─────────
  const miles = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  A.fmt = n => '₲ ' + miles(n);
  A.num = miles;
  A.norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  A.tel = t => String(t || '').replace(/\D/g, '').replace(/^(595|0)/, '').slice(-9);
  A.telLindo = t => { const d = A.tel(t); return d.length === 9 ? '+595 ' + d.slice(0, 3) + ' ' + d.slice(3, 6) + ' ' + d.slice(6) : (t || ''); };
  A.wa = (numero, texto) => { const d = A.tel(numero); if (d.length !== 9) return ''; return 'https://wa.me/595' + d + (texto ? '?text=' + encodeURIComponent(texto) : ''); };
  A.abrir = url => { if (url) window.open(url, '_blank', 'noopener'); };
  A.plantilla = (tpl, vars) => String(tpl || '').replace(/\{(\w+)\}/g, (m, k) => vars[k] != null ? vars[k] : m);
  A.uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));

  // ───────── constantes de la marca ─────────
  // Logo del banco según el nombre cargado en «Tu tienda» (vacío si no lo tenemos).
  A.bancoLogo = nombre => { const k = A.norm(nombre || ''); return k.includes('sudameris') ? '/img/marcas/sudameris.svg' : k.includes('continental') ? '/img/marcas/continental.jpg' : ''; };
  A.STEPS = ['Limpieza', 'Tónico', 'Sérum', 'Crema', 'Protector'];
  A.NEEDS = [['poros', 'Poros'], ['manchas', 'Manchas'], ['hidratacion', 'Hidratación'], ['acne', 'Acné'], ['glow', 'Glow']];
  A.needKey = label => { const n = A.norm(label); const f = A.NEEDS.find(([k, l]) => k === n || A.norm(l) === n); return f ? f[0] : n; };
  A.needLabel = k => { const f = A.NEEDS.find(x => x[0] === k); return f ? f[1] : 'Básicos'; };

  // Valores de "Tu tienda" cuando todavía no se cargó nada en el panel.
  A.DEF = {
    whatsapp: '', instagram: '@alve.skin', horario: 'Atención 24 horas', email: '', razon: '', ruc: '',
    topbarOn: true, topbarText: 'Productos 100% originales · de los únicos distribuidores autorizados',
    seoTitle: 'alve · Skincare coreano original en Paraguay', seoDesc: 'medicube y las marcas coreanas que amás, 100% originales, de los únicos distribuidores autorizados.', seoPhoto: '',
    heroEyebrow: 'SKINCARE COREANO · 100% ORIGINAL', heroTitle: 'Tu rutina coreana, ahora en Paraguay.', heroSub: 'Productos originales de medicube y las marcas que amás, explicados simple y con entrega en todo el país.', heroCta: 'Comprar ahora', heroProduct: '', heroBadge: 'EL MÁS PEDIDO', heroPhoto: '',
    sections: [['Comprá por tu necesidad', 'on', 'needs'], ['Más vendidos', 'on', 'best'], ['Por qué alve', 'on', 'trust'], ['Test de piel', 'on', 'test'], ['Rutinas armadas', 'on', 'packs'], ['Reseñas reales', 'on', 'reviews']].map(([t, vis, id]) => ({ t, vis, id })),
    needsTitle: '¿Qué querés mejorar?', needs: [['Poros', 'Más finos y limpios.'], ['Manchas', 'Tono más parejo.'], ['Hidratación', 'Piel jugosa, sin brillo.'], ['Acné', 'Menos granitos, más calma.'], ['Glow', 'Luz natural y firmeza.']].map(([t, d]) => ({ t, d, foto: '' })),
    bestTitle: 'Lo que más se llevan.', bestMode: 'Automático por ventas', best: [],
    testOn: true, testTitle: 'Tu rutina ideal, armada con IA.', testCta: 'Agregar rutina completa',
    trustTitle: 'Comprá tranquila.', trust: [['100% originales.', 'Trabajamos solo con los únicos distribuidores autorizados. Cada producto llega sellado, con lote y vencimiento visibles.'], ['Así llega tu pedido.', 'Lo enviamos con la transportadora que vos elijas y te pasamos el seguimiento por WhatsApp. Pagás por transferencia, antes del envío.'], ['Te ayudamos a elegir.', '¿Dudás entre dos productos? Escribinos por WhatsApp y te responde una persona, no un bot.']].map(([t, d]) => ({ t, d })),
    revTitle: 'Lo que cuentan nuestras clientas.', reviews: [],
    pSkinCheck: true, pPack: true, pReview: true, pRoutine: true,
    pOriginal: 'Original garantizado. Llega sellado, con lote y vencimiento visibles.', pCambios: 'Cambios en 7 días si llega dañado o no es lo que pediste.',
    faq: [['¿Es original?', 'Sí. Trabajamos solo con los únicos distribuidores autorizados. Llega sellado, con lote y vencimiento visibles.'], ['¿Cómo pago?', 'Por transferencia bancaria. El pago es antes del envío: transferís el total y nos mandás el comprobante por WhatsApp.'], ['¿Cómo me llega?', 'Lo enviamos con la transportadora que elijas y te pasamos el seguimiento por WhatsApp.'], ['¿Y si no sé si me sirve?', 'Escribinos por WhatsApp. Te decimos con honestidad si es para tu piel.']].map(([q, a]) => ({ q, a })),
    packsTitle: 'Todo junto, pagás menos.', packsSub: 'Productos que funcionan bien juntos, a menor precio que comprándolos por separado.', packsSave: true,
    bank: 'Sudameris', holder: 'Alex Agustin Vera Cabral', account: '5632401', ci: '5478433', alias: '+595 971 745 277',
    transferNote: 'El pago es anticipado: transferí el total y mandanos el comprobante por WhatsApp. Apenas se acredita, preparamos tu pedido.',
    carrierMode: 'Opcional', carriers: [],
    fRef: 'Opcional', remember: true, coupon: true, ctaConfirm: 'Confirmar pedido', thanks: 'Gracias por tu pedido.',
    msgNew: 'Hola, soy {nombre}. Acabo de hacer el pedido {pedido} por {total}: {productos}. Te paso el comprobante de la transferencia.',
    msgConfirm: 'Hola {nombre}, te escribimos de alve por tu pedido {pedido} de {total}. ¿Nos pasás el comprobante de la transferencia cuando puedas?',
    msgSent: 'Hola {nombre}, tu pedido {pedido} ya salió. Te pasamos el seguimiento por acá.',
    msgCart: 'Hola {nombre}, soy de alve. Vi que dejaste {productos} en el carrito. ¿Te quedó alguna duda? Te lo guardamos acá: {link}',
    polCambios: '', polPriv: '', polTerms: ''
  };

  const cfgMerge = raw => { const c = { ...A.DEF }; Object.entries(raw || {}).forEach(([k, v]) => { if (v !== '' && v != null) c[k] = v; }); return c; };

  // ───────── errores en español ─────────
  function fail(err, fallback) {
    const raw = (err && (err.message || '')) + ' ' + ((err && err.details) || '');
    const e = new Error(raw);
    let m = fallback || 'No se pudo completar. Revisá tu conexión e intentá de nuevo.';
    let mm;
    if ((mm = /stock_insuficiente: ([^\n]+)/.exec(raw))) m = 'No nos queda stock suficiente de ' + mm[1].trim() + '. Bajá la cantidad o quitalo del carrito.';
    else if ((mm = /cupon_invalido: ([^\n]+)/.exec(raw))) m = mm[1].trim();
    else if (/producto_no_disponible/.test(raw)) m = 'Un producto de tu carrito ya no está disponible. Quitalo y probá de nuevo.';
    else if (/carrito_vacio/.test(raw)) m = 'Tu carrito está vacío.';
    else if (/datos_invalidos/.test(raw)) m = 'Revisá tus datos: falta completar algo.';
    else if (/Invalid login credentials/i.test(raw)) m = 'Usuario o contraseña incorrectos.';
    else if (err && (err.code === '42501' || err.code === 'PGRST301')) m = 'Tu cuenta no tiene permiso para hacer esto.';
    else if (err && err.code === '23505') m = 'Ya existe uno con ese código.';
    else if (/Failed to fetch|NetworkError|Load failed/i.test(raw)) m = 'No se pudo conectar. Revisá tu conexión.';
    e.userMessage = m;
    return e;
  }
  A.fail = fail;
  const ok = (r, fb) => { if (r.error) throw fail(r.error, fb); return r.data; };

  // ───────── catálogo público ─────────
  const CACHE = 'alve-catalogo-v1';
  A.data = { loaded: false, productos: [], packs: [], cfg: cfgMerge(null), error: null };
  try { const c = JSON.parse(sessionStorage.getItem(CACHE) || 'null'); if (c) Object.assign(A.data, armar(c), { loaded: true }); } catch (e) { /* sin caché */ }

  function armarProducto(p) {
    return {
      id: p.id, brand: p.marca, name: p.nombre, short: p.corto, price: p.precio, was: p.tachado > p.precio ? p.tachado : 0,
      stock: p.stock, alerta: p.alerta, tone: p.tono || 'rosa', step: p.paso, stepName: A.STEPS[(p.paso || 1) - 1], size: p.tamano,
      skin: p.pieles || [], needs: p.necesidades || [], need: (p.necesidades || [])[0] || 'todas',
      detalle: p.detalle || {}, fotos: p.fotos || [], foto: (p.fotos || [])[0] || '', vendidos: p.vendidos || 0, activo: p.activo
    };
  }
  function armarPack(k, productos) {
    const byId = id => productos.find(p => p.id === id);
    const items = (k.items || []).filter(byId);
    const sum = items.reduce((a, id) => a + byId(id).price, 0);
    const stock = items.length ? Math.min(...items.map(id => byId(id).stock)) : 0;
    return { id: k.id, name: k.nombre, desc: k.descripcion, items, price: k.precio, sum, save: Math.max(0, sum - k.precio), tone: k.tono || 'rosa', foto: k.foto || '', stock, vendidos: k.vendidos || 0, activo: k.activo };
  }
  function armar(raw) {
    const productos = (raw.productos || []).map(armarProducto);
    const packs = (raw.packs || []).map(k => armarPack(k, productos)).filter(k => k.items.length >= 2);
    return { productos, packs, cfg: cfgMerge(raw.cfg) };
  }
  A.armarProducto = armarProducto;

  A.cargarTienda = async function () {
    try {
      const [p, k, c] = await Promise.all([
        sb.from('productos').select('*').eq('activo', true).order('orden').order('created_at'),
        sb.from('packs').select('*').eq('activo', true).order('orden').order('created_at'),
        sb.from('config').select('valor').eq('clave', 'tienda').maybeSingle()
      ]);
      const raw = { productos: ok(p), packs: ok(k), cfg: (ok(c) || {}).valor || {} };
      try { sessionStorage.setItem(CACHE, JSON.stringify(raw)); } catch (e) { /* lleno */ }
      Object.assign(A.data, armar(raw), { loaded: true, error: null });
    } catch (e) {
      A.data.error = e.userMessage || 'No se pudo cargar la tienda.';
      A.data.loaded = true;
    }
    emit();
    return A.data;
  };

  // ───────── carrito (en este navegador) ─────────
  const CART = 'alve-carrito';
  A.cart = {
    get() { try { const c = JSON.parse(localStorage.getItem(CART) || 'null'); return c && Array.isArray(c.items) ? c : { id: A.uuid(), items: [] }; } catch (e) { return { id: A.uuid(), items: [] }; } },
    save(c) { try { localStorage.setItem(CART, JSON.stringify(c)); } catch (e) { /* privado */ } },
    clear() { try { localStorage.removeItem(CART); } catch (e) { /* privado */ } }
  };

  // ───────── acciones de la tienda ─────────
  A.crearPedido = async payload => ok(await sb.rpc('crear_pedido', { p: payload }), 'No pudimos registrar tu pedido. Intentá de nuevo o escribinos por WhatsApp.');
  A.calcularCupon = async (codigo, subtotal, telefono) => ok(await sb.rpc('calcular_cupon', { p_codigo: codigo, p_subtotal: subtotal, p_telefono: telefono || '' }));
  A.guardarCarrito = payload => sb.rpc('guardar_carrito', { p: payload }).then(() => {}, () => {});
  A.obtenerCarrito = async id => { const r = await sb.rpc('obtener_carrito', { p_id: id }); return r.error ? [] : (r.data || []); };
  const SES = 'alve-sesion';
  A.sesion = () => { let s = ''; try { s = localStorage.getItem(SES) || ''; if (!s) { s = A.uuid(); localStorage.setItem(SES, s); } } catch (e) { s = A.uuid(); } return s; };
  A.evento = tipo => { sb.rpc('registrar_evento', { p_tipo: tipo, p_sesion: A.sesion() }).then(() => {}, () => {}); };

  // ───────── panel: sesión ─────────
  const DOM = '@alve.invalid';
  A.auth = {
    user: null, admin: false,
    async init() {
      const r = await sb.auth.getSession();
      const u = r.data && r.data.session && r.data.session.user;
      return u ? this._check(u) : null;
    },
    async _check(u) {
      const r = await sb.from('admins').select('user_id,nombre').eq('user_id', u.id).maybeSingle();
      if (r.error || !r.data) { await sb.auth.signOut(); throw fail({ message: '' }, 'Esta cuenta no es del panel de alve.'); }
      this.user = u; this.admin = true; this.nombre = r.data.nombre || '';
      return u;
    },
    async login(usuario, pass) {
      const email = usuario.includes('@') ? usuario.trim() : usuario.trim().toLowerCase() + DOM;
      const r = await sb.auth.signInWithPassword({ email, password: pass });
      if (r.error) throw fail(r.error, 'No se pudo entrar.');
      return this._check(r.data.user);
    },
    async logout() { await sb.auth.signOut(); this.user = null; this.admin = false; location.reload(); }
  };

  // ───────── panel: datos ─────────
  const AD = A.admin = { cache: { pedidos: null, productos: null, packs: null, cupones: null, carritos: null, clientas: null, cfg: null, eventos: null }, tick: 0 };
  const bump = () => { AD.tick++; emit(); };
  AD.refresh = bump;

  AD.cargarPedidos = async () => {
    const r = await sb.from('pedidos').select('*').order('created_at', { ascending: false }).limit(2000);
    AD.cache.pedidos = ok(r); bump(); return AD.cache.pedidos;
  };
  AD.actualizarPedido = async (id, estado, nota) => {
    const p = (AD.cache.pedidos || []).find(x => x.id === id);
    const hist = [...((p && p.historial) || []), { t: nota || ('Marcado como ' + estado), at: new Date().toISOString() }];
    const r = await sb.from('pedidos').update({ estado, historial: hist }).eq('id', id).select().single();
    const row = ok(r);
    // si se cancela, devolvemos el stock
    if (estado === 'cancelado' && p && p.estado !== 'cancelado') await AD.devolverStock(row.items);
    AD.cache.pedidos = (AD.cache.pedidos || []).map(x => x.id === id ? row : x); bump();
    return row;
  };
  // Borra un pedido como si nunca hubiera existido: si no estaba cancelado devuelve el stock,
  // y si usó un cupón le descuenta ese uso.
  AD.borrarPedido = async id => {
    const p = (AD.cache.pedidos || []).find(x => x.id === id);
    if (!p) return;
    ok(await sb.from('pedidos').delete().eq('id', id), 'No se pudo borrar el pedido.');
    if (p.estado !== 'cancelado') await AD.devolverStock(p.items);
    if (p.cupon) {
      const c = ok(await sb.from('cupones').select('codigo,usos').eq('codigo', p.cupon).maybeSingle());
      if (c && c.usos > 0) { await sb.from('cupones').update({ usos: c.usos - 1 }).eq('codigo', c.codigo); if (AD.cache.cupones) await AD.cargarCupones(); }
    }
    AD.cache.pedidos = (AD.cache.pedidos || []).filter(x => x.id !== id); bump();
  };
  AD.devolverStock = async items => {
    const suma = {};
    (items || []).forEach(l => { const q = l.cantidad || 1; (l.tipo === 'pack' ? (l.items || []) : [l.id]).forEach(id => { suma[id] = (suma[id] || 0) + q; }); });
    const prods = ok(await sb.from('productos').select('id,stock,vendidos'));
    for (const [id, q] of Object.entries(suma)) {
      const p = prods.find(x => x.id === id); if (!p) continue;
      await sb.from('productos').update({ stock: p.stock + q, vendidos: Math.max(0, (p.vendidos || 0) - q) }).eq('id', id);
    }
    await AD.cargarProductos();
  };

  AD.cargarProductos = async () => {
    const r = await sb.from('productos').select('*').order('orden').order('created_at');
    AD.cache.productos = ok(r); bump(); return AD.cache.productos;
  };
  AD.guardarProducto = async row => {
    row.updated_at = new Date().toISOString();
    const r = await sb.from('productos').upsert(row).select().single();
    const saved = ok(r, 'No se pudo guardar el producto.');
    const list = AD.cache.productos || [];
    AD.cache.productos = list.some(x => x.id === saved.id) ? list.map(x => x.id === saved.id ? saved : x) : [...list, saved];
    bump(); return saved;
  };
  // Borra un producto para siempre (los pedidos viejos guardan su copia, no se afectan).
  // No deja borrarlo si está dentro de un pack.
  AD.borrarProducto = async id => {
    const packs = AD.cache.packs || ok(await sb.from('packs').select('id,nombre,items'));
    const en = packs.filter(k => (k.items || []).includes(id));
    if (en.length) throw fail({ message: '' }, 'Este producto está en ' + (en.length === 1 ? 'el pack «' + en[0].nombre + '»' : 'los packs ' + en.map(k => '«' + k.nombre + '»').join(', ')) + '. Sacalo del pack o borrá el pack primero (en Descuentos y packs).');
    const p = (AD.cache.productos || []).find(x => x.id === id);
    ok(await sb.from('productos').delete().eq('id', id), 'No se pudo borrar el producto.');
    const paths = ((p && p.fotos) || []).map(u => (String(u).split('/alve-fotos/')[1] || '').split('?')[0]).filter(Boolean);
    if (paths.length) sb.storage.from('alve-fotos').remove(paths).then(() => {}, () => {});
    AD.cache.productos = (AD.cache.productos || []).filter(x => x.id !== id); bump();
  };

  // Completa la ficha con IA gratis y sin clave (Pollinations).
  // Primero pide directo desde el navegador; si está ocupada, prueba por /api/ia (otra conexión).
  // El plan gratis permite una respuesta cada ~45 segundos por conexión.
  const IA_URL = 'https://text.pollinations.ai/openai';
  const IA_SYS = 'Sos la redactora de alve, una tienda online de skincare coreano original en Paraguay. Con la descripción que te pasa la dueña, escribís la ficha del producto para su página.\n' +
    'Voz: español de Paraguay con voseo (aplicá, usalo, tu piel), cálida, simple y concreta, como una amiga que sabe de skincare. Frases cortas. Sin signos de exclamación ni emojis.\n' +
    'No prometas curar, eliminar ni tratar enfermedades: decí que ayuda, mejora o calma. No inventes estudios ni porcentajes de resultados.\n' +
    'Si reconocés el producto real (marca y nombre), usá lo que sabés de él: ingredientes clave reales, tamaño y modo de uso. Si no estás segura de un dato, dejalo vacío.\n' +
    'Respondé SOLO con un objeto JSON válido, sin texto antes ni después, con estas claves:\n' +
    '{"marca":"como se escribe la marca (ej. medicube, Anua, Beauty of Joseon)","nombre":"nombre del producto sin la marca","tamano":"ej. 250 ml, vacío si no sabés","corto":"una línea de máximo 70 caracteres que diga para qué sirve",' +
    '"paso":número de la rutina (1 Limpieza, 2 Tónico, 3 Sérum/ampolla/esencia/mascarilla, 4 Crema/gel/contorno, 5 Protector solar),' +
    '"pieles":lista con valores de "Todas","Grasa","Mixta","Seca","Normal","Sensible","necesidades":lista de 1 a 3, la principal primero, con valores de "poros","manchas","hidratacion","acne","glow",' +
    '"que":"qué hace, en 2 o 3 frases","results":["3 a 5 beneficios de máximo 5 palabras"],"piel":"para qué piel es, 1 o 2 frases",' +
    '"ing":[{"nombre":"ingrediente clave","texto":"qué hace, corto"}] (2 a 5),"uso":[{"titulo":"verbo corto, ej. Aplicá","texto":"explicación"}] (2 a 4),' +
    '"freq":"cada cuánto, ej. Mañana y noche","pasoTxt":"en qué momento de la rutina va, ej. Después del tónico y antes de la crema"}';
  const IA_PIELES = ['Todas', 'Grasa', 'Mixta', 'Seca', 'Normal', 'Sensible'];
  const iaTxt = (t, max) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, max);
  const iaNorm = r => {
    const arr = v => Array.isArray(v) ? v : [], uniq = a => [...new Set(a)];
    const nk = A.NEEDS.map(x => x[0]);
    return {
      marca: iaTxt(r.marca, 60), nombre: iaTxt(r.nombre, 120), tamano: iaTxt(r.tamano, 30), corto: iaTxt(r.corto, 120),
      paso: Math.min(5, Math.max(1, parseInt(r.paso, 10) || 1)),
      pieles: uniq(arr(r.pieles).map(x => IA_PIELES.find(p => A.norm(p) === A.norm(x))).filter(Boolean)),
      necesidades: uniq(arr(r.necesidades).map(x => A.needKey(String(x))).filter(x => nk.includes(x))).slice(0, 3),
      que: iaTxt(r.que, 700), results: arr(r.results).map(x => iaTxt(x, 60)).filter(Boolean).slice(0, 6), piel: iaTxt(r.piel, 400),
      ing: arr(r.ing).map(x => ({ nombre: iaTxt(x && x.nombre, 60).replace(/:/g, ''), texto: iaTxt(x && x.texto, 200) })).filter(x => x.nombre).slice(0, 6),
      uso: arr(r.uso).map(x => ({ titulo: iaTxt(x && x.titulo, 40).replace(/:/g, ''), texto: iaTxt(x && x.texto, 240) })).filter(x => x.texto).slice(0, 5),
      freq: iaTxt(r.freq, 80), pasoTxt: iaTxt(r.pasoTxt, 160)
    };
  };
  const iaParse = txt => { const s = String(txt || ''); const a = s.indexOf('{'), b = s.lastIndexOf('}'); if (a < 0 || b < a) throw new Error('sin json'); return iaNorm(JSON.parse(s.slice(a, b + 1))); };
  const dormir = ms => new Promise(r => setTimeout(r, ms));
  // Busca el producto en internet (INCIDecoder, desde /api/ia). Devuelve null si no lo encuentra.
  AD.iaBuscar = async nombre => {
    try {
      const s = await sb.auth.getSession();
      const tk = s.data && s.data.session && s.data.session.access_token;
      const r = await fetch('/api/ia', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (tk || '') }, body: JSON.stringify({ buscar: String(nombre).slice(0, 150) }) });
      const j = await r.json().catch(() => ({}));
      return (r.ok && j.info) || null;
    } catch (e) { return null; }
  };
  AD.ia = async (texto, pista, onPaso) => {
    const p = pista || {}, paso = t => { try { onPaso && onPaso(t); } catch (e) { /* nada */ } };
    paso('buscando');
    const info = await AD.iaBuscar([p.marca, p.nombre, texto].filter(Boolean).join(' ').slice(0, 150));
    paso('escribiendo');
    const datos = info ? '\n\nDatos reales encontrados en internet (' + info.fuente + ', ' + info.url + '). Basá los ingredientes clave y lo que hace el producto en esto; no inventes ingredientes que no estén en la lista:\n' +
      'Marca: ' + info.marca + '\nProducto: ' + info.nombre + (info.detalle ? '\nDescripción: ' + info.detalle : '') + '\nIngredientes (INCI, en orden): ' + info.ingredientes + (info.funciones ? '\nPara qué sirve cada ingrediente: ' + info.funciones : '') : '';
    const user = [p.marca && 'Marca: ' + p.marca, p.nombre && 'Nombre: ' + p.nombre].filter(Boolean).concat('Descripción de la dueña:\n' + String(texto).slice(0, 3000) + datos).join('\n');
    const body = { model: 'openai', messages: [{ role: 'system', content: IA_SYS }, { role: 'user', content: user }], response_format: { type: 'json_object' } };
    let espera = 0;
    const directo = async () => {
      try {
        const r = await fetch(IA_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        if (r.ok) { const j = await r.json(); return iaParse(j.choices[0].message.content); }
        espera = Math.max(espera, parseInt(r.headers.get('Retry-After'), 10) || 45);
      } catch (e) { /* sigue */ }
      return null;
    };
    const servidor = async () => {
      try {
        const s = await sb.auth.getSession();
        const tk = s.data && s.data.session && s.data.session.access_token;
        const r = await fetch('/api/ia', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (tk || '') }, body: JSON.stringify(body) });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.content) return iaParse(j.content);
        if (j.espera) espera = Math.min(espera || 999, j.espera);
      } catch (e) { /* sigue */ }
      return null;
    };
    let out = await directo() || await servidor();
    if (!out && espera && espera <= 25) { await dormir(espera * 1000 + 800); espera = 0; out = await directo(); }
    if (out) { out.fuente = info ? { nombre: info.marca + ' ' + info.nombre, url: info.url } : null; return out; }
    throw fail({ message: '' }, espera ? 'La IA gratis está ocupada. Esperá ' + espera + ' segundos y tocá de nuevo.' : 'La IA no respondió. Probá de nuevo en un minuto.');
  };

  // ───────── test de piel con IA (tienda pública) ─────────
  // Cruza las respuestas con el catálogo real y arma la rutina solo con productos de la tienda.
  // Devuelve { titulo, diagnostico, items: [{ id, cuando, porQue }], consejos: [], aviso } o lanza error.
  const TEST_SYS = 'Sos la asesora de skincare coreano de alve, una tienda online de Paraguay. Armás rutinas personalizadas usando SOLO los productos del catálogo que te pasan.\n' +
    'Voz: español de Paraguay con voseo (tu piel, usalo, aplicá), cálida, clara y concreta. Sin exclamaciones ni emojis. No diagnostiques enfermedades ni prometas curar: si algo suena a problema médico, sugerí consultar con una dermatóloga.\n' +
    'Reglas para la rutina:\n' +
    '- Usá solo ids que estén en el catálogo, copiados exactos. Nunca inventes productos.\n' +
    '- Elegí la cantidad de productos que pide la clienta (o menos si el catálogo no alcanza), como máximo uno por paso, ordenados por paso (1 Limpieza, 2 Tónico, 3 Sérum, 4 Crema, 5 Protector).\n' +
    '- Si hay protector solar en el catálogo, incluilo siempre (va de mañana).\n' +
    '- Elegí según el tipo de piel, la sensibilidad, lo que quiere mejorar y los ingredientes de cada producto. Entre dos que sirvan igual, preferí el que tiene stock, pero completá la cantidad de pasos pedida aunque alguno esté sin stock.\n' +
    '- En los textos nunca menciones el stock, el catálogo, la tienda ni productos que no elegiste: hablale solo de su piel y de su rutina.\n' +
    '- Si la piel es sensible, evitá ácidos fuertes o activos irritantes y explicá cómo introducir los productos.\n' +
    '- En por_que nombrá el ingrediente clave del producto y qué le hace a SU piel, en una frase.\n' +
    'Respondé SOLO con un objeto JSON válido, sin texto antes ni después:\n' +
    '{"titulo":"máximo 60 caracteres, ej. Piel mixta y sensible, foco en poros","diagnostico":"2 o 3 frases en segunda persona sobre qué necesita su piel y cómo la va a ayudar la rutina",' +
    '"rutina":[{"id":"id del catálogo","cuando":"Mañana" o "Noche" o "Mañana y noche","por_que":"una frase"}],"consejos":["2 o 3 consejos cortos y prácticos"],"aviso":"una precaución importante o vacío"}';
  A.testPiel = async (respuestas, productos) => {
    const cat = (productos || []).filter(p => p.activo !== false).map(p => {
      const d = p.detalle || {};
      return {
        id: p.id, producto: p.brand + ' ' + p.name, paso: p.step + ' ' + p.stepName, para_piel: (p.skin || []).join(', ') || 'Todas',
        mejora: (p.needs || []).map(A.needLabel).join(', '), que_hace: String(d.que || p.short || '').slice(0, 220),
        ingredientes: (d.ing || []).map(x => Array.isArray(x) ? x[0] : x).filter(Boolean).join(', ').slice(0, 160),
        precio: p.price, stock: p.stock > 0 ? 'sí' : 'sin stock'
      };
    });
    if (cat.length < 2) throw new Error('catalogo');
    const user = 'Respuestas de la clienta:\n' + respuestas.map(r => '- ' + r[0] + ': ' + r[1]).join('\n') + '\n\nCatálogo de alve (JSON):\n' + JSON.stringify(cat);
    const body = { model: 'openai', messages: [{ role: 'system', content: TEST_SYS }, { role: 'user', content: user.slice(0, 14000) }], response_format: { type: 'json_object' } };
    const pedir = async () => {
      const r = await fetch(IA_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (r.ok) { const j = await r.json(); return j.choices[0].message.content; }
      const e = new Error('ia ' + r.status); e.espera = parseInt(r.headers.get('Retry-After'), 10) || 45; throw e;
    };
    let txt;
    try { txt = await pedir(); }
    catch (e) { if (e.espera && e.espera <= 25) { await dormir(e.espera * 1000 + 800); txt = await pedir(); } else throw e; }
    const s = String(txt || ''), a = s.indexOf('{'), b = s.lastIndexOf('}');
    const r = JSON.parse(s.slice(a, b + 1));
    const ids = new Set(cat.map(p => p.id)), vistos = new Set();
    const items = (Array.isArray(r.rutina) ? r.rutina : []).filter(x => x && ids.has(x.id) && !vistos.has(x.id) && vistos.add(x.id))
      .map(x => ({ id: x.id, cuando: iaTxt(x.cuando, 20), porQue: iaTxt(x.por_que, 220) })).slice(0, 6)
      .sort((x, y) => ((productos.find(p => p.id === x.id) || {}).step || 0) - ((productos.find(p => p.id === y.id) || {}).step || 0));
    if (items.length < 2) throw new Error('rutina');
    // Saca las frases que le hablan a la clienta del stock o del catálogo.
    const INTERNO = /cat[aá]logo|stock|disponib|en la tienda|no (hay|ofrece|tenemos|encontr)|sin opciones|opciones adecuadas/i;
    const limpio = (t, max) => iaTxt(t, 900).split(/(?<=\.)\s+/).filter(f => f && !INTERNO.test(f)).join(' ').slice(0, max);
    return {
      titulo: iaTxt(r.titulo, 70), diagnostico: limpio(r.diagnostico, 500), items: items.map(x => ({ ...x, porQue: limpio(x.porQue, 220) })),
      consejos: (Array.isArray(r.consejos) ? r.consejos : []).map(x => limpio(x, 200)).filter(Boolean).slice(0, 3), aviso: limpio(r.aviso, 240)
    };
  };

  // Medidas ideales de las fotos según dónde se usan.
  AD.MEDIDAS = { productos: [1200, 1200, 'cuadrada (1:1)'], packs: [1200, 900, 'horizontal (4:3)'], tienda: [1200, 1200, 'cuadrada (1:1)'] };
  const medir = file => new Promise(res => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { res([im.naturalWidth, im.naturalHeight]); URL.revokeObjectURL(u); };
    im.onerror = () => { res(null); URL.revokeObjectURL(u); };
    im.src = u;
  });
  AD.avisoMedida = async (file, carpeta) => {
    const m = AD.MEDIDAS[carpeta], d = file && await medir(file);
    if (!m || !d) return '';
    const [w, h] = d, [iw, ih, forma] = m;
    if (Math.abs(w / h - iw / ih) > 0.06) return 'Ojo: la foto mide ' + w + ' × ' + h + ' px y no es ' + forma + ', así que la tienda le va a recortar los bordes. Lo ideal es ' + iw + ' × ' + ih + ' px.';
    if (w < iw * 0.66) return 'Ojo: la foto mide ' + w + ' × ' + h + ' px, es chica y se puede ver borrosa. Lo ideal es ' + iw + ' × ' + ih + ' px.';
    return '';
  };

  AD.subirFoto = async (file, carpeta) => {
    if (!file) return '';
    if (file.size > 5 * 1024 * 1024) throw fail({ message: '' }, 'La foto pesa más de 5 MB. Achicala y probá de nuevo.');
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = (carpeta || 'varios') + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
    ok(await sb.storage.from('alve-fotos').upload(path, file, { cacheControl: '31536000', upsert: false, contentType: file.type }), 'No se pudo subir la foto.');
    return sb.storage.from('alve-fotos').getPublicUrl(path).data.publicUrl;
  };
  // Foto pegada (captura o «Copiar imagen»): si pesa más de 5 MB o es enorme, la pasa a JPG de 2000 px como máximo.
  AD.prepararFoto = async file => {
    if (!file || !/^image\//.test(file.type)) return file;
    const d = await medir(file);
    if (!d || (file.size <= 5 * 1024 * 1024 && Math.max(d[0], d[1]) <= 3000)) return file;
    const k = Math.min(1, 2000 / Math.max(d[0], d[1])), w = Math.round(d[0] * k), h = Math.round(d[1] * k);
    const u = URL.createObjectURL(file), im = new Image();
    await new Promise((r, x) => { im.onload = r; im.onerror = x; im.src = u; });
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h);
    URL.revokeObjectURL(u);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9));
    return b ? new File([b], 'pegada.jpg', { type: 'image/jpeg' }) : file;
  };
  AD.subirPegada = async (file, carpeta) => {
    const f = await AD.prepararFoto(file), aviso = await AD.avisoMedida(f, carpeta).catch(() => '');
    return { url: await AD.subirFoto(f, carpeta), aviso };
  };
  // Lee una imagen del portapapeles con el botón «Pegar» (sirve en el celular). Devuelve null si no hay imagen.
  AD.leerPortapapeles = async () => {
    if (!navigator.clipboard || !navigator.clipboard.read) throw fail({ message: '' }, 'Este navegador no deja leer el portapapeles con un botón. Copiá la foto y apretá Ctrl+V (o ⌘+V en Mac) con el producto abierto.');
    let items;
    try { items = await navigator.clipboard.read(); } catch (e) { throw fail(e, 'No me dejaste leer el portapapeles. Permitilo o apretá Ctrl+V (⌘+V en Mac).'); }
    for (const it of items) {
      const t = it.types.find(x => /^image\//.test(x));
      if (t) { const b = await it.getType(t); return new File([b], 'pegada.' + (t.split('/')[1] || 'png'), { type: t }); }
    }
    return null;
  };
  AD.elegirFoto = carpeta => new Promise((resolve, reject) => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/jpeg,image/png,image/webp';
    inp.onchange = async () => {
      try {
        const f = inp.files[0], aviso = await AD.avisoMedida(f, carpeta).catch(() => '');
        const url = await AD.subirFoto(f, carpeta);
        if (aviso && AD.toast) AD.toast(aviso, 8000);
        resolve(url);
      } catch (e) { reject(e); }
    };
    inp.click();
  });

  AD.cargarPacks = async () => { AD.cache.packs = ok(await sb.from('packs').select('*').order('orden').order('created_at')); bump(); return AD.cache.packs; };
  AD.guardarPack = async row => { const s = ok(await sb.from('packs').upsert(row).select().single(), 'No se pudo guardar el pack.'); await AD.cargarPacks(); return s; };
  AD.borrarPack = async id => { ok(await sb.from('packs').delete().eq('id', id)); await AD.cargarPacks(); };

  AD.cargarCupones = async () => { AD.cache.cupones = ok(await sb.from('cupones').select('*').order('created_at', { ascending: false })); bump(); return AD.cache.cupones; };
  AD.guardarCupon = async row => { const s = ok(await sb.from('cupones').upsert(row).select().single(), 'No se pudo guardar el cupón.'); await AD.cargarCupones(); return s; };
  AD.borrarCupon = async codigo => { ok(await sb.from('cupones').delete().eq('codigo', codigo)); await AD.cargarCupones(); };

  AD.cargarCarritos = async () => { AD.cache.carritos = ok(await sb.from('carritos').select('*').order('updated_at', { ascending: false }).limit(300)); bump(); return AD.cache.carritos; };
  AD.marcarCarrito = async (id, estado) => { ok(await sb.from('carritos').update({ estado, updated_at: new Date().toISOString() }).eq('id', id)); AD.cache.carritos = (AD.cache.carritos || []).map(c => c.id === id ? { ...c, estado } : c); bump(); };

  AD.cargarClientas = async () => { AD.cache.clientas = ok(await sb.from('clientas').select('*')); bump(); return AD.cache.clientas; };
  AD.guardarClienta = async (telefono, patch) => {
    const cur = (AD.cache.clientas || []).find(c => c.telefono === telefono) || { telefono, piel: '', nota: '' };
    const row = { ...cur, ...patch, updated_at: new Date().toISOString() };
    const s = ok(await sb.from('clientas').upsert(row).select().single());
    const list = AD.cache.clientas || [];
    AD.cache.clientas = list.some(c => c.telefono === telefono) ? list.map(c => c.telefono === telefono ? s : c) : [...list, s];
    bump();
  };

  AD.cargarConfig = async () => { const r = ok(await sb.from('config').select('valor').eq('clave', 'tienda').maybeSingle()); AD.cache.cfg = cfgMerge(r && r.valor); bump(); return AD.cache.cfg; };
  AD.guardarConfig = async cfg => {
    ok(await sb.from('config').upsert({ clave: 'tienda', valor: cfg, updated_at: new Date().toISOString() }), 'No se pudieron publicar los cambios.');
    AD.cache.cfg = cfgMerge(cfg);
    try { sessionStorage.removeItem(CACHE); } catch (e) { /* nada */ }
    bump();
  };

  AD.cargarEventos = async desdeISO => {
    const r = await sb.from('eventos').select('tipo,created_at').gte('created_at', desdeISO).limit(50000);
    AD.cache.eventos = ok(r); bump(); return AD.cache.eventos;
  };

  // ───────── fechas (Paraguay, UTC-3) ─────────
  const OFF = 3 * 3600 * 1000;
  A.asu = ts => { const d = new Date(new Date(ts).getTime() - OFF); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours(), min: d.getUTCMinutes(), dow: d.getUTCDay() }; };
  A.diaKey = ts => { const p = A.asu(ts); return p.y + '-' + String(p.m + 1).padStart(2, '0') + '-' + String(p.d).padStart(2, '0'); };
  A.inicioDia = (ts, deltaDias) => { const p = A.asu(ts || Date.now()); return new Date(Date.UTC(p.y, p.m, p.d + (deltaDias || 0)) + OFF); };
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const DIA = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  A.MES = MES; A.DIA = DIA;
  A.cuando = ts => {
    const p = A.asu(ts), hoy = A.inicioDia(), t = new Date(ts).getTime();
    const hm = String(p.h).padStart(2, '0') + ':' + String(p.min).padStart(2, '0');
    if (t >= hoy.getTime()) return 'Hoy ' + hm;
    if (t >= A.inicioDia(null, -1).getTime()) return 'Ayer ' + hm;
    if (t >= A.inicioDia(null, -6).getTime()) return DIA[p.dow] + ' ' + p.d;
    return p.d + ' ' + MES[p.m];
  };
  A.hace = ts => {
    const s = (Date.now() - new Date(ts).getTime()) / 1000;
    if (s < 3600) return 'hace ' + Math.max(1, Math.round(s / 60)) + ' min';
    if (s < 86400) return 'hace ' + Math.round(s / 3600) + ' h';
    if (s < 172800) return 'ayer';
    return 'hace ' + Math.round(s / 86400) + ' días';
  };

  window.ALVE = A;
})();
