// ย้อมสีตัวละครปั้น (.glb สีอยู่ที่จุด): แยกช่องสีจากชื่อวัสดุ กระดูก และเฉดของผ้า แล้วเปลี่ยนสีโดยคงแสงเงาเดิม · ไม่แตะ WebGL
const lum = (r, g, b) => 0.3 * r + 0.6 * g + 0.1 * b, NAME = { ผิว: 'skin', ผม: 'hair', หนัง: 'leather', โลหะ: 'metal' }, CLOTH = /^(ผ้า|หมวก)$/;
const hue = (r, g, b) => { const a = Math.max(r, g, b), d = a - Math.min(r, g, b); if (a < 0.004 || d / a < (a > 0.3 || a < 0.07 ? 0.56 : 0.34)) return a > 0.1 ? -1 : -3; /* สีกลาง: ครีมและขาว = -1 ดำและเทาเข้ม = -3 */ const h = a === r ? ((g - b) / d + 6) % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4; return h * 60; }, near = (a, b) => { const d = Math.abs(a - b); return Math.min(d, 360 - d); };
export const DYES = ['skin', 'hair', 'main', 'alt', 'metal', 'leather', 'eye'];
/** ช่องสีของทุกจุด (0 = ไม่ย้อม) คิดครั้งเดียวต่อโมเดล · avg = สีเฉลี่ยของช่อง (เส้นตรง) */
export function slots(m) {
  if (m.dyes) return m.dyes; const g = m.geo, C = g.col, n = g.pos.length / 3, id = new Uint8Array(n), kind = new Array(n), J = m.skin.joints, pal = m.skin.pal; if (!C) return (m.dyes = { id, avg: {} });
  for (const p of g.parts) for (let i = p.start; i < p.start + p.count; i++) kind[g.idx[i]] = p.mat.name;
  // หนังที่ทาสีอื่นนอกจากโทนน้ำตาล (เสื้อเขียว เข็มขัดฟ้า) นับเป็นผ้า ไม่งั้นค้างสีเดิมอยู่กลางชุด
  for (let v = 0; v < n; v++) if (kind[v] === 'หนัง') { const h = hue(C[v * 4], C[v * 4 + 1], C[v * 4 + 2]); if (h > 62 && h < 325) kind[v] = 'ผ้า'; }
  const metal = g.parts.some((p) => p.mat.name === 'โลหะ') ? 'โลหะ' : 'ทอง', wh = new Float64Array(38); // 36 เฉดสี + ขาว + ดำ
  // ถ่วงด้วยพื้นที่ผิว ไม่ใช่จำนวนจุด ไม่งั้นผ้าพันแข้งที่จุดถี่จะชนะเสื้อทั้งตัว
  const area = new Float32Array(n), P = g.pos; for (const p of g.parts) if (CLOTH.test(p.mat.name)) for (let i = p.start; i < p.start + p.count; i += 3) { const [a, b, c] = [g.idx[i] * 3, g.idx[i + 1] * 3, g.idx[i + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], s = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); for (const q of [a, b, c]) area[q / 3] += s; }
  const hv = new Float32Array(n).fill(-9); for (let v = 0; v < n; v++) if (CLOTH.test(kind[v])) { const h = (hv[v] = hue(C[v * 4], C[v * 4 + 1], C[v * 4 + 2])); wh[h < 0 ? (h < -2 ? 37 : 36) : Math.floor(h / 10) % 36] += area[v]; }
  // เฉดหลัก = ช่วงกว้าง 50 องศาที่มีจุดมากสุด เฉดรอง = ช่วงถัดไปที่ห่างพอ หรือผ้าขาวดำ
  const top = (no) => { let b = -1, w = 0; for (let i = 0; i < 36; i++) { if (no >= 0 && near(i * 10 + 5, no) < 50) continue; let s = 0; for (let k = -2; k <= 2; k++) s += wh[(i + k + 36) % 36]; if (s > w) { w = s; b = i * 10 + 5; } } return [b, w]; };
  const all = wh.reduce((a, b) => a + b, 0) || 1, [h1, w1] = top(-1), [h2, w2] = top(h1), A = [[h1, w1], ...[[h2, w2], [-1, wh[36]], [-3, wh[37]]].sort((a, b) => b[1] - a[1])].filter((x, i) => x[1] > all * (i ? 0.06 : 0.08)).slice(0, 2).sort((a, b) => b[1] - a[1]) /* สีสดที่กินพื้นที่มากสุดได้ช่องเสมอ */, of = (h) => A.findIndex(([q]) => (q < 0 ? h === q : h >= 0 && near(h, q) <= 28));
  for (let v = 0; v < n; v++) { const k = kind[v]; let s = NAME[k] || (k === metal ? 'metal' : ''); if (k === 'โลหะ' && metal !== k) s = ''; if (k === 'โลหะ') { const h = hue(C[v * 4], C[v * 4 + 1], C[v * 4 + 2]); if (h > 62 && h < 325) s = 'alt'; } /* โลหะทาสี เช่น หน้าโล่ ให้ตามสีรอง */ if (hv[v] > -9) s = ['main', 'alt'][of(hv[v])] || (hv[v] >= 0 && (hv[v] > 62 || hv[v] < 14) ? 'alt' : ''); if (k === 'ตา') { let q = 0; for (let c = 1; c < 4; c++) if (g.we[v * 4 + c] > g.we[v * 4 + q]) q = c; s = /^iris/.test(J[pal[g.jo[v * 4 + q]].j].name) && hue(C[v * 4], C[v * 4 + 1], C[v * 4 + 2]) >= 0 ? 'eye' : ''; } id[v] = s ? DYES.indexOf(s) + 1 : 0; }
  // ผ้าสีหม่นที่ก้ำกึ่งระหว่างมีสีกับเทา: ให้ตามจุดข้างเคียงส่วนใหญ่ ไม่งั้นย้อมแล้วเป็นรอยด่าง
  const dim = new Uint8Array(n); for (let v = 0; v < n; v++) if (hv[v] > -9) { const o = v * 4, a = Math.max(C[o], C[o + 1], C[o + 2]), s = a > 0 ? (a - Math.min(C[o], C[o + 1], C[o + 2])) / a : 0; dim[v] = a < 0.05 || (s > 0.2 && s < 0.5) ? 1 : 0; }
  for (let k = 0; k < 4; k++) { const vote = new Uint16Array(n * 3), at = (s) => (s === 3 ? 1 : s === 4 ? 2 : 0); for (const p of g.parts) if (CLOTH.test(p.mat.name)) for (let i = p.start; i < p.start + p.count; i += 3) for (let a = 0; a < 3; a++) for (let b = 1; b < 3; b++) vote[g.idx[i + a] * 3 + at(id[g.idx[i + ((a + b) % 3)]])]++; for (let v = 0; v < n; v++) if (dim[v]) { const q = vote.subarray(v * 3, v * 3 + 3), w = Math.max(...q); if (w > q[at(id[v])]) id[v] = [0, 3, 4][q.indexOf(w)]; } }
  const sum = DYES.map(() => [0, 0, 0, 0]); for (let v = 0; v < n; v++) if (id[v]) { const q = sum[id[v] - 1]; for (let c = 0; c < 3; c++) q[c] += C[v * 4 + c]; q[3]++; } const avg = {}; DYES.forEach((k, i) => { const q = sum[i]; if (q[3] > 24) avg[k] = q.slice(0, 3).map((x) => x / q[3]); }); return (m.dyes = { id, avg });
}
/** โมเดลสีใหม่ ใช้จุด กระดูก และท่าร่วมกับตัวเดิม (of) ต่างแค่สี · colors = { ช่อง: [r, g, b] เส้นตรง } */
export function dyed(m, colors) {
  const { id, avg } = slots(m), C = m.geo.col, col = C.slice(), T = DYES.map((k) => (colors[k] && avg[k] ? [colors[k], lum(...avg[k]) || 1] : null));
  for (let v = 0; v < id.length; v++) { const t = id[v] && T[id[v] - 1]; if (!t) continue; const o = v * 4, f = Math.min(2.2, Math.max(0.25, lum(C[o], C[o + 1], C[o + 2]) / t[1])); for (let c = 0; c < 3; c++) col[o + c] = Math.min(1, t[0][c] * f); }
  return { ...m, of: m, geo: { ...m.geo, col }, keep: false, vao: null, buf: null };
}
