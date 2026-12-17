# alve · tienda online

Ecommerce de skincare coreano de alve (Paraguay). Sale del prototipo de Claude Design
(proyecto `b638888f-e913-4170-8262-ca089b6e10f4`) y ahora es un sistema real:
catálogo, carrito, checkout con cupones, pedidos y un panel para manejar todo.

- **Tienda**: `/` (página `Tienda.dc.html` y sus partes `Tienda-*.dc.html`)
- **Panel**: `/admin` (página `Admin.dc.html` y sus secciones `Admin-*.dc.html`)

## Cómo está hecho

- Páginas `.dc.html` de Claude Design que renderiza `support.js` (React 18). Sin build.
- Design system de alve en `_ds/alve/` (colores, tipografías, logo, botones, fotos).
- Datos en **Supabase** (Postgres + Auth + Storage). Todo el acceso pasa por `js/alve.js`.
- `js/config.js` tiene la URL del proyecto y la clave pública (anon). Es pública a propósito:
  lo que protege los datos son las políticas RLS de `supabase/migrations/001_esquema.sql`.
- Hosting en **Vercel** como sitio estático + una función (`api/keepalive.js`) que corre
  una vez por día para que Supabase (plan gratis) no pause el proyecto.

## Qué hace la tienda

- Catálogo, página de producto, búsqueda, test de piel, packs/rutinas y reseñas.
- El carrito vive en el navegador. Al confirmar, el servidor (`crear_pedido`) vuelve a
  calcular precios, cupón y stock: lo que se ve en el navegador no se puede trucar.
- El stock se descuenta al confirmar el pedido y vuelve si lo cancelás desde el panel.
- Pago por **transferencia** (Sudameris). Después de confirmar, la clienta ve los datos
  de la cuenta y un botón para mandar el comprobante por WhatsApp.
- Si una clienta deja su celular en el checkout y no termina, queda como carrito
  abandonado. Desde el panel se le escribe con un link que le vuelve a cargar el carrito.

## Qué hace el panel

| Sección | Para qué |
| --- | --- |
| Inicio | Ventas, pedidos, visitas, conversión, stock bajo y pendientes del día. |
| Pedidos | Marcar pagado → enviado → entregado, cancelar (devuelve stock), notas, mensajes de WhatsApp listos, CSV. |
| Productos | Alta y edición, fotos, stock, ficha (ingredientes, uso), visible/oculto. |
| Clientas | Todas las que compraron, cuánto gastaron, tipo de piel y notas. |
| Descuentos y packs | Cupones (% o monto, mínimo, vencimiento, límite) y packs. |
| Carritos | Carritos abandonados para escribirles por WhatsApp. |
| Tu tienda | Todos los textos, fotos, WhatsApp, datos bancarios, envíos, mensajes y políticas. También descarga una copia de seguridad. En «Reventa mayorista» se edita la sección del inicio para el grupo mayorista: el botón abre el link del grupo de WhatsApp si se carga, o escribe al WhatsApp de la tienda con un mensaje armado. |

El usuario del panel entra con usuario y contraseña (usuario `alex vera`; internamente `alex.vera@alve.invalid`, con los espacios convertidos en puntos,
en Supabase Auth, y tiene que estar en la tabla `admins`). La contraseña se cambia
desde el panel de Supabase → Authentication → Users.

## Antes de vender

1. En **Productos**: poner precios reales, stock y fotos (los del diseño son de ejemplo y arrancan con stock 0).
2. En **Tu tienda → Contacto**: cargar el WhatsApp de la tienda.
3. Revisar **Datos de pago**, **Envíos** y **Políticas**.

## Probarlo en la compu

```bash
npx serve . -p 3462     # o la config "alve-tienda" de .claude/launch.json
```

Abrir http://localhost:3462 (tienda) y http://localhost:3462/admin (panel).
Usa la base real de Supabase, así que los pedidos de prueba quedan guardados: cancelalos después.

## Publicar cambios

```bash
cd salidas/alve-tienda && /Users/oliverjeje/.npm-global/bin/vercel deploy --prod --yes
```

El proyecto de Vercel necesita las variables `SUPABASE_URL` y `SUPABASE_ANON_KEY`
para el cron diario.

## Base de datos

Las migraciones están en `supabase/migrations/` (`001_esquema.sql` crea todo,
`002_datos.sql` carga el catálogo del diseño). El plan gratis no hace backups:
usar «Descargar copia de seguridad» en **Tu tienda** de vez en cuando.

## IA para completar productos (gratis, sin clave)

En **Productos → Nuevo producto** (o al editar uno) está la caja **Completar con IA**. Escribís una descripción simple y la IA llena marca, nombre, tamaño, descripción corta, paso, tipo de piel, necesidades y toda la ficha. No toca el precio, el stock ni las fotos. Siempre revisá antes de guardar.

El panel le pide a `api/ia.js` (solo responde a una sesión de admin), que usa **Vercel AI Gateway** con el modelo `openai/gpt-4.1-mini` (y `openai/gpt-4o-mini` de reserva). No hay clave que cargar: la función usa el login automático del proyecto (OIDC, encabezado `x-vercel-oidc-token`). Se paga con los US$ 5 gratis por mes del equipo de Vercel, que solo se liberan con una tarjeta cargada en la cuenta (cada ficha cuesta menos de 1 centavo). No comprar créditos: al primer pago se pierden los gratis. Si el gateway falla, el servidor prueba con **Pollinations** (gratis, sin clave, pero una respuesta cada ~45 s) y después el navegador le pide directo; si todo está ocupado, reintenta solo. El texto del pedido se arma en `js/alve.js` (`AD.ia`).

**Con solo el nombre alcanza:** antes de escribir, `api/ia.js` busca el producto en **INCIDecoder** (gratis, sin clave) y le pasa a la IA la marca, el nombre exacto, la descripción y la lista real de ingredientes. El panel muestra qué producto encontró, con link; si no era ese, se escribe el nombre más completo y se vuelve a tocar. Si no lo encuentra, la ficha sale de lo que sabe la IA y el panel lo avisa. INCIDecoder no trae el tamaño (ml), así que a veces queda vacío.

Al ser un servicio gratis de terceros puede cambiar sus límites o caerse; en ese caso el resto del panel sigue funcionando igual y los textos se escriben a mano.

## Test de piel con IA

El test de la portada tiene 6 preguntas: tipo de piel, sensibilidad, qué quiere mejorar, otra preocupación, edad y cantidad de pasos. Al terminar, `ALVE.testPiel` (en `js/alve.js`) manda solo las respuestas a `api/ia.js` (ruta pública `{ test }`, con un límite por conexión). El servidor arma el pedido con el catálogo visible (ingredientes, tipo de piel, necesidades y stock) y se lo pasa a la misma IA (Vercel AI Gateway, con Pollinations de respaldo). Necesita al menos 2 productos visibles. La IA arma la rutina solo con productos de la tienda y devuelve un diagnóstico, el porqué de cada producto, cuándo usarlo, consejos y un aviso. El código valida que los productos existan, los ordena por paso y saca las frases que hablen de stock o del catálogo. Si la IA no responde, el test usa la regla fija de antes, así que nunca queda trabado.

La IA solo funciona en la tienda publicada (en local no está `api/ia.js`): en local se ve la regla fija.

## Medidas de las fotos

- **Productos:** 1200 × 1200 px, cuadradas, producto centrado con aire a los costados (en la grilla se muestran 4:5 y se recortan los lados).
- **Packs:** 1200 × 900 px (4:3).
- **Portada de «Tu tienda»:** 1200 × 1200 px. **Tarjetas de necesidades y reseñas:** 800 × 800 px.

Al subir una foto, el panel avisa si no tiene la forma correcta o si es muy chica.
Además la achica sola a 1400 px como máximo y la pasa a WebP (`AD.prepararFoto` en `js/alve.js`):
una foto de 2 MB queda en unos 30-100 KB y la tienda carga rápido. No subas fotos ya comprimidas a mano.

## Velocidad

- El catálogo queda guardado en el navegador (`localStorage`, hasta 3 días): desde la segunda visita
  la tienda aparece al instante y se actualiza por detrás.
- `Tienda.dc.html` precarga React, la sección de Inicio y la conexión a Supabase y a las fuentes.
- Los logos de `_ds/alve/assets/` están achicados (700 px); los originales de 2280 px no hacen falta en la web.
