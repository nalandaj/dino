/* land.js: one patch of meadow that repeats for ever. The ground is a picture, the plants are splats. No page access: runs in the worker and in Node. */
'use strict';
const TX = 864, TZ = 496, PERX = TX / PPU, PERZ = TZ / (SP * PPU), CELLS = 6; // picture size in art pixels, and the same patch in world units
const LAND = {
  // noise that joins up with itself at the edges; n = cells across the patch
  noise(u, v, n, seed) { const x = u * n, z = v * n, xi = Math.floor(x), zi = Math.floor(z); let fx = x - xi, fz = z - zi; fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz); const h = (i, j) => hash2((i % n + n) % n + seed * 977, (j % n + n) % n); return lerp(lerp(h(xi, zi), h(xi + 1, zi), fx), lerp(h(xi, zi + 1), h(xi + 1, zi + 1), fx), fz); },
  dirt(u, v) { return LAND.noise(u, v, 7, 3) * .7 + LAND.noise(u, v, 19, 4) * .3; },
  ground() {
    const o = new Uint8Array(TX * TZ * 4), G = [0x5f8a3f, 0x5f8a3f, 0x5f8a3f, 0x7d9a45].map(hex), DK = hex(0x4c7038), D = [0xc9a868, 0xc9a868, 0xe3c587, 0xb58a55].map(hex);
    for (let j = 0; j < TZ; j++) for (let i = 0; i < TX; i++) {
      const u = i / TX, v = j / TZ, d = LAND.dirt(u, v), a = LAND.noise(u, v, 9, 1) * .6 + LAND.noise(u, v, 40, 2) * .4, r = hash2(i, j + 5000), e = d + (hash2(i >> 1, j) - .5) * .05;
      const c = e > .69 ? D[r < .9 ? (a > .55 ? 2 : 0) : 3] : e > .665 ? DK : r < .05 ? DK : a > .56 ? G[3] : G[0]; o.set([c[0], c[1], c[2], 255], (j * TX + i) * 4);
    }
    return o;
  },
  solids: [],
  // returns { bytes, ranges:[start,count] for each of CELLS x CELLS squares }
  plants() {
    const R = rng(11), sq = Array.from({ length: CELLS * CELLS }, () => new Buf(1500)); LAND.solids = [];
    const at = (x, z) => sq[clamp(Math.floor(z / PERZ * CELLS), 0, CELLS - 1) * CELLS + clamp(Math.floor(x / PERX * CELLS), 0, CELLS - 1)];
    const blade = (b, x, z, a, h, lean, c, w = 1) => { for (let y = 0; y < h; y += .045) { const t = y / h, q = lean * t * t; b.put(x + Math.cos(a) * q, y * (1 - lean * .2 * t), z + Math.sin(a) * q * .7, 0, 0, 0, hex(c[Math.min(c.length - 1, Math.floor(t * c.length))]), Math.min(120, 90 * t * w)); } };
    const stamp = (m, b, x, z, f) => { for (let i = 0; i < m.n; i++) { const k = i * 5, q = i * 20; b.put(x + m.f[k] * f, m.f[k + 1], z + m.f[k + 2], m.i[q + 16] / 127 * f, m.i[q + 17] / 127, m.i[q + 18] / 127, [m.u[q + 12], m.u[q + 13], m.u[q + 14]], m.f[k + 1] > .3 ? 30 : 0); } };
    const leafy = P => (p, x, y, z, nx, ny, nz) => hex(P[clamp(Math.floor((ny * .5 + .5) * 2.6 + hash2(x * 30 | 0, (y * 30 | 0) + (z * 30 | 0) * 77) * 1.7), 0, 3)]);
    const bush = (P, s) => sculpt([[E([0, .22 * s, 0], [.5 * s, .36 * s, .4 * s], 0), E([-.38 * s, .16 * s, .1], [.32 * s, .26 * s, .3 * s], 0), E([.4 * s, .18 * s, .06], [.34 * s, .28 * s, .3 * s], 0)]], leafy(P), H * 1.15);
    const rock = s => sculpt([[E([0, .1 * s, 0], [.5 * s, .34 * s, .4 * s], 0), E([.3 * s, .06 * s, .1], [.34 * s, .22 * s, .3 * s], 0)]], (p, x, y, z, nx, ny, nz) => hex(ny > .6 ? 0xc4bdb4 : nx < -.2 ? 0x9c9490 : 0x6f6a72), H * 1.1);
    const B = [bush([0x23504a, 0x4c7038, 0x7d9a45, 0xa5b94f], 1), bush([0x23504a, 0x2f6b3c, 0x5f8a3f, 0x7d9a45], .75), bush([0x2f6b3c, 0x4c7038, 0x7d9a45, 0xc8d46a], .55)], K = [rock(1), rock(.6)];
    const TR = sculpt([[C([0, 0, 0], [.18, 2.3, 0], .2, .12, 0x96693f)]], (p, x, y) => hex(Math.sin(y * 26) > .3 ? 0x74493a : 0x96693f), H * 1.1);
    const free = (x, z, r) => LAND.solids.every(s => hyp(s.x - x, s.z - z) > r + s.r);
    for (let i = 0; i < 9; i++) for (let k = 0; k < 20; k++) { const x = 2 + R() * (PERX - 4), z = 2 + R() * (PERZ - 4); if (!free(x, z, 6) || hyp(x - 24, z - 24) < 5) continue; const b = at(x, z); stamp(TR, b, x, z, R() < .5 ? 1 : -1); LAND.solids.push({ x, z, r: .22 });
      for (let f = 0; f < 9; f++) { const a = f / 9 * TAU + R() * .3, L = 1.15 + R() * .35; for (let t = 0; t < 1; t += .035) { const w = Math.sin(Math.min(1, t * 1.15) * Math.PI) * .2, px = x + Math.cos(a) * L * t, pz = z + Math.sin(a) * L * t * .8, py = 2.3 + .5 * t - 1.15 * t * t; for (let s = -w; s <= w + .001; s += .05) b.put(px - Math.sin(a) * s, py - Math.abs(s) * .5, pz + Math.cos(a) * s, 0, 0, 0, hex(Math.abs(s) < .03 ? 0xa5b94f : hash2(f * 9 + (t * 40 | 0), s * 40 | 0) < .5 ? 0x4c7038 : 0x5f8a3f), 40 + 60 * t); } } break; }
    for (let i = 0; i < 40; i++) { const x = 1 + R() * (PERX - 2), z = 1 + R() * (PERZ - 2); if (free(x, z, .9)) stamp(B[i % 3], at(x, z), x, z, R() < .5 ? 1 : -1); }
    for (let i = 0; i < 16; i++) { const x = 1 + R() * (PERX - 2), z = 1 + R() * (PERZ - 2); if (free(x, z, .9)) stamp(K[i % 2], at(x, z), x, z, R() < .5 ? 1 : -1); }
    for (let i = 0; i < 2300; i++) { const x = R() * PERX, z = R() * PERZ, d = LAND.dirt(x / PERX, z / PERZ), g = LAND.noise(x / PERX, z / PERZ, 13, 8); if (d > .66 || g < .45) continue; const b = at(x, z), n = 3 + R() * 3, c = R() < .5 ? [0x4c7038, 0x5f8a3f, 0xa5b94f] : [0x5f8a3f, 0x7d9a45, 0xc8d46a]; for (let k = 0; k < n; k++) blade(b, x + (R() - .5) * .2, z + (R() - .5) * .16, R() * TAU, .16 + R() * .2, .08 + R() * .1, c); }
    for (let i = 0; i < 520; i++) { const x = R() * PERX, z = R() * PERZ; if (LAND.noise(x / PERX, z / PERZ, 11, 9) < .56 || LAND.dirt(x / PERX, z / PERZ) > .66) continue; const b = at(x, z), h = .18 + R() * .14, c = hex([0xffffff, 0xffd23f, 0xffb3c7][Math.floor(LAND.noise(x / PERX, z / PERZ, 5, 10) * 3)]); blade(b, x, z, 0, h, 0, [0x4c7038, 0x5f8a3f]); for (const [a, q] of [[0, 0], [.06, 0], [-.06, 0], [0, .06]]) b.put(x + a, h + q, z, 0, 0, 0, c, 80); }
    const all = new Uint8Array(sq.reduce((a, b) => a + b.n, 0) * 20), ranges = []; let n = 0; for (const b of sq) { all.set(b.bytes(), n * 20); ranges.push([n, b.n]); n += b.n; } return { bytes: all, ranges, solids: LAND.solids };
  }
};
