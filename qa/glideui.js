// ฉากร่อนผ่านหน้าเว็บ   node qa/shot.mjs 1280 720 "scene=glide&fresh&strict&lock&q=low" qa/glideui.js
import assert from 'assert';
export default async ({ page, ev, shot, wait }) => {
  assert.equal(await ev('__naka.missing'), 0); await wait(800); await shot('glide-edit'); await ev('__naka.play()'); assert.equal(await ev('__naka.playing'), true); await ev('__naka.pause = true');
  const run = (s, a) => ev(`(() => { const A = __naka; A.inputG.auto = ${!!a}; for (let i = 0; i < ${s} * 60; i++) { A.G.update(1 / 60, A.input.read()); A.fx.update(1 / 60, A.G.cam.p); } A.step(1 / 60); return A.G.at; })()`);
  await page.keyboard.down('ArrowRight'); await run(1); assert(await ev('__naka.G.g.yaw') > 0.3, 'กดขวาแล้วไม่เลี้ยว'); await page.keyboard.up('ArrowRight'); await ev('__naka.G.reset()'); await run(4.5, true); await shot('glide-play'); await run(5, true); await shot('glide-mid'); for (let i = 0; i < 60 && !(await ev('__naka.G.done')); i++) await run(0.25, true); assert.equal(await ev('__naka.G.got'), 9, 'ลอดไม่ครบ'); await shot('glide-end');
  await ev('__naka.G.reset(); __naka.inputG.auto = false'); if (await ev('__naka.touch')) { const b = await page.locator('.gdv').boundingBox(); assert(b && b.width >= 80, 'ปุ่มดิ่งไม่โผล่'); }
  await ev('__naka.pause = false; __naka.stop()'); assert.equal(await ev('__naka.playing'), false); assert.equal(await ev('__naka.scene.parts === __naka.fx'), true, 'อนุภาคไม่คืนที่เดิม'); assert.equal(await ev('__naka.R.gl.getError()'), 0); console.log('ALL OK');
};
