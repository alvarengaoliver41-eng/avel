/* alve design system — componentes (Button, Logo, Card, PhotoSlot, Tag).
   Exportado de Claude Design (namespace AlveDesignSystem_137f6c). */
(() => {
const __ds_ns = (window.AlveDesignSystem_137f6c = window.AlveDesignSystem_137f6c || {});
const h = (...a) => React.createElement(...a);

const BTN_SIZES = { md: { height: 52, padding: '0 28px', fontSize: 16 }, lg: { height: 60, padding: '0 32px', fontSize: 22 } };
const BTN_VARIANTS = {
  primary: { background: 'var(--alve-ciruela)', color: 'var(--alve-leche-rosada)', border: '1.5px solid var(--alve-ciruela)', hover: { background: '#3D2B3E', borderColor: '#3D2B3E' } },
  secondary: { background: 'transparent', color: 'var(--alve-ciruela)', border: '1.5px solid var(--alve-ciruela)', hover: { background: 'rgba(43,30,44,0.06)' } },
  glow: { background: 'var(--alve-rosa-glow)', color: 'var(--alve-ciruela)', border: '1.5px solid var(--alve-rosa-glow)', hover: { background: '#EDAEC0', borderColor: '#EDAEC0' } }
};
function Button({ variant = 'primary', size = 'md', disabled = false, children, style, onClick, ...rest }) {
  const [hover, setHover] = React.useState(false);
  const [press, setPress] = React.useState(false);
  const v = BTN_VARIANTS[variant] || BTN_VARIANTS.primary;
  const s = BTN_SIZES[size] || BTN_SIZES.md;
  const { hover: hv, ...base } = v;
  return h('button', Object.assign({
    type: 'button', disabled, onClick,
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => { setHover(false); setPress(false); },
    onMouseDown: () => setPress(true), onMouseUp: () => setPress(false),
    style: {
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxSizing: 'border-box',
      height: s.height, padding: s.padding, fontFamily: 'var(--font-body)', fontSize: s.fontSize, fontWeight: 500, lineHeight: 1,
      whiteSpace: 'nowrap', borderRadius: 'var(--radius-pill)', cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.4 : 1,
      transform: press && !disabled ? 'scale(0.98)' : 'none',
      transition: 'background var(--duration-fast) var(--ease-soft), transform var(--duration-fast) var(--ease-soft)',
      ...base, ...(hover && !disabled ? hv : null), ...style
    }
  }, rest), children);
}

const LOGO_FILES = {
  ciruela: { file: 'assets/logo-alve-ciruela.png', ratio: 2280 / 914 },
  claro: { file: 'assets/logo-alve-claro.png', ratio: 2280 / 914 },
  'icono-rosa': { file: 'assets/brand/08-icono-rosa.png', ratio: 1 }
};
function dsBase() {
  if (typeof document === 'undefined') return '';
  const s = document.querySelector('script[src*="_ds_bundle"]');
  return s ? new URL('.', s.src).href : '';
}
function Logo({ variant = 'ciruela', height = 40, src, base, alt = 'alve', style, ...rest }) {
  const v = LOGO_FILES[variant] || LOGO_FILES.ciruela;
  const url = src || (base ?? dsBase()) + v.file;
  const round = variant.startsWith('icono');
  return h('img', Object.assign({ src: url, alt, draggable: false, style: { display: 'block', height, width: height * v.ratio, borderRadius: round ? '50%' : 0, userSelect: 'none', ...style } }, rest));
}

const CARD_TONES = {
  blanco: { background: 'var(--alve-blanco)', color: 'var(--alve-ciruela)' },
  leche: { background: 'var(--alve-leche-rosada)', color: 'var(--alve-ciruela)' },
  ciruela: { background: 'var(--alve-ciruela)', color: 'var(--alve-leche-rosada)' },
  rosa: { background: 'var(--alve-rosa-glow)', color: 'var(--alve-ciruela)' },
  menta: { background: 'var(--alve-menta)', color: 'var(--alve-ciruela)' }
};
function Card({ tone = 'blanco', outlined = false, padding = 40, radius, children, style, ...rest }) {
  const t = CARD_TONES[tone] || CARD_TONES.blanco;
  return h('div', Object.assign({ style: { boxSizing: 'border-box', borderRadius: radius ?? 'var(--radius-card)', padding, border: outlined ? '1px solid var(--border-subtle)' : 'none', ...t, ...style } }, rest), children);
}

// PhotoSlot: muestra la foto si hay `src`; si no, el fondo de color con la etiqueta.
// En la tienda publicada la etiqueta "[FOTO…]" no se muestra: queda solo el bloque de color.
function PhotoSlot({ src, alt = '', label = '', aspectRatio, height, radius, tone = 'rosa', style, ...rest }) {
  const bg = tone === 'menta' ? 'var(--alve-menta)' : tone === 'blanco' ? 'var(--alve-blanco)' : 'var(--alve-rosa-glow)';
  const showLabel = label && !/^\[/.test(String(label));
  return h('div', Object.assign({
    style: { position: 'relative', overflow: 'hidden', boxSizing: 'border-box', width: '100%', aspectRatio, height, borderRadius: radius ?? 'var(--radius-photo)', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', ...style }
  }, rest), src
    ? h('img', { src, alt, loading: 'lazy', style: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' } })
    : (showLabel ? h('span', { style: { fontFamily: 'var(--font-body)', fontSize: '1em', color: 'var(--alve-ciruela)' } }, label) : null));
}

const TAG_TONES = { rosa: { background: 'var(--alve-rosa-glow)', color: 'var(--alve-ciruela)' }, menta: { background: 'var(--alve-menta)', color: 'var(--alve-ciruela)' }, blanco: { background: 'var(--alve-blanco)', color: 'var(--alve-ciruela)' } };
const TAG_SIZES = { md: { height: 38, padding: '0 18px', fontSize: 16 }, lg: { height: 54, padding: '0 24px', fontSize: 22 } };
function Tag({ tone = 'blanco', size = 'md', children, style, ...rest }) {
  const t = TAG_TONES[tone] || TAG_TONES.blanco;
  const s = TAG_SIZES[size] || TAG_SIZES.md;
  return h('span', Object.assign({ style: { display: 'inline-flex', alignItems: 'center', boxSizing: 'border-box', height: s.height, padding: s.padding, borderRadius: 'var(--radius-pill)', fontFamily: 'var(--font-body)', fontSize: s.fontSize, fontWeight: 400, lineHeight: 1, whiteSpace: 'nowrap', ...t, ...style } }, rest), children);
}

Object.assign(__ds_ns, { Button, Logo, Card, PhotoSlot, Tag });
})();
