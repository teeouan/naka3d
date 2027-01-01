// คลัง "ของสมจริง" ใน editor: รูปย่อ โหลดเมื่อกด วางลงฉาก บันทึก และโหลดไม่ได้   node qa/shot.mjs 1280 720 "scene=blank&fresh&strict&lock&q=low" qa/havenui.js
import assert from 'assert';
export default async ({ page, ev, shot, wait }) => {
  const ok = (...t) => console.log('ผ่าน', ...t), until = (f, ms = 60000) => page.waitForFunction(f, null, { timeout: ms });
  await ev("[...document.querySelectorAll('[data-g]')].find((b) => b.dataset.g === 'real').click()"); await until("document.querySelectorAll('[data-haven]').length === 39"); await wait(600); await shot('haven-lib');
  assert.equal(await ev('__naka.hvW?.size || 0'), 0, 'ยังไม่กดต้องไม่โหลด'); ok('39 ชิ้น ยังไม่โหลดโมเดล');
  const n = await ev('__naka.W.ents.length'); await ev("document.querySelector('[data-haven=ph_chest]').click()"); await until("__naka.W.defs.has('ph_chest') && __naka.ed.ghost"); await page.mouse.move(640, 420); await wait(400); await page.mouse.click(640, 420); await wait(600);
  assert.equal(await ev('__naka.W.ents.length'), n + 1); assert(await ev("__naka.W.save().ents.some((e) => e.k === 'ph_chest')")); assert.equal(await ev("document.querySelectorAll('[data-haven]').length"), 38); await shot('haven-put'); ok('กดแล้วโหลด วาง และอยู่ในไฟล์ฉาก');
  await page.route('**/haven/ph_cat.glb*', (r) => r.abort()); await ev("document.querySelector('[data-haven=ph_cat]').click()"); await wait(1500); assert.equal(await ev("document.querySelector('[data-haven=ph_cat]').disabled"), false); assert.equal(await ev("__naka.W.defs.has('ph_cat')"), false); ok('เน็ตหลุดแล้วกดใหม่ได้');
  await page.unroute('**/haven/ph_cat.glb*'); await ev("document.querySelector('[data-haven=ph_cat]').click()"); await until("__naka.W.defs.has('ph_cat')"); assert.equal(await ev('__naka.R.gl.getError()'), 0); ok('กดซ้ำแล้วโหลดได้');
};
