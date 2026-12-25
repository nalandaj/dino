/* worker.js: builds the land and every dino model off the main thread, so the game never stalls on a phone. */
'use strict';
importScripts('core.js', 'dinos-first.js', 'dinos-play.js', 'dinos-wild.js', 'land.js');
const send = (id, bytes, more) => { const b = bytes.slice(); postMessage({ id, bytes: b, ...more }, [b.buffer]); };
onmessage = e => {
  { const p = LAND.plants(); send('plants', p.bytes, { ranges: p.ranges, solids: p.solids }); } send('ground', LAND.ground());
  for (const [sp, k] of e.data) { const m = SPECIES[sp]; send(sp + k, sculpt(m.parts(), m.paint, H / (m.S * k)).bytes()); }
};
