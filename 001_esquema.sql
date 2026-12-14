-- alve · tienda — esquema inicial
-- Tablas, seguridad por filas (RLS) y funciones que usa la tienda pública.
-- La tienda (rol anon) solo lee el catálogo y la configuración pública; todo lo que
-- escribe pasa por funciones SECURITY DEFINER que validan precios, stock y cupones.

-- ───────── administradoras ─────────
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null default '',
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create policy admins_lectura on public.admins for select to authenticated using (user_id = auth.uid());

-- ───────── catálogo ─────────
create table if not exists public.productos (
  id text primary key,
  marca text not null default '',
  nombre text not null,
  corto text not null default '',
  precio integer not null check (precio >= 0),
  tachado integer not null default 0 check (tachado >= 0),
  stock integer not null default 0,
  alerta integer not null default 5,
  tono text not null default 'rosa',
  paso integer not null default 1 check (paso between 1 and 5),
  tamano text not null default '',
  pieles text[] not null default '{}',
  necesidades text[] not null default '{}',
  detalle jsonb not null default '{}'::jsonb,
  fotos text[] not null default '{}',
  activo boolean not null default true,
  orden integer not null default 0,
  vendidos integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.productos enable row level security;
create policy productos_publico on public.productos for select to anon, authenticated using (activo or public.es_admin());
create policy productos_admin on public.productos for all to authenticated using (public.es_admin()) with check (public.es_admin());

create table if not exists public.packs (
  id text primary key,
  nombre text not null,
  descripcion text not null default '',
  items text[] not null,
  precio integer not null check (precio >= 0),
  tono text not null default 'rosa',
  foto text,
  activo boolean not null default true,
  orden integer not null default 0,
  vendidos integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.packs enable row level security;
create policy packs_publico on public.packs for select to anon, authenticated using (activo or public.es_admin());
create policy packs_admin on public.packs for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- Configuración de la tienda ("Tu tienda" en el panel). Solo la clave 'tienda' es pública.
create table if not exists public.config (
  clave text primary key,
  valor jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.config enable row level security;
create policy config_publico on public.config for select to anon, authenticated using (clave = 'tienda' or public.es_admin());
create policy config_admin on public.config for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- ───────── cupones ─────────
create table if not exists public.cupones (
  codigo text primary key check (codigo = upper(codigo) and length(codigo) between 3 and 30),
  tipo text not null check (tipo in ('pct', 'monto')),
  valor integer not null check (valor > 0),
  minimo integer not null default 0,
  limite integer not null default 0,          -- 0 = sin límite
  usos integer not null default 0,
  vence date,
  una_vez boolean not null default true,      -- una vez por celular
  activo boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.cupones enable row level security;
create policy cupones_admin on public.cupones for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- ───────── pedidos ─────────
create sequence if not exists public.pedido_numero start 1001;

create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('ALV-' || nextval('public.pedido_numero')),
  nombre text not null,
  telefono text not null,                     -- solo dígitos, sin 595: 981123456
  ciudad text not null,
  direccion text not null,
  referencia text not null default '',
  transportadora text not null default '',
  pago text not null default 'transferencia',
  items jsonb not null,                       -- [{id, tipo, marca, nombre, cantidad, precio}]
  subtotal integer not null,
  descuento integer not null default 0,
  envio integer not null default 0,
  total integer not null,
  cupon text,
  estado text not null default 'nuevo' check (estado in ('nuevo', 'confirmado', 'enviado', 'entregado', 'cancelado')),
  historial jsonb not null default '[]'::jsonb,
  carrito_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists pedidos_created_idx on public.pedidos (created_at desc);
create index if not exists pedidos_tel_idx on public.pedidos (telefono);
alter table public.pedidos enable row level security;
create policy pedidos_admin on public.pedidos for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- Ficha de clienta: lo que la dueña anota (la lista de clientas sale de los pedidos).
create table if not exists public.clientas (
  telefono text primary key,
  piel text not null default '',
  nota text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.clientas enable row level security;
create policy clientas_admin on public.clientas for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- ───────── carritos abandonados ─────────
create table if not exists public.carritos (
  id uuid primary key,
  nombre text not null default '',
  telefono text not null default '',
  items jsonb not null default '[]'::jsonb,   -- [{id, cantidad}]
  resumen text not null default '',
  total integer not null default 0,
  etapa text not null default 'datos',        -- datos | pago
  estado text not null default 'pendiente' check (estado in ('pendiente', 'enviado', 'recuperado')),
  pedido_numero text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists carritos_updated_idx on public.carritos (updated_at desc);
alter table public.carritos enable row level security;
create policy carritos_admin on public.carritos for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- ───────── eventos para el embudo ─────────
create table if not exists public.eventos (
  id bigserial primary key,
  tipo text not null check (tipo in ('visita', 'producto', 'carrito', 'checkout')),
  sesion text not null,
  created_at timestamptz not null default now()
);
create index if not exists eventos_created_idx on public.eventos (created_at desc);
create unique index if not exists eventos_unico_dia on public.eventos (tipo, sesion, ((created_at at time zone 'America/Asuncion')::date));
alter table public.eventos enable row level security;
create policy eventos_admin on public.eventos for select to authenticated using (public.es_admin());

-- ───────── funciones públicas ─────────

-- Limpia un celular paraguayo a 9 dígitos (981123456).
create or replace function public.tel_limpio(t text) returns text
language sql immutable as $$
  select right(regexp_replace(regexp_replace(coalesce(t, ''), '\D', '', 'g'), '^(595|0)', ''), 9);
$$;

-- Calcula el descuento de un cupón. No lo consume.
create or replace function public.calcular_cupon(p_codigo text, p_subtotal integer, p_telefono text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare c public.cupones; d integer;
begin
  select * into c from public.cupones where codigo = upper(trim(p_codigo));
  if not found or not c.activo then return jsonb_build_object('ok', false, 'msg', 'Ese cupón no existe o ya no está activo.'); end if;
  if c.vence is not null and c.vence < (now() at time zone 'America/Asuncion')::date then return jsonb_build_object('ok', false, 'msg', 'Ese cupón ya venció.'); end if;
  if c.limite > 0 and c.usos >= c.limite then return jsonb_build_object('ok', false, 'msg', 'Ese cupón ya se usó todas las veces posibles.'); end if;
  if p_subtotal < c.minimo then return jsonb_build_object('ok', false, 'msg', 'Este cupón es para compras desde ₲ ' || to_char(c.minimo, 'FM999G999G999') || '.'); end if;
  if c.una_vez and public.tel_limpio(p_telefono) <> '' and exists (
    select 1 from public.pedidos where cupon = c.codigo and telefono = public.tel_limpio(p_telefono) and estado <> 'cancelado'
  ) then return jsonb_build_object('ok', false, 'msg', 'Ya usaste este cupón en otra compra.'); end if;
  d := case when c.tipo = 'pct' then round(p_subtotal * least(c.valor, 100) / 100.0)::int else least(c.valor, p_subtotal) end;
  return jsonb_build_object('ok', true, 'codigo', c.codigo, 'descuento', d,
    'descripcion', case when c.tipo = 'pct' then c.valor || '% menos' else '₲ ' || to_char(c.valor, 'FM999G999G999') || ' menos' end);
end $$;

-- Crea un pedido. Recalcula todo en el servidor: no confía en precios ni totales del navegador.
-- p: {nombre, telefono, ciudad, direccion, referencia, transportadora, cupon, carrito_id, items:[{id, cantidad}]}
create or replace function public.crear_pedido(p jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  it jsonb; q integer; pr public.productos; pk public.packs; pid text;
  lineas jsonb := '[]'::jsonb; sub integer := 0; desc_ integer := 0; cup jsonb; cod text := null;
  tel text := public.tel_limpio(p->>'telefono');
  ped public.pedidos;
  necesita jsonb := '{}'::jsonb; k text; falta text;
begin
  if length(trim(coalesce(p->>'nombre', ''))) < 3 then raise exception 'datos_invalidos: nombre'; end if;
  if length(tel) <> 9 then raise exception 'datos_invalidos: telefono'; end if;
  if length(trim(coalesce(p->>'ciudad', ''))) < 2 then raise exception 'datos_invalidos: ciudad'; end if;
  if length(trim(coalesce(p->>'direccion', ''))) < 4 then raise exception 'datos_invalidos: direccion'; end if;
  if jsonb_typeof(p->'items') <> 'array' or jsonb_array_length(p->'items') = 0 or jsonb_array_length(p->'items') > 40 then raise exception 'carrito_vacio'; end if;

  for it in select * from jsonb_array_elements(p->'items') loop
    q := greatest(1, least(50, coalesce((it->>'cantidad')::int, 1)));
    select * into pr from public.productos where id = it->>'id' and activo;
    if found then
      lineas := lineas || jsonb_build_object('id', pr.id, 'tipo', 'producto', 'marca', pr.marca, 'nombre', pr.nombre, 'cantidad', q, 'precio', pr.precio);
      sub := sub + pr.precio * q;
      necesita := jsonb_set(necesita, array[pr.id], to_jsonb(coalesce((necesita->>pr.id)::int, 0) + q));
    else
      select * into pk from public.packs where id = it->>'id' and activo;
      if not found then raise exception 'producto_no_disponible: %', it->>'id'; end if;
      lineas := lineas || jsonb_build_object('id', pk.id, 'tipo', 'pack', 'marca', 'Rutina armada', 'nombre', pk.nombre, 'cantidad', q, 'precio', pk.precio, 'items', to_jsonb(pk.items));
      sub := sub + pk.precio * q;
      foreach pid in array pk.items loop
        necesita := jsonb_set(necesita, array[pid], to_jsonb(coalesce((necesita->>pid)::int, 0) + q));
      end loop;
    end if;
  end loop;

  -- stock: bloquea las filas y verifica antes de descontar
  for k in select jsonb_object_keys(necesita) loop
    select * into pr from public.productos where id = k for update;
    if not found or pr.stock < (necesita->>k)::int then
      falta := coalesce(pr.marca || ' ' || pr.nombre, k);
      raise exception 'stock_insuficiente: %', falta;
    end if;
  end loop;
  for k in select jsonb_object_keys(necesita) loop
    update public.productos set stock = stock - (necesita->>k)::int, vendidos = vendidos + (necesita->>k)::int, updated_at = now() where id = k;
  end loop;
  update public.packs set vendidos = vendidos + coalesce((select sum((l->>'cantidad')::int) from jsonb_array_elements(lineas) l where l->>'id' = packs.id), 0)
    where id in (select l->>'id' from jsonb_array_elements(lineas) l where l->>'tipo' = 'pack');

  if coalesce(trim(p->>'cupon'), '') <> '' then
    cup := public.calcular_cupon(p->>'cupon', sub, tel);
    if not (cup->>'ok')::boolean then raise exception 'cupon_invalido: %', cup->>'msg'; end if;
    desc_ := (cup->>'descuento')::int; cod := cup->>'codigo';
    update public.cupones set usos = usos + 1 where codigo = cod;
  end if;

  insert into public.pedidos (nombre, telefono, ciudad, direccion, referencia, transportadora, pago, items, subtotal, descuento, envio, total, cupon, carrito_id, historial)
  values (left(trim(p->>'nombre'), 120), tel, left(trim(p->>'ciudad'), 80), left(trim(p->>'direccion'), 200), left(trim(coalesce(p->>'referencia', '')), 200),
    left(trim(coalesce(p->>'transportadora', '')), 80), 'transferencia', lineas, sub, desc_, 0, sub - desc_, cod,
    nullif(p->>'carrito_id', '')::uuid,
    jsonb_build_array(jsonb_build_object('t', 'Pedido recibido', 'at', now())))
  returning * into ped;

  if nullif(p->>'carrito_id', '') is not null then
    update public.carritos set estado = 'recuperado', pedido_numero = ped.numero, updated_at = now() where id = (p->>'carrito_id')::uuid;
  end if;

  return jsonb_build_object('numero', ped.numero, 'subtotal', ped.subtotal, 'descuento', ped.descuento, 'envio', ped.envio, 'total', ped.total, 'items', ped.items, 'cupon', ped.cupon);
end $$;

-- Guarda el carrito de alguien que dejó su celular en el checkout.
create or replace function public.guardar_carrito(p jsonb)
returns void language plpgsql volatile security definer set search_path = public as $$
declare tel text := public.tel_limpio(p->>'telefono'); res text := ''; tot integer := 0; it jsonb; pr public.productos; pk public.packs; q integer; n integer := 0;
begin
  if length(tel) <> 9 or nullif(p->>'id', '') is null then return; end if;
  if jsonb_typeof(p->'items') <> 'array' or jsonb_array_length(p->'items') = 0 then return; end if;
  for it in select * from jsonb_array_elements(p->'items') limit 40 loop
    q := greatest(1, least(50, coalesce((it->>'cantidad')::int, 1)));
    select * into pr from public.productos where id = it->>'id';
    if found then res := res || case when n > 0 then ' · ' else '' end || pr.nombre || case when q > 1 then ' × ' || q else '' end; tot := tot + pr.precio * q; n := n + 1;
    else
      select * into pk from public.packs where id = it->>'id';
      if found then res := res || case when n > 0 then ' · ' else '' end || pk.nombre || case when q > 1 then ' × ' || q else '' end; tot := tot + pk.precio * q; n := n + 1; end if;
    end if;
  end loop;
  if n = 0 then return; end if;
  insert into public.carritos (id, nombre, telefono, items, resumen, total, etapa)
  values ((p->>'id')::uuid, left(trim(coalesce(p->>'nombre', '')), 120), tel, p->'items', res, tot, case when p->>'etapa' = 'pago' then 'pago' else 'datos' end)
  on conflict (id) do update set nombre = excluded.nombre, telefono = excluded.telefono, items = excluded.items, resumen = excluded.resumen,
    total = excluded.total, etapa = excluded.etapa, updated_at = now()
  where carritos.estado <> 'recuperado';
end $$;

-- Devuelve solo los productos de un carrito (para el link del recordatorio). Sin datos personales.
create or replace function public.obtener_carrito(p_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select items from public.carritos where id = p_id and estado <> 'recuperado'), '[]'::jsonb);
$$;

create or replace function public.registrar_evento(p_tipo text, p_sesion text)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  if p_tipo not in ('visita', 'producto', 'carrito', 'checkout') or length(coalesce(p_sesion, '')) not between 8 and 64 then return; end if;
  insert into public.eventos (tipo, sesion) values (p_tipo, p_sesion) on conflict do nothing;
end $$;

revoke all on function public.crear_pedido(jsonb) from public;
revoke all on function public.guardar_carrito(jsonb) from public;
revoke all on function public.obtener_carrito(uuid) from public;
revoke all on function public.registrar_evento(text, text) from public;
revoke all on function public.calcular_cupon(text, integer, text) from public;
grant execute on function public.crear_pedido(jsonb) to anon, authenticated;
grant execute on function public.guardar_carrito(jsonb) to anon, authenticated;
grant execute on function public.obtener_carrito(uuid) to anon, authenticated;
grant execute on function public.registrar_evento(text, text) to anon, authenticated;
grant execute on function public.calcular_cupon(text, integer, text) to anon, authenticated;

-- ───────── fotos ─────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('alve-fotos', 'alve-fotos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy alve_fotos_admin_insert on storage.objects for insert to authenticated with check (bucket_id = 'alve-fotos' and public.es_admin());
create policy alve_fotos_admin_update on storage.objects for update to authenticated using (bucket_id = 'alve-fotos' and public.es_admin());
create policy alve_fotos_admin_delete on storage.objects for delete to authenticated using (bucket_id = 'alve-fotos' and public.es_admin());

-- Mantiene vivo el plan gratis (lo llama el cron de Vercel).
create or replace function public.keepalive() returns text language sql stable as $$ select 'ok'::text; $$;
grant execute on function public.keepalive() to anon;

-- Ajustes de seguridad (aviso del linter de Supabase).
alter function public.tel_limpio(text) set search_path = public;
alter function public.keepalive() set search_path = public;
