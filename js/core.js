/* core.js: shared maths, splat buffers, sculpting, rigs and the rules of the game.
   Pure logic: no document, no window, no gl. Runs in Node for tests. See CONTRACT.md. */
'use strict';
const TAU = Math.PI * 2, PITCH = 35 * Math.PI / 180, CP = Math.cos(PITCH), SP = Math.sin(PITCH);
const PPU = 18;     // art pixels per world unit
const H = 0.055;    // splat spacing: just under one art pixel
const CHK = 8;      // ground is built in 8 x 8 unit chunks, on demand
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const hyp = Math.hypot, wrapA = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)];
function hash2(x, y) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
// smooth value noise 0..1; `size` is the feature size in world units
function noise(x, z, size, seed = 0) {
  x /= size; z /= size; const xi = Math.floor(x), zi = Math.floor(z); let fx = x - xi, fz = z - zi; fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
  const a = xi + seed * 9973; return lerp(lerp(hash2(a, zi), hash2(a + 1, zi), fx), lerp(hash2(a, zi + 1), hash2(a + 1, zi + 1), fx), fz);
}
const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const SUN = (() => { const v = [-.52, .74, .43], l = hyp(...v); return v.map(a => a / l); })();

// ───────────────────────── splat buffers: 20 bytes each
class Buf {
  constructor(n = 4096) { this.n = 0; this.grow(n); }
  grow(c) { const b = new ArrayBuffer(c * 20), u = new Uint8Array(b); if (this.u) u.set(this.u); this.cap = c; this.b = b; this.u = u; this.f = new Float32Array(b); this.i = new Int8Array(b); }
  // normal (0,0,0) means "flat": unlit and never dithered
  put(x, y, z, nx, ny, nz, c, aux = 0, part = 0) {
    if (this.n >= this.cap) this.grow(this.cap * 2);
    const k = this.n * 5, q = this.n * 20; this.n++;
    this.f[k] = x; this.f[k + 1] = y; this.f[k + 2] = z;
    this.u[q + 12] = clamp(c[0], 0, 255); this.u[q + 13] = clamp(c[1], 0, 255); this.u[q + 14] = clamp(c[2], 0, 255); this.u[q + 15] = aux;
    this.i[q + 16] = nx * 127; this.i[q + 17] = ny * 127; this.i[q + 18] = nz * 127; this.i[q + 19] = part;
  }
  bytes() { return this.u.subarray(0, this.n * 20); }
}

// ───────────────────────── signed-distance parts, sampled once into splats
const C = (a, b, ra, rb, col, o) => ({ t: 0, a, b, ra, rb, col: hex(col), ...o });
const E = (c, r, col, o) => ({ t: 1, c, r, col: hex(col), ...o });
function dist(s, x, y, z) {
  if (s.t === 0) {
    const bx = s.b[0] - s.a[0], by = s.b[1] - s.a[1], bz = s.b[2] - s.a[2], px = x - s.a[0], py = y - s.a[1], pz = z - s.a[2];
    const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1), 0, 1);
    const u = px - bx * t, v = py - by * t, w = pz - bz * t; return Math.sqrt(u * u + v * v + w * w) - lerp(s.ra, s.rb, t);
  }
  const px = x - s.c[0], py = y - s.c[1], pz = z - s.c[2], [a, b, c] = s.r;
  const u = px / a, v = py / b, w = pz / c, k0 = Math.sqrt(u * u + v * v + w * w), k1 = Math.sqrt(u * u / a / a + v * v / b / b + w * w / c / c);
  return k1 < 1e-6 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1;
}
function field(ss, x, y, z) {
  let d = 1e9;
  for (const s of ss) { const e = dist(s, x, y, z), k = s.hard ? 0 : (s.k || 0.05); if (k && d < 1e8) { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } else d = Math.min(d, e); }
  return d;
}
function sculpt(parts, paint, h) {
  const out = new Buf();
  parts.forEach((ss, pi) => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const s of ss) for (let i = 0; i < 3; i++) {
      if (s.t) { lo[i] = Math.min(lo[i], s.c[i] - s.r[i]); hi[i] = Math.max(hi[i], s.c[i] + s.r[i]); }
      else { lo[i] = Math.min(lo[i], s.a[i] - s.ra, s.b[i] - s.rb); hi[i] = Math.max(hi[i], s.a[i] + s.ra, s.b[i] + s.rb); }
    }
    for (let x = lo[0] - h; x <= hi[0] + h; x += h) for (let y = lo[1] - h; y <= hi[1] + h; y += h) for (let z = lo[2] - h; z <= hi[2] + h; z += h) {
      const d = field(ss, x, y, z); if (Math.abs(d) > h * 0.62) { const n = Math.floor(Math.abs(d) * .45 / h) - 1; for (let i = 0; i < n; i++) z += h; continue; }
      const e = 0.004; let nx = field(ss, x + e, y, z) - field(ss, x - e, y, z), ny = field(ss, x, y + e, z) - field(ss, x, y - e, z), nz = field(ss, x, y, z + e) - field(ss, x, y, z - e);
      const l = hyp(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const qx = x - nx * d, qy = y - ny * d, qz = z - nz * d;
      let best = ss[0], bd = 1e9; for (const s of ss) { const v = dist(s, qx, qy, qz) - (s.flat || s.hard ? 0.012 : 0); if (v < bd) { bd = v; best = s; } }
      const col = paint && !best.raw && !best.flat ? paint(pi, qx, qy, qz, nx, ny, nz, best.col) : best.col;
      if (best.flat) out.put(qx, qy, qz, 0, 0, 0, col, 0, pi); else out.put(qx, qy, qz, nx, ny, nz, col, 0, pi);
    }
  });
  return out;
}

// ───────────────────────── rigs: 15 parts for every creature
// biped and flyer: 0 body 1 neck 2 head 3 jaw 4-6 tail 7-9 left leg/wing 10-12 right leg/wing 13,14 arms/legs
// quad: 0 body 1 neck 2 head 3 jaw 4-6 tail, then upper+lower: 7,8 front left 9,10 front right 11,12 hind left 13,14 hind right
const PARENTS = { biped: [-1, 0, 1, 2, 0, 4, 5, 0, 7, 8, 0, 10, 11, 0, 0], flyer: [-1, 0, 1, 2, 0, 4, 5, 0, 7, 8, 0, 10, 11, 0, 0], quad: [-1, 0, 1, 2, 0, 4, 5, 0, 7, 0, 9, 0, 11, 0, 13] };
const mats = new Float32Array(15 * 16);
function setPart(i, par, px, py, pz, ry, rz, s, rx = 0) { // M = parent * T * Ry * Rz * Rx * scale
  const cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
  const L = [cy * cz * s, sz * s, -sy * cz * s, 0, -cy * sz * s, cz * s, sy * sz * s, 0, sy * s, 0, cy * s, 0, px, py, pz, 1], o = i * 16;
  if (rx) { const c = Math.cos(rx), q = Math.sin(rx); for (let j = 0; j < 3; j++) { const u = L[4 + j], v = L[8 + j]; L[4 + j] = u * c + v * q; L[8 + j] = v * c - u * q; } }
  if (par < 0) { mats.set(L, o); return; }
  const q = par * 16; for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) mats[o + c * 4 + r] = mats[q + r] * L[c * 4] + mats[q + 4 + r] * L[c * 4 + 1] + mats[q + 8 + r] * L[c * 4 + 2] + mats[q + 12 + r] * L[c * 4 + 3];
}
// fills `mats` from a species and an animation record (see CONTRACT.md, "anim")
function poseDino(def, a, headAngle, y, scale) {
  if (def.tweak) a = def.tweak({ ...a }) || a;
  const { ph = 0, run = 0, pitch = 0, neck = 0, skull = 0, jaw = 0, bend = 0, tuck = 0, roll = 0, tail = 0, crouch = 0, flap = 0 } = a, big = def.big, gait = def.gait, piv = def.piv, par = PARENTS[gait], S = def.S * scale;
  const A = lerp(0, big ? .55 : .85, run) * (gait === 'quad' ? .8 : 1), bob = Math.abs(Math.cos(ph)) * run * (big ? .12 : .07) * (gait === 'flyer' ? 0 : 1);
  for (let i = 0; i < 15; i++) {
    const p = piv[i] || [0, 0, 0]; let ry = 0, rz = 0, rx = 0;
    if (i === 0) { setPart(0, -1, 0, (p[1] * (1 - Math.abs(roll) * .42 - crouch * .28) + bob) * S + y, 0, -headAngle, pitch + Math.sin(ph * 2) * .035 * run, S, roll * 1.45); continue; }
    if (i === 1) { rz = neck - Math.sin(ph * 2) * .06 * run; ry = -bend * .35; }
    else if (i === 2) { rz = skull; ry = -bend * .35; }
    else if (i === 3) rz = -jaw;
    else if (i <= 6) { ry = Math.sin(ph - i * .7) * (.1 + .1 * run) + bend * .3 + tail * .8; rz = Math.sin(ph * 2 - i) * .04 * run - pitch * .3; }
    else if (gait === 'quad') { const k = (i - 7) % 2, leg = (i - 7) >> 1, f = ph + (leg === 1 || leg === 2 ? Math.PI : 0), th = Math.sin(f) * A; rz = k === 0 ? th - pitch + crouch * .5 : -Math.max(0, Math.cos(f)) * A * 1.1 - crouch * .9; }
    else if (gait === 'flyer' && i <= 12) { const side = i < 10 ? -1 : 1, k = (i - 7) % 3; rx = side * (Math.sin(flap - k * .7) * [.55, .35, .3][k] + .08) * (1 - tuck); ry = side * tuck * [-.9, 1.6, -1.4][k]; }
    else if (gait === 'flyer') rz = -.9 - run * .4;
    else if (i <= 12) {
      const f = i < 10 ? ph : ph + Math.PI, k = (i - 7) % 3, th = Math.sin(f) * A, sh = -Math.max(0, Math.cos(f)) * A * 1.25;
      rz = k === 0 ? th - pitch : k === 1 ? sh : -(th + sh) * .75; if (crouch) rz += [.55, -1.0, .45][k] * crouch; if (tuck) rz = [.7, -1.1, .5][k] * tuck + rz * (1 - tuck);
    } else rz = Math.sin(ph * 2 + i) * .25 * run - .1 - tuck * .8;
    setPart(i, par[i], p[0], p[1], p[2], ry, rz, i === 2 ? a.big || 1 : 1, rx); // a.big: young ones have big heads
  }
}

// ───────────────────────── registries
const SPECIES = {};  // key -> definition, see CONTRACT.md
const MODELS = {};   // key -> { parts: () => prims[][], paint, S, flap }
function addSpecies(key, def) { SPECIES[key] = { key, name: key.toUpperCase(), gait: 'biped', S: 1, hp: 10, walk: 2, run: 5, turn: 2, dmg: 1, bodyR: .5, half: [-1, 1], reach: 1, mass: 1, sight: 10, fov: 1.2, hear: 6, diet: 'plant', active: 'day', meat: 2, xp: 2, pts: 20, col: 0xffffff, shadow: null, ...def }; }
function addModel(key, m) { MODELS[key] = { S: 1, paint: null, ...m }; }

// ───────────────────────── effects: the renderer and sound fill these in; in Node they do nothing
const FX = { part() {}, splat() {}, pop() {}, shake() {}, sound() {}, ring() {} };

// ───────────────────────── the game record and its rules
const GAME = {
  state: 'title', t: 0, time: 0, day: .3, dayLen: 200, dinos: [], items: [], props: [], player: null, species: 'raptor', score: 0, rexKills: 0, kills: {}, sounds: [], tip: '', tipT: 0, tipCol: 0xfff3d2, bot: false, slow: 1, nextId: 1, handlers: {}, cam: { x: 0, z: 0 },
  on(ev, fn) { (this.handlers[ev] = this.handlers[ev] || []).push(fn); },
  emit(ev, data) { for (const f of this.handlers[ev] || []) f(data); },
  tell(text, secs = 3, col = 0xfff3d2) { this.tip = text; this.tipT = secs; this.tipCol = col; },
  get night() { return this.day > .72 || this.day < .04; },
  // a noise other dinos can hear this moment; r = how far it carries
  noise(x, z, r, src) { this.sounds.push({ x, z, r, src, t: .25 }); }
};
function spawnDino(sp, x, z, o = {}) {
  const def = SPECIES[sp]; if (!def) throw new Error('unknown species ' + sp);
  const s = o.s || 1, d = { id: GAME.nextId++, sp, def, x, z, y: 0, head: rnd() * TAU, speed: 0, vx: 0, vz: 0, s, hp: Math.round(def.hp * (o.hpMul || 1)), max: Math.round(def.hp * (o.hpMul || 1)), team: 'wild', st: 'idle', t: 0, tint: null, ghost: false, hidden: false,
    stunT: 0, slowT: 0, slowF: 1, trapT: 0, poisonT: 0, flash: 0, hitT: 0, dead: false, deadT: 0, meat: def.meat, gone: false, brain: {}, home: { x, z, r: o.r || 14 }, name: '',
    anim: { ph: rnd() * 6, run: 0, pitch: 0, neck: 0, skull: 0, jaw: 0, bend: 0, tuck: 0, roll: 0, tail: 0, crouch: 0, flap: rnd() * 6 }, goal: { pitch: 0, neck: 0, skull: 0, jaw: 0, tuck: 0, roll: 0, tail: 0, crouch: 0 }, ...o };
  GAME.dinos.push(d); return d;
}
const canAct = d => !d.dead && d.stunT <= 0 && d.trapT <= 0;
const distTo = (a, b) => hyp(a.x - b.x, a.z - b.z);
// distance from a point to a dino's skin (0 or less = touching); the body is a line from tail to head with a radius
function bodyDist(d, x, z) { const c = Math.cos(d.head), q = Math.sin(d.head), dx = x - d.x, dz = z - d.z, t = clamp(dx * c + dz * q, d.def.half[0] * d.s, d.def.half[1] * d.s); return hyp(dx - c * t, dz - q * t) - d.def.bodyR * d.s; }
// the closest point on a dino's body line (tail to head) to x,z
const nearOn = (d, x, z, f = 1) => { const c = Math.cos(d.head), q = Math.sin(d.head), t = clamp((x - d.x) * c + (z - d.z) * q, d.def.half[0] * d.s * f, d.def.half[1] * d.s * f); return { x: d.x + c * t, z: d.z + q * t }; };
const mouth = d => ({ x: d.x + Math.cos(d.head) * d.def.reach * d.s, z: d.z + Math.sin(d.head) * d.def.reach * d.s });
// how much a hit is multiplied by: helpless targets take triple
const weakMul = d => d.stunT > 0 || d.trapT > 0 ? 3 : 1;
// the one way anything loses health. o: { src, kind: 'claw'|'bite'|'horn'|'club'|'spit'|'trap'|'poison'|'fall', mul }
function hurt(d, dmg, o = {}) {
  if (d.dead || d.gone || d.hitT > 0 && o.kind !== 'poison' || d.invT > 0) return 0;
  const weak = weakMul(d), n = Math.max(1, Math.round(dmg * (o.kind === 'poison' ? 1 : weak) * (o.mul || 1) * (1 - (d.armor ?? d.def.armor ?? 0)))); d.hp -= n; d.flash = .09; if (o.kind !== 'poison') d.hitT = .12;
  FX.splat(d.x, d.def.bodyR * d.s * 1.6, d.z, weak > 1 ? 0xffe45c : 0xe0445a, weak > 1 ? 22 : 9); FX.pop(d.x, d.z, d.def.bodyR * d.s * 4 + .6, weak > 1 ? n + '!' : '' + n, d === GAME.player ? 0xff5f9e : weak > 1 ? 0xffe45c : 0xffffff);
  GAME.emit('hurt', { d, n, weak, ...o }); if (d.hp <= 0) kill(d, o); return n;
}
function kill(d, o = {}) {
  if (d.dead) return; d.hp = 0; d.dead = true; d.deadT = 0; d.speed = 0; d.stunT = d.trapT = 0; if (o.kind !== 'gulp') { FX.shake(d.def.mass > 3 ? .6 : .2); FX.sound('die', d.x, d.z); }
  GAME.kills[d.sp] = (GAME.kills[d.sp] || 0) + 1; GAME.emit('kill', { d, ...o });
}
function stun(d, secs, why = '') { if (d.dead || d.young || d.stunT > 0) return; d.stunT = secs; d.speed = 0; FX.pop(d.x, d.z, d.def.bodyR * d.s * 5, why || 'STUNNED', 0xffe45c); FX.sound('stun', d.x, d.z); GAME.emit('stun', { d, secs, why }); }
function slowDown(d, secs, f) { d.slowT = Math.max(d.slowT, secs); d.slowF = f; }
// push a dino out of rocks and trees, off deep water and back inside the world. Returns the solid it touched, or null
function collide(d) {
  const flying = d.y > 1.2, r = d.def.bodyR * d.s * .85; let hit = null;
  if (!flying) for (const s of WORLD.solidsNear(d.x, d.z, r + 3)) { const dx = d.x - s.x, dz = d.z - s.z, l = hyp(dx, dz) || .001, m = r + s.r; if (l < m) { d.x += dx / l * (m - l); d.z += dz / l * (m - l); hit = hit || { s, nx: dx / l, nz: dz / l }; } }
  if (!flying) { // deep water and raised rock are off limits: slide along the edge, or go back to the last good spot
    const no = (x, z) => WORLD.height && WORLD.height(x, z) > .8 ? 'cliff' : !d.def.swims && WORLD.terrain(x, z).kind === 'deep' ? 'water' : null, k = no(d.x, d.z);
    if (!k) { d.okX = d.x; d.okZ = d.z; } else if (d.okX !== undefined) { if (!no(d.x, d.okZ)) d.z = d.okZ; else if (!no(d.okX, d.z)) d.x = d.okX; else { d.x = d.okX; d.z = d.okZ; } d.okX = d.x; d.okZ = d.z; hit = hit || { s: { kind: k }, nx: 0, nz: 0 }; }
  }
  const m = 3, S = WORLD.size; d.x = clamp(d.x, m, S - m); d.z = clamp(d.z, m, S - m); return hit;
}
// walk an AI dino toward a direction at a speed; handles turning, ground slowness and collisions. Returns what collide() returned
function moveDino(d, dirx, dirz, speed, dt, turnMul = 1) {
  if (!canAct(d)) { d.speed = 0; return null; }
  const l = hyp(dirx, dirz); if (l > .01) { const da = wrapA(Math.atan2(dirz, dirx) - d.head), k = d.def.turn * turnMul * dt; d.head = wrapA(d.head + clamp(da, -k, k)); d.anim.bend = lerp(d.anim.bend, clamp(da, -.8, .8), .06); if (Math.abs(da) > 1.4) speed *= .45; } else speed = 0;
  const T = WORLD.terrain(d.x, d.z), f = (d.y > 1.2 ? 1 : T.slow) * (d.slowT > 0 ? d.slowF : 1); d.speed = lerp(d.speed, speed * f, 1 - Math.exp(-dt * 4)); d.vx = Math.cos(d.head) * d.speed; d.vz = Math.sin(d.head) * d.speed; d.x += d.vx * dt; d.z += d.vz * dt; return collide(d);
}
// timers and animation easing, run for every dino each step after its brain
function settle(d, dt) {
  for (const k of ['stunT', 'slowT', 'trapT', 'flash', 'hitT', 'invT']) if (d[k] > 0) d[k] -= dt;
  if (d.poisonT > 0) { const a = Math.floor(d.poisonT); d.poisonT -= dt; if (Math.floor(d.poisonT) !== a) hurt(d, 1, { kind: 'poison', src: d.poisonBy }); }
  const a = d.anim, g = d.goal, v = d.speed, k = 1 - Math.exp(-dt * 13), top = Math.max(3, d.def.run);
  if (d.dead) { d.deadT += dt; a.roll = Math.pow(clamp(d.deadT / .55, 0, 1), 2); a.jaw = lerp(a.jaw, .4, .1); a.run = 0; a.crouch = a.pitch = 0; d.y = Math.max(0, d.y - dt * 6); return; }
  a.run = lerp(a.run, clamp(v / top * 1.25, 0, 1.15), .15); const p0 = a.ph; a.ph += dt * (v * (d.def.stride || 2.4 / Math.max(.6, d.def.S * d.s * (d.def.big ? 2.4 : 1.2))) + (d.st === 'sleep' ? .25 : .7)); a.flap += dt * (5 + v * .4);
  for (const q in g) a[q] = lerp(a[q], g[q], k); if (d.stunT > 0) { a.pitch = Math.sin(GAME.t * 9) * .07; a.neck = lerp(a.neck, -.45, .1); }
  if (Math.floor(p0 / Math.PI) !== Math.floor(a.ph / Math.PI) && v > 1.2 && d.y < .5) { FX.step && FX.step(d); }
}
// game.js holds the rules of this game
var WORLD, AI, TRAPS, PLAYER, UI, SURVIVE;
