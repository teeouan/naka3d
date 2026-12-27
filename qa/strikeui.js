// ลานลองสกิลผ่านหน้าจอจริง: ทุกท่าคอมไพล์และวาดได้ หุ่นโดน เลือกท่า แตะพื้น ความเร็ว ออกแล้วกลับเข้าได้   node qa/shot.mjs 1280 720 "scene=strike&fresh&strict&lock&q=low" qa/strikeui.js
import assert from 'assert';
export default async ({ page, ev, shot }) => {
  await ev(`(()=>{const A=__naka;A.pause=true;A.play();window.adv=(n)=>{const R=A.R,f=R.render;R.render=(sc,c)=>R.camera(c,R.w/R.h);for(let i=0;i<n;i++)A.step(1/60);R.render=f}})()`); assert.equal(await ev('__naka.playing'), true);
  const ids = await ev("[...document.querySelectorAll('#sk .skl .bt')].map(b=>b.dataset.k)"); assert.equal(ids.length, 11);
  for (const id of ids) { await page.click(`#sk [data-k="${id}"]`); assert.equal(await ev('__naka.G.id'), id); for (const n of [40, 70, 70]) { await ev(`adv(${n});__naka.step(0.0001)`); assert.equal(await ev('__naka.R.gl.getError()'), 0, id); } await ev('adv(160)'); assert(await ev('__naka.G.foes.some(f=>f.hits>0)'), id + ' ไม่โดนหุ่น'); }
  await ev("__naka.G.pick('crownfall')"); await ev('adv(20)'); const w = await ev('[innerWidth,innerHeight]'), touch = await ev('__naka.touch'); await (touch ? page.touchscreen.tap(w[0] * 0.6, w[1] * 0.42) : page.mouse.click(w[0] * 0.6, w[1] * 0.42)); await ev('adv(2)'); const p = await ev('__naka.G.K.on[0].p'); assert(Math.hypot(p[0], p[2]) > 0.3, 'แตะพื้นแล้วไม่ย้ายจุด'); await page.click('#sk .skh .bt:nth-of-type(2)'); assert.equal(await ev('__naka.G.K.on[0].rate'), 0.5);
  const out = await ev("[...document.querySelectorAll('#sk .skb,#sk .stx')].map(e=>e.getBoundingClientRect()).filter(r=>r.left<0||r.right>innerWidth+1||r.bottom>innerHeight+1).length"); assert.equal(out, 0); await ev('adv(60);__naka.step(0.0001)'); await shot('strike-ui');
  await ev('__naka.stop()'); assert.equal(await ev("document.getElementById('sk').hidden"), true); await ev('__naka.play();adv(40)'); assert(await ev('__naka.G.K.on.length>0')); console.log('ผ่าน ลานลองสกิล', w.join('x'));
};
