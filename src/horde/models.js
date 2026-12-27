// ตัวแมลงของโหมดยิงฝูง ปั้นจากโค้ดทั้งหมด ไม่มีกระดูก: เชเดอร์ขยับขาและปีกเอง ทั้งฝูงจึงวาดได้ในคำสั่งเดียว
// หันหน้าไปทาง +z ฐานอยู่ที่ y = 0
import { boundsOf } from '../engine/gltf.js';
import { add, sub, mul, cross, norm } from '../engine/math.js';
const TAU = Math.PI * 2, mat = (o) => ({ name: '', base: [1, 1, 1, 1], metal: 0, rough: 0.5, map: null, mr: null, nm: null, nmScale: 1, em: [0, 0, 0], emMap: null, cut: 0, blend: false, two: false, gl: null, ...o });
class Clay {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.parts = []; this.from = 0; }
  /** ปิดกลุ่มผิวแล้วเริ่มกลุ่มใหม่ */
  skin(o) { const k = this.i.length; if (k > this.from) this.parts.push({ mat: mat(o), start: this.from, count: k - this.from }); this.from = k; return this; }
  /** ทรงรี c = สีบน d = สีล่าง · ribs = ลอนเปลือกตามยาว */
  egg(at, r, c, d = c, ribs = 0, m = 10, w = 16) {
    const b = this.p.length / 3;
    for (let i = 0; i <= m; i++) for (let k = 0; k <= w; k++) {
      const a = i / m * Math.PI, t = k / w * TAU, u = [Math.sin(a) * Math.cos(t), Math.sin(a) * Math.sin(t), Math.cos(a)], g = ribs ? 1 + 0.07 * Math.abs(Math.sin(a * ribs)) : 1, s = Math.max(0, Math.min(1, u[1] * 1.4 + 0.45));
      this.p.push(...at.map((v, j) => v + u[j] * r[j] * g)); this.n.push(...norm(u.map((v, j) => v / r[j]))); this.c.push(...d.map((v, j) => (v + (c[j] - v) * s) * (ribs ? 0.72 + 0.28 * Math.abs(Math.sin(a * ribs)) : 1)), 1);
    }
    for (let i = 0; i < m; i++) for (let k = 0; k < w; k++) { const a = b + i * (w + 1) + k, e = a + w + 1; this.i.push(a, e, a + 1, a + 1, e, e + 1); }
    return this;
  }
  /** ท่อนเรียวจาก a ไป b */
  limb(a, b, r0, r1, c, w = 7) {
    const z = norm(sub(b, a)), x = norm(cross(Math.abs(z[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], z)), y = cross(z, x), o = this.p.length / 3;
    for (const [q, r] of [[a, r0], [b, r1]]) for (let k = 0; k <= w; k++) { const t = k / w * TAU, n = add(mul(x, Math.cos(t)), mul(y, Math.sin(t))); this.p.push(...add(q, mul(n, r))); this.n.push(...n); this.c.push(...c, 1); }
    for (let k = 0; k < w; k++) { const e = o + k, f = e + w + 1; this.i.push(e, e + 1, f, e + 1, f + 1, f); } return this;
  }
  /** แผ่นปีกสองหน้า จากรายการจุดเรียงรอบ */
  fan(l, c) { for (const s of [1, -1]) { const o = this.p.length / 3, n = mul(norm(cross(sub(l[1], l[0]), sub(l[2], l[0]))), s); for (const q of l) { this.p.push(...q); this.n.push(...n); this.c.push(...c, 1); } for (let k = 1; k + 1 < l.length; k++) this.i.push(o, o + (s > 0 ? k : k + 1), o + (s > 0 ? k + 1 : k)); } return this; }
  /** move = {leg ก้าวขา, flap กระพือ, puff พองตัว} */
  done(move) {
    const pos = new Float32Array(this.p), bounds = boundsOf(pos), { min, max } = bounds;
    return { geo: { pos, nrm: new Float32Array(this.n), uv: new Float32Array(pos.length / 3 * 2), col: new Float32Array(this.c), jo: null, we: null, idx: Uint32Array.from(this.i), parts: this.parts }, bounds, skin: null, clips: {}, beast: { leg: 0, flap: 0, puff: 0, ...move, c: min.map((v, i) => (v + max[i]) / 2), e: min.map((v, i) => (max[i] - v) / 2 + 0.001) } };
  }
}
const eyes = (m, l, r, em) => { for (const [x, y, z] of l) for (const s of [-1, 1]) m.egg([x * s, y, z], [r, r, r], [1, 1, 1], [1, 1, 1], 0, 5, 8); return m.skin({ base: [0.05, 0.05, 0.05, 1], em, rough: 0.2 }); };
/** ขาหนึ่งคู่: โคน เข่า ปลาย */
const legs = (m, z, [x0, y0], [x1, y1], [x2, dz], r, c) => { for (const s of [-1, 1]) { const a = [x0 * s, y0, z], k = [x1 * s, y1, z + dz * 0.5], f = [x2 * s, 0, z + dz]; m.limb(a, k, r, r * 0.75, c).limb(k, f, r * 0.75, r * 0.15, c); } };

/** รังแมง วางในฉากเป็นจุดที่ฝูงโผล่ */
export function makeNest() {
  const m = new Clay(), A = [0.3, 0.12, 0.09], B = [0.07, 0.03, 0.04]; m.egg([0, 0.1, 0], [1.9, 0.75, 1.8], A, B, 5, 12, 22); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.3, r = 1.5; m.limb([Math.cos(a) * r, 0.1, Math.sin(a) * r], [Math.cos(a) * 1.05, 1.3 + (i % 3) * 0.35, Math.sin(a) * 1.05], 0.22, 0.03, B); }
  m.skin({ rough: 0.55 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, r = 0.75 + (i % 2) * 0.35; m.egg([Math.cos(a) * r, 0.72 - r * 0.12, Math.sin(a) * r], [0.24, 0.3, 0.24], [1, 1, 1], [1, 1, 1], 0, 7, 10); } const o = m.skin({ base: [0.5, 0.16, 0.04, 1], em: [1.6, 0.45, 0.06], rough: 0.25 }).done({}); delete o.beast; return o;
}
export function makeFoes() {
  const mite = new Clay(), A = [0.34, 0.09, 0.05], B = [0.05, 0.03, 0.035];
  mite.egg([0, 0.44, -0.22], [0.34, 0.27, 0.46], A, B, 4).egg([0, 0.41, 0.26], [0.23, 0.19, 0.24], [0.42, 0.13, 0.05], B).egg([0, 0.36, 0.5], [0.15, 0.12, 0.15], A, B);
  for (const [z, d] of [[0.26, 0.3], [0.04, 0.02], [-0.2, -0.32]]) legs(mite, z, [0.18, 0.4], [0.55, 0.62], [0.82, d], 0.05, B);
  for (const s of [-1, 1]) mite.limb([0.09 * s, 0.32, 0.6], [0.05 * s, 0.24, 0.84], 0.04, 0.008, [0.6, 0.45, 0.25]); mite.skin({ rough: 0.38 }); eyes(mite, [[0.08, 0.43, 0.59]], 0.035, [5, 1.6, 0.2]);

  const spit = new Clay(), C = [0.12, 0.3, 0.1], D = [0.05, 0.07, 0.04];
  spit.egg([0, 0.86, -0.3], [0.56, 0.62, 0.66], [0.3, 0.62, 0.08], D, 3).egg([0, 0.62, 0.42], [0.32, 0.28, 0.36], C, D).egg([0, 0.68, 0.8], [0.2, 0.17, 0.22], C, D);
  for (const [z, d] of [[0.42, 0.4], [0.05, 0], [-0.4, -0.4]]) legs(spit, z, [0.28, 0.58], [0.85, 0.95], [1.15, d], 0.075, D);
  spit.limb([0, 0.64, 0.92], [0, 0.56, 1.18], 0.1, 0.06, [0.5, 0.65, 0.2]).skin({ rough: 0.3 });
  for (const [x, y, z] of [[0.3, 1.2, -0.1], [-0.22, 1.3, -0.45], [0.12, 1.32, -0.62], [-0.38, 1.05, -0.05]]) spit.egg([x, y, z], [0.14, 0.14, 0.14], [1, 1, 1], [1, 1, 1], 0, 6, 9); spit.skin({ base: [0.2, 0.5, 0.05, 1], em: [0.5, 1.5, 0.1], rough: 0.25 }); eyes(spit, [[0.11, 0.78, 0.93]], 0.04, [4, 3, 0.3]);

  const fly = new Clay(), E = [0.1, 0.16, 0.36], F = [0.04, 0.05, 0.1];
  fly.egg([0, 0.4, -0.38], [0.17, 0.16, 0.44], E, F, 4).egg([0, 0.44, 0.1], [0.21, 0.2, 0.25], [0.14, 0.24, 0.5], F).egg([0, 0.42, 0.4], [0.15, 0.14, 0.15], E, F).limb([0, 0.4, -0.76], [0, 0.26, -1.02], 0.05, 0.006, [0.7, 0.5, 0.2]);
  for (const z of [0.2, 0.02, -0.12]) for (const s of [-1, 1]) fly.limb([0.1 * s, 0.3, z], [0.17 * s, 0.05, z - 0.14], 0.022, 0.008, F, 5); fly.skin({ rough: 0.32, metal: 0.2 });
  for (const s of [-1, 1]) { fly.fan([[0.12 * s, 0.56, 0.18], [0.75 * s, 0.68, 0.36], [1.15 * s, 0.66, 0.18], [1.02 * s, 0.6, -0.08], [0.45 * s, 0.56, -0.08]], [0.35, 0.7, 0.9]); fly.fan([[0.12 * s, 0.54, 0], [0.7 * s, 0.6, -0.14], [0.78 * s, 0.56, -0.44], [0.4 * s, 0.53, -0.4]], [0.25, 0.5, 0.75]); }
  fly.skin({ rough: 0.2, em: [0.03, 0.12, 0.18] }); eyes(fly, [[0.09, 0.47, 0.49]], 0.05, [0.4, 3, 5]);
  const orb = new Clay().egg([0, 0, 0], [1, 1, 1], [1, 1, 1], [1, 1, 1], 0, 8, 12).skin({ base: [0.3, 0.7, 0.06, 1], em: [1, 3, 0.2] }).done({}); delete orb.beast;
  return { mite: mite.done({ leg: 0.22 }), spit: spit.done({ leg: 0.12, puff: 0.05 }), fly: fly.done({ flap: 0.24 }), orb };
}
