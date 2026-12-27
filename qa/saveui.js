// ฉากที่เก็บไว้เสียหาย: ต้องเปิดตัวอย่างแทน เก็บของเดิม และไม่ถูกทับ   node qa/shot.mjs 1280 720 "strict&lock&q=low&scene=blank" qa/saveui.js
import assert from 'assert';
export default async ({ page, ev, shot }) => {
  for (const raw of ['{"naka":1,"ents":[', JSON.stringify({ naka: 9, ents: [] }), JSON.stringify({ naka: 1, ents: 5 })]) {
    await ev(`(__naka.need = false, localStorage.setItem('naka.scene.blank', ${JSON.stringify(raw)}), 1)`); await page.reload(); await page.waitForFunction('window.__ready || window.__err', null, { timeout: 180000 });
    const o = await ev(`(() => { const A = __naka; A.pause = true; const d = document.querySelector('[role=dialog][aria-label="เปิดฉากเดิมไม่ได้"]'); A.dirty(); A.flush(); return { d: !!d, bad: localStorage.getItem('naka.scene.blank.bad'), now: JSON.parse(localStorage.getItem('naka.scene.blank')).naka, n: A.W.ents.length }; })()`); assert(o.d, 'ไม่มีกล่องแจ้ง'); assert.equal(o.bad, raw); assert.equal(o.now, 1); await shot('save-bad');
  } console.log('ผ่าน กู้ฉากเสีย');
};
