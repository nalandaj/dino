/* draw.js: WebGL 2 pixel splat renderer for phones, adapted from Dino World. Draws at art size and lets the page scale it up.
   The ground is one repeating picture sampled per pixel; plants and dinos are splats. Food has a green outline, danger a pulsing red one. */
'use strict';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cv = document.getElementById('gl'), hud = document.getElementById('hud'), hx = hud.getContext('2d');
const gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
function fail(t) { const m = document.getElementById('msg'); m.style.display = 'grid'; m.textContent = t; throw new Error(t); }
if (!gl) fail('This game needs a newer browser. Try opening it in Chrome or Safari.');
const NSH = 28; // most ground shadows at once
// pixel classes, stored as class / 10 in alpha: 0 ground, 1 faded, 2 plant, 4 player, 5 plain, 6 food, 7 danger; bright flat parts: 8 food, 9 danger, 10 player
const VS = `#version 300 es
precision highp float;precision highp int;
layout(location=0)in vec3 aP;layout(location=1)in vec4 aC;layout(location=2)in vec4 aN;
uniform vec2 uRes,uShift,uOff;uniform float uTime,uDepth,uFlash;uniform int uMode,uCls;
uniform mat4 uPart[15];uniform vec3 uSun,uSunC,uAmb;uniform vec4 uFocus[6],uPush[4];
flat out vec4 vC;flat out float vFade;
const float CP=${CP.toFixed(7)},SP=${SP.toFixed(7)},PPU=${PPU.toFixed(1)};
void main(){
  vec3 p=aP,n=aN.xyz/127.;float aux=aC.a*255.,size=2.;
  if(uMode==2){mat4 m=uPart[int(aN.w+.5)];p=(m*vec4(p,1)).xyz;n=mat3(m)*n;}
  bool flatc=dot(n,n)<.05;if(!flatc)n=normalize(n);
  if(uMode==1&&aux>0.){vec2 w=p.xz+uOff;p.x+=sin(uTime*1.7+w.x*.8+w.y*.5)*aux*.0011;
    if(p.y<1.)for(int i=0;i<4;i++){vec2 d=w-uPush[i].xy;float l=length(d);if(l<uPush[i].z)p.xz+=d/(l+.05)*(uPush[i].z-l)*aux*.006;}}
  vec3 c=aC.rgb*aC.rgb;
  if(!flatc)c*=uAmb*(.72+.28*n.y)+uSunC*max(dot(n,uSun),0.);else if(uMode==1)c*=uAmb+uSunC*.62;
  c=mix(c,vec3(1.,.95,.85),uFlash);
  if(uMode==3)size=aux;
  vec2 s=vec2(p.x,p.y*CP-p.z*SP)*PPU+uShift;float d=p.y*SP+p.z*CP+uDepth;
  vFade=0.;if(uMode==1&&p.y>.3)for(int i=0;i<6;i++){vec4 f=uFocus[i];if(f.w>0.&&d>f.z+.2&&distance(s,f.xy)<f.w){vFade=1.;break;}}
  s=mod(size,2.)<.5?floor(s+.5):floor(s)+.5;
  gl_Position=vec4(s/uRes*2.-1.,-d/45.,1.);gl_PointSize=size;
  int cls=uMode==1?2:flatc?(uCls>=6?uCls+2:uCls==4?10:5):uCls;
  vC=vec4(sqrt(clamp(c,0.,1.)),float(cls)/10.);
}`;
const FS = `#version 300 es
precision highp float;flat in vec4 vC;flat in float vFade;out vec4 o;
void main(){o=vC;if(vFade>.5){ivec2 p=ivec2(gl_FragCoord.xy);if(((p.x+p.y)&1)==0)discard;o.a=.1;}}`;
const VQ = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`;
const FG = `#version 300 es
precision highp float;precision highp int;uniform sampler2D uT;uniform vec2 uCam;uniform float uDepth;uniform vec3 uLight,uShade;uniform vec4 uSh[${NSH}];uniform int uNS;out vec4 o;
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy)+ivec2(uCam);ivec2 t=ivec2(((p.x%${TX})+${TX})%${TX},(((-p.y-1)%${TZ})+${TZ})%${TZ});
  float x=float(p.x)/${PPU.toFixed(1)},z=-float(p.y)/${(PPU * SP).toFixed(7)};vec3 c=texelFetch(uT,t,0).rgb;c*=c;float lit=1.;
  for(int i=0;i<uNS;i++){vec2 d=vec2(x,z)-uSh[i].xy;if(dot(d,d)<uSh[i].z*uSh[i].z){lit=0.;break;}}
  c*=lit>.5?uLight:uShade;o=vec4(sqrt(clamp(c,0.,1.)),0.);gl_FragDepth=.5-(z*${CP.toFixed(7)}+uDepth)/90.;
}`;
const PALHEX = ('17131f 1d1726 2b2238 3a2d4a 4e4756 6f6a72 9c9490 c4bdb4 fff3d2 f6e3b0 e3c587 c9a868 b58a55 96693f 74493a 50343a 3b2433 ' +
  '1f3a3f 23504a 2f6b3c 4c7038 5f8a3f 7d9a45 a5b94f c8d46a 1b5c74 24777d 2fa6a0 43c4b0 8fe3cf 34427a 4d68b0 7fb2ff c6dcff ' +
  '5a2c3a 8a4436 a95a40 d0794a ff7a4d ffb06b ffd23f ffe45c b02a42 e0445a ff5f9e ffb3c7 b04a6a 7a3a63 b8f04a 4f9a35 c77dff 7a3fc4 2a4a3a 5c6b3a a8402f c8623c e8935e 3a3438 57505a ff5a1f ffd98a 2b6f9e 5cb8d6 d8c7a0 ffffff').split(' ').map(h => parseInt(h, 16));
const NP = PALHEX.length;
const FP = `#version 300 es
precision highp float;precision highp int;uniform sampler2D uT,uD;uniform vec3 uLab[${NP}],uPal[${NP}];uniform float uDanger,uHurt,uPulse,uWhite;uniform vec2 uRes;out vec4 o;
vec3 lab(vec3 c){c*=c;float l=pow(dot(c,vec3(.4122,.5363,.0515)),1./3.),m=pow(dot(c,vec3(.2119,.6807,.1074)),1./3.),s=pow(dot(c,vec3(.0883,.2817,.63)),1./3.);
return vec3(.2105*l+.7936*m-.0041*s,1.978*l-2.4286*m+.4506*s,.0259*l+.7828*m-.8087*s);}
float bayer(ivec2 p){int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return(float(m[(p.y&3)*4+(p.x&3)])+.5)/16.-.5;}
int grp(int k){return k==8?6:k==9?7:k==10?4:k;}
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy),mx=ivec2(uRes)-1;vec4 c=texelFetch(uT,p,0);float d=texelFetch(uD,p,0).r;int k=int(c.a*10.+.5),g=grp(k);
  if(g==0||g==2){ // outlines outside the body: 2 pixels for danger and food, 1 for the player
    int hit=0;ivec2 O[12]=ivec2[12](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1),ivec2(1,1),ivec2(-1,1),ivec2(1,-1),ivec2(-1,-1),ivec2(2,0),ivec2(-2,0),ivec2(0,2),ivec2(0,-2));
    for(int i=0;i<12;i++){ivec2 q=clamp(p+O[i],ivec2(0),mx);int h=grp(int(texelFetch(uT,q,0).a*10.+.5));if(h==7&&(i<8||uPulse>.5)){hit=7;break;}if(h==6)hit=6;else if(h==4&&i<4&&hit==0)hit=4;}
    if(hit==7){o=vec4(uPulse>.5?vec3(1.,.353,.122):vec3(.878,.267,.353),1);return;}
    if(hit==6){o=vec4(.722,.941,.29,1);return;}
    if(hit==4){o=vec4(1,1,1,1);return;}
  }
  bool ink=false;vec3 col=c.rgb;
  if(k==2||g==4||g==6||g==7){
    for(int i=0;i<4;i++){ivec2 q=clamp(p+ivec2[4](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1))[i],ivec2(0),mx);
      int h=grp(int(texelFetch(uT,q,0).a*10.+.5));float dd=texelFetch(uD,q,0).r;
      if(h!=g&&h!=5&&dd>d+.0022)ink=true;if(k>=4&&k<8&&h==g&&dd<d-.006)ink=true;}
    if(ink)col=k==2?col*.62:col*.3+vec3(.035,.02,.05);
  }
  vec3 L=lab(col);float b=bayer(p);if(k<8&&k!=5&&!ink)L.x+=b*.035;
  vec2 e=abs((vec2(p)+.5)/uRes*2.-1.);float v=smoothstep(.8,1.05,max(e.x,e.y));
  if(b+.5<v*uDanger)L=mix(L,vec3(.36,.15,.07),.75);if(b+.5<uHurt)L=mix(L,vec3(.62,.2,.09),.8);if(b+.5<uWhite)L=vec3(1.,0.,0.);
  int bi=0;float bd=9.;for(int i=0;i<${NP};i++){vec3 q=uLab[i]-L;q.yz*=1.25;float t=dot(q,q);if(t<bd){bd=t;bi=i;}}
  o=vec4(uPal[bi],1);
}`;
function prog(v, f) {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) fail('Shader error: ' + gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) fail('Link error: ' + gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } return { p, u };
}
const PS = prog(VS, FS), PG = prog(VQ, FG), PP = prog(VQ, FP);
function vao(data, dyn) { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); for (const [i, n, t, nm, o] of [[0, 3, gl.FLOAT, false, 0], [1, 4, gl.UNSIGNED_BYTE, true, 12], [2, 4, gl.BYTE, false, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, nm, 20, o); } gl.bindVertexArray(null); return { v, b }; }
const tex = (i, f, t, w, h, d) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, d); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); return x; };
{ const P = new Float32Array(NP * 3), L = new Float32Array(NP * 3);
  PALHEX.forEach((h, i) => { const c = hex(h).map(v => v / 255), l = c.map(v => v * v); P.set(c, i * 3); const a = Math.cbrt(.4122 * l[0] + .5363 * l[1] + .0515 * l[2]), b = Math.cbrt(.2119 * l[0] + .6807 * l[1] + .1074 * l[2]), s = Math.cbrt(.0883 * l[0] + .2817 * l[1] + .63 * l[2]); L.set([.2105 * a + .7936 * b - .0041 * s, 1.978 * a - 2.4286 * b + .4506 * s, .0259 * a + .7828 * b - .8087 * s], i * 3); });
  gl.useProgram(PP.p); gl.uniform3fv(PP.u.uPal, P); gl.uniform3fv(PP.u.uLab, L); gl.uniform1i(PP.u.uT, 0); gl.uniform1i(PP.u.uD, 1); gl.useProgram(PG.p); gl.uniform1i(PG.u.uT, 0); }
// ───────────────────────── size: the picture shows more world as the player grows
let W = 190, Hh = 411, fbo, tC, tD, zoom = 0;
function resize(z = zoom) {
  zoom = z; const a = clamp(innerWidth / innerHeight, .4, 2.6), area = lerp(72000, 128000, zoom); W = Math.round(Math.sqrt(area * a) / 2) * 2; Hh = Math.round(W * innerHeight / innerWidth / 2) * 2;
  for (const c of [cv, hud]) { c.width = W; c.height = Hh; } if (fbo) { gl.deleteFramebuffer(fbo); gl.deleteTexture(tC); gl.deleteTexture(tD); }
  tC = tex(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, W, Hh, null); tD = tex(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, W, Hh, null);
  fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tC, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tD, 0);
  GAME.view.hw = W / PPU / 2; GAME.view.hh = Hh / PPU / SP / 2;
}
addEventListener('resize', () => resize());
// ───────────────────────── models come from the worker, sharper ones as they get finished
const meshes = {}, LODS = [.4, .7, 1.1, 1.8, 2.8], land = { ground: null, plants: null, ranges: [] };
const JOBS = (() => { const J = [], add = (sp, k) => J.push([sp, k]), all = Object.keys(CAST); add('raptor', .7); add('raptor', .4); add('rex', 1.1); for (const s of all) add(s, .4); for (const s of all) add(s, .7); add('raptor', 1.1); for (const s of all) add(s, 1.1); add('raptor', 1.8); for (const s of ['compy', 'galli', 'dilo']) add(s, 1.8); add('raptor', 2.8); return J; })();
let loaded = 0; const NEED = 16; // enough to start: land, player, rex and every kind once
function take(m) { if (m.id === 'plants') { land.plants = vao(m.bytes); land.ranges = m.ranges; WORLD.solids = m.solids; WORLD.px = PERX; WORLD.pz = PERZ; } else if (m.id === 'ground') { land.ground = tex(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, TX, TZ, m.bytes); } else meshes[m.id] = { ...vao(m.bytes), n: m.bytes.length / 20 }; loaded++; }
WORLD.px = PERX; WORLD.pz = PERZ;
function buildHere() { let i = -2; const next = () => { if (i === -2) { const p = LAND.plants(); take({ id: 'plants', ...p }); } else if (i === -1) take({ id: 'ground', bytes: LAND.ground() }); else { const [sp, k] = JOBS[i], m = SPECIES[sp]; take({ id: sp + k, bytes: sculpt(m.parts(), m.paint, H / (m.S * k)).bytes().slice() }); } if (++i < JOBS.length) setTimeout(next, 15); }; next(); }
{ let ok = false; try { const w = new Worker('js/worker.js'); w.onmessage = e => { ok = true; take(e.data); }; w.onerror = () => { if (!ok) { ok = true; buildHere(); } }; w.postMessage(JOBS); } catch (e) { buildHere(); } }
function mesh(sp, s) { let b = null; for (const k of LODS) { const m = meshes[sp + k]; if (m) { b = m; if (k >= s * .92) break; } } return b; }
// ───────────────────────── sound helpers used by sound.js
let AC, muted = false, noiseB;
function audio() { if (AC) { if (AC.state !== 'running') AC.resume(); return; } try { AC = new (window.AudioContext || window.webkitAudioContext)(); noiseB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; } catch (e) { AC = null; } }
function tone(f0, f1, dur, type = 'square', vol = .08, at = 0) { if (!AC || muted || GAME.state === 'title') return; const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur); }
function hiss(dur, f, vol, at = 0) { if (!AC || muted || GAME.state === 'title') return; const t = AC.currentTime + at, s = AC.createBufferSource(), q = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseB; s.loop = true; q.type = 'lowpass'; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(f * .3, t + dur); g.gain.setValueAtTime(.0005, t); g.gain.linearRampToValueAtTime(vol, t + dur * .15); g.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(q).connect(g).connect(AC.destination); s.start(t); s.stop(t + dur); }
const near01 = (x, z, r) => clamp(1 - hyp(x - GAME.cam.x, z - GAME.cam.z) / r, 0, 1);
// ───────────────────────── particles and floating numbers
const MAXP = 1200, pBuf = new Buf(MAXP), pV = vao(pBuf.u, true); let parts = [], pops = [], shake = 0, danger = 0, hurtFx = 0, white = 0;
FX.part = (x, y, z, vx, vy, vz, c, size, life, o) => { if (parts.length < MAXP - 50) parts.push({ x, y, z, vx, vy, vz, c: typeof c === 'number' ? hex(c) : c, size, life, g: 14, stick: 0, ...o }); };
FX.splat = (x, y, z, col, n, pow = 1) => { const c = hex(col), dk = mixc(c, [30, 20, 40], .3); for (let i = 0; i < n; i++) { const a = rnd() * TAU, s = (1 + rnd() * 3.4) * pow; FX.part(x, y + .15, z, Math.cos(a) * s, 2 + rnd() * 4 * pow, Math.sin(a) * s, rnd() < .3 ? dk : c, rnd() < .35 ? 3 : 2, 1 + rnd() * 1.6, { stick: 1 }); } };
FX.pop = (x, z, y, text, col) => { if (GAME.state !== 'title') { if (pops.length > 8) pops.shift(); pops.push({ x, z, y, text: String(text), col, t: 0 }); } };
FX.shake = a => { shake = Math.max(shake, a); };
FX.ring = (x, z, r, col, n = 30) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; FX.part(x + Math.cos(a) * .3, .15, z + Math.sin(a) * .3, Math.cos(a) * r * 2.4, .6, Math.sin(a) * r * 2.4, col, 3, .42, { g: 0 }); } };
FX.step = d => { const L = lenOf(d); if (L < 1.6) return; if (L > 3.4 && d !== GAME.player && near01(d.x, d.z, 16) > .2) { FX.shake(near01(d.x, d.z, 16) * .13); tone(75, 32, .16, 'sine', .3 * near01(d.x, d.z, 16) + .001); } for (let i = 0; i < 2; i++) FX.part(d.x + (rnd() - .5) * L * .3, .05, d.z + (rnd() - .5) * L * .3, (rnd() - .5) * 2, 1 + rnd(), (rnd() - .5) * 2, 0xe3c587, 2, .35, { g: 4 }); };
function stepFx(dt) { shake = Math.max(0, shake - dt); hurtFx = Math.max(0, hurtFx - dt * 1.4); white = Math.max(0, white - dt * .9); for (const p of parts) { p.life -= dt; if (p.down) continue; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0 && p.g) { p.y = .03; if (p.stick) p.down = 1; else { p.vy = 0; p.vx *= .8; p.vz *= .8; } } } parts = parts.filter(p => p.life > 0); for (const p of pops) p.t += dt; pops = pops.filter(p => p.t < .8); }
// ───────────────────────── one picture
const shad = new Float32Array(NSH * 4), push = new Float32Array(16), foc = new Float32Array(24), VIEW = { sx: x => 0, sy: (y, z) => 0 }, drawn = { splats: 0, dinos: 0 };
const LIGHT = [[.05, [1.05, .82, .74], [.42, .42, .54]], [.16, [1.12, 1, .8], [.44, .46, .54]], [.52, [1.12, 1, .78], [.44, .46, .54]], [.7, [1.2, .62, .36], [.44, .33, .46]]];
function drawWorld() {
  const cam = GAME.cam, u = PS.u, w = W, h = Hh, P = GAME.player; let kx = 0, ky = 0; if (shake > 0 && !calm) { const a = Math.min(4, shake * 9); kx = Math.round((rnd() - .5) * a); ky = Math.round((rnd() - .5) * a); }
  const cx = Math.round(cam.x * PPU) - (W >> 1) + kx, cy = Math.round(-cam.z * SP * PPU) - (Hh >> 1) + ky, cd = cam.z * CP, sx = x => x * PPU - cx, sy = (y, z) => (y * CP - z * SP) * PPU - cy; VIEW.sx = sx; VIEW.sy = (y, z) => Hh - sy(y, z);
  const dy = GAME.day; let i0 = 0; while (i0 < LIGHT.length - 2 && dy > LIGHT[i0 + 1][0]) i0++; const A = LIGHT[i0], B = LIGHT[i0 + 1], f = clamp((dy - A[0]) / (B[0] - A[0]), 0, 1), SC = mixc(A[1], B[1], f), AM = mixc(A[2], B[2], f);
  const hw = W / PPU / 2, hz = Hh / PPU / SP / 2, vis = GAME.dinos.filter(d => !d.hidden && Math.abs(d.x - cam.x) < hw + lenOf(d) && Math.abs(d.z - cam.z) < hz + lenOf(d) * 1.3).sort((a, b) => hyp(a.x - cam.x, a.z - cam.z) - hyp(b.x - cam.x, b.z - cam.z));
  let n = 0; for (const d of vis) { const D = d.def, r = D.bodyR * d.s, c = Math.cos(d.head), q = Math.sin(d.head), k = lenOf(d) > 2 ? 3 : 1; for (let i = 0; i < k && n < NSH; i++) { const o = k === 1 ? 0 : lerp(D.half[0], D.half[1], [.22, .5, .8][i]) * d.s, y = r * .8; shad.set([d.x + c * o - SUN[0] / SUN[1] * y, d.z + q * o - SUN[2] / SUN[1] * y, r * (k === 1 ? 1.25 : [.75, 1.1, .85][i]), 0], n++ * 4); } }
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.clearColor(.5, .6, .27, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  if (land.ground) { gl.useProgram(PG.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, land.ground); gl.uniform2f(PG.u.uCam, cx, cy); gl.uniform1f(PG.u.uDepth, -cd); const up = SUN[1]; gl.uniform3f(PG.u.uLight, ...AM.map((v, i) => v + SC[i] * up)); gl.uniform3f(PG.u.uShade, ...AM.map(v => v * .8)); gl.uniform4fv(PG.u.uSh, shad); gl.uniform1i(PG.u.uNS, n); gl.bindVertexArray(pV.v); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.useProgram(PS.p); gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uTime, GAME.t % 1000); gl.uniform3fv(u.uSun, SUN); gl.uniform3fv(u.uSunC, SC); gl.uniform3fv(u.uAmb, AM); gl.uniform1f(u.uFlash, 0); drawn.splats = 0; drawn.dinos = vis.length;
  foc.fill(0); vis.slice(0, 6).forEach((d, i) => foc.set([sx(d.x), sy(.3 * lenOf(d), d.z), d.z * CP - cd, lenOf(d) * PPU * .5 + 5], i * 4)); gl.uniform4fv(u.uFocus, foc); push.fill(0); vis.slice(0, 4).forEach((d, i) => push.set([d.x - cam.x, d.z - cam.z, d.def.bodyR * d.s * 1.5 + .2, 0], i * 4)); gl.uniform4fv(u.uPush, push);
  if (land.plants) { gl.uniform1i(u.uMode, 1); gl.uniform1i(u.uCls, 2); gl.bindVertexArray(land.plants.v); const cw = PERX / CELLS, ch = PERZ / CELLS; for (let j = Math.floor((cam.z - hz - 1) / ch); j <= Math.floor((cam.z + hz + 4) / ch); j++) for (let i = Math.floor((cam.x - hw - 1.3) / cw); i <= Math.floor((cam.x + hw + 1.3) / cw); i++) { const pi = Math.floor(i / CELLS), pj = Math.floor(j / CELLS), [s, k] = land.ranges[(j - pj * CELLS) * CELLS + i - pi * CELLS]; if (!k) continue; gl.uniform2f(u.uShift, pi * TX - cx, -pj * TZ - cy); gl.uniform1f(u.uDepth, pj * PERZ * CP - cd); gl.uniform2f(u.uOff, pi * PERX - cam.x, pj * PERZ - cam.z); gl.drawArrays(gl.POINTS, s, k); drawn.splats += k; } }
  gl.uniform1i(u.uMode, 2);
  for (const d of vis) { if (d === P && d.invT > 0 && Math.floor(d.invT * 12) & 1) continue; const m = mesh(d.sp, d.s); if (!m) continue; poseDino(d.def, d.anim, d.head, d.y, d.s); if (d === P) headM.set(mats.subarray(32, 48)); gl.uniform1i(u.uCls, d === P ? 4 : isFood(d) ? 6 : 7); gl.uniformMatrix4fv(u.uPart, false, mats); gl.uniform2f(u.uShift, Math.round(sx(d.x)), Math.round(sy(0, d.z))); gl.uniform1f(u.uDepth, d.z * CP - cd); gl.bindVertexArray(m.v); gl.drawArrays(gl.POINTS, 0, m.n); drawn.splats += m.n; }
  pBuf.n = 0; if (P.shell && !P.hidden) shellOn(P); const ns = pBuf.n; for (const p of parts) if (pBuf.n < MAXP) pBuf.put(p.x - cam.x, p.y, p.z - cam.z, 0, 0, 0, p.c, p.life < .15 ? 1 : p.size);
  if (pBuf.n) { gl.bindVertexArray(pV.v); gl.bindBuffer(gl.ARRAY_BUFFER, pV.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pBuf.bytes()); gl.uniform1i(u.uMode, 3); gl.uniform2f(u.uShift, sx(cam.x), sy(0, cam.z)); gl.uniform1f(u.uDepth, .05); if (ns) { gl.uniform1i(u.uCls, 4); gl.drawArrays(gl.POINTS, 0, ns); } gl.uniform1i(u.uCls, 5); if (pBuf.n > ns) gl.drawArrays(gl.POINTS, ns, pBuf.n - ns); drawn.splats += pBuf.n; }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, Hh); gl.disable(gl.DEPTH_TEST); gl.useProgram(PP.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tD); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tC); gl.uniform2f(PP.u.uRes, W, Hh); gl.uniform1f(PP.u.uDanger, danger); gl.uniform1f(PP.u.uHurt, hurtFx * .7); gl.uniform1f(PP.u.uWhite, white); gl.uniform1f(PP.u.uPulse, Math.sin(GAME.t * 9) > 0 ? 1 : 0); gl.bindVertexArray(pV.v); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
// the eggshell is a cracked cap that follows the head
const headM = new Float32Array(16);
function shellOn(p) { const m = headM, r = .19, step = clamp(.06 / (r * 1.3 * p.s), .1, .3); for (let a = 0; a < TAU; a += step) for (let b = .12 + ((a / TAU * 14 | 0) & 1) * .32; b < 1.6; b += step) { const x = Math.cos(a) * Math.cos(b) * r * 1.1 - .02, y = Math.sin(b) * r * 1.15 + .005, z = Math.sin(a) * Math.cos(b) * r; pBuf.put(p.x + m[0] * x + m[4] * y + m[8] * z + m[12] - GAME.cam.x, m[1] * x + m[5] * y + m[9] * z + m[13], p.z + m[2] * x + m[6] * y + m[10] * z + m[14] - GAME.cam.z, 0, 0, 0, hex(hash2(a * 5 | 0, b * 5 | 0) < .16 ? 0xc9a868 : z < -.06 || b < .4 ? 0xf6e3b0 : 0xffffff), 2); } }
// ───────────────────────── pixel letters, from Dino World
const FONT = { A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', 0: '75557', 1: '26227', 2: '61247', 3: '61216', 4: '55711', 5: '74616', 6: '34757', 7: '71122', 8: '75757', 9: '75716', '!': '22202', '.': '00002', ',': '00024', ':': '02020', '+': '02720', '?': '61202', "'": '22000', '%': '51245' };
const css = c => '#' + c.toString(16).padStart(6, '0'), WIDE = { M: [5, 17, 27, 21, 17, 17], W: [5, 17, 17, 21, 27, 17], N: [5, 17, 25, 21, 19, 17] };
const glyphW = ch => WIDE[ch] ? WIDE[ch][0] : 3, textW = (s, k) => ([...String(s)].reduce((a, c) => a + glyphW(c) + 1, 0) - 1) * k;
function text(s, x, y, c, k = 1, al = 0, g = hx) {
  s = String(s); const w = textW(s, k); x = Math.round(x - w * al); y = Math.round(y); const o = Math.max(1, k >> 1);
  const run = (ox, oy) => { let q = x + ox; for (const ch of s) { const wd = WIDE[ch], f = FONT[ch], n = glyphW(ch); if (wd || f) for (let r = 0; r < 5; r++) for (let b = 0; b < n; b++) if ((wd ? wd[r + 1] : f.charCodeAt(r) - 48) >> n - 1 - b & 1) g.fillRect(q + b * k, y + r * k + oy, k, k); q += (n + 1) * k; } };
  g.fillStyle = '#17131f'; for (const [a, b] of [[o, 0], [-o, 0], [0, o], [0, -o], [o, o], [-o, o], [0, o + 1]]) run(a, b); g.fillStyle = css(c); run(0, 0); return w;
}
