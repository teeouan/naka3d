// เปิดด้วยลิงก์ &play แล้วยืนเฉย: เวลาต่อเฟรมต้องไม่ติดลบ ตัวละครต้องไม่ลอยหรือออกท่าเอง   node qa/shot.mjs 960 540 "fresh&strict&lock&q=low&scene=hero&me=kiri&play" qa/playlink.js
import assert from 'assert';
export default async ({ page, ev }) => {
  await page.addInitScript(() => { window.T = []; let A; Object.defineProperty(window, '__naka', { configurable: true, get: () => A, set: (v) => { A = v; const s = v.step.bind(v); v.step = (dt) => { s(dt); const P = v.playing && v.G.P; if (P) T.push([dt, P.ch.p[1] - v.W.terrain.height(P.ch.p[0], P.ch.p[2]), P.st]); }; } }); });
  await page.reload(); await page.waitForFunction('window.__ready && T.length > 25', null, { timeout: 150000, polling: 300 });
  const r = await ev(`({ n: T.length, dt: Math.min(...T.map((x) => x[0])), y: Math.max(...T.map((x) => x[1])), st: [...new Set(T.map((x) => x[2]))] })`); console.log(JSON.stringify(r));
  assert(r.dt > 0, 'เวลาติดลบ ' + r.dt); assert(r.y < 0.3, 'ตัวลอย ' + r.y); assert.deepEqual(r.st, ['move']); console.log('ผ่าน ลิงก์ &play ยืนนิ่งบนพื้น');
};
