// ลมกระโชกและทรงต้นไม้ผ่านหน้าจอจริง   node qa/shot.mjs 1280 720 "scene=village&fresh&strict&q=mid" qa/galeui.js
import assert from 'assert';
export default async ({ ev, shot, wait }) => {
  const ok = (...n) => console.log('ผ่าน', ...n), say = (t) => ev(`(()=>{const b=[...document.querySelectorAll('.pn.r button')].find(b=>b.textContent===${JSON.stringify(t)});if(!b)throw new Error('ไม่พบปุ่ม ${t}');b.click()})()`), E = '__big', N = 'window.__big';
  const n = await ev("(()=>{const A=__naka,ed=A.ed,W=A.W,t=W.ents.filter(e=>e.model.sway&&!e.anim),b=t.filter(e=>e.def.col==='trunk').sort((a,b)=>b.r-a.r)[0];window.__big=b;ed.select(b);ed.piv=[b.p[0],b.p[1]+b.r*.9,b.p[2]];ed.dist=b.r*4.2;ed.pitch=.12;ed.apply();return [t.length,b.name]})()"); console.log('ต้นไม้', n); await wait(900);
  assert(await ev("document.querySelector('.pn.r').innerText.includes('ทรงต้นไม้')")); ok('แผงทรงต้นไม้'); await shot('gust-0'); await say('ลมกระโชก');
  const hi = await ev(`new Promise(r=>{const W=__naka.W,b=${N},t0=W.gale.t;let hi=0;const f=()=>{const l=Math.hypot(b.bd.x,b.bd.z);hi=Math.max(hi,l);W.gale.t-t0>6||hi>.1&&l>=hi*.98&&W.gale.t-t0>2.1?r(hi):requestAnimationFrame(f)};f()})`); assert(hi > 0.1, 'เอนน้อย ' + hi); ok('ต้นไม้เอน', hi.toFixed(3)); await shot('gust-1');
  await say('ค้างทรงนี้'); await wait(700); const b = await ev(`${N}.bend`); assert(Array.isArray(b) && Math.hypot(...b) > 0.03, b); const p = await ev(`[...${N}.pulse]`); await wait(900); assert.deepEqual(await ev(`[...${N}.pulse]`), p); ok('ค้างทรง', b); await shot('gust-2');
  const sv = await ev(`__naka.W.save().ents.filter(e=>e.bend).length`); assert.equal(sv, 1); await say('ปล่อยให้ไหว'); await wait(500); assert.equal(await ev(`${N}.bend`), null); await ev('__naka.ed.undo()'); await wait(400); assert.equal(await ev('__naka.W.ents.filter(e=>e.bend).length'), 1); ok('บันทึก ปล่อย และย้อนกลับ');
  assert.equal(await ev('__naka.R.gl.getError()'), 0); ok('ไม่มี error กราฟิก');
};
