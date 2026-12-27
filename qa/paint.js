// ต้นไม้สีน้ำ: ใกล้ กลาง ไกล และเวลาต่าง ๆ   node qa/shot.mjs 1100 1000 "fresh&strict&lock&q=high&scene=blank" qa/paint.js
import assert from 'assert'; import fs from 'fs';
const snap = async (ev, n) => { const u = await ev(`(() => { __naka.step(0.0001); return __naka.canvas.toDataURL('image/png'); })()`); fs.writeFileSync(`qa/shots/${n}.png`, Buffer.from(u.split(',')[1], 'base64')); };
export default async ({ ev }) => {
  await ev(`(() => { const A = __naka, W = A.W; A.pause = true; document.getElementById('ui').hidden = true; A.ed.giz.svg.style.display = 'none'; A.ed.sel = []; W.ents.filter((x) => x.role === 'start').forEach((x) => { x.hidden = true; }); A.layout(); A.ed.rect = { x: 0, y: 0, w: innerWidth, h: innerHeight }; Object.assign(A.canvas.style, { left: 0, top: 0, width: innerWidth + 'px', height: innerHeight + 'px' });
    const at = (k, x, z, s = 1, ry = 0) => W.addSet([{ k, p: [x, W.terrain.height(x, z), z], rot: [0, ry, 0], s: [s, s, s] }]); at('wc_oak', 0, 0, 1.25); at('wc_tall', -13, -9, 1.2, 40); at('wc_gold', 14, -12, 1.1, 90); at('wc_sakura', 24, -4, 1, 10); at('wc_bush', 4.6, 5.2, 1.1); at('wc_bush', 6.1, 4.2, 0.8, 80); at('oak_a', -24, -4, 1.2); for (let i = 0; i < 16; i++) at(['wc_oak', 'wc_tall'][i % 2], -46 + i * 6.2, -34 - (i * 7) % 13, 0.9 + (i % 4) * 0.12, i * 47);
    A.ed.update = () => {}; W.env.hour = 14.5; window.view = (p, t, fov) => { const Y = W.terrain.height(0, 0); p = [p[0], p[1] + Y, p[2]]; t = [t[0], t[1] + Y, t[2]]; const l = Math.hypot(...p.map((v, i) => t[i] - v)); Object.assign(A.ed.cam, { p, dir: p.map((v, i) => (t[i] - v) / l), fov }); for (let i = 0; i < 4; i++) { A.time += 1 / 60; A.step(1 / 60); } A.R.gl.finish(); return JSON.stringify(A.R.stat); }; })()`);
  const at = async (n, ...v) => { console.log(n, await ev(`view(${v.map((x) => JSON.stringify(x)).join()})`)); await snap(ev, 'wc-' + n); };
  await at('hero', [2, 1.5, 17], [0, 4.2, 0], 0.72); await at('bush', [6.5, 1.5, 9], [5, 0.7, 4.6], 0.6); await at('row', [0, 5, 34], [0, 4, -10], 0.8);
  await ev('__naka.W.env.hour = 17.9'); await at('dusk', [2, 1.5, 17], [0, 4.2, 0], 0.72); await ev('__naka.W.env.hour = 22'); await at('night', [2, 1.5, 17], [0, 4.2, 0], 0.72);
  assert.equal(await ev('__naka.R.gl.getError()'), 0); console.log('ผ่าน ต้นไม้สีน้ำ');
};
