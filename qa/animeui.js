// ภาพตัวละครอนิเมะในเอนจิน: รอบตัว ใบหน้า ท่าวิ่ง ยิง กลางวันและกลางคืน   node qa/shot.mjs 1000 1000 "fresh&strict&lock&q=high&scene=blank" qa/animeui.js
import assert from 'assert'; import fs from 'fs';
const snap = async (ev, n) => { const u = await ev(`(() => { __naka.step(0.0001); return __naka.canvas.toDataURL('image/png'); })()`); fs.writeFileSync(`qa/shots/${n}.png`, Buffer.from(u.split(',')[1], 'base64')); };
export default async ({ ev }) => {
  await ev(`(() => { const A = __naka, W = A.W; A.pause = true; document.getElementById('ui').hidden = true; A.ed.giz.svg.style.display = 'none'; A.ed.sel = [];
    W.ents.filter((x) => x.role === 'start').forEach((x) => { x.hidden = true; }); A.layout(); A.ed.rect = { x: 0, y: 0, w: innerWidth, h: innerHeight }; Object.assign(A.canvas.style, { left: 0, top: 0, width: innerWidth + 'px', height: innerHeight + 'px' });
    const y = W.terrain.height(0, 0); window.her = W.addSet(W.sets.get('p_pilot').items.map((o) => ({ ...o, p: [0, y, 0], rot: [0, 0, 0] })))[0]; window.Y = y; W.env.hour = 13;
    A.ed.update = () => {}; window.look = (deg, h, far, up = 0, fov = 0.35) => { const a = deg * Math.PI / 180, t = [0, y + h, 0], p = [Math.sin(a) * far, y + h + up * far, Math.cos(a) * far], l = Math.hypot(...p.map((v, i) => t[i] - v)); Object.assign(A.ed.cam, { p, dir: p.map((v, i) => (t[i] - v) / l), fov }); };
    window.pose = (n, t) => { if (!her.anim.play(n, { force: true, fade: 0.001 })) throw new Error('ไม่มีท่า ' + n); her.anim.prev = null; her.anim.fade = 1; her.hold = true; for (let i = 0; i < 50; i++) { her.anim.cur.t = Math.max(0, t - (49 - i) / 60); her.anim.update(0); A.time += 1 / 60; her.anim.extra.dress(her.M, A.ed.cam.p, A.time); } A.step(1 / 60); }; })()`);
  const at = async (name, n, t, ...c) => { await ev(`look(${c.join()}); pose('${n}', ${t}); look(${c.join()}); __naka.step(0.0001); __naka.R.gl.finish()`); await snap(ev, 'an-' + name); };
  for (const [k, d] of [['front', 0], ['q', 40], ['side', 90], ['back', 180]]) await at(k, 'Idle', 1, d, 0.88, 5.6);
  await at('face0', 'Idle', 0.8, 0, 1.55, 1.5); await at('face45', 'Idle', 0.8, 45, 1.55, 1.5); await at('face90', 'Idle', 0.8, 90, 1.55, 1.5);
  await at('run', 'Jog', 0.5, 60, 0.88, 5.6); await at('shot', 'Shot', 0.35, 50, 1.0, 5.2); await at('guard', 'Guarding', 0.5, -30, 1.0, 5.2);
  await ev('__naka.W.env.hour = 21'); await at('night', 'Idle', 1, 30, 0.88, 5.6);
  await ev('__naka.W.env.hour = 17.8'); await at('dusk', 'Idle', 1, 30, 0.88, 5.6);
  assert.equal(await ev('__naka.R.gl.getError()'), 0); console.log('ผ่าน ภาพอนิเมะ');
};
