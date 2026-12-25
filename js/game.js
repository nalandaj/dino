/* game.js: the rules. One rule only: the longer dino eats the shorter one. No page access, so it also runs in Node for tests.
   GAME.state: title (plays itself), play, dying, over.  Events: eat, grow, near, rexIn, rexFood, ateRex, caught, over */
'use strict';
const RUN = 90;                                  // seconds until the meteor ends every run
const START = .8, TOP = 5.3;                     // player length in world units: hatchling, and the most he can reach
const native = sp => SPECIES[sp].half[1] - SPECIES[sp].half[0];
const REXLEN = native('rex') * 1.02;
// who can appear, and how far each model may be stretched
const CAST = { compy: 1.5, galli: 1.6, dilo: 1.5, para: 1.3, trike: 1.25, anky: 1.25, stego: 1.25, spino: 1.25, bronto: 1.25, rexking: 1.2 };
const TUNE = { gain: .05, prey: 20, foeMin: 1, foeMax: 4, chase: .7, rexAt: 24, rexChase: .8 };
Object.assign(GAME, { view: { hw: 5.3, hh: 20 }, ateRex: false, eaten: 0, chain: 0, chainT: 0, best: 0, cause: '' });
WORLD = { solids: [], biomeAt: () => ({ id: 'plain', name: '' }) };
const lenOf = d => d === GAME.player ? d.len : native(d.sp) * d.s;
const isFood = d => lenOf(d) < GAME.player.len;
const pace = () => 4.3 + .45 * GAME.player.len;  // the player's top speed
{
const G = GAME, min = Math.min, max = Math.max; let rex = null, rexT = 0, spawnT = 0, stage = 0;
const STAGES = [1.25, 1.9, 2.8, REXLEN, 4.7];
G.rex = () => rex;

function add(sp, L, x, z) { const d = spawnDino(sp, x, z, { s: L / native(sp) }); d.brain = { t: rnd() * 3, a: rnd() * TAU, tired: 0 }; d.anim.big = 1 + .4 * clamp((.62 - d.s) / .3, 0, 1); d.st = 'roam'; return d; }
function kindFor(L, foe) { const ok = Object.keys(CAST).filter(k => { const f = L / native(k); return f <= CAST[k] && f >= (foe ? .5 : .28) && (k !== 'rexking' || L > 4.6); }); return ok.length ? pick(ok) : null; }
// a spot just outside the picture, more often on the side the player is heading for
function edge(L) { const p = G.player, { hw, hh } = G.view, a = hw + L * .6 + 1, b = hh + L * .6 + 1; let x = 0, z = 0; for (let i = 0; i < 6; i++) { if (rnd() < b / (a + b)) { x = (rnd() < .5 ? -1 : 1) * a; z = (rnd() * 2 - 1) * b * .75; } else { x = (rnd() * 2 - 1) * a; z = (rnd() < .5 ? -1 : 1) * b; } if (p.speed < 1 || x * p.vx + z * p.vz * .5 > 0) break; } return [G.cam.x + x, G.cam.z + z]; }
function prey(inside) {
  const p = G.player, herd = rnd() < .4, L = clamp(p.len * (herd ? .3 + rnd() * .2 : .4 + Math.pow(rnd(), .8) * .52), .3, 4.8), sp = kindFor(L); if (!sp) return;
  let [x, z] = edge(L); if (inside) { const a = rnd() * TAU, r = 2.2 + rnd() * 9; x = p.x + clamp(Math.cos(a) * r, -G.view.hw, G.view.hw); z = p.z + Math.sin(a) * r; }
  const a = rnd() * TAU, n = herd ? 3 + Math.floor(rnd() * 3) : 1; for (let i = 0; i < n; i++) { const d = add(sp, L * (.9 + rnd() * .2), x + (i % 3) * L * .8, z + (i >> 1) * L * .9); d.brain.a = a + rnd() * .5; }
}
function foe() { const p = G.player, L = min(6.2, p.len * (1.22 + rnd() * (.35 + .7 * G.time / RUN))), sp = kindFor(L, true); if (!sp || L <= p.len * 1.08) return; const d = add(sp, L, ...edge(L)); d.brain.a = Math.atan2(p.z - d.z, p.x - d.x) + (rnd() - .5) * 1.6; }

function go(d, a, speed, dt, turn = 1) {
  const da = wrapA(a - d.head), k = (3.2 - min(1.7, lenOf(d) * .3)) * turn * dt; d.head = wrapA(d.head + clamp(da, -k, k)); d.anim.bend = lerp(d.anim.bend, clamp(da, -.8, .8), .06); if (Math.abs(da) > 1.5) speed *= .5;
  d.speed = lerp(d.speed, speed, 1 - Math.exp(-dt * 5)); d.vx = Math.cos(d.head) * d.speed; d.vz = Math.sin(d.head) * d.speed; d.x += d.vx * dt; d.z += d.vz * dt; solid(d);
}
function solid(d) { const r = d.def.bodyR * d.s * .6; for (const s of WORLD.solids) { let dx = d.x - s.x, dz = d.z - s.z; dx -= Math.round(dx / WORLD.px) * WORLD.px; dz -= Math.round(dz / WORLD.pz) * WORLD.pz; const l = hyp(dx, dz) || .01, m = r + s.r; if (l < m) { d.x += dx / l * (m - l); d.z += dz / l * (m - l); } } }
const gap = (d, p) => max(0, hyp(d.x - p.x, d.z - p.z) - (lenOf(d) + p.len) * .4);

function mind(d, dt) {
  const p = G.player, b = d.brain, D = hyp(d.x - p.x, d.z - p.z), to = Math.atan2(p.z - d.z, p.x - d.x), v = pace(), g = gap(d, p); b.t -= dt; d.goal.jaw = d.goal.crouch = d.goal.neck = 0; b.hot = false;
  if (G.state === 'dying' || G.state === 'over') { if (d === G.killer) { d.speed = lerp(d.speed, 0, .1); d.goal.jaw = Math.sin(G.t * 9) * .3 + .3; } else go(d, b.a, .8, dt); return; }
  if (isFood(d)) { // run away for a moment, then get tired: fleeing prey must always be catchable
    if (g < 1.7 + p.len * .35 && b.tired <= 0) { b.flee = (b.flee || 0) + dt; if (b.flee > 1.7) { b.flee = 0; b.tired = 1.8; } go(d, to + Math.PI + Math.sin(G.t * 3 + d.id) * .5, v * (d === rex ? .74 : .6), dt, 1.6); return; }
    b.tired -= dt; if (b.t <= 0) { b.t = 1.5 + rnd() * 3; b.a += (rnd() - .5) * 2.2; b.go = rnd() < .75; } go(d, b.a, b.go ? .5 + lenOf(d) * .28 : 0, dt); return;
  }
  const R = d === rex; if (b.tired > 0) b.tired -= dt;
  if (b.mode === 'warn') { d.goal.jaw = .7; d.goal.neck = .25; go(d, to, 0, dt, 1.5); if (b.t <= 0) { b.mode = 'chase'; b.t = R ? 4.2 : 2.4; } return; }
  if (b.mode === 'crouch') { b.hot = true; d.goal.crouch = .8; d.goal.jaw = .8; go(d, to, .3, dt, 1.2); if (b.t <= 0) { b.mode = 'dash'; b.t = .5; b.a = d.head; } return; }
  if (b.mode === 'dash') { b.hot = true; d.goal.jaw = .9; go(d, b.a, v * 1.38, dt); if (b.t <= 0) { b.mode = ''; b.tired = 3; } return; }
  if (b.mode === 'chase') { b.hot = true; d.goal.jaw = .35; go(d, to, v * (R ? TUNE.rexChase : (TUNE.chase + .1 * min(1, G.time / RUN)) * clamp(1.22 - .16 * lenOf(d) / p.len, .75, 1)), dt) /* giants are slow */; if (R && g < 1.7 && Math.abs(wrapA(to - d.head)) < .5) { b.mode = 'crouch'; b.t = .38; } else if (b.t <= 0) { b.mode = ''; b.tired = R ? 3 : 4; } return; }
  const chasing = G.dinos.filter(o => o.brain && o.brain.mode && !o.gone).length, may = G.time < 16 ? 0 : G.time < 60 ? 1 : 2;
  if (b.tired <= 0 && g < (R ? 5.5 : 3.6) && (R || chasing < may)) { b.mode = 'warn'; b.t = R ? .8 : .75; FX.sound(R ? 'roar' : 'notice', d.x, d.z); FX.pop(d.x, d.z, lenOf(d) * .8 + .6, '!', 0xff5a1f); return; }
  if (R && b.tired <= 0) { go(d, to, v * .62, dt); return; }
  if (b.t <= 0) { b.t = 2 + rnd() * 3; b.a = rnd() < .5 ? to + (rnd() - .5) * 2 : b.a + (rnd() - .5) * 2; } go(d, b.a, b.tired > 0 ? .7 : 1.3 + G.time * .008, dt);
}
function steer(p, I, dt) {
  const l = hyp(I.mx, I.mz), v = l > .1 ? pace() : 0, k = 1 - Math.exp(-dt * 13); p.vx = lerp(p.vx, l > .1 ? I.mx / l * v : 0, k); p.vz = lerp(p.vz, l > .1 ? I.mz / l * v : 0, k); p.x += p.vx * dt; p.z += p.vz * dt; p.speed = hyp(p.vx, p.vz); solid(p);
  if (p.speed > .4) { const da = wrapA(Math.atan2(p.vz, p.vx) - p.head); p.head = wrapA(p.head + clamp(da, -14 * dt, 14 * dt)); p.anim.bend = lerp(p.anim.bend, clamp(da, -.8, .8), .2); }
  p.len = min(TOP, p.len); p.show = lerp(p.show, p.len, 1 - Math.exp(-dt * 9)); p.s = p.show / native('raptor'); p.chew = max(0, p.chew - dt); p.goal.jaw = p.chew > 0 ? .75 : p.near ? .5 : 0; p.anim.big = 1 + .5 * clamp((2.2 - p.show) / 1.4, 0, 1);
}
function eat(d) {
  const p = G.player, L = lenOf(d), r = L / p.len; d.gone = true; G.eaten++; G.chain = G.chainT > 0 ? G.chain + 1 : 1; G.chainT = 2; const pts = Math.round(L * 40) * 10 / 10 | 0, n = Math.max(5, Math.round(pts / 5) * 5) * min(5, 1 + Math.floor(G.chain / 4)); G.score += n; { const due = START * Math.pow(5, G.time / 55); p.len = min(TOP, p.len * (1 + TUNE.gain * r * clamp(due / p.len, .7, 3.6))); } /* a player who is behind grows faster, so every run gets somewhere */ p.chew = .13;
  FX.splat(d.x, .3 * L, d.z, d.def.col, 8 + L * 5, .7 + L * .15); FX.pop(d.x, d.z, L * .5 + .5, '+' + n, G.chain > 7 ? 0xffb06b : G.chain > 3 ? 0xffe45c : 0xffffff); FX.sound('gulp'); G.emit('eat', { d, n });
  if (d === rex) { rex = null; rexT = 1e9; G.ateRex = true; G.score += 1000; FX.pop(d.x, d.z, 4, '+1000', 0xffe45c); FX.ring(d.x, d.z, 4, 0xffe45c, 50); FX.sound('jackpot'); G.emit('ateRex'); }
  while (stage < STAGES.length && p.len >= STAGES[stage]) { stage++; FX.ring(p.x, p.z, 1.5 + p.len * .5, 0xb8f04a, 34); FX.sound('grew'); if (stage === 4 && rex) { FX.sound('jackpot'); G.emit('rexFood'); } G.emit('grow', stage); }
}
function caught(d) { G.killer = d; G.cause = d.def.name; G.state = 'dying'; G.dieT = 1.15; const p = G.player; p.hidden = true; d.goal.jaw = 1; FX.splat(p.x, .3, p.z, 0xe0445a, 26, 1.1); FX.splat(p.x, .3, p.z, 0x2fa6a0, 14, 1); FX.shake(.5); FX.sound('bite'); FX.sound('die'); G.emit('caught', d); }

function touch(dt) {
  const p = G.player, r = p.def.bodyR * p.s, c = Math.cos(p.head), q = Math.sin(p.head), f = p.len * .4, mx = p.x + c * f, mz = p.z + q * f; p.near = false;
  for (const d of G.dinos) { if (d === p || d.gone) continue; const reach = lenOf(d) + p.len; if (Math.abs(d.x - p.x) > reach || Math.abs(d.z - p.z) > reach) continue;
    if (isFood(d)) { const g = min(bodyDist(d, mx, mz), bodyDist(d, p.x, p.z)) - r; if (g < .2 + p.len * .07) { eat(d); continue; } if (g < .5 + p.len * .16) { p.near = true; const l = hyp(mx - d.x, mz - d.z) || 1; d.x += (mx - d.x) / l * 1.6 * dt; d.z += (mz - d.z) / l * 1.6 * dt; } }
    else { // only the front end bites: slipping round behind a big one is safe
      const m = d.def.half[1] * d.s * .82, x = d.x + Math.cos(d.head) * m, z = d.z + Math.sin(d.head) * m, g = bodyDist(p, x, z) - d.def.bodyR * d.s * .42; if (g < 0 && !(p.invT > 0)) {
        const b = d.brain; if (G.safe) { b.tired = 3; b.mode = ''; continue; }
        if (!b.hot) { if (!b.mode) { b.mode = 'warn'; b.t = .6; FX.sound('notice', d.x, d.z); FX.pop(d.x, d.z, lenOf(d) * .8 + .6, '!', 0xff5a1f); } continue; } // nobody bites without a warning first
        if (p.shell) { p.shell = false; p.invT = 2.4; for (const o of G.dinos) if (o.brain && !isFood(o)) { o.brain.mode = ''; o.brain.tired = max(o.brain.tired, 1.6); } const l = hyp(p.x - x, p.z - z) || 1; p.vx = (p.x - x) / l * 11; p.vz = (p.z - z) / l * 11; for (let i = 0; i < 26; i++) FX.part(p.x, .4, p.z, (rnd() - .5) * 7, 2 + rnd() * 4, (rnd() - .5) * 7, i % 3 ? 0xfff3d2 : 0xe3c587, 3, .9); FX.shake(.35); FX.sound('stun'); G.emit('shell'); continue; }
        caught(d); return; }
      if (g < .55 && d.brain.hot) d.brain.close = 1; else if (d.brain.close && g > 1.3) { d.brain.close = 0; G.score += 50; FX.pop(p.x, p.z, p.len * .6 + .8, 'CLOSE +50', 0x8fe3cf); G.emit('near', d); }
      const b = bodyDist(d, p.x, p.z) - r * .8; if (b < 0) { const n = nearOn(d, p.x, p.z), l = hyp(p.x - n.x, p.z - n.z) || .01; p.x -= (p.x - n.x) / l * b; p.z -= (p.z - n.z) / l * b; } }
  }
}
function people(dt) {
  const p = G.player, { hw, hh } = G.view, t = G.time; spawnT -= dt; for (const d of G.dinos) if (d !== p && d !== rex && (Math.abs(d.x - G.cam.x) > hw + 7 + lenOf(d) || Math.abs(d.z - G.cam.z) > hh + 8 + lenOf(d))) d.gone = true;
  if (spawnT > 0) return; spawnT = .12; let f = 0, e = 0; for (const d of G.dinos) if (d !== p && d !== rex && !d.gone) if (isFood(d)) { if (lenOf(d) > p.len * .22) f++; } else e++;
  const area = clamp(hw * hh / 106, .8, 1.6); if (f < TUNE.prey * area) prey(); if (t > 2 && e < lerp(TUNE.foeMin, TUNE.foeMax, clamp(t / 75, 0, 1)) * area && rnd() < .5) foe();
  if (!rex && t > TUNE.rexAt && rexT <= 0 && !G.ateRex) { rex = add('rex', REXLEN, ...edge(REXLEN)); rex.brain.mode = ''; FX.sound('roar'); G.emit('rexIn', rex); }
  if (rex && (Math.abs(rex.x - p.x) > hw + 9 || Math.abs(rex.z - p.z) > hh + 7)) { const [x, z] = edge(REXLEN); rex.x = x; rex.z = z; rex.head = Math.atan2(p.z - z, p.x - x); rex.brain.mode = ''; rex.brain.tired = .4; }
}
G.step = function (dt, I) {
  G.t += dt; const p = G.player; if (G.state === 'dying') { G.dieT -= dt; dt *= .45; if (G.dieT <= 0) finish(); } if (G.state === 'over') dt *= .45;
  const live = G.state === 'play' || G.state === 'title'; G.chainT -= dt; if (G.chainT <= 0) G.chain = 0;
  if (live) { G.time += dt; G.day = .2 + .49 * min(1, G.time / RUN); steer(p, I, dt); settle(p, dt); }
  for (const d of G.dinos) if (d !== p) { mind(d, dt); settle(d, dt); }
  const L = G.dinos; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a === p || b === p) continue; const dx = b.x - a.x, dz = b.z - a.z, m = (lenOf(a) + lenOf(b)) * .3; if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const l = hyp(dx, dz) || .01; if (l < m) { const w = lenOf(a) / (lenOf(a) + lenOf(b)), q = (m - l) / l * min(1, dt * 6); a.x -= dx * q * (1 - w); a.z -= dz * q * (1 - w); b.x += dx * q * w; b.z += dz * q * w; } }
  if (live) { touch(dt); people(dt); if (G.state !== 'dying' && G.time >= RUN) { if (G.state === 'title') G.newRun(null); else { G.cause = ''; G.killer = null; G.state = 'dying'; G.dieT = 1.3; FX.shake(1); FX.sound('rocks'); FX.sound('roar'); G.emit('meteor'); } } }
  G.dinos = G.dinos.filter(d => !d.gone); FX.threat = live && G.dinos.some(d => d.brain && d.brain.hot) ? .85 : 0;
  const k = 1 - Math.exp(-dt * 6), c = G.cam; if (!G.killer) { c.x += (p.x + p.vx * .16 - c.x) * k; c.z += (p.z + p.vz * .3 - c.z) * k; }
};
function finish() { G.state = 'over'; G.secs = Math.min(RUN, G.time); G.emit('over', { score: G.score, secs: G.secs, cause: G.cause, ateRex: G.ateRex }); }
// play = true for a real run; otherwise the title screen, where the game plays itself
G.newRun = function (play) {
  Object.assign(G, { time: 0, dinos: [], items: [], props: [], score: 0, eaten: 0, chain: 0, chainT: 0, ateRex: false, cause: '', killer: null, state: play ? 'play' : 'title', safe: !play, frenzy: 0 }); rex = null; rexT = 0; stage = 0; spawnT = 0;
  const p = G.player = spawnDino('raptor', 24, 24, { team: 'player' }); Object.assign(p, { len: play ? START : 1.6, show: START, chew: 0, near: false, shell: true }); p.s = p.show / native('raptor'); p.head = 0; G.cam.x = p.x; G.cam.z = p.z; for (let i = 0; i < 9; i++) prey(true); G.emit('newRun', !!play);
};
// the automatic player: nearest easy food, away from big mouths. slop 0 = sharp, 1 = clumsy
G.auto = function (slop = 0) {
  const p = G.player, b = G.autoMem = G.autoMem || {}; let x = 0, z = 0, best = 1e9, t = null; for (const d of G.dinos) { if (d === p) continue; const D = hyp(d.x - p.x, d.z - p.z), g = gap(d, p); if (isFood(d)) { const w = D - lenOf(d) * 1.2 + (d === b.t ? -.8 : 0); if (w < best) { best = w; t = d; } } else { const R = d.brain.hot ? 4.2 : 2.4; if (g < R * (1 - slop * .35)) { const f = (R - g) * (d.brain.hot ? 2.2 : 1.2); x += (p.x - d.x) / D * f; z += (p.z - d.z) / D * f; } } }
  b.t = t; if (t) { const D = hyp(t.x - p.x, t.z - p.z) || 1; x += (t.x - p.x) / D; z += (t.z - p.z) / D; } const l = hyp(x, z) || 1; return { mx: x / l, mz: z / l };
};
}
