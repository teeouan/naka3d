// สมองบอท: มองด้วยเรย์จริง มีเวลาตอบสนอง เล็งค่อย ๆ เข้าเป้า ยิงเป็นชุด และเดินตามแผนของทีม
import { GUNS, SKILL, EYE, dirOf, yawTo } from './data.js';
import { wrapAngle as wrap, clamp } from '../engine/math.js';
const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)], D = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
export const mind = () => ({ see: null, seen: 0, lost: 0, last: null, path: null, i: 0, goal: null, face: null, look: null, at: rnd(0, 0.2), ex: 0, ey: 0, et: 0, burst: 0, rest: 0, st: 1, stT: 0, stuck: 0, wait: 0, alert: null, post: null, calm: 0 });
/** คืนคำสั่งเดิน {f, s, yaw, jump, crouch, walk} */
export function think(G, a, dt) {
  const S = SKILL[G.skill], A = (a.ai ||= mind()), p = a.ch.p, eye = [p[0], p[1] + EYE[+a.crouch], p[2]], f = dirOf(a.yaw, 0), t = G.t, id = G.cur(a), w = GUNS[id], o = { f: 0, s: 0, yaw: a.yaw, jump: false, crouch: false, walk: false, use: false };
  if ((A.at -= dt) <= 0) {
    A.at = 0.11 + Math.random() * 0.05; let best = null, bd = 1e9; for (const v of G.live(1 - a.side)) { const q = v.ch.p, d = D(q, p) || 1; if (d > 75) continue; const cos = ((q[0] - p[0]) * f[0] + (q[2] - p[2]) * f[2]) / d; if (cos < S.fov && d > 4 && A.see !== v && !(A.alert && t - A.alert[3] < 1.2)) continue; if (!G.sees(eye, [q[0], q[1] + EYE[+v.crouch] - 0.05, q[2]]) && !(d < 35 && G.sees(eye, [q[0], q[1] + 0.8, q[2]]))) continue; if (d > 2 && G.smoky(eye, [q[0], q[1] + 1.2, q[2]])) continue; const k = d - (A.see === v ? 6 : 0); if (k < bd) { bd = k; best = v; } }
    if (best) { if (A.see !== best) { A.see = best; A.seen = t + S.re * rnd(0.75, 1.35) * (bd > 28 ? 1.25 : 1) * (a.side === 0 && a.sp < 1 ? S.hold : 1); A.burst = 0; } A.last = [...best.ch.p]; A.lost = 0; } else if (A.see) { A.lost += 0.13; if (A.lost > 0.5) { A.see = null; if (A.last && !a.bomb && G.phase === 'live' && Math.random() < 0.5) { A.goal = A.last; A.path = null; A.calm = t + 4; } } }
    const n = G.noise.at(-1); if (!best && n && n.side !== a.side && t - n.t < 0.5 && D(n.p, p) < 28) A.look = [...n.p, t + 1.4];
    // หน่วยวิทยุบอกกัน: เพื่อนเห็นศัตรูใกล้ ๆ ให้หันไปทางนั้น
    if (!best && a.side === 0 && G.phase === 'live') { const c = G.live(0).find((x) => x !== a && x.ai?.see && D(x.ai.see.ch.p, p) < 40); if (c) A.look = [...c.ai.see.ch.p, t + 0.8]; }
  }
  const e = A.see?.alive ? A.see : (A.see = null), am = a.am[id]; let ty = null, tp = 0; if (G.phase === 'freeze') return o;
  if (e) {
    const q = e.ch.p, d = D(q, p); if ((A.et -= dt) <= 0) { A.et = rnd(0.28, 0.6); const k = S.er * (e.sp > 3 ? 1.1 : 1) * (a.sp > 2 ? 1.25 : 1); A.ex = rnd(-k, k); A.ey = rnd(-k * 0.55, k * 0.45); A.hd = Math.random() < S.hd; } const ay = q[1] + (e.crouch ? 0.8 : A.hd ? 1.6 : 1.2), er = 0.0175 * clamp(9 / d, 0.4, 1.2); ty = yawTo(p, q) + A.ex * er; tp = Math.atan2(ay - eye[1], d) + A.ey * er; const off = Math.abs(wrap(ty - a.yaw)) * d;
    if ((A.stT -= dt) <= 0) { A.stT = rnd(0.35, 1); A.st = Math.random() < 0.5 ? 1 : -1; A.duck = Math.random() < 0.2 && d > 9; } const far = d > (id === 'shotgun' || id === 'knife' ? 7 : id === 'smg' ? 13 : 22), fire = t - a.shotT < 0.2 && w.auto;
    if (id === 'knife') o.f = 1; else if (id === 'sniper') o.s = t > a.next - 0.35 ? 0 : A.st * 0.8; else { o.s = A.st * (fire && d > 12 ? 0.2 : 0.75); o.f = far && !fire ? 0.8 : d < 4 ? -0.7 : 0; } o.crouch = A.duck && fire; const sd = [p[0] + Math.cos(a.yaw) * o.s * 1.1, p[1], p[2] - Math.sin(a.yaw) * o.s * 1.1]; if (o.s && G.grid.near(sd, 0) < 0) { o.s *= -0.4; A.st *= -1; }
    if (G.act(a)) o.use = !!a.use && (G.phase === 'planted' ? G.bomb.def > G.bomb.need * 0.55 : a.use > 2); if (o.use) o.f = o.s = 0;
    else if (w.slot === 4 || w.slot === 5) G.swap(a, a.inv[1] ? 1 : 2); else if (am && !am[0]) { if (a.slot === 1 && a.inv[2] && d < 14 && a.am[a.inv[2]][0] > 0) G.swap(a, 2); else if (am[1] > 0) G.reload(a); else G.swap(a, a.slot === 1 && a.inv[2] ? 2 : 3); }
    else if (t > A.seen && t >= a.next && !a.rel && off < 0.75 + d * 0.018 && t > A.rest && (id !== 'knife' || d < 2)) { if (A.burst <= 0) A.burst = w.auto ? Math.round(d > 24 ? rnd(2, 5) : rnd(4, 11)) : id === 'pistol' ? 3 : 1; G.trigger(a, true); if (--A.burst <= 0) A.rest = t + (w.auto ? rnd(0.16, 0.55) : rnd(0.05, 0.4)) / S.bu; }
    if (a.nades.nade && d > 11 && d < 24 && Math.random() < dt * 0.12) G.toss(a, 'nade', yawTo(p, q), clamp(0.02 + d * 0.014, 0, 0.5));
  } else {
    if (a.slot !== 1 && a.inv[1] && a.am[a.inv[1]][0] + a.am[a.inv[1]][1] > 0 && !a.use) G.swap(a, 1); else if (a.slot > 2 && !a.inv[1] && a.inv[2] && !a.use && a.am[a.inv[2]][0] + a.am[a.inv[2]][1] > 0) G.swap(a, 2); if (am && am[0] < w.mag * 0.55 && am[1] > 0 && !a.rel) G.reload(a); o.use = plan(G, a, A, dt); if (A.alert && t - A.alert[3] < 1.6) ty = yawTo(p, A.alert); else if (A.look && t < A.look[3]) ty = yawTo(p, A.look);
    if (A.goal && A.wait <= 0 && !o.use) {
      if (!A.path) { A.path = G.grid.path(p, A.goal, a.seed); A.i = 0; if (!A.path) { A.goal = null; A.wait = 0.5; } }
      if (A.path) { let n = A.path[A.i]; while (n && D(n, p) < 0.5) n = A.path[++A.i]; if (!n) { A.path = null; A.goal = null; } else { const l = D(n, p) < 3 && A.path[A.i + 1] ? A.path[A.i + 1] : n; if (ty === null) ty = yawTo(p, l); o.yaw = yawTo(p, n); o.f = 1; o.walk = G.quiet(a); A.stuck = a.sp < 0.8 ? A.stuck + dt : Math.max(0, A.stuck - dt * 2); if (A.stuck > 0.5) { o.jump = true; o.s = Math.random() < 0.5 ? 1 : -1; } if (A.stuck > 1.5) { A.path = null; A.stuck = 0; a.seed = Math.random() * 9; } } }
    } else { A.wait -= dt; if (ty === null && A.face) ty = yawTo(p, A.face) + Math.sin(t * 0.9 + a.seed) * 0.3; }
  }
  if (ty !== null) { const k = Math.min(1, dt * S.tr * (e ? 1 : 0.8)); a.yaw = wrap(a.yaw + wrap(ty - a.yaw) * k); a.pitch += (tp - a.pitch) * k; } if (e || !o.f) o.yaw = e ? a.yaw : o.yaw; return o;
}
/** เลือกที่ไป คืน true เมื่อกำลังวาง/กู้ระเบิด */
function plan(G, a, A, dt) {
  const p = a.ch.p, go = (q, face) => { if (!A.goal || D(A.goal, q) > 1) { A.goal = [...q]; A.path = null; } A.face = face || null; };
  if (G.t < A.calm && A.goal) return false; if (G.mode === 'tdm') { if (!A.goal || (A.rt = (A.rt || 0) - dt) <= 0) { A.rt = rnd(3, 6); let n = null, bd = 1e9; for (const v of G.live(1 - a.side)) { const d = D(v.ch.p, p) * rnd(0.7, 1.3); if (d < bd) { bd = d; n = v; } } go(n && Math.random() < 0.6 ? n.ch.p : G.grid.any()); } return false; }
  const b = G.bomb, B = G.sites; if (!B.length) { if (!A.goal) go(G.grid.any()); return false; }
  if (a.side === 1) {
    if (b.st === 'on') {
      // มีคนกู้: ทุกคนที่อยู่ใกล้กลับไปขวาง · ใกล้ระเบิด: วิ่งออกนอกรัศมี
      const df = G.live(0).some((o) => o.use > 0), away = D(b.p, p); if (df && away < 34) { A.wait = 0; A.post = null; if (away > 2) go(b.p, b.p); else { A.goal = null; A.face = b.p; } return false; }
      if (b.t < 6.5 && away < 30) { A.wait = 0; go(G.home[1].p, b.p); return false; }
      const s = B[b.site]; if (A.post?.s !== s || !A.post.on) { A.post = { s, on: 1, h: pick(s.guard) }; A.goal = null; } const h = A.post.h; if (D(h.p, p) > 1.3) go(h.p, h.f); else { A.goal = null; A.wait = 0.4; A.face = Math.random() < 0.5 ? h.f : b.p; } return false; }
    if (b.st === 'drop') { let n = a, bd = D(b.p, p); for (const o of G.live(1)) if (o.bot && D(o.ch.p, b.p) < bd) { n = o; bd = D(o.ch.p, b.p); } if (n === a) { go(b.p); return false; } }
    const s = B[G.plan.split && !a.bomb && a.id % 2 ? (G.plan.site + 1) % B.length : G.plan.site]; if (a.nades.can && !a.bomb) { const d = D(s.c, p); if (d > 9 && d < 18 && Math.random() < dt * 0.8) G.toss(a, 'can', yawTo(p, s.c), clamp(0.02 + d * 0.014, 0, 0.5)); }
    if (a.bomb && G.siteAt(p) === G.plan.site) { A.goal = null; A.path = null; A.wait = 0.2; return true; }
    // คนถือระเบิดรอให้เพื่อนนำหน้าก่อน (ไม่เกิน 9 วิ) เวลาใกล้หมดทุกคนเลิกรอ
    const late = G.clock < 45, d0 = D(s.c, p); if (late) A.wait = Math.min(A.wait, 0.2);
    if (a.bomb && !late && d0 > 13 && d0 < 45 && (A.hold || 0) < 9) { const m = G.live(1).filter((o) => o !== a); if (m.length && m.filter((o) => D(s.c, o.ch.p) < d0 - 3).length < Math.min(2, m.length)) { A.hold = (A.hold || 0) + dt; A.goal = A.path = null; A.wait = 0; A.face = s.c; return false; } }
    if (!A.goal) { if (a.bomb) go(G.near(s.c, 1.5)); else if (D(s.c, p) < 10) { const h = pick(s.guard); A.wait = rnd(1, 3); if (Math.random() < 0.5) go(h.p, h.f); else A.face = h.f; } else { go(G.near(s.c, 3.5)); if (!G.plan.rush && !late && !A.slow) { A.slow = 1; A.wait = rnd(0, 5) + (a.bomb ? 1.5 : 0); } } } return false;
  }
  if (b.st === 'on') {
    const d = D(b.p, p), n1 = G.live(1).length, late = d * 1.3 / 5 + (a.kit ? G.rule.kit : G.rule.defuse) > b.t && !a.use;
    // เสียเปรียบสองคนขึ้นไป ทั้งทีมอาจเลือกถอยเก็บปืน (ตัดสินครั้งเดียวต่อรอบ) · กู้ไม่ทันแล้วถอยแน่นอน
    if (n1 - G.live(0).length > 1 && G.plan.save === undefined) G.plan.save = Math.random() < [0.4, 0.6, 0.7][G.skill];
    if (late || (G.plan.save && n1 > 1 && d > 7 && !a.use)) { A.wait = 0; if (D(G.home[0].p, p) > 4) go(G.home[0].p, b.p); else { A.goal = null; A.face = b.p; } return false; }
    if (d < 1.3) { const other = G.live(0).some((o) => o !== a && o.use); if (!other && (!A.alert || G.t - A.alert[3] > 1.5 || b.t < 10)) { A.goal = null; A.wait = 0.1; return true; } } else {
      // รอเพื่อนที่ตามมาก่อนบุกคืนจุด ถ้าเวลายังพอ
      if (b.t > 19 && d > 11 && d < 22 && (A.hold || 0) < 6 && G.live(0).some((o) => o !== a && o.bot && D(o.ch.p, b.p) > d + 5)) { A.hold = (A.hold || 0) + dt; A.goal = A.path = null; A.wait = 0; A.face = b.p; return false; }
      if (!A.goal || D(A.goal, b.p) > 1) go(b.p);
    } return false; }
  if (!A.post) { const s = B[(G.live(0).indexOf(a) + G.round) % B.length]; A.post = { s, h: pick(s.holds) }; } const n = G.noise.at(-1); if (n && n.side === 1 && G.t - n.t < 1 && Math.random() < dt * 3) { const s = B.reduce((x, y) => (D(y.c, n.p) < D(x.c, n.p) ? y : x)); if (s !== A.post.s && D(s.c, n.p) < 40) { A.post = { s, h: pick(s.holds) }; A.goal = null; } }
  const h = A.post.h; if (D(h.p, p) > 1.3) go(h.p, h.f); else { A.goal = null; A.wait = 0.3; A.face = h.f; if (Math.random() < dt * 0.05) A.post.h = pick(A.post.s.holds); } return false;
}
