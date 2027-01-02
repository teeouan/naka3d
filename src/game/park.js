// ข้ามรั้วและปีนบันไดลิงของผู้เล่น · ท่าจาก Ajian Motion (ข้อมูลท่า MIT) ตัดเป็นช่วงแล้วให้เกมเป็นคนพาตัวไป มือกับเท้าจึงตรงกับของจริงในฉาก
import { rigOf, reader, bakeClip, fk } from '../engine/rig.js';
import { Animator } from '../engine/anim.js';
import { add, mad, sub, dot, qRot, clamp, lerp, smooth, damp, dampAngle } from '../engine/math.js';
/** ระยะขั้นบันได ความสูงขั้นแรก และความยาวขาของต้นทาง (ม.) */
export const RUNG = 0.283, FIRST = 0.268, LEG = 0.838, topOf = (n) => FIRST + RUNG * (n - 1) + 0.016;
const LADDER = 'aj_climb_ladderwalk', T0 = 3.38, T1 = 4.63, T2 = 5.95, RISE = RUNG * 2;
// [ท่า, ถีบตัว, อยู่เหนือรั้ว, เท้าแรกลง, เท้าสองลง, ความสูงรั้วต้นทาง, มือที่ยัน, เริ่มยัน, เลิกยัน]
const VAULT = { dash: ['aj_flight_raildash', 1.633, 2.0, 2.267, 2.469, 0.92, 'R', 1.83, 2.07], mid: ['aj_flight_railmiddle', 1.52, 1.89, 2.25, 2.44, 0.86, 'L', 1.7, 1.98], fold: ['aj_flight_railfold', 1.433, 1.87, 2.15, 2.325, 0.93, 'R', 1.58, 2.05], reach: ['aj_flight_railreach', 1.53, 1.87, 2.12, 2.31, 0.68, 'R', 1.73, 1.93], air: ['aj_flight_airfree', 1.68, 1.98, 2.27, 2.47, 0.66, '', 0, 0] };
const fwd = (y) => [Math.sin(y), 0, Math.cos(y)], SETS = new WeakMap();
export const needsPark = (W) => W.ents.some((e) => e.def.ladder || (e.role === 'start' && e.char?.vault));
/** โหลดท่าไว้ก่อน (ไฟล์เดียวราว 80 KB) คืน Promise */
export const loadPark = (W) => W.lib.sp?.need(LADDER);
const ready = (G) => G.W.lib.sp?.has(LADDER) && rigOf(G.P.model);

/** ตัดช่วงของท่า ย้ายจุดอ้างอิงไปอยู่ใต้ตัว · org(วินาที, ท่า) → [x, y, z] หน่วยความยาวขา */
const FIST = [0.75, 0.86, 0.9, 0.92, 0.92, 0];
function cut(lib, model, id, t0, t1, org, loop) {
  const S = lib.sp, c = S.raw(id, true), R = rigOf(model), rd = reader(S.src, c), F = Math.max(3, Math.round((t1 - t0) * 30) + 1), dur = t1 - t0, f = (F - 1) / dur, path = [];
  const K = Array.from({ length: F }, (_, i) => { const t = t0 + i / f, k = rd(Math.min(c.dur - 1e-4, t)), o = org(t, k), m = (v) => sub(v, o); path.push(o); return { ...k, f: -9, g: id === LADDER ? { L: FIST, R: FIST } : c.grip, h: m(k.h), a: { L: m(k.a.L), R: m(k.a.R) } }; });
  if (loop) { const a = K[0]; for (let i = F - 4; i < F; i++) { const u = (i - F + 5) / 4, k = K[i], mx = (p, q) => p.map((v, n) => lerp(v, q[n], u)); k.h = mx(k.h, a.h); k.a = { L: mx(k.a.L, a.a.L), R: mx(k.a.R, a.a.R) }; for (const r in k.q) { const s = k.q[r].reduce((v, x, n) => v + x * a.q[r][n], 0) < 0 ? -1 : 1, q = k.q[r].map((v, n) => lerp(v, a.q[r][n] * s, u)), l = Math.hypot(...q); k.q[r] = q.map((v) => v / l); } } }
  const o = bakeClip(R, K, f, dur); o.loop = !!loop; o.bare = 1; return { clip: o, path, f };
}
/** จุดที่อาจเกี่ยวรั้วของแต่ละเฟรม [เดินหน้า, สูง] เป็นเมตรที่สเกล 1 */
function outline(model, name) { const A = new Animator(model), c = model.clips[name], R = rigOf(model), k = model.scale || 1, o = [], n = Math.round(c.dur * 30); for (let i = 0; i <= n; i++) { A.play(name, { loop: false, force: true, at: Math.min(c.dur - 1e-4, c.dur * i / n), fade: 0 }); A.prev = null; A.fade = 1; A.update(0); const P = fk(R.J, A.t, A.r, A.s).P, l = []; for (const s of ['L', 'R']) for (const [j, r] of [[R.foot[s].e, 0.09], [R.j['to' + s], 0.03], [R.j['ca' + s], 0.06], [R.j['th' + s], 0.14]]) if (j !== undefined) l.push([P[j][2] * k, (P[j][1] - r * R.leg) * k + (model.lift || 0)]); o.push(l); } return o; }
/** ตำแหน่งข้อในท่า ณ เวลาหนึ่ง (เมตร พิกัดตัวละคร) */
function jointAt(model, name, t, get) { const A = new Animator(model), c = model.clips[name], R = rigOf(model); A.play(name, { loop: false, force: true, at: clamp(t, 0, c.dur - 1e-4), fade: 0 }); A.prev = null; A.fade = 1; A.update(0); return A.at(get(R)); }
const handAt = (m, n, s, t) => jointAt(m, n, t, (R) => R.j['ha' + s] ?? R.j['lo' + s]);
/** ช่วงที่มือเท้าเกาะอยู่ในหนึ่งรอบการปีน (สัดส่วนของรอบ) */
export const HOLD = { foL: [0, 0.616], foR: [0.48, 1.112], haL: [0.432, 1.07], haR: [-0.064, 0.56] };
/** ท่าชุดนี้ของโมเดลหนึ่ง อบครั้งแรกที่ใช้ */
function movesFor(lib, model) {
  if (!SETS.has(model)) SETS.set(model, { v: {} }); const q = SETS.get(model), C = model.clips;
  return {
    climb() { if (q.climb) return q.climb; const u = 1 / LEG, y0 = 0.845 * u, r = RISE / (T1 - T0) * u, up = cut(lib, model, LADDER, T0, T1, (t, k) => [0, y0 + (t - T0) * r, k.h[2]], true), z = up.path[0][2] * LEG, end = topOf(7) * u, a = T1, out = cut(lib, model, LADDER, T1, T2, (t, k) => [0, lerp(y0 + RISE * u, end, smooth(a + 0.1, 5.75, t)), k.h[2]]); C['~pk:climb'] = up.clip; C['~pk:top'] = out.clip; const hold = {}; for (const b in HOLD) { const m = (HOLD[b][0] + HOLD[b][1]) / 2; hold[b] = { m, y: jointAt(model, '~pk:climb', (m - Math.floor(m)) * up.clip.dur, (R) => (b[0] === 'f' ? R.foot[b.at(-1)].e : R.j[b] ?? R.j['lo' + b.at(-1)]))[1] }; } return (q.climb = { z, hold, out: out.path.map((p) => [(p[2] - out.path[0][2]) * LEG, (p[1] - out.path[0][1]) / (end - y0 - RISE * u)]), dur: T2 - T1 }); },
    vault(k) { if (q.v[k]) return q.v[k]; const [id, a, , , e] = VAULT[k], t0 = a - 0.34, n = '~pk:' + k; C[n] = cut(lib, model, id, t0, e + 0.1, (_, c) => [c.h[0], 0, c.h[2]]).clip; return (q.v[k] = { n, t0, pts: outline(model, n) }); },
  };
}
/** ความยาวขาของผู้เล่นเทียบต้นทาง */
const ratio = (P) => rigOf(P.model).leg * (P.model.scale || 1) * P.s / LEG;

// ---------- บันไดลิง ----------
/** รูปทรงของบันไดในฉากตอนนี้: โคน ยอด และทิศที่ปีนเข้าหา */
function shape(e) { const q = e.cq, f = qRot(q, [0, 0, -1]), l = Math.hypot(f[0], f[2]) || 1, n = e.def.ladder, sy = e.s[1]; return { p: e.cp, f: [f[0] / l, 0, f[2] / l], top: e.cp[1] + topOf(n) * sy, sp: RUNG * sy }; }
/** บันไดที่กดปีนได้ตอนนี้ */
export function ladderNear(G) {
  const P = G.P; if (P.st !== 'move' || !P.ch.ground || G.sideOn || !G.W.ents.some((e) => e.def.ladder) || !ready(G)) return null; let best = null, bd = 1e9;
  for (const e of G.W.ents) { if (!e.def.ladder || e.gone || e.hidden) continue; const q = shape(e), v = sub(P.ch.p, q.p), z = dot(v, q.f), x = Math.abs(v[0] * q.f[2] - v[2] * q.f[0]), low = Math.abs(v[1]) < 0.6 && z < 0.1 && z > -1.5, high = Math.abs(P.ch.p[1] - q.top) < 0.5 && z > -0.1 && z < 1.5; if (x > 0.8 || !(low || high)) continue; const d = Math.abs(z) + x; if (d < bd) { bd = d; best = { e, high, label: high ? 'ปีนลง' : 'ปีนบันได' }; } } return best;
}
export function climb(G, { e, high }) {
  const P = G.P, M = movesFor(G.W.lib, P.model).climb(), L = ratio(P), q = shape(e), r = q.sp * 2 / (RISE * L), fit = r > 0.78 && r < 1.3 ? 2 : r > 1.56 && r < 2.6 ? 1 : 0, rise = fit ? q.sp * fit : RISE * L; P.st = 'climb'; P.t = 0; P.hold = P.buf = P.jbuf = 0; P.blk = false; P.emote = null; P.anim.keep(null); P.vx = P.vz = P.sp = 0; P.ch.v = [0, 0, 0]; P.ch.ground = false; P.ch.on = null;
  P.pk = { k: 'climb', e, M, L, rise, fit, h: high ? q.top - q.p[1] : Math.max(0, P.ch.p[1] - q.p[1]), from: [...P.ch.p], in: 0, out: high ? 1 : 0, dir: high ? -1 : 1, v: 0 }; if (high) { P.pk.turn = 0.28; P.anim.play(P.mv.walk, { speed: 1.6, fade: 0.1 }); } else P.anim.play('~pk:climb', { fade: 0.18, force: true }); G.sound.fx('step', 0.8);
}
/** ปล่อยมือ · back = ถีบตัวออกจากบันได */
function letGo(G, back) { const P = G.P, k = P.pk, f = shape(k.e).f; P.pk = null; P.st = 'move'; P.t = 0; P.ch.air = 0.2; if (back) { P.ch.v[1] = 4.2; P.vx = -f[0] * 3.4; P.vz = -f[2] * 3.4; P.jumped = true; P.anim.play(P.mv.jump, { loop: false, speed: P.mv.leap ? 1 : 2.4, fade: 0.1, force: true }); G.sound.fx('jump'); } }
function climbTick(G, dt, inp, first) {
  const P = G.P, k = P.pk, C = P.ch, A = P.anim, q = shape(k.e); if (k.e.gone || (k.at && Math.hypot(...sub(C.p, k.at)) > 0.05)) { P.pk = null; P.st = 'move'; return; }
  const yaw = Math.atan2(q.f[0], q.f[2]), H = q.top - q.p[1], back = mad(q.p, q.f, k.M.z * k.L), full = H - k.rise; P.yaw = dampAngle(P.yaw, yaw, 16, dt);
  if (k.turn > 0) { k.turn -= dt; const u = smooth(0.28, 0, k.turn), z = k.M.out.at(-1)[0] * Math.max(k.L, 0.85), to = mad([back[0], q.top, back[2]], q.f, z); C.p = k.from.map((v, i) => lerp(v, to[i], u)); k.at = [...C.p]; if (k.turn <= 0) { A.play('~pk:top', { loop: false, force: true, at: k.M.dur, speed: -1.5, fade: 0.14 }); k.t = k.M.dur; } return; }
  if (k.out) { // ช่วงขึ้นหรือลงที่ขอบบน
    k.t = clamp(k.t + dt * 1.5 * k.dir, 0, k.M.dur); const O = k.M.out, x = k.t / k.M.dur * (O.length - 1), i = Math.min(O.length - 2, Math.floor(x)), u = x - i, z = lerp(O[i][0], O[i + 1][0], u) * Math.max(k.L, 0.85), y = lerp(O[i][1], O[i + 1][1], u); C.p = mad([back[0], q.p[1] + lerp(full, H, y), back[2]], q.f, z); k.at = [...C.p]; if (A.cur?.c.name === '~pk:top') { A.cur.t = k.t; A.cur.speed = 0; }
    if (k.dir > 0 && k.t >= k.M.dur) { P.pk = null; P.st = 'move'; P.t = 0; C.p[1] += 0.02; C.ground = true; C.air = 0; P.vx = q.f[0] * 1.4; P.vz = q.f[2] * 1.4; A.play(P.mv.idle, { fade: 0.22 }); } else if (k.dir < 0 && k.t <= 0) { k.out = 0; k.h = full; A.play('~pk:climb', { fade: 0.12, force: true }); } return;
  }
  if (first && inp.hit.jump) return letGo(G, true); if (first && inp.hit.roll) return letGo(G);
  const want = Math.abs(inp.y) > 0.15 ? inp.y : 0; k.v = damp(k.v, want * (inp.sprint ? 1.45 : 1.05) * clamp(k.L, 0.6, 1.1), 12, dt); const h0 = k.h; k.h = Math.min(full, k.h + k.v * dt); if (k.h <= 0 && k.v < 0) { C.p = [back[0], q.p[1] + 0.03, back[2]]; P.pk = null; P.st = 'move'; C.ground = true; C.air = 0; return; } k.h = Math.max(0, k.h);
  // จังหวะท่าคิดจากความสูง เท้าจึงลงตรงขั้นเสมอ ไม่ว่าจะขึ้น ลง หรือหยุดกลางทาง
  const ph = (k.h - full) / k.rise, c = A.cur, n = (x) => Math.floor((x - full) / (k.rise / 2)); k.in = Math.min(1, k.in + dt / 0.22); const u = k.in * k.in * (3 - 2 * k.in); C.p = [0, 1, 2].map((i) => lerp(k.from[i], [back[0], q.p[1] + k.h, back[2]][i], u)); k.at = [...C.p]; if (c?.c.name === '~pk:climb') { c.t = (ph - Math.floor(ph)) * c.c.dur; c.speed = 0; } if (n(h0) !== n(k.h)) G.sound.fx('stone', 0.5);
  if (k.h >= full - 1e-4 && want > 0) { k.out = 1; k.dir = 1; k.t = 0; A.play('~pk:top', { loop: false, force: true, speed: 0, fade: 0.1 }); }
}

// ---------- ข้ามรั้ว ----------
/** สิ่งกีดขวางเตี้ยข้างหน้าที่ข้ามได้ คืน { d, dep, H, f, c } หรือ null */
export function fenceAhead(G, dir, far) {
  const P = G.P, C = P.ch, W = G.W.phys, p = C.p; let h = null; for (const y of [0.32, 0.6]) { const r = W.ray([p[0], p[1] + y, p[2]], dir, far + 0.3, { terrain: false }); if (r && Math.abs(r.n[1]) < 0.35 && (!h || r.t < h.t)) h = r; } 
  // ราวโปร่ง: เส้นยิงลอดช่องได้ จึงกวาดหาขอบบนจากด้านบนแล้วยิงเข้าหาตรงความสูงนั้น
  if (!h) for (let s = 0.2; s < far + 0.3; s += 0.05) { const r = W.ray([p[0] + dir[0] * s, p[1] + 1.5, p[2] + dir[2] * s], [0, -1, 0], 1.08, { terrain: false }); if (!r) continue; const q = W.ray([p[0], p[1] + 1.5 - r.t - 0.025, p[2]], dir, far + 0.3, { terrain: false }); if (q && Math.abs(q.n[1]) < 0.35) h = q; break; }
  if (!h || h.col?.ent?.def.ladder) return null;
  const nl = Math.hypot(h.n[0], h.n[2]), f = [-h.n[0] / nl, 0, -h.n[2] / nl]; if (dot(f, dir) < 0.72) return null; const d = h.t * dot(f, dir), face = mad([p[0], p[1], p[2]], dir, h.t), Y = 1.55, down = (s) => { const q = mad(face, f, s), r = W.ray([q[0], p[1] + Y, q[2]], [0, -1, 0], Y + 1.6); return r ? p[1] + Y - r.t : p[1] - 9; }, top = down(0.05), H = top - p[1]; if (H < 0.42 || H > 1.28) return null;
  let dep = 0.05; while (dep < 0.85 && down(dep + 0.05) > top - 0.28) dep += 0.05; if (dep > 0.8) return null;
  return { d, dep, H, f, face, down };
}
export function vault(G, mx, mz) {
  const P = G.P, C = P.ch; if (!P.char.vault || G.sideOn || P.fly || !ready(G)) return false; const l = Math.hypot(mx, mz); if (l < 0.3) return false; const L = ratio(P), v = clamp(P.sp, 3.8, 7.6), rate = clamp(v / (4 * clamp(L, 0.8, 1.1)), 0.9, 1.5), q = fenceAhead(G, [mx / l, 0, mz / l], v * 0.52 / rate); if (!q || q.H > 0.72 + 0.62 * L) return false; /* ตัวเตี้ยข้ามรั้วสูงเกินอกไม่ได้ */
  const k = q.dep > 0.42 ? 'fold' : q.H < 0.55 ? 'air' : q.H < 0.76 * Math.max(L, 0.8) ? 'reach' : (P.pkn = !P.pkn) ? 'dash' : 'mid', V = VAULT[k], [, tA, tc, tB, tE, , hand, h0, h1] = V, mid = q.d + q.dep / 2, lead = Math.max(mid / v, 0.24 / rate), va = mid / lead, tail = (tE - tc) / rate, end = q.dep / 2 + v * tail, y1 = q.down(q.dep / 2 + v * (tB - tc) / rate), y2 = q.down(end), y0 = C.p[1];
  if (Math.max(y1, y2) > y0 + 0.35 || Math.min(y1, y2) < y0 - 1.4) return false; const over = mad([C.p[0], y0 + q.H + 0.55, C.p[2]], q.f, 0); if (G.W.phys.ray(over, q.f, mid + end + 0.3, { terrain: false })) return false; for (const s of [end, q.dep / 2 + v * (tB - tc) / rate]) { const e = mad(q.face, q.f, s), b = G.W.phys.sphere([e[0], Math.max(y1, y2) + C.r + 0.12, e[2]], C.r * 0.9); if (b) return false; }
  const M = movesFor(G.W.lib, P.model).vault(k), t0 = tc - lead * rate, bump = (t) => smooth(tA - 0.08, tc - 0.17, t) * (1 - smooth(tc + 0.1, tB + 0.02, t)), zAt = (t) => { const s = (t - t0) / rate; return s < lead ? s * va - mid : (s - lead) * v; }; let lift = -0.2;
  M.pts.forEach((pts, i) => { const t = M.t0 + i / 30, b = bump(t); if (b < 0.3) return; for (const [z, y] of pts) if (Math.abs(zAt(t) + z * P.s) < q.dep / 2 + 0.03) lift = Math.max(lift, (q.H + 0.012 - y * P.s) / b); }); lift = Math.min(lift, q.H + 0.25); const side = hand && Math.abs(handAt(P.model, M.n, hand, (h0 + h1) / 2 - M.t0)[0]) * P.s;
  P.st = 'vault'; P.t = 0; P.jbuf = 0; P.hold = 0; P.emote = null; P.anim.keep(null); P.inv = Math.max(P.inv, 0.3); const right = [-q.f[2], 0, q.f[0]]; P.pk = { k: 'vault', f: q.f, t0, t: t0, tA, tc, tB, tE, rate, zAt, bump, lift, p0: [...C.p], mid, y0, y1, y2, v, hand, h0, h1, grab: hand && add(mad(mad(C.p, q.f, mid), right, hand === 'R' ? side : -side), [0, q.H + 0.035, 0]), w: 0, n: M.n }; P.anim.play(M.n, { loop: false, force: true, at: clamp(t0 - M.t0, 0, 9), speed: rate, fade: 0.1 }); C.on = null; G.sound.fx('jump', 0.7); G.dust(C.p, 4); return true;
}
function vaultTick(G, dt) {
  const P = G.P, k = P.pk, C = P.ch; k.t += dt * k.rate; const t = Math.min(k.t, k.tE), z = k.zAt(t) + k.mid, base = t < k.tB ? lerp(k.y0, k.y1, smooth(k.tc, k.tB, t)) : lerp(k.y1, k.y2, smooth(k.tB, k.tE, t)); if (k.at && Math.hypot(...sub(C.p, k.at)) > 0.05) { P.pk = null; P.st = 'move'; return; }
  C.p = mad([k.p0[0], base + k.bump(t) * k.lift, k.p0[2]], k.f, z); C.ground = false; C.air = 0.05; C.v = [0, 0, 0]; k.at = [...C.p]; P.yaw = dampAngle(P.yaw, Math.atan2(k.f[0], k.f[2]), 18, dt); P.sp = k.v; k.w = k.hand ? smooth(k.h0 - 0.1, k.h0, t) * (1 - smooth(k.h1, k.h1 + 0.1, t)) : 0; if (k.hand && !k.hit && t > k.h0) { k.hit = true; G.sound.fx('stone', 0.8); } if (!k.land && t > k.tB) { k.land = true; G.sound.fx('land', 0.5); G.dust(C.p, 5); }
  if (k.t >= k.tE) { P.pk = null; P.st = 'move'; P.t = 0; C.ground = true; C.air = 0; C.p[1] += 0.02; P.vx = k.f[0] * k.v; P.vz = k.f[2] * k.v; P.jumped = false; }
}
/** เดินเวลา คืน true เมื่อกำลังปีนหรือข้ามอยู่ (เกมไม่ต้องขยับตัวเอง) */
export function parkTick(G, dt, inp, first) { const P = G.P, k = P.pk; if (!k) return false; if (P.st !== k.k) { P.pk = null; return false; } (k.k === 'climb' ? climbTick : vaultTick)(G, dt, inp, first); return true; }
/** หลังคำนวณท่า: ดึงมือไปแตะของจริง */
export function parkHands(G) {
  const P = G.P, k = P?.pk; if (!k) return; const R = rigOf(P.model), cy = Math.cos(P.yaw), sy = Math.sin(P.yaw), go = (b, to, w) => { const s = b.at(-1), arm = b[0] === 'h', c = arm ? R.j[b] : R.foot[s].e; if (c === undefined || (!arm && R.foot[s].loose)) return; const d = sub(to, P.ch.p); P.anim.pull(R.j[(arm ? 'up' : 'th') + s], R.j[(arm ? 'lo' : 'ca') + s], c, [(d[0] * cy - d[2] * sy) / P.s, d[1] / P.s, (d[0] * sy + d[2] * cy) / P.s], w); };
  if (k.k === 'vault') { if (k.w > 0.01) go('ha' + k.hand, k.grab, k.w); return; } if (k.out || k.turn > 0 || k.in < 0.5) return;
  const e = k.e, q = shape(e), full = q.top - q.p[1] - k.rise, ph = (k.h - full) / k.rise, rt = [-q.f[2], 0, q.f[0]], n = e.def.ladder, base = FIRST * e.s[1], all = smooth(0.5, 1, k.in);
  for (const b in HOLD) { const [a, z] = HOLD[b], c = Math.floor(ph - a + 0.07), u = ph - c, w = smooth(a - 0.07, a, u) * (1 - smooth(z, z + 0.07, u)) * all; if (w < 0.01) continue; const H = k.M.hold[b], s = b.at(-1) === 'R' ? 1 : -1; let y = full + (c + H.m) * k.rise + H.y * P.s;
    if (b[0] === 'f') { if (!k.fit) continue; const an = 0.093 * k.L, i = Math.round((y - an - base) / q.sp); y = i < 0 ? 0.08 * k.L : base + Math.min(n - 1, i) * q.sp + an; go(b, add(mad(mad(q.p, q.f, -0.09 * k.L), rt, 0.085 * k.L * s), [0, y, 0]), w); } else { const small = k.L < 0.7, i = Math.round((y + 0.1 - base) / q.sp); y += 0.13 * k.L; /* จับสูงขึ้นให้อยู่กลางช่วงแขน ไม่หลุดตอนตัวขึ้นไปแล้ว */ /* แขนสั้นจับที่ขั้น ไม่ถึงราวข้าง */ k.grip ||= {}; k.grip[b] = { w, p: add(mad(mad(q.p, q.f, -0.065), rt, (small ? 0.26 * k.L : 0.259 * e.s[0] + 0.01) * s), [0, small && i < n ? base + Math.max(0, i) * q.sp + 0.02 : y, 0]) }; go(b, k.grip[b].p, w); } }
}
