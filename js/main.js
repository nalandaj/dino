/* main.js: the thumb, the few things on screen, the end screen, sharing, and the frame loop. */
'use strict';
const KEY = 'grow-or-get-eaten-1', save = { best: 0, runs: 0, id: '' }; try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
// a random number made on this phone, only so one player counts once in the percentage. It is not tied to a person
if (!save.id) save.id = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } };
const $ = id => document.getElementById(id), shareBtn = $('share'), again = $('again');
const thumb = { id: null, x: 0, y: 0, mx: 0, mz: 0 }, keys = {}, DIRS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
let overT = 0, moved = false, result = null, shownScore = 0, clock = 0, card = null, runNo = 0, grown = 0;
const ready = () => loaded >= NEED && land.ground;
function start() { if (!ready()) return false; audio(); runNo++; result = card = null; moved = false; shownScore = 0; grown = 0; hideEnd(); GAME.newRun(true); resize(0); return true; }
function hideEnd() { shareBtn.hidden = again.hidden = true; }
// ── one thumb: press anywhere and drag. The centre follows the thumb, so turning round is instant
cv.addEventListener('pointerdown', e => { audio(); if (thumb.id !== null) return; if (GAME.state === 'title' || GAME.state === 'over' && overT > .6) { if (!start()) return; } Object.assign(thumb, { id: e.pointerId, x: e.clientX, y: e.clientY, mx: 0, mz: 0 }); });
addEventListener('pointermove', e => { if (e.pointerId !== thumb.id) return; let x = e.clientX - thumb.x, y = e.clientY - thumb.y; const l = hyp(x, y), R = 20; if (l < 6) return; thumb.mx = x / l; thumb.mz = y / l; moved = true; if (l > R) { thumb.x = e.clientX - x / l * R; thumb.y = e.clientY - y / l * R; } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { audio(); if (e.pointerId === thumb.id) Object.assign(thumb, { id: null, mx: 0, mz: 0 }); });
addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey) return; if (e.code === 'KeyM') muted = !muted; if ((e.code === 'Space' || e.code === 'Enter') && document.activeElement !== shareBtn && document.activeElement !== again) { if (GAME.state === 'title' || GAME.state === 'over' && overT > .6) start(); e.preventDefault(); } if (DIRS[e.code]) { keys[e.code] = 1; moved = true; e.preventDefault(); if (GAME.state === 'title') start(); } });
addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; Object.assign(thumb, { id: null, mx: 0, mz: 0 }); });
document.addEventListener('visibilitychange', () => { if (AC) document.hidden ? AC.suspend() : AC.resume(); });
function input() { let x = thumb.mx, z = thumb.mz; for (const k in DIRS) if (keys[k]) { x += DIRS[k][0]; z += DIRS[k][1]; } return { mx: x, mz: z }; }
// ── the score file on the server: real runs only, never the automatic player
async function post(e) { const my = runNo; try { const r = await fetch('api/score', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: save.id, score: e.score, secs: +e.secs.toFixed(1) }), signal: AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined }); if (r.ok) { const j = await r.json(); if (my === runNo) result = j; } } catch (x) { } }
GAME.on('over', e => { overT = 0; e.isBest = e.score > save.best && save.runs > 0; if (!GAME.bot) { save.runs++; save.best = Math.max(save.best, e.score); keep(); post(e); } GAME.last = e; });
GAME.on('grow', n => { grown = 1; const z = [0, .15, .35, .6, .85, 1][n]; resize(z); }); GAME.on('caught', () => { hurtFx = .6; try { navigator.vibrate && navigator.vibrate(60); } catch (e) { } }); GAME.on('shell', () => { hurtFx = .4; }); GAME.on('meteor', () => { white = 1.2; }); GAME.on('newRun', p => { parts = []; pops = []; white = hurtFx = 0; if (!p) resize(.15); });
// the one line about other players, always from real scores. Few players: your place. Enough players: the percentage
function standing() { const r = result; if (!r || !(r.players > 1)) return null; const others = r.players - 1; return others >= 10 ? ['YOU BEAT', Math.floor(100 * r.below / others), 'OF PLAYERS'] : ['YOUR PLACE', r.players - r.below, 'OF ' + r.players + ' PLAYERS']; }
// ── little pictures
const pix = (rows, x, y, k, C) => rows.forEach((r, j) => [...r].forEach((c, i) => { if (C[c]) { hx.fillStyle = C[c]; hx.fillRect(Math.round(x) + i * k, Math.round(y) + j * k, k, k); } }));
const REX = ['.ooooooo..', 'oRRRRRRRo.', 'oRyRRRRRRo', 'oRRRRRRRRo', 'oRRRwowow.', 'oRRRooooo.', '.oRRRRRo..', '..ooooo...'], HAND = ['..oo....', '.owwo...', '.owwo...', '.owwooo.', '.owwwwwo', 'owwwwwwo', 'owwwwwwo', '.owwwwo.', '..oooo..'], CUP = ['ooooooo', 'oyyyyyo', 'oyyyyyo', '.oyyyo.', '..oyo..', '.oyyyo.', '.ooooo.'];
const RC = { o: '#17131f', R: '#c8623c', y: '#ffe45c', w: '#fff3d2' }, GC = { ...RC, R: '#4f9a35' };
function hand(x, y) { const a = clock * 2.4, r = 13; hx.globalAlpha = .45; hx.fillStyle = '#17131f'; for (let i = 0; i < 20; i++) hx.fillRect(Math.round(x + Math.cos(i / 20 * TAU) * r), Math.round(y + Math.sin(i / 20 * TAU) * r * .8), 2, 2); hx.globalAlpha = 1; pix(HAND, x + Math.cos(a) * r - 3, y + Math.sin(a) * r * .8 - 1, 2, RC); }
function arrows() { // red dinos outside the picture that are after you
  const top = 34; for (const d of GAME.dinos) { if (d === GAME.player || isFood(d) || !d.brain.mode && d !== GAME.rex()) continue; const x = VIEW.sx(d.x), y = VIEW.sy(.5, d.z); if (x > -6 && x < W + 6 && y > -6 && y < Hh + 6) continue; const a = Math.atan2(y - Hh / 2, x - W / 2), px = clamp(x, 9, W - 9), py = clamp(y, top, Hh - 9), big = d.brain.hot && Math.sin(clock * 14) > 0 ? 7 : 5;
    for (const [c, s] of [['#17131f', big + 2], [d.brain.hot ? '#ff5a1f' : '#e0445a', big]]) { hx.fillStyle = c; hx.beginPath(); hx.moveTo(px + Math.cos(a) * s, py + Math.sin(a) * s); hx.lineTo(px + Math.cos(a + 2.4) * s, py + Math.sin(a + 2.4) * s); hx.lineTo(px + Math.cos(a - 2.4) * s, py + Math.sin(a - 2.4) * s); hx.fill(); } } }
function growBar() { // how close you are to eating the rex
  const p = GAME.player, w = Math.min(130, W - 70), x = Math.round((W - w) / 2) - 8, y = 12, f = clamp(Math.log(p.show / START) / Math.log(REXLEN / START), 0, 1), full = f >= 1; hx.fillStyle = '#17131f'; hx.fillRect(x - 2, y - 2, w + 4, 11); hx.fillStyle = '#4e4756'; hx.fillRect(x, y, w, 7); hx.fillStyle = full ? '#ffe45c' : grown > 0 ? '#ffffff' : '#b8f04a'; hx.fillRect(x, y, Math.round(w * f), 7); hx.fillStyle = 'rgba(255,255,255,.4)'; hx.fillRect(x, y + 1, Math.round(w * f), 1);
  const k = full && !GAME.ateRex && Math.sin(clock * 10) > 0 ? 3 : 2; pix(GAME.ateRex ? CUP : REX, x + w + 3 - (k - 2) * 4, y - 5 - (k - 2) * 4, k, full ? GC : RC); }
const fit = (s, k, m = W - 16) => { while (k > 1 && textW(s, k) > m) k--; return k; };
function draw() {
  hx.clearRect(0, 0, W, Hh); const S = GAME.state, mid = W / 2;
  if (S === 'title') { const k = fit('GET EATEN', 6); text('GROW OR', mid, Hh * .14, 0xb8f04a, fit('GROW OR', k), .5); text('GET EATEN', mid, Hh * .14 + k * 7, 0xff5a1f, k, .5); if (ready()) hand(mid, Hh * .74); else { const f = clamp(loaded / NEED, 0, 1); hx.fillStyle = '#17131f'; hx.fillRect(mid - 32, Hh * .74, 64, 7); hx.fillStyle = '#b8f04a'; hx.fillRect(mid - 30, Hh * .74 + 2, 60 * f, 3); } if (save.best) text('BEST ' + save.best, mid, Hh * .14 + k * 14 + 4, 0xfff3d2, 2, .5); return; }
  if (S !== 'over') { arrows(); for (const p of pops) text(p.text, clamp(VIEW.sx(p.x), 14, W - 14), Math.max(30, VIEW.sy(p.y, p.z) - p.t * 18), p.col, p.text.length > 5 || p.text === '!' ? 2 : 1, .5); growBar(); text(Math.round(shownScore), mid, 25, 0xffffff, 2, .5); if (S === 'play' && !moved) hand(mid, Hh * .74); const left = RUN - GAME.time; if (S === 'play' && left < 10) text(Math.ceil(left), mid, 42, Math.sin(clock * 12) > 0 ? 0xff5a1f : 0xffe45c, 5, .5); return; }
  // the end screen
  const e = GAME.last, st = standing(), a = clamp(overT * 4, 0, 1); hx.fillStyle = `rgba(23,19,31,${.62 * a})`; hx.fillRect(0, 0, W, Hh); if (overT < .15) return; const wide = W > Hh * 1.1, top = Math.round(Hh * (wide ? .16 : .1)); let y = top, cx = wide ? W * .29 : mid; const line = (s, c, k, gapY = 6) => { k = fit(s, k, (wide ? W * .52 : W) - 16); text(s, cx, y, c, k, .5); y += k * 5 + gapY; };
  if (e.cause) { line('EATEN BY', 0xc4bdb4, 2); line(e.cause, 0xff5a1f, 4, 14); } else { line('YOU SURVIVED', 0xb8f04a, 4); line('UNTIL THE METEOR', 0xc4bdb4, 2, 14); }
  line(String(Math.round(e.score * clamp(overT * 1.6, 0, 1))), 0xffffff, 6, 5); if (overT > .5) line(e.isBest ? 'NEW BEST!' : 'BEST ' + save.best, e.isBest ? 0xffe45c : 0x9c9490, 2, 14);
  if (wide) { cx = W * .74; y = top; } if (st && overT > .5) { const f = clamp((overT - .5) * 1.4, 0, 1), pc = st[0] === 'YOU BEAT'; line(st[0], 0xfff3d2, 2, 5); line(pc ? Math.round(st[1] * f) + '%' : '' + st[1], 0xffe45c, 8, 6); line(st[2], 0xfff3d2, 2, 10); }
  if (e.ateRex && overT > .5) { pix(REX, cx - 24, y, 2, GC); pix(CUP, cx + 6, y + 1, 2, RC); }
  if (overT > .6 && again.hidden) { shareBtn.hidden = again.hidden = false; }
}
// ── buttons drawn with the same pixel letters
function label(b, s, bg, fg) { const c = b.querySelector('canvas'), k = 3, w = textW(s, k) + 14; c.width = w; c.height = 29; const g = c.getContext('2d'); g.fillStyle = '#17131f'; g.fillRect(0, 0, w, 29); g.fillStyle = bg; g.fillRect(2, 2, w - 4, 23); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(2, 22, w - 4, 3); text(s, w / 2, 6, fg, k, .5, g); b.setAttribute('aria-label', s); }
label(again, 'AGAIN', '#4f9a35', 0xffffff); label(shareBtn, 'SHARE', '#4d68b0', 0xffffff); hideEnd();
again.onclick = () => { if (overT > .6) start(); };
function shareText() { const e = GAME.last, s = standing(), pc = s && s[0] === 'YOU BEAT' ? ` I beat ${s[1]}% of players.` : ''; return (e.cause ? `I got ${e.score} points, then ${e.cause === 'KING REX' ? 'King Rex' : (/^A/.test(e.cause) ? 'an ' : 'a ') + e.cause.toLowerCase()} ate me.` : `I got ${e.score} points and survived until the meteor.`) + pc + ' Can you beat me?'; }
function picture() { const k = 4, c = document.createElement('canvas'); c.width = W * k; c.height = Hh * k; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; paint(); g.drawImage(cv, 0, 0, c.width, c.height); g.drawImage(hud, 0, 0, c.width, c.height); text('GROW OR GET EATEN', c.width / 2, c.height * .9, 0xb8f04a, Math.floor(c.width * .86 / textW('GROW OR GET EATEN', 1)), .5, g); return new Promise(r => c.toBlob(b => r(b && new File([b], 'grow-or-get-eaten.png', { type: 'image/png' })), 'image/png')); }
async function copy(s) { try { await navigator.clipboard.writeText(s); return true; } catch (e) { const t = document.createElement('textarea'); t.value = s; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { } t.remove(); return ok; } }
shareBtn.onclick = async () => { const url = location.origin + location.pathname, t = shareText(); if (navigator.share) { try { const f = card; const withPic = f && navigator.canShare && navigator.canShare({ files: [f] }); await navigator.share(withPic ? { files: [f], text: t + ' ' + url } : { text: t, url }); return; } catch (e) { if (e.name === 'AbortError') return; } } const ok = await copy(t + ' ' + url); label(shareBtn, ok ? 'COPIED' : 'NO LUCK', '#7a3fc4', 0xffffff); setTimeout(() => label(shareBtn, 'SHARE', '#4d68b0', 0xffffff), 1600); };
// ── the loop
let last = 0, acc = 0, slowMs = 16; const STEP = 1 / 60;
function tick() { const I = GAME.state === 'title' || GAME.bot ? GAME.auto(GAME.state === 'title' ? .2 : 0) : input(); GAME.step(STEP, I); stepFx(STEP); }
function paint() { drawWorld(); draw(); }
function screenStep(d) { clock += d; overT += d; grown = Math.max(0, grown - d * 3); shownScore += (GAME.score - shownScore) * Math.min(1, d * 12); danger += ((FX.threat ? .8 : 0) - danger) * Math.min(1, d * 6); if (GAME.state === 'over' && overT > 1.7 && !card && !GAME.hold) { card = true; picture().then(f => card = f); } }
function frame(now) { requestAnimationFrame(frame); if (GAME.hold) return; const d = Math.min(.1, (now - last) / 1000); last = now; slowMs = lerp(slowMs, d * 1000, .05); screenStep(d); if (loaded > 3) { acc += d; while (acc >= STEP) { acc -= STEP; tick(); } } paint(); }
GAME.newRun(false); requestAnimationFrame(frame);
// for tests: T.play(seconds) runs without drawing, T.paint() draws one picture
window.T = { GAME, play(s, bot = true) { GAME.hold = true; GAME.bot = bot; for (let i = 0; i < s * 60 && GAME.state !== 'over'; i++) { tick(); screenStep(STEP); } GAME.bot = false; }, after(s) { GAME.hold = true; for (let i = 0; i < s * 60; i++) { tick(); screenStep(STEP); } }, paint, info: () => ({ W, H: Hh, loaded, ...drawn, all: GAME.dinos.length, glError: gl.getError() }),
  time(n = 60) { const px = new Uint8Array(4), f = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); paint(); f(); const t = performance.now(); for (let i = 0; i < n; i++) { paint(); f(); } return +((performance.now() - t) / n).toFixed(2); }, set result(v) { result = v; }, set over(v) { overT = v; }, picture, shareText };
