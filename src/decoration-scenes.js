// Painted decorations: original themes, each with a scene that fills a whole profile card, a
// matching avatar decoration and a matching nameplate. Everything is drawn in code on a canvas and is
// a pure function of time, so any moment can be drawn on its own (tiles and reduced motion use one still).
//   effect(g, w, h, t, u, front)  over the whole card, see-through; painted twice: main scene, then the bits nearest you
//   frame(g, w, h, t, u, r)       round the outside of the card, whose corners are rounded by r
//   avatar(g, r, t)               origin at the avatar's centre, r = the avatar's radius
//   plate(g, w, h, t)             a row; the scene sits on the right and fades towards the name
import {NEW_SCENES} from './decoration-scenes-new.js';
import {glow, sparkle, stars, butterfly, ring, planet, jelly, petal, blossom, bough, fire, embers, fireWing, phoenix, curtains, ridge, pines, snow, heart, galaxy, meteor, smoke, eye, outside, behind, behindBox, rim, along, ball, crescent, weed, coral, bubble, shard, featherWing, tendril, PI, sin, cos, min, max, abs, floor, pow, sqrt, TAU, rnd, mix, ease, loop, fade, rgba, light, at, twinkle, paths, polar, back, round, atan2, FRAME_REACH, frameUnit, setLimits, setDensity} from './decoration-kit.js';
import {MORE_SCENES} from './decoration-scenes-more.js';
export {FRAME_REACH, frameUnit} from './decoration-kit.js';

// ---- The themes --------------------------------------------------------------------------------
export const SCENES = {
  moonwing: {
    effect(g, w, h, t, u, front) {
      const go = ease(t / 1.4);
      if (!front) { light(g, () => { glow(g, w * .78, h * .3, 190 * u, '#6b4dff', .5 * go, false); glow(g, w * .15, h * .85, 170 * u, '#1fb6ff', .34 * go, false); }); }
      light(g, () => { for (let i = 0; i < (front ? 16 : 60); i++) { const p = loop(t, .05 + rnd(i, 1) * .06, i + (front ? 90 : 0)); glow(g, rnd(i, 2) * w + sin(t * .8 + i) * 12 * u, h * (1.05 - p * 1.1), (1.5 + rnd(i, 3) * 3) * u, i % 3 ? '#8fd8ff' : '#c39bff', fade(p) * twinkle(t + 1, i, 2)); } });
      const flock = front ? [[.93, .52, 15, .5], [.44, .95, 13, -.3]] : [[.8, .27, 62, .35], [.3, .6, 27, -.5], [.6, .78, 36, .25], [.12, .9, 22, .6], [.95, .8, 24, -.35], [.52, .1, 20, -.2]];
      flock.forEach(([x, y, s, rot], i) => { const rise = (1 - go) * .7; butterfly(g, w * x + sin(t * .55 + i * 2) * 13 * u, h * (y + rise) + cos(t * .7 + i) * 11 * u, s * u, rot + sin(t * .6 + i) * .14, t * (i || front ? 4.6 : 2.4) + i, i % 2 ? '#a7f3ff' : '#8fe3ff', i % 2 ? '#3f7bff' : '#8a55ff', go); });
      if (!front) for (let i = 0; i < 12; i++) sparkle(g, rnd(i, 7) * w, rnd(i, 8) * h, (5 + rnd(i, 4) * 6) * u, '#a9b8ff', twinkle(t, i + 40, 1.4) * go);
    },
    frame(g, w, h, t, u, r) {
      rim(g, w, h, r, u, 5, ['#d9d2ff', '#7c5cff', '#2b1a78']); behind(g, w, h, r, () => { light(g, () => glow(g, w * .5, -6 * u, 60 * u, '#8f7bff', .5, false)); crescent(g, w * .5, -20 * u, 25 * u, t); });
      for (let i = 0; i < 26; i++) { const [x, y] = along(w, h, i / 26 + .01, 5 * u); light(g, () => glow(g, x, y, (3 + 4 * twinkle(t, i)) * u, '#8fe9ff', .9)); }
      for (const [x, y, s, a, i] of [[-2, 4, 25, -.5, 0], [w / u + 5, -5, 27, .45, 1], [-7, h / u * .42, 12, -.7, 2], [w / u + 8, h / u * .55, 14, .6, 3], [2, h / u + 2, 17, -.9, 4], [w / u - 6, h / u + 5, 21, .8, 5], [w / u * .3, -13, 11, -.2, 6], [w / u * .71, -11, 12, .3, 7]]) butterfly(g, x * u, (y + sin(t * 1.3 + i) * 2) * u, s * u * .82, a + sin(t * .8 + i) * .1, t * 2.1 + i * 1.7, i % 2 ? '#8ea2ff' : '#6ee7ff', i % 2 ? '#a24bff' : '#5b6cff');
      light(g, () => [.2, .4, .62, .8].forEach((p, i) => sparkle(g, w * p, (-24 - rnd(i) * 20) * u, 7 * u, '#cfc4ff', twinkle(t, i, 1.6))));
    },
    avatar(g, r, t) {
      light(g, () => { for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, [x, y] = polar(r * 1.1, a); glow(g, x, y, r * .15, '#7a5cff', .22 + .16 * sin(a * 2 - t * 1.4), false); } for (let i = 0; i < 26; i++) { const [x, y] = polar(r * (1.05 + rnd(i, 1) * .3), rnd(i, 2) * TAU + t * .12); glow(g, x, y, r * (.03 + rnd(i, 3) * .05), '#a9e8ff', twinkle(t, i, 2)); } });
      [[-2.35, .4], [-2.95, .22], [2.72, .16], [2.35, .19], [1.95, .13], [-.52, .24], [.55, .15]].forEach(([a, s], i) => { const [x, y] = polar(r * 1.12, a); butterfly(g, x, y + sin(t * 1.3 + i) * r * .03, s * r, (i % 2 ? -.4 : .35), t * (i ? 4.2 : 2.4) + i, '#a7f3ff', i % 2 ? '#3f7bff' : '#8a55ff'); });
    },
    plate(g, w, h, t) {
      back(g, w, h, [[0, '#0d0a2a', 0], [.45, '#1b1250'], [1, '#3a1f8a']]); light(g, () => { glow(g, w - h * 1.1, h * .5, h * 1.9, '#6b4dff', .7, false); for (let i = 0; i < 30; i++) glow(g, w * (.4 + rnd(i, 1) * .6), rnd(i, 2) * h, h * (.03 + rnd(i, 3) * .05), '#a9e8ff', twinkle(t, i, 1.8)); });
      [[1.05, .56, .36, .4, 2.4], [2.3, .34, .17, -.4, 4], [3.1, .7, .13, .5, 4.6], [.35, .25, .13, -.3, 4.4]].forEach(([x, y, s, rot, f], i) => butterfly(g, w - h * x, h * y + sin(t + i) * h * .04, h * s, rot, t * f + i, '#a7f3ff', i % 2 ? '#3f7bff' : '#8a55ff'));
    },
  },
  ringfall: {
    effect(g, w, h, t, u, front) {
      const go = ease(t / 1.6);
      if (front) { light(g, () => stars(g, w, h, t, 16, u, 300)); meteor(g, w, h, t, 7, .8, u); return; }
      
      light(g, () => { for (let i = 0; i < 9; i++) glow(g, w * (i / 8), h * (.85 - i / 8 * .75) + sin(i * 2) * 30 * u, (90 + rnd(i) * 60) * u, i % 2 ? '#5b35d9' : '#c2459b', .2, false); stars(g, w, h, t, 130, u); });
      planet(g, w * .84 + (1 - go) * w * .5, h * .4, min(w * .3, h * .24), t); planet(g, w * .14 - (1 - go) * w * .4, h * .84, 24 * u, t, .3, ['#c8fbff', '#3aa0d8', '#152a6e']);
      meteor(g, w, h, t, 5, .2, u);
    },
    frame(g, w, h, t, u, r) {
      behind(g, w, h, r, () => { light(g, () => glow(g, w * .75, 0, 78 * u, '#7b4dff', .6, false)); planet(g, w * .76, -8 * u, 34 * u, t); planet(g, 8 * u, h + 4 * u, 17 * u, t * 1.3, .4, ['#c8f4ff', '#3f9fd8', '#152a66']); });
      rim(g, w, h, r, u, 6, ['#ffe2b0', '#8f5bd8', '#2a1a63']); const [mx, my] = along(w, h, t * .035 % 1, 6 * u);
      for (let i = 0; i < 34; i++) { const [x, y] = along(w, h, i / 34, 5 * u); light(g, () => glow(g, x, y, (i % 4 ? 3 : 6) * u * (.6 + .6 * twinkle(t, i)), i % 3 ? '#ffe9c4' : '#b9a3ff', .95)); }
      light(g, () => { for (let i = 0; i < 26; i++) glow(g, rnd(i, 1) * w, (-6 - rnd(i, 2) * 44) * u, (1.5 + rnd(i, 3) * 3) * u, '#dfe6ff', .3 + .7 * twinkle(t, i)); sparkle(g, w * .16, -20 * u, 11 * u, '#ffe2b0', .5 + .5 * twinkle(t, 2)); sparkle(g, w + 8 * u, h * .6, 8 * u, '#cdbcff', twinkle(t, 5)); for (let i = 0; i < 9; i++) { const [x, y] = along(w, h, (t * .035 - i * .006 + 1) % 1, 6 * u); glow(g, x, y, (9 - i) * u, '#fff1d6', .8 - i * .08); } });
      ball(g, mx, my, 5 * u, ['#ffffff', '#9fd8ff', '#27407a']);
    },
    avatar(g, r, t) {
      const rings = ['#f7d9a8', '#c79be8', '#8f7bff', '#ffc99a'];
      light(g, () => { for (let i = 0; i < 40; i++) { const [x, y] = polar(r * 1.04, i / 40 * TAU); glow(g, x, y, r * .15, '#7c5cff', .2, false); } });
      outside(g, r * .97, () => at(g, 0, 0, -.35, 1, () => ring(g, r * .64, PI, TAU, t, rings, .3))); at(g, 0, 0, -.35, 1, () => ring(g, r * .64, 0, PI, t, rings, .3));
      const a = t * .7, moon = () => { const [x, y] = [cos(a) * r * 1.34, sin(a) * r * .42], q = -.35, mx = x * cos(q) - y * sin(q), my = x * sin(q) + y * cos(q); light(g, () => glow(g, mx, my, r * .32, '#8fd8ff', .7, false)); const f = g.createRadialGradient(mx - r * .04, my - r * .05, 0, mx, my, r * .13); f.addColorStop(0, '#f1fdff'); f.addColorStop(.6, '#5bb4e8'); f.addColorStop(1, '#173a80'); g.fillStyle = f; g.beginPath(); g.arc(mx, my, r * .115, 0, TAU); g.fill(); }; sin(a) < 0 ? outside(g, r * .97, moon) : moon();
      for (let i = 0; i < 6; i++) { const [x, y] = polar(r * (1.12 + rnd(i, 1) * .2), rnd(i, 2) * TAU); sparkle(g, x, y, r * .11, '#ffe2b0', twinkle(t, i, 1.7)); }
    },
    plate(g, w, h, t) { back(g, w, h, [[0, '#0a0a35', 0], [.45, '#120d44'], [1, '#3b1766']]); light(g, () => { for (let i = 0; i < 6; i++) glow(g, w * (.4 + i * .12), h * rnd(i), h * 1.1, i % 2 ? '#5b35d9' : '#c2459b', .3, false); for (let i = 0; i < 46; i++) glow(g, w * (.3 + rnd(i, 1) * .7), rnd(i, 2) * h, h * (.025 + rnd(i, 3) * .04), '#dbe6ff', .3 + .7 * twinkle(t, i)); }); planet(g, w - h * 1.15, h * .52, h * .36, t); planet(g, w - h * 3, h * .32, h * .09, t, .3, ['#c8fbff', '#3aa0d8', '#152a6e']); },
  },
  abyssal: {
    effect(g, w, h, t, u, front) {
      const go = ease(t / 1.8);
      if (!front) { light(g, () => { for (let i = 0; i < 50; i++) glow(g, rnd(i, 1) * w + sin(t * .4 + i) * 10 * u, (rnd(i, 2) * h - t * 4 * u + h * 9) % h, (1 + rnd(i, 3) * 2) * u, '#7dfcf0', .2 + .7 * twinkle(t, i)); });
        [[.8, .3, 60, 0], [.24, .68, 34, 2], [.6, .82, 25, 4], [.08, .24, 20, 6]].forEach(([x, y, s, n], i) => jelly(g, w * x + sin(t * .3 + n) * 14 * u, h * (y + (1 - go) * .5) + sin(t * .55 + n) * 16 * u, s * u, t, i % 2 ? '#ffb3f3' : '#7df9ff', i % 2 ? '#e14bd2' : '#6a5cff', n)); }
      for (let i = 0; i < (front ? 13 : 20); i++) { const n = i + (front ? 60 : 0), p = loop(t, .06 + rnd(n, 1) * .08, n), x = rnd(n, 2) * w + sin(t * 1.2 + n + p * 9) * 8 * u, y = h * (1.05 - p * 1.12), r = (3 + rnd(n, 3) * 7) * u; g.globalAlpha = fade(p) * .85; g.strokeStyle = 'rgba(200,250,255,.75)'; g.lineWidth = 1.1 * u; g.fillStyle = 'rgba(140,230,255,.12)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * .35, y - r * .38, r * .2, 0, TAU); g.fill(); g.globalAlpha = 1; }
    },
    frame(g, w, h, t, u, r) {
      behind(g, w, h, r, () => { jelly(g, w * .17, -20 * u, 21 * u, t, '#7df9ff', '#5b7bff', 1); jelly(g, w * .82, -23 * u, 26 * u, t, '#ff9df5', '#a855f7', 4); jelly(g, w * .5, -20 * u, 13 * u, t, '#9dffe9', '#22b8cf', 7);
        for (let i = 0; i < 15; i++) { const side = i % 2, x = side ? w + 1 * u : -1 * u, y = h + 8 * u; weed(g, x + (rnd(i, 1) - .5) * 14 * u, y, (70 + rnd(i, 2) * 110) * u, (side ? 1 : -1) * 5 * u, t + i, ['#0fa58f', '#1f7fae', '#38d9a9'][i % 3], u); } });
      rim(g, w, h, r, u, 5, ['#a5f7ff', '#1f8fc4', '#123a7a']);
      for (const [x, y, s, a, c] of [[0, h, 30, -.75, '#ff7aa8'], [w * .13, h + 5 * u, 20, PI - .2, '#ffb05c'], [w, h, 33, .75, '#c77dff'], [w * .86, h + 5 * u, 21, PI + .25, '#ff7aa8'], [w * .5, h + 4 * u, 17, PI, '#5ef0d8']]) coral(g, x, y, s * u, a + sin(t * .8 + x) * .03, c);
      for (let i = 0; i < 22; i++) { const p = loop(t, .07 + rnd(i, 1) * .06, i), side = i % 2; bubble(g, (side ? w + 9 * u : -9 * u) + sin(t * 1.4 + i + p * 7) * 7 * u, mix(h + 20 * u, -48 * u, p), (2 + rnd(i, 2) * 4.5) * u, fade(p)); }
    },
    avatar(g, r, t) {
      light(g, () => { for (let i = 0; i < 50; i++) { const a = i / 50 * TAU, [x, y] = polar(r * 1.05, a); glow(g, x, y, r * .15, i % 2 ? '#22b8ff' : '#6a5cff', .24 + .12 * sin(a * 3 + t), false); } });
      outside(g, r * .98, () => { jelly(g, -r * .92, -r * .74, r * .36, t, '#7df9ff', '#6a5cff', 0); jelly(g, r * 1.12, r * .1, r * .2, t, '#ffb3f3', '#e14bd2', 2); jelly(g, -r * .72, r * .98, r * .13, t, '#ffb3f3', '#e14bd2', 5); });
      for (let i = 0; i < 8; i++) { const p = loop(t, .12, i), a = mix(1.2, -1.1, p) + rnd(i) * .3, [x, y] = polar(r * (1.1 + rnd(i, 2) * .2), a), s = r * (.03 + rnd(i, 3) * .05); g.globalAlpha = fade(p); g.strokeStyle = '#d6fbff'; g.lineWidth = r * .012; g.fillStyle = 'rgba(140,230,255,.25)'; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); g.stroke(); g.globalAlpha = 1; }
    },
    plate(g, w, h, t) { back(g, w, h, [[0, '#062a4a', 0], [.45, '#07406b'], [1, '#141a6b']]); light(g, () => { for (let i = 0; i < 4; i++) glow(g, w * (.5 + i * .15), 0, h * 1.1, '#3fd0ff', .3 + .1 * sin(t + i), false); for (let i = 0; i < 26; i++) glow(g, w * (.35 + rnd(i, 1) * .65), rnd(i, 2) * h, h * (.025 + rnd(i, 3) * .035), '#7dfcf0', .2 + .8 * twinkle(t, i)); }); jelly(g, w - h * 1.05, h * (.4 + .04 * sin(t)), h * .3, t, '#7df9ff', '#6a5cff', 0); jelly(g, w - h * 2.4, h * (.38 + .05 * sin(t + 2)), h * .17, t, '#ffb3f3', '#e14bd2', 2); jelly(g, w - h * 3.3, h * .55, h * .1, t, '#7df9ff', '#6a5cff', 5); },
  },
  petalstorm: {
    effect(g, w, h, t, u, front) {
      const go = ease(t / 1.4);
      if (!front) { light(g, () => { glow(g, w * .7, h * .16, 230 * u, '#ff8fc4', .42, false); glow(g, w * .2, h * .8, 180 * u, '#ff6fa8', .24, false); for (let i = 0; i < 12; i++) glow(g, rnd(i, 1) * w, rnd(i, 2) * h, (12 + rnd(i, 3) * 26) * u, '#ffc3dd', .1 + .1 * sin(t * .6 + i), false); });
        bough(g, w + (1 - go) * 90 * u, -2 * u, u * 1.2, -1, t); g.save(); g.translate(-(1 - go) * 90 * u, h); g.scale(1, -1); bough(g, -14 * u, 0, u * .82, 1, t + 2); g.restore(); }
      for (let i = 0; i < (front ? 13 : 46); i++) { const n = i + (front ? 70 : 0), near = front ? .5 + rnd(n, 1) * .7 : .25 + rnd(n, 1) * .5, p = loop(t, .05 + near * .07, n), gust = sin(t * .5 + n * .2) * .05; petal(g, w * ((1.25 - p * .9 - rnd(n, 2) * 1 + gust + 1) % 1.15), h * (p * 1.15 - .07) + sin(t * 1.3 + n) * 9 * u, 11 * near * u, t * (.5 + rnd(n, 3)) + n, t * (1.3 + rnd(n, 4)) + n, fade(p) * (front ? .9 : .82), '#fff0f7', n % 3 ? '#ff9cc7' : '#ff6fa8'); }
    },
    frame(g, w, h, t, u, r) {
      rim(g, w, h, r, u, 6, ['#8a5262', '#5a2f40', '#7a4356']); 
      for (const [x, y, s, side, turn, up] of [[w + 12 * u, 5 * u, .66, -1, -.2, -1], [-10 * u, 4 * u, .5, 1, .16, -1], [-12 * u, h - 3 * u, .4, 1, -.2, 1], [w + 12 * u, h - 3 * u, .46, -1, .2, 1]]) { g.save(); g.translate(x, y); g.rotate(turn); g.scale(1, up); bough(g, 0, 0, s * u, side, t); g.restore(); }
      for (let i = 0; i < 15; i++) { const p = [.29, .32, .36, .39, .43, .47, .53, .575, .76, .79, .83, .87, .91, .95, .985][i], [x, y] = along(w, h, p, (3 + rnd(i, 1) * 5) * u); blossom(g, x, y, (6 + rnd(i, 2) * 7) * u, i * 1.3 + sin(t + i) * .06, '#fff3f8', i % 3 ? '#ff93c0' : '#f0609d'); }
      for (let i = 0; i < 22; i++) { const p = loop(t, .06 + rnd(i, 1) * .05, i), side = i % 2; petal(g, (side ? w + 10 * u : -10 * u) + sin(t * 1.1 + i + p * 6) * 14 * u, mix(-44 * u, h + 34 * u, p), (3.5 + rnd(i, 2) * 3) * u, t + i, t * 2 + i, fade(p)); }
    },
    avatar(g, r, t) {
      g.lineCap = 'round'; for (const [from, to, width] of [[2.2, 4.9, .055], [-.75, .85, .042]]) { g.strokeStyle = '#4a2438'; g.lineWidth = r * width; g.beginPath(); for (let i = 0; i <= 24; i++) { const a = mix(from, to, i / 24), [x, y] = polar(r * (1.07 + .025 * sin(i * .9)), a); g.lineTo(x, y); } g.stroke(); }
      [[2.3, .13], [2.55, .19], [2.86, .15], [3.16, .22], [3.5, .16], [3.8, .24], [4.14, .17], [4.42, .2], [4.72, .13], [-.62, .15], [-.3, .2], [.06, .14], [.4, .18], [.72, .12]].forEach(([a, s], i) => { const [x, y] = polar(r * (1.09 + (i % 2 ? .07 : -.01)), a); blossom(g, x, y, r * s * (1 + .04 * sin(t * 1.6 + i)), i * 1.3 + sin(t * .8 + i) * .08, i % 3 ? '#fff3f8' : '#ffe0ec', i % 3 ? '#ff93c0' : '#f0609d'); });
      for (let i = 0; i < 7; i++) { const p = loop(t, .13, i); petal(g, r * mix(1.25, -1.2, p) + sin(t + i) * r * .1, r * mix(-1.3, 1.3, (p + rnd(i, 3) * .3) % 1), r * .09, t + i, t * 2 + i, fade(p), '#fff0f7', '#ff8dbd'); }
    },
    plate(g, w, h, t) { back(g, w, h, [[0, '#3a0f2e', 0], [.45, '#6b1f4d'], [1, '#c2558c']]); light(g, () => glow(g, w - h, 0, h * 1.8, '#ffb0d4', .5, false)); bough(g, w + h * .1, -h * .04, h * .0098, -1, t); for (let i = 0; i < 12; i++) { const p = loop(t, .1 + rnd(i) * .07, i); petal(g, w * mix(1.02, .32, p), h * ((rnd(i, 2) + p * .8) % 1), h * .1, t + i, t * 2 + i, fade(p), '#fff0f7', '#ff8dbd'); } },
  },
  pyre: {
    effect(g, w, h, t, u, front) {
      const go = ease(t / 1.5);
      if (front) { embers(g, w, h, t, 24, u); return; }
      light(g, () => glow(g, w * .5, h * 1.05, 330 * u, '#ff4d14', .5 + .06 * sin(t * 3), false));
      phoenix(g, w * .62, h * mix(1.1, .43, go), min(w * .42, h * .36) * mix(.6, 1, go), t); fire(g, w * .5, h * 1.05, w * 1.15, 135 * u, t, 130); embers(g, w, h, t + 7, 50, u * .8);
    },
    frame(g, w, h, t, u, r) {
      behind(g, w, h, r, () => { phoenix(g, w * .5, 2 * u, 54 * u, t); for (const side of [-1, 1]) { g.save(); g.translate(side < 0 ? 20 * u : w - 20 * u, 20 * u); fireWing(g, 62 * u, side, t); g.restore(); } });
      for (let i = 0; i < 12; i++) fire(g, (i + .5) / 12 * w, h + 14 * u, w / 8, 30 * u, t, 16, i * 20); for (const x of [-5 * u, w + 5 * u]) for (let i = 0; i < 11; i++) fire(g, x, h * (.38 + i * .062), 16 * u, 40 * u, t, 9, i * 31 + (x > 0 ? 7 : 0));
      rim(g, w, h, r, u, 6, ['#fff0b0', '#ff7a18', '#a3122e']);
      g.save(); g.translate(-40 * u, -56 * u); behindBox(g, 40 * u, 56 * u, w, h, () => embers(g, w + 80 * u, h + 90 * u, t, 90, u)); g.restore();
    },
    avatar(g, r, t) {
      outside(g, r * .96, () => { for (const side of [-1, 1]) { g.save(); g.translate(side * r * .74, r * .34); fireWing(g, r * .8, side, t); g.restore(); } });
      light(g, () => { for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, lick = .5 + .5 * sin(i * 2.7 + t * 6) * sin(i * 1.3 - t * 4), up = max(0, -sin(a)), [x, y] = polar(r * 1.03, a); glow(g, x, y - lick * r * .06 * (1 + up), r * (.13 + lick * .09), i % 3 ? '#ff6a13' : '#ffc23d', .62, false); } });
      light(g, () => { for (let i = 0; i < 12; i++) { const p = loop(t, .4, i); glow(g, (rnd(i, 1) - .5) * r * 2.4, r * mix(1, -1.3, p), r * .045, '#ffb347', fade(p)); } });
    },
    plate(g, w, h, t) { back(g, w, h, [[0, '#2a0714', 0], [.45, '#5b101c'], [1, '#a3260f']]); phoenix(g, w - h * 1.35, h * .58, h * .95, t); fire(g, w * .72, h * 1.12, w * .7, h * .7, t, 60); light(g, () => { for (let i = 0; i < 14; i++) { const p = loop(t, .3, i); glow(g, w * (.35 + rnd(i, 1) * .65), h * (1 - p), h * .05, '#ffb347', fade(p)); } }); },
  },
  borealis: {
    effect(g, w, h, t, u, front) {
      if (front) { snow(g, w, h, t, 26, u, 50); return; }
      const go = ease(t / 1.8); light(g, () => stars(g, w, h * .7, t, 80, u * .8, 10)); g.save(); g.globalAlpha = go; curtains(g, w, h * .3, h * .62, t, [['#36ffb0', '#1fb6c9'], ['#4fd8ff', '#7a4dff'], ['#e06bff', '#6a35ff']], max(3, w / 170)); g.restore();
      ridge(g, w, h, h * .95, h * .2, 'rgba(12,34,62,.85)', 3); ridge(g, w, h, h * .99, h * .14, 'rgba(7,22,44,.95)', 8); pines(g, w, h, 76 * u, 13, '#04101f', 4); snow(g, w, h, t, 60, u * .7);
    },
    frame(g, w, h, t, u, r) {
      behind(g, w, h, r, () => { curtains(g, w, -26 * u, 62 * u, t, [['#36ffb0', '#1fb6c9'], ['#4fd8ff', '#7a4dff'], ['#e06bff', '#6a35ff']], max(2, w / 150)); });
      const spikes = (x0, x1, y, dir, count, size, seed) => { for (let i = 0; i < count; i++) { const p = (i + .5) / count, l = size * (.45 + .75 * rnd(i, seed)) * (1 + .5 * abs(p - .5) * 2); shard(g, mix(x0, x1, p), y, l, size * .3, (dir > 0 ? PI : 0) + (p - .5) * dir * -.7, i); } };
      spikes(-4 * u, w * .34, 1 * u, -1, 7, 27 * u, 1); spikes(w * .68, w + 4 * u, 1 * u, -1, 7, 30 * u, 2); spikes(0, w, h + 2 * u, 1, 17, 18 * u, 3);
      for (let i = 0; i < 5; i++) { shard(g, -2 * u, h * (.16 + i * .17), (9 + rnd(i, 4) * 9) * u, 6 * u, -PI / 2 + .3, i); shard(g, w + 2 * u, h * (.2 + i * .16), (9 + rnd(i, 5) * 10) * u, 6 * u, PI / 2 - .3, i + 3); }
      rim(g, w, h, r, u, 6, ['#ffffff', '#8fdcff', '#4a7fd8']);
      const drift = g.createLinearGradient(0, -14 * u, 0, 5 * u); drift.addColorStop(0, '#ffffff'); drift.addColorStop(.55, '#e6f4ff'); drift.addColorStop(1, '#8fc0ec'); g.fillStyle = drift; g.beginPath(); g.moveTo(w * .02, 2 * u); for (let i = 0; i <= 24; i++) { const p = i / 24; g.lineTo(mix(w * .02, w * .98, p), (-5 - 5 * abs(sin(p * 13)) - 3 * sin(p * 5)) * u); } for (let i = 24; i >= 0; i--) { const p = i / 24; g.lineTo(mix(w * .02, w * .98, p), (1 + 3 * abs(sin(p * 21))) * u); } g.fill();
      g.save(); g.translate(-22 * u, -56 * u); behindBox(g, 22 * u, 56 * u, w, h, () => snow(g, w + 44 * u, h + 90 * u, t, 60, u)); g.restore();
    },
    avatar(g, r, t) {
      light(g, () => { for (let i = 0; i < 150; i++) { const a = i / 150 * TAU, b = pow(.5 + .5 * sin(a * 3 + t * .9), 1.3) * (.7 + .3 * sin(a * 17 + t * 2)), len = r * (.14 + .3 * b), tone = ['#36ffb0', '#4fd8ff', '#c66bff'][floor(((a / TAU + t * .05) % 1) * 3)]; g.save(); g.rotate(a); const f = g.createLinearGradient(r * .98, 0, r + len, 0); f.addColorStop(0, rgba(tone, .9)); f.addColorStop(.3, rgba(tone, .5 * b + .16)); f.addColorStop(1, rgba(tone, 0)); g.fillStyle = f; g.fillRect(r * .98, -r * .025, len, r * .05); g.restore(); } });
      for (let i = 0; i < 9; i++) { const p = loop(t, .1, i), x = (rnd(i, 1) - .5) * r * 2.7; glow(g, x + sin(t + i) * r * .06, r * mix(-1.35, 1.35, p), r * .05, '#eaf6ff', fade(p)); } for (let i = 0; i < 5; i++) { const [x, y] = polar(r * 1.18, i * 1.3 + .4); sparkle(g, x, y, r * .12, '#9dffe0', twinkle(t, i, 1.6)); }
    },
    plate(g, w, h, t) { back(g, w, h, [[0, '#04122e', 0], [.4, '#06203f'], [1, '#0a2c4a']]); light(g, () => { for (let i = 0; i < 24; i++) glow(g, w * (.35 + rnd(i, 1) * .65), rnd(i, 2) * h * .7, h * .035, '#dbe6ff', twinkle(t, i)); }); curtains(g, w, h * .32, h * .95, t, [['#36ffb0', '#1fb6c9'], ['#4fd8ff', '#7a4dff'], ['#e06bff', '#6a35ff']], 2.5); ridge(g, w, h, h * 1.02, h * .3, 'rgba(7,22,44,.95)', 5); pines(g, w, h, h * .5, 19, '#030c18', 2); snow(g, w, h, t, 20, h * .013); },
  },
  heartglow: {
    effect(g, w, h, t, u, front) {
      if (!front) { light(g, () => { for (let i = 0; i < 18; i++) glow(g, rnd(i, 1) * w + sin(t * .3 + i) * 12 * u, rnd(i, 2) * h, (18 + rnd(i, 3) * 42) * u, i % 2 ? '#ff7ab8' : '#c04bff', .13 + .08 * sin(t * .7 + i), false); }); }
      const big = ease(t / 1), beat = 1 + .05 * pow(max(0, sin(t * 2.4)), 6);
      if (!front) { heart(g, w * .82, h * .27, 50 * u * big * beat, .24, 1); heart(g, w * .67, h * .4, 21 * u * big * beat, -.3, 1, '#ffd3f5', '#c23bdc'); heart(g, w * .1, h * .88, 36 * u * big * beat, -.28, 1); }
      for (let i = 0; i < (front ? 8 : 24); i++) { const n = i + (front ? 40 : 0), p = loop(t, .06 + rnd(n, 1) * .07, n), s = (front ? 6 : 5 + rnd(n, 3) * 12) * u; heart(g, rnd(n, 2) * w + sin(t + n) * 12 * u, h * (1.08 - p * 1.16), s, sin(t * .9 + n) * .3, fade(p) * .9, n % 3 ? '#ffc2dc' : '#ffd3f5', n % 3 ? '#f0347c' : '#c23bdc'); }
      for (let i = 0; i < (front ? 7 : 16); i++) sparkle(g, rnd(i, front ? 11 : 7) * w, rnd(i, front ? 12 : 8) * h, (6 + rnd(i, 4) * 7) * u, '#ffb0d8', twinkle(t, i + (front ? 9 : 0), 1.8));
    },
    frame(g, w, h, t, u, r) {
      behind(g, w, h, r, () => { for (const side of [-1, 1]) { g.save(); g.translate(w * .5 + side * 13 * u, -8 * u); featherWing(g, 40 * u, side, t); g.restore(); } });
      rim(g, w, h, r, u, 6, ['#ffe3ef', '#ff6fa8', '#c0267a']);
      const n = 2 * round((w + h) / (26 * u)); for (let i = 0; i < n; i++) { const [x, y] = along(w, h, (i + .5) / n, 3.5 * u); if (i % 2) ball(g, x, y, 2.7 * u, ['#ffffff', '#ffd9e8', '#e685b2']); else heart(g, x, y, 4.4 * u, 0, 1); }
      const beat = 1 + .07 * pow(max(0, sin(t * 3.2)), 6); heart(g, w * .5, -14 * u, 21 * u * beat, 0, 1);
      for (const [x, y, s, a, k] of [[0, -2, 15, -.4, 0], [15, -13, 9, .2, 1], [-9, 16, 8, -.6, 0], [w / u, -2, 16, .4, 1], [w / u - 17, -12, 9, -.2, 0], [w / u + 9, 18, 8, .5, 1], [1, h / u + 1, 14, -.3, 1], [18, h / u + 9, 8, .2, 0], [w / u - 1, h / u + 1, 16, .3, 0], [w / u - 20, h / u + 9, 9, -.2, 1]]) heart(g, x * u, y * u, s * u * (1 + .05 * sin(t * 2 + x)), a, 1, k ? '#e9c2ff' : '#ffc2dc', k ? '#a838e8' : '#f0347c');
      light(g, () => { for (let i = 0; i < 12; i++) { const [x, y] = along(w, h, rnd(i, 1), (10 + rnd(i, 2) * 9) * u); sparkle(g, x, y, 7 * u, '#ffd0e6', twinkle(t, i, 1.5)); } });
    },
    avatar(g, r, t) {
      light(g, () => { for (let i = 0; i < 56; i++) { const a = i / 56 * TAU, [x, y] = polar(r * 1.05, a); glow(g, x, y, r * .14, i % 2 ? '#ff4d97' : '#c04bff', .26 + .12 * sin(a * 2 + t * 1.5), false); } });
      const beat = 1 + .08 * pow(max(0, sin(t * 2.6)), 6); [[2.3, .3, -.3], [1.86, .2, .15], [2.76, .19, -.5], [-.82, .25, .3], [-.42, .16, .5], [-1.25, .15, 0], [3.2, .1, -.2], [.05, .1, .3]].forEach(([a, s, rot], i) => { const [x, y] = polar(r * 1.08, a); heart(g, x, y + sin(t * 1.2 + i) * r * .02, r * s * beat, rot, 1, i % 3 === 1 ? '#ffd3f5' : '#ffc2dc', i % 3 === 1 ? '#c23bdc' : '#f0347c'); });
      for (let i = 0; i < 8; i++) { const [x, y] = polar(r * (1.1 + rnd(i, 1) * .24), rnd(i, 2) * TAU); sparkle(g, x, y, r * .13, '#ffc9e4', twinkle(t, i, 2)); }
    },
    plate(g, w, h, t) { back(g, w, h, [[0, '#4a0b3a', 0], [.45, '#6b1450'], [1, '#d13b86']]); light(g, () => { for (let i = 0; i < 9; i++) glow(g, w * (.4 + rnd(i, 1) * .6), rnd(i, 2) * h, h * (.3 + rnd(i, 3) * .5), i % 2 ? '#ff7ab8' : '#c04bff', .24, false); }); const beat = 1 + .07 * pow(max(0, sin(t * 2.5)), 6); [[.95, .5, .33, .2], [1.95, .36, .18, -.3], [2.6, .68, .13, .3], [.25, .26, .13, .4], [3.4, .38, .09, -.2]].forEach(([x, y, s, rot], i) => heart(g, w - h * x, h * y + sin(t * 1.2 + i) * h * .04, h * s * beat, rot, 1, i % 2 ? '#ffd3f5' : '#ffc2dc', i % 2 ? '#c23bdc' : '#f0347c')); for (let i = 0; i < 9; i++) sparkle(g, w * (.45 + rnd(i, 5) * .55), rnd(i, 6) * h, h * .13, '#ffd1e8', twinkle(t, i, 2)); },
  },
  starengine: {
    effect(g, w, h, t, u, front) {
      if (front) { light(g, () => stars(g, w, h, t, 14, u * 1.1, 500, '#ffd9ff')); return; }
      const go = ease(t / 2); light(g, () => { stars(g, w, h, t, 110, u * .8, 40); glow(g, w * .1, h * .9, 190 * u, '#1f6bff', .3, false); glow(g, w * .95, h * .75, 170 * u, '#e0459b', .22, false); });
      galaxy(g, w * .64, h * .4, min(w * .62, h * .48) * mix(.3, 1, go), t + (1 - go) * 5, 620); for (let i = 0; i < 8; i++) sparkle(g, rnd(i, 7) * w, rnd(i, 8) * h, (6 + rnd(i, 4) * 9) * u, '#c9b8ff', twinkle(t, i, 1.2)); meteor(g, w, h, t, 6, .55, u);
    },
    frame(g, w, h, t, u, r) {
      behind(g, w, h, r, () => { galaxy(g, w * .5, -14 * u, 88 * u, t * 1.6, 520, .3, -.1); galaxy(g, w - 6 * u, h + 2 * u, 27 * u, -t * 2, 130, .5, .5); galaxy(g, 6 * u, h + 2 * u, 21 * u, t * 2, 100, .5, -.6); });
      rim(g, w, h, r, u, 5, ['#e0c8ff', '#5b3bd8', '#1b1250']);
      light(g, () => { for (let i = 0; i < 260; i++) { const lane = i % 3, p = (rnd(i, 1) + t * (.022 + lane * .012)) % 1, [x, y] = along(w, h, p, (2 + lane * 3.4 + sin(p * 60 + t * 2 + lane * 2) * 2.6) * u); glow(g, x, y, (2 + rnd(i, 3) * 5) * u, ['#8fb4ff', '#d58bff', '#ffcf8f'][lane], .35 + .65 * twinkle(t, i, 1.4)); }
        for (const [x, y, i] of [[0, 0, 1], [w, 0, 2], [w, h * .5, 3], [0, h * .5, 4]]) sparkle(g, x, y, (12 + 4 * sin(t * 2 + i)) * u, '#c9b4ff', .8); });
    },
    avatar(g, r, t) { light(g, () => { for (let k = 0; k < 40; k++) { const [x, y] = polar(r * 1.06, k / 40 * TAU); glow(g, x, y, r * .19, k % 2 ? '#6d3bff' : '#d13bc0', .24, false); } for (let i = 0; i < 380; i++) { const d = pow(rnd(i, 1), 1.4), a = (i % 3) * TAU / 3 + d * 2.6 + (rnd(i, 2) - .5) * 1.7 + t * (.6 - d * .3), [x, y] = polar(r * (1 + d * .4), a); glow(g, x, y, r * (.03 + rnd(i, 3) * .055), d < .2 ? '#ffe7bd' : ['#8fb4ff', '#d58bff', '#ff8ad0'][i % 3], (1.05 - d) * (.5 + .5 * twinkle(t, i, 2))); } }); for (let i = 0; i < 5; i++) { const [x, y] = polar(r * 1.16, i * 1.26 + t * .2); sparkle(g, x, y, r * .15, '#d9c8ff', twinkle(t, i, 1.5)); } },
    plate(g, w, h, t) { back(g, w, h, [[0, '#0b0626', 0], [.45, '#160a38'], [1, '#2f1266']]); light(g, () => { for (let i = 0; i < 40; i++) glow(g, w * (.3 + rnd(i, 1) * .7), rnd(i, 2) * h, h * (.02 + rnd(i, 3) * .035), '#d6dcff', .2 + .8 * twinkle(t, i)); }); galaxy(g, w - h * 1.5, h * .5, h * 1.45, t, 300, .3, -.16); },
  },
  watchers: {
    effect(g, w, h, t, u, front) {
      if (front) { light(g, () => { for (let i = 0; i < 14; i++) { const p = loop(t, .06, i); glow(g, rnd(i, 1) * w, h * (1 - p), 2.6 * u, '#d06bff', fade(p) * twinkle(t, i, 2)); } }); return; }
      smoke(g, [[w * .72, h * .3], [w * .9, h * .42], [w * .2, h * .74], [w * .5, h * .95]], t, 60 * u);
      [[.78, .3, 48, -.12], [.93, .5, 21, .3], [.6, .13, 17, -.2], [.2, .73, 31, .18], [.07, .5, 14, -.3], [.44, .9, 24, .05], [.9, .85, 28, -.2], [.62, .62, 13, .2], [.09, .93, 17, .25]].forEach(([x, y, s, rot], i) => eye(g, w * x, h * y + sin(t * .6 + i) * 5 * u, s * u, rot, t, i + 1, i % 3 === 1 ? '#a23bff' : '#ff3d6e'));
    },
    frame(g, w, h, t, u, r) {
      behind(g, w, h, r, () => { const edge = []; for (let i = 0; i < 30; i++) { const [x, y] = along(w, h, i / 30, 2 * u); edge.push([x, y]); } smoke(g, edge, t, 17 * u);
        for (let i = 0; i < 26; i++) { const [x, y, nx, ny] = along(w, h, (i + rnd(i, 1) * .6) / 26, -4 * u); tendril(g, x, y, atan2(ny, nx), (24 + rnd(i, 2) * 22) * u * (ny < 0 ? 1.25 : 1), 5.5 * u, t + i * 2); } });
      rim(g, w, h, r, u, 6, ['#6b21a8', '#2a0b45', '#14031f']);
      for (let i = 0; i < 24; i++) { const [x, y, nx, ny] = along(w, h, (i + .5) / 24, 2 * u); at(g, x, y, atan2(ny, nx) + PI / 2, u, () => { g.fillStyle = '#1c0630'; g.strokeStyle = '#a855f7'; g.lineWidth = .7; g.beginPath(); g.moveTo(-5, 2); g.quadraticCurveTo(-1, -5, 1, -11); g.quadraticCurveTo(2, -4, 5, 2); g.fill(); g.stroke(); }); }
      for (const [x, y, s, a, i, c] of [[w * .5, -9 * u, 31, 0, 2, '#ff3d6e'], [w * .2, -7 * u, 14, -.2, 3, '#a24bff'], [w * .8, -7 * u, 15, .2, 4, '#a24bff'], [-3 * u, h * .3, 11, -1.4, 5, '#ff3d6e'], [w + 3 * u, h * .4, 12, 1.4, 6, '#ff3d6e'], [-3 * u, h * .72, 13, -1.7, 7, '#a24bff'], [w + 3 * u, h * .8, 11, 1.7, 8, '#ff3d6e'], [w * .3, h + 5 * u, 13, .1, 9, '#ff3d6e'], [w * .7, h + 5 * u, 15, -.1, 10, '#a24bff']]) eye(g, x, y, s * u, a, t + 3, i, c);
    },
    avatar(g, r, t) {
      outside(g, r * .93, () => { const at = []; for (let i = 0; i < 20; i++) at.push(polar(r * 1.1, i / 20 * TAU)); smoke(g, at, t, r * .27, '#2a0d4a', '#a23bff'); g.lineCap = 'round'; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + .2, n = i; g.strokeStyle = i % 2 ? '#3b1466' : '#1d0733'; for (let k = 0; k <= 16; k++) { const p = k / 16, [x, y] = polar(r * (.98 + p * .44), a + sin(p * 3.4 + t * 1.2 + n) * .26 * p); g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(x, y, r * .085 * (1 - p * .9), 0, TAU); g.fill(); } } });
      [[-2.3, .24], [-.75, .19], [.5, .22], [2.2, .2], [-1.5, .13], [3.05, .14], [1.35, .12], [-.12, .11]].forEach(([a, s], i) => { const [x, y] = polar(r * 1.12, a); eye(g, x, y, r * s, a + PI / 2 + (abs(a) < PI / 2 ? 0 : PI) * 0, t + 3, i + 2, i % 3 === 1 ? '#a23bff' : '#ff3d6e'); });
    },
    plate(g, w, h, t) { back(g, w, h, [[0, '#12041f', 0], [.42, '#1c0730'], [1, '#2c0b45']]); const at = []; for (let i = 0; i < 12; i++) at.push([w * (.4 + i * .055), i % 2 ? 0 : h]); smoke(g, at, t, h * .5); [[1.15, .5, .56, -.08], [2.5, .36, .2, .2], [3.2, .68, .16, -.2], [.28, .28, .17, .3]].forEach(([x, y, s, rot], i) => eye(g, w - h * x, h * y, h * s, rot, t + 3, i + 1, i % 3 === 1 ? '#a23bff' : '#ff3d6e')); },
  },
};
Object.assign(SCENES, MORE_SCENES, NEW_SCENES);
export const PAINTED = Object.keys(SCENES);

export function paint(kind, id, canvas, width, height, t, scale) {
  const g = canvas.getContext('2d'), scene = SCENES[id];
  if (!g || !scene) return;
  paths(); setDensity(scale);
  const W = max(1, Math.round(width * scale)), H = max(1, Math.round(height * scale));
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(scale, 0, 0, scale, 0, 0); g.save();
  if (kind === 'avatar') { g.translate(width / 2, height / 2); scene.avatar(g, width / AVATAR_BOX / 2, t); }
  else if (kind === 'nameplate') { scene.plate(g, width, height, t); const f = g.createLinearGradient(0, 0, width, 0); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(.5, '#000'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = f; g.fillRect(0, 0, width, height); }
  else if (kind === 'frame' || kind === 'frame-inside') { // round the card, or tucked in where there is no room outside
    let w = width; if (kind === 'frame') for (let i = 0; i < 12; i++) w = width - FRAME_REACH.side * 2 * frameUnit(w);
    const u = frameUnit(w), out = kind === 'frame', top = out ? FRAME_REACH.top * u : 34 * u, side = out ? FRAME_REACH.side * u : 0;
    g.translate(side, top); setLimits(40 * u, !out);
    try { scene.frame(g, w, height - top - (out ? FRAME_REACH.bottom * u : 0), t, u, canvas.corner ?? 14 * u); } finally { setLimits(); }
    if (out) { // glows that reach the end of the drawing fade out instead of stopping in a straight line
      g.setTransform(scale, 0, 0, scale, 0, 0); g.globalCompositeOperation = 'destination-out'; const d = 9 * u;
      for (const [x, y, wide, tall, x0, y0, x1, y1] of [[0, 0, d, height, 0, 0, d, 0], [width - d, 0, d, height, width, 0, width - d, 0], [0, 0, width, d, 0, 0, 0, d], [0, height - d, width, d, 0, height, 0, height - d]]) { const fade = g.createLinearGradient(x0, y0, x1, y1); fade.addColorStop(0, '#000'); fade.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = fade; g.fillRect(x, y, wide, tall); }
    }
  }
  else { // one see-through picture that lies over the card
    const u = sqrt(width * height) / 400;
    setLimits(70 * u);
    try { scene.effect(g, width, height, t, u, false); scene.effect(g, width, height, t, u, true); } finally { setLimits(); }
  }
  g.restore();
}
export const AVATAR_BOX = 1.5; // how much wider than the avatar its decoration is
