// จุดบนร่างกาย 33 จุดจากวิดีโอ (ลำดับของ MediaPipe Pose) → ท่ากลางของริก → คีย์เท่าที่จำเป็น · ไม่แตะ WebGL และไม่ผูกกับตัวตรวจจับ
import { add, sub, mul, mad, dot, cross, len, norm, clamp, qNorm, qRot, qConj, qMul } from './math.js';
import { slerp, between, reduceKeys, HANDS } from './rig.js';
/** ลำดับจุดที่ใช้ [ซ้าย, ขวา] */
export const LM = { nose: 0, ear: [7, 8], sh: [11, 12], el: [13, 14], wr: [15, 16], pk: [17, 18], ix: [19, 20], hip: [23, 24], kn: [25, 26], an: [27, 28], he: [29, 30], toe: [31, 32] };
/** การหมุนที่พาแกน (a0, b0) ไปเป็น (a, b) · a แม่นกว่า b */
function aim(a0, b0, a, b) { a = norm(a); const q = between(a0, a), u = qRot(q, b0), v = sub(b, mul(a, dot(a, b))); if (len(v) < 1e-5) return q; const w = norm(v), g = Math.atan2(dot(cross(u, w), a), dot(u, w)), s = Math.sin(g / 2); return qNorm(qMul([a[0] * s, a[1] * s, a[2] * s, Math.cos(g / 2)], q)); }
const mid = (a, b) => mul(add(a, b), 0.5), X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** จุดหนึ่งเฟรม p[33] = [x ซ้ายของตัวละคร, y ขึ้น, z หน้า] → ท่ากลาง · at = ตำแหน่งสะโพกในโลก (หน่วยเดียวกับ p) */
export function poseFrom(p, at = [0, 0, 0], leg0 = 0) {
  const H = mid(p[LM.hip[0]], p[LM.hip[1]]), S = mid(p[LM.sh[0]], p[LM.sh[1]]), up = sub(S, H), q = {}, lx = sub(p[LM.hip[0]], p[LM.hip[1]]), sx = sub(p[LM.sh[0]], p[LM.sh[1]]);
  q.hips = aim(X, Y, lx, up); q.s3 = aim(Y, X, up, sx); q.s1 = slerp(q.hips, q.s3, 1 / 3); q.s2 = slerp(q.hips, q.s3, 2 / 3);
  const E = mid(p[LM.ear[0]], p[LM.ear[1]]); q.head = aim(X, norm([0, -0.28, 1]), sub(p[LM.ear[0]], p[LM.ear[1]]), sub(p[LM.nose], E)); q.neck = slerp(q.s3, q.head, 0.5);
  const leg = leg0 || [0, 1].reduce((a, i) => a + len(sub(p[LM.kn[i]], p[LM.hip[i]])) + len(sub(p[LM.an[i]], p[LM.kn[i]])), 0) / 2, a = {}, g = {};
  [['L', 1], ['R', -1]].forEach(([s, k], i) => {
    const A = p[LM.sh[i]], B = p[LM.el[i]], C = p[LM.wr[i]], u = norm(sub(B, A)), l = norm(sub(C, B)), d0 = [k, 0, 0], h0 = [0, -k, 0], bend = len(cross(u, l)), w = sm(0.12, 0.4, bend), soft = qRot(between(qRot(q.s3, d0), u), qRot(q.s3, h0)), hinge = bend > 1e-4 ? add(mul(norm(cross(u, l)), w), mul(soft, 1 - w)) : soft;
    q['cl' + s] = slerp(q.s3, qMul(between(qRot(q.s3, d0), u), q.s3), 0.12); q['up' + s] = aim(d0, h0, u, hinge); const lo = aim(d0, h0, l, qRot(between(u, l), qRot(q['up' + s], h0)));
    const pk = p[LM.pk[i]], ix = p[LM.ix[i]], hd = sub(mid(pk, ix), C), ac = sub(ix, pk), ok = len(ac) > 1e-3 && len(hd) > 1e-3, hw = ok ? aim(d0, Z, hd, ac) : lo; q['ha' + s] = q['sl' + s] = slerp(lo, hw, 0.85); { const t = qMul(qConj(lo), hw), n = Math.hypot(t[0], t[3]) || 1, tw = slerp([0, 0, 0, 1], [t[0] / n, 0, 0, t[3] / n], 0.5); q['lo' + s] = qNorm(qMul(lo, tw)); }
    const K = p[LM.kn[i]], F = p[LM.an[i]], P = p[LM.hip[i]], t = norm(sub(K, P)), c = norm(sub(F, K)), D = [0, -1, 0], fd = sub(p[LM.toe[i]], p[LM.he[i]]), kb = cross(t, c), kw = sm(0.15, 0.45, len(kb)) * (dot(kb, qRot(q.hips, X)) > 0 ? 1 : 0), fx = cross(mul(c, -1), fd), side = len(fx) > 1e-4 ? norm(add(qRot(between(qRot(q.hips, D), t), qRot(q.hips, X)), mul(norm(fx), 0.8))) : qRot(q.hips, X), hx = kw ? add(mul(norm(kb), kw), mul(side, 1 - kw)) : side;
    q['th' + s] = aim(D, X, t, hx); q['ca' + s] = aim(D, X, c, hx); q['fo' + s] = q['to' + s] = len(fd) > 1e-3 ? aim(Z, X, add(fd, mul(qRot(q['ca' + s], Y), len(fd) * 0.02)), qRot(q['ca' + s], X)) : q['ca' + s];
    const half = len(lx) / 2, rest = [k * half, -leg, 0]; a[s] = mul(add(at, sub(sub(F, H), rest)), 1 / leg);
  });
  return { h: mul(at, 1 / leg), q, a, f: 0 };
}
/** เกลี่ยตามเวลาแบบไม่หน่วง · รอยกระโดดเดี่ยวถูกตัดด้วยค่ากลางสามเฟรมก่อน */
function calm(T, V, sec) { const n = V.length, m = V.map((v, i) => (i && i < n - 1 ? v.map((x, c) => { const a = V[i - 1][c], b = V[i + 1][c]; return Math.max(Math.min(a, b), Math.min(Math.max(a, b), x)); }) : v)); return m.map((v, i) => { const o = v.map(() => 0); let s = 0; for (let j = i; j >= 0 && T[i] - T[j] < sec * 3; j--) s += acc(j); for (let j = i + 1; j < n && T[j] - T[i] < sec * 3; j++) s += acc(j); return o.map((x) => x / s); function acc(j) { const w = Math.exp(-0.5 * ((T[j] - T[i]) / sec) ** 2); for (let c = 0; c < o.length; c++) o[c] += m[j][c] * w; return w; } }); }
const SWAP = (() => { const o = Array.from({ length: 33 }, (_, i) => i); for (const [a, b] of [[1, 4], [2, 5], [3, 6], [7, 8], [9, 10], ...Array.from({ length: 11 }, (_, i) => [11 + i * 2, 12 + i * 2])]) { o[a] = b; o[b] = a; } return o; })();
/** ตัวตรวจจับมองหน้าเป็นหลังได้บางเฟรม (ป้ายซ้ายขวาสลับและความลึกกลับด้าน) เลือกด้านของทุกเฟรมให้ต่อเนื่องกันที่สุดทั้งคลิป */
export function unflip(F) {
  const alt = F.map((f) => ({ ...f, world: SWAP.map((i) => ({ ...f.world[i], z: -f.world[i].z })), ...(f.image && { image: SWAP.map((i) => f.image[i]) }) })), H = F.map((f, i) => [f, alt[i]]), gap = (a, b) => { let s = 0; for (let i = 11; i < 33; i++) s += Math.hypot(a.world[i].x - b.world[i].x, a.world[i].y - b.world[i].y, a.world[i].z - b.world[i].z); return s / 22; }, FEE = 0.02, back = [];
  let c = [0, FEE]; for (let k = 1; k < H.length; k++) { const n = [], from = []; for (const j of [0, 1]) { const a = c[0] + gap(H[k - 1][0], H[k][j]), b = c[1] + gap(H[k - 1][1], H[k][j]); from[j] = b < a ? 1 : 0; n[j] = Math.min(a, b) + j * FEE; } back.push(from); c = n; }
  let j = c[1] < c[0] ? 1 : 0; const o = []; for (let k = H.length - 1; k >= 0; k--) { o[k] = H[k][j]; if (k) j = back[k - 1][j]; }
  // หันหลังแล้วหันกลับภายในเสี้ยววินาทีเป็นไปไม่ได้ · กลับทางเดิม < 0.6 วิ หรือหมุนผ่าน < 0.3 วิ ถือว่ามองผิด
  const wide = (f, c) => f.world[11][c] - f.world[12][c] + f.world[23][c] - f.world[24][c], side = o.map((f) => { const x = wide(f, 'x'); return x > 0.06 ? 1 : x < -0.06 ? -1 : 0; }), dt = (a, b) => o[b].t - o[a].t;
  for (let k = 1; k < o.length; k++) { const s = side[k]; if (!s) continue; let a = k - 1; while (a >= 0 && !side[a]) a--; if (a < 0 || side[a] === s) continue; let b = k; while (b < o.length && side[b] !== -s) b++; if (b >= o.length) break; const same = wide(o[a], 'z') * wide(o[b], 'z') > 0; if (dt(a, b) < (same ? 0.6 : 0.3) + 0.07) { for (let i = a + 1; i < b; i++) if (side[i] === s) { o[i] = o[i] === F[i] ? alt[i] : F[i]; side[i] = -s; } } k = b - 1; }
  return o;
}
/** ตำแหน่งในภาพแม่นกว่าค่าสามมิติที่ตัวตรวจจับเดา: เอาแนวราบ/แนวตั้งจากภาพ เหลือแค่ความลึกจากค่าเดา · k = เชื่อภาพแค่ไหน */
export function fromImage(F, aspect, k = 0.8) {
  const B = [[11, 23], [12, 24], [23, 25], [24, 26], [25, 27], [26, 28], [11, 13], [12, 14], [13, 15], [14, 16]];
  return F.map((f) => { const m = f.image, w = f.world; if (!(m?.length >= 33)) return f; let a = 0, b = 0; for (const [i, j] of B) { a += Math.hypot((m[i].x - m[j].x) * aspect, m[i].y - m[j].y); b += Math.hypot(w[i].x - w[j].x, w[i].y - w[j].y); } if (a < 1e-4) return f; const s = b / a, cx = (m[23].x + m[24].x) / 2, cy = (m[23].y + m[24].y) / 2, hx = (w[23].x + w[24].x) / 2, hy = (w[23].y + w[24].y) / 2; return { ...f, world: w.map((q, i) => ({ ...q, x: q.x + ((m[i].x - cx) * aspect * s + hx - q.x) * k, y: q.y + ((m[i].y - cy) * s + hy - q.y) * k })) }; });
}
/** เฟรมดิบ [{ t, world: 33×{x,y,z,visibility}, image: 33×{x,y} }] → { times, cans } · aspect = กว้าง/สูงของภาพ
 *  ตัวตรวจจับให้ตำแหน่งเทียบสะโพก จึงหาความสูงจากเท้าที่ต่ำสุด และหาการเดินไปข้าง ๆ จากตำแหน่งในภาพ */
export function solve(frames, { aspect = 1, smooth = 0.045, plant = true, trust = 1 } = {}) {
  let F = frames.filter((f) => f.world?.length >= 33); if (F.length < 2) return null; F = fromImage(unflip(F), aspect, trust); const T = F.map((f) => f.t - F[0].t), raw = F.map((f) => f.world.flatMap((q) => [q.x, -q.y, -q.z])), W = calm(T, raw, smooth), P = W.map((v) => Array.from({ length: 33 }, (_, i) => v.slice(i * 3, i * 3 + 3)));
  const legs = P.map((p) => [0, 1].reduce((a, i) => a + len(sub(p[LM.kn[i]], p[LM.hip[i]])) + len(sub(p[LM.an[i]], p[LM.kn[i]])), 0) / 2).sort((a, b) => a - b), leg = legs[legs.length >> 1], sole = (p, i) => Math.min(p[LM.an[i]][1] - leg * 0.09, p[LM.toe[i]][1], p[LM.he[i]][1]);
  // ขนาดคนในภาพต่อเมตร ใช้แปลงการเลื่อนในภาพเป็นระยะจริง
  const img = F.every((f) => f.image?.length >= 33) ? calm(T, F.map((f, k) => { const m = f.image, c = [(m[23].x + m[24].x) / 2 * aspect, (m[23].y + m[24].y) / 2], sp = (a, b) => Math.hypot((m[a].x - m[b].x) * aspect, m[a].y - m[b].y), wd = (a, b) => Math.hypot(P[k][a][0] - P[k][b][0], P[k][a][1] - P[k][b][1]); let i = 0, w = 0; for (const [a, b] of [[11, 23], [12, 24], [23, 25], [24, 26], [25, 27], [26, 28]]) { i += sp(a, b); w += wd(a, b); } return [c[0], c[1], i / Math.max(w, 1e-4)]; }), smooth * 1.6) : null;
  const low = P.map((p) => Math.min(sole(p, 0), sole(p, 1))); // สะโพกสูงจากพื้นเท่าไร ถ้าเท้าที่ต่ำสุดแตะพื้น
  let ground = null; if (img) { const g = P.map((p, k) => img[k][1] / img[k][2] - low[k]).sort((a, b) => a - b); ground = g[Math.floor(g.length * 0.6)]; }
  const at = P.map((p, k) => { let y = -low[k]; if (img) { const air = ground - (img[k][1] / img[k][2] - low[k]); if (air > leg * 0.07) y += air - leg * 0.07; } return [img ? (img[k][0] - img[0][0]) / img[k][2] : 0, y - leg * 1.09, 0]; });
  // เท้าที่นิ่งอยู่บนพื้นต้องไม่ไหล: หาช่วงที่เท้าอยู่กับที่ แล้วตรึงไว้จุดเดียว
  const cans = P.map((p, k) => poseFrom(p, at[k], leg)); if (plant) for (const [i, s] of [[0, 'L'], [1, 'R']]) {
    const y = P.map((p, k) => sole(p, i) + at[k][1] + leg * 1.09), v = cans.map((c, k) => { const a = cans[Math.max(0, k - 1)], b = cans[Math.min(cans.length - 1, k + 1)], d = T[Math.min(cans.length - 1, k + 1)] - T[Math.max(0, k - 1)]; return len(sub(b.a[s], a.a[s])) / Math.max(d, 1e-3); }), on = y.map((h, k) => h < leg * 0.07 && v[k] < 0.85);
    for (let k = 0; k < on.length;) { if (!on[k]) { k++; continue; } let e = k; while (e + 1 < on.length && on[e + 1]) e++; if (T[e] - T[k] > 0.09) { const m = [0, 1, 2].map((c) => { const l = cans.slice(k, e + 1).map((q) => q.a[s][c]).sort((a, b) => a - b); return l[l.length >> 1]; }), R = 0.1; for (let j = 0; j < cans.length; j++) { const o = j < k ? T[k] - T[j] : j > e ? T[j] - T[e] : 0; if (o >= R) continue; const w = 1 - sm(0, R, o); if (on[j] && (j < k || j > e)) continue; cans[j].a[s] = add(mul(cans[j].a[s], 1 - w), mul(m, w)); } } k = e + 1; }
  }
  const x0 = cans[0].h[0], z0 = cans[0].h[2]; for (const c of cans) { c.h = [c.h[0] - x0, c.h[1], c.h[2] - z0]; for (const s of ['L', 'R']) c.a[s] = [c.a[s][0] - x0, c.a[s][1], c.a[s][2] - z0]; c.g = { L: [...HANDS.relax[1]], R: [...HANDS.relax[1]] }; } return { times: T, cans };
}
/** วิดีโอทั้งช่วง → ท่าที่แก้ต่อได้ ทุกคีย์ติดป้าย AI */
export function toAct(frames, { name = 'ท่าจากวิดีโอ', tol = 7, max = 240, ...o } = {}) { const s = solve(frames, o); if (!s) return null; const a = reduceKeys(s.times, s.cans, { name, tol, max }); return a && { ...a, keys: a.keys.map((k) => ({ ...k, by: 'ai' })) }; }
