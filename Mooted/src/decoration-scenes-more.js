// More themes for the painted decorations; see decoration-scenes.js for what each function is given.
import {PI, TAU, sin, cos, max, abs, pow, atan2, rnd, mix, ease, loop, fade, light, glow, sparkle, twinkle, stars, crescent, outside, behind, rim, along, polar, back, round, petal, bubble, sprite, lin, rad, band, tail} from './decoration-kit.js';
import {catEar, foxEar, rose, briar, plume, raven, fullMoon, koi, lilypad, lantern, dragon, mushroom, cat, pawprint, cherry, strawberry, citrus, crystal, gear, skull, soulFire, whale, puff, maple, fox, brush, softStar} from './decoration-art.js';

// Things drifting down (or up) an area: draw(x, y, i, alpha, size 0..1).
export function drift(w, h, t, count, u, draw, {up = false, speed = .05, sway = 14, seed = 0} = {}) { for (let i = 0; i < count; i++) { const n = i + seed, p = loop(t, speed * (.7 + rnd(n, 1) * .8), n), x = rnd(n, 2) * w * 1.06 - w * .03 + sin(t * 1.1 + n + p * 6) * sway * u, y = h * mix(-.06, 1.06, up ? 1 - p : p); draw(x, y, n, fade(p), rnd(n, 3)); } }
// The same, but outside a card: down (or up) its two sides.
export function sides(w, h, t, count, u, draw, {up = false, speed = .06, seed = 0} = {}) { for (let i = 0; i < count; i++) { const n = i + seed, p = loop(t, speed * (.7 + rnd(n, 1) * .7), n), x = (i % 2 ? w + 12 * u : -12 * u) + sin(t * 1.1 + n + p * 6) * 9 * u; draw(x, mix(-46 * u, h + 30 * u, up ? 1 - p : p), n, fade(p), rnd(n, 3)); } }
// Things standing on a card's edge, turned outwards.
export function edge(w, h, count, out, draw, from = 0) { for (let i = 0; i < count; i++) { const [x, y, nx, ny] = along(w, h, from + (i + .5) / count, out); draw(x, y, atan2(ny, nx) + PI / 2, i); } }
export const spots = (list, draw) => list.forEach((item, i) => draw(...item, i));
export const halo = (g, r, t, colors, alpha = .24) => light(g, () => { for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, [x, y] = polar(r * 1.04, a); glow(g, x, y, r * .16, colors[i % colors.length], alpha + alpha * .5 * sin(a * 3 + t * 1.4), false); } });
export const wavy = (x0, y0, x1, y1, amount, n = 26, phase = 0) => Array.from({length: n + 1}, (_, i) => { const p = i / n, a = atan2(y1 - y0, x1 - x0) + PI / 2, d = sin(p * PI * 5 + phase) * amount; return [mix(x0, x1, p) + cos(a) * d, mix(y0, y1, p) + sin(a) * d]; });
// A dragon's way round a card, with the corners rounded off.
export const roundCard = (w, h, from, to, out, wave, t) => q => { let x = 0, y = 0; for (let k = -3; k <= 3; k++) { const [px, py] = along(w, h, mix(from, to, q) + k * .008, out + sin(q * 26 - t * 1.6) * wave); x += px / 7; y += py / 7; } return [x, y]; };
const BLOOD = ['#2a0210', '#8f0f2f', '#ff4d6d'], NIGHT = ['#12061f', '#45206b', '#a878e0'];
const FRUIT = [['#ff9a1f', '#ffc04a', '#fff3cf'], ['#5fbf2f', '#b8ef6a', '#f4ffd9'], ['#ffd21f', '#ffe96b', '#fffbe0'], ['#ff5d73', '#ff96a0', '#ffeef0']];
const GEM = [['#3b0f7a', '#9b4dff', '#f0d9ff'], ['#7a0f5e', '#ff5cc8', '#ffe0f5'], ['#123a8c', '#4da3ff', '#dcf0ff']];
const LEAF = [['#ffc14d', '#e2461c'], ['#ffe27a', '#f08a1c'], ['#ff8a4d', '#b3202a']];
const PASTEL = [['#fff6bf', '#ffc65c'], ['#ffd9ee', '#ff8fc8'], ['#d9f0ff', '#7cbcff'], ['#e9dcff', '#b08cff']];

export const MORE_SCENES = {
  blackthorn: {
    effect(g, w, h, t, u, front) {
      const go = ease(t / 1.8);
      if (!front) {
        briar(g, wavy(w * 1.03, h * mix(-.1, .62, go), w * .62, -8 * u, 9 * u), 6 * u); briar(g, wavy(-6 * u, h * mix(1.1, .5, go), w * .42, h + 8 * u, 9 * u), 6 * u); briar(g, wavy(w * .98, -8 * u, w * .4, h * .05, 7 * u, 20), 5 * u);
        spots([[.84, .15, 40, 0, 0], [.97, .34, 25, 1, 1], [.62, .045, 24, 2, 1], [.1, .87, 36, 1, 1], [.29, .96, 25, 2, 0], [.02, .67, 20, 0, 0]], (x, y, s, a, c) => rose(g, w * x, h * y, s * u * go * (1 + .02 * sin(t * 1.5 + x * 9)), a + sin(t * .5 + y * 9) * .05, c ? NIGHT : BLOOD));
      }
      drift(w, h, t, front ? 9 : 14, u, (x, y, i, a, s) => petal(g, x, y, (5 + s * 7) * u, t * .8 + i, t * 1.8 + i, a, i % 3 ? '#ff4d6d' : '#a878e0', i % 3 ? '#6b0a24' : '#2a0f45'), {seed: front ? 60 : 0, speed: .06});
    },
    frame(g, w, h, t, u, r) {
      rim(g, w, h, r, u, 5, ['#7c8f7f', '#2b3d31', '#101814']);
      for (const [a, b] of [[[-4, 4], [w / u + 4, 4]], [[w / u + 4, 0], [w / u + 4, h / u]], [[w / u, h / u + 4], [0, h / u + 4]], [[-4, h / u], [-4, 0]]]) briar(g, wavy(a[0] * u, a[1] === 4 ? -4 * u : a[1] * u, b[0] * u, b[1] === 4 ? -4 * u : b[1] * u, 5.5 * u, 32, 1), 4 * u);
      spots([[1, -4, 23, 0, 0], [31, -13, 14, 1, 1], [-8, 27, 12, 2, 1], [w / u, -5, 27, 1, 0], [w / u - 35, -14, 16, 2, 1], [w / u + 8, 31, 14, 0, 1], [w / u * .5, -9, 18, 1, 1], [0, h / u + 3, 21, 2, 1], [28, h / u + 9, 13, 0, 0], [w / u, h / u + 2, 24, 0, 0], [w / u - 31, h / u + 10, 14, 1, 1], [w / u + 6, h / u * .52, 14, 2, 0], [-6, h / u * .6, 15, 1, 0]], (x, y, s, a, c) => rose(g, x * u, y * u, s * u, a + sin(t * .6 + x) * .05, c ? NIGHT : BLOOD));
      sides(w, h, t, 12, u, (x, y, i, a, s) => petal(g, x, y, (3.5 + s * 3) * u, t + i, t * 2 + i, a, '#ff4d6d', '#6b0a24'));
    },
    avatar(g, r, t) {
      halo(g, r, t, ['#8f0f2f', '#45206b']); briar(g, Array.from({length: 41}, (_, i) => polar(r * (1.07 + .035 * sin(i * 1.3)), i / 40 * TAU)), r * .055);
      spots([[2.35, .3, 0], [2.85, .19, 1], [1.8, .18, 1], [-.75, .24, 0], [-.3, .16, 1], [-1.2, .15, 1], [3.5, .14, 0], [.35, .13, 0]], (a, s, c) => rose(g, ...polar(r * 1.1, a), r * s, a + sin(t * .7 + a) * .06, c ? NIGHT : BLOOD));
      for (let i = 0; i < 5; i++) { const p = loop(t, .11, i), [x, y] = polar(r * 1.18, mix(-2.4, 2.4, p) + i); petal(g, x, y, r * .07, t + i, t * 2 + i, fade(p), '#ff4d6d', '#6b0a24'); }
    },
    plate(g, w, h, t) { back(g, w, h, [[0, '#160510', 0], [.5, '#2b0718'], [1, '#5c0f2c']]); briar(g, wavy(w * .45, h * .85, w * 1.02, h * .2, h * .12, 24), h * .07); spots([[.7, .5, .45, 0], [2.0, .72, .3, 1], [1.5, .16, .22, 0], [3, .55, .2, 0], [.1, .95, .3, 1]], (x, y, s, c) => rose(g, w - h * x, h * y, h * s, x + sin(t * .6 + x) * .06, c ? NIGHT : BLOOD)); drift(w * .6, h, t, 8, h / 44, (x, y, i, a) => petal(g, w * .4 + x, y, h * .09, t + i, t * 2 + i, a, '#ff4d6d', '#6b0a24')); },
  },
  ravenfall: {
    effect(g, w, h, t, u, front) {
      if (!front) { fullMoon(g, w * .74, h * .21, 62 * u); const wing = t * 5;
        spots([[.6, .33, 50, .35, 0], [.2, .16, 24, -.4, 1], [.9, .55, 28, .7, 2], [.24, .7, 34, -.7, 3], [.62, .85, 20, .2, 4]], (x, y, s, a, i) => { const go = ease((t - i * .15) / 1.6); raven(g, w * mix(x < .5 ? -.3 : 1.3, x, go) + sin(t * .5 + i) * 12 * u, h * y + sin(t * .8 + i * 2) * 11 * u, s * u, a + sin(t * .5 + i) * .1, wing * (.8 + rnd(i) * .3) + i * 2); }); }
      drift(w, h, t, front ? 7 : 12, u, (x, y, i, a, s) => { g.save(); g.globalAlpha *= a; plume(g, x, y, (15 + s * 17) * u, sin(t * .9 + i) * .9 + PI + i, t * .7 + i); g.restore(); }, {seed: front ? 40 : 0, speed: .045, sway: 24});
    },
    frame(g, w, h, t, u, r) {
      behind(g, w, h, r, () => { fullMoon(g, w * .5, -12 * u, 38 * u); });
      for (let i = 0; i < 16; i++) { const side = i % 2, y = h * (.06 + (i >> 1) * .125), flap = .06 * sin(t * 1.2 + i); behind(g, w, h, r, () => plume(g, side ? w - 4 * u : 4 * u, y + 24 * u, 50 * u, (side ? .75 : -.75) + flap * (side ? 1 : -1), 0, ['#0b0d18', '#4a5580'])); }
      edge(w, h, 34, 0, (x, y, a, i) => behind(g, w, h, r, () => plume(g, x, y, (15 + rnd(i) * 7) * u, a + .5 + .08 * sin(t + i), 0, ['#10131f', '#5a6694'])));
      rim(g, w, h, r, u, 5, ['#c4cdf5', '#4b557f', '#12141f']);
      raven(g, 24 * u, -13 * u, 30 * u, -.35 + sin(t * .8) * .04, .5 + .35 * sin(t * 2)); raven(g, w - 24 * u, -13 * u, 33 * u, .35 + sin(t * .7) * .04, .5 + .35 * sin(t * 2 + 1.4)); raven(g, w * .5, -14 * u, 18 * u, 0, t * 5);
      sides(w, h, t, 10, u, (x, y, i, a, s) => { g.save(); g.globalAlpha *= a; plume(g, x, y, (11 + s * 8) * u, sin(t + i) + PI, t * .8 + i); g.restore(); });
    },
    avatar(g, r, t) { halo(g, r, t, ['#39415f', '#5a6694']); outside(g, r * .97, () => { for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; plume(g, ...polar(r * .95, a), r * (.36 + .08 * rnd(i)), a + PI / 2 + .75 + .05 * sin(t * 1.3 + i), 0, ['#0b0d18', '#4a5580']); } }); raven(g, r * .84, -r * .86, r * .42, .45 + sin(t * .8) * .06, .4 + .5 * sin(t * 2.2)); light(g, () => { for (let i = 0; i < 9; i++) { const [x, y] = polar(r * 1.22, rnd(i) * TAU); sparkle(g, x, y, r * .06, '#b7c4ff', twinkle(t, i)); } }); },
    plate(g, w, h, t) { back(g, w, h, [[0, '#0b0d18', 0], [.5, '#171b30'], [1, '#38426b']]); fullMoon(g, w - h * .8, h * .46, h * .4); light(g, () => stars(g, w, h, t, 26, h / 44, 3)); spots([[1.25, .5, .42, -.5, 0], [2.6, .36, .27, .4, 1], [3.6, .66, .2, -.2, 2]], (x, y, s, a, i) => raven(g, w - h * x, h * (y + .05 * sin(t + i)), h * s, a, t * 5 + i * 2)); },
  },
  koipond: {
    effect(g, w, h, t, u, front) {
      const pals = [undefined, ['#fffaf2', '#23263a', '#ff5a2b'], ['#ffd66b', '#ff9a1f', '#fff3cf'], ['#ffffff', '#ef2f3f', '#9c1024']];
      if (!front) { light(g, () => { for (let i = 0; i < 6; i++) { const p = loop(t, .16, i), x = rnd(i, 1) * w, y = rnd(i, 2) * h; g.strokeStyle = `rgba(190,240,255,${.5 * fade(p) * (1 - p)})`; g.lineWidth = 1.6 * u; for (const k of [1, .62]) { g.beginPath(); g.ellipse(x, y, 58 * u * p * k, 38 * u * p * k, 0, 0, TAU); g.stroke(); } } });
        spots([[.74, .27, 82, 0], [.27, .69, 62, 1], [.78, .78, 48, 2], [.18, .3, 36, 3]], (x, y, s, i) => { const a = t * (.2 + i * .035) * (i % 2 ? -1 : 1) + i * 1.8, go = ease((t - i * .2) / 1.8), px = w * x + cos(a) * 34 * u, py = h * (y + (1 - go) * .5) + sin(a) * 42 * u; koi(g, px, py, s * u, a + (i % 2 ? 0 : PI), t + i * 2, pals[i]); }); }
      else spots([[.96, .07, 40, 14], [.8, -.01, 25, 0], [.02, .94, 44, 15], [.2, 1.01, 27, 0], [1.0, .97, 28, 0]], (x, y, s, f) => lilypad(g, w * x, h * y, s * u, x * 4 + y, f / 40 * 1.3, t));
    },
    frame(g, w, h, t, u, r) {
      rim(g, w, h, r, u, 6, ['#c8f7ff', '#2aa3b8', '#0f4a66']);
      edge(w, h, 22, 5 * u, (x, y, a, i) => { if (rnd(i, 3) > .3) lilypad(g, x, y, (6 + rnd(i, 1) * 6) * u, a + rnd(i, 2) * 3, 0, t); });
      koi(g, w * .36, -17 * u, 42 * u, PI / 2 + sin(t * .7) * .07, t); koi(g, w * .7, -13 * u, 30 * u, -PI / 2 + sin(t * .8) * .08, t + 2, ['#fffaf2', '#23263a', '#ff5a2b']);
      koi(g, w + 12 * u, h * .6, 38 * u, .06 * sin(t), t + 1, ['#ffffff', '#ef2f3f', '#9c1024']); koi(g, -12 * u, h * .5, 36 * u, PI + .06 * sin(t), t + 4, ['#ffd66b', '#ff9a1f', '#fff3cf']); koi(g, w * .44, h + 14 * u, 34 * u, -PI / 2, t + 3);
      spots([[0, 0, 22, .44], [w / u, 0, 26, .46], [w / u, h / u, 24, .42], [0, h / u, 26, .46]], (x, y, s, f) => lilypad(g, x * u, y * u, s * u, x + y, f, t));
    },
    avatar(g, r, t) { halo(g, r, t, ['#2aa3b8', '#7de3ff']); for (const [k, p] of [[0, undefined], [1, ['#fffaf2', '#23263a', '#ff5a2b']]]) { const a = t * .5 + k * PI; koi(g, ...polar(r * 1.14, a), r * .42, a + PI, t + k * 2, p); } spots([[2.3, .26, .5], [-.8, .22, .46], [2.75, .14, 0], [-.4, .13, 0]], (a, s, f) => lilypad(g, ...polar(r * 1.12, a), r * s, a, f, t)); },
    plate(g, w, h, t) { back(g, w, h, [[0, '#06303f', 0], [.5, '#0b5266'], [1, '#17829a']]); light(g, () => { for (let i = 0; i < 5; i++) { const p = loop(t, .2, i); g.strokeStyle = `rgba(200,245,255,${.5 * fade(p) * (1 - p)})`; g.lineWidth = h * .03; g.beginPath(); g.ellipse(w * (.45 + rnd(i, 1) * .5), h * rnd(i, 2), h * p, h * .55 * p, 0, 0, TAU); g.stroke(); } }); koi(g, w - h * 1.7 + sin(t * .6) * h * .15, h * .42, h * .6, -PI / 2 + sin(t * .7) * .1, t); koi(g, w - h * 3.2 + sin(t * .5) * h * .15, h * .64, h * .4, PI / 2, t + 2, ['#fffaf2', '#23263a', '#ff5a2b']); lilypad(g, w - h * .3, h * .8, h * .42, 1, .46, t); lilypad(g, w - h * .75, h * .05, h * .28, 3, 0, t); },
  },
  lanternglow: {
    effect(g, w, h, t, u, front) {
      if (!front) { light(g, () => { stars(g, w, h * .6, t, 40, u * .7, 9, '#ffe9c4'); }); spots([[.8, .2, 46, 0], [.22, .13, 25, 1], [.55, .42, 23, 2], [.13, .5, 32, 3], [.88, .6, 28, 4], [.4, .78, 30, 5], [.7, .92, 18, 6]], (x, y, s, i) => { const go = ease((t - i * .12) / 2.2); lantern(g, w * x + sin(t * .4 + i * 2) * 12 * u, h * (y + (1 - go) * .9) + sin(t * .6 + i) * 11 * u, s * u, t, i % 3 === 1 ? ['#ffe3e0', '#ff5d5d', '#a3122e'] : undefined); }); }
      light(g, () => drift(w, h, t, front ? 16 : 22, u, (x, y, i, a, s) => glow(g, x, y, (2 + s * 4) * u, i % 3 ? '#ffc65c' : '#ff8f4d', a * (.5 + .5 * sin(t * 3 + i))), {up: true, seed: front ? 50 : 0}));
    },
    frame(g, w, h, t, u, r) {
      rim(g, w, h, r, u, 7, ['#ffdf8f', '#c4321c', '#7a1020']); edge(w, h, 30, 3.5 * u, (x, y) => { g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(x, y, 1.6 * u, 0, TAU); g.fill(); });
      gate(g, w, u);
      spots([[-15, 14, 13], [w / u + 15, 14, 13], [w / u * .5, -33, 15], [w / u * .28, -31, 10], [w / u * .72, -31, 10], [-14, h / u * .5, 11], [w / u + 14, h / u * .55, 11], [-10, h / u - 6, 14], [w / u + 10, h / u - 6, 14]], (x, y, s, i) => lantern(g, x * u, y * u, s * u, t, i % 2 ? undefined : ['#ffe3e0', '#ff5d5d', '#a3122e'], 1.5));
      light(g, () => sides(w, h, t, 26, u, (x, y, i, a, s) => glow(g, x, y, (2 + s * 3.5) * u, '#ffc65c', a), {up: true}));
    },
    avatar(g, r, t) { halo(g, r, t, ['#ff9b38', '#ffd36b']); band(g, r, ['#ffe08a', '#e0452a', '#7a1020', '#ffb84d'], .12); spots([[2.35, .2], [.8, .2], [3.05, .13], [.12, .13], [-.8, .13], [-2.3, .13]], (a, s, i) => lantern(g, ...polar(r * 1.16, a), r * s, t, i % 2 ? ['#ffe3e0', '#ff5d5d', '#a3122e'] : undefined, 1.6)); light(g, () => { for (let i = 0; i < 12; i++) { const p = loop(t, .13, i), [x, y] = polar(r * (1.05 + p * .4), rnd(i) * TAU); glow(g, x, y, r * .05, '#ffc65c', fade(p)); } }); },
    plate(g, w, h, t) { back(g, w, h, [[0, '#2a0a10', 0], [.5, '#4a1118'], [1, '#8a2418']]); light(g, () => drift(w * .7, h, t, 22, h / 44, (x, y, i, a, s) => glow(g, w * .32 + x, y, h * (.04 + s * .06), '#ffc65c', a), {up: true, speed: .12})); spots([[.75, .46, .36], [1.9, .4, .25], [2.8, .6, .19], [.1, .7, .22]], (x, y, s, i) => lantern(g, w - h * x, h * (y + .04 * sin(t + i)), h * s, t, i % 2 ? ['#ffe3e0', '#ff5d5d', '#a3122e'] : undefined)); },
  },
  jadewyrm: {
    effect(g, w, h, t, u, front) {
      if (!front) { const go = ease(t / 2.6); dragon(g, q => { const k = q - (1 - go) * 1.2; return [w * (.5 + .37 * sin(k * 6.6 + .9 + sin(t * .35) * .16)) + sin(k * 17 - t * 1.8) * 9 * u, h * (.13 + .84 * k) + cos(k * 13 - t * 1.4) * 9 * u]; }, 21 * u, t, undefined, 130); }
      light(g, () => drift(w, h, t, front ? 10 : 26, u, (x, y, i, a, s) => glow(g, x, y, (2 + s * 4) * u, i % 3 ? '#7dffc8' : '#ffe08a', a), {up: true, seed: front ? 30 : 0}));
    },
    frame(g, w, h, t, u, r) {
      rim(g, w, h, r, u, 6, ['#fff0b8', '#c99a35', '#6b4a12']);
      const k = 300 * u / (2 * (w + h)); dragon(g, roundCard(w, h, .035, .06 + max(.3, k * 1.75), 9 * u, 4.5 * u, t), 13 * u, t, undefined, 190);
      dragon(g, roundCard(w, h, .535, .56 + max(.3, k * 1.6), 8 * u, 4 * u, t + 2), 11 * u, t + 1, ['#8a5a10', '#f0b437', '#fff3c4', '#ff6b3d'], 190);
      light(g, () => { const [x, y] = along(w, h, .012, 25 * u); glow(g, x, y, 13 * u, '#7dffe0', .8 + .2 * sin(t * 3)); sides(w, h, t, 18, u, (px, py, i, a, s) => glow(g, px, py, (2 + s * 3) * u, i % 2 ? '#7dffc8' : '#ffe08a', a), {up: true}); });
    },
    avatar(g, r, t) { halo(g, r, t, ['#2fd39a', '#ffe08a'], .2); const spin = sin(t * .4) * .25; dragon(g, q => polar(r * (1.12 + .035 * sin(q * 20 - t * 2)), -.95 + spin + q * 5.2), r * .125, t, undefined, 150); light(g, () => { for (let i = 0; i < 10; i++) { const p = loop(t, .14, i), [x, y] = polar(r * (1.05 + p * .4), rnd(i) * TAU); glow(g, x, y, r * .05, '#7dffc8', fade(p)); } }); },
    plate(g, w, h, t) { back(g, w, h, [[0, '#042a22', 0], [.5, '#07443a'], [1, '#0f6b5c']]); dragon(g, q => [w - h * .75 - q * w * .62, h * (.5 + .27 * sin(q * 14 - t * 1.6) * (.3 + q))], h * .15, t, undefined, 90); light(g, () => { for (let i = 0; i < 18; i++) glow(g, w * (.4 + rnd(i, 1) * .6), rnd(i, 2) * h, h * .05, i % 2 ? '#7dffc8' : '#ffe08a', twinkle(t, i)); }); },
  },
  sporelight: {
    effect(g, w, h, t, u, front) {
      const tones = [undefined, ['#ffe0fb', '#e45cff', '#5a1a9c'], ['#e4ffd0', '#6fe06a', '#13694a']], go = ease(t / 1.6);
      if (!front) spots([[.86, 1.02, 118, -.12, 0], [.62, 1.03, 62, .1, 1], [.99, 1.02, 58, -.25, 2], [.09, 1.02, 88, .16, 1], [.28, 1.03, 48, -.08, 0], [.44, 1.02, 30, .05, 2], [1.02, .44, 48, -1.05, 0], [1.02, .33, 30, -1.25, 1], [-.02, .5, 38, 1.1, 2]], (x, y, s, a, c) => mushroom(g, w * x, h * y, s * u * mix(.3, 1, go), a, t, tones[c]));
      light(g, () => drift(w, h, t, front ? 18 : 44, u, (x, y, i, a, s) => glow(g, x, y, (1.6 + s * 4.6) * u, ['#7dfff0', '#e79bff', '#b6ff9b'][i % 3], a * (.55 + .45 * sin(t * 2 + i))), {up: true, seed: front ? 70 : 0, sway: 20}));
    },
    frame(g, w, h, t, u, r) {
      const tones = [undefined, ['#ffe0fb', '#e45cff', '#5a1a9c'], ['#e4ffd0', '#6fe06a', '#13694a']];
      rim(g, w, h, r, u, 7, ['#8a6a4a', '#4d3626', '#2a1c16']); edge(w, h, 60, 5 * u, (x, y, a, i) => { g.fillStyle = i % 2 ? '#4f9a4a' : '#2f6f45'; g.beginPath(); g.ellipse(x, y, (4 + rnd(i) * 4) * u, 2.6 * u, a, 0, TAU); g.fill(); });
      spots([[4, 0, 34, -.4, 0], [25, -2, 22, -.05, 1], [w / u - 6, 0, 38, .35, 1], [w / u - 32, -2, 24, .05, 0], [w / u - 50, -2, 15, -.1, 2], [w / u * .46, -2, 17, .08, 2], [w / u + 2, h / u * .4, 21, 1.35, 2], [w / u + 2, h / u * .47, 14, 1.6, 0], [-2, h / u * .56, 23, -1.4, 1], [-2, h / u * .64, 14, -1.65, 2], [2, h / u, 22, -2.3, 2], [w / u - 2, h / u, 24, 2.35, 0]], (x, y, s, a, c) => mushroom(g, x * u, y * u, s * u, a, t, tones[c]));
      light(g, () => sides(w, h, t, 30, u, (x, y, i, a, s) => glow(g, x, y, (1.6 + s * 4) * u, ['#7dfff0', '#e79bff', '#b6ff9b'][i % 3], a), {up: true}));
    },
    avatar(g, r, t) { const tones = [undefined, ['#ffe0fb', '#e45cff', '#5a1a9c'], ['#e4ffd0', '#6fe06a', '#13694a']]; halo(g, r, t, ['#25c9c0', '#e45cff']); outside(g, r * .97, () => spots([[2.3, .5, 0], [2.75, .32, 1], [1.95, .3, 2], [.85, .42, 1], [.45, .28, 0], [1.2, .24, 2], [-.9, .26, 0], [-.6, .18, 2]], (a, s, c) => mushroom(g, ...polar(r * .98, a), r * s, a + PI / 2, t, tones[c]))); light(g, () => { for (let i = 0; i < 14; i++) { const p = loop(t, .1, i), [x, y] = polar(r * (1.05 + p * .4), rnd(i) * TAU); glow(g, x, y, r * .05, i % 2 ? '#7dfff0' : '#e79bff', fade(p)); } }); },
    plate(g, w, h, t) { back(g, w, h, [[0, '#06202e', 0], [.5, '#0b3247'], [1, '#2a1a5c']]); const tones = [undefined, ['#ffe0fb', '#e45cff', '#5a1a9c'], ['#e4ffd0', '#6fe06a', '#13694a']]; light(g, () => drift(w * .7, h, t, 26, h / 44, (x, y, i, a, s) => glow(g, w * .3 + x, y, h * (.03 + s * .06), i % 2 ? '#7dfff0' : '#e79bff', a), {up: true, speed: .1})); spots([[.75, .6, -.08, 0], [1.45, .38, .08, 1], [.2, .42, .1, 2], [2.05, .24, -.05, 2], [2.7, .3, .05, 0]], (x, s, a, c) => mushroom(g, w - h * x, h * 1.04, h * s, a, t, tones[c])); },
  },
  midnightcat: {
    effect(g, w, h, t, u, front) {
      if (!front) { light(g, () => stars(g, w, h * .7, t, 46, u * .8, 5)); crescent(g, w * .78, h * .16, 40 * u, t);
        for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const q = (t * .55 + k * 4.5) % 9, a = i > q ? 0 : max(0, 1 - (q - i) / 6), p = i / 8, x = w * (k ? mix(.95, .3, p) : mix(.05, .72, p)), y = h * (k ? mix(.36, .5, p) : mix(.56, .3, p)) + sin(p * 6) * 16 * u; if (a) pawprint(g, x + (i % 2 ? 9 : -9) * u, y + (i % 2 ? 8 : -8) * u, 13 * u, (k ? -1 : 1) * (PI / 2 - .3), a * .85, k ? '#cdbcff' : '#ffd9a8'); } }
      else { const up = ease((t - .3) / 1.1); cat(g, w * .77, h * 1.0 + (1 - up) * 90 * u, 56 * u, t, 1, true); cat(g, w * .2, h * 1.01 + (1 - ease((t - .8) / 1.1)) * 60 * u, 35 * u, t, 2, true, ['#4a4358', '#a79fc0', '#7dffc8']); }
    },
    frame(g, w, h, t, u, r) {
      behind(g, w, h, r, () => { crescent(g, w * .5, -24 * u, 19 * u, t); });
      for (const [x, y, k, s] of [[w + 1 * u, h * .3, 1, 1], [-1 * u, h * .62, -1, .9]]) { const end = (6 + 7 * sin(t * 1.6)) * u, bez = (a, b, c, d, p) => (1 - p) ** 3 * a + 3 * (1 - p) ** 2 * p * b + 3 * (1 - p) * p * p * c + p ** 3 * d; tail(g, Array.from({length: 19}, (_, i) => [bez(x, x + k * 40 * u * s, x + k * end, x + k * (end + 18 * u), i / 18), bez(y, y + 8 * u, y + 52 * u * s, y + 72 * u * s, i / 18)]), 8.5 * u * s, ['#8f86c4', '#2c2647', '#14121f', '#4b4670']); }
      rim(g, w, h, r, u, 6, ['#d8ceff', '#5b4f94', '#1c1830']);
      cat(g, w * .8, -4 * u, 27 * u, t, 1, true); cat(g, w * .2, -4 * u, 21 * u, t, 2, true, ['#4a4358', '#a79fc0', '#7dffc8']);
      spots([[6, h / u + 3, 9, -.3], [26, h / u + 10, 7, .2], [w / u - 6, h / u + 3, 10, .3], [w / u - 28, h / u + 10, 7, -.2], [w / u * .5, h / u + 7, 8, 0], [w / u + 9, h / u * .72, 7, .4], [-9, h / u * .3, 7, -.4]], (x, y, s, a, i) => pawprint(g, x * u, y * u, s * u, a, .8 + .2 * sin(t * 2 + i), i % 2 ? '#cdbcff' : '#ffd9a8'));
      light(g, () => { for (let i = 0; i < 16; i++) { const [x, y] = along(w, h, rnd(i, 1), (10 + rnd(i, 2) * 22) * u); sparkle(g, x, y, 6 * u, '#e6dcff', twinkle(t, i, 1.4)); } });
    },
    avatar(g, r, t) {
      halo(g, r, t, ['#5b4f94', '#8f7fd8']); const flick = pow(max(0, sin(t * 1.4)), 24) * .16;
      outside(g, r, () => { for (const k of [-1, 1]) { g.save(); g.scale(k, 1); g.rotate(.6 + (k > 0 ? flick : 0)); catEar(g, 0, -r * .98, r * .74); g.restore(); } }); band(g, r, ['#8f86c4', '#2c2647', '#14121f', '#4b4670'], .1, true);
      outside(g, r * 1.02, () => tail(g, Array.from({length: 21}, (_, i) => { const p = i / 20; return polar(r * (1.08 + .24 * p * p * (1 + .3 * sin(t * 2))), 1.9 - p * 1.6); }), r * .13, ['#8f86c4', '#2c2647', '#14121f', '#4b4670']));
      for (const k of [-1, 1]) pawprint(g, ...polar(r * 1.08, PI / 2 + k * .32), r * .1, 0, .95, '#ffd9a8');
    },
    plate(g, w, h, t) { back(g, w, h, [[0, '#0f0d1c', 0], [.5, '#1f1a3a'], [1, '#43367a']]); light(g, () => stars(g, w, h, t, 34, h / 44, 7)); crescent(g, w - h * 2.5, h * .4, h * .22, t); cat(g, w - h * .95, h * 1.0, h * .5, t, 1, true); cat(g, w - h * 3.5, h * 1.02, h * .3, t, 2, true, ['#4a4358', '#a79fc0', '#7dffc8']); },
  },
  fruitburst: {
    effect(g, w, h, t, u, front) {
      const go = ease(t / 1.5);
      if (!front) spots([[.83, .16, 50, 0], [.12, .13, 27, 1], [.24, .45, 23, 3], [.92, .5, 32, 1], [.14, .83, 48, 2], [.55, .69, 21, 0], [.82, .87, 38, 3], [.52, .3, 18, 2]], (x, y, s, k, i) => { const px = w * x + sin(t * .7 + i * 2) * 9 * u, py = h * y + sin(t * .9 + i) * 11 * u - (1 - go) * h * (.4 + rnd(i)), a = sin(t * .6 + i) * .3 + i; if (k === 0) cherry(g, px, py, s * u, t); else if (k === 1) strawberry(g, px, py, s * u, sin(t * .8 + i) * .25); else citrus(g, px, py, s * u, a + t * .2, FRUIT[i % 4]); });
      drift(w, h, t, front ? 12 : 20, u, (x, y, i, a, s) => bubble(g, x, y, (2.5 + s * 6) * u, a), {up: true, seed: front ? 40 : 0}); light(g, () => { for (let i = 0; i < 9; i++) sparkle(g, rnd(i, 7) * w, rnd(i, 8) * h, 9 * u, '#fff3b8', twinkle(t, i + 20, 1.3)); });
    },
    frame(g, w, h, t, u, r) {
      rim(g, w, h, r, u, 7, ['#ffd1dc', '#ff7a93', '#ffb84d']);
      edge(w, h, 2 * round((w + h) / (54 * u)), 4 * u, (x, y, a, i) => { const s = (8 + rnd(i, 1) * 2.5) * u, q = sin(t + i) * .15; if (i % 4 === 1) strawberry(g, x, y, s, q); else if (i % 4 === 3) cherry(g, x, y, s * 1.05, t); else citrus(g, x, y, s, i + t * .25, FRUIT[i % 4 ? 1 : (i >> 2) % 4]); });
      citrus(g, -1 * u, -1 * u, 21 * u, t * .2, FRUIT[0]); strawberry(g, 23 * u, -13 * u, 14 * u, -.3); cherry(g, w, -7 * u, 23 * u, t); citrus(g, w - 28 * u, -10 * u, 14 * u, -t * .3, FRUIT[1]); strawberry(g, w * .5, -15 * u, 20 * u, sin(t) * .1); citrus(g, w * .5 - 25 * u, -8 * u, 12 * u, t * .3, FRUIT[2]); citrus(g, w * .5 + 25 * u, -8 * u, 12 * u, -t * .3, FRUIT[3]);
      strawberry(g, 0, h + 2 * u, 20 * u, .3); citrus(g, 25 * u, h + 9 * u, 11 * u, t * .3, FRUIT[2]); citrus(g, w, h, 21 * u, -t * .2, FRUIT[3]); cherry(g, w - 29 * u, h + 11 * u, 12 * u, t);
    },
    avatar(g, r, t) { halo(g, r, t, ['#ff7a93', '#ffc04a']); citrus(g, ...polar(r * 1.1, 2.35), r * .32, t * .3, FRUIT[0]); cherry(g, ...polar(r * 1.08, -.8), r * .3, t); strawberry(g, ...polar(r * 1.12, 2.92), r * .19, .3); citrus(g, ...polar(r * 1.12, 1.82), r * .16, -t * .4, FRUIT[1]); strawberry(g, ...polar(r * 1.12, .85), r * .23, -.4); citrus(g, ...polar(r * 1.13, .4), r * .13, t * .4, FRUIT[3]); citrus(g, ...polar(r * 1.13, -1.4), r * .14, t * .3, FRUIT[2]); light(g, () => { for (let i = 0; i < 7; i++) { const [x, y] = polar(r * 1.24, rnd(i) * TAU); sparkle(g, x, y, r * .08, '#fff3b8', twinkle(t, i, 1.4)); } }); },
    plate(g, w, h, t) { back(g, w, h, [[0, '#4a0f2a', 0], [.5, '#a32a55'], [1, '#ff8f5c']]); drift(w * .6, h, t, 14, h / 44, (x, y, i, a, s) => bubble(g, w * .4 + x, y, h * (.03 + s * .07), a), {up: true, speed: .12}); cherry(g, w - h * .75, h * .52, h * .4, t); citrus(g, w - h * 1.75, h * .6, h * .34, t * .3, FRUIT[0]); strawberry(g, w - h * 2.6, h * .42, h * .26, sin(t) * .2); citrus(g, w - h * 3.35, h * .62, h * .19, -t * .3, FRUIT[1]); citrus(g, w, h * .95, h * .32, t * .2, FRUIT[3]); },
  },
  geode: {
    effect(g, w, h, t, u, front) {
      const go = ease(t / 1.7);
      if (!front) { spots([[1.03, .3, 5, -PI / 2 - .25, 70], [.05, 1.03, 6, .3, 105], [.92, 1.04, 6, -.32, 88], [-.03, .2, 4, PI / 2 + .1, 52]], (x, y, n, a, l, j) => { for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2, order = abs(k); crystal(g, w * x + cos(a) * k * 15 * u, h * y + sin(a) * k * 15 * u, l * u * go * (1.05 - order * .16) * (.85 + rnd(i, j) * .3), (13 - order * 1.6) * u, a + k * .27, GEM[(i + j) % 3]); } });
        spots([[.72, .16, 30, 0], [.3, .38, 18, 1], [.82, .58, 21, 2], [.4, .72, 14, 0]], (x, y, s, c, i) => { const py = h * y + sin(t * .9 + i * 2) * 13 * u, a = sin(t * .5 + i) * .25; crystal(g, w * x, py, s * 1.5 * u * go, s * .42 * u, a, GEM[c]); crystal(g, w * x, py, s * .9 * u * go, s * .42 * u, a + PI, GEM[c]); }); }
      light(g, () => { for (let i = 0; i < (front ? 8 : 16); i++) sparkle(g, rnd(i, front ? 3 : 1) * w, rnd(i, front ? 4 : 2) * h, (5 + rnd(i, 5) * 9) * u, i % 2 ? '#e7ccff' : '#ffd6f2', twinkle(t, i + (front ? 30 : 0), 1.4)); });
    },
    frame(g, w, h, t, u, r) {
      behind(g, w, h, r, () => { for (const [x, y, n, a, l] of [[w * .5, 4 * u, 9, 0, 40], [6 * u, 6 * u, 6, -.62, 38], [w - 6 * u, 6 * u, 6, .62, 42], [4 * u, h - 4 * u, 5, -2.4, 28], [w - 4 * u, h - 4 * u, 5, 2.4, 32]]) for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; crystal(g, x + cos(a) * k * 9 * u, y + sin(a) * k * 9 * u, l * u * (1.12 - abs(k) * .15) * (.85 + rnd(i, x) * .3), 6.5 * u, a + k * .15, GEM[i % 3 === 2 ? 2 : i % 2]); }
        edge(w, h, 2 * round((w + h) / (38 * u)), -2 * u, (x, y, a, i) => crystal(g, x, y, (10 + rnd(i, 1) * 9) * u, 4 * u, a + (rnd(i, 2) - .5) * .7, GEM[i % 3])); });
      rim(g, w, h, r, u, 6, ['#f3dcff', '#9b4dff', '#3b0f7a']); light(g, () => { for (let i = 0; i < 22; i++) { const [x, y] = along(w, h, rnd(i, 1), (4 + rnd(i, 2) * 24) * u); sparkle(g, x, y, (5 + rnd(i, 3) * 6) * u, '#f0d9ff', twinkle(t, i, 1.5)); } });
    },
    avatar(g, r, t) { halo(g, r, t, ['#9b4dff', '#ff5cc8']); outside(g, r * .99, () => { for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, crown = pow(max(0, -sin(a)), 3); crystal(g, ...polar(r * .95, a), r * (.16 + crown * .3 + rnd(i) * .08), r * (.07 + crown * .025), a + PI / 2 + (rnd(i, 2) - .5) * .3, GEM[i % 3]); } }); light(g, () => { for (let i = 0; i < 9; i++) { const [x, y] = polar(r * (1.08 + rnd(i, 1) * .28), rnd(i) * TAU); sparkle(g, x, y, r * .09, '#f0d9ff', twinkle(t, i, 1.5)); } }); },
    plate(g, w, h, t) { back(g, w, h, [[0, '#1a0a33', 0], [.5, '#2f1166'], [1, '#6a22b8']]); for (let i = 0; i < 13; i++) { const x = w - h * (.15 + i * .27); crystal(g, x, h * 1.05, h * (.45 + rnd(i) * .5) * (1 - i * .035), h * .13, (rnd(i, 2) - .5) * .5, GEM[i % 3]); } light(g, () => { for (let i = 0; i < 12; i++) sparkle(g, w * (.45 + rnd(i, 1) * .55), rnd(i, 2) * h, h * .14, '#f0d9ff', twinkle(t, i, 1.5)); }); },
  },
  clockwork: {
    effect(g, w, h, t, u, front) {
      const tones = [undefined, ['#3d2320', '#a35a44', '#ffc3a1'], ['#2d3036', '#7f8896', '#e4ebf5']];
      if (!front) spots([[.93, .13, 82, 18, 1, 0], [.66, .06, 37, 10, -1, 1], [.99, .385, 47, 12, -1, 2], [.06, .87, 76, 18, -1, 1], [.33, .97, 40, 11, 1, 0], [.02, .64, 36, 10, 1, 2]], (x, y, s, n, d, c, i) => gear(g, w * x, h * y, s * u * ease((t - i * .08) / 1.1), d * (t * 9 / s + i) + ease(t / 3) * d, n, tones[c]));
      if (!front) clock(g, w * .3, h * .3, 34 * u, t);
      light(g, () => drift(w, h, t, front ? 12 : 20, u, (x, y, i, a, s) => glow(g, x, y, (1.5 + s * 3.4) * u, '#ffc65c', a * (.5 + .5 * sin(t * 8 + i))), {up: true, seed: front ? 40 : 0, speed: .09}));
      drift(w, h, t, front ? 2 : 5, u, (x, y, i, a, s) => { g.save(); g.globalAlpha *= a * .75; gear(g, x, y, (7 + s * 7) * u, t * (i % 2 ? 1 : -1) + i, 9, tones[i % 3]); g.restore(); }, {seed: front ? 90 : 80});
    },
    frame(g, w, h, t, u, r) {
      const tones = [undefined, ['#3d2320', '#a35a44', '#ffc3a1'], ['#2d3036', '#7f8896', '#e4ebf5']];
      behind(g, w, h, r, () => spots([[w / u * .5, -2, 40, 20, 1, 0], [w / u * .5 - 53, 2, 24, 12, -1, 1], [w / u * .5 + 53, 2, 24, 12, -1, 1], [2, 2, 33, 16, 1, 0], [w / u - 2, 2, 33, 16, -1, 0], [0, h / u * .42, 23, 12, -1, 2], [w / u, h / u * .5, 25, 12, 1, 2], [2, h / u * .42 + 38, 18, 10, 1, 1], [w / u - 1, h / u * .5 - 38, 17, 10, -1, 1], [2, h / u - 2, 30, 15, -1, 1], [w / u - 2, h / u - 2, 32, 16, 1, 0], [w / u * .5, h / u, 23, 12, 1, 2]], (x, y, s, n, d, c) => gear(g, x * u, y * u, s * u, d * t * 11 / s, n, tones[c])));
      rim(g, w, h, r, u, 8, ['#ffe7b0', '#b8772e', '#5a3414']); edge(w, h, 2 * round((w + h) / (44 * u)), 3.2 * u, (x, y) => { g.fillStyle = '#5a3414'; g.beginPath(); g.arc(x, y, 2.6 * u, 0, TAU); g.fill(); g.fillStyle = '#ffe7b0'; g.beginPath(); g.arc(x - .5 * u, y - .5 * u, 1.5 * u, 0, TAU); g.fill(); });
      clock(g, w * .5, -14 * u, 19 * u, t); light(g, () => sides(w, h, t, 18, u, (x, y, i, a, s) => glow(g, x, y, (1.5 + s * 3) * u, '#ffc65c', a), {up: true}));
    },
    avatar(g, r, t) { outside(g, r * .99, () => { spots([[2.3, .4, 14, 1, 0], [1.72, .24, 10, -1, 1], [2.88, .24, 10, -1, 2], [-.75, .36, 13, 1, 1], [-.22, .21, 10, -1, 0], [-1.28, .21, 10, -1, 2]], (a, s, n, d, c) => gear(g, ...polar(r * 1.05, a), r * s, d * t * .16 / s * 2, n, [undefined, ['#3d2320', '#a35a44', '#ffc3a1'], ['#2d3036', '#7f8896', '#e4ebf5']][c])); }); band(g, r, ['#fff0c4', '#d99a48', '#6b3f18', '#e8b568'], .13); },
    plate(g, w, h, t) { back(g, w, h, [[0, '#1f120a', 0], [.5, '#3d2413'], [1, '#7a4a20']]); const tones = [undefined, ['#3d2320', '#a35a44', '#ffc3a1'], ['#2d3036', '#7f8896', '#e4ebf5']]; spots([[.55, .5, .62, 16, 1, 0], [1.55, .8, .42, 12, -1, 1], [2.2, .28, .32, 11, 1, 2], [2.95, .78, .3, 10, -1, 0], [3.6, .3, .2, 9, 1, 1]], (x, y, s, n, d, c) => gear(g, w - h * x, h * y, h * s, d * t * .3 / s, n, tones[c])); embersRow(g, w, h, t); },
  },
  soulfire: {
    effect(g, w, h, t, u, front) {
      if (!front) { for (let i = 0; i < 9; i++) soulFire(g, (i + .5) / 9 * w, h * 1.04, w / 6, (110 + rnd(i) * 70) * u * ease(t / 1.4), t, 15, i * 23);
        spots([[.77, .25, 44, 0], [.2, .4, 26, 1], [.88, .6, 23, 2]], (x, y, s, i) => { const px = w * x + sin(t * .7 + i * 2) * 12 * u, py = h * (y + (1 - ease((t - i * .2) / 1.7)) * .6) + sin(t + i) * 12 * u; soulFire(g, px, py + s * .35 * u, s * 1.9 * u, s * 2.7 * u, t, 26, i * 60); skull(g, px, py, s * u, t, i); });
        spots([[.16, .97, 33, 4], [.4, 1.01, 25, 5], [.62, .99, 29, 6], [.88, .97, 37, 7]], (x, y, s, i) => skull(g, w * x, h * y, s * u, t, i)); }
      else light(g, () => drift(w, h, t, 34, u, (x, y, i, a, s) => glow(g, x, y, (1.6 + s * 4) * u, i % 3 ? '#4dffe1' : '#7aa8ff', a), {up: true, speed: .12}));
    },
    frame(g, w, h, t, u, r) {
      behind(g, w, h, r, () => { for (let i = 0; i < 13; i++) soulFire(g, i / 12 * w, 6 * u, w / 9, (46 + 16 * abs(i - 6) / 6) * u, t, 12, i * 19); for (const x of [-3 * u, w + 3 * u]) for (let i = 0; i < 11; i++) soulFire(g, x, h * (.1 + i * .09), 14 * u, 34 * u, t, 8, i * 31 + (x > 0 ? 9 : 0)); });
      rim(g, w, h, r, u, 6, ['#d6fff4', '#1fa6b8', '#142a5a']);
      edge(w, h, 2 * round((w + h) / (70 * u)), 5 * u, (x, y, a, i) => skull(g, x, y, 6.5 * u, t, i)); spots([[0, -2, 20], [w / u, -2, 20], [w / u * .5, -13, 24], [w / u * .5 - 30, -7, 14], [w / u * .5 + 30, -7, 14], [0, h / u + 1, 17], [w / u, h / u + 1, 17]], (x, y, s, i) => skull(g, x * u, y * u, s * u, t, i + 40));
      light(g, () => sides(w, h, t, 26, u, (x, y, i, a, s) => glow(g, x, y, (1.6 + s * 3.4) * u, i % 3 ? '#4dffe1' : '#7aa8ff', a), {up: true, speed: .12}));
    },
    avatar(g, r, t) { outside(g, r * .96, () => { for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, [x, y] = polar(r * 1.04, a); soulFire(g, x, y, r * .3, r * (.38 + .12 * sin(a)), t, 8, i * 11); } }); g.strokeStyle = 'rgba(214,255,244,.75)'; g.lineWidth = r * .03; g.beginPath(); g.arc(0, 0, r * 1.02, 0, TAU); g.stroke(); spots([[PI / 2, .25], [PI / 2 + .47, .18], [PI / 2 - .47, .18], [PI / 2 + .84, .13], [PI / 2 - .84, .13]], (a, s, i) => skull(g, ...polar(r * 1.07, a), r * s, t, i)); },
    plate(g, w, h, t) { back(g, w, h, [[0, '#04161f', 0], [.5, '#06303f'], [1, '#0d4f6b']]); for (let i = 0; i < 10; i++) soulFire(g, w * (.4 + i * .065), h * 1.08, w * .1, h * (.8 + rnd(i) * .5), t, 11, i * 23); spots([[.7, .56, .36], [1.7, .68, .26], [2.5, .74, .2], [.02, .72, .26]], (x, y, s, i) => skull(g, w - h * x, h * y, h * s, t, i)); },
  },
  skywhale: {
    effect(g, w, h, t, u, front) {
      const go = ease(t / 2.4);
      if (!front) { light(g, () => stars(g, w, h, t, 70, u * .8, 21)); whale(g, w * mix(-.4, .6, go) + sin(t * .3) * 14 * u, h * .27, 92 * u, 1, t); whale(g, w * mix(1.3, .28, go) + sin(t * .35 + 2) * 10 * u, h * .64, 44 * u, -1, t, 3); whale(g, w * mix(-.4, .78, go), h * .78, 25 * u, 1, t, 6); spots([[.13, .45, 26, 0], [.9, .47, 30, 1], [.45, .5, 17, 2]], (x, y, s, i) => puff(g, w * x + sin(t * .25 + i * 2) * 18 * u, h * y, s * u)); }
      else spots([[.1, 1.0, 54, 0], [.42, 1.03, 48, 1], [.72, 1.02, 56, 2], [1.0, 1.0, 50, 3], [.99, .03, 38, 4], [.02, .02, 32, 5]], (x, y, s, i) => puff(g, w * x + sin(t * .3 + i * 1.7) * 9 * u, h * y, s * u, ['#ffffff', i % 2 ? '#c6d2ff' : '#dccbff']));
    },
    frame(g, w, h, t, u, r) {
      behind(g, w, h, r, () => { whale(g, w * .7, -21 * u, 33 * u, 1, t); whale(g, w * .27, -21 * u, 20 * u, 1, t, 3); });
      rim(g, w, h, r, u, 6, ['#ffffff', '#a5b8ff', '#4256c4']); const c = ['#ffffff', '#c6d2ff'], d = ['#ffffff', '#dccbff'];
      spots([[4, -1, 23], [38, -2, 15], [w / u * .47, -2, 17], [w / u - 6, 0, 25], [w / u - 46, -1, 14], [-3, h / u * .36, 14], [w / u + 3, h / u * .48, 16], [-2, h / u * .7, 13], [6, h / u + 2, 27], [48, h / u + 5, 20], [w / u * .5, h / u + 4, 24], [w / u - 50, h / u + 5, 21], [w / u - 6, h / u + 2, 28]], (x, y, s, i) => puff(g, x * u + sin(t * .5 + i * 2) * 3 * u, y * u, s * u, i % 2 ? c : d));
      light(g, () => { for (let i = 0; i < 30; i++) { const [x, y] = along(w, h, rnd(i, 1), (8 + rnd(i, 2) * 26) * u); i % 3 ? glow(g, x, y, (2 + rnd(i, 3) * 3) * u, '#dfe6ff', twinkle(t, i)) : sparkle(g, x, y, 7 * u, '#cfd8ff', twinkle(t, i, 1.3)); } });
    },
    avatar(g, r, t) { halo(g, r, t, ['#a5b8ff', '#dccbff'], .3); const a = -1.05 + sin(t * .5) * .12; whale(g, ...polar(r * 1.14, a), r * .32, 1, t); spots([[2.2, .3], [1.65, .26], [2.75, .22], [1.12, .3], [.62, .2], [-2.45, .17], [-.12, .15]], (q, s, i) => { const [x, y] = polar(r * 1.05, q); puff(g, x + sin(t * .6 + i) * r * .03, y, r * s, ['#ffffff', i % 2 ? '#c6d2ff' : '#dccbff']); }); light(g, () => { for (let i = 0; i < 9; i++) { const [x, y] = polar(r * (1.12 + rnd(i, 1) * .24), rnd(i) * TAU); sparkle(g, x, y, r * .07, '#dfe6ff', twinkle(t, i, 1.3)); } }); },
    plate(g, w, h, t) { back(g, w, h, [[0, '#141a4a', 0], [.5, '#28348a'], [1, '#6d7fe0']]); light(g, () => stars(g, w, h, t, 34, h / 44, 12)); whale(g, w - h * 1.3 + sin(t * .4) * h * .1, h * .44, h * .46, 1, t); whale(g, w - h * 3 + sin(t * .5) * h * .1, h * .38, h * .22, 1, t, 3); for (let i = 0; i < 6; i++) puff(g, w - h * (.1 + i * .72) + sin(t * .4 + i) * h * .08, h * .98, h * (.36 - i * .02), ['#ffffff', i % 2 ? '#c6d2ff' : '#dccbff']); },
  },
  foxglen: {
    effect(g, w, h, t, u, front) {
      if (!front) { drift(w, h, t, 26, u, (x, y, i, a, s) => maple(g, x, y, (8 + s * 15) * u, t * .7 + i, t * 1.3 + i, LEAF[i % 3], a), {speed: .055, sway: 26});
        const go = ease(t / 1.5); spots([[.98, .03, 44, 2.4, 0], [.82, .0, 32, 3, 1], [1.0, .16, 28, 1.9, 2], [.02, .02, 34, -2.4, 1], [.16, -.01, 24, 3.2, 0]], (x, y, s, a, c) => maple(g, w * x, h * y, s * u * go, a + sin(t * .8 + x * 7) * .07, .2, LEAF[c])); }
      else { const up = 1 - ease((t - .2) / 1.2); brush(g, w * .56, h * 1.02 + up * 90 * u, 40 * u, -.62, t); fox(g, w * .77, h * .94 + up * 120 * u, 50 * u, t, 1); fox(g, w * .17, h * .97 + (1 - ease((t - .7) / 1.2)) * 90 * u, 31 * u, t, 4); spots([[.02, 1, 26, .3, 0], [.33, 1.01, 27, -.5, 1], [.47, 1, 20, .8, 2], [.62, 1.01, 25, 0, 0], [.95, 1, 30, -.4, 1]], (x, y, s, a, c) => maple(g, w * x, h * y, s * u, a, .2, LEAF[c])); }
    },
    frame(g, w, h, t, u, r) {
      behind(g, w, h, r, () => { brush(g, w - 4 * u, h * .5, 20 * u, .62, t); brush(g, 4 * u, h * .72, 18 * u, -.95, t + 1); }); rim(g, w, h, r, u, 6, ['#c98a4d', '#7a4524', '#4a2716']);
      behind(g, w, h, r, () => { fox(g, w * .76, -9 * u, 30 * u, t, 1); fox(g, w * .22, -7 * u, 23 * u, t, 4); });
      edge(w, h, 2 * round((w + h) / (32 * u)), 4 * u, (x, y, a, i) => maple(g, x, y, (6 + rnd(i, 1) * 5.5) * u, a + (rnd(i, 2) - .5) * 1.8 + sin(t + i) * .08, .3, LEAF[i % 3]));
      spots([[0, 0, 19, -.7, 0], [w / u, 0, 21, .7, 1], [w / u * .5, -7, 16, 0, 2], [w / u * .5 - 21, -4, 11, -.7, 1], [w / u * .5 + 21, -4, 11, .7, 0], [0, h / u, 21, -2.4, 2], [22, h / u + 6, 13, 3, 0], [w / u, h / u, 23, 2.4, 0], [w / u - 25, h / u + 6, 14, 3.2, 1]], (x, y, s, a, c) => maple(g, x * u, y * u, s * u, a + sin(t * .9 + x) * .06, .2, LEAF[c]));
      sides(w, h, t, 12, u, (x, y, i, a, s) => maple(g, x, y, (5 + s * 4) * u, t + i, t * 1.4 + i, LEAF[i % 3], a));
    },
    avatar(g, r, t) {
      halo(g, r, t, ['#f07a24', '#ffc14d']); const flick = pow(max(0, sin(t * 1.2)), 24) * .16;
      outside(g, r, () => { for (const k of [-1, 1]) { g.save(); g.scale(k, 1); g.rotate(.58 + (k < 0 ? flick : 0)); foxEar(g, 0, -r * .98, r * .68); g.restore(); } }); band(g, r, ['#ffb868', '#f07a24', '#c24a10', '#ff9a3d'], .1, true); outside(g, r * 1.0, () => brush(g, r * -.15, r * 1.12, r * .42, 1.32 + sin(t) * .04, t)); spots([[2.3, .2, 0], [2.7, .15, 1], [1.95, .14, 2], [3.05, .11, 0], [-.15, .12, 1]], (a, s, c) => maple(g, ...polar(r * 1.1, a), r * s, a + 2 + sin(t + a) * .08, .2, LEAF[c]));
    },
    plate(g, w, h, t) { back(g, w, h, [[0, '#2b1209', 0], [.5, '#5a2612'], [1, '#c4601f']]); drift(w * .65, h, t, 14, h / 44, (x, y, i, a, s) => maple(g, w * .36 + x, y, h * (.09 + s * .11), t + i, t * 1.4 + i, LEAF[i % 3], a), {speed: .11}); brush(g, w - h * 1.7, h * 1.1, h * .42, -.55, t); fox(g, w - h * .9, h * .54, h * .42, t, 1); maple(g, w - h * .1, h * .85, h * .3, -.4, .2, LEAF[1]); maple(g, w - h * 2.7, h * .95, h * .24, .5, .2, LEAF[0]); },
  },
  dreamcloud: {
    effect(g, w, h, t, u, front) {
      const go = ease(t / 1.6);
      if (!front) { crescent(g, w * .76, h * .17, 46 * u, t); spots([[.17, .14, 28, 0, 1], [.45, .1, 13, 1, 0], [.92, .37, 23, 2, 1], [.12, .42, 17, 3, 0], [.62, .47, 14, 0, 0], [.86, .67, 27, 3, 1], [.27, .72, 22, 1, 1], [.5, .84, 13, 2, 0]], (x, y, s, c, f, i) => { const px = w * x, py = h * y + sin(t * .9 + i) * 9 * u - (1 - go) * h * .6; g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = u; if (y < .5) { g.beginPath(); g.moveTo(px, 0); g.lineTo(px, py - s * u); g.stroke(); } softStar(g, px, py, s * u, sin(t * .8 + i) * .2, PASTEL[c], f); }); light(g, () => { for (let i = 0; i < 16; i++) sparkle(g, rnd(i, 1) * w, rnd(i, 2) * h, (4 + rnd(i, 3) * 7) * u, '#ffe6f7', twinkle(t, i, 1.3)); }); }
      else spots([[.06, .99, 50, 0], [.36, 1.03, 44, 1], [.68, 1.02, 52, 2], [1.0, .99, 48, 3], [.8, .235, 30, 2]], (x, y, s, i) => puff(g, w * x + sin(t * .4 + i * 1.7) * 8 * u, h * y, s * u, ['#ffffff', ['#ffd1ec', '#cfe2ff', '#e4d3ff', '#ffe0d1'][i % 4]]));
    },
    frame(g, w, h, t, u, r) {
      behind(g, w, h, r, () => crescent(g, w * .5, -22 * u, 24 * u, t)); rim(g, w, h, r, u, 7, ['#ffd9ee', '#c9b4ff', '#a5d4ff']);
      edge(w, h, 2 * round((w + h) / (60 * u)), 4 * u, (x, y, a, i) => i % 2 ? softStar(g, x, y, 6.5 * u, sin(t + i) * .25, PASTEL[(i >> 1) % 4]) : puff(g, x, y, 9 * u, ['#ffffff', ['#ffd1ec', '#cfe2ff', '#e4d3ff'][i % 3]]));
      spots([[4, 0, 24], [w / u - 4, 0, 24], [w / u * .5, -3, 20], [5, h / u + 2, 25], [w / u - 5, h / u + 2, 25], [w / u * .5, h / u + 4, 20]], (x, y, s, i) => puff(g, x * u + sin(t * .6 + i) * 2 * u, y * u, s * u, ['#ffffff', ['#ffd1ec', '#cfe2ff', '#e4d3ff'][i % 3]])); spots([[13, -21, 15, 0, 1], [w / u - 15, -22, 17, 1, 1], [w / u * .27, -14, 9, 2, 0], [w / u * .73, -14, 9, 3, 0], [22, h / u + 13, 10, 3, 1], [w / u - 24, h / u + 13, 11, 0, 1]], (x, y, s, c, f, i) => softStar(g, x * u, (y + sin(t * 1.4 + i) * 2) * u, s * u, sin(t + i) * .15, PASTEL[c], f));
    },
    avatar(g, r, t) { halo(g, r, t, ['#ffb3dc', '#b9ccff'], .3); spots([[2.3, .33], [1.7, .27], [2.85, .24], [1.15, .26], [.7, .18], [-2.2, .17], [-.2, .16]], (a, s, i) => { const [x, y] = polar(r * 1.05, a); puff(g, x + sin(t * .7 + i) * r * .025, y, r * s, ['#ffffff', ['#ffd1ec', '#cfe2ff', '#e4d3ff'][i % 3]]); }); crescent(g, ...polar(r * 1.14, -.85), r * .27, t); spots([[-1.35, .15, 1, 0], [-.32, .11, 0, 0], [2.3, .16, 0, 1], [3.35, .13, 2, 0], [-1.75, .1, 3, 0]], (a, s, c, f, i) => { const [x, y] = polar(r * 1.14, a); softStar(g, x, y + sin(t * 1.4 + i) * r * .02, r * s, sin(t + i) * .2, PASTEL[c], f); }); },
    plate(g, w, h, t) { back(g, w, h, [[0, '#3a2a6b', 0], [.5, '#7a5cc4'], [1, '#ffa8d8']]); light(g, () => { for (let i = 0; i < 16; i++) sparkle(g, w * (.4 + rnd(i, 1) * .6), rnd(i, 2) * h, h * .1, '#ffffff', twinkle(t, i, 1.3)); }); crescent(g, w - h * .7, h * .42, h * .32, t); spots([[1.6, .38, .22, 0, 1], [2.4, .3, .13, 1, 0], [3.2, .5, .17, 2, 1], [.08, .3, .13, 3, 0]], (x, y, s, c, f, i) => softStar(g, w - h * x, h * (y + .04 * sin(t * 1.4 + i)), h * s, sin(t + i) * .2, PASTEL[c], f)); for (let i = 0; i < 6; i++) puff(g, w - h * (.1 + i * .7) + sin(t * .4 + i) * h * .06, h * 1.0, h * (.34 - i * .02), ['#ffffff', ['#ffd1ec', '#cfe2ff', '#e4d3ff'][i % 3]]); },
  },
};
// The tiled, gilded roof over the lanterns.
function gate(g, w, u) {
  const point = (p, y0, lift, over) => { const e = Math.max(0, abs(p - .5) * 2 - .55) / .45; return [mix(-over * u, w + over * u, p), (y0 - lift * e * e) * u]; };
  const beam = (y0, lift, over, thick, tones) => { const top = [], low = []; for (let i = 0; i <= 40; i++) { const [x, y] = point(i / 40, y0, lift, over); top.push([x, y - thick * u / 2]); low.unshift([x, y + thick * u / 2]); } g.beginPath(); [...top, ...low].forEach(p => g.lineTo(...p)); g.closePath(); g.fillStyle = lin(g, 0, (y0 - thick - lift * .4) * u, 0, (y0 + thick / 2) * u, tones); g.fill(); g.strokeStyle = 'rgba(40,4,10,.85)'; g.lineWidth = .8 * u; g.stroke(); g.strokeStyle = 'rgba(255,224,150,.9)'; g.lineWidth = .7 * u; g.beginPath(); top.forEach(([x, y]) => g.lineTo(x, y + .8 * u)); g.stroke(); };
  beam(-5.5, 5, 13, 5, ['#e0452a', '#a3122e', '#5a0a1c']); for (let i = 0; i < 17; i++) { const [x, y] = point((i + .5) / 17, -5.5, 5, 13); g.fillStyle = 'rgba(40,4,10,.8)'; g.beginPath(); g.arc(x, y, 1.7 * u, 0, TAU); g.fill(); g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(x, y, 1.25 * u, 0, TAU); g.fill(); g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(x - .4 * u, y - .4 * u, .5 * u, 0, TAU); g.fill(); }
  beam(-14, 12, 22, 9, ['#ff7a52', '#c4321c', '#6b0f1a']); for (let i = 0; i <= 62; i++) { const [x, y] = point(i / 62, -14, 12, 22); g.fillStyle = lin(g, 0, y - 4 * u, 0, y + 5 * u, ['#ff8f66', '#b3202a', '#4a0814']); g.strokeStyle = 'rgba(50,4,12,.8)'; g.lineWidth = .5 * u; g.beginPath(); g.roundRect(x - 2.2 * u, y - 3.6 * u, 4.4 * u, 8 * u, [1.4 * u, 1.4 * u, 2.2 * u, 2.2 * u]); g.fill(); g.stroke(); g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(x, y + 3 * u, 1 * u, 0, TAU); g.fill(); }
  for (const side of [0, 1]) { const [x, y] = point(side, -14, 12, 22), k = side ? 1 : -1; g.strokeStyle = '#8a5a14'; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(x - k * 3 * u, y); g.quadraticCurveTo(x + k * 6 * u, y - 1 * u, x + k * 5 * u, y - 9 * u); g.stroke(); g.strokeStyle = '#ffe08a'; g.lineWidth = 1.5 * u; g.stroke(); }
}
// A brass clock face.
function clock(g, x, y, s, t) {
  gear(g, x, y, s * 1.22, t * .12, 20);
  sprite(g, 'clock', x, y, s, 0, .98, c => { c.fillStyle = rad(c, -.2, -.3, .05, .95, ['#ffffff', '#fff3d6', '#e8cf9a']); c.beginPath(); c.arc(0, 0, .9, 0, TAU); c.fill(); c.strokeStyle = lin(c, -.8, -.8, .8, .8, ['#fff0b8', '#b8772e', '#5a3414']); c.lineWidth = .13; c.stroke(); c.strokeStyle = '#4a2a12'; c.lineCap = 'butt'; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; c.lineWidth = i % 5 ? .012 : .03; c.beginPath(); c.moveTo(cos(a) * .82, sin(a) * .82); c.lineTo(cos(a) * (i % 5 ? .78 : .75), sin(a) * (i % 5 ? .78 : .75)); c.stroke(); }
    c.fillStyle = '#4a2a12'; c.font = '700 .17px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { c.save(); c.rotate(i / 12 * TAU); c.translate(0, -.63); c.fillText(n, 0, 0); c.restore(); }); c.strokeStyle = 'rgba(184,119,46,.7)'; c.lineWidth = .014; c.beginPath(); c.arc(0, 0, .5, 0, TAU); c.stroke(); for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * PI / 4); c.beginPath(); c.moveTo(0, -.2); c.bezierCurveTo(.18, -.28, .12, -.46, 0, -.46); c.bezierCurveTo(-.12, -.46, -.18, -.28, 0, -.2); c.stroke(); c.restore(); } }, s, {lit: .5});
  g.lineCap = 'round'; for (const [a, l, wide, tone] of [[t * .05 - 1, .36, .09, '#2a160a'], [t * .6 + .6, .56, .06, '#2a160a'], [Math.floor(t) * TAU / 60 + ease((t % 1) * 6) * TAU / 60, .64, .025, '#d1321f']]) { g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = g.fillStyle = tone; g.lineWidth = s * wide * .5; g.beginPath(); g.moveTo(0, s * .12); g.lineTo(0, -s * l); g.stroke(); if (wide > .03) { g.beginPath(); g.moveTo(0, -s * (l + .1)); g.lineTo(s * wide * .9, -s * l * .72); g.lineTo(0, -s * l * .55); g.lineTo(-s * wide * .9, -s * l * .72); g.fill(); } g.restore(); }
  g.fillStyle = '#b8772e'; g.beginPath(); g.arc(x, y, s * .08, 0, TAU); g.fill(); g.fillStyle = '#ffe7b0'; g.beginPath(); g.arc(x - s * .02, y - s * .02, s * .035, 0, TAU); g.fill();
}
function embersRow(g, w, h, t) { light(g, () => { for (let i = 0; i < 14; i++) { const p = loop(t, .2, i); glow(g, w * (.45 + rnd(i, 1) * .55), h * (1 - p), h * .06, '#ffc65c', fade(p)); } }); }
