// ถืออาวุธระหว่างเดินและกระโดด: เลือกทิศอาวุธที่พ้นหัว ลำตัว ขา และพื้นตลอดคลิป แล้วให้แกว่งตามมือแค่บางส่วน · ไม่แตะ WebGL
import { add, sub, mul, mad, dot, len, norm, clamp, smooth, qMul, qConj, qRot, qAxis } from '../engine/math.js';
import { between, slerp, fromCan, cleanAct, ik2, bakeClip, reader } from '../engine/rig.js';
const ID = [0, 0, 0, 1], TIPS = new WeakMap();
/** ปลายอาวุธมือขวาในพิกัดช่องถือ [ปลายไกล, ปลายอีกด้าน] วัดจากผิวจริง · null = ไม่มีอาวุธยาว */
export function weaponOf(R) {
  if (TIPS.has(R)) return TIPS.get(R); const i = R.j.slR, g = R.model.geo, pal = R.model.skin.pal, P = []; let o = null;
  if (i !== undefined && g?.jo) for (let v = 0; v < g.pos.length / 3; v++) for (let c = 0; c < 4; c++) if (g.we[v * 4 + c] > 0.9 && pal[g.jo[v * 4 + c]].j === i) { const M = pal[g.jo[v * 4 + c]].ibm, p = [g.pos[v * 3], g.pos[v * 3 + 1], g.pos[v * 3 + 2]]; P.push([0, 1, 2].map((r) => (M[r] * p[0] + M[4 + r] * p[1] + M[8 + r] * p[2] + M[12 + r]) * R.S0[i][r])); }
  if (P.length) { const a = P.reduce((m, p) => (len(p) > len(m) ? p : m)), n = norm(a), b = P.reduce((m, p) => (dot(p, n) < dot(m, n) ? p : m)); if (len(a) > R.leg * 0.3) o = [a, mul(n, Math.min(0, dot(b, n)))]; }
  TIPS.set(R, o); return o;
}
/** ระยะจากจุด p ถึงเส้น a–b */
const gap = (p, a, b) => { const d = sub(b, a); return len(sub(p, mad(a, d, clamp(dot(sub(p, a), d) / (dot(d, d) || 1))))); };
const DIRS = Array.from({ length: 220 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 220, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
/** ร่างของท่าหนึ่งเฟรมในพิกัดกลาง หน่วยความยาวขา */
function frame(R, k, o = fromCan(R, k)) { const at = (n) => mul(qRot(R.Ci, o.P[R.j[n]]), 1 / R.leg), hd = at('head'), nk = R.j.neck !== undefined ? at('neck') : hd, up = norm(sub(hd, at('hips'))); return { hand: at('slR'), fore: norm(sub(at('haR'), at('loR'))), head: mad(hd, up, 0.16), neck: nk, hips: at('hips'), legs: ['L', 'R'].flatMap((s) => [[at('th' + s), at('ca' + s)], [at('ca' + s), mul(qRot(R.Ci, o.P[R.foot[s].e]), 1 / R.leg)]]) }; }
/** คะแนนเสียของทิศ d (ยิ่งน้อยยิ่งดี) และระยะห่างน้อยสุดจากตัว */
function rate(R, F, d, far, back, flr) {
  let c = 0, room = 9; for (const f of F) for (let i = 0; i <= 7; i++) { const s = -back + (far + back) * i / 7; if (Math.abs(s) < 0.16) continue; const p = mad(f.hand, d, s), g = Math.min(gap(p, f.hips, f.neck) - 0.2, len(sub(p, f.head)) - 0.24, ...f.legs.map(([a, b]) => gap(p, a, b) - 0.11), p[1] - flr - 0.04); room = Math.min(room, g); if (g < 0.06) c += (0.06 - g) * 9; }
  for (const f of F) c += Math.max(0, Math.abs(dot(d, f.fore)) - 0.55) * 1.6; return [c / F.length, room];
}
function pick(R, K, b0, far, back) { const flr = -(R.model.lift || 0) / (R.model.scale || 1) / R.leg, F = K.map((k) => frame(R, k)), m = norm(K.reduce((s, k) => add(s, qRot(k.q.slR, b0)), [0, 0, 0])); let best = null; for (const d of DIRS) { const [c, room] = rate(R, F, d, far, back, flr), v = c + (1 - dot(d, m)) * 0.16 + Math.max(0, d[0]) * 0.12; if (!best || v < best[0]) best = [v, d, room]; } return best; }
const base = (R) => { const w = weaponOf(R); return w && { b0: norm(qRot(R.al.slR, qRot(R.Ci, qRot(R.G0[R.j.slR], w[0])))), far: len(w[0]) / R.leg, back: len(w[1]) / R.leg }; };
const aim = (k, b0, d, soft) => { const q = k.q.slR, v = qRot(q, b0), t = norm(add(mul(d, 1 - soft), mul(v, soft))); return { ...k, q: { ...k.q, slR: qMul(between(v, t), q) } }; };
/** ท่าเดิน: ทิศเดียวทั้งรอบ แกว่งตามมือเล็กน้อย */
export function holdWalk(R, act) { const b = base(R); if (!b) return act; const n = Math.max(1, Math.floor(act.keys.length / 16)), d = pick(R, act.keys.filter((_, i) => i % n === 0), b.b0, b.far, b.back)[1], o = cleanAct({ ...act, keys: act.keys.map((k) => aim(k, b.b0, d, 0.12)) }); o.speed = act.speed; return o; }
/** ท่ากระโดดสามช่วง: ท่าพร้อม → ทิศกลางอากาศ → ท่าพร้อม */
export function holdJump(R, { up, air, land }) {
  const b = base(R); if (!b) return { up, air, land }; const some = (K, m) => K.filter((_, i) => i % Math.max(1, Math.floor(K.length / m)) === 0), a = pick(R, some(air.keys, 6), b.b0, b.far, b.back)[1], r = pick(R, [up.keys[0], ...land.keys.slice(Math.floor(land.keys.length * 0.45)).filter((_, i) => i % 3 === 0)], b.b0, b.far, b.back)[1], turn = between(r, a), mid = (u) => qRot(slerp(ID, turn, u), r), go = (act, f, s) => { const T = act.keys.at(-1).t; return cleanAct({ ...act, keys: act.keys.map((k) => aim(k, b.b0, mid(f(k.t / T)), s)) }); };
  return { up: go(up, (t) => smooth(0, 0.85, t), 0.08), air: go(air, () => 1, 0.08), land: go(land, (t) => 1 - smooth(0.02, 0.5, t), 0.08) };
}
/** ระยะห่างน้อยสุดของอาวุธจากตัวและพื้นตลอดท่า (หน่วยความยาวขา) ใช้ในเทสต์ */
export function clearance(R, act) { const b = base(R); if (!b) return 9; const flr = -(R.model.lift || 0) / (R.model.scale || 1) / R.leg; return Math.min(...act.keys.map((k) => rate(R, [frame(R, k)], norm(qRot(k.q.slR, b.b0)), b.far, b.back, flr)[1])); }
/** หมุนทิศ a ไปหา b ตามสัดส่วน u */
const slerpDir = (a, b, u) => qRot(slerp(ID, between(a, b), u), a);
/** ระยะห่างน้อยสุดของอาวุธทิศ d ในเฟรมเดียว = rate(R, [f], …)[1] แต่คิดด้วยตัวเลขล้วน เพราะถูกเรียกหลักหมื่นครั้งต่อคลิป */
function roomAt(f, d, far, back, flr, n = 7) {
  const S = (f.seg ||= [[f.hips, f.neck, 0.2], ...f.legs.map(([a, b]) => [a, b, 0.11])].map(([a, b, r]) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2]; return [a[0], a[1], a[2], x, y, z, x * x + y * y + z * z || 1, r]; })), h = f.hand, e = f.head; let room = 9;
  for (let i = 0; i <= n; i++) { const s = -back + (far + back) * i / n; if (Math.abs(s) < 0.16) continue; const x = h[0] + d[0] * s, y = h[1] + d[1] * s, z = h[2] + d[2] * s; let g = Math.min(y - flr - 0.04, Math.sqrt((x - e[0]) ** 2 + (y - e[1]) ** 2 + (z - e[2]) ** 2) - 0.24);
    for (const q of S) { const a = x - q[0], b = y - q[1], c = z - q[2]; let t = (a * q[3] + b * q[4] + c * q[5]) / q[6]; t = t < 0 ? 0 : t > 1 ? 1 : t; const u = a - q[3] * t, v = b - q[4] * t, w = c - q[5] * t, m = Math.sqrt(u * u + v * v + w * w) - q[7]; if (m < g) g = m; } if (g < room) room = g; } return room;
}
let NEAR = null;
/** ท่าสำเร็จรูปจากที่อื่น: เบนอาวุธเฉพาะช่วงที่จะทะลุตัวหรือพื้น หาเส้นทางที่ใกล้ท่าเดิมและลื่นที่สุดทั้งคลิป จังหวะฟันจึงยังอยู่ · K = ท่ากลางรายเฟรม */
export function holdClear(R, K, loop) {
  const b = base(R); if (!b || K.length < 2) return K; const flr = -(R.model.lift || 0) / (R.model.scale || 1) / R.leg, F = K.map((k) => frame(R, k)), V = K.map((k) => norm(qRot(k.q.slR, b.b0))), room = V.map((v, i) => roomAt(F[i], v, b.far, b.back, flr)); if (Math.min(...room) > 0) return K;
  NEAR ||= DIRS.map((d) => DIRS.map((e, i) => [i, dot(d, e)]).filter((x) => x[1] > 0.8).map(([i, c]) => [i, Math.acos(Math.min(1, c)) ** 2]));
  const N = DIRS.length, step = Math.max(1, Math.round(K.length / 60)), T = []; for (let i = 0; i < K.length; i += step) T.push(i); if (T.at(-1) !== K.length - 1) T.push(K.length - 1);
  const C = T.map((i) => Float64Array.from(DIRS, (d) => { const g = roomAt(F[i], d, b.far, b.back, flr); return Math.acos(clamp(dot(d, V[i]), -1, 1)) ** 2 * 0.5 + (g < 0.03 ? (0.03 - g) * 60 : 0); }));
  const path = (first) => { let a = first === undefined ? C[0].slice() : new Float64Array(N).fill(1e9); if (first !== undefined) a[first] = C[0][first]; const from = []; for (let t = 1; t < T.length; t++) { const n = new Float64Array(N).fill(1e9), f = new Int16Array(N); for (let i = 0; i < N; i++) { for (const [j, c] of NEAR[i]) { const v = a[j] + c * 5; if (v < n[i]) { n[i] = v; f[i] = j; } } n[i] += C[t][i]; } from.push(f); a = n; } let e = first ?? 0; if (first === undefined) for (let i = 1; i < N; i++) if (a[i] < a[e]) e = i; const p = [e]; for (let t = from.length - 1; t >= 0; t--) p.unshift(e = from[t][e]); return p; };
  let p = path(); if (loop) p = path(p.at(-1)); const at = (i) => { let t = 0; while (t < T.length - 2 && T[t + 1] < i) t++; const u = clamp((i - T[t]) / (T[t + 1] - T[t]), 0, 1); return norm(add(mul(DIRS[p[t]], 1 - u), mul(DIRS[p[t + 1]], u))); };
  // เกลี่ยทิศและน้ำหนัก: เฟรมที่ท่าเดิมพ้นตัวอยู่แล้วใช้ท่าเดิม
  const m = K.length - 1, ix = (i) => (loop ? ((i % m) + m) % m : clamp(i, 0, m)), w0 = room.map((g) => 1 - smooth(0, 0.1, g)), G = [1, 2, 3, 4, 3, 2, 1];
  const dirs = K.map((_, i) => { let w = 0; for (let o = -5; o <= 5; o++) w = Math.max(w, w0[ix(i + o)] * (1 - Math.abs(o) / 6)); const D = norm(G.reduce((s, g, o) => add(s, mul(at(ix(i + o - 3)), g)), [0, 0, 0])), far = Math.acos(clamp(dot(D, V[i]), -1, 1)); return slerpDir(V[i], D, Math.max(w, smooth(1, 1.9, far))); });
  // มุมบิดรอบด้ามต้องต่อเนื่อง: พาค่าจากเฟรมก่อนมา แล้วคลายกลับทีละน้อย ไม่งั้นอาวุธพลิกเมื่อทิศใหม่เกือบตรงข้ามทิศเดิม
  let c = null; const go = () => K.map((k, i) => { const t = dirs[i], near = between(V[i], t); if (!c) c = near; else { const p = qMul(between(norm(qRot(c, V[i])), t), c), d = qMul(p, qConj(near)), a = 2 * Math.atan2(dot(d.slice(0, 3), t), d[3]), r = a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a, e = Math.sign(r) * Math.max(0, Math.abs(r) - 0.12); c = qMul(qAxis(t, e), near); } return { ...k, q: { ...k.q, slR: qMul(c, k.q.slR) } }; }); let o = go(); if (loop) o = go(); return o;
}
// ---------- ท่าอาวุธ ----------
const OFFS = [[0, 0, 0], ...[0.07, 0.14, 0.21, 0.28, 0.36].flatMap((r) => Array.from({ length: 26 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 26, q = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * q * r, y * r, Math.sin(a) * q * r]; }))], STEP = OFFS.map((a) => OFFS.map((b) => { const d = len(sub(a, b)); return d * d; }));
/** ท่าโจมตี: ทิศฟันคงเดิมทุกเฟรม แต่ดันทั้งด้ามออกจากหัว ลำตัว และขา แล้วให้แขนตามไป มือซ้ายที่จับด้ามอยู่ยังจับที่เดิม · ไม่ยุ่งกับพื้น เพราะท่าทุบต้องโดนพื้น · w = { b0, far, back } ของอาวุธ (ไม่ใส่ = วัดจากโมเดล) */
export function holdPush(R, K, loop, w = base(R)) {
  if (!w || K.length < 2) return K; const { b0, far, back } = w, C1 = (p) => mul(qRot(R.Ci, p), 1 / R.leg);
  const F = K.map((k) => { const o = fromCan(R, k), f = frame(R, k, o), arm = (s) => { const h = R.j['ha' + s] ?? R.j['sl' + s]; return [C1(o.P[R.j['up' + s]]), C1(o.P[R.j['lo' + s]]), C1(o.P[h])]; }; f.R = arm('R'); f.L = arm('L'); f.d = norm(qRot(k.q.slR, b0)); f.top = len(sub(f.R[1], f.R[0])) + len(sub(f.R[2], f.R[1])); f.topL = len(sub(f.L[1], f.L[0])) + len(sub(f.L[2], f.L[1])); const at = R.j.slL === undefined ? f.L[2] : C1(o.P[R.j.slL]), v = sub(at, f.hand), s = dot(v, f.d); f.on = s > -back - 0.1 && s < far + 0.1 ? 1 - smooth(0.42, 0.7, len(sub(v, mul(f.d, s)))) : 0; return f; });
  const room = (f, o) => { const h = f.hand; f.hand = o ? add(h, o) : h; const g = roomAt(f, f.d, far, back, -99, 16); f.hand = h; return g; }, was = F.map((f) => room(f)); if (Math.min(...was) > 0) return K;
  // แขนยาวไม่พอ = เสียคะแนน · มือซ้ายที่จับด้ามต้องเอื้อมถึงด้วย
  const over = (f, o) => Math.max(0, len(sub(add(f.R[2], o), f.R[0])) - f.top * 0.985) + f.on * Math.max(0, len(sub(add(f.L[2], o), f.L[0])) - f.topL * 0.985), N = OFFS.length, W = (i, o) => qRot(K[i].q.s3, o);
  const C = F.map((f, i) => Float64Array.from(OFFS, (o) => { const v = W(i, o), g = room(f, v); return dot(o, o) * 3 + (g < 0.035 ? (0.035 - g) * 40 : 0) + over(f, v) * 40; }));
  const path = (first) => { let a = C[0].slice(); if (first !== undefined) a = a.map((v, i) => (i === first ? v : 1e9)); const from = []; for (let t = 1; t < K.length; t++) { const n = new Float64Array(N), p = new Int16Array(N); for (let i = 0; i < N; i++) { let b = 1e18, e = 0; const s = STEP[i]; for (let j = 0; j < N; j++) { const v = a[j] + s[j] * stiff; if (v < b) { b = v; e = j; } } n[i] = b + C[t][i]; p[i] = e; } from.push(p); a = n; } let e = first ?? 0; if (first === undefined) for (let i = 1; i < N; i++) if (a[i] < a[e]) e = i; const p = [e]; for (let t = from.length - 1; t >= 0; t--) p.unshift((e = from[t][e])); return p; };
  const m = K.length - 1, ix = (i) => (loop ? ((i % m) + m) % m : clamp(i, 0, m)), G = [1, 2, 3, 2, 1], E = 0.01, AX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  // การเกลี่ยดึงด้ามกลับเข้าตัวได้: สลับดันออกตามทางลาดกับเกลี่ยเบา ๆ แล้วเกลี่ยท้ายต่อเท่าที่คะแนนรวม (ชน + สะบัด) ยังดีขึ้น
  const push = (f, i, o) => { for (let k = 0; k < 6; k++) { const g = room(f, W(i, o)); if (g > 0.015) break; const n = AX.map((a) => room(f, W(i, mad(o, a, E))) - room(f, W(i, mad(o, a, -E)))), l = len(n); if (l < 1e-5) break; const t = mad(o, n, Math.min(0.05, 0.02 - g) / l); if (over(f, W(i, t)) > 0.02) break; o = t; } return o; };
  const plan = (w) => { stiff = w; let p = path(); if (loop) p = path(p.at(-1)); let q = K.map((_, i) => mul(G.reduce((s, g, o) => add(s, mul(OFFS[p[ix(i + o - 2)]], g)), [0, 0, 0]), 1 / 9)); for (let k = 0; k < 9; k++) { if (k) q = q.map((o, i) => add(mul(o, 0.5), mul(add(q[ix(i - 1)], q[ix(i + 1)]), 0.25))); q = q.map((o, i) => push(F[i], i, o)); } const mark = (q) => { let snap = 0, hit = 0; q.forEach((o, i) => { if (i && i < m) snap = Math.max(snap, len(sub(add(q[i - 1], q[i + 1]), mul(o, 2)))); hit += Math.max(0, -room(F[i], W(i, o))); }); return [hit * 3 + Math.max(0, snap - 0.05) * 6, q]; }; let top = mark(q); for (let k = 0; k < 6 && top[0] > 0.02; k++) { q = q.map((o, i) => add(mul(o, 0.5), mul(add(q[ix(i - 1)], q[ix(i + 1)]), 0.25))); const o = mark(q); if (o[0] < top[0]) top = o; } return top; };
  // ด้ามที่ต้องข้ามจากซีกหนึ่งของตัวไปอีกซีกทำให้แขนสะบัด: ลองให้เส้นทางหนืดขึ้น แล้วเก็บแบบที่ดีที่สุด
  let stiff = 14, best = plan(14); for (const w of [50, 160, 600]) { if (best[0] < 0.02) break; const o = plan(w); if (o[0] < best[0]) best = o; } const q = best[1];
  const reach = (k, f, s, v) => { if (len(v) < 1e-4) return k; const [a, b, c] = f[s], T = add(c, v), l = sub(b, a), n = norm(sub(c, a)), bend = mad(l, n, -dot(l, n)), pole = qRot(between(sub(c, a), sub(T, a)), len(bend) > len(l) * 0.08 ? bend : [s === 'L' ? 0.3 : -0.3, -1, -0.4]), [q1, q2] = ik2(a, b, c, T, pole); return { ...k, q: { ...k.q, ['up' + s]: qMul(q1, k.q['up' + s]), ['lo' + s]: qMul(q2, k.q['lo' + s]) } }; };
  return K.map((k, i) => { const v = W(i, q[i]); return reach(reach(k, F[i], 'R', v), F[i], 'L', mul(v, F[i].on)); });
}
/** ท่าอาวุธพร้อมเล่น: ดันด้ามแล้วอบ · การอบยกมือที่จมพื้นอาจพาด้ามกลับเข้าตัว จึงดันซ้ำจากท่าที่อบแล้วอีกครั้ง */
export function holdArt(R, K, fps, dur, loop, w) { const H = holdPush(R, K, loop, w), c = bakeClip(R, H, fps, dur); if (H === K || !c) return c; const r = reader(R.model, c), B = K.map((_, i) => r(Math.min(dur - 1e-4, i / fps))), P = holdPush(R, B, loop, w); return P === B ? c : bakeClip(R, P, fps, dur); }
