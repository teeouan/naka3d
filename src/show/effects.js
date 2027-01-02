// เอฟเฟกต์ของโหมดโชว์ท่า: เส้นแสงตามคมอาวุธ ลูกธนู คลื่นกระแทก ประกายไฟ เสียง · ทุกอย่างคิดจากเวลาในคอมโบ จึงหยุดและเลื่อนได้
import { mTRS, norm, cross, len, sub, add, mul, mad, clamp, smooth, rng } from '../engine/math.js';
import { qBasis } from '../engine/pose.js';
const AV = 36, TX = 9.6, R1 = rng(5), rnd = (a, b) => a + Math.random() * (b - a);
// ฝนลูกธนูที่ตกลงมาหลังยิงขึ้นฟ้า: [เวลา, x, z]
const RAIN = Array.from({ length: 22 }, () => [6.58 + R1() * 0.75, 2.2 + R1() * 4.6, -1.9 + R1() * 3.8]);

/** เสียงเหวี่ยง: หาจังหวะที่ปลายอาวุธเร็วสุดของแต่ละวง */
export function swings(G) {
  const o = [];
  for (let f = 3; f < G.B.frames - 3; f++) {
    const t = f / 120, V = (u) => Math.max(G.speed(u), G.speed2(u)), v = V(t);
    if (v > 8 && v >= V(t - 0.017) && v > V(t + 0.017) && t - (o.at(-1)?.[0] ?? -1) > (G.D.twin ? 0.075 : 0.2)) o.push([t - 0.03, clamp(v / 22, 0.35, 1)]);
  }
  return o;
}

/** วิถีลูกธนูทุกดอก คิดล่วงหน้าจากท่า · hit 1 = พื้น 2 = เป้า */
export function flights(G) {
  const o = G.D.K.SHOTS.map(([t, p]) => {
    const s = G.B.spear(t - 0.012), g = mad(s.p, s.dir, 0.75), d = s.z; let L = 60, hit = 0;
    if (d[1] < -0.02) { L = (g[1] - 0.05) / -d[1]; hit = 1; }
    if (d[0] > 0.3) { const l = (TX - g[0]) / d[0], y = g[1] + d[1] * l; if (l < L && y > 0.2 && y < 2.2) { L = l; hit = 2; } }
    return { t, p, g, d, L, hit, v: AV * (p > 1 ? 1.6 : 1) };
  });
  const dn = norm([0.34, -1, 0.03]);
  if (G.D.rain) for (const [t, x, z] of RAIN) o.push({ t: t - 9 / AV, p: 0.35, rain: 1, g: mad([x, 0.03, z], dn, -9), d: dn, L: 9, hit: 1, v: AV });
  return o;
}

/** วาดคันธนูที่งอตามแรงน้าว ลูกที่พาดสาย ลูกที่บินหรือปักอยู่ และเป้า */
export function drawBow(G, ents, s) {
  const last = G.arrows.reduce((a, q) => (!q.rain && q.t <= G.t && q.t > a ? q.t : a), -9), u0 = G.t - last;
  G.arm.set(u0 < 0.4 ? Math.sin(u0 * 95) * -0.1 * Math.exp(-u0 * 13) : s.dr); G.arm.sync(G.app.R.gl);
  const put = (a, d) => { const x = norm(cross(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), w = G.world(a); ents.push({ model: G.arrow, M: mTRS(w, qBasis(x, d, cross(x, d)), [1, 1, 1]), c: w, r: 0.9, tint: [1, 1, 1, 0] }); };
  if (s.dr > 0.03 && u0 > 0.08) put(mad(mad(s.p, s.dir, 0.75), s.z, -0.17 - 0.37 * s.dr), s.z);
  const big = G.arrows.find((q) => q.p > 1), gone = G.t > big.t + big.L / big.v;
  for (const q of G.arrows) {
    const u = G.t - q.t, L = Math.min(u * q.v, q.L);
    if (u < 0 || (!q.hit && u > 1.2) || (q.hit === 2 && gone)) continue;
    put(mad(q.g, q.d, L - (L >= q.L ? 0.68 : 0.8)), q.d);
  }
  const T = G.W.defs.get('target'); if (!T || gone) return;
  const b = T.model.bounds, k = 1.9 / (b.max[1] - b.min[1]), p = G.world([TX + 0.12, -b.min[1] * k, 0]);
  ents.push({ model: T.model, M: mTRS(p, qBasis([0, 0, 1], [0, 1, 0], [-1, 0, 0]), [k, k, k]), c: add(p, [0, 1, 0]), r: 1.6, tint: [1, 1, 1, 0] });
}

/** เส้นแสงละเอียด 1/480 วินาที โค้งเนียนแม้เฟรมน้อย · ส่วนที่จมพื้นค่อย ๆ จาง ไม่พับแบน */
export function ribbon(G) {
  const D = G.tracers.data, dt = 1 / 480, N = 100, [A, B, C] = G.D.glow, [e0, e1, e2] = G.D.edge, [v0, v1] = G.D.fast, gy = G.root; let o = 0;
  const put = (p, c, k) => { D[o++] = p[0]; D[o++] = p[1]; D[o++] = p[2]; D[o++] = c[0]; D[o++] = c[1]; D[o++] = c[2]; D[o++] = k; };
  const quad = (a, b, c, d, ca, cb, ka, kb, kc, kd) => { if (o + 42 > D.length) return; put(a, ca, ka); put(b, cb, kb); put(c, cb, kc); put(a, ca, ka); put(c, cb, kc); put(d, ca, kd); };
  for (const [at, sp] of G.D.twin ? [[G.B.spear, (t) => G.speed(t)], [G.B.spear2, (t) => G.speed2(t)]] : [[G.B.spear, (t) => G.speed(t)]]) { if (G.D.twin && G.twin.cut(G.t)) break; const P = [];
  for (let i = 0; i < N; i++) {
    const t = G.t - i * dt; if (t < 0.02) break;
    const q = at(t), a = i / N, k = (1 - a) ** 1.7 * smooth(v0, v1, sp(t)) * G.live(t), w = (s) => G.world(mad(q.p, q.dir, s)), f = (p) => k * smooth(gy - 0.04, gy + 0.12, p[1]), pm = w(e1), pb = w(e2);
    P.push({ a: w(e0 + a * (e1 - e0) * 0.7), m: pm, b: pb, k: f(pb), n: f(pm) * 0.55 });
  }
  for (let i = 0; i + 1 < P.length; i++) { const p = P[i], q = P[i + 1]; if (p.k + q.k < 0.004) continue; quad(p.a, p.m, q.m, q.a, A, B, 0, p.n, q.n, 0); quad(p.m, p.b, q.b, q.m, B, C, p.n, p.k, q.k, q.n); } }
  // หางลูกธนู หันเข้าหากล้อง
  for (const q of G.arrows) {
    const u = G.t - q.t, end = q.L / q.v; if (u <= 0 || u > end + 0.16) continue;
    const L = Math.min(u, end) * q.v, k = u > end ? 1 - (u - end) / 0.16 : 1, h0 = G.world(mad(q.g, q.d, L)), t0 = G.world(mad(q.g, q.d, Math.max(0, L - (q.p > 1 ? 7 : q.rain ? 1.6 : 3.2)))), s = mul(norm(cross(q.d, sub(G.cam.p, h0))), q.p > 1 ? 0.075 : 0.022);
    quad(t0, h0, add(h0, s), t0, A, C, 0, k, 0, 0); quad(t0, h0, sub(h0, s), t0, A, C, 0, k, 0, 0);
  }
  // คลื่นกระแทกบนพื้น
  for (const [t, p, gd] of G.hits) {
    const u = G.t - t; if (!gd || p < 0.9 || u < 0 || u > 0.55) continue;
    const g = G.tip(t), r = p * 2.1 * (1 - Math.exp(-u * 7)), w = 0.1 + 0.34 * p * u, k = (1 - u / 0.55) ** 2 * 0.8, at = (a, d) => G.world([g[0] + Math.sin(a) * d, 0.035, g[2] + Math.cos(a) * d]), r0 = Math.max(0, r - w * 2), r2 = r + w * 0.3;
    for (let i = 0; i < 48; i++) { const a = i / 48 * 6.2832, b = (i + 1) / 48 * 6.2832; quad(at(a, r0), at(a, r), at(b, r), at(b, r0), A, B, 0, k, k, 0); quad(at(a, r), at(a, r2), at(b, r2), at(b, r), B, A, k, 0, 0, k); }
  }
  G.tracers.n = o / 7;
}

/** เสียงและอนุภาคที่เกิดระหว่างเวลา a ถึง b */
export function events(G, a, b) {
  if (b <= a) return;
  const f = G.fx, S = G.S, hit = (t) => a < t && b >= t, [, G1, G2] = G.D.glow;
  for (const [t, v] of G.swing) if (hit(t)) S.fx('swing', v);
  for (const [t, p, gd] of G.hits) if (hit(t)) {
    G.bang = { t, p }; if (!gd) { S.fx('hit', p * 0.8); continue; }
    const n = Math.round(20 * p), g = G.tip(t), w = G.world([g[0], 0.05, g[2]]);
    f.burst(w, n * 2, { sp: 7 * p ** 0.4, up: 0.9, life: 0.75, s0: 0.05, s1: 0.01, g: 11, drag: 0.6, c: mul(G2, 1.2), kind: 0 });
    f.burst(w, n, { sp: 3.4, up: 0.35, life: 1.1, s0: 0.22, s1: 0.75, drag: 2.6, c: [0.1, 0.095, 0.1], a: 0.13, kind: 1 });
    if (p > 0.9) f.burst(w, n, { sp: 5.5, up: 1.5, life: 1.1, s0: 0.075, s1: 0.05, g: 13, drag: 0.4, c: [0.13, 0.12, 0.12], a: 1, kind: 3, vr: 7 });
    f.add({ p: [w[0], w[1] + 0.3, w[2]], life: 0.14, s0: 0.2, s1: 0.5 + 0.35 * Math.min(p, 1.4), c: mul(G1, 0.4), kind: 2 }); S.fx(p > 1.1 ? 'boom' : 'thud', Math.min(1, p));
  }
  for (const q of G.arrows) {
    if (!q.rain && hit(q.t)) { const w = G.world(q.g); S.fx('bow', 0.6 + q.p * 0.3); f.burst(w, 8 + 14 * q.p, { sp: 3, up: 0.4, life: 0.4, s0: 0.04, s1: 0.005, drag: 2, c: G2, kind: 0 }); if (q.p > 1) { G.bang = { t: q.t, p: 1 }; f.add({ p: w, life: 0.12, s0: 0.15, s1: 0.7, c: mul(G1, 0.45), kind: 2 }); } }
    if (!q.hit || !hit(q.t + q.L / q.v)) continue;
    const w = G.world(mad(q.g, q.d, q.L)), big = q.p > 1; f.burst(w, big ? 70 : q.rain ? 5 : 14, { sp: big ? 8 : 2.6, up: 0.8, life: 0.6, s0: 0.05, s1: 0.01, g: 8, drag: 0.8, c: G2, kind: 0 });
    if (big) f.burst(w, 34, { sp: 5, up: 1, life: 1.2, s0: 0.12, s1: 0.1, g: 9, drag: 0.6, c: [0.4, 0.26, 0.13], a: 1, kind: 3, vr: 8 }); S.fx(big ? 'boom' : 'thud', q.rain ? 0.22 : 0.7);
  }
  // ฝุ่นตอนเท้าออกแรง ละอองจากคมอาวุธ และกลีบซากุระ
  for (const t of G.D.dust) if (hit(t)) { const q = G.B.hip(t); f.burst(G.world([q[0], 0.05, q[2]]), 9, { sp: 1.7, up: 0.35, life: 0.8, s0: 0.2, s1: 0.75, drag: 2.4, c: [0.13, 0.12, 0.13], a: 0.24, kind: 1 }); S.fx('land', 0.35); }
  if (G.live(b) > 0.1 && G.speed(b) > 11 && Math.random() < (b - a) * 90) f.add({ p: G.world(G.tip(b, rnd(G.D.edge[0], G.D.edge[2]))), v: [rnd(-1, 1), rnd(-0.4, 1), rnd(-1, 1)], drag: 1.5, life: rnd(0.25, 0.6), s0: 0.045, s1: 0.005, c: G2, kind: 0 });
  if (Math.random() < (b - a) * 5) { const c = G.cam.p; f.add({ p: [c[0] + rnd(-7, 7), G.root + rnd(2.4, 5), rnd(-7, 3)], v: [rnd(0.3, 1), -0.55, rnd(-0.2, 0.5)], drag: 0, life: 6, s0: 0.07, s1: 0.07, c: [0.7, 0.3, 0.36], a: 1, kind: 3, vr: rnd(-3, 3) }); }
}
