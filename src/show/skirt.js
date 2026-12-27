// กระโปรงที่ติดมากับโมเดลขยับตามผิวขา: ลอกน้ำหนักกระดูกจากผิวที่ใกล้สุด ขาจึงไม่ทะลุตอนย่อหรือก้าวยาว · ไม่แตะ WebGL
import { smooth } from '../engine/math.js';
const LEG = /^(thigh|calf)_/, CELL = 0.06;
/** nb = จำนวนจุดของตัวเปล่าที่อยู่ต้นอาร์เรย์ (ที่เหลือคือชุด) · แก้ geo ในที่ คืนจำนวนจุดที่ปรับ */
export function snugSkirt(m, nb, { top = 1.0, low = 0.42, reach = 0.16, puff = 0.008 } = {}) {
  const g = m.geo, n = g.pos.length / 3, leg = m.skin.joints.map((j) => LEG.test(j.name)), grid = new Map();
  const id = (x, y, z) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`;
  for (let i = 0; i < nb; i++) {
    const y = g.pos[i * 3 + 1]; if (y < low - 0.1 || y > top + 0.1 || Math.abs(g.pos[i * 3]) > 0.34) continue;
    const k = id(g.pos[i * 3], y, g.pos[i * 3 + 2]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i);
  }
  const R = Math.ceil(reach / CELL); let done = 0;
  for (let i = nb; i < n; i++) {
    const x = g.pos[i * 3], y = g.pos[i * 3 + 1], z = g.pos[i * 3 + 2]; if (y < low || y > top || Math.abs(x) > 0.36) continue;
    // เฉลี่ยจากผิวใกล้สุดหลายจุด ถ่วงด้วยระยะ น้ำหนักจึงไล่เนียนไม่ฉีก
    const near = []; for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) for (let c = -R; c <= R; c++) for (const q of grid.get(id(x + a * CELL, y + b * CELL, z + c * CELL)) || []) { const d = Math.hypot(g.pos[q * 3] - x, g.pos[q * 3 + 1] - y, g.pos[q * 3 + 2] - z); if (d < reach) near.push([d, q]); }
    if (!near.length) continue; near.sort((a, b) => a[0] - b[0]);
    const d0 = near[0][0], W = new Map(); let s = 0; for (const [d, q] of near.slice(0, 10)) { const k = 1 / (0.01 + d - d0 + d * 0.2); s += k; for (let c = 0; c < 4; c++) { const w = g.we[q * 4 + c]; if (w) W.set(g.jo[q * 4 + c], (W.get(g.jo[q * 4 + c]) || 0) + w * k); } }
    let onLeg = 0; for (const [j, w] of W) if (leg[j]) onLeg += w / s; if (onLeg < 0.02) continue;
    const mix = 1 - smooth(top - 0.08, top, y), T = new Map(); for (let c = 0; c < 4; c++) { const w = g.we[i * 4 + c]; if (w) T.set(g.jo[i * 4 + c], (T.get(g.jo[i * 4 + c]) || 0) + w * (1 - mix)); }
    for (const [j, w] of W) T.set(j, (T.get(j) || 0) + w / s * mix);
    const l = [...T].sort((a, b) => b[1] - a[1]).slice(0, 4), t = l.reduce((a, q) => a + q[1], 0); for (let c = 0; c < 4; c++) { g.jo[i * 4 + c] = l[c]?.[0] ?? 0; g.we[i * 4 + c] = l[c] ? l[c][1] / t : 0; } for (let c = 0; c < 3; c++) g.pos[i * 3 + c] += g.nrm[i * 3 + c] * puff * mix; done++;
  }
  return done;
}
