// เท้าแนบพื้น: โครงขาจำลองบนพื้นราบ พื้นเอียง และขั้นบันได   node qa/stand.test.mjs
import { Animator } from '../src/engine/anim.js';
let bad = 0; const ok = (n, c, x = '') => { console.log(c ? 'ผ่าน' : 'FAIL', n, x); if (!c) bad++; };
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], J = [], names = new Map(), add = (name, parent, t) => { names.set(name, J.length); J.push({ name, parent, t, r: [0, 0, 0, 1], s: [1, 1, 1] }); return J.length - 1; };
const hip = add('hips', -1, [0, 0.9, 0]); for (const [s, x] of [['l', 0.12], ['r', -0.12]]) { const u = add('upperleg.' + s, hip, [x, 0, 0]), l = add('lowerleg.' + s, u, [0, -0.42, 0.06]), f = add('foot.' + s, l, [0, -0.42, -0.06]); add('toes.' + s, f, [0, -0.04, 0.12]); } add('spine', hip, [0, 0.2, 0]);
const model = { scale: 1, lift: 0, clips: { idle: { dur: 1, ch: [] } }, skin: { joints: J, names, pal: J.map((_, j) => ({ j, ibm: new Float32Array(I) })) } };
const run = (h, w = 1, n = 90) => { const A = new Animator(model); A.play('idle'); for (let i = 0; i < n; i++) { A.update(1 / 60); A.stand(h, w, 1 / 60); } return A; }, y = (A, k) => A.bone(k)[1], L = (A, a, b) => Math.hypot(...A.bone(a).map((v, i) => v - A.bone(b)[i])), base = run(() => 0), f0 = y(base, 'foot.l');
ok('พื้นราบไม่เปลี่ยนท่า', Math.abs(f0 - 0.06) < 1e-6 && Math.abs(y(base, 'hips') - 0.9) < 1e-6);
for (const [n, h] of [['พื้นเอียงข้าง', (x) => x * 0.6], ['พื้นเอียงหน้า', (x, z) => z * 0.5 + 0.05], ['ขั้นบันได', (x) => (x > 0 ? 0.22 : 0)], ['ขอบต่ำ', (x) => (x > 0 ? 0 : -0.25)]]) {
  const A = run(h), e = ['l', 'r'].map((s) => { const p = A.bone('foot.' + s); return Math.abs(p[1] - f0 - h(p[0], p[2])); }), len = ['l', 'r'].every((s) => Math.abs(L(A, 'upperleg.' + s, 'lowerleg.' + s) - L(base, 'upperleg.l', 'lowerleg.l')) < 1e-4 && Math.abs(L(A, 'lowerleg.' + s, 'foot.' + s) - L(base, 'lowerleg.l', 'foot.l')) < 1e-4);
  ok(n + ': เท้าทั้งสองแตะพื้น', Math.max(...e) < 0.006, e.map((v) => v.toFixed(4)).join(' ')); ok(n + ': กระดูกไม่ยืด', len); ok(n + ': เข่ายังงอไปข้างหน้า', ['l', 'r'].every((s) => A.bone('lowerleg.' + s)[2] > 0.03)); ok(n + ': ฝ่าเท้าแนบตามพื้น', ['l', 'r'].every((s) => { const t = A.bone('toes.' + s), f = A.bone('foot.' + s); return Math.abs((t[1] - h(t[0], t[2])) - (f[1] - h(f[0], f[2])) + 0.04) < 0.016; }));
}
{ const A = run((x) => x * 0.6, 0); ok('ลอยอยู่ไม่ดัดขา', Math.abs(y(A, 'foot.l') - f0) < 1e-6); const B = run(() => -5); ok('เหวลึกไม่ฉีกขา', Number.isFinite(y(B, 'foot.l')) && y(B, 'hips') > 0.4, y(B, 'hips').toFixed(2)); }
console.log(bad ? `ไม่ผ่าน ${bad}` : 'ผ่านทั้งหมด'); process.exit(bad ? 1 : 0);
