// ลูกเทนนิส: บินด้วยความเร่งคงที่ (แรงดึงลงรวมสปิน + โค้งข้าง) จึงคำนวณลูกให้ลงจุดที่ต้องการได้ตรง และทำนายทางได้ล่วงหน้า
import { COURT as C } from './data.js';
export const DT = 1 / 120;
export const netAt = (x) => C.NET + (C.POST - C.NET) * Math.min(1, Math.abs(x) / 6.4);
export const ball = () => ({ p: [0, 1, 0], v: [0, 0, 0], g: 9.8, c: 0, bn: 0, up: 1, run: 1, kick: 1, dead: false });
/** เดินลูกหนึ่งก้าว คืน 'bounce' 'net' หรือ '' */
export function step(b, S, dt = DT) {
  const p = b.p, v = b.v, z0 = p[2], y0 = p[1]; p[0] += v[0] * dt + b.c * dt * dt / 2; p[1] += v[1] * dt - b.g * dt * dt / 2; p[2] += v[2] * dt; v[0] += b.c * dt; v[1] -= b.g * dt; let e = '';
  if (z0 * p[2] <= 0 && z0 !== p[2] && Math.abs(p[0]) < 6.4) { const f = z0 / (z0 - p[2]), y = y0 + (p[1] - y0) * f, n = netAt(p[0]); if (y < n - 0.02 && !b.dead) { p[2] = Math.sign(z0 || -v[2]) * 0.12; const cord = y > n - 0.09; if (cord) { v[2] *= 0.22; v[1] = 1.8; p[2] = -p[2]; } else { v[2] *= -0.09; v[1] = Math.min(0, v[1]) * 0.2; } v[0] *= 0.25; b.c = 0; b.g = 9.8; e = 'net'; } }
  if (p[1] <= C.R && v[1] < 0) { p[1] = C.R; const soft = -v[1]; v[1] = soft * S.e * b.up * b.kick; const r = S.f * b.run; v[0] = (v[0] + 0) * r; v[2] *= r; if (soft < 0.8) v[1] = 0; b.c = 0; b.g = 9.8; b.up = b.run = b.kick = 1; b.bn++; e = 'bounce'; } return e;
}
/** ทางของลูกจากตอนนี้: [เวลา, x, y, z, จำนวนเด้ง] ทุก 1/60 วิ จนเด้งครั้งที่สอง */
export function trace(b, S, t0 = 0, max = 4.5) { const q = { ...b, p: [...b.p], v: [...b.v] }, o = []; for (let i = 0; i < max * 120; i++) { if (i % 2 === 0) o.push([t0 + i * DT, q.p[0], q.p[1], q.p[2], q.bn]); step(q, S); if (q.bn - b.bn >= 2 || (b.bn && q.bn > b.bn)) break; } return o; }
/** หาความเร็วเริ่มจากจุด p ให้ลงที่ (x,z) · ถ้าเตี้ยกว่าตาข่าย+clear จะตีช้าลงให้ข้ามพ้น */
export function solve(p, x, z, { v, T, g, c = 0, clear = 0.18 }) {
  const d = Math.hypot(x - p[0], z - p[2]); T = T || d / v; const cross = p[2] * z < 0; for (let i = 0; i < 60; i++) { const vy = (C.R - p[1]) / T + g * T / 2, f = cross ? p[2] / (p[2] - z) * T : 0; if (!cross || p[1] + vy * f - g * f * f / 2 >= netAt(0) + clear || i === 59) return { v: [(x - p[0]) / T - c * T / 2, vy, (z - p[2]) / T], T }; T *= 1.035; }
}
