/* stubs.js: small stand-ins so every file can be built and tested before the others exist.
   Loaded right after core.js; the real files replace these. Raptor and rex art comes from Small Raptor. */
'use strict';
{
const RAPTOR_PIV = [[0, .80, 0], [.40, .10, 0], [.16, .36, 0], [.04, -.05, 0], [-.28, .03, 0], [-.42, .03, 0], [-.42, .02, 0],
  [-.02, -.04, .13], [.12, -.30, 0], [-.16, -.24, 0], [-.02, -.04, -.13], [.12, -.30, 0], [-.16, -.24, 0], [.34, -.04, .14], [.34, -.04, -.14]];

const REX_PIV = [[0, 2.35, 0], [1.4, .3, 0], [.6, .72, 0], [.1, -.2, 0], [-.85, .05, 0], [-1.15, .1, 0], [-1.1, .05, 0],
  [-.1, -.15, .42], [.4, -.95, 0], [-.5, -.75, 0], [-.1, -.15, -.42], [.4, -.95, 0], [-.5, -.75, 0], [1.25, -.25, .42], [1.25, -.25, -.42]];
const TEAL = 0x2fa6a0, CORAL = 0xff7a4d, CREAM = 0xf6e3b0, DARK = 0x1d1726;
function raptorParts() {
  const thigh = [C([0, 0, 0], [.12, -.30, 0], .135, .075, TEAL)], shin = [C([0, 0, 0], [-.16, -.24, 0], .065, .04, 0x24777d)];
  const foot = [C([0, 0, 0], [.04, -.16, 0], .04, .035, 0x24777d), C([.03, -.17, 0], [.22, -.18, 0], .045, .03, 0x2a4a5a)];
  const arm = s => [C([0, 0, 0], [.08, -.15, .04 * s], .055, .035, TEAL), E([0, -.13, .07 * s], [.15, .07, .03], CORAL)];
  return [
    [E([0, 0, 0], [.36, .215, .18], TEAL), E([.27, .05, 0], [.22, .18, .15], TEAL), E([.12, -.09, 0], [.31, .14, .135], CREAM)],
    [C([0, 0, 0], [.16, .36, 0], .125, .09, TEAL), C([.07, -.03, 0], [.21, .3, 0], .085, .06, CREAM)],
    [E([.05, .02, 0], [.17, .115, .105], TEAL), C([.1, .01, 0], [.36, -.03, 0], .085, .05, TEAL),
      C([-.03, .1, 0], [-.17, .22, 0], .055, .025, CORAL), C([-.09, .04, 0], [-.24, .11, 0], .05, .02, CORAL),
      E([.1, .065, .095], [.045, .045, .03], 0xffe45c, { flat: 1, hard: 1 }), E([.1, .065, -.095], [.045, .045, .03], 0xffe45c, { flat: 1, hard: 1 }),
      E([.125, .065, .118], [.02, .035, .02], DARK, { flat: 1, hard: 1 }), E([.125, .065, -.118], [.02, .035, .02], DARK, { flat: 1, hard: 1 })],
    [C([0, 0, 0], [.28, -.02, 0], .05, .035, CREAM)],
    [C([0, 0, 0], [-.42, .03, 0], .155, .095, TEAL)], [C([0, 0, 0], [-.42, .02, 0], .095, .055, TEAL)],
    [C([0, 0, 0], [-.3, .02, 0], .055, .03, TEAL), E([-.3, .02, 0], [.19, .035, .12], CORAL)],
    thigh, shin, foot, thigh, shin, foot, arm(1), arm(-1)];
}
function raptorPaint(i, x, y, z, nx, ny, nz, c) {
  if (c[0] !== 0x2f) return c;
  if ((i === 0 || i >= 4 && i <= 6) && ny > .1 && Math.sin(x * 21 + Math.abs(z) * 7) > .45) return hex(0x1b5c74);
  if (ny > .75) return hex(0x43c4b0);
  return c;
}
const HIDE = 0x8a4436, HIDE2 = 0x5a2c3a, BELLY = 0xc99a6b, TOOTH = 0xfff3d2;
function rexParts() {
  const thigh = [C([0, 0, 0], [.4, -.95, 0], .52, .3, HIDE)], shin = [C([0, 0, 0], [-.5, -.75, 0], .27, .16, HIDE)];
  const toe = z => [C([.12, -.38, 0], [.56, -.42, z], .15, .1, HIDE), E([.68, -.44, z * 1.15], [.13, .07, .07], TOOTH, { raw: 1 })];
  const foot = [C([0, 0, 0], [.12, -.35, 0], .17, .16, HIDE), ...toe(-.3), ...toe(0), ...toe(.3)];
  const arm = s => [C([0, 0, 0], [.16, -.28, .05 * s], .12, .08, HIDE), C([.16, -.28, .05 * s], [.38, -.3, .05 * s], .07, .05, HIDE2)];
  const top = [], bot = [];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const t = i / 5; top.push(E([lerp(.45, 1.38, t), -.24, s * lerp(.29, .16, t)], [.05, .13, .045], TOOTH, { flat: 1, hard: 1 }));
    if (i < 5) bot.push(E([lerp(.4, 1.1, t), .13, s * lerp(.2, .12, t)], [.045, .1, .04], TOOTH, { flat: 1, hard: 1 }));
  }
  return [
    [E([0, 0, 0], [1.1, .76, .62], HIDE, { k: .3 }), E([.8, .06, 0], [.88, .64, .54], HIDE, { k: .3 }), E([.55, -.32, 0], [1.05, .45, .44], BELLY, { k: .15 })],
    [C([0, 0, 0], [.6, .7, 0], .54, .42, HIDE), C([.2, -.2, 0], [.75, .45, 0], .36, .3, BELLY)],
    [E([.1, .1, 0], [.52, .44, .38], HIDE, { k: .2 }), C([.35, .06, 0], [1.28, 0, 0], .34, .235, HIDE, { k: .2 }),
      E([.38, .4, .2], [.2, .1, .1], HIDE2, { raw: 1 }), E([.38, .4, -.2], [.2, .1, .1], HIDE2, { raw: 1 }),
      E([.42, .24, .33], [.1, .085, .07], 0xffd23f, { flat: 1, hard: 1 }), E([.42, .24, -.33], [.1, .085, .07], 0xffd23f, { flat: 1, hard: 1 }),
      E([.46, .24, .39], [.035, .08, .04], DARK, { flat: 1, hard: 1 }), E([.46, .24, -.39], [.035, .08, .04], DARK, { flat: 1, hard: 1 }), ...top],
    [C([0, 0, 0], [1.12, -.06, 0], .23, .16, HIDE), E([.6, .1, 0], [.55, .1, .15], 0xb02a42, { raw: 1 }), ...bot],
    [C([0, 0, 0], [-1.15, .1, 0], .6, .38, HIDE)], [C([0, 0, 0], [-1.1, .05, 0], .38, .22, HIDE)], [C([0, 0, 0], [-1.05, 0, 0], .22, .07, HIDE)],
    thigh, shin, foot, thigh, shin, foot, arm(1), arm(-1)];
}
function rexPaint(i, x, y, z, nx, ny, nz, c) {
  if (c[0] === 0xc9) return c;
  const w = Math.sin(x * 6.5 + Math.sin(z * 5) * .8 + i * 1.3);
  if (ny > .05 && w > .35) return hex(HIDE2);
  if (ny > .8) return hex(0xa95a40);
  return ny < -.5 && i < 7 ? hex(BELLY) : c;
}
// bugs: part 0 body, 1 and 2 wings
function bug(body, spots, wing, long) {
  const L = long ? .34 : .21, W = long ? .085 : .165, legs = [];
  if (!long) for (const s of [-1, 1]) for (const x of [-.11, .02, .14]) legs.push(C([x, -.02, s * .1], [x * 1.3, -.13, s * .25], .022, .018, DARK, { flat: 1 }));
  const parts = [[E([-.02, .02, 0], [L, long ? .08 : .15, W], body, { flat: 1 }), E([L * .9, .02, 0], [.09, .08, .09], DARK, { flat: 1 }), ...legs]];
  if (spots) for (const [x, z] of [[-.08, .08], [.07, .08], [-.08, -.08], [.07, -.08]]) parts[0].push(E([x, .15, z], [.045, .05, .045], spots, { flat: 1, hard: 1 }));
  if (wing) for (const s of [1, -1]) parts.push([E([-.03, 0, s * .22], [.1, .02, .21], wing, { flat: 1 }), ...(long ? [E([.12, 0, s * .22], [.08, .02, .22], wing, { flat: 1 })] : [])]);
  return parts;
}
const KINDS = {
  beetle: { pts: 10, col: 0xc77dff, model: () => bug(0xc77dff, 0x7a3fc4, 0, 0) },
  cricket: { pts: 20, col: 0xffffff, model: () => bug(0xffffff, 0xc9d7e8, 0, 1) },
  zap: { pts: 30, col: 0xffe45c, pow: 'SPEED', tip: 'FIREFLY: RUN FASTER', fly: 1, model: () => bug(0xffe45c, 0, 0xffffff, 0) },
  ghost: { pts: 30, col: 0x7fb2ff, pow: 'GHOST', tip: 'DRAGONFLY: REX CANNOT SEE YOU', fly: 1, model: () => bug(0x7fb2ff, 0, 0xffffff, 1) },
  gas: { pts: 30, col: 0xff7a4d, pow: 'STINK', tip: 'BOMBARDIER: STUN REX WITH STINK', model: () => bug(0xff7a4d, 0x1d1726, 0, 0) },
  meat: { pts: 60, col: 0xe0445a, pow: 'MEAT', tip: 'REX STEAK: ONE HEART BACK', still: 1, model: () => [[E([.05, .1, 0], [.24, .19, .18], 0xe0445a, { flat: 1 }), E([.12, .2, .04], [.13, .1, .12], 0xff7a4d, { flat: 1 }), C([-.12, .08, 0], [-.36, .02, 0], .055, .05, 0xfff3d2, { flat: 1 }), E([-.38, .05, .05], [.07, .07, .06], 0xfff3d2, { flat: 1 }), E([-.38, 0, -.05], [.07, .07, .06], 0xfff3d2, { flat: 1 })]] },
  heart: { pts: 30, col: 0xff5f9e, pow: 'HEART', tip: 'LADYBUG: ONE HEART BACK', model: () => bug(0xff5f9e, 0xffffff, 0, 0) }
};
addSpecies('raptor', { name: 'VELOCIRAPTOR', S: 1.3, piv: RAPTOR_PIV, parts: raptorParts, paint: raptorPaint, diet: 'meat', hp: 30, walk: 3, run: 6.8, turn: 9, dmg: 2, bodyR: .3, half: [-.9, .8], reach: .95, mass: .5, sight: 12, col: 0x2fa6a0, meat: 1 });
addSpecies('rex', { name: 'TYRANNOSAURUS', big: 1, S: .9, piv: REX_PIV, parts: rexParts, paint: rexPaint, diet: 'meat', hp: 90, walk: 2, run: 6, turn: 1.9, dmg: 10, bodyR: .8, half: [-2.4, 2.2], reach: 2.5, mass: 9, sight: 13, fov: 1.05, hear: 7, col: 0x8a4436, meat: 6, xp: 14, pts: 300 });
for (const k in KINDS) addModel(k, { parts: KINDS[k].model, S: 1.2, lift: .17, flap: !!KINDS[k].fly });
}
WORLD = {
  size: 240, start: { x: 120, z: 120 }, landmarks: [], spawns: [{ id: 'r1', sp: 'rex', x: 132, z: 116, r: 16 }, { id: 'r2', sp: 'rex', x: 100, z: 132, r: 16 }], rocks: Array.from({ length: 500 }, (_, i) => ({ x: hash2(i, 1) * 240, z: hash2(i, 2) * 240, r: .5 + hash2(i, 3) * .7, kind: 'rock' })).filter(r => hyp(r.x - 120, r.z - 120) > 5),
  terrain: () => ({ biome: 'plain', kind: 'land', cover: 0, slow: 1 }), biomeAt: () => ({ id: 'plain', name: 'TEST FIELD' }), mapColor: (x, z) => noise(x, z, 12, 1) > .5 ? 0x7d9a45 : 0xb58a55,
  solidsNear(x, z, r) { return this.rocks.filter(s => hyp(s.x - x, s.z - z) < r + s.r); }, init() {}, step() {},
  buildChunk(ci, cj, g, p) { const x0 = ci * CHK, z0 = cj * CHK, dx = 1 / PPU, nz = Math.round(CHK * PPU * SP); for (let j = 0; j < nz; j++) for (let i = 0; i < CHK * PPU; i++) { const x = x0 + (i + .5) * dx, z = z0 + (j + .5) * CHK / nz; g.put(x, 0, z, 0, 1, 0, noise(x, z, 6, 1) + noise(x, z, .4, 2) * .3 > .65 ? hex(0x7d9a45) : hex(0xb58a55)); } for (const s of this.rocks) if (Math.floor(s.x / CHK) === ci && Math.floor(s.z / CHK) === cj) for (let i = 0; i < 1500; i++) { const y = i / 1500, q = Math.sqrt(1 - y * y), a = i * 2.39996; p.put(s.x + Math.cos(a) * q * s.r, y * s.r * .8, s.z + Math.sin(a) * q * s.r, Math.cos(a) * q, y, Math.sin(a) * q, hex(0x9c9490)); } }
};
AI = { init() {}, step(d, dt) { d.t -= dt; if (d.t <= 0) { d.t = 2 + rnd() * 4; d.brain.a = Math.atan2(d.home.z - d.z, d.home.x - d.x) + (rnd() - .5) * 3; } moveDino(d, Math.cos(d.brain.a), Math.sin(d.brain.a), d.def.walk, dt); } };
TRAPS = { list: [], stock: {}, kinds: {}, selected: null, init() {}, reset() {}, step() {}, place() { return false; }, cycle() {} };
PLAYER = { init(p) { p.head = 0; }, step(p, inp, dt) { const sp = p.def.run; p.vx = lerp(p.vx, inp.mx * sp, .2); p.vz = lerp(p.vz, inp.mz * sp, .2); p.x += p.vx * dt; p.z += p.vz * dt; collide(p); p.speed = hyp(p.vx, p.vz); if (p.speed > .4) p.head = wrapA(p.head + wrapA(Math.atan2(p.vz, p.vx) - p.head) * .25); p.cd = (p.cd || 0) - dt; if (inp.attack && p.cd <= 0) { p.cd = .4; for (const d of GAME.dinos) if (d !== p && bodyDist(d, p.x, p.z) < 1.4) { hurt(d, p.def.dmg, { src: p, kind: 'claw' }); break; } } }, bot() { return null; } };
UI = { init() {}, draw() { drawPops(); if (GAME.state === 'title') text('DINO WORLD', W / 2, 30, 0xfff3d2, 4, .5); if (GAME.player) bar(7, 7, 60, GAME.player.hp / GAME.player.max, 0xe0445a); }, key(code) { if (GAME.state === 'title' && code === 'Space') { GAME.newRun('raptor'); return true; } return false; }, pointer() { return false; }, step() {} };
