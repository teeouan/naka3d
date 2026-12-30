// ตัววาดภาพ: เครื่องที่ไม่มี WebGPU ต้องถอยไป WebGL2 เอง เลือกในแผงฉากได้ และ Rust เปิดอยู่
// node qa/shot.mjs 1280 720 "scene=lab&fresh&strict&lock&tiny&q=low&gpu=1" qa/gpuui.js
import assert from 'assert';
export default async ({ page, ev, wait, shot }) => {
  assert.equal(await ev('!!__naka.R.gl.gpu'), false); assert(await ev('!!__naka.gpuNo')); assert(await ev('!!__naka.CORE.on')); console.log('ผ่าน ถอยไป WebGL2 เอง', await ev('__naka.gpuNo'));
  const sel = 'select[aria-label="ตัววาดภาพ"]'; await ev("__naka.ed.sel=[];__naka.ed.ui.rkey=null;__naka.ed.ui.selection()"); await wait(300); assert.equal(await ev(`document.querySelector('${sel}').value`), '0'); assert(await ev("/ใช้ WebGL2 อยู่/.test(document.getElementById('ui').textContent)"));
  await page.selectOption(sel, '1'); await wait(200); assert.equal(await ev("localStorage.getItem('naka.gpu')"), '1'); assert(await ev("/โหลดหน้านี้ใหม่/.test(document.body.textContent)")); await shot('gpu-dialog'); console.log('ผ่าน เลือกในแผงแล้วจำค่าและถามก่อนโหลดใหม่');
  await ev("localStorage.setItem('naka.gpu','0')"); await ev('__naka.play()'); await wait(1500); assert(await ev('__naka.playing')); console.log('ผ่าน เล่นได้');
};
