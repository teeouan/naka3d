// คลิปเทียบท่าเดินและท่ากระโดดชุดใหม่ ทีละ 4 แบบ มีหมายเลขกำกับ
//   SET=walk PAGE=0 node qa/shot.mjs 1280 720 "fresh&strict&lock&q=high&scene=blank" qa/motionui.js   (SET=walk|jump PAGE=0|1 · ONLY=0,12 ถ่ายบางเฟรม)
import assert from 'assert';
import { WALKS, JUMPS } from '../src/moves/motion.js';
export default async ({ page, ev, shot }) => {
  const set = process.env.SET || 'walk', pg = +(process.env.PAGE || 0), FPS = 24, only = process.env.ONLY?.split(',').map(Number), T = set === 'walk' ? WALKS : JUMPS, ids = Object.keys(T).slice(pg * 4, pg * 4 + 4), WHO = (process.env.WHO || 'phupha,phupha,phupha,phupha').split(',');
  const GAP = set === 'walk' ? 1.6 : 1.9;
  await ev(`(() => { const A = __naka, W = A.W; A.pause = true; document.getElementById('ui').hidden = true; A.ed.giz.svg.style.display = 'none'; A.ed.sel = []; W.ents.filter((x) => x.role === 'start').forEach((x) => { x.hidden = true; }); A.layout(); A.ed.rect = { x: 0, y: 0, w: innerWidth, h: innerHeight }; Object.assign(A.canvas.style, { left: 0, top: 0, width: innerWidth + 'px', height: innerHeight + 'px' }); A.R.Q = { ...A.R.Q, grass: 0 }; A.R.w = 0;
    W.env.hour = 9.5; W.env.paint = .6; const y = W.terrain.height(0, 0); window.Y = y; window.E = ${JSON.stringify(ids)}.map((id, i) => { const e = W.addSet(W.sets.get('p_' + ${JSON.stringify(WHO)}[i]).items.map((o) => ({ ...o, p: [(i - 1.5) * ${GAP}, y, 0], rot: [0, 38, 0] })))[0], ref = 'lib:${set === 'walk' ? 'w' : 'j'}:' + id; e.K = ${set === 'walk'} ? { walk: W.lib.clip(e.model, ref) } : { up: W.lib.clip(e.model, ref), air: W.lib.clip(e.model, ref + '.air'), land: W.lib.clip(e.model, ref + '.land') }; return e; });
    A.ed.piv = [0, y + ${set === 'walk' ? 0.78 : 1.42}, 0]; A.ed.dist = ${set === 'walk' ? 4.3 : 5.6}; A.ed.yaw = 0; A.ed.pitch = .05;
    // กระโดดตามค่าจริงในเกม: ความเร็วขึ้น 8.3 แรงโน้มถ่วง 22
    window.tick = (t) => { for (const e of E) { const P = e.anim; if (e.K.walk) { P.play(e.K.walk, { loop: true }); continue; } const u = t % 2.4 - 0.5, end = 2 * 8.3 / 22, h = u > 0 && u < end ? 8.3 * u - 11 * u * u : 0, v = 8.3 - 22 * u, ld = e.model.clips[e.K.land].dur; e.p[1] = Y + h; A.W.sync(e); if (u < 0 || u > end + ld) P.play(e.mv.idle, { fade: 0.2 }); else if (u >= end) P.play(e.K.land, { loop: false, fade: 0.05 }); else if (v > 1 && !(P.cur.c.name === e.K.up && P.cur.done) && P.cur.c.name !== e.K.air) P.play(e.K.up, { loop: false, fade: 0.06 }); else P.play(e.K.air, { loop: true, fade: 0.18 }); } };
    window.clock = 0; window.adv = (n) => { const R = A.R, f = R.render; R.render = (sc, cam) => R.camera(cam, R.w / R.h); for (let i = 0; i < n; i++) { clock += 1 / 60; tick(clock); A.time += 1 / 60; A.step(1 / 60); } R.render = f; }; })()`);
  assert(await ev('E.every((e) => Object.values(e.K).every(Boolean))'), 'ใส่ท่าไม่ได้'); console.log(ids.join(' '));
  await page.addStyleTag({ content: '.mvl{position:fixed;bottom:22px;transform:translateX(-50%);text-align:center;font:600 21px Sarabun,"Noto Sans Thai",sans-serif;color:#fff;background:#111c;padding:8px 14px;border-radius:10px;z-index:9999}.mvl b{color:#ffd45e;margin-right:8px;font-size:25px}' });
  await ev('adv(30)'); await ev('__naka.step(0.0001)');
  await page.evaluate((l) => { const C = __naka.ed.cam, k = innerHeight / 2 / Math.tan(C.fov / 2); l.forEach(([n, t], i) => { const d = document.createElement('div'); d.className = 'mvl'; const e = E[i]; d.style.left = innerWidth / 2 + (e.p[0] - C.p[0]) * k / Math.abs(e.p[2] - C.p[2]) + 'px'; const b = document.createElement('b'); b.textContent = n; d.append(b, t); document.body.append(d); }); }, ids.map((id, i) => [pg * 4 + i + 1, T[id][0]]));
  const N = +(process.env.N || (set === 'walk' ? 96 : 116)); let c = 0;
  for (let i = 0; i < N; i++) { const n = Math.round((i + 1) * 60 / FPS) - c; c += n; await ev(`adv(${n})`); if (only && !only.includes(i)) continue; await ev('__naka.step(0.0001)'); await shot(`mv-${set}${pg}-${String(i).padStart(3, '0')}`); }
  assert.equal(await ev('__naka.R.gl.getError()'), 0); console.log('ผ่าน ถ่าย', set, pg);
};
