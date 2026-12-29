// ฉากมืดในเบราว์เซอร์   node qa/shot.mjs 960 540 "scene=dark&fresh&strict&lock&q=low" qa/torchui.js
import assert from 'assert';
export default async ({ page, ev, wait, shot }) => {
  const ok = (n) => console.log('ผ่าน', n), lum = () => ev(`(() => { const R = __naka.R, g = R.gl; __naka.pause = true; __naka.step(0.016); const w = g.drawingBufferWidth, h = g.drawingBufferHeight, b = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, b); let s = 0; for (let i = 0; i < b.length; i += 4) s += b[i] + b[i + 1] + b[i + 2]; return s / (w * h * 3); })()`);
  assert.equal(await ev('__naka.R.xd'), '', 'หน้า editor ต้องใช้แสงปกติ'); await ev(`document.querySelector('.play').click()`); await wait(800); await ev(`document.querySelector('#fh .lobby .pri').click()`); await wait(1500);
  await ev(`(() => { const A = __naka, G = A.G; G.judge = () => {}; for (const a of G.list) if (a.ai) a.ai = { at: 1e9, wait: 1e9, calm: 1e9, goal: null }; G.phase = 'live'; G.clock = 90; A.hud.close?.(false); })()`); await wait(1500);
  assert.equal(await ev('__naka.R.xd'), 'TORCH BODYCAM'); assert(await ev('!!__naka.scene.torch')); const a = await lum(); await shot('torch-on'); ok('เปิดไฟฉาย ' + a.toFixed(1));
  await ev(`dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyL' }))`); const b = await lum(); await shot('torch-off'); assert(a > b * 1.15, `ปิดไฟแล้วต้องมืดลง ${a} ${b}`); ok('กด L ปิดไฟ ' + b.toFixed(1));
  await ev(`__naka.pause = false; __naka.stop()`); await wait(800); assert.equal(await ev('__naka.R.xd'), ''); assert.equal(await ev('__naka.scene.torch'), null); await shot('torch-editor'); ok('หยุดเล่นแล้วแสงกลับปกติ');
  await ev(`(() => { const A = __naka; A.W.rules = null; A.W.env.hour = 1; A.W.env.torch = 1; A.W.env.body = 0; A.play(); })()`); await wait(2500); assert.equal(await ev('__naka.R.xd'), 'TORCH'); await lum(); await shot('torch-third'); assert.equal(await ev('__naka.R.gl.getError()'), 0); ok('มุมมองบุคคลที่สาม');
};
