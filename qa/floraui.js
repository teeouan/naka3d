// พรรณไม้เมืองร้อน: ถ่ายทุกต้นระยะใกล้ และเทียบสามระยะ   node qa/shot.mjs 1280 720 "fresh&strict&lock&q=mid&scene=blank" qa/floraui.js
import assert from 'assert';
export default async ({ ev, shot, wait }) => {
  const keys = ['coconut', 'banana', 'banyan', 'bodhi', 'mango', 'poinciana', 'palash', 'canepalm', 'mangrove', 'hibiscus', 'sugarcane', 'monstera', 'taro', 'lotus', 'strelitzia'];
  assert.equal(await ev('!!__naka.hasFlora'), false, 'ยังไม่ใช้ต้องยังไม่โหลด'); await ev('__naka.flora().then(() => 1)');
  await ev(`(() => { const A = __naka, W = A.W; window.put = (l) => { A.load(A.SC.blank[0](W)); W.env.hour = 9.5; for (const [k, x, z, s] of l) W.add({ k, p: [x, W.terrain.height(x, z), z], rot: [0, 0, 0], s: [s || 1, s || 1, s || 1] }); }; window.look = (x, y, z, d, yaw, pitch) => { A.ed.piv = [x, y, z]; A.ed.dist = d; A.ed.yaw = yaw; A.ed.pitch = pitch; }; })()`);
  for (const k of keys) {
    const b = await ev(`(() => { const m = __naka.W.defs.get('${k}').model.bounds; return { lo: m.min, hi: m.max }; })()`), h = b.hi[1], w = Math.max(b.hi[0] - b.lo[0], b.hi[2] - b.lo[2]);
    await ev(`put([['${k}', 0, 0]]); look(0, __naka.W.terrain.height(0, 0) + ${h * 0.48}, 0, ${Math.max(h, w * 0.75) * 1.5}, 0.5, 0.12)`); await wait(700); await shot('fl-' + k); console.log(k, 'สูง', h.toFixed(1), 'กว้าง', w.toFixed(1), 'ต่ำสุด', b.lo[1].toFixed(2));
  }
  // ป่าเต็มจอ: วัดจำนวนสามเหลี่ยม
  await ev(`(() => { const l = [], K = ['coconut', 'banyan', 'mango', 'poinciana', 'palash', 'banana', 'canepalm', 'hibiscus']; let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) l.push([K[i % 8], r() * 90 - 45, r() * 90 - 45, 0.8 + r() * 0.4]); put(l); look(0, 4, 10, 48, 0.4, 0.2); })()`); await wait(1500); await shot('fl-forest');
  const st = await ev('({ ...__naka.R.stat })'); console.log('ป่า 90 ต้น', JSON.stringify(st)); assert(st.tris < 3e6, 'หนักเกิน');
};
