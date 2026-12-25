/* dinos-play.js: the five playable dinosaurs: sculpted models, colours, stats, attacks and specials. */
'use strict';
{
const DARK = 0x1d1726, GOLD = 0xffd23f, BONE = 0xfff3d2;
const both = f => [f(1), f(-1)].flat();
// an eye on each side: a bright patch with a dark pupil, unlit so it always reads
const eyes = (x, y, z, r, col, px = .3) => both(s => [E([x, y, z * s], [r, r, r * .7], col, { flat: 1, hard: 1 }), E([x + r * px, y, (z + r * .55) * s], [r * .5, r * .8, r * .5], DARK, { flat: 1, hard: 1 })]);
// a four-legged animal's leg: thick upper part, then a lower part with a round foot and pale toenails
const quadLeg = (up, lo, r, col, toe) => [
  [C([0, .05, 0], [0, -up, 0], r * 1.35, r, col)],
  [C([0, 0, 0], [0, -lo + r * .4, 0], r * .95, r * .9, col), E([.05, -lo, 0], [r * 1.25, r * .55, r * 1.15], col), ...[-1, 0, 1].map(k => E([.05 + r * (k ? .95 : 1.2), -lo - r * .1, k * r * .75], [r * .32, r * .36, r * .3], toe, { raw: 1, hard: 1 }))]];
const same = (c, h) => c[0] === (h >> 16 & 255) && c[1] === (h >> 8 & 255) && c[2] === (h & 255);

// ───────────────────────── raptor: art lives in stubs.js; here it gets its real numbers
addSpecies('raptor', { ...SPECIES.raptor, playable: true, blurb: 'FAST AND SNEAKY. STRIKE AND RUN.', bars: { speed: 5, power: 2, tough: 1, stealth: 5 },
  hp: 30, walk: 3.2, run: 7.4, turn: 11, dmg: 4, sight: 13, hear: 9, mass: .5,
  guide: 'QUICK AND QUIET BUT BREAKS EASILY. CREEP UP FROM BEHIND, LEAP ON, LET GO, RUN.',
  attack: { name: 'CLAW SLASH', kind: 'claw', dmg: 4, cd: .34, reach: 1.4, desc: 'VERY FAST. BEST FROM BEHIND' }, special: { name: 'POUNCE', kind: 'pounce', cd: 4, dmg: 10, range: 6.5, hold: 2.1, desc: 'LEAP ON ITS BACK AND HOLD ON' },
  traits: { stealth: .55, bleed: 2, accel: 15 } });

// ───────────────────────── trike: blue tank with a blazing orange frill and three big horns
const TB = 0x4d68b0, TD = 0x34427a, TP = 0xc6dcff, TF = 0xff7a4d;
const TRIKE_PIV = [[0, 1.14, 0], [.78, .1, 0], [.3, .02, 0], [.3, -.2, 0], [-.86, .04, 0], [-.46, -.1, 0], [-.42, -.1, 0],
  [.55, -.3, .36], [0, -.4, 0], [.55, -.3, -.36], [0, -.4, 0], [-.52, -.24, .38], [0, -.44, 0], [-.52, -.24, -.38], [0, -.44, 0]];
const trikeParts = () => {
  const f = quadLeg(.4, .37, .165, TB, TP), h = quadLeg(.44, .39, .185, TB, TP), frill = [], N = 9;
  // the frill is a fan of flat ribs swept back like a collar, with a pale stud on each tip
  for (let i = 0; i < N; i++) { const a = lerp(-1.95, 1.95, i / (N - 1)), c = Math.cos(a), s = Math.sin(a); const bx = -.2 - .34 * Math.max(0, c); frill.push(C([.02, .12 + c * .12, s * .14], [bx, .2 + c * .6, s * .66], .1, .115, TF, { k: .16 }), E([bx - .05, .2 + c * .73, s * .8], [.075, .075, .075], BONE, { raw: 1, hard: 1 })); }
  return [
    [E([-.1, .03, 0], [.92, .58, .54], TB, { k: .25 }), E([.45, .05, 0], [.55, .5, .46], TB, { k: .25 }), E([0, -.22, 0], [.85, .4, .43], TP, { k: .12 })],
    [C([-.1, 0, 0], [.32, .02, 0], .42, .32, TB)],
    [...frill, E([.2, .06, 0], [.42, .3, .28], TB, { k: .12 }), C([.4, -.02, 0], [.72, -.1, 0], .22, .13, TB, { k: .12 }), C([.74, -.04, 0], [.9, -.24, 0], .12, .06, GOLD, { raw: 1 }),
      ...both(s => [C([.26, .24, .17 * s], [.62, .52, .25 * s], .1, .075, BONE, { raw: 1, hard: 1 }), C([.62, .52, .25 * s], [1.08, .66, .27 * s], .075, .03, BONE, { raw: 1, hard: 1 })]),
      C([.66, .06, 0], [.78, .34, 0], .085, .035, BONE, { raw: 1, hard: 1 }), ...eyes(.36, .1, .25, .07, 0xffe45c)],
    [C([0, 0, 0], [.42, -.1, 0], .13, .07, TP)],
    [C([.05, 0, 0], [-.46, -.1, 0], .4, .25, TB)], [C([0, 0, 0], [-.42, -.1, 0], .25, .14, TB)], [C([0, 0, 0], [-.42, -.04, 0], .14, .045, TB)],
    ...f, ...f, ...h, ...h];
}
const trikePaint = (i, x, y, z, nx, ny, nz, c) => {
  if (same(c, TF)) { const a = Math.atan2(z, y - .15), r = hyp(z, y - .15); if (nx < -.25 && nx < -Math.abs(nz) * .5) return hex(0xa8402f); if (r > .3 && r < .56) { const k = Math.abs((a / .98) % 1); if (k > .28 && k < .72) return hex(GOLD); } return r > .66 ? hex(0xb02a42) : c; }
  if (!same(c, TB)) return c;
  if ((i === 0 || i >= 4 && i <= 6) && ny > .15 && Math.sin(x * 9 + i * 1.7) > .5) return hex(TD);
  if (i >= 7 && i % 2 === 0 && y < -.12) return hex(TD);
  return ny > .86 ? hex(0x7fb2ff) : c;
}
addSpecies('trike', { name: 'TRICERATOPS', gait: 'quad', S: 1, piv: TRIKE_PIV, parts: trikeParts, paint: trikePaint, playable: true, blurb: 'CHARGE! NOTHING STANDS IN FRONT.', bars: { speed: 3, power: 4, tough: 4, stealth: 1 },
  hp: 58, walk: 2.4, run: 5.4, turn: 4.2, dmg: 7, bodyR: .62, half: [-1.3, 1.25], reach: 2, mass: 4, sight: 11, fov: 1.35, hear: 6, diet: 'plant', col: TB, meat: 4, xp: 6, pts: 80, stride: 1.9, armor: .1,
  guide: 'NOT FAST, BUT A FULL CHARGE FLOORS A REX. HIT THE SIDE, OR PUSH IT INTO TROUBLE.',
  attack: { name: 'HORN JAB', kind: 'horn', dmg: 7, cd: .75, reach: 2.6, desc: 'LONG REACH, HARD HIT' }, special: { name: 'CHARGE', kind: 'charge', cd: 6, dmg: 16, speed: 11, dur: 1.05, stun: 1.8, desc: 'RAM IT FROM THE SIDE TO STAGGER' },
  traits: { stealth: 1.35, accel: 8 } });

// ───────────────────────── anky: a wide plum shield covered in gold spikes, with a huge club
const AB = 0xb04a6a, AD = 0x7a3a63, AG = 0xffd98a;
const ANKY_PIV = [[0, .8, 0], [.92, -.02, 0], [.22, -.02, 0], [.12, -.1, 0], [-.95, .02, 0], [-.5, .02, 0], [-.5, .05, 0],
  [.6, -.2, .5], [0, -.27, 0], [.6, -.2, -.5], [0, -.27, 0], [-.6, -.16, .5], [0, -.3, 0], [-.6, -.16, -.5], [0, -.3, 0]];
const ankyParts = () => {
  const f = quadLeg(.27, .27, .165, AD, AG), h = quadLeg(.3, .28, .18, AD, AG), spikes = [], spike = (a, b, r) => C(a, b, r, .03, AG, { raw: 1, hard: 1 });
  // rows of plates on the back, big spikes all along each side
  for (let i = 0; i < 4; i++) { const x = lerp(-.74, .7, i / 3), e = Math.sqrt(1 - (x / 1.25) ** 2); for (const z of [-.24, .24]) spikes.push(spike([x, .4 * e, z * e], [x - .12, .4 * e + .32, z * e * 1.35], .13)); spikes.push(...both(s => spike([x, .05, .66 * e * s], [x - .14, .1, (.66 * e + .36) * s], .13))); }
  const side = r => both(s => spike([-.25, .03, r * s], [-.38, .06, (r + .26) * s], .095));
  return [
    [E([0, 0, 0], [1.12, .46, .74], AB, { k: .2 }), E([.05, -.2, 0], [.98, .32, .6], AG, { k: .1 }), ...spikes],
    [C([-.1, 0, 0], [.25, 0, 0], .33, .27, AB), ...both(s => spike([.05, .1, .26 * s], [-.06, .3, .5 * s], .11))],
    [E([.2, .02, 0], [.36, .24, .31], AB), E([.46, -.05, 0], [.18, .16, .2], 0xe8935e), ...both(s => [spike([.02, .14, .22 * s], [-.22, .32, .42 * s], .11), spike([.04, -.06, .26 * s], [-.12, -.1, .46 * s], .09)]), ...eyes(.32, .1, .25, .06, 0x8fe3cf)],
    [C([0, 0, 0], [.38, -.03, 0], .11, .09, AG)],
    [C([.1, 0, 0], [-.5, .02, 0], .38, .2, AB), ...side(.24)], [C([0, 0, 0], [-.5, .05, 0], .2, .125, AB), ...side(.13)],
    [C([0, 0, 0], [-.42, .06, 0], .125, .11, AB), E([-.56, .08, .17], [.27, .2, .23], AG, { k: .04 }), E([-.56, .08, -.17], [.27, .2, .23], AG, { k: .04 }), E([-.8, .08, 0], [.17, .17, .2], AG, { k: .04 })],
    ...f, ...f, ...h, ...h];
}
const ankyPaint = (i, x, y, z, nx, ny, nz, c) => {
  if (i === 6 && same(c, AG)) return hex(ny < -.1 ? 0xb58a55 : Math.abs(z) < .045 ? 0xc9a868 : AG);
  if (!same(c, AB)) return c;
  if (i === 0 && ny > 0) return hex(Math.abs((x + 5) * 2.63 % 1 - .5) < .17 ? AD : ny > .86 ? 0xff5f9e : AB);
  if (i === 4 || i === 5) return Math.abs((x + 5) * 4 % 1 - .5) < .2 ? hex(AD) : c;
  return ny < -.45 ? hex(AD) : c;
}
addSpecies('anky', { name: 'ANKYLOSAURUS', gait: 'quad', S: .96, piv: ANKY_PIV, parts: ankyParts, paint: ankyPaint, playable: true, blurb: 'SLOW LIVING TANK. SWING THE CLUB.', bars: { speed: 1, power: 5, tough: 5, stealth: 1 },
  hp: 70, walk: 1.9, run: 4.1, turn: 3.6, dmg: 9, bodyR: .72, half: [-1.7, 1], reach: 1.6, mass: 4.5, sight: 9, fov: 1.3, hear: 6, diet: 'plant', col: AB, meat: 4, xp: 7, pts: 90, stride: 2.5, armor: .1,
  guide: 'CANNOT RUN AWAY, SO DO NOT TRY. LET IT COME CLOSE, SLAM, THEN SWING THE CLUB.',
  attack: { name: 'TAIL CLUB', kind: 'club', dmg: 8, cd: 1.1, reach: 2.8, desc: 'HITS ALL AROUND YOU' }, special: { name: 'QUAKE SLAM', kind: 'quake', cd: 8, dmg: 7, r: 4.4, stun: 1.2, desc: 'STUNS EVERYTHING CLOSE BY' },
  traits: { stealth: 1.2, accel: 7 } });

// ───────────────────────── dilo: violet dart-frog colours, twin gold crests, and a frill that snaps open with the jaw
const DV = 0x7a3fc4, DL = 0xb8f04a, DI = 0x3a2d4a, DP = 0xff5f9e, DC = 0xffd23f;
const DILO_PIV = [[0, .98, 0], [.42, .12, 0], [.24, .44, 0], [.06, -.06, 0], [-.32, .03, 0], [-.5, .03, 0], [-.5, .02, 0],
  [-.02, -.05, .13], [.13, -.38, 0], [-.18, -.3, 0], [-.02, -.05, -.13], [.13, -.38, 0], [-.18, -.3, 0], [.4, -.04, 0], [0, -200, 0]];
const diloParts = () => {
  const thigh = [C([0, 0, 0], [.13, -.38, 0], .145, .08, DV)], shin = [C([0, 0, 0], [-.18, -.3, 0], .07, .045, DI)], foot = [C([0, 0, 0], [.05, -.19, 0], .045, .04, DI), C([.03, -.2, 0], [.25, -.21, 0], .05, .035, DL)], frill = [];
  for (let i = 0; i < 9; i++) { const a = lerp(-2.4, 2.4, i / 8), c = Math.cos(a), s = Math.sin(a); frill.push(C([.06, c * .08, s * .08], [-.17, c * .42, s * .46], .05, .075, 0xff7a4d, { k: .1 }), E([-.23, c * .52, s * .56], [.055, .055, .055], DP, { raw: 1, hard: 1 })); }
  return [
    [E([0, 0, 0], [.42, .22, .175], DV), E([.3, .06, 0], [.24, .19, .15], DV), E([.12, -.1, 0], [.36, .14, .13], DL)],
    [C([0, 0, 0], [.24, .44, 0], .125, .085, DV), C([.08, -.03, 0], [.29, .38, 0], .08, .055, DL)],
    [E([.05, .02, 0], [.2, .135, .125], DV), C([.12, .01, 0], [.52, -.04, 0], .1, .062, DV), ...both(s => [E([.14, .245, .085 * s], [.18, .18, .034], DC, { hard: 1 }), C([0, .24, .09 * s], [-.24, .3, .1 * s], .05, .026, DC, { hard: 1 }), C([-.02, -.02, .1 * s], [-.2, -.08, .17 * s], .06, .035, 0xff7a4d)]), ...eyes(.17, .025, .12, .06, 0xffffff)],
    [C([0, 0, 0], [.42, -.04, 0], .05, .04, DL)],
    [C([0, 0, 0], [-.5, .03, 0], .165, .1, DV)], [C([0, 0, 0], [-.5, .02, 0], .1, .06, DV)], [C([0, 0, 0], [-.46, .05, 0], .06, .025, DV)],
    thigh, shin, foot, thigh, shin, foot, both(s => [C([0, 0, .13 * s], [.1, -.17, .17 * s], .05, .035, DV), C([.1, -.17, .17 * s], [.22, -.16, .17 * s], .035, .03, DL)]), frill];
}
const diloPaint = (i, x, y, z, nx, ny, nz, c) => {
  if (i === 14) { const r = hyp(y, z); return hex(r > .42 ? DP : Math.abs(r - .3) < .06 ? DL : same(c, DP) ? DP : r < .16 ? 0xb02a42 : 0xff7a4d); }
  if (i === 2 && same(c, DC)) return nz * z < 0 ? hex(0xff7a4d) : c;
  if (!same(c, DV)) return c;
  if ((i === 0 || i >= 4 && i <= 6) && ny > .05) { const k = Math.sin(x * 15 + i); if (k > .55) return hex(DL); if (k > .1) return hex(DI); }
  if (i === 1 && Math.sin(y * 26) > .55 && nx < .3) return hex(DI);
  return ny > .8 ? hex(0xc77dff) : c;
}
// part 14 is the frill. It waits far below the screen and jumps to the back of the head while the mouth is wide open
const diloTweak = (a) => { const p = DILO_PIV[14], n = a.neck || 0, open = a.jaw > .56 && !(a.roll > .3); p[0] = open ? .42 + .2 * Math.cos(n) - .4 * Math.sin(n) : 0; p[1] = open ? .12 + .2 * Math.sin(n) + .4 * Math.cos(n) : -200; return a; }
addSpecies('dilo', { name: 'DILOPHOSAURUS', S: 1.32, piv: DILO_PIV, parts: diloParts, paint: diloPaint, tweak: diloTweak, playable: true, blurb: 'POISON SPIT. HIT, HIDE AND WAIT.', bars: { speed: 4, power: 3, tough: 2, stealth: 4 },
  hp: 38, walk: 2.9, run: 6.5, turn: 9, dmg: 4, bodyR: .34, half: [-1.2, .9], reach: 1.5, mass: .9, sight: 13, hear: 8, diet: 'meat', col: DV, meat: 2, xp: 4, pts: 60,
  guide: 'ITS SPIT POISONS AND BLINDS. SPIT FROM FAR AWAY, HIDE, AND LET THE POISON WORK.',
  attack: { name: 'SNAP BITE', kind: 'bite', dmg: 4, cd: .48, reach: 1.9, desc: 'QUICK BITE' }, special: { name: 'POISON SPIT', kind: 'spit', cd: 3, dmg: 5, range: 9.5, poison: 9, blind: 3.5, desc: 'POISONS AND BLINDS FROM AFAR' },
  traits: { stealth: .75, accel: 13 } });

// ───────────────────────── ptera: white glider with dark wing tips and a long red crest
const PW = 0xffffff, PM = 0xf6e3b0, PR = 0xe0445a, PD = 0x3a3438;
const PTERA_PIV = [[0, .72, 0], [.34, .06, 0], [.24, .16, 0], [.12, -.05, 0], [-.36, 0, 0], [-.16, 0, 0], [-.12, 0, 0],
  [.16, .08, .12], [.06, 0, .72], [-.02, 0, .72], [.16, .08, -.12], [.06, 0, -.72], [-.02, 0, -.72], [-.24, -.06, .11], [-.24, -.06, -.11]];
const pteraParts = () => {
  // each wing: arm bone in front, thin skin behind it, three joints
  const wing = s => [
    [C([0, 0, 0], [.06, 0, .72 * s], .075, .06, PW), E([-.24, -.01, .3 * s], [.44, .035, .52], PM)],
    [C([0, 0, 0], [-.02, 0, .72 * s], .062, .05, PW), E([-.22, -.01, .3 * s], [.35, .035, .52], PM), E([.1, .02, .02 * s], [.09, .05, .05], PR, { raw: 1 })],
    [C([0, 0, 0], [-.34, 0, .84 * s], .052, .03, PD), E([-.2, -.01, .27 * s], [.2, .034, .42], PM), E([-.28, -.01, .58 * s], [.12, .034, .3], PD)]];
  const leg = [C([0, 0, 0], [.27, -.22, 0], .07, .045, PW), C([.27, -.22, 0], [.46, -.38, 0], .042, .036, PD), C([.44, -.4, 0], [.58, -.3, 0], .05, .035, PR)];
  return [
    [E([0, 0, 0], [.46, .19, .17], PW), E([.2, .02, 0], [.24, .19, .18], PW), E([.02, -.09, 0], [.34, .11, .12], PM)],
    [C([0, 0, 0], [.24, .16, 0], .11, .085, PW)],
    [E([.04, .03, 0], [.17, .125, .11], PW), C([.14, .02, 0], [.78, -.08, 0], .085, .035, GOLD), C([-.02, .1, 0], [-.34, .3, 0], .085, .065, PR, { raw: 1 }), C([-.34, .3, 0], [-.66, .42, 0], .065, .035, PR, { raw: 1 }), ...eyes(.09, .06, .095, .052, 0x5cb8d6)],
    [C([0, 0, 0], [.6, -.06, 0], .05, .03, 0xff7a4d)],
    [C([0, 0, 0], [-.16, 0, 0], .12, .08, PW)], [C([0, 0, 0], [-.12, 0, 0], .075, .055, PW)], [C([0, 0, 0], [-.12, 0, 0], .055, .035, PD)],
    ...wing(1), ...wing(-1), leg, leg];
}
const pteraPaint = (i, x, y, z, nx, ny, nz, c) => {
  if (i === 2 && same(c, GOLD)) return x > .62 ? hex(PD) : c;
  if (i >= 7 && i <= 12 && same(c, PM)) return hex((i - 7) % 3 < 2 && x < ((i - 7) % 3 ? -.47 : -.54) ? 0xff7a4d : PM);
  if (i === 0 && same(c, PW) && ny > .55 && Math.abs(z) < .07) return hex(0xc4bdb4);
  return c;
}
// folded wings mean it is standing: rear up on the back legs. Dead, it lies flat with its wings spread
const pteraTweak = (a) => { const t = clamp((a.tuck || 0) * 1.6 - .8, 0, 1) * (1 - Math.min(1, a.roll || 0)); a.tuck = lerp(a.tuck || 0, 1.45, t); a.flap = lerp((a.flap || 0) % TAU, 0, t); a.pitch = (a.pitch || 0) + t * .32; a.neck = (a.neck || 0) + t * .15; a.skull = (a.skull || 0) - t * .5; const q = a.roll || 0; a.roll = q * .14; a.crouch = (a.crouch || 0) + q * 2.5; a.flap = lerp(a.flap % TAU, .35, q); return a; }
addSpecies('ptera', { name: 'PTERANODON', gait: 'flyer', S: 1, piv: PTERA_PIV, parts: pteraParts, paint: pteraPaint, tweak: pteraTweak, playable: true, blurb: 'SCOUT FROM THE SKY. DROP ROCKS.', bars: { speed: 5, power: 2, tough: 1, stealth: 3 },
  hp: 26, walk: 1.7, run: 7.4, turn: 6, dmg: 3, bodyR: .34, half: [-.6, .9], reach: 1.3, mass: .4, sight: 18, fov: 1.5, hear: 7, diet: 'meat', col: PW, meat: 1, xp: 3, pts: 50, stride: 3,
  guide: 'SEES FAR FROM THE AIR. DROP A ROCK, DIVE, LAND TO GET A NEW ROCK. SLOW ON FOOT.',
  attack: { name: 'BEAK PECK', kind: 'peck', dmg: 3, cd: .5, reach: 1.6, desc: 'IN THE AIR: DROP ROCK OR DIVE' }, special: { name: 'TAKE OFF', kind: 'dive', cd: 3, dmg: 9, rockDmg: 14, stun: 2, desc: 'FLY UNTIL TIRED. AGAIN TO LAND' },
  traits: { stealth: .85, accel: 10, air: 12 } });
}
