// Brushes shared by the painted decorations (decoration-scenes.js and decoration-scenes-more.js).
export const {PI, sin, cos, min, max, abs, floor, pow, sqrt, hypot} = Math, TAU = PI * 2;
export const rnd = (i, k = 0) => { const v = sin(i * 127.1 + k * 311.7 + 17.3) * 43758.5453; return v - floor(v); };
export const mix = (a, b, p) => a + (b - a) * p, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ease = p => 1 - pow(1 - clamp(p), 3);
export const loop = (t, speed, i) => { const v = t * speed + rnd(i, 9); return v - floor(v); };
export const fade = p => clamp(min(p * 6, (1 - p) * 4));
export const rgba = (hex, a = 1) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };

// Soft lights are stamped from small ready-made pictures, which is far cheaper than blurring.
export const stamps = new Map();
export function stamp(key, size, paint) {
  let canvas = stamps.get(key);
  if (!canvas) { canvas = document.createElement('canvas'); canvas.width = canvas.height = size; const g = canvas.getContext('2d'); g.translate(size / 2, size / 2); paint(g, size / 2, canvas); stamps.set(key, canvas); }
  return canvas;
}
let widest = Infinity; // profile effects leave out wide glows: those would tint the card's own colours
export function glow(g, x, y, r, color, alpha = 1, core = true) { if (r > widest) return;
  if (alpha <= .01 || r <= 0) return;
  const picture = stamp(color + core, 64, (c, s) => { const p = c.createRadialGradient(0, 0, 0, 0, 0, s); if (core) { p.addColorStop(0, '#fff'); p.addColorStop(.12, rgba(color, .95)); } else p.addColorStop(0, rgba(color, .8)); p.addColorStop(.38, rgba(color, .32)); p.addColorStop(1, rgba(color, 0)); c.fillStyle = p; c.fillRect(-s, -s, s * 2, s * 2); });
  const old = g.globalAlpha; g.globalAlpha = old * min(1, alpha); g.drawImage(picture, x - r, y - r, r * 2, r * 2); g.globalAlpha = old;
}
export const light = (g, paint) => { const old = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; paint(); g.globalCompositeOperation = old; };
export const at = (g, x, y, rot, scale, paint) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(scale, scale); paint(); g.restore(); };
export function sparkle(g, x, y, r, color, alpha = 1) {
  if (alpha <= .02) return;
  glow(g, x, y, r * 1.5, color, alpha * .55);
  g.save(); g.globalAlpha *= alpha; g.fillStyle = '#fff'; g.beginPath();
  for (let i = 0; i < 16; i++) { const a = i * PI / 8 - PI / 2, d = i % 2 ? r * .1 : r * (i % 4 ? .3 : i % 8 ? .74 : 1.12); g.lineTo(x + cos(a) * d, y + sin(a) * d); }
  g.fill(); g.strokeStyle = rgba(color, .55); g.lineWidth = r * .035; g.beginPath(); g.arc(x, y, r * .46, 0, TAU); g.stroke(); g.restore();
}
export const twinkle = (t, i, speed = 1) => pow(max(0, sin(t * speed * (.6 + rnd(i, 5)) + rnd(i, 6) * TAU)), 2);

export function stars(g, w, h, t, count, u, seed = 0, color = '#cfe0ff') { for (let i = 0; i < count; i++) { const n = i + seed; glow(g, rnd(n, 1) * w, rnd(n, 2) * h, (1.2 + rnd(n, 3) * 2.6) * u, color, .25 + .75 * twinkle(t, n)); } }
export const P = d => new Path2D(d);

// ---- Fine detail ------------------------------------------------------------------------------------
// Anything rigid (a rose, a gear, a feather) is painted once, large and with as much detail as we like,
// lit and textured, then stamped wherever it is needed. `draw` works in units where the piece spans
// -box..box; each piece is kept at the few sizes it is really shown at, so it is sharp when big and small.
let density = 1;
export const setDensity = value => { density = value; };
export const lin = (g, x0, y0, x1, y1, tones) => { const f = g.createLinearGradient(x0, y0, x1, y1); tones.forEach((tone, i) => f.addColorStop(i / (tones.length - 1), tone)); return f; };
export const rad = (g, x, y, r0, r1, tones) => { const f = g.createRadialGradient(x, y, r0, 0, 0, r1); tones.forEach((tone, i) => f.addColorStop(i / (tones.length - 1), tone)); return f; };
// Many short strokes (fur, bark, brushed metal, scales of light) laid only over what is already painted.
export function scratch(c, n, [x0, y0, x1, y1], angle, length, wide, tones, alpha = .5, seed = 0) {
  c.save(); c.globalCompositeOperation = 'source-atop'; c.lineCap = 'round'; c.lineWidth = wide;
  for (let i = 0; i < n; i++) { const x = mix(x0, x1, rnd(i, seed + 21)), y = mix(y0, y1, rnd(i, seed + 22)), a = (typeof angle === 'function' ? angle(x, y) : angle) + (rnd(i, seed + 23) - .5) * .5, l = length * (.5 + rnd(i, seed + 24)); c.strokeStyle = tones[i % tones.length]; c.globalAlpha = alpha * (.35 + .65 * rnd(i, seed + 25)); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + cos(a + .25) * l * .5, y + sin(a + .25) * l * .5, x + cos(a) * l, y + sin(a) * l); c.stroke(); }
  c.restore();
}
const sheet = n => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = n; return canvas; };
const grainSheet = () => stamp('grain', 256, (c, s) => { c.lineCap = 'round'; for (let i = 0; i < 2600; i++) { const x = (rnd(i, 1) - .5) * 2 * s, y = (rnd(i, 2) - .5) * 2 * s, a = .8 + (rnd(i, 3) - .5) * 1.2, l = 2 + rnd(i, 4) * 7; c.strokeStyle = i % 2 ? '#ffffff' : '#0a0420'; c.globalAlpha = .1 + rnd(i, 5) * .35; c.lineWidth = .6 + rnd(i, 6) * 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(a) * l, y + sin(a) * l); c.stroke(); } });
// Light from the top left, shade at the bottom right, painterly grain and a soft dark outline.
function finish(canvas, n, {lit = 1, edge = 1, grain = 1} = {}) {
  const c = canvas.getContext('2d'), copy = sheet(n), side = sheet(n), k = copy.getContext('2d'), s = side.getContext('2d'); k.drawImage(canvas, 0, 0);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
  if (lit) for (let i = 1; i <= 5; i++) for (const [way, tone, alpha] of [[1, '#ffffff', .13], [-1, '#0a0424', .16]]) { const d = n * .0065 * i * way; s.globalCompositeOperation = 'copy'; s.drawImage(copy, 0, 0); s.globalCompositeOperation = 'destination-out'; s.drawImage(copy, d, d * 1.25); s.globalCompositeOperation = 'source-in'; s.fillStyle = tone; s.fillRect(0, 0, n, n); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = alpha * lit; c.drawImage(side, 0, 0); }
  if (grain && n > 64) { c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .17 * grain; c.drawImage(grainSheet(), 0, 0, n, n); }
  if (edge) { s.globalCompositeOperation = 'copy'; s.drawImage(copy, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#0a0418'; s.fillRect(0, 0, n, n); c.globalCompositeOperation = 'destination-over'; c.globalAlpha = .2 * edge; for (let i = 0; i < 8; i++) c.drawImage(side, cos(i * PI / 4) * n * .009, sin(i * PI / 4) * n * .009 + n * .004); }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}
export function picture(key, size, box, draw, options) {
  const need = abs(size) * box * 2 * density; let n = 64; while (n < need * .85 && n < 512) n *= 2;
  return stamp(`${key}@${n}`, n, (c, half, canvas) => { c.save(); c.scale(half / box, half / box); draw(c); c.restore(); finish(canvas, n, options); });
}
export function sprite(g, key, x, y, sx, rot, box, draw, sy = sx, options) {
  const now = g.getTransform?.(), grown = now && now.a !== undefined ? hypot(now.b, now.d) / density || 1 : 1, art = picture(key, max(abs(sx), abs(sy)) * grown, box, draw, options);
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx, sy); g.imageSmoothingQuality = 'high'; g.drawImage(art, -box, -box, box * 2, box * 2); g.restore();
}

// ---- Drawn pieces ---------------------------------------------------------------------------------
export let WING, WING2, PETAL, HEART, FEATHER;
export const paths = () => { if (WING) return;
  WING = P('M0 0C.12-.75.8-1.35 1.22-1.12C1.5-.9 1.2-.2.75-.02C.45.1.15.1 0 .06Z'); WING2 = P('M0 .04C.4.02.95.18.92.56C.9.95.62 1.2.45 1.02C.25.8.08.5 0 .2Z');
  PETAL = P('M0-1C.62-.7.75.1.28.86L0 .66L-.28.86C-.75.1-.62-.7 0-1Z'); HEART = P('M0 .95C-1.35-.05-1-.95-.5-.95C-.2-.95 0-.72 0-.5C0-.72.2-.95.5-.95C1-.95 1.35-.05 0 .95Z');
  FEATHER = P('M0 0C.13-.3.15-.75 0-1C-.15-.75-.13-.3 0 0Z'); };
export function butterfly(g, x, y, s, rot, flap, a = '#6ee7ff', b = '#7c5cff', alpha = 1) {
  const open = .22 + .78 * abs(cos(flap));
  light(g, () => glow(g, x, y, s * 2.7, b, alpha * .5, false));
  g.save(); g.globalAlpha *= alpha;
  for (const side of [-1, 1]) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(side * open, 1); sprite(g, 'wing' + a + b, 0, 0, s, 0, 1.5, c => {
    for (const [wing, tips, cells] of [[WING2, [[.94, .5], [.92, .75], [.78, .95], [.55, 1.04], [.36, .9]], [[.6, .5], [.5, .72]]], [WING, [[.35, -.72], [.72, -1.05], [1.05, -1.14], [1.3, -1], [1.36, -.75], [1.2, -.4], [.95, -.12]], [[.7, -.62], [.86, -.42]]]]) {
      c.save(); c.fillStyle = rad(c, 0, 0, 0, 1.65, ['#ffffff', a, a, b, '#1c0c4d']); c.fill(wing); c.clip(wing);
      for (let i = 0; i < 260; i++) { const q = atan2(tips[0][1], tips[0][0]) + (rnd(i, 1) - .5) * 5, d = .25 + rnd(i, 2) * 1.35, px = cos(q) * d, py = sin(q) * d; c.strokeStyle = i % 3 ? 'rgba(255,255,255,.2)' : rgba(b, .5); c.lineWidth = .012; c.beginPath(); c.moveTo(px, py); c.lineTo(px * 1.13, py * 1.13); c.stroke(); }
      c.lineCap = 'round'; tips.forEach(([px, py], i) => { for (const [tone, wide] of [['rgba(20,8,60,.6)', .042], ['rgba(255,255,255,.65)', .016]]) { c.strokeStyle = tone; c.lineWidth = wide; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(px * .55, py * .35, px, py); c.stroke(); } if (i) { const [qx, qy] = tips[i - 1]; c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = .013; c.beginPath(); c.moveTo((px * .62), (py * .55)); c.quadraticCurveTo((px + qx) * .36, (py + qy) * .36, qx * .62, qy * .55); c.stroke(); } });
      c.strokeStyle = '#150838'; c.lineWidth = .2; c.stroke(wing); c.strokeStyle = b; c.lineWidth = .06; c.stroke(wing);
      tips.forEach(([px, py], i) => { for (const [d, q] of [[.93, .034], [.85, .024]]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(px * d, py * d, q, 0, TAU); c.fill(); } });
      for (const [px, py] of cells) { for (const [q, tone] of [[.105, '#1c0c4d'], [.08, a], [.05, '#1c0c4d'], [.022, '#ffffff']]) { c.fillStyle = tone; c.beginPath(); c.ellipse(px, py, q * 1.2, q, .4, 0, TAU); c.fill(); } } c.restore(); c.strokeStyle = 'rgba(235,235,255,.85)'; c.lineWidth = .02; c.stroke(wing); }
  }, s, {lit: .5}); g.restore(); }
  sprite(g, 'moth-body', x, y, s, rot, 1, c => { c.strokeStyle = '#d9d2ff'; c.lineWidth = .026; c.lineCap = 'round'; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(0, -.28); c.quadraticCurveTo(k * .08, -.62, k * .3, -.74); c.stroke(); c.fillStyle = '#d9d2ff'; c.beginPath(); c.arc(k * .3, -.74, .035, 0, TAU); c.fill(); } for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? '#3a2470' : '#1b1035'; c.beginPath(); c.ellipse(0, .08 + i * .068, .07 - i * .006, .05, 0, 0, TAU); c.fill(); } c.fillStyle = '#4a3390'; c.beginPath(); c.ellipse(0, -.06, .085, .15, 0, 0, TAU); c.fill(); c.fillStyle = '#1b1035'; c.beginPath(); c.arc(0, -.25, .07, 0, TAU); c.fill(); scratch(c, 60, [-.1, -.2, .1, .1], PI / 2, .06, .012, ['#a99be8', '#0d0622'], .8); });
  g.restore();
}
export function ring(g, r, from, to, t, colors, tilt = .28) {
  g.save(); g.scale(1, tilt); g.lineCap = 'butt';
  for (let i = 0; i < 40; i++) { const p = i / 39, gap = i === 24 || i === 25 || i === 33; g.strokeStyle = rgba(colors[floor(rnd(i, 8) * colors.length)], gap ? .06 : (.22 + .5 * sin(p * PI)) * (.55 + .6 * rnd(i, 7))); g.lineWidth = r * (.018 + .014 * rnd(i, 6)); g.beginPath(); g.arc(0, 0, r * (1.32 + p * .92), from, to); g.stroke(); }
  g.strokeStyle = 'rgba(255,246,224,.75)'; g.lineWidth = r * .012; for (const d of [1.32, 1.86, 2.24]) { g.beginPath(); g.arc(0, 0, r * d, from, to); g.stroke(); }
  g.restore();
  light(g, () => { for (let i = 0; i < 80; i++) { const a = (rnd(i, 1) * TAU + t * (.22 + rnd(i, 2) * .1)) % TAU; if (a >= from % TAU && a <= to) { const d = r * (1.33 + rnd(i, 3) * .9); glow(g, cos(a) * d, sin(a) * d * tilt, r * (.018 + pow(rnd(i, 4), 3) * .07), '#ffe9c4', .9); } } });
}
export function planet(g, x, y, r, t, rot = -.38, c = ['#ffe2b0', '#e08a5b', '#5b2a6e']) {
  light(g, () => glow(g, x, y, r * 2.4, '#a06bff', .55, false));
  at(g, x, y, rot, 1, () => { const rings = ['#f7d9a8', '#c79be8', '#8f7bff', '#ffc99a', '#8a5a6e']; ring(g, r, PI, TAU, t, rings);
    // The surface repeats across two radii, so it can slide past for ever as the planet turns.
    const skin = picture('planet' + c, r, 1, p => { p.fillStyle = c[1]; p.fillRect(-1, -1, 2, 2); const wave = (y0, i, k) => q => y0 + .02 * sin(q * PI * (1 + i % 3) + i * 2) + .012 * sin(q * PI * (4 + i % 4) + k) + .006 * sin(q * PI * 11 + i);
      for (let i = 0; i < 44; i++) { const y0 = -1 + rnd(i, 1) * 2, tone = [c[0], c[2], '#fff4dc', c[1], c[2]][i % 5], f = wave(y0, i, 1), f2 = wave(y0 + .02 + rnd(i, 2) * .1, i, 3); p.fillStyle = rgba(tone, i % 5 === 2 ? .28 : .34); p.beginPath(); for (let k = 0; k <= 50; k++) p.lineTo(-1 + k / 25, f(-1 + k / 25)); for (let k = 50; k >= 0; k--) p.lineTo(-1 + k / 25, f2(-1 + k / 25)); p.fill(); }
      for (const [sx, sy, sr] of [[.25, .28, .2], [-.55, -.3, .11], [.66, -.05, .07], [-.25, .55, .06], [-.7, .12, .05]]) for (let k = 0; k < 9; k++) { p.strokeStyle = rgba([c[2], c[0], c[1]][k % 3], .7); p.lineWidth = sr * .1; p.beginPath(); p.ellipse(sx, sy, sr * (1 - k * .11), sr * .5 * (1 - k * .11), .1, k * .5, k * .5 + 5.4); p.stroke(); }
      scratch(p, 700, [-.95, -1, .9, 1], 0, .07, .006, ['#fff6e0', c[2]], .5); }, {lit: 0, edge: 0});
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); const slide = (t * .035 % 1) * r * 2; g.drawImage(skin, -r + slide, -r, r * 2, r * 2); g.drawImage(skin, -r * 3 + slide + .5, -r, r * 2, r * 2);
    const shade = g.createRadialGradient(-r * .5, -r * .6, r * .1, -r * .2, -r * .2, r * 1.6); [[0, 'rgba(255,250,235,.45)'], [.28, 'rgba(255,240,220,0)'], [.5, 'rgba(8,3,24,.15)'], [.72, 'rgba(8,3,24,.62)'], [1, 'rgba(8,3,24,.96)']].forEach(([p, tone]) => shade.addColorStop(p, tone)); g.fillStyle = shade; g.fillRect(-r, -r, r * 2, r * 2);
    g.strokeStyle = 'rgba(10,4,30,.5)'; g.lineWidth = r * .1; g.beginPath(); g.ellipse(0, -r * .06, r * 1.5, r * .4, 0, 0, PI); g.stroke(); g.restore(); g.strokeStyle = rgba(c[0], .55); g.lineWidth = r * .025; g.beginPath(); g.arc(0, 0, r * .99, 2.5, 5.2); g.stroke();
    ring(g, r, 0, PI, t, rings); });
}
export function jelly(g, x, y, s, t, a = '#7df9ff', b = '#a855f7', seed = 0) {
  const beat = sin(t * 1.9 + seed), wide = 1 + beat * .09, tall = 1 - beat * .1;
  light(g, () => glow(g, x, y, s * 2.8, b, .5, false));
  at(g, x, y, sin(t * .5 + seed) * .16, s, () => { g.lineCap = 'round';
    const sway = (i, q) => sin(q * 5 - t * 2.1 + i * .7 + seed) * .22 * q;
    light(g, () => { for (let i = 0; i < 18; i++) { const px = mix(-.88, .88, i / 17) * wide, len = 1.7 + rnd(i, seed) * 1.6; const p = g.createLinearGradient(0, 0, 0, len); p.addColorStop(0, rgba(a, .75)); p.addColorStop(1, rgba(b, 0)); g.strokeStyle = p; g.lineWidth = .028; g.beginPath(); g.moveTo(px, .05); for (let k = 1; k <= 14; k++) { const q = k / 14; g.lineTo(px * (1 - q * .25) + sway(i, q), q * len); } g.stroke(); if (s > 14) for (let k = 2; k < 12; k += 2) { const q = k / 14; glow(g, px * (1 - q * .25) + sway(i, q), q * len, .05, a, .7 * (1 - q)); } }
      for (let i = 0; i < 5; i++) { const px = (i - 2) * .2, len = 1.35 + rnd(i, 4) * .7, p = g.createLinearGradient(0, 0, 0, len); p.addColorStop(0, 'rgba(255,220,250,.7)'); p.addColorStop(1, rgba(b, 0)); g.fillStyle = p; g.beginPath(); for (let k = 0; k <= 26; k++) { const q = k / 26; g.lineTo(px + sway(i + 3, q) * .8 - (.075 + .05 * abs(sin(k * 1.35))) * (1 - q * .7), q * len); } for (let k = 26; k >= 0; k--) { const q = k / 26; g.lineTo(px + sway(i + 3, q) * .8 + (.075 + .05 * abs(cos(k * 1.35))) * (1 - q * .7), q * len); } g.fill(); } });
    const dome = () => { g.beginPath(); g.moveTo(-wide, .12); g.bezierCurveTo(-wide * 1.08, -1.25 * tall, wide * 1.08, -1.25 * tall, wide, .12); for (let i = 8; i >= 0; i--) g.quadraticCurveTo(wide * (-1 + (i + .5) / 4.5), .27, wide * (-1 + i / 4.5), .12); }; dome();
    const bell = g.createRadialGradient(-.25, -.55, .05, 0, -.2, 1.25); bell.addColorStop(0, 'rgba(255,255,255,.95)'); bell.addColorStop(.22, rgba(a, .75)); bell.addColorStop(.66, rgba(b, .62)); bell.addColorStop(1, rgba(b, .3)); g.fillStyle = bell; g.fill(); g.save(); g.clip();
    light(g, () => { for (let i = -5; i <= 5; i++) { g.strokeStyle = rgba(i % 2 ? a : '#ffd6fb', .42); g.lineWidth = i % 2 ? .022 : .04; g.beginPath(); g.moveTo(i * .02, -.82 * tall); g.bezierCurveTo(i * .13, -.66 * tall, i * .2 * wide, -.3, i * .2 * wide, .2); g.stroke(); } for (let i = 0; i < 26; i++) glow(g, mix(-.85, .85, rnd(i, 11)) * wide, mix(-.72, .05, rnd(i, 12)), .03 + rnd(i, 13) * .05, '#ffffff', .75 * (.5 + .5 * sin(t * 2 + i))); for (const [px, py, q] of [[-.32, -.3, .3], [0, -.4, .34], [.32, -.3, .3]]) { glow(g, px, py, q, '#ff9df5', .8); g.strokeStyle = 'rgba(255,225,252,.75)'; g.lineWidth = .035; g.beginPath(); g.ellipse(px, py, .13, .1, 0, .5, 5.8); g.stroke(); } });
    g.strokeStyle = rgba(b, .5); g.lineWidth = .16; g.beginPath(); g.moveTo(-wide, .1); g.quadraticCurveTo(0, .28, wide, .1); g.stroke(); g.restore(); dome(); g.strokeStyle = rgba(a, .95); g.lineWidth = .04; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = .05; g.beginPath(); g.ellipse(-.4, -.42, .32, .3, -.5, 3.3, 4.9); g.stroke(); });
}
export function petal(g, x, y, s, rot, flip, alpha, a = '#fff0f6', b = '#ff8fbf') {
  if (alpha <= .01) return; g.save(); g.globalAlpha *= alpha;
  sprite(g, 'petal' + a + b, x, y, s * (.25 + .75 * abs(cos(flip))), rot, 1.1, c => { c.fillStyle = lin(c, 0, -1, 0, 1, [a, a, b]); c.fill(PETAL); c.clip(PETAL); c.lineCap = 'round'; for (let i = -7; i <= 7; i++) { c.strokeStyle = i % 2 ? rgba(b, .7) : 'rgba(255,255,255,.55)'; c.lineWidth = .025; c.beginPath(); c.moveTo(i * .015, .9); c.bezierCurveTo(i * .05, .4, i * .12, -.1, i * .1, -.85 + abs(i) * .06); c.stroke(); } c.fillStyle = rgba(b, .5); c.beginPath(); c.ellipse(0, .8, .3, .45, 0, 0, TAU); c.fill(); }, s, {edge: .5}); g.restore();
}
export function blossom(g, x, y, s, rot, a = '#fff3f8', b = '#ff8dbd') {
  sprite(g, 'blossom' + a + b, x, y, s, rot, 1.35, c => {
    for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * TAU / 5); c.translate(0, -.58); c.scale(.6, .62); const p = P('M0 1C-.45.75-.98.1-.78-.5C-.66-.86-.3-1.02-.1-.86L0-.72L.1-.86C.3-1.02.66-.86.78-.5C.98.1.45.75 0 1Z'); c.shadowColor = 'rgba(120,20,70,.55)'; c.shadowBlur = 5; c.fillStyle = lin(c, 0, 1, 0, -1, [b, b, a, a]); c.fill(p); c.shadowColor = 'transparent'; c.save(); c.clip(p); c.lineCap = 'round'; for (let k = -8; k <= 8; k++) { c.strokeStyle = k % 2 ? rgba(b, .75) : 'rgba(255,255,255,.7)'; c.lineWidth = .028; c.beginPath(); c.moveTo(0, 1); c.quadraticCurveTo(k * .05, .2, k * .105, -.75 + abs(k) * .07); c.stroke(); } c.restore(); c.strokeStyle = rgba(b, .8); c.lineWidth = .045; c.stroke(p); c.restore(); }
    c.fillStyle = rad(c, 0, 0, 0, .34, ['#c81e5e', rgba(b, 0)]); c.beginPath(); c.arc(0, 0, .36, 0, TAU); c.fill(); for (let i = 0; i < 17; i++) { const q = i * TAU / 17, d = .3 + rnd(i) * .16; c.strokeStyle = '#ffdbe9'; c.lineWidth = .022; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(q) * d, sin(q) * d); c.stroke(); c.fillStyle = i % 3 ? '#ffd25e' : '#ff9a3d'; c.beginPath(); c.arc(cos(q) * d, sin(q) * d, .042, 0, TAU); c.fill(); c.fillStyle = '#fff8d6'; c.beginPath(); c.arc(cos(q) * d - .012, sin(q) * d - .012, .016, 0, TAU); c.fill(); } c.fillStyle = '#8fc04a'; c.beginPath(); c.arc(0, 0, .06, 0, TAU); c.fill(); });
}
export function bough(g, x, y, s, side, t) {
  g.save(); g.translate(x, y); g.scale(s * side, s); g.rotate(sin(t * .7) * .018);
  sprite(g, 'bough', 62, 40, 100, 0, 1, c => { c.scale(.01, .01); c.translate(-62, -40); c.lineCap = c.lineJoin = 'round'; const limbs = [[9, 'M-10-6C40 8 70 30 122 34'], [6, 'M46 14C62 34 66 56 92 84'], [4, 'M70 24C92 12 112 12 134-2'], [4, 'M66 42C52 56 50 74 40 92'], [3, 'M100 33C118 46 128 58 134 74']]; for (const [tone, extra, dy] of [['#1c0a14', 1.6, .6], ['#4f2a38', 0, 0], ['#7d4a56', -2.6, -.9]]) for (const [wide, d] of limbs) { c.save(); c.translate(0, dy); c.strokeStyle = tone; c.lineWidth = max(.6, wide + extra); c.stroke(P(d)); c.restore(); }
    scratch(c, 420, [-12, -10, 140, 96], .35, 9, .55, ['#c08a92', '#1c0a14', '#2f141e'], .8); for (let i = 0; i < 16; i++) { c.strokeStyle = '#1c0a14'; c.lineWidth = .7; c.beginPath(); c.ellipse(4 + i * 7.6, 2 + i * 2.1, 1.7, 1, .4, 0, TAU); c.stroke(); } }, 100, {grain: .6});
  [[30, 12, 15, -.6], [58, 30, 14, 2.6], [96, 28, 15, -.2], [116, 10, 13, .5], [82, 74, 14, 2.4], [48, 80, 13, -2.6], [128, 62, 13, 2]].forEach(([px, py, r, a], i) => leaf(g, px, py, r, a + sin(t * 1.1 + i) * .06, ['#5a2236', '#a34a5c', '#ffb3b0']));
  [[20, 0, 13], [44, 22, 15], [64, 12, 11], [80, 36, 16], [104, 20, 12], [124, 38, 15], [134, -4, 11], [66, 52, 12], [90, 84, 15], [40, 90, 12], [54, 72, 9], [134, 74, 12], [112, 54, 9], [8, 18, 10], [76, 68, 8]].forEach(([px, py, r], i) => blossom(g, px, py, r * (1 + .03 * sin(t * 1.3 + i)), i * 1.7, i % 3 ? '#fff3f8' : '#ffe0ec', i % 3 ? '#ff93c0' : '#f0609d'));
  [[30, -6], [58, 2], [92, 8], [120, 2], [102, 68], [28, 78], [122, 58]].forEach(([px, py], i) => { petal(g, px, py, 3.6, i * 1.3, 0, 1, '#ff93c0', '#d1326f'); g.fillStyle = '#6b2f3d'; g.beginPath(); g.arc(px - sin(i * 1.3) * 3, py + cos(i * 1.3) * 3, 1.4, 0, TAU); g.fill(); });
  g.restore();
}
export function fire(g, x, y, width, height, t, count, seed = 0, tones = ['#ffd257', '#ff7a18', '#e11d2e', '#5b1130']) {
  light(g, () => { for (let i = 0; i < count; i++) { const n = i + seed, p = loop(t, .32 + rnd(n, 1) * .4, n), px = x + (rnd(n, 2) - .5) * width * (1 - p * .45) + sin(t * 2.4 + n + p * 5) * width * .02, size = height * (.3 + rnd(n, 3) * .16) * pow(1 - p, .8), tone = tones[min(3, floor(p * 3.4 + rnd(n, 4) * .8))]; glow(g, px, y - p * height * (.6 + rnd(n, 5) * .6), size, tone, fade(p) * .4, false); }
    // Sharp tongues inside the soft glow, each a hot core in a cooler skin.
    const licks = max(1, round(count / 7)); for (let i = 0; i < licks; i++) { const n = i + seed + 500, p = loop(t, .55 + rnd(n, 1) * .5, n), px = x + ((i + .2 + rnd(n, 2) * .6) / licks - .5) * width, tall = height * (.45 + rnd(n, 3) * .65) * (.55 + .45 * sin(p * PI)), wide = min(width / licks * .75, tall * .24), lean = sin(t * 3.1 + n * 2) * wide * .9; for (const [q, tone, alpha] of [[1, tones[1], .34], [.66, tones[0], .42], [.34, '#ffffff', .4]]) { const f = g.createLinearGradient(0, y, 0, y - tall * q); f.addColorStop(0, rgba(tone, 0)); f.addColorStop(.25, rgba(tone, alpha * fade(p))); f.addColorStop(1, rgba(tone, .04)); g.fillStyle = f; g.beginPath(); g.moveTo(px - wide * q, y); g.bezierCurveTo(px - wide * 1.3 * q, y - tall * .45 * q, px + lean * .2 - wide * .1, y - tall * .55 * q, px + lean, y - tall * q); g.bezierCurveTo(px + lean * .4 + wide * .3, y - tall * .6 * q, px + wide * 1.4 * q, y - tall * .4 * q, px + wide * q, y); g.fill(); } } });
}
export function embers(g, w, h, t, count, u, color = '#ffa63d') { light(g, () => { for (let i = 0; i < count; i++) { const p = loop(t, .1 + rnd(i, 1) * .16, i); glow(g, rnd(i, 2) * w + sin(t * 1.4 + i * 2 + p * 6) * 14 * u, h * (1.02 - p * 1.08), (1.6 + rnd(i, 3) * 3.4) * u, color, fade(p) * (.55 + .45 * sin(t * 9 + i))); } }); }
export function fireWing(g, s, side, t) {
  g.save(); g.scale(side * s, s); g.rotate(-.1 + sin(t * 1.5) * .1);
  const layers = [[15, 1.02, 1.5, 1.05, ['#ffd257', '#ff7a18', '#d81e3a', '#6b0a2a']], [12, .78, 1.45, 1.1, ['#fff0a0', '#ffb52e', '#ff6a13', '#c41f2f']], [10, .54, 1.38, 1.2, ['#fffbe0', '#ffe27a', '#ffa52e', '#ff6a13']], [8, .33, 1.3, 1.4, ['#ffffff', '#fff3b8', '#ffd257', '#ffa52e']]];
  for (const [count, len, spread, wide, tones] of layers) for (let i = 0; i < count; i++) { const p = i / (count - 1), angle = mix(.12, spread + .75, p) + sin(t * 1.5 - p * 1.6) * .05; quill(g, .1 + (1 - p) * .16, .06 - (1 - p) * .1, len * (1.12 - p * .5), angle, tones, wide); }
  g.restore();
}
export function phoenix(g, x, y, s, t) {
  light(g, () => { glow(g, x, y, s * 1.9, '#ff5a1f', .55, false); });
  at(g, x, y + sin(t * 1.5) * s * .03, 0, 1, () => {
    for (let k = 0; k < 2; k++) for (let i = -4 + k; i <= 4 - k; i++) { const a = PI - i * .15 + sin(t * 1.3 + i + k) * .05, l = (1.42 - abs(i) * .13 - k * .4) * s; quill(g, 0, .1 * s, l, a, k ? ['#fff0a0', '#ffb52e', '#ff6a13'] : ['#ffd257', '#ff6a13', '#c41f2f'], .9); if (!k) { const ex = sin(a) * l * .86, ey = .1 * s - cos(a) * l * .86; for (const [q, tone] of [[.062, '#7a0f35'], [.045, '#ffd257'], [.025, '#e11d2e'], [.01, '#fff']]) { g.fillStyle = tone; g.beginPath(); g.ellipse(ex, ey, q * s * .75, q * s, a, 0, TAU); g.fill(); } } }
    fireWing(g, s, 1, t); fireWing(g, s, -1, t);
    sprite(g, 'phoenix', 0, 0, s, 0, .95, c => { c.lineCap = 'round'; for (const [d, l] of [['M-.02-.52C-.1-.62-.2-.66-.28-.64', [-.28, -.64]], ['M.02-.54C-.04-.68-.12-.76-.22-.8', [-.22, -.8]], ['M.05-.54C.03-.68-.01-.78-.08-.88', [-.08, -.88]]]) { c.strokeStyle = '#ffb52e'; c.lineWidth = .028; c.stroke(P(d)); c.fillStyle = '#ff5a1f'; c.beginPath(); c.arc(...l, .034, 0, TAU); c.fill(); c.fillStyle = '#fff3b8'; c.beginPath(); c.arc(...l, .016, 0, TAU); c.fill(); }
      c.fillStyle = '#7a3a10'; c.fill(P('M.1-.47L.3-.4L.1-.36Z')); c.fillStyle = '#ffcf5e'; c.fill(P('M.1-.49L.29-.41L.11-.41Z')); const body = P('M0 .46C-.24.22-.2-.02-.11-.16C-.05-.26-.09-.36-.06-.45C-.02-.56.1-.56.13-.46C.15-.4.12-.28.12-.2C.12-.14.2 0 .19.12C.18.26.1.38 0 .46Z'); c.fillStyle = lin(c, -.1, -.5, .1, .45, ['#fff8d6', '#ffcf5e', '#ff8a1f', '#d8301c']); c.fill(body); c.save(); c.clip(body); for (let row = 0; row < 15; row++) for (let i = -4; i <= 4; i++) { const px = i * .05 + (row % 2) * .025, py = -.32 + row * .052; c.fillStyle = `rgba(${row < 5 ? '255,244,190' : row < 10 ? '255,190,80' : '240,90,30'},.75)`; c.strokeStyle = 'rgba(150,30,10,.55)'; c.lineWidth = .007; c.beginPath(); c.moveTo(px - .027, py); c.quadraticCurveTo(px - .024, py + .05, px, py + .062); c.quadraticCurveTo(px + .024, py + .05, px + .027, py); c.fill(); c.stroke(); } c.restore();
      c.fillStyle = '#5b1130'; c.beginPath(); c.ellipse(.06, -.45, .036, .03, -.2, 0, TAU); c.fill(); c.fillStyle = '#ffd257'; c.beginPath(); c.arc(.065, -.45, .019, 0, TAU); c.fill(); c.fillStyle = '#1a0510'; c.beginPath(); c.arc(.067, -.45, .01, 0, TAU); c.fill(); }); });
}
export function curtains(g, w, top, height, t, tones, step = 5) {
  light(g, () => tones.forEach(([tone, tail], k) => { for (let x = -step; x < w + step; x += step) { const p = x / w * 6, y = top + sin(p * .8 + t * .22 + k * 2) * height * .16 + sin(p * 2.1 - t * .3 + k) * height * .07, bright = pow(.5 + .5 * sin(p * 1.6 + t * .42 + k * 2.4 + sin(p * 4 + t * .6) * .5), 1.6) * (.75 + .25 * sin(p * 21 + t * 1.1)), len = height * (.6 + .4 * sin(p * 3.1 + t * .5 + k)); if (bright < .03) continue; const f = g.createLinearGradient(0, y - len * .55, 0, y + len * .5); f.addColorStop(0, rgba(tail, 0)); f.addColorStop(.45, rgba(tail, .3 * bright)); f.addColorStop(.8, rgba(tone, .62 * bright)); f.addColorStop(1, rgba(tone, 0)); g.fillStyle = f; g.fillRect(x, y - len * .55, step + .6, len * 1.05); } }));
}
export function ridge(g, w, h, base, size, color, seed) {
  const top = i => base - (rnd(i, seed) * .7 + (i % 2) * .3) * size, points = []; for (let i = 0; i < 14; i++) for (let k = 0; k < 6; k++) { const p = i + k / 6; points.push([p / 14 * w, mix(top(i), top(i + 1), k / 6) + (k ? (rnd(i * 6 + k, seed + 2) - .5) * size * .1 : 0)]); } points.push([w, top(14)]);
  g.save(); g.beginPath(); g.moveTo(0, h); points.forEach(p => g.lineTo(...p)); g.lineTo(w, h); g.closePath(); g.fillStyle = color; g.fill(); g.clip();
  for (let i = 1; i < 14; i++) if (top(i) < top(i - 1) && top(i) < top(i + 1)) { const x = i / 14 * w, y = top(i), k = size * .34; g.fillStyle = 'rgba(225,242,255,.75)'; g.beginPath(); g.moveTo(x, y - 2); g.lineTo(x + k * .9, y + k * 1.05); for (let q = 0; q < 7; q++) g.lineTo(x + k * (.7 - q * .26), y + k * (q % 2 ? .45 + rnd(q, i) * .3 : .85 + rnd(q, i) * .4)); g.lineTo(x - k, y + k * 1.05); g.fill(); g.fillStyle = 'rgba(4,12,34,.4)'; g.beginPath(); g.moveTo(x, y - 2); g.lineTo(x + size * 1.1, y + size * 1.3); g.lineTo(x + k * .1, y + size * 1.3); g.lineTo(x + k * .22, y + k * .8); g.lineTo(x - k * .08, y + k * .4); g.fill(); }
  g.restore();
}
export function pines(g, w, h, size, count, color, seed) { for (let i = 0; i < count; i++) { const x = (i + rnd(i, seed)) / count * w, s = size * (.55 + rnd(i, seed + 1) * .6); sprite(g, 'pine' + color + i % 3, x, h, s, 0, 1.05, c => { c.fillStyle = '#1d1420'; c.fillRect(-.022, -.2, .044, .2); for (let k = 0; k < 11; k++) { const y = -.98 + k * .083, r = .035 + k * .027; c.fillStyle = lin(c, -r, 0, r, 0, ['#1c4256', color, color]); c.beginPath(); c.moveTo(0, y - .05); for (let q = 0; q <= 9; q++) { const p = q / 9 * 2 - 1; c.lineTo(-p * r * (1 + .15 * rnd(q, k + i)), y + .1 - abs(p) * -.03 + (q % 2) * .035); } c.closePath(); c.fill(); c.strokeStyle = 'rgba(200,228,250,.5)'; c.lineWidth = .011; c.lineCap = 'round'; c.beginPath(); c.moveTo(-.01, y - .035); c.quadraticCurveTo(-r * .5, y + .03, -r * .92, y + .085); if (k % 2) { c.moveTo(.01, y); c.lineTo(r * .55, y + .055); } c.stroke(); } }, s, {lit: .2, edge: .4, grain: .3}); } }
export function snow(g, w, h, t, count, u, seed = 0) { for (let i = 0; i < count; i++) { const n = i + seed, near = rnd(n, 3), p = loop(t, .035 + near * .07, n); glow(g, ((rnd(n, 1) + sin(t * .3 + n) * .03 + p * .08) % 1) * w, p * h * 1.06 - 4, (1.4 + near * 3.6) * u, '#eaf6ff', fade(p) * (.35 + near * .6)); } }
export function heart(g, x, y, s, rot, alpha, a = '#ffc2dc', b = '#f0347c') {
  light(g, () => glow(g, x, y, s * 2.3, b, alpha * .45, false)); g.save(); g.globalAlpha *= alpha;
  sprite(g, 'heart' + a + b, x, y, s, rot, 1.35, c => { c.fillStyle = rad(c, -.35, -.5, .05, 1.6, ['#ffffff', a, b, '#8c1150', '#4d0630']); c.fill(HEART); c.save(); c.clip(HEART);
    // Cut like a gem: facets round a flat middle.
    const rimPath = [[0, .95], [-.55, .42], [-1, -.12], [-1.02, -.6], [-.5, -.95], [0, -.52], [.5, -.95], [1.02, -.6], [1, -.12], [.55, .42]], inner = rimPath.map(([px, py]) => [px * .56, py * .56 - .05]); rimPath.forEach((p, i) => { const q = rimPath[(i + 1) % 10], m = inner[i], n = inner[(i + 1) % 10], lite = [.05, .3, .16, .42, .34, .1, .3, .06, 0, .02][i]; c.fillStyle = i > 6 || !i ? `rgba(70,0,40,${.34 - lite})` : `rgba(255,255,255,${lite})`; c.beginPath(); c.moveTo(p[0] * 1.2, p[1] * 1.2); c.lineTo(q[0] * 1.2, q[1] * 1.2); c.lineTo(...n); c.lineTo(...m); c.fill(); c.strokeStyle = 'rgba(255,235,245,.5)'; c.lineWidth = .02; c.stroke(); });
    c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(-.55, -.4); c.lineTo(-.1, -.3); c.lineTo(-.3, .1); c.fill(); for (let i = 0; i < 24; i++) { c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc((rnd(i, 1) - .5) * 1.7, (rnd(i, 2) - .55) * 1.5, .008 + rnd(i, 3) * .018, 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(255,170,215,.7)'; c.lineWidth = .1; c.beginPath(); c.arc(0, -.1, .86, .3, 1.5); c.stroke(); c.restore(); c.strokeStyle = 'rgba(255,225,240,.85)'; c.lineWidth = .05; c.stroke(HEART); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = .11; c.beginPath(); c.arc(-.46, -.42, .32, PI * .98, PI * 1.42); c.stroke(); c.lineWidth = .09; c.beginPath(); c.arc(-.46, -.42, .32, PI * 1.55, PI * 1.6); c.stroke(); }, s, {grain: .3}); g.restore();
}
export function galaxy(g, x, y, r, t, count, tilt = .52, rot = -.45) {
  light(g, () => { glow(g, x, y, r * 1.15, '#6d3bff', .6, false); g.save(); g.translate(x, y); g.rotate(rot);
    const spiral = (d, arm, off) => { const a = arm * TAU / 3 + d * 5.2 + off - t * (.34 - d * .2); return [cos(a) * d * r, sin(a) * d * r * tilt]; };
    for (let i = 0; i < 110; i++) { const d = .16 + .8 * (floor(i / 3) / 36), [px, py] = spiral(d, i % 3, (rnd(i, 7) - .5) * .5); glow(g, px, py, r * (.07 + rnd(i, 8) * .06), ['#5b4bff', '#b83bd8', '#ff5f9e', '#3f8bff'][floor(rnd(i, 9) * 4)], .3 * (1.15 - d), false); }
    for (let i = 0; i < count * 1.5; i++) { const d = pow(rnd(i, 1), .72), [px, py] = spiral(d, i % 3, (rnd(i, 2) - .5) * (.95 - d * .45)), tone = d < .25 ? '#ffe7bd' : ['#8fb4ff', '#d58bff', '#ff8ad0'][floor(rnd(i, 4) * 3)]; glow(g, px, py, r * (.009 + rnd(i, 3) * .024 + (rnd(i, 5) > .965 ? .05 : 0)), tone, (.45 + .55 * twinkle(t, i, 1.5)) * (1.1 - d * .5)); }
    for (let i = 0; i < 7; i++) { const [px, py] = spiral(.3 + i * .1, i, .1); sparkle(g, px, py, r * .05, '#e6dcff', .4 + .6 * twinkle(t, i + 60)); }
    g.scale(1, tilt + .12); glow(g, 0, 0, r * .42, '#ffcf8f', .95); glow(g, 0, 0, r * .16, '#fff1d6', 1); g.restore(); });
}
export function meteor(g, w, h, t, every, seed, u) { const n = floor(t / every + seed), p = (t / every + seed - n) * every / 1.1; if (p > 1) return; const x = mix(w * (.35 + rnd(n, seed) * .7), -w * .15, p * .8), y = mix(-h * .05, h * (.35 + rnd(n, 4) * .3), p * .8), l = w * .24; light(g, () => { const f = g.createLinearGradient(x, y, x + l, y - l * .62); f.addColorStop(0, `rgba(255,255,255,${fade(p)})`); f.addColorStop(1, 'rgba(140,170,255,0)'); g.strokeStyle = f; g.lineWidth = 2.2 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * .62); g.stroke(); glow(g, x, y, 8 * u, '#bcd0ff', fade(p)); }); }
export function smoke(g, points, t, s, tone = '#3b1466', edge = '#9b3bff') { points.forEach(([x, y], i) => { const px = x + sin(t * .5 + i * 1.9) * s * .22, py = y + cos(t * .42 + i * 2.3) * s * .2; glow(g, px, py, s * (1.05 + .22 * sin(t * .7 + i)), tone, .85, false); light(g, () => glow(g, px + s * .1, py - s * .1, s * .7, edge, .16 + .08 * sin(t + i), false)); }); }
export function eye(g, x, y, s, rot, t, seed, iris = '#ff3d6e') {
  const cycle = (t * .22 + rnd(seed, 1)) % 1, lid = cycle < .06 ? abs(cycle - .03) / .03 : 1, open = clamp(lid) * ease((t - rnd(seed, 2) * 1.6) / .5); if (open < .03) return;
  const lx = sin(floor(t * .7 + rnd(seed, 3) * 9) * 7.7 + seed) * .24, ly = cos(floor(t * .7 + rnd(seed, 3) * 9) * 3.1 + seed) * .08;
  light(g, () => glow(g, x, y, s * 1.9, iris, .5 * open, false));
  at(g, x, y, rot, s, () => { const lids = P(`M-1.05 .08Q-.1 ${-.95 * open} 1.05-.1Q.15 ${.75 * open}-1.05 .08Z`);
    // Folds of skin round the socket, and lashes.
    g.lineCap = 'round'; for (let k = 3; k >= 0; k--) { g.strokeStyle = ['#2a0838', '#4a1360', '#2a0838', '#160320'][k]; g.lineWidth = .1; g.stroke(P(`M${-1.12 - k * .05} .1Q-.1 ${-(1.05 + k * .17) * (.35 + open * .65)} ${1.12 + k * .05}-.12`)); g.stroke(P(`M${-1.1 - k * .04} .1Q.15 ${(.85 + k * .13) * (.35 + open * .65)} ${1.1 + k * .04}-.1`)); }
    for (let i = 0; i < 13; i++) { const p = i / 12, q = 1 - p, px = q * q * -1.05 + 2 * p * q * -.1 + p * p * 1.05, py = q * q * .08 + 2 * p * q * -.95 * open + p * p * -.1, a = mix(-2.5, -.6, p); g.fillStyle = '#0d0114'; g.beginPath(); g.moveTo(px - .05, py); g.quadraticCurveTo(px + cos(a) * .2, py + sin(a) * .24, px + cos(a) * .3 + .05, py + sin(a) * .42); g.quadraticCurveTo(px + cos(a) * .15 + .06, py + sin(a) * .2, px + .05, py); g.fill(); }
    g.save(); g.clip(lids); sprite(g, 'eyeball', 0, 0, 1, 0, 1.2, c => { c.fillStyle = rad(c, 0, 0, .3, 1.15, ['#5a1230', '#2a0418', '#0a0108']); c.fillRect(-1.2, -1.2, 2.4, 2.4); c.lineCap = 'round'; for (let i = 0; i < 46; i++) { let a = rnd(i, 1) * TAU, px = cos(a) * 1.1, py = sin(a) * .8; c.strokeStyle = i % 3 ? 'rgba(255,50,90,.5)' : 'rgba(190,60,255,.5)'; c.lineWidth = .02; c.beginPath(); c.moveTo(px, py); for (let k = 0; k < 5; k++) { a = atan2(-py, -px) + (rnd(i, k + 4) - .5) * 1.7; px += cos(a) * .11; py += sin(a) * .11; c.lineTo(px, py); } c.stroke(); } }, 1, {lit: 0, edge: 0});
    sprite(g, 'iris' + iris, lx, ly, 1, 0, .6, c => { c.beginPath(); c.arc(0, 0, .52, 0, TAU); c.fillStyle = rad(c, 0, 0, .02, .52, ['#fff6c2', '#ffc04a', '#ff9d3d', iris, iris, '#2a0216']); c.fill(); c.clip(); c.lineCap = 'round'; for (let i = 0; i < 150; i++) { const a = i / 150 * TAU, d = .3 + rnd(i, 1) * .22; c.strokeStyle = ['rgba(255,240,170,.65)', 'rgba(70,0,30,.55)', rgba(iris, .8)][i % 3]; c.lineWidth = .011; c.beginPath(); c.moveTo(cos(a) * .12, sin(a) * .16); c.quadraticCurveTo(cos(a + .1) * d * .6, sin(a + .1) * d * .6, cos(a) * d, sin(a) * d); c.stroke(); } c.strokeStyle = 'rgba(255,220,140,.7)'; c.lineWidth = .02; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, d = .23 + .03 * (i % 2); c.lineTo(cos(a) * d, sin(a) * d); } c.stroke(); }, 1, {lit: 0, edge: 0});
    g.fillStyle = '#0a0108'; g.beginPath(); g.moveTo(lx, ly - .43); g.quadraticCurveTo(lx + .13, ly, lx, ly + .43); g.quadraticCurveTo(lx - .13, ly, lx, ly - .43); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(lx - .17, ly - .18, .09, .065, -.5, 0, TAU); g.fill(); g.globalAlpha *= .7; g.beginPath(); g.arc(lx + .17, ly + .17, .035, 0, TAU); g.fill(); g.globalAlpha /= .7; g.strokeStyle = 'rgba(5,0,12,.55)'; g.lineWidth = .3; g.beginPath(); g.moveTo(-1.05, .02); g.quadraticCurveTo(-.1, -.98 * open, 1.05, -.16); g.stroke(); g.restore(); g.strokeStyle = '#1a0420'; g.lineWidth = .1; g.lineJoin = 'round'; g.stroke(lids); g.strokeStyle = rgba(iris, .85); g.lineWidth = .03; g.stroke(lids); });
}
// Only the part outside the avatar's circle, for things that pass behind the head.
export function outside(g, r, paint) { g.save(); g.beginPath(); g.rect(-r * 3, -r * 3, r * 6, r * 6); g.arc(0, 0, r, 0, TAU, true); g.clip('evenodd'); paint(); g.restore(); }
export const polar = (r, a) => [cos(a) * r, sin(a) * r];
export const back = (g, w, h, stops) => { const f = g.createLinearGradient(0, 0, w, 0); stops.forEach(([p, c, a = 1]) => f.addColorStop(p, rgba(c, a))); g.fillStyle = f; g.fillRect(0, 0, w, h); };

export function leaf(g, x, y, s, rot, [dark, mid, lite] = ['#14402a', '#2f8a4a', '#a8e27a']) {
  sprite(g, 'leaf' + dark + mid, x, y, s, rot, 1.1, c => { const p = new Path2D(); p.moveTo(0, 0); for (const k of [1, -1]) for (let i = 1; i <= 9; i++) { const q = k > 0 ? i / 9 : 1 - i / 9, wide = .4 * pow(sin(PI * min(1, q * .92 + .04)), .8); p.lineTo(k * wide, -q); p.lineTo(k * wide * .88, -q - (k > 0 ? .035 : -.035)); } p.closePath(); c.fillStyle = lin(c, -.4, 0, .4, -.6, [dark, mid, lite]); c.fill(p); c.save(); c.clip(p); c.lineCap = 'round'; for (let i = 0; i < 9; i++) for (const k of [-1, 1]) for (const [tone, d] of [['rgba(5,30,15,.45)', .012], [rgba(lite, .8), 0]]) { c.strokeStyle = tone; c.lineWidth = .02; c.beginPath(); c.moveTo(0, -.04 - i * .1 + d); c.quadraticCurveTo(k * .14, -.14 - i * .1 + d, k * .38, -.3 - i * .1 + d); c.stroke(); } c.restore(); c.strokeStyle = lite; c.lineWidth = .035; c.beginPath(); c.moveTo(0, .08); c.lineTo(0, -.94); c.stroke(); });
}
// One long feather with a quill and barbs, base at the origin, pointing up.
export function quill(g, x, y, s, rot, tones, wide = 1) {
  sprite(g, 'quill' + tones, x, y, s * wide, rot, 1.1, c => { const p = P('M0 .04C.13-.12.19-.55.12-.8C.09-.92.03-1 0-1.02C-.05-.98-.13-.88-.15-.7C-.19-.45-.12-.12 0 .04Z'); c.fillStyle = lin(c, 0, 0, 0, -1, tones); c.fill(p); c.save(); c.clip(p); c.lineCap = 'round'; for (let i = 0; i < 90; i++) { const q = i / 90, k = i % 2 ? 1 : -1; c.strokeStyle = i % 4 ? 'rgba(255,255,255,.2)' : 'rgba(40,4,20,.3)'; c.lineWidth = .009; c.beginPath(); c.moveTo(0, -q); c.quadraticCurveTo(k * .07, -q - .04, k * .2, -q - .15); c.stroke(); } for (const [yy, k] of [[-.32, 1], [-.6, -1], [-.78, 1]]) { c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.moveTo(0, yy); c.lineTo(k * .22, yy - .15); c.lineTo(k * .22, yy - .11); c.fill(); } c.restore(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = .016; c.beginPath(); c.moveTo(0, .1); c.quadraticCurveTo(.02, -.5, 0, -.97); c.stroke(); }, s, {lit: .35, edge: .5, grain: .4});
}

// ---- Pieces for frames: (0, 0) is the card's top left corner, and the art stands outside its edge ----
export const {round, atan2, sign} = Math;
export function rrect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, max(0, r)); }
// Only outside the card, for things that rise from behind it.
let tucked = false; // drawn inside the card, where there is no edge to stand on
export function behind(g, w, h, r, paint) { if (tucked) { paint(); return; } g.save(); g.beginPath(); g.rect(-w, -h, w * 3, h * 3); g.roundRect(0, 0, w, h, r); g.clip('evenodd'); paint(); g.restore(); }
export function behindBox(g, x, y, w, h, paint) { g.save(); g.beginPath(); g.rect(-w, -h, w * 4, h * 4); g.rect(x, y, w, h); g.clip('evenodd'); paint(); g.restore(); }
export function rim(g, w, h, r, u, width, tones) {
  if (tucked) return;
  const d = (width / 2 - .8) * u, line = (inset, size, style) => { g.strokeStyle = style; g.lineWidth = size * u; rrect(g, -inset, -inset, w + inset * 2, h + inset * 2, r + inset); g.stroke(); };
  const f = g.createLinearGradient(0, 0, w * .25, h); tones.forEach((tone, i) => f.addColorStop(i / (tones.length - 1), tone));
  line(d, width + 3.2, 'rgba(8,4,18,.35)'); line(d, width + 1.8, 'rgba(8,4,18,.8)'); line(d, width, f);
  // Engraving: slanting cuts, then a bead in every gap, between two polished edges.
  g.save(); if (u * density > 1.25) { g.setLineDash([1.1 * u, 2.6 * u]); line(d, width * .46, 'rgba(10,4,24,.2)'); g.lineDashOffset = -1 * u; line(d - .25 * u, width * .42, 'rgba(255,255,255,.16)'); } g.lineCap = 'round'; g.setLineDash([.01, 22.2 * u]); g.lineDashOffset = 0; line(d, width * .6, 'rgba(8,4,18,.5)'); line(d, width * .44, tones[0]); line(d + .35 * u, width * .16, '#ffffff'); g.restore();
  line(d + (width / 2 - 1) * u, .9, 'rgba(255,255,255,.7)'); line(d + (width * .27) * u, .5, 'rgba(8,4,18,.5)'); line(d - (width * .27) * u, .5, 'rgba(255,255,255,.35)'); line(d - (width / 2 - .8) * u, .9, 'rgba(8,4,18,.5)');
}
// A point on the way round the card, `out` pixels outside it, and which way is outwards.
export function along(w, h, p, out = 0) { let d = (p - floor(p)) * 2 * (w + h); if (d < w) return [d, -out, 0, -1]; d -= w; if (d < h) return [w + out, d, 1, 0]; d -= h; if (d < w) return [w - d, h + out, 0, 1]; return [-out, h - (d - w), -1, 0]; }
export function ball(g, x, y, r, c) { const f = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r); c.forEach((tone, i) => f.addColorStop(i / (c.length - 1), tone)); g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
// A ring round an avatar: polished and riveted, or covered in fur.
export function band(g, r, tones, wide = .1, fur = false) {
  sprite(g, 'band' + tones + wide + fur, 0, 0, r, 0, 1.3, c => { const d = 1.0 + wide / 2, loop = (at, size, tone) => { c.strokeStyle = tone; c.lineWidth = size; c.beginPath(); c.arc(0, 0, at, 0, TAU); c.stroke(); }; loop(d, wide, lin(c, -1, -1, 1, 1, tones));
    if (fur) { c.lineCap = 'round'; for (let i = 0; i < 900; i++) { const a = rnd(i, 1) * TAU, q = 1 + rnd(i, 2) * wide, l = .035 + rnd(i, 3) * .06; c.strokeStyle = tones[i % tones.length]; c.lineWidth = .011; c.globalAlpha = .75; c.beginPath(); c.moveTo(cos(a) * q, sin(a) * q); c.lineTo(cos(a + l) * (q + .025), sin(a + l) * (q + .025)); c.stroke(); } c.globalAlpha = 1; return; }
    for (let i = 0; i < 120; i++) { const a = i / 120 * TAU; c.strokeStyle = i % 2 ? 'rgba(255,255,255,.22)' : 'rgba(20,6,0,.28)'; c.lineWidth = .014; c.beginPath(); c.moveTo(cos(a) * (d - wide * .26), sin(a) * (d - wide * .26)); c.lineTo(cos(a + .02) * (d + wide * .26), sin(a + .02) * (d + wide * .26)); c.stroke(); }
    loop(d - wide * .34, wide * .09, 'rgba(20,6,0,.6)'); loop(d + wide * .34, wide * .09, 'rgba(20,6,0,.6)'); loop(d - wide * .44, wide * .12, tones[0]); loop(d + wide * .44, wide * .12, tones[0]); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, x = cos(a) * d, y = sin(a) * d; for (const [q, tone] of [[.34, 'rgba(20,6,0,.8)'], [.26, tones[0]], [.1, '#ffffff']]) { c.fillStyle = tone; c.beginPath(); c.arc(x - (q < .2 ? wide * .07 : 0), y - (q < .2 ? wide * .07 : 0), wide * q, 0, TAU); c.fill(); } } }, r, {lit: fur ? .2 : .12, grain: .5});
}
// A furry tail through some points.
export function tail(g, points, wide, tones, seed = 0) {
  g.save(); g.lineCap = g.lineJoin = 'round'; for (const [tone, size] of [['rgba(8,4,18,.7)', wide * 1.35], [tones[0], wide * 1.12], [tones[1], wide * .92]]) { g.strokeStyle = tone; g.lineWidth = size; g.beginPath(); points.forEach(p => g.lineTo(...p)); g.stroke(); }
  for (let i = 1; i < points.length; i++) for (let k = 0; k < 7; k++) { const [x0, y0] = points[i - 1], [x1, y1] = points[i], a = atan2(y1 - y0, x1 - x0), q = (rnd(i * 7 + k, seed) - .5) * wide * .95, m = rnd(i * 7 + k, seed + 1), x = mix(x0, x1, m) - sin(a) * q, y = mix(y0, y1, m) + cos(a) * q, l = wide * .6, b = a + (q > 0 ? .4 : -.4); g.strokeStyle = tones[k % tones.length]; g.lineWidth = wide * .085; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(b) * l, y + sin(b) * l); g.stroke(); }
  g.restore();
}
export function crescent(g, x, y, r, t) { light(g, () => glow(g, x, y, r * 2, '#b9a3ff', .55 + .1 * sin(t), false)); sprite(g, 'crescent', x, y, r, -.35, 1.15, c => { const p = P('M.35-.95A1 1 0 1 0 .35 .95A1.08 1.08 0 0 1 .35-.95Z'); c.fillStyle = lin(c, -1, -1, .6, 1, ['#ffffff', '#ebe3ff', '#c3b0ff', '#7d5cf0']); c.fill(p); c.save(); c.clip(p); scratch(c, 260, [-1, -1, .5, 1], (px, py) => atan2(py, px) + PI / 2, .16, .012, ['#ffffff', '#8a6bff'], .4); for (let i = 0; i < 26; i++) { const a = 1.5 + rnd(i, 1) * 3.3, d = .5 + rnd(i, 2) * .46, q = .025 + pow(rnd(i, 3), 2) * .12, px = cos(a) * d, py = sin(a) * d; c.fillStyle = 'rgba(110,84,214,.42)'; c.beginPath(); c.arc(px, py, q, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = .014; c.beginPath(); c.arc(px, py, q, .2, 2.2); c.stroke(); c.strokeStyle = 'rgba(70,45,170,.6)'; c.beginPath(); c.arc(px, py, q, 3.4, 5.4); c.stroke(); } c.restore(); c.strokeStyle = '#ffffff'; c.lineWidth = .025; c.stroke(p); }); }
export function weed(g, x, y, length, lean, t, tone, u) {
  const point = p => [x + lean * p + sin(p * 6 - t * 1.3) * 5 * u * p, y - length * p]; g.lineCap = 'round';
  for (let k = 0; k < 14; k++) { const a = k / 14, [px, py] = point(a), [qx, qy] = point((k + 1) / 14); g.strokeStyle = rgba(tone, 1 - a * .5); g.lineWidth = 2.6 * u * (1 - a * .7); g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke(); if (k) { const side = k % 2 ? 1 : -1; leaf(g, px, py, (13 - a * 6) * u, side * (.75 + .2 * sin(t * 1.5 + k)), ['#063b46', tone, '#c8ffe0']); } }
}
export function coral(g, x, y, s, rot, tone) { sprite(g, 'coral' + tone, x, y, s, rot, 1.5, c => { c.lineCap = 'round'; const branch = (bx, by, a, l, wide, n, k) => { const ex = bx + sin(a) * l, ey = by - cos(a) * l; for (const [style, extra, d] of [['rgba(30,6,40,.75)', .05, 0], [tone, 0, 0], ['rgba(255,255,255,.4)', -wide * .72, -.02]]) { c.strokeStyle = style; c.lineWidth = wide + extra; c.beginPath(); c.moveTo(bx + d, by); c.quadraticCurveTo((bx + ex) / 2 + d + .03, (by + ey) / 2, ex + d, ey); c.stroke(); } for (let i = 0; i < 9; i++) { const p = rnd(i, k), q = (rnd(i, k + 1) - .5) * wide * .8; c.fillStyle = i % 2 ? 'rgba(255,255,255,.85)' : 'rgba(60,8,50,.55)'; c.beginPath(); c.arc(mix(bx, ex, p) + q, mix(by, ey, p), .011, 0, TAU); c.fill(); } if (n) { branch(ex, ey, a - .52, l * .76, wide * .74, n - 1, k * 2 + 1); branch(ex, ey, a + .46, l * .8, wide * .74, n - 1, k * 2 + 2); } else for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + cos(q) * wide * .5, ey + sin(q) * wide * .5, wide * .2, 0, TAU); c.fill(); } }; branch(0, .2, -.6, .34, .14, 3, 1); branch(0, .2, .62, .32, .14, 3, 2); branch(0, .2, 0, .42, .16, 3, 3); }); }
export function bubble(g, x, y, r, alpha) { if (alpha <= .01) return; g.save(); g.globalAlpha *= alpha; sprite(g, 'bubble', x, y, r, 0, 1.15, c => { c.fillStyle = rad(c, .1, .1, .3, 1, ['rgba(190,240,255,.04)', 'rgba(170,235,255,.12)', 'rgba(200,245,255,.5)']); c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.lineCap = 'round'; [['#ff9df5', .3, 1.5, .84], ['#ffe08a', .5, 1.2, .76], ['#7dffd0', 1.7, 2.7, .82], ['#8fb4ff', 4.9, 6, .84]].forEach(([tone, a, b, d]) => { c.strokeStyle = rgba(tone, .6); c.lineWidth = .08; c.beginPath(); c.arc(0, 0, d, a, b); c.stroke(); }); c.strokeStyle = 'rgba(225,250,255,.95)'; c.lineWidth = .06; c.beginPath(); c.arc(0, 0, .97, 0, TAU); c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = .14; c.beginPath(); c.arc(0, 0, .72, 3.5, 4.35); c.stroke(); c.lineWidth = .1; c.beginPath(); c.arc(0, 0, .72, 4.65, 4.72); c.stroke(); }, r, {lit: 0, edge: 0, grain: 0}); g.restore(); }
export function shard(g, x, y, length, wide, rot, seed) { const tip = (floor(rnd(seed, 1) * 4) / 4 - .4) * .6; sprite(g, 'shard' + tip.toFixed(2), x, y, wide * 1.15, rot, 1.05, c => { const face = (tone, points) => { c.fillStyle = tone; c.beginPath(); points.forEach(p => c.lineTo(...p)); c.closePath(); c.fill(); }; face(lin(c, 0, 0, 0, -1, ['#3f86d8', '#a5dcff', '#ffffff']), [[-.85, 0], [-.6, -.62], [tip, -1], [.1, -.5], [.1, 0]]); face(lin(c, 0, 0, 0, -1, ['#1c4f9e', '#5aa9ee', '#d3f0ff']), [[.1, 0], [.1, -.5], [tip, -1], [.64, -.55], [.85, 0]]); face('rgba(255,255,255,.6)', [[-.6, -.62], [tip, -1], [.1, -.5], [-.2, -.56]]); c.lineCap = 'round'; for (let i = 0; i < 16; i++) { const px = (rnd(i, 1) - .5) * 1.1, py = -rnd(i, 2) * .7; c.strokeStyle = i % 2 ? 'rgba(255,255,255,.7)' : 'rgba(20,70,160,.45)'; c.lineWidth = .02; c.beginPath(); c.moveTo(px, py); c.lineTo(px + (rnd(i, 3) - .5) * .4, py - .08 - rnd(i, 4) * .14); c.lineTo(px + (rnd(i, 5) - .5) * .5, py - .2); c.stroke(); } c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = .045; c.beginPath(); c.moveTo(-.6, -.62); c.lineTo(tip, -1); c.lineTo(.1, -.5); c.lineTo(.1, 0); c.stroke(); }, length); }
export function featherWing(g, s, side, t) { g.save(); g.scale(side * s, s); g.rotate(sin(t * 1.6) * .07); for (const [count, len, wide, tones] of [[11, 1.28, 1.1, ['#ffffff', '#ffdbe9', '#ff9cc4']], [9, .95, 1.15, ['#ffffff', '#fff0f6', '#ffc0da']], [7, .64, 1.25, ['#ffffff', '#ffffff', '#ffdbe9']], [5, .38, 1.4, ['#ffffff', '#ffffff', '#fff0f6']]]) for (let i = 0; i < count; i++) { const p = i / (count - 1); quill(g, p * .12, -p * .12, len * (.72 + p * .28), mix(1.75, .35, p), tones, wide); } g.restore(); }
export function tendril(g, x, y, a, length, wide, t) { g.save(); g.translate(x, y); g.rotate(a); const spot = p => [length * p, sin(p * 4.2 + t * 1.3) * length * .28 * p, (wide * (1 - p * .88)) * .7]; for (let k = 0; k <= 30; k++) { const [px, py, q] = spot(k / 30); g.fillStyle = '#a55bff'; g.beginPath(); g.arc(px, py, q + wide * .17, 0, TAU); g.fill(); } for (let k = 0; k <= 30; k++) { const [px, py, q] = spot(k / 30); g.fillStyle = '#1c0630'; g.beginPath(); g.arc(px, py, q, 0, TAU); g.fill(); g.fillStyle = '#4b1a7a'; g.beginPath(); g.arc(px, py - q * .35, q * .5, 0, TAU); g.fill(); } for (let k = 1; k < 13; k++) { const [px, py, q] = spot(k / 14); g.fillStyle = '#e2b3ff'; g.beginPath(); g.arc(px, py + q * .5, q * .36, 0, TAU); g.fill(); g.fillStyle = '#6b21a8'; g.beginPath(); g.arc(px, py + q * .5, q * .17, 0, TAU); g.fill(); } g.restore(); }

// How far a frame reaches past the card, in its own units (one unit is 1px on a 300px wide card).
export const FRAME_REACH = {top: 62, side: 38, bottom: 42};
export const frameUnit = width => clamp(width / 300, .3, 1.4);

// Set while one picture is painted: how wide a glow may be, and whether a frame is tucked inside its card.
export const setLimits = (reach = Infinity, inside = false) => { widest = reach; tucked = inside; };
