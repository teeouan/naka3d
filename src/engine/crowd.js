// กองทัพนับพัน: อบท่าทั้งหมดเป็นตารางกระดูกครั้งเดียว แล้วให้การ์ดจออ่านเฟรมของแต่ละคนเอง
// ฝั่ง JS เหลือแค่ตำแหน่ง ทิศ และเลขเฟรมต่อคน จึงไม่ติดเพดาน 48 ตัวของตัวละครปกติ · ไม่แตะ WebGL
import { Animator } from './anim.js';
import { CORE } from './core.js';
import { slimNow } from './slim.js';
export const CROWDW = 1024, FPS = 30, STRIDE = 31;
/** อบคลิปเป็นแถวเมทริกซ์ 3x4 ต่อกระดูกต่อเฟรม · list = [[ชื่อ, วนไหม], ...] */
export function bake(model, list) {
  const np = model.skin.pal.length, clips = {}, rows = []; let at = 0; const on = CORE.on; CORE.on = null; // ท่าชุดนี้ใช้ครั้งเดียว ไม่ต้องอัปเข้า Rust
  try {
    for (const [name, loop = true, as = name] of list) {
      const a = new Animator(model), st = a.play(name, { loop: false, fade: 0 }); if (!st) throw new Error('ไม่มีท่า ' + name); const dur = st.c.dur, n = Math.max(2, Math.round(dur * FPS) + (loop ? 0 : 1));
      for (let i = 0; i < n; i++) { st.t = loop ? i / n * dur : i / (n - 1) * dur; a.update(0); const o = new Float32Array(np * 12); for (let j = 0; j < np; j++) for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o[j * 12 + r * 4 + c] = a.pal[j * 16 + c * 4 + r]; rows.push(o); }
      clips[as] = { at, n, dur, loop, id: Object.keys(clips).length }; at += n;
    }
  } finally { CORE.on = on; }
  const h = Math.ceil(at * np * 3 / CROWDW), data = new Float32Array(CROWDW * h * 4); rows.forEach((r, i) => data.set(r, i * np * 12)); return { np, frames: at, h, data, clips, list: Object.values(clips) };
}
/** ทหารหนึ่งแบบ: โมเดลเต็ม และรุ่นลดสามเหลี่ยมสำหรับระยะกลางกับไกล (ต้องรอ slimReady ก่อน) */
export function troop(model, list, tris = [900, 260]) {
  const L = [model, ...tris.map((n, i) => { const m = { ...model, geo: { ...model.geo, parts: model.geo.parts.map((p) => ({ ...p, low: undefined })) }, vao: null, buf: null }; slimNow(m, n, i > 0); return m; })]; return { model, lods: L, bake: bake(model, list) };
}
const inside = (P, x, y, z, r) => { for (const p of P) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false; return true; };
export class Crowd {
  /** kinds = [troop()] · max = จำนวนคนสูงสุด */
  constructor(kinds, max) {
    Object.assign(this, { kinds, max, n: 0, near: 13, mid: 34, count: 0, gap: 1.15 }); const F = (k) => new Float32Array(max * k);
    this.p = F(3); this.q = F(4); this.s = F(1).fill(1); this.tint = F(4); this.kind = new Uint8Array(max); this.on = new Uint8Array(max); this.dis = F(1);
    this.ca = new Uint8Array(max); this.cb = new Uint8Array(max); this.ta = F(1); this.tb = F(1); this.sp = F(1).fill(1); this.mix = F(1).fill(0); this.fade = F(1).fill(6);
    this.I = new Float32Array(max * STRIDE); this.bin = new Uint8Array(max); this.runs = []; this.v = 0;
  }
  clear() { this.n = 0; this.on.fill(0); this.mix.fill(0); this.dis.fill(0); }
  add(x, y, z, yaw, kind = 0, clip = null) { if (this.n >= this.max) return -1; const i = this.n++; this.p.set([x, y, z], i * 3); this.q.set([0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], i * 4); this.tint.set([1, 1, 1, 0], i * 4); this.kind[i] = kind; this.on[i] = 1; this.s[i] = 1; this.sp[i] = 1; this.mix[i] = 0; this.dis[i] = 0; this.ca[i] = clip == null ? 0 : this.kinds[kind].bake.clips[clip].id; this.ta[i] = 0; return i; }
  /** เปลี่ยนท่า ผสมจากท่าเดิมใน fade วินาที · at = เริ่มที่วินาทีไหน */
  play(i, clip, { speed = 1, fade = 0.16, at = 0, force = false } = {}) { const id = this.kinds[this.kind[i]].bake.clips[clip].id; if (id === this.ca[i] && !force) { this.sp[i] = speed; return; } this.cb[i] = this.ca[i]; this.tb[i] = this.ta[i]; this.ca[i] = id; this.ta[i] = at; this.sp[i] = speed; this.mix[i] = fade > 0 ? 1 : 0; this.fade[i] = fade > 0 ? 1 / fade : 0; }
  is(i, clip) { return this.kinds[this.kind[i]].bake.clips[clip].id === this.ca[i]; }
  face(i, yaw) { const o = i * 4; this.q[o] = 0; this.q[o + 1] = Math.sin(yaw / 2); this.q[o + 2] = 0; this.q[o + 3] = Math.cos(yaw / 2); }
  /** คนที่ชิดกล้อง หรือยืนขวางระหว่างกล้องกับ focus จางเป็นลายจุด ไม่บังจอ (x y z = จุดของคนเทียบกับกล้อง) */
  veil(x, y, z) {
    const d = Math.sqrt(x * x + y * y + z * z); let k = d < 3 ? (3 - d) * 0.8 + 0.25 : 0; const f = this.fv; if (f && d < f[3]) { const t = x * f[0] + y * f[1] + z * f[2]; if (t > 0 && t < f[3] - 0.7) { const e = Math.sqrt(Math.max(0, d * d - t * t)); if (e < this.gap) k = Math.max(k, (this.gap - e) * 2.2); } } return k > 0 ? 1 + Math.min(0.9, k) : 0;
  }
  tick(dt) { for (let i = 0; i < this.n; i++) if (this.on[i]) { this.ta[i] += dt * this.sp[i]; if (this.mix[i] > 0) this.mix[i] = Math.max(0, this.mix[i] - dt * this.fade[i]); } }
  frame(b, id, t) { const c = b.list[id], k = t / c.dur; return c.at + (c.loop ? Math.floor((k - Math.floor(k)) * c.n) % c.n : Math.min(c.n - 1, Math.max(0, Math.round(k * (c.n - 1))))); }
  /** จัดคนเป็นกลุ่ม (แบบ, ความละเอียด) แล้วเขียนข้อมูลต่อคนรวดเดียว · กลุ่ม 3 = นอกจอแต่เงาอาจเข้าจอ */
  pack(eye, planes, shade = 26) {
    const fo = this.focus; if (fo) { const d = [fo[0] - eye[0], fo[1] - eye[1], fo[2] - eye[2]], l = Math.hypot(...d) || 1; this.fv = [d[0] / l, d[1] / l, d[2] / l, l]; } else this.fv = null;
    const { p, s, bin, on, kind, n } = this, K = this.kinds.length, C = new Int32Array(K * 4), near = this.near ** 2, mid = this.mid ** 2, sh = shade * shade;
    for (let i = 0; i < n; i++) { bin[i] = 255; if (!on[i] || this.dis[i] >= 1) continue; const o = i * 3, dx = p[o] - eye[0], dy = p[o + 1] - eye[1], dz = p[o + 2] - eye[2], d = (dx * dx + dy * dy + dz * dz) / (s[i] * s[i]); let b = d < near ? 0 : d < mid ? 1 : 2; if (!inside(planes, p[o], p[o + 1] + s[i] * 0.9, p[o + 2], 1.5 * s[i])) { if (d > sh) continue; b = 3; } b += kind[i] * 4; bin[i] = b; C[b]++; }
    const at = new Int32Array(K * 4); let t = 0; this.runs.length = 0; for (let b = 0; b < C.length; b++) { at[b] = t; if (C[b]) this.runs.push({ kind: b >> 2, lod: b & 3, at: t, n: C[b] }); t += C[b]; } this.count = t; const I = this.I, q = this.q, T = this.tint;
    for (let i = 0; i < n; i++) {
      const b = bin[i]; if (b === 255) continue; const o = at[b]++ * STRIDE, a = i * 3, r = i * 4, k = s[i], x = q[r], y = q[r + 1], z = q[r + 2], w = q[r + 3], x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
      I[o] = (1 - yy - zz) * k; I[o + 1] = (xy + wz) * k; I[o + 2] = (xz - wy) * k; I[o + 3] = 0; I[o + 4] = (xy - wz) * k; I[o + 5] = (1 - xx - zz) * k; I[o + 6] = (yz + wx) * k; I[o + 7] = 0; I[o + 8] = (xz + wy) * k; I[o + 9] = (yz - wx) * k; I[o + 10] = (1 - xx - yy) * k; I[o + 11] = 0; I[o + 12] = p[a]; I[o + 13] = p[a + 1]; I[o + 14] = p[a + 2]; I[o + 15] = 1;
      I[o + 16] = T[r]; I[o + 17] = T[r + 1]; I[o + 18] = T[r + 2]; I[o + 19] = T[r + 3]; I[o + 20] = -1; I[o + 21] = -1; I[o + 22] = this.dis[i] || this.veil(p[a] - eye[0], p[a + 1] + s[i] - eye[1], p[a + 2] - eye[2]); const B = this.kinds[kind[i]].bake, m = this.mix[i]; I[o + 23] = this.frame(B, this.ca[i], this.ta[i]); I[o + 24] = m > 0 ? this.frame(B, this.cb[i], this.tb[i]) : 0; I[o + 25] = m * m * (3 - 2 * m); I[o + 26] = 0;
    }
    this.v++; return t;
  }
}
