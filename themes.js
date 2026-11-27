// theme engine borrowed from yoink
const HEART = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
const BAT_UP = [
  '100000000000001',
  '110000101000011',
  '111000111000111',
  '111101212101111',
  '011111111111110',
  '001110111011100',
  '000000010000000',
];
/* ================= themes ================= */
const hex2rgb = h => {
  h = h.replace('#', '');
  if (h.length === 3) h = [...h].map(c => c + c).join('');
  const n = parseInt(h, 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
};
const rgb2hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = hex2rgb(a), y = hex2rgb(b); return rgb2hex(x.map((v, i) => v + (y[i] - v) * t)); };
const lum = h => {
  const [r, g, b] = hex2rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  return .2126 * r + .7152 * g + .0722 * b;
};
const al = (h, a) => { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; };
const hsl = (h, s, l) => {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgb2hex([f(0) * 255, f(8) * 255, f(4) * 255]);
};

// little pixel icons for the tiled backgrounds
const SKULL = ['0111110', '1111111', '1001001', '1001001', '1111111', '0110110', '0101010'];
const SPARK = ['0001000', '0001000', '0011100', '1111111', '0011100', '0001000', '0001000'];
const STAR = ['00100', '01110', '11111', '01110', '01010'];
const CLOUD = ['0011100', '0111110', '1111111', '1111111'];
const svgUrl = (svg, size) => `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0 / ${size}px ${size}px`;
function iconTile(rows, color, size = 64) {
  const g = (ox, oy, s, op) => `<g transform="translate(${ox} ${oy}) scale(${s})" opacity="${op}" fill="${color}">` +
    rows.map((row, y) => [...row].map((c, x) => c !== '0' ? `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>` : '').join('')).join('') + '</g>';
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" shape-rendering="crispEdges">` +
    g(size * .1, size * .12, size / 32, 1) + g(size * .6, size * .58, size / 44, .55) + '</svg>', size);
}
function webTile(color) {
  const A = [0, 22.5, 45, 67.5, 90].map(d => d * Math.PI / 180), pt = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  let p = A.map(a => `M0 0L${pt(a, 170).join(' ')}`).join('');
  [30, 62, 96, 132].forEach(r => {
    p += `M${pt(A[0], r).join(' ')}`;
    for (let i = 1; i < A.length; i++) {
      const m = (A[i - 1] + A[i]) / 2, [cx, cy] = pt(m, r * .86);
      p += `Q${cx.toFixed(1)} ${cy.toFixed(1)} ${pt(A[i], r).map(v => v.toFixed(1)).join(' ')}`;
    }
  });
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260"><path d="${p}" fill="none" stroke="${color}" stroke-width="1.3"/></svg>`, 260);
}

const glow = t => `radial-gradient(circle at 15% 10%, ${al(t.a1, .14)} 0, transparent 40%), radial-gradient(circle at 85% 90%, ${al(t.a1, .1)} 0, transparent 40%)`;
const PATTERNS = {
  none: () => 'none',
  glow,
  stripes: t => `${glow(t)}, repeating-linear-gradient(45deg, ${al(t.text, .025)} 0 12px, transparent 12px 24px)`,
  grid: t => `repeating-linear-gradient(90deg, ${al(t.a1, .09)} 0 2px, transparent 2px 26px), repeating-linear-gradient(0deg, ${al(t.a2, .06)} 0 2px, transparent 2px 26px)`,
  zebra: t => `repeating-linear-gradient(-55deg, ${al(t.text, .07)} 0 18px, transparent 18px 44px)`,
  dots: t => `radial-gradient(${al(t.a1, .28)} 2px, transparent 2.5px) 0 0 / 22px 22px`,
  checks: t => `conic-gradient(${al(t.text, .05)} 25%, transparent 0 50%, ${al(t.text, .05)} 0 75%, transparent 0) 0 0 / 48px 48px`,
  plaid: t => `repeating-linear-gradient(90deg, ${al(t.a1, .08)} 0 10px, transparent 10px 40px, ${al(t.a2, .06)} 40px 44px, transparent 44px 70px), repeating-linear-gradient(0deg, ${al(t.a1, .08)} 0 10px, transparent 10px 40px, ${al(t.a2, .06)} 40px 44px, transparent 44px 70px)`,
  raccoon: t => `repeating-linear-gradient(0deg, ${al(t.text, .06)} 0 26px, transparent 26px 52px)`,
  wood: t => `repeating-linear-gradient(90deg, rgba(0,0,0,.22) 0 3px, transparent 3px 96px), repeating-linear-gradient(90deg, ${al(t.a2, .035)} 0 48px, transparent 48px 96px), repeating-linear-gradient(0deg, rgba(0,0,0,.06) 0 2px, transparent 2px 11px)`,
  scanlines: t => `${glow(t)}, repeating-linear-gradient(0deg, ${al(t.text, .045)} 0 1px, transparent 1px 4px)`,
  rain: t => `${glow(t)}, repeating-linear-gradient(100deg, ${al(t.a2, .08)} 0 1px, transparent 1px 23px)`,
  stars: t => [[20, 30, 1.6, t.text, .8], [95, 70, 1.1, t.a2, .9], [150, 125, 1.6, t.text, .55], [55, 150, 1.1, t.a1, .9], [130, 20, 1, t.text, .6]]
    .map(([x, y, r, c, o]) => `radial-gradient(${r}px ${r}px at ${x}px ${y}px, ${al(c, o)}, transparent) 0 0 / 180px 180px`).join(', ') + ', ' + glow(t),
  hearts: t => iconTile(HEART, al(t.a1, .2)),
  bats: t => iconTile(BAT_UP, al(t.a1, .16), 80),
  skulls: t => iconTile(SKULL, al(t.text, .09)),
  sparkles: t => iconTile(SPARK, al(t.a2, .3)),
  pixelstars: t => iconTile(STAR, al(t.a2, .25), 56),
  clouds: t => iconTile(CLOUD, al(t.text, .12), 80),
  web: t => `${webTile(al(t.text, .09))}, ${glow(t)}`,
};
const BORDERS = ['solid', 'dashed', 'dotted', 'double'];
const TITLES = {
  solid: t => `linear-gradient(${t.a1}, ${t.a1})`,
  fade: t => `linear-gradient(90deg, ${t.a1}, ${t.a2})`,
  drip: t => `linear-gradient(180deg, ${t.a2}, ${t.a1})`,
  rainbow: () => 'linear-gradient(90deg, #ff3ec8, #ffe53e, #3eff8b, #00e5ff, #b43eff)',
  chrome: () => 'linear-gradient(180deg, #ffffff, #aab4c3 48%, #6b7687 52%, #e9eef5)',
};
const FONTS = {
  pixel: 'Pixelify Sans', tiny: 'Silkscreen', arcade: 'Press Start 2P', glitch: 'Rubik Glitch',
  drippy: 'Rubik Wet Paint', spooky: 'Creepster', bubbly: 'Chewy', scribble: 'Caveat',
};

const T = (id, name, bg, card, text, a1, a2, line, pattern, border = 'solid', title = 'fade', font = 'pixel') =>
  ({ id, name, bg, card, text, a1, a2, line, pattern, border, title, font });
const BUILTIN = [
  T('bubblegum', 'bubblegum', '#0d0a0d', '#1a1218', '#fbe9f2', '#ff5fa8', '#ffb3d6', '#3a2433', 'stripes', 'solid', 'solid'),
  T('stitches', 'stitches', '#0a0a0a', '#151315', '#ffffff', '#ff2d95', '#6ef5c8', '#ff2d95', 'grid', 'dashed'),
  T('scene', 'scene', '#050505', '#111111', '#f5f5f5', '#00e5ff', '#ff3ec8', '#333333', 'zebra', 'solid', 'rainbow'),
  T('vampire', 'soft vampire', '#0f0708', '#1b0e10', '#f6e7e9', '#e0245e', '#f7c6d0', '#45202a', 'bats', 'solid', 'drip'),
  T('cotton', 'cotton candy', '#fff0f7', '#ffffff', '#3a1f2e', '#ff4f9d', '#b48cff', '#f6c6dd', 'dots'),
  T('emonight', 'emo night', '#0b0b10', '#14141c', '#e9e9f5', '#ff4d8d', '#7a7aff', '#2a2a3d', 'stars'),
  T('raccoon', 'raccoon', '#0b0b0b', '#161616', '#f2f2f2', '#ff3355', '#ffffff', '#3a3a3a', 'raccoon', 'solid', 'solid'),
  T('zebra', 'zebra', '#000000', '#0e0e0e', '#ffffff', '#ff1f8f', '#ffffff', '#ffffff', 'zebra', 'double', 'solid'),
  T('toxic', 'toxic', '#070a05', '#11160d', '#efffe0', '#9dff2e', '#ff4fb8', '#2b3a1c', 'plaid', 'solid', 'fade', 'glitch'),
  T('slime', 'slime', '#0a1410', '#10201a', '#e4fff2', '#3effa0', '#b6ff3e', '#1e4034', 'dots', 'dashed', 'drip', 'drippy'),
  T('cherrycola', 'cherry cola', '#140606', '#220c0c', '#ffe9e4', '#ff2b45', '#ffb199', '#4a1a1a', 'hearts'),
  T('bloodmoon', 'blood moon', '#0b0303', '#170707', '#ffe6e0', '#ff3b1f', '#ffa64d', '#3d1410', 'stars', 'solid', 'drip', 'spooky'),
  T('lilaclace', 'lilac lace', '#120d18', '#1d1527', '#efe6ff', '#b77cff', '#f0b8ff', '#3a2a4d', 'web', 'dotted'),
  T('pastelgoth', 'pastel goth', '#1a1720', '#241f2c', '#f3eaff', '#c9a7ff', '#9ff5d8', '#3e3550', 'skulls', 'dashed'),
  T('coffin', 'coffin', '#0a0a0a', '#141414', '#ededed', '#ffffff', '#ff8fc7', '#2e2e2e', 'checks', 'solid', 'chrome'),
  T('webs', 'cobweb', '#0c0c0e', '#16161a', '#e8e8ee', '#c8c8d6', '#ff6fae', '#34343e', 'web', 'solid', 'chrome', 'spooky'),
  T('glitter', 'glitter', '#0a0a0a', '#151015', '#fff0fa', '#ff6ec7', '#ffffff', '#3a2235', 'sparkles'),
  T('galaxy', 'galaxy', '#070718', '#10102a', '#e8e6ff', '#8a7dff', '#ff7ae0', '#2a2a55', 'stars'),
  T('arcade', 'arcade', '#120526', '#1d0b3a', '#f1e9ff', '#ffe13e', '#2ef2ff', '#3f1f73', 'grid', 'solid', 'rainbow', 'arcade'),
  T('static', 'static', '#0c0c0c', '#161616', '#f0f0f0', '#ff2e63', '#08d9d6', '#333333', 'scanlines', 'solid', 'fade', 'glitch'),
  T('deepsea', 'deep sea', '#050d14', '#0a1822', '#e0f4ff', '#22d3ee', '#a78bfa', '#133246', 'rain'),
  T('rainy', 'rainy day', '#11161c', '#1a222b', '#e3ecf5', '#7fb2e5', '#c7d9ea', '#2c3a49', 'rain', 'solid', 'fade', 'scribble'),
  T('blackout', 'blackout', '#000000', '#0a0a0a', '#ffffff', '#ffffff', '#ff5fa8', '#262626', 'none', 'solid', 'solid', 'tiny'),
  T('mintchoc', 'mint choc', '#1a120d', '#261a13', '#f4ece6', '#6fe3c1', '#c99a74', '#4a3426', 'dots', 'solid', 'fade', 'bubbly'),
  T('cozyfarm', 'cozy farm', '#2b1d12', '#3b2818', '#fff3dc', '#7ccf4f', '#ffcf5a', '#6b4a2b', 'wood', 'double'),
  T('strawberry', 'strawberry milk', '#fff2f2', '#ffffff', '#4a1d24', '#ff5c7a', '#ff9fb2', '#ffd0d8', 'hearts', 'solid', 'fade', 'bubbly'),
  T('candyheart', 'candy heart', '#ffe8f3', '#ffffff', '#5a1838', '#ff2f8f', '#ffb020', '#ffc4de', 'hearts', 'double'),
  T('y2k', 'y2k chrome', '#dfe7f1', '#f6f9fc', '#1b2433', '#3d8bff', '#ff6ad5', '#b9c7d9', 'sparkles', 'solid', 'chrome'),
  T('peach', 'peach', '#fff4ec', '#ffffff', '#3d2418', '#ff8a5c', '#ffb8d1', '#ffd8c2', 'dots', 'solid', 'fade', 'scribble'),
  T('bobatea', 'boba tea', '#f6ede3', '#fffaf4', '#3a2a1f', '#a8754f', '#e8a0bf', '#e6d3c0', 'dots', 'dashed', 'fade', 'bubbly'),
  T('dreamy', 'dreamy', '#eef0ff', '#ffffff', '#262446', '#8b7bff', '#ff9ad5', '#d6d8f5', 'clouds'),
  T('nightsky', 'night sky', '#0b1020', '#131a30', '#e6ecff', '#ffd76a', '#9fb4ff', '#26314f', 'pixelstars', 'solid', 'fade', 'tiny'),
];

function themeVars(t) {
  const light = lum(t.bg) > .4;
  return {
    '--bg': t.bg, '--card': t.card, '--field': mix(t.bg, t.card, .35), '--line': t.line,
    '--a1': t.a1, '--a2': t.a2, '--text': t.text, '--dim': mix(t.text, t.bg, .42),
    '--bad': light ? '#d4334a' : '#ff6b6b', '--ink': lum(t.a1) > .3 ? '#000' : '#fff',
    '--shadow': light ? t.text : '#000', '--bstyle': t.border, '--bw': t.border === 'double' ? '4px' : '2px',
    '--off': mix(t.a1, t.bg, .78), '--h1': (TITLES[t.title] || TITLES.fade)(t),
    '--pattern': (PATTERNS[t.pattern] || PATTERNS.none)(t), '--hfont': `'${FONTS[t.font] || FONTS.pixel}'`,
  };
}
function paint(el, t) { const v = themeVars(t); for (const k in v) el.style.setProperty(k, v[k]); return v; }
