// ทิศเส้นผม: แยกผมเป็นช่อจากผิวที่ต่อกัน หาแกนยาวของแต่ละช่อ แล้วเก็บพิกัดขวางช่อกับตามช่อลง uv ให้เชเดอร์วาดเส้นไปตามช่อ · ไม่แตะ WebGL
/** แกนยาวสุดของกลุ่มจุดจากเมทริกซ์ความแปรปรวน [xx, xy, xz, yy, yz, zz] */
const axis = (c, no) => { let v = no ? (Math.abs(no[0]) < 0.8 ? [1, 0.2, 0.1] : [0.1, 1, 0.2]) : [0.3, 1, 0.2]; for (let k = 0; k < 24; k++) { if (no) { const d = v[0] * no[0] + v[1] * no[1] + v[2] * no[2]; v = v.map((x, i) => x - no[i] * d); } v = [c[0] * v[0] + c[1] * v[1] + c[2] * v[2], c[1] * v[0] + c[3] * v[1] + c[4] * v[2], c[2] * v[0] + c[4] * v[1] + c[5] * v[2]]; const l = Math.hypot(...v) || 1; v = v.map((x) => x / l); } return v; };
/** คืนจำนวนช่อที่หาทิศได้ · ช่อกลม (หนังศีรษะ มวยผม) ใช้มุมรอบกระหม่อมแทน */
export function strands(m, name = 'ผม') {
  const g = m.geo, P = g.pos, part = g.parts.filter((p) => p.mat.name === name); if (!part.length) return 0; const n = P.length / 3, up = new Int32Array(n).fill(-1), at = new Map(), f = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (const p of part) for (let i = p.start; i < p.start + p.count; i++) { const v = g.idx[i]; if (up[v] >= 0) continue; const k = Math.round(P[v * 3] * 2e4) + ',' + Math.round(P[v * 3 + 1] * 2e4) + ',' + Math.round(P[v * 3 + 2] * 2e4), q = at.get(k); up[v] = v; if (q === undefined) at.set(k, v); else up[v] = f(q); }
  for (const p of part) for (let i = p.start; i < p.start + p.count; i += 3) { const a = f(g.idx[i]); up[f(g.idx[i + 1])] = a; up[f(g.idx[i + 2])] = a; }
  const G = new Map(); for (let v = 0; v < n; v++) if (up[v] >= 0) { const r = f(v); let l = G.get(r); if (!l) G.set(r, (l = [])); l.push(v); } let made = 0, id = 0; const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const l of G.values()) for (const v of l) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[v * 3 + k]); hi[k] = Math.max(hi[k], P[v * 3 + k]); } const mid = [(lo[0] + hi[0]) / 2, hi[1] - (hi[0] - lo[0]) * 0.5, (lo[2] + hi[2]) / 2];
  for (const l of G.values()) {
    const c = [0, 0, 0]; for (const v of l) for (let k = 0; k < 3; k++) c[k] += P[v * 3 + k] / l.length; const C = [0, 0, 0, 0, 0, 0]; for (const v of l) { const x = P[v * 3] - c[0], y = P[v * 3 + 1] - c[1], z = P[v * 3 + 2] - c[2]; C[0] += x * x; C[1] += x * y; C[2] += x * z; C[3] += y * y; C[4] += y * z; C[5] += z * z; }
    // ขวางช่อ = ตั้งฉากกับทั้งแกนยาวและทิศออกนอกหัว (แกนรองอาจเป็นความโค้งของช่อ ไม่ใช่ความกว้าง)
    const a = axis(C), b0 = axis(C, a), q = c.map((x, k) => x - mid[k]), w = [a[1] * q[2] - a[2] * q[1], a[2] * q[0] - a[0] * q[2], a[0] * q[1] - a[1] * q[0]], wl = Math.hypot(...w), b = wl > 0.015 ? w.map((x) => x / wl) : b0, va = (q) => q[0] * q[0] * C[0] + q[1] * q[1] * C[3] + q[2] * q[2] * C[5] + 2 * (q[0] * q[1] * C[1] + q[0] * q[2] * C[2] + q[1] * q[2] * C[4]), long = va(a) > va(b0) * 2.2, o = (++id * 0.37) % 1; if (long) made++;
    for (const v of l) { const x = P[v * 3] - c[0], y = P[v * 3 + 1] - c[1], z = P[v * 3 + 2] - c[2]; if (long) { g.uv[v * 2] = x * b[0] + y * b[1] + z * b[2] + o; g.uv[v * 2 + 1] = x * a[0] + y * a[1] + z * a[2]; } else { g.uv[v * 2] = Math.atan2(x, -z + 1e-6) * 0.09 + o; g.uv[v * 2 + 1] = y; } }
  }
  return made;
}
