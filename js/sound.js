/* sound.js: every sound effect, the quiet world ambience, and music that tightens when you are hunted. Browser only.
   FX.sound(name, x, z) for the game, FX.ui(name) for menus. ui.js sets FX.threat 0..1 (how hunted the player is). */
'use strict';
{
FX.threat = 0;
// one table of small recipes; v = loudness 0..1 by distance. Keep every single volume at .2 or less
const S = {
  roar(v) { hiss(1.1, 900, .2 * v); tone(136, 46, 1.05, 'sawtooth', .13 * v); tone(99, 36, 1.15, 'square', .05 * v); tone(272, 70, .5, 'sawtooth', .035 * v, .05); },
  bite(v) { tone(190, 60, .11, 'square', .09 * v); hiss(.07, 2600, .12 * v); tone(95, 45, .13, 'triangle', .13 * v, .03); },
  claw(v) { hiss(.07, 5200, .1 * v); hiss(.06, 3600, .08 * v, .05); tone(520, 170, .08, 'sawtooth', .035 * v); },
  swing(v) { hiss(.11, 2200, .055 * v); },
  hit(v) { tone(165, 58, .1, 'square', .08 * v); hiss(.06, 1800, .1 * v); },
  stun(v) { tone(240, 62, .34, 'square', .07 * v); for (let i = 0; i < 4; i++) tone(980 + (i & 1) * 220, 900, .07, 'triangle', .035 * v, .16 + i * .09); },
  die(v) { tone(168, 30, .9, 'sawtooth', .11 * v); hiss(.6, 700, .12 * v, .08); tone(62, 28, .4, 'sine', .2 * v, .5); },
  eat(v) { for (let i = 0; i < 3; i++) { tone(430 + i * 90, 640 + i * 60, .055, 'square', .04 * v, i * .075); hiss(.04, 3000, .04 * v, i * .075); } },
  spit(v) { tone(760, 230, .16, 'sawtooth', .045 * v); hiss(.18, 3800, .09 * v); },
  poison(v) { for (let i = 0; i < 4; i++) tone(230 + rnd() * 240, 420 + rnd() * 200, .07, 'sine', .055 * v, i * .06); },
  charge(v) { hiss(.5, 1300, .13 * v); tone(72, 165, .5, 'sawtooth', .07 * v); for (let i = 0; i < 4; i++) tone(90, 38, .08, 'sine', .15 * v, i * .11); },
  tailclub(v) { hiss(.12, 1600, .07 * v); tone(118, 28, .42, 'sine', .2 * v, .08); hiss(.3, 600, .16 * v, .08); },
  flap(v) { hiss(.14, 850, .07 * v); },
  dig(v) { for (let i = 0; i < 3; i++) hiss(.08, 1400 - i * 250, .09 * v, i * .1); },
  snap(v) { tone(1250, 170, .06, 'square', .07 * v); hiss(.05, 6000, .12 * v); tone(140, 60, .12, 'triangle', .11 * v, .03); },
  rocks(v) { for (let i = 0; i < 8; i++) { const a = i * .085 + rnd() * .05; hiss(.13, 500 + rnd() * 700, .13 * v * (1 - i * .08), a); tone(105 - i * 5, 34, .13, 'triangle', .1 * v, a); } },
  splash(v) { hiss(.38, 2800, .11 * v); tone(420, 140, .16, 'sine', .045 * v); tone(610, 260, .12, 'sine', .03 * v, .07); },
  geyser(v) { hiss(1.4, 4200, .13 * v); hiss(.9, 800, .13 * v); tone(56, 120, .7, 'sine', .1 * v); },
  notice(v) { tone(620, 620, .07, 'square', .05 * v); tone(930, 930, .16, 'square', .05 * v, .08); },
  lost(v) { tone(520, 500, .1, 'triangle', .07 * v); tone(390, 340, .22, 'triangle', .06 * v, .11); },
  level(v) { [392, 494, 587, 784, 988].forEach((f, i) => tone(f, f, .2, 'triangle', .075 * v, i * .075)); },
  discover(v) { [330, 440, 554, 659].forEach((f, i) => tone(f, f, .5 - i * .06, 'triangle', .06 * v, i * .13)); tone(165, 165, .9, 'sine', .06 * v); },
  pickup(v) { tone(590, 890, .07, 'square', .035 * v); tone(890, 1180, .09, 'square', .03 * v, .06); },
  deny(v) { tone(170, 140, .1, 'square', .05 * v); tone(130, 105, .14, 'square', .05 * v, .1); },
  select(v) { tone(480, 720, .07, 'triangle', .06 * v); },
  call(v) { tone(330, 505, .28, 'triangle', .07 * v); tone(505, 370, .32, 'triangle', .06 * v, .27); },
  nest(v) { [294, 370, 440].forEach((f, i) => tone(f, f * 1.01, .32, 'sine', .06 * v, i * .11)); },
  gulp(v) { const f = 330 * Math.pow(2, [0, 2, 4, 7, 9][Math.max(0, (GAME.chain || 1) - 1) % 5] / 12 + Math.min(2, Math.floor(((GAME.chain || 1) - 1) / 5))); tone(f, f * 1.5, .07, 'triangle', .075 * v); hiss(.05, 1800, .06 * v); }, // climbs with the chain
  gem(v) { tone(1180, 1180, .05, 'triangle', .04 * v); tone(1770, 1770, .1, 'triangle', .035 * v, .045); },
  tick(v) { tone(880, 700, .03, 'square', .025 * v); }, rattle(v) { for (let i = 0; i < 4; i++) hiss(.04, 2600 + i * 500, .08 * v, i * .06); },
  frenzy(v) { [220, 330, 440, 660, 880].forEach((f, i) => tone(f, f * 1.02, .16, 'sawtooth', .035 * v, i * .05)); tone(70, 40, .35, 'sine', .16 * v); },
  jackpot(v) { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { tone(f, f, .22, 'triangle', .07 * v, i * .08); tone(f * 2, f * 2, .12, 'sine', .03 * v, i * .08 + .04); }); },
  grew(v) { [330, 440, 554, 660, 880].forEach((f, i) => tone(f, f * 1.03, .15, 'triangle', .07 * v, i * .055)); tone(110, 220, .3, 'sawtooth', .04 * v); },
  heart(v) { tone(68, 40, .12, 'sine', .18 * v); tone(60, 36, .14, 'sine', .15 * v, .17); }
};
const lastAt = {}, FAR = { roar: 46, die: 38, rocks: 40, geyser: 34, call: 40, charge: 32, notice: 40 };
FX.sound = (name, x, z) => {
  if (!AC || muted) return; const v = x === undefined ? 1 : Math.sqrt(near01(x, z, FAR[name] || 24)); if (!(v > .06)) return;
  const t = AC.currentTime; if (t - (lastAt[name] ?? -1) < .06) return; lastAt[name] = t; (S[name] || S.hit)(v); // the same sound never stacks on itself
};

// ───────────────────────── own mixer for menus, ambience and music, so it can fade as one
let mix, wind, windF, water, musicAt = 0, chirpAt = 0, beat = 0, tight = 0, phrase = 0;
function rig() {
  if (mix || !AC || !noiseB) return !!mix; mix = AC.createGain(); mix.gain.value = 0; mix.connect(AC.destination);
  const loop = (type, f, q) => { const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseB; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(mix); s.start(); return [g, b]; };
  [wind, windF] = loop('lowpass', 280, .6); [water] = loop('bandpass', 1500, .5); return true;
}
function note(f, f1, dur, type, vol, at, out = mix, soft = .008) {
  const t = Math.max(AC.currentTime, at), o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1 !== f) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + soft); g.gain.exponentialRampToValueAtTime(.0003, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02);
}
FX.ui = name => { if (!AC || muted) return; const t = AC.currentTime, d = AC.destination; if (name === 'move') note(420, 470, .05, 'triangle', .035, t, d); else if (name === 'back') note(430, 290, .09, 'triangle', .045, t, d); else { note(520, 520, .06, 'triangle', .05, t, d); note(780, 780, .12, 'triangle', .045, t + .055, d); } };

const SCALE = [110, 130.8, 146.8, 164.8, 196, 220, 261.6, 293.7, 329.6, 392]; // A minor pentatonic
const biomeName = () => { try { const c = GAME.player || GAME.cam, b = WORLD.biomeAt(c.x, c.z); return ((b.id || '') + ' ' + (b.name || '')).toLowerCase(); } catch (e) { return ''; } };
let biome = '', biomeT = 0;
function pulse() {
  if (!AC || AC.state !== 'running' || !rig()) return; const now = AC.currentTime, play = GAME.state === 'play', quiet = muted || document.hidden || GAME.state === 'pause';
  mix.gain.setTargetAtTime(quiet ? 0 : play ? 1 : .6, now, .4); if (quiet) return;
  if (now > biomeT) { biomeT = now + 1; biome = biomeName(); }
  tight += ((play ? clamp(FX.threat || 0, 0, 1) : 0) - tight) * .12; const night = GAME.night, open = /desert|canyon|bone/.test(biome), hot = /fire|lava|ash|volc/.test(biome), wet = /lake|river|swamp|water/.test(biome);
  wind.gain.setTargetAtTime((open ? .05 : hot ? .055 : .026) * (.75 + .35 * Math.sin(now * .23)), now, .8); windF.frequency.setTargetAtTime(hot ? 120 : open ? 420 + 160 * Math.sin(now * .31) : 280, now, .8); water.gain.setTargetAtTime(wet ? .007 : 0, now, 1.2);
  if (now > chirpAt) { // small animals: birds by day, crickets by night, frogs in the swamp; they fall silent near danger
    chirpAt = now + 1.6 + rnd() * 4.5; if (tight < .25 && !hot) {
      if (/swamp|mist/.test(biome)) for (let i = 0; i < 3; i++) note(150 + rnd() * 25, 105, .11, 'square', .008, now + i * .17); else if (night) for (let i = 0; i < 6; i++) note(3100, 3000, .035, 'triangle', .006, now + i * .07); else if (!open) { const f = 1300 + rnd() * 1300; for (let i = 0; i < 2 + rnd() * 3; i++) note(f * (1 + rnd() * .25), f * (.8 + rnd() * .5), .08, 'sine', .008, now + i * .12); }
    }
  }
  if (now + .2 < musicAt) return; if (musicAt < now - 1) musicAt = now + .05; const t = musicAt;
  if (GAME.frenzy > 0 && play) { // frenzy: quick bouncing notes over a drum
    const b = beat % 8, i = [0, 4, 5, 7, 4, 5, 8, 7][b]; note(SCALE[i], SCALE[i], .15, 'triangle', .035, t); if (!(b & 1)) note(98, 40, .13, 'sine', .11, t); if (b & 1) note(2600, 2000, .02, 'square', .007, t); musicAt = t + .13;
  } else if (tight < .3) { // calm: a slow plucked line with long rests
    const i = [5, 4, 2, 3, 6, 4, 1, 2][beat % 8] + (phrase % 3 === 1 ? 2 : 0); if (rnd() < .7) note(SCALE[clamp(i, 0, 9)], SCALE[clamp(i, 0, 9)], 1.5, 'triangle', .017, t, mix, .02);
    if (beat % 8 === 0) { note(night ? 55 : 65.4, night ? 55 : 65.4, 4.5, 'sine', .035, t, mix, .8); phrase++; } musicAt = t + (beat % 8 === 7 ? 2.6 : .62);
  } else { // hunted: drums and a low two-note figure, faster as he closes in
    const b = beat % 8, step = lerp(.27, .165, tight); if (b === 0 || b === 3 || b === 6) note(92, 38, .17, 'sine', .11 * (.55 + tight * .45), t); if (b === 4) note(150, 60, .1, 'triangle', .05, t);
    if (!(b & 1)) { const f = b < 4 ? 55 : b === 4 ? 58.3 : 55; note(f * 2, f * 2, step * 1.5, 'sawtooth', .011 + .01 * tight, t); } if (tight > .75 && b & 1) note(1900, 1500, .025, 'square', .006, t); musicAt = t + step;
  }
  beat++;
}
let failed = false; setInterval(() => { try { if (!failed) pulse(); } catch (e) { failed = true; console.warn('ambience off: ' + e); } }, 90);

}
