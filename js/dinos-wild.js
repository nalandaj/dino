/* dinos-wild.js: the wild dinosaurs. rex, rexking, spino, para, galli, stego, bronto and compy: sculpts, skins and stats. */
'use strict';
{
const INK = 0x1d1726, BONE = 0xfff3d2, IVORY = 0xe3c587, flat = { flat: 1, hard: 1 }, raw = { raw: 1 }, rawHard = { raw: 1, hard: 1 };
const each = (n, f) => Array.from({ length: n }, (_, i) => f(n > 1 ? i / (n - 1) : 0, i)).flat(), both = f => [...f(1), ...f(-1)];
// an eye on both sides of the head: iris, then a pupil just outside it
const eyes = (x, y, z, r, iris, slit = 1) => both(s => [E([x, y, z * s], [r, r * .9, r * .7], iris, flat), E([x + r * .35, y, (z + r * .55) * s], [r * (slit ? .36 : .55), r * .85, r * .45], INK, flat)]);
const same = (c, h) => c[0] === (h >> 16 & 255) && c[1] === (h >> 8 & 255) && c[2] === (h & 255);
// skin painter: only the main hide colour is painted; belly below, light on top, and `mark` returns true for dark or an own colour
const skin = (hide, o) => {
  const dark = hex(o.dark), top = hex(o.top), belly = hex(o.belly), nTop = o.nTop || .8, nBelly = o.nBelly || -.5;
  return (i, x, y, z, nx, ny, nz, c) => { if (!same(c, hide)) return c; const m = o.mark(i, x, y, z, ny); if (m) return m === true ? dark : m; if (ny > nTop) return top; return ny < nBelly && i < (o.legsFrom || 7) ? belly : c; };
};
const teeth = (n, x0, x1, y, z0, z1, h, w = .05) => both(s => each(n, t => [E([lerp(x0, x1, t), y, s * lerp(z0, z1, t)], [w, h * (t > .6 ? .85 : 1), w * .9], BONE, flat)]));

// ───────────────────────── big meat eaters share one skeleton: heavy hind legs, tiny arms, tail as a counterweight
const bigLegs = (col, claw, f = 1) => {
  const thigh = [C([0, 0, 0], [.4, -.95, 0], .54 * f, .3 * f, col), E([-.05, -.2, 0], [.5 * f, .56, .36 * f], col, { k: .2 })], shin = [C([0, 0, 0], [-.5, -.75, 0], .28 * f, .17 * f, col)];
  const toe = z => [C([.12, -.36, 0], [.58, -.41, z], .16, .115, col), E([.72, -.43, z * 1.15], [.15, .085, .08], claw, raw)];
  const foot = [C([0, 0, 0], [.12, -.35, 0], .18, .17, col), ...toe(-.32), ...toe(0), ...toe(.32), C([.05, -.36, 0], [-.22, -.42, 0], .1, .07, col)];
  return [thigh, shin, foot, thigh, shin, foot];
};
const REX_PIV = [[0, 2.35, 0], [1.3, .3, 0], [.62, .7, 0], [.1, -.22, 0], [-.85, .05, 0], [-1, .08, 0], [-.9, .04, 0], [-.1, -.15, .42], [.4, -.95, 0], [-.5, -.75, 0], [-.1, -.15, -.42], [.4, -.95, 0], [-.5, -.75, 0], [1.2, -.3, .44], [1.2, -.3, -.44]];
// o: colours; king adds the crown, spine blades and glowing scars
const rexBody = o => () => {
  const { hide, dark, belly, claw, eye, king } = o, spine = (x0, x1, y0, y1, n, h) => each(n, t => { const x = lerp(x0, x1, t), y = lerp(y0, y1, t); return king ? [C([x, y - .1, 0], [x - .22, y + h * (1 + .35 * Math.sin(t * Math.PI)), 0], .085, .02, claw, rawHard)] : [E([x, y, 0], [.12, h * .42, .07], dark, raw)]; });
  const arm = s => [C([0, 0, 0], [.18, -.3, .05 * s], .14, .09, hide), C([.18, -.3, .05 * s], [.4, -.32, .05 * s], .08, .06, hide), E([.48, -.34, .1 * s], [.09, .05, .045], claw, raw), E([.48, -.36, 0], [.09, .05, .045], claw, raw)];
  const crown = king ? [...both(s => [C([-.02, .42, .2 * s], [-.3, 1.2, .36 * s], .13, .03, claw, rawHard), C([-.3, .2, .3 * s], [-.95, .5, .62 * s], .12, .03, claw, rawHard)]), C([-.22, .4, 0], [-.72, 1.25, 0], .14, .03, claw, rawHard), C([1, .2, 0], [1.08, .58, 0], .13, .03, claw, rawHard),
    ...each(5, t => [E([lerp(.36, .74, t), lerp(.46, -.02, t), .34 + .06 * Math.sin(t * 3)], [.045, .08, .07], 0xff5a1f, flat)])] : [];
  const gash = king ? each(3, (t, i) => each(6, u => [E([lerp(.36, 1.12, t) - u * .3, .36 - u * .5, .5 + .08 * Math.sin(u * 3.1)], [.035, .075, .09], u > .3 && u < .7 && i === 1 ? 0xffd23f : 0xff5a1f, flat)])) : [];
  return [
    [E([0, 0, 0], [1.08, .78, .62], hide, { k: .3 }), E([.8, .06, 0], [.86, .68, .57], hide, { k: .3 }), E([.55, -.34, 0], [1.02, .46, .46], belly, { k: .15 }), ...spine(-.7, 1.2, .74, .72, king ? 5 : 7, king ? .56 : .42), ...gash],
    [C([0, 0, 0], [.6, .68, 0], .58, .46, hide), C([.22, -.2, 0], [.78, .42, 0], .38, .32, belly), ...spine(-.12, .3, .56, 1, king ? 2 : 3, king ? .5 : .3)],
    [E([.1, .1, 0], [.56, .48, .43], hide, { k: .2 }), C([.35, .05, 0], [1.26, -.01, 0], .37, .27, hide, { k: .2 }), E([.02, -.14, 0], [.34, .3, .41], hide, { k: .15 }),
      ...both(s => [C([.2, .42, .24 * s], [.62, .36, .22 * s], .1, .075, dark, raw), E([1.42, .15, .12 * s], [.05, .045, .05], INK, flat)]), ...eyes(.44, .24, .36, .115, eye), ...teeth(6, .48, 1.42, -.25, .32, .17, .15, .055), ...crown],
    [C([0, 0, 0], [1.12, -.06, 0], .25, .18, hide), C([.05, -.12, 0], [1, -.14, 0], .18, .12, belly), E([.6, .1, 0], [.55, .1, .16], 0xb02a42, raw), ...teeth(5, .42, 1.12, .14, .21, .13, .1)],
    [C([0, 0, 0], [-1, .08, 0], .62, .42, hide), ...spine(-.15, -.9, .58, .5, king ? 3 : 4, king ? .44 : .26)], [C([0, 0, 0], [-.9, .04, 0], .42, .26, hide), ...spine(-.15, -.8, .4, .28, king ? 2 : 3, king ? .34 : .2)], [C([0, 0, 0], [-.85, .02, 0], .26, .08, hide)],
    ...bigLegs(hide, claw), arm(1), arm(-1)];
};
const HIDE = 0x8a4436, KING = 0x4e2e78;
const tiger = (i, x, y, z, ny) => ny > -.1 && Math.sin(x * 6.2 + Math.sin(z * 5) * .8 + i * 1.3) > (i > 6 ? .55 : .38 - ny * .15);
addSpecies('rex', { name: 'TYRANNOSAURUS', big: 1, S: .74, piv: REX_PIV, parts: rexBody({ hide: HIDE, dark: 0x5a2c3a, belly: 0xc99a6b, claw: BONE, eye: 0xffd23f }), paint: skin(HIDE, { dark: 0x5a2c3a, top: 0xa95a40, belly: 0xc99a6b, mark: tiger }),
  diet: 'meat', hp: 90, walk: 2, run: 6, turn: 1.9, dmg: 10, bodyR: .66, half: [-1.85, 1.9], reach: 2.25, mass: 9, sight: 13, fov: 1.05, hear: 7, col: HIDE, meat: 6, xp: 14, pts: 300 });
const ember = hex(0xff5a1f), kingTiger = (i, x, y, z, ny) => { const w = Math.sin(x * 5.4 + Math.sin(z * 6 + y * 3) + i * 1.7); return w > .985 && ny > -.4 && i < 7 ? ember : w > .25 && ny > -.2; };
addSpecies('rexking', { name: 'KING REX', big: 1, boss: true, S: 1, piv: REX_PIV, parts: rexBody({ hide: KING, dark: 0x2b2238, belly: 0x7a3a63, claw: BONE, eye: 0xff5a1f, king: 1 }), paint: skin(KING, { dark: 0x2b2238, top: 0x7a3fc4, belly: 0x7a3a63, nTop: .72, mark: kingTiger }),
  diet: 'meat', hp: 260, walk: 2.1, run: 6.2, turn: 1.7, dmg: 16, bodyR: .88, half: [-2.5, 2.55], reach: 3.05, mass: 16, armor: .15, sight: 15, fov: 1.15, hear: 9, col: 0x7a3fc4, meat: 12, xp: 60, pts: 1500 });

// ───────────────────────── spino: low and long, crocodile jaws, tall sail, strong arms
const SPI = 0x34427a, SAIL = 0xb02a42;
const sailH = x => 1.55 * Math.pow(Math.max(0, Math.sin(clamp((x + 1.15) / 2.45, 0, 1) * Math.PI)), .6);
const spinoParts = () => {
  const sail = each(12, t => { const x = lerp(-.98, 1.15, t), h = sailH(x); return [E([x, .5 + h * .42, 0], [.21, .32 + h * .58, .075], SAIL, { k: .03 })]; });
  const arm = s => [C([0, 0, 0], [.1, -.48, .08 * s], .19, .12, SPI), C([.1, -.48, .08 * s], [.44, -.72, .1 * s], .12, .09, SPI), ...[-.09, .03, .15].map(q => C([.46, -.74, (.1 + q) * s], [.68, -.88, (.1 + q * 1.4) * s], .06, .025, BONE, raw))];
  return [
    [E([0, 0, 0], [1.2, .64, .55], SPI, { k: .3 }), E([.85, .05, 0], [.8, .56, .5], SPI, { k: .3 }), E([.45, -.28, 0], [1.1, .4, .42], 0xc6dcff, { k: .15 }), ...sail],
    [C([0, 0, 0], [.72, .46, 0], .48, .32, SPI), C([.2, -.18, 0], [.82, .24, 0], .3, .23, 0xc6dcff)],
    [E([.05, .06, 0], [.42, .34, .3], SPI, { k: .15 }), C([.25, .02, 0], [1.5, -.1, 0], .27, .15, SPI, { k: .15 }), E([1.55, -.1, 0], [.2, .17, .2], SPI, { k: .1 }), E([.42, .36, 0], [.24, .16, .05], SAIL, { hard: 1 }), ...both(s => [E([1.6, .04, .12 * s], [.045, .04, .045], INK, flat)]),
      ...eyes(.3, .2, .25, .1, 0xffe45c), ...teeth(8, .45, 1.62, -.26, .22, .16, .13, .045)],
    [C([0, 0, 0], [1.42, -.02, 0], .18, .12, SPI), C([.05, -.09, 0], [1.3, -.08, 0], .13, .09, 0xc6dcff), E([.7, .08, 0], [.6, .07, .11], 0xe0445a, raw), ...teeth(6, .45, 1.45, .12, .15, .11, .09, .04)],
    [C([0, 0, 0], [-1.05, .02, 0], .54, .38, SPI), ...each(4, t => [E([lerp(-.1, -.95, t), lerp(.56, .42, t), 0], [.18, .24 - t * .06, .05], SAIL, { hard: 1 })])], [C([0, 0, 0], [-1, .02, 0], .38, .24, SPI), E([-.6, .22, 0], [.5, .26, .055], SAIL, { hard: 1 })],
    [C([0, 0, 0], [-1, .02, 0], .24, .07, SPI), E([-.45, .1, 0], [.62, .3, .055], SAIL, { hard: 1 })],
    ...bigLegs(SPI, BONE, .84), arm(1), arm(-1)];
};
const spiSkin = skin(SPI, { dark: 0x1d1726, top: 0x4d68b0, belly: 0xc6dcff, nTop: .72, mark: (i, x, y, z, ny) => ny > -.15 && Math.sin(x * 7.5 + i + Math.abs(z) * 3) > .62 }), RIB = hex(0x5a2c3a), GOLD = hex(0xffd23f), FLAME = hex(0xff7a4d);
const spinoPaint = (i, x, y, z, nx, ny, nz, c) => { if (!same(c, SAIL)) return spiSkin(i, x, y, z, nx, ny, nz, c); if (i) return Math.sin(x * 16) > .5 ? RIB : c; const f = (y - .5) / (.3 + sailH(x)); return f > .86 ? GOLD : Math.sin(x * 17) > .6 ? RIB : f > .5 && f < .72 ? FLAME : c; };
addSpecies('spino', { name: 'SPINOSAURUS', big: 1, swims: true, S: .74, piv: [[0, 2.15, 0], [1.35, .2, 0], [.75, .46, 0], [.08, -.18, 0], [-1, .05, 0], [-1.05, .02, 0], [-1, .02, 0], [-.15, -.1, .38], [.4, -.87, 0], [-.5, -.7, 0], [-.15, -.1, -.38], [.4, -.87, 0], [-.5, -.7, 0], [1.12, -.24, .4], [1.12, -.24, -.4]],
  parts: spinoParts, paint: spinoPaint, diet: 'meat', hp: 120, walk: 1.9, run: 5.6, turn: 1.8, dmg: 12, bodyR: .62, half: [-2.2, 2.1], reach: 2.5, mass: 8, sight: 11, fov: 1.1, hear: 9, col: SPI, meat: 7, xp: 18, pts: 400 });

// ───────────────────────── plant eaters on four legs. leg(): upper and lower part, `u` and `l` long
const leg = (col, nail, u, l, r0, r1, r2, bx = 0) => [[C([0, 0, 0], [bx, -u, 0], r0, r1, col)], [C([0, 0, 0], [-bx, -l + r2 * .6, 0], r1, r2, col), E([-bx + r2 * .3, -l + r2 * .55, 0], [r2 * 1.35, r2 * .75, r2 * 1.2], col), ...[-1, 0, 1].map(q => E([-bx + r2 * (1.45 - Math.abs(q) * .2), -l + r2 * .35, q * r2 * .75], [r2 * .35, r2 * .36, r2 * .32], nail, raw))]];
const PARA = 0xe8935e, CREST = 0x4d68b0, PBEL = 0xfff3d2;
const paraParts = () => {
  const f = leg(PARA, INK, .5, .5, .16, .1, .1, -.05), b = leg(PARA, INK, .62, .64, .3, .15, .13, .14);
  return [
    [E([-.05, 0, 0], [.78, .5, .4], PARA, { k: .2 }), E([.45, -.06, 0], [.5, .38, .32], PARA, { k: .2 }), E([.1, -.2, 0], [.74, .36, .34], PBEL, { k: .1 }), ...each(6, t => [E([lerp(-.6, .6, t), .5 - .22 * t * t, 0], [.12, .1, .045], CREST, rawHard)])],
    [C([0, 0, 0], [.32, .36, 0], .28, .2, PARA), C([.32, .36, 0], [.5, .62, 0], .2, .16, PARA), C([.1, -.1, 0], [.5, .42, 0], .18, .12, PBEL)],
    [E([.06, .03, 0], [.24, .2, .165], PARA), C([.15, -.01, 0], [.5, -.09, 0], .14, .1, PARA), E([.56, -.11, 0], [.16, .07, .16], IVORY, raw), C([.08, .16, 0], [-.42, .5, 0], .13, .12, CREST), C([-.42, .5, 0], [-.86, .6, 0], .12, .085, CREST), E([-.12, .16, 0], [.26, .14, .04], 0xb02a42, rawHard), ...eyes(.14, .09, .14, .07, 0xffe45c, 0)],
    [C([0, 0, 0], [.4, -.05, 0], .08, .06, PBEL)],
    [C([0, 0, 0], [-.62, .02, 0], .36, .24, PARA)], [C([0, 0, 0], [-.6, .02, 0], .24, .15, PARA)], [C([0, 0, 0], [-.62, .06, 0], .15, .05, PARA)], ...f, ...f, ...b, ...b];
};
const paraSkin = skin(PARA, { dark: 0xa8402f, top: 0xffb06b, belly: PBEL, nTop: .75, mark: (i, x, y, z, ny) => (i === 0 || i > 3 && i < 7) && ny > .15 && Math.sin(x * 11 + i * 2) > .35 }), CBAND = hex(0x7fb2ff), CTIP = hex(0xb02a42);
addSpecies('para', { name: 'PARASAUROLOPHUS', S: 1, piv: [[0, 1.4, 0], [.72, .1, 0], [.5, .64, 0], [.08, -.12, 0], [-.6, .02, 0], [-.6, .02, 0], [-.58, .02, 0], [.5, -.4, .24], [-.05, -.5, 0], [.5, -.4, -.24], [-.05, -.5, 0], [-.3, -.14, .26], [.14, -.62, 0], [-.3, -.14, -.26], [.14, -.62, 0]],
  gait: 'quad', parts: paraParts, paint: (i, x, y, z, nx, ny, nz, c) => i === 2 && same(c, CREST) ? (x < -.72 ? CTIP : Math.sin(x * 14) > .3 ? CBAND : c) : paraSkin(i, x, y, z, nx, ny, nz, c),
  hp: 40, walk: 1.7, run: 6.1, turn: 3, dmg: 4, bodyR: .48, half: [-1.3, 1.25], reach: 1.8, mass: 3.5, sight: 12, fov: 2.2, hear: 10, col: PARA, meat: 4, xp: 5, pts: 60 });

// ───────────────────────── stego: arched back, two rows of plates, spiked tail
const STE = 0x7a3a63, PLATE = 0xff7a4d;
// a plate is three thin leaves stacked into a kite: [x, base y, height, half width], left and right in turn
const plates = l => l.flatMap(([x, y, h, w], i) => { const s = i & 1 ? 1 : -1; return [[.34, .42, 1], [.62, .36, .68], [.88, .28, .32]].map(([u, v, q], j) => E([x - j * w * .12, y + h * u, (.1 + j * .01) * s], [w * q, h * v, .052], PLATE, { hard: 1 })); });
const stegoParts = () => {
  const f = leg(STE, IVORY, .36, .4, .2, .15, .15, .02), b = leg(STE, IVORY, .52, .52, .32, .18, .17, .08);
  return [
    [E([-.12, .06, 0], [.92, .62, .5], STE, { k: .3 }), E([.55, -.16, 0], [.55, .4, .38], STE, { k: .3 }), E([.05, -.26, 0], [.8, .36, .4], 0xffb3c7, { k: .12 }), ...plates([[.82, .06, .42, .16], [.48, .26, .64, .22], [.06, .46, .84, .27], [-.4, .5, .9, .28], [-.8, .32, .72, .22]])],
    [C([0, 0, 0], [.38, -.02, 0], .25, .16, STE), ...plates([[.16, .12, .3, .13]])],
    [E([.08, .02, 0], [.2, .15, .14], STE), C([.12, 0, 0], [.4, -.06, 0], .12, .085, STE), E([.46, -.08, 0], [.09, .07, .08], IVORY, raw), ...eyes(.16, .06, .115, .06, 0xffe45c, 0)],
    [C([0, 0, 0], [.32, -.03, 0], .07, .05, 0xffb3c7)],
    [C([0, 0, 0], [-.6, -.06, 0], .4, .26, STE), ...plates([[-.34, .18, .56, .2]])], [C([0, 0, 0], [-.55, .02, 0], .26, .17, STE), ...plates([[-.16, .12, .4, .15], [-.46, .08, .26, .1]])],
    [C([0, 0, 0], [-.6, .1, 0], .17, .09, STE), ...both(s => [C([-.3, .1, .06 * s], [-.52, .34, .5 * s], .075, .02, BONE, rawHard), C([-.52, .12, .05 * s], [-.86, .34, .4 * s], .075, .02, BONE, rawHard)])], ...f, ...f, ...b, ...b];
};
const steSkin = skin(STE, { dark: 0x3b2433, top: 0xb04a6a, belly: 0xffb3c7, nTop: .7, mark: (i, x, y, z, ny) => i < 7 && ny > -.35 && noise(x * 1 + 9 + i * 3, y + z * 1.7 + 9, .24, 5) > .66 }), PTOP = hex(0xffe45c), PRIB = hex(0xa8402f), PFAR = hex(0xb02a42);
addSpecies('stego', { name: 'STEGOSAURUS', S: 1.12, gait: 'quad', piv: [[0, 1.22, 0], [.98, -.24, 0], [.4, -.03, 0], [.08, -.1, 0], [-.82, .02, 0], [-.6, -.05, 0], [-.55, .02, 0], [.56, -.42, .28], [.02, -.36, 0], [.56, -.42, -.28], [.02, -.36, 0], [-.42, -.16, .32], [.08, -.52, 0], [-.42, -.16, -.32], [.08, -.52, 0]],
  parts: stegoParts, paint: (i, x, y, z, nx, ny, nz, c) => same(c, PLATE) ? (Math.abs(nz) < .5 ? (ny > -.1 ? PTOP : PRIB) : z < 0 ? PFAR : c) : steSkin(i, x, y, z, nx, ny, nz, c),
  hp: 85, walk: 1.3, run: 3.6, turn: 2.3, dmg: 11, armor: .15, bodyR: .62, half: [-1.7, 1.25], reach: 1.95, mass: 7, sight: 8, fov: 1.7, hear: 7, col: STE, meat: 6, xp: 9, pts: 120 });

// ───────────────────────── bronto: the walking hill
const BRO = 0x2b6f9e, BBEL = 0xc6dcff;
const brontoParts = () => {
  const f = leg(BRO, BONE, .52, .5, .23, .17, .165, .02), b = leg(BRO, BONE, .55, .52, .3, .19, .175, .05), sp = (x, y, h) => E([x, y, 0], [.065, h, .03], 0xffb06b, rawHard);
  return [
    [E([-.08, .04, 0], [.92, .6, .56], BRO, { k: .3 }), E([.5, .08, 0], [.52, .5, .44], BRO, { k: .3 }), E([.05, -.2, 0], [.86, .46, .48], BBEL, { k: .12 }), ...each(6, t => [sp(lerp(-.76, .66, t), .06 + .6 * Math.sqrt(1 - Math.pow(lerp(-.67, .6, t), 2)), .11)])],
    [C([0, 0, 0], [.5, .3, 0], .4, .27, BRO, { k: .15 }), C([.5, .3, 0], [1, .74, 0], .27, .19, BRO, { k: .1 }), C([1, .74, 0], [1.5, 1.06, 0], .19, .15, BRO, { k: .1 }), C([.12, -.12, 0], [.62, .22, 0], .3, .2, BBEL), C([.62, .22, 0], [1.44, .97, 0], .19, .11, BBEL), ...each(6, t => [sp(lerp(.06, 1.36, t), t < .35 ? lerp(.4, .56, t / .35) : lerp(.58, 1.17, (t - .35) / .65), .075)])],
    [E([.08, .03, 0], [.2, .165, .15], BRO), C([.14, 0, 0], [.38, -.05, 0], .13, .115, BRO), E([.12, .17, 0], [.1, .06, .08], BRO), ...both(s => [E([.44, .02, .07 * s], [.025, .025, .025], INK, flat)]), ...eyes(.15, .07, .13, .05, 0xffe45c, 0)],
    [C([0, 0, 0], [.34, -.03, 0], .075, .065, BBEL)],
    [C([0, 0, 0], [-.75, -.06, 0], .42, .26, BRO), ...each(3, t => [sp(-.12 - t * .5, .38 - t * .14, .08)])], [C([0, 0, 0], [-.7, -.04, 0], .26, .15, BRO)], [C([0, 0, 0], [-.8, .1, 0], .15, .035, BRO)], ...f, ...f, ...b, ...b];
};
const PALE = hex(0x5cb8d6);
addSpecies('bronto', { name: 'BRONTOSAURUS', big: 1, S: 2, gait: 'quad', piv: [[0, 1.32, 0], [.72, .2, 0], [1.5, 1.08, 0], [.08, -.1, 0], [-.78, .02, 0], [-.75, -.06, 0], [-.7, -.04, 0], [.5, -.3, .3], [.02, -.52, 0], [.5, -.3, -.3], [.02, -.52, 0], [-.5, -.25, .32], [.05, -.55, 0], [-.5, -.25, -.32], [.05, -.55, 0]],
  parts: brontoParts, paint: skin(BRO, { dark: 0x34427a, top: 0x5cb8d6, belly: BBEL, nTop: .82, mark: (i, x, y, z, ny) => { if (i > 6) return i < 15 && y < -.1 && Math.sin(y * 22) > .75; const n = noise(x + i * 5 + 20, y * .8 + z + 20, .26, 8); return n > .66 && ny > -.4 ? true : n < .2 && ny > 0 ? PALE : 0; } }),
  tweak: a => { const w = Math.sin(a.ph * .6); a.neck = (a.neck || 0) + w * .05; a.skull = (a.skull || 0) - w * .04 - a.neck * .55; return a; }, // the long neck sways and the head stays level
  stride: .95, hp: 260, walk: 1.15, run: 2.9, turn: .8, dmg: 18, bodyR: 1.25, half: [-2.9, 2.1], reach: 5.2, mass: 30, sight: 14, fov: 2, hear: 8, col: BRO, meat: 16, xp: 40, pts: 600 });

// ───────────────────────── galli: pink ostrich runner with feather arms and a tail fan
const GAL = 0xff5f9e, WING = 0x3a2d4a;
const galliParts = () => {
  const thigh = [C([0, 0, 0], [.16, -.36, 0], .17, .085, GAL)], shin = [C([0, 0, 0], [-.22, -.46, 0], .07, .05, 0xffb06b)], foot = [C([0, 0, 0], [.08, -.24, 0], .05, .045, 0xffb06b), ...[-.1, 0, .1].map(z => C([.08, -.25, 0], [.28, -.27, z], .045, .035, 0xffb06b))];
  const arm = s => [C([0, 0, 0], [-.02, -.2, .05 * s], .07, .05, GAL), E([-.18, -.12, .07 * s], [.3, .15, .045], WING), E([-.36, -.16, .07 * s], [.2, .09, .035], 0xfff3d2, raw)];
  return [
    [E([0, 0, 0], [.46, .27, .23], GAL, { k: .15 }), E([.26, .05, 0], [.26, .22, .18], GAL, { k: .15 }), E([.1, -.12, 0], [.36, .17, .17], 0xfff3d2, { k: .06 })],
    [C([0, 0, 0], [.16, .3, 0], .135, .085, GAL), C([.16, .3, 0], [.22, .72, 0], .08, .065, 0xfff3d2)],
    [E([.05, .03, 0], [.14, .1, .095], GAL), C([.12, .01, 0], [.34, -.03, 0], .06, .035, 0xffd23f, raw), C([-.02, .1, 0], [-.18, .17, 0], .05, .02, WING), ...eyes(.08, .05, .085, .05, 0xffffff, 0)],
    [C([0, 0, 0], [.24, -.02, 0], .035, .025, 0xffd23f, raw)],
    [C([0, 0, 0], [-.4, .05, 0], .18, .1, GAL)], [C([0, 0, 0], [-.36, .04, 0], .1, .06, GAL)], [C([0, 0, 0], [-.2, .02, 0], .06, .04, GAL), E([-.28, .03, 0], [.26, .045, .17], WING), E([-.46, .03, 0], [.13, .04, .13], 0xfff3d2, raw)],
    thigh, shin, foot, thigh, shin, foot, arm(1), arm(-1)];
};
addSpecies('galli', { name: 'GALLIMIMUS', S: 1.15, piv: [[0, 1.12, 0], [.4, .1, 0], [.23, .74, 0], [.08, -.05, 0], [-.36, .04, 0], [-.4, .05, 0], [-.36, .04, 0], [-.02, -.05, .13], [.16, -.36, 0], [-.22, -.46, 0], [-.02, -.05, -.13], [.16, -.36, 0], [-.22, -.46, 0], [.26, .02, .19], [.26, .02, -.19]],
  parts: galliParts, paint: skin(GAL, { dark: 0xb04a6a, top: 0xffb3c7, belly: PBEL, nTop: .72, mark: (i, x, y, z, ny) => (i === 0 || i > 3) && ny > -.2 && Math.sin(x * 20 + Math.abs(z) * 9) > .6 }),
  tweak: a => { const r = a.run || 0; a.neck = (a.neck || 0) + Math.sin(a.ph * 2) * .1 * r - r * .22; a.skull = (a.skull || 0) + r * .2; return a; }, // head pumps like a running bird
  hp: 14, walk: 2.4, run: 8.2, turn: 6, dmg: 1, bodyR: .32, half: [-.95, .8], reach: 1.05, mass: .8, sight: 15, fov: 2.3, hear: 10, col: GAL, meat: 2, xp: 3, pts: 40 });

// ───────────────────────── compy: a handful of lime green trouble. Chunky on purpose: it is only 18 pixels long
const COM = 0xb8f04a;
const compyParts = () => {
  const thigh = [C([0, 0, 0], [.1, -.28, 0], .16, .1, COM)], shin = [C([0, 0, 0], [-.12, -.22, 0], .09, .07, 0x4f9a35)], foot = [C([0, 0, 0], [.02, -.12, 0], .07, .07, 0x4f9a35), C([.02, -.14, 0], [.2, -.15, 0], .075, .06, 0x4f9a35)], arm = [C([0, 0, 0], [.1, -.14, 0], .06, .05, 0x4f9a35)];
  return [[E([0, 0, 0], [.4, .23, .2], COM), E([.1, -.1, 0], [.32, .15, .15], BONE)], [C([0, 0, 0], [.2, .32, 0], .14, .11, COM)], [E([.06, .03, 0], [.2, .15, .15], COM), C([.12, 0, 0], [.36, -.03, 0], .1, .06, COM), ...both(s => [E([.12, .07, .13 * s], [.07, .08, .06], 0xff5a1f, flat)])], [C([0, 0, 0], [.26, -.02, 0], .055, .04, BONE)],
    [C([0, 0, 0], [-.4, .05, 0], .17, .11, COM)], [C([0, 0, 0], [-.36, .04, 0], .11, .08, COM)], [C([0, 0, 0], [-.34, .06, 0], .08, .05, COM)], thigh, shin, foot, thigh, shin, foot, arm, arm];
};
addSpecies('compy', { name: 'COMPSOGNATHUS', S: .4, piv: [[0, .76, 0], [.32, .1, 0], [.2, .34, 0], [.05, -.08, 0], [-.3, .04, 0], [-.4, .05, 0], [-.36, .04, 0], [0, -.05, .14], [.1, -.28, 0], [-.12, -.22, 0], [0, -.05, -.14], [.1, -.28, 0], [-.12, -.22, 0], [.32, -.06, .13], [.32, -.06, -.13]],
  parts: compyParts, paint: skin(COM, { dark: 0x3a2d4a, top: 0xb8f04a, belly: BONE, mark: (i, x, y, z, ny) => (i === 0 || i > 3) && i < 7 && ny > .25 && Math.sin(x * 13 + i) > .1 }),
  diet: 'meat', stride: 6, hp: 4, walk: 2.2, run: 5.8, turn: 11, dmg: 1, bodyR: .15, half: [-.3, .28], reach: .42, mass: .1, sight: 9, fov: 1.8, hear: 8, col: COM, meat: 1, xp: 1, pts: 10 });
}

// field guide notes
Object.entries({
  rex: 'ROAMS A HOME RANGE, SLEEPS AT NOON AND LATE AT NIGHT. DO NOT FIGHT HIM AWAKE. TRAP HIM, THEN STRIKE.',
  rexking: 'RULES THE DEN IN THE FAR HILLS. ONE TRAP IS NOT ENOUGH. CHAIN THREE OR MORE AND HIT BETWEEN THEM.',
  spino: 'GUARDS SWAMP WATER AND SWIMS. STAY ON DRY LAND AND HE LOSES INTEREST.',
  para: 'GRAZES IN HERDS. SCARE THEM TOWARD A REX AND THE STAMPEDE WILL KNOCK HIM DOWN.',
  galli: 'FASTEST RUNNER ALIVE. CREEP UP THROUGH TALL PLANTS OR IT IS GONE.',
  stego: 'CALM UNTIL TOUCHED. ITS TAIL SPIKES CAN KILL A REX, SO LEAD ONE TO IT.',
  bronto: 'A WALKING HILL. HARMLESS IF YOU KEEP CLEAR OF ITS FEET.',
  compy: 'TINY THIEVES THAT STRIP A CARCASS. EASY FOOD IF YOU CAN CATCH ONE.'
}).forEach(([k, t]) => { if (SPECIES[k]) SPECIES[k].guide = SPECIES[k].guide || t; });
