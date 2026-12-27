// แผ่นภาพท่ามือเปล่า ท่าละ 8 จังหวะ   node qa/shot.mjs 480 480 "fresh&strict&lock&q=low&scene=blank" qa/fistui.js
import assert from 'assert'; import fs from 'fs';
export default async ({ ev }) => {
  fs.mkdirSync('qa/shots', { recursive: true });
  await ev(`(() => { const A = __naka, W = A.W; A.pause = true; document.getElementById('ui').hidden = true; A.ed.giz.svg.style.display = 'none'; A.ed.sel = [];
    W.ents.filter((x) => x.role === 'start').forEach((x) => { x.hidden = true; }); A.layout(); A.ed.rect = { x: 0, y: 0, w: innerWidth, h: innerHeight }; Object.assign(A.canvas.style, { left: 0, top: 0, width: innerWidth + 'px', height: innerHeight + 'px' });
    const y = W.terrain.height(0, 0); window.him = W.addSet(W.sets.get('p_fighter').items.map((o) => ({ ...o, p: [0, y, 0], rot: [0, 0, 0] })))[0]; W.env.hour = 13; him.hold = true; A.ed.update = () => {};
    window.sheet = (move, deg) => { const n = W.lib.clip(him.model, 'lib:a:fist.' + move), d = him.model.clips[n].dur, S = 300, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = S * 8; c.height = S; const a = deg * Math.PI / 180, t = [0, y + 1.15, 0], p = [Math.sin(a) * 7.6, y + 1.5, Math.cos(a) * 7.6], l = Math.hypot(...p.map((v, i) => t[i] - v)); Object.assign(A.ed.cam, { p, dir: p.map((v, i) => (t[i] - v) / l), fov: 0.42 });
      him.anim.play(n, { force: true, loop: false, fade: 0.001 }); him.anim.prev = null; him.anim.fade = 1; for (let i = 0; i < 8; i++) { him.anim.cur.t = d * i / 7.2; him.anim.cur.done = false; him.anim.update(0); A.step(0.0001); A.R.gl.finish(); g.drawImage(A.canvas, 0, 0, A.canvas.width, A.canvas.height, i * S, 0, S, S); } return c.toDataURL('image/png'); }; })()`);
  for (const m of ['cross', 'high', 'flip', 'drop', 'brake']) for (const d of [90, 25]) fs.writeFileSync(`qa/shots/fs-${m}-${d}.png`, Buffer.from((await ev(`sheet('${m}', ${d})`)).split(',')[1], 'base64'));
  assert.equal(await ev('__naka.R.gl.getError()'), 0); console.log('ผ่าน แผ่นท่ามือเปล่า');
};
