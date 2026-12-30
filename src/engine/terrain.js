// พื้นแบบตารางความสูง ปั้นและทาสีได้
import { clamp, lerp, norm, smooth } from './math.js';

export const WATER = 0;
export class Terrain {
  constructor(size = 200, res = 161) { this.size = size; this.res = res; this.cell = size / (res - 1); this.h = new Float32Array(res * res); this.paint = new Uint8Array(res * res * 4); this.ver = 0; this.dirty = null; this.touch(); }
  at(x, z) { const n = this.res - 1; return this.h[clamp(z, 0, n) * this.res + clamp(x, 0, n)]; }
  /** ความสูงที่จุดใด ๆ ตรงกับสามเหลี่ยมที่วาดจริง */
  height(x, z) {
    const u = (x + this.size / 2) / this.cell, v = (z + this.size / 2) / this.cell, n = this.res - 1; if (u < 0 || v < 0 || u > n || v > n) return -8;
    const i = Math.min(Math.floor(u), n - 1), k = Math.min(Math.floor(v), n - 1), f = u - i, g = v - k, r = this.res, a = this.h[k * r + i], b = this.h[k * r + i + 1], c = this.h[(k + 1) * r + i], d = this.h[(k + 1) * r + i + 1];
    return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g);
  }
  normal(x, z) { const e = this.cell * 0.6; return norm([this.height(x - e, z) - this.height(x + e, z), 2 * e, this.height(x, z - e) - this.height(x, z + e)]); }
  ray(o, d, max) {
    let t = 0, pt = 0, ph = o[1] - this.height(o[0], o[2]); if (ph < 0) return null;
    while (t < max) { const step = clamp(ph * 0.45, 0.25, 4); t = Math.min(max, t + step); const h = o[1] + d[1] * t - this.height(o[0] + d[0] * t, o[2] + d[2] * t); if (h < 0) { let a = pt, b = t; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (o[1] + d[1] * m - this.height(o[0] + d[0] * m, o[2] + d[2] * m) < 0) b = m; else a = m; } return b; } pt = t; ph = h; if (t >= max) break; }
    return null;
  }
  touch(a = 0, b = 0, c = this.res - 1, d = this.res - 1) { const q = this.dirty; this.dirty = q ? [Math.min(q[0], a), Math.min(q[1], b), Math.max(q[2], c), Math.max(q[3], d)] : [a, b, c, d]; this.ver++; }
  paintAt(x, z, ch) { const i = clamp(Math.round((x + this.size / 2) / this.cell), 0, this.res - 1), k = clamp(Math.round((z + this.size / 2) / this.cell), 0, this.res - 1); return this.paint[(k * this.res + i) * 4 + ch] / 255; }
  /** แปรงปั้น: up down smooth flat dirt rock pave clean */
  brush(kind, x, z, R, str, dt, ref) {
    const c = this.cell, H = this.size / 2, i0 = clamp(Math.floor((x - R + H) / c), 0, this.res - 1), i1 = clamp(Math.ceil((x + R + H) / c), 0, this.res - 1), k0 = clamp(Math.floor((z - R + H) / c), 0, this.res - 1), k1 = clamp(Math.ceil((z + R + H) / c), 0, this.res - 1), src = kind === 'smooth' ? this.h.slice() : null;
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(i * c - H - x, k * c - H - z) / R; if (d >= 1) continue; const w = 1 - smooth(0.15, 1, d), o = k * this.res + i;
      if (kind === 'up' || kind === 'down') this.h[o] = clamp(this.h[o] + (kind === 'up' ? 1 : -1) * w * str * 9 * dt, -7, 45);
      else if (kind === 'flat') this.h[o] = lerp(this.h[o], ref, clamp(w * str * 7 * dt));
      else if (kind === 'smooth') { const a = (src[k * this.res + Math.max(i - 1, 0)] + src[k * this.res + Math.min(i + 1, this.res - 1)] + src[Math.max(k - 1, 0) * this.res + i] + src[Math.min(k + 1, this.res - 1) * this.res + i]) / 4; this.h[o] = lerp(this.h[o], a, clamp(w * str * 12 * dt)); }
      else if (kind === 'pud') { const P = this.paint; P[o * 4 + 3] = Math.round(lerp(P[o * 4 + 3], 255, clamp(w * str * 6 * dt)) + 0.4); }
      else { const q = clamp(w * str * 6 * dt), P = this.paint; for (let ch = 0; ch < 4; ch++) P[o * 4 + ch] = Math.round(lerp(P[o * 4 + ch], (kind === 'dirt' && ch === 0) || (kind === 'rock' && ch === 1) || (kind === 'pave' && ch === 2) ? 255 : 0, q) + (kind === 'clean' ? -0.4 : 0.4)); }
    }
    this.touch(Math.max(0, i0 - 1), Math.max(0, k0 - 1), Math.min(this.res - 1, i1 + 1), Math.min(this.res - 1, k1 + 1)); return [x - R, z - R, x + R, z + R];
  }
  /** หลุมกระแทก: กลางยุบ ขอบนูน เปลี่ยนสีเป็นหิน · floor = ต่ำสุดที่ยุบได้ */
  dent(x, z, r, d, floor = -7) {
    const c = this.cell, H = this.size / 2, R = r * 1.35, n = this.res - 1, i0 = clamp(Math.floor((x - R + H) / c), 0, n), i1 = clamp(Math.ceil((x + R + H) / c), 0, n), k0 = clamp(Math.floor((z - R + H) / c), 0, n), k1 = clamp(Math.ceil((z + R + H) / c), 0, n);
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const u = Math.hypot(i * c - H - x, k * c - H - z) / r; if (u >= 1.35) continue; const o = k * this.res + i, y = u < 1 ? -d * (1 - u * u) + d * 0.28 * smooth(0.6, 1, u) : d * 0.28 * (1 - smooth(1, 1.35, u)); this.h[o] = Math.max(Math.min(floor, this.h[o]), this.h[o] + y); if (u < 1) { const P = this.paint, a = 1 - smooth(0.55, 1, u); P[o * 4 + 1] = Math.max(P[o * 4 + 1], 255 * a); P[o * 4 + 2] *= 1 - a; } }
    this.touch(Math.max(0, i0 - 1), Math.max(0, k0 - 1), Math.min(n, i1 + 1), Math.min(n, k1 + 1));
  }
  /** ข้อมูลส่งการ์ดจอ: normal.xz + ความลึกน้ำ + เงาในแอ่ง */
  bake(out, a, b, c, d) {
    const r = this.res, e = this.cell;
    for (let k = b; k <= d; k++) for (let i = a; i <= c; i++) {
      const l = this.at(i - 1, k), q = this.at(i + 1, k), u = this.at(i, k - 1), v = this.at(i, k + 1), h = this.at(i, k), nx = l - q, nz = u - v, L = Math.hypot(nx, 2 * e, nz), o = (k * r + i) * 4;
      out[o] = (nx / L * 0.5 + 0.5) * 255; out[o + 1] = (nz / L * 0.5 + 0.5) * 255; out[o + 2] = clamp((h - WATER) / 8 + 0.5) * 255; const av = (this.at(i - 3, k) + this.at(i + 3, k) + this.at(i, k - 3) + this.at(i, k + 3)) / 4; out[o + 3] = clamp(1 - (av - h) * 0.22, 0.45, 1) * 255;
    }
  }
  save() { const q = new Int16Array(this.h.length); for (let i = 0; i < q.length; i++) q[i] = Math.round(this.h[i] * 500); const p = new Uint8Array(this.h.length * 2); for (let i = 0; i < this.h.length; i++) { p[i * 2] = this.paint[i * 4]; p[i * 2 + 1] = this.paint[i * 4 + 1]; } const s = new Uint8Array(this.h.length); let any = false; for (let i = 0; i < s.length; i++) if ((s[i] = this.paint[i * 4 + 2])) any = true; const w = new Uint8Array(this.h.length); let wet = false; for (let i = 0; i < w.length; i++) if ((w[i] = this.paint[i * 4 + 3])) wet = true; return { size: this.size, res: this.res, h: b64(new Uint8Array(q.buffer)), p: b64(p), ...(any ? { s: b64(s) } : {}), ...(wet ? { w: b64(w) } : {}) }; }
  load(o) {
    if (!(o.res >= 17 && o.res <= 513 && o.size >= 20 && o.size <= 2000)) throw new Error('ข้อมูลพื้นไม่ถูกต้อง');
    const q = new Int16Array(unb64(o.h).buffer), p = unb64(o.p), s = o.s ? unb64(o.s) : null, w = o.w ? unb64(o.w) : null; if (q.length !== o.res * o.res || p.length !== q.length * 2 || (s && s.length !== q.length) || (w && w.length !== q.length)) throw new Error('ข้อมูลพื้นไม่ครบ');
    this.size = o.size; this.res = o.res; this.cell = o.size / (o.res - 1); this.h = Float32Array.from(q, (v) => v / 500); this.paint = new Uint8Array(q.length * 4); for (let i = 0; i < q.length; i++) { this.paint[i * 4] = p[i * 2]; this.paint[i * 4 + 1] = p[i * 2 + 1]; if (s) this.paint[i * 4 + 2] = s[i]; if (w) this.paint[i * 4 + 3] = w[i]; } this.dirty = null; this.touch(); return this;
  }
}
const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
