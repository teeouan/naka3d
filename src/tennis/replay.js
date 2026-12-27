// ภาพช้าย้อนดูลูกเด็ด: จำท่าและลูกย้อนหลังไม่กี่วินาที แล้วเล่นซ้ำด้วยกล้องข้างสนาม · ไม่แตะ WebGL
import { clamp, damp, norm, sub, lerp } from '../engine/math.js';
import { GY } from './court.js';
const N = 420, mix = (o, a, b, k) => { for (let i = 0; i < o.length; i++) o[i] = a[i] + (b[i] - a[i]) * k; return o; };
export class Replay {
  constructor(A) { this.A = A; this.f = []; this.i = 0; this.on = false; this.snd = []; const z = (a) => ({ M: new Float32Array(16), pal: new Float32Array(a.anim.pal.length), R: new Float32Array(16) }); this.mk = () => ({ t: 0, p: [0, 0, 0], c: null, w: 0, L: 0, fx: '', a: A.map(z) }); this.now = this.mk(); this.ghost = A.map((a, i) => { const q = this.now.a[i]; return { model: a.model, anim: { pal: q.pal }, M: q.M, c: [0, 0, 0], r: 1.6, s: a.s, side: a.side, k: a.k, tint: [1, 1, 1, 0], rk: { model: null, M: q.R, c: [0, 0, 0], r: 1.6, tint: [1, 1, 1, 0] } }; }); }
  /** จำเฟรมนี้ (วนทับของเก่า ไม่จองหน่วยความจำใหม่) */
  rec(t, p, T, fx) { const q = (this.f[this.i % N] ||= this.mk()); this.i++; q.t = t; q.p[0] = p[0]; q.p[1] = p[1]; q.p[2] = p[2]; q.c = T.c; q.w = T.w; q.L = T.life; q.fx = fx; this.A.forEach((a, i) => { q.a[i].M.set(a.M); q.a[i].pal.set(a.anim.pal); q.a[i].R.set(a.rk.M); }); }
  sound(t, n, v) { this.snd.push([t, n, v]); if (this.snd.length > 40) this.snd.shift(); }
  get old() { return this.f[this.i > N ? this.i % N : 0]?.t ?? 1e9; }
  /** cue = {t0, t1, hit เวลาที่ไม้โดนลูก, s ฝั่งที่ตี} */
  start(cue) { this.q = { ...cue, t0: Math.max(cue.t0, this.old, cue.t1 - 3.6) }; this.t = this.q.t0; this.j = Math.max(0, this.i - N); this.on = true; this.cam = null; this.seek(); const g = this.at(cue.s, cue.hit), s = cue.s ? -1 : 1, e = Math.sign(g[0]) || 1; this.eye = [clamp(g[0] - e * 3.4, -7.5, 7.5), GY + 1.55, s * Math.min(18.5, Math.abs(g[2]) + 4.4)]; this.look = [g[0], GY + 1.2, g[2]]; this.cut = false; const l = cue.land, d = Math.sign(l[0]) || 1; this.eye2 = [clamp(l[0] - d * 3.6, -7.5, 7.5), GY + 2.3, -s * clamp(Math.abs(l[1]) + 6.2, 12, 18.8)]; }
  at(s, t) { let b = this.f[0], d = 1e9; for (const q of this.f) if (Math.abs(q.t - t) < d) { d = Math.abs(q.t - t); b = q; } const M = b.a[s].M; return [M[12], M[13], M[14]]; }
  seek() { const g = (k) => this.f[k % N]; while (this.j + 2 < this.i && g(this.j + 1).t <= this.t) this.j++; const a = g(this.j), b = g(Math.min(this.i - 1, this.j + 1)), k = b.t > a.t ? clamp((this.t - a.t) / (b.t - a.t)) : 0, o = this.now; mix(o.p, a.p, b.p, k); o.c = a.c; o.w = a.w; o.L = a.L; o.fx = a.fx; o.a.forEach((q, i) => { mix(q.M, a.a[i].M, b.a[i].M, k); mix(q.pal, a.a[i].pal, b.a[i].pal, k); mix(q.R, a.a[i].R, b.a[i].R, k); const G = this.ghost[i]; G.c[0] = G.rk.c[0] = q.M[12]; G.c[1] = G.rk.c[1] = q.M[13] + 1; G.c[2] = G.rk.c[2] = q.M[14]; }); }
  /** เดินภาพช้า คืนช่วงเวลาในเกมที่ผ่านไป หรือ 0 เมื่อจบ · ช้าที่สุดตอนไม้โดนลูก */
  step(dt, snd) {
    const Q = this.q, n = Math.abs(this.t - Q.hit), k = lerp(0.2, 0.62, clamp((n - 0.12) / 0.3)), d = dt * k, was = this.t; this.t += d; if (this.t >= Q.t1) { this.on = false; return 0; } for (const [t, s, v] of this.snd) if (t > was && t <= this.t) snd(s, v); this.seek();
    if (!this.cut && this.t > Q.hit + 0.24 && Q.t1 - this.t > 0.5) { this.cut = true; this.eye = this.eye2; this.look = [Q.land[0], GY + 0.9, Q.land[1]]; } // ตัดไปกล้องหลังจุดตก
    const p = this.now.p, c = this.ghost[Q.s].c, f = this.cut ? 1 : clamp((this.t - Q.hit) / 0.35), at = [0, 1, 2].map((i) => lerp(c[i] * 0.65 + p[i] * 0.35, p[i], f)); if (this.cut) { at[0] = Q.land[0] * 0.65 + p[0] * 0.35; at[1] = GY + 0.7; at[2] = Q.land[1] * 0.8 + p[2] * 0.2; } at[1] = Math.max(GY + 0.5, Math.min(GY + 4, at[1])); this.look = this.look.map((v, i) => damp(v, at[i], 7, dt)); this.cam = { p: this.eye, dir: norm(sub(this.look, this.eye)), fov: this.cut ? 0.92 : lerp(0.86, 0.5, clamp(f * (Math.hypot(p[0] - this.eye[0], p[2] - this.eye[2]) - 6) / 18)) }; return d;
  }
}
