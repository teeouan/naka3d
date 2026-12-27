// ภาพพิกเซลตอนเล่น และแผนที่ฉากส่งออก   node qa/shot.mjs 1280 720 "fresh&strict&lock&q=low&scene=pixel" qa/pixelui.js
import assert from 'assert'; import fs from 'fs';
export default async ({ ev }) => {
  const save = (n, u) => fs.writeFileSync(`qa/shots/${n}.png`, Buffer.from(u.split(',')[1], 'base64')), snap = async (n) => save('px-' + n, await ev(`(() => { __naka.step(0.0001); return __naka.canvas.toDataURL('image/png'); })()`));
  await ev(`(() => { const A = __naka; A.pause = true; A.play(); window.go = (s, o = {}) => { const r = A.input.read; A.input.read = () => ({ x: 0, y: 0, hit: {}, ...o }); for (let i = 0; i < s * 30; i++) { const f = A.R.render; if (i < s * 30 - 1) A.R.render = () => {}; A.step(1 / 30); A.R.render = f; } A.input.read = r; }; const y = A.W.terrain.height(0, 15); A.G.warp([0, y + .1, 15]); go(1); })()`);
  const st = JSON.parse(await ev(`JSON.stringify({ iso: A = __naka.G.iso, o: __naka.G.cam.ortho, k: __naka.R.pix?.k, w: __naka.R.w, h: __naka.R.h, ow: __naka.R.ow, oh: __naka.R.oh, dy: __naka.G.cam.dir[1] })`.replace('iso: A =', 'iso:'))); console.log(JSON.stringify(st)); assert(st.iso && st.o && Math.abs(st.dy + 0.5) < 1e-9 && st.k >= 2 && st.w * st.k >= st.ow, 'โหมดพิกเซล'); await snap('start');
  // เดินขึ้นบนจอต้องไปทางที่กล้องมอง และภาพคมเป็นบล็อกตามเท่าที่ขยาย
  const a = await ev('[...__naka.G.P.c]'); await ev('go(0.8, { y: 1 })'); const b = await ev('[...__naka.G.P.c]'); assert((b[0] - a[0]) < -0.5 && (b[2] - a[2]) < -0.5, 'ทิศเดิน ' + [b[0] - a[0], b[2] - a[2]]);
  await ev(`__naka.G.spin(1); go(1.5)`); assert(Math.abs(await ev('__naka.G.yaw') - Math.PI * 0.75) < 0.01, 'หมุนกล้อง'); await snap('turn'); await ev(`__naka.G.spin(-1); go(1.5)`);
  await ev(`(() => { const A = __naka, e = A.W.ents.find((q) => q.name === 'ช่างเพิ่ม'); A.G.warp([e.c[0] - 1.4, A.W.terrain.height(e.c[0] - 1.4, e.c[2]) + .1, e.c[2] + .6]); go(1); })()`); await snap('smith');
  await ev(`__naka.W.env.hour = 21.5; go(.2)`); await snap('night'); await ev(`__naka.W.env.hour = 14.6; __naka.stop()`); assert(await ev('!__naka.G.cam || !__naka.playing')); await ev('__naka.step(0.0001)'); assert.equal(await ev('__naka.R.pix'), null, 'editor กลับเป็นภาพปกติ');
  const f = JSON.parse(await ev(`(async () => { __naka.ed.piv = [8, 4, 12]; const l = await __naka.exportMaps(); return JSON.stringify(l.map(([n, b]) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return [n, btoa(s)]; })); })()`)); fs.mkdirSync('qa/shots/maps', { recursive: true }); for (const [n, b] of f) fs.writeFileSync('qa/shots/maps/' + n, Buffer.from(b, 'base64')); assert.equal(f.length, 6);
  await ev('__naka.step(0.0001)'); assert.equal(await ev('__naka.R.gl.getError()'), 0); console.log('ผ่าน ภาพพิกเซล');
};
