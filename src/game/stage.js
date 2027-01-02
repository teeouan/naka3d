// เวทีท่า: ต่อท่าหลายคลิปเป็นคลิปเดียว เดินจริงไม่ลื่น และวางของประกอบท่า (ประตู ลิ้นชัก เครื่องมือ) ให้ขยับตามมือ · ไม่แตะ WebGL
// ทุกช่วงถูกหมุนและเลื่อนให้ต่อจากจุดจบของช่วงก่อน แล้วค่อยอบลงโครงครั้งเดียว ตำแหน่งตั้งต้นของตัวละครจึงไม่ต้องขยับระหว่างเล่น
import { rigOf, reader, bakeClip, toCan, fromCan, toClip, slerp, ROLES } from '../engine/rig.js';
import { readGear, gearMesh, gearAt, trackAt } from '../engine/gearclip.js';
import { boundsOf } from '../engine/gltf.js';
import { qAxis, qMul, qRot, qConj, mTRS, mMul, mPoint, clamp, smooth, lerp, sub, wrapAngle } from '../engine/math.js';
import { SREF } from './sports.js';
const UP = [0, 1, 0], FPS = 30, FADE = 0.3, yawQ = (y) => qAxis(UP, y), mix3 = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u), LR = ['L', 'R'];
export const MAXSEQ = 12, SEQREF = /^lib:(s:[a-z0-9_]{1,60}|[mp]:[\w]{1,48})$/;
/** รายการท่าในชุด ตรวจรูปแบบและตัดส่วนเกิน */
export const cleanSeq = (l) => (Array.isArray(l) ? l.filter((x) => typeof x === 'string' && SEQREF.test(x)).slice(0, MAXSEQ) : []);
const head = (k) => { const f = qRot(slerp(k.q.hips, k.q.s3, 0.5), [0, 0, 1]); return Math.atan2(f[0], f[2]); };
const mixK = (a, b, u) => { const q = {}; for (const r of ROLES) if (a.q[r] && b.q[r]) q[r] = slerp(a.q[r], b.q[r], u); const g = a.g && b.g ? { L: a.g.L.map((v, i) => lerp(v, b.g.L[i], u)), R: a.g.R.map((v, i) => lerp(v, b.g.R[i], u)) } : u < 0.5 ? a.g : b.g; return { h: mix3(a.h, b.h, u), a: { L: mix3(a.a.L, b.a.L, u), R: mix3(a.a.R, b.a.R, u) }, q, f: lerp(a.f || 0, b.f || 0, u), ...(g ? { g } : {}) }; };
/** ท่าสองท่าต่างกันแค่ไหน 0 = เหมือนกัน · ใช้กำหนดเวลาเปลี่ยนท่า */
const gap = (a, b) => { let m = Math.abs(a.h[1] - b.h[1]) * 3; for (const r of ['hips', 's3', 'upL', 'upR', 'thL', 'thR', 'caL', 'caR']) m = Math.max(m, 2 * Math.acos(Math.min(1, Math.abs(a.q[r].reduce((s, v, i) => s + v * b.q[r][i], 0))))); return m; };

export class Stage {
  constructor(W) { this.W = W; this.on = new Map(); this.kits = new Map(); this.up = null; this.list = []; }
  reset() { for (const S of this.on.values()) if (S.far) S.o.dis = 0; this.on.clear(); }
  of(o) { return this.on.get(o) || null; }
  /** ของประกอบของท่า: ตาข่ายสร้างครั้งแรกที่ใช้ */
  kit(id) { let k = this.kits.get(id); if (k !== undefined) return k; const b = this.W.lib.sp?.props(id); if (b === undefined) return null; k = null; if (b) { k = readGear(b); for (const o of k.props) { const g = gearMesh(o.parts), m = (o.model = { geo: { ...g, jo: null, we: null, parts: [{ mat: { name: 'ของประกอบ', base: [1, 1, 1, 1], metal: 0, rough: 0.62, map: null, mr: null, nm: null, nmScale: 1, em: [0, 0, 0], emMap: null, cut: 0, blend: false, two: false, gl: null }, start: 0, count: g.idx.length }] }, bounds: boundsOf(g.pos), skin: null, clips: {} }); this.up?.(m); } } this.kits.set(id, k); return k; }
  /** ท่ากลางทุกเฟรมของท่าหนึ่ง 30 เฟรมต่อวินาที · ท่าวนสั้นเล่นซ้ำจนครบ 2.4 วินาที */
  cans(ref) {
    const s = SREF.exec(ref)?.[1]; if (s) { const K = this.W.lib.sp?.cans(s); return K ? { K, id: s } : null; } const o = this.W.lib.origin(ref); if (!o) return null; const rd = reader(o.model, o.clip), n = Math.max(2, Math.round(o.clip.dur * FPS) + 1), K = Array.from({ length: n }, (_, i) => rd(Math.min(o.clip.dur - 1e-4, i / FPS))); if (gap(K[0], K[n - 1]) < 0.35 && n < 72) { const one = K.slice(0, -1); while (K.length < 72) K.push(...one); } return { K, id: null };
  }
  /** ชื่อคลิปที่ต่อแล้วบนโครงของ model หรือ null */
  clip(model, refs, loop) {
    const R = rigOf(model), C = model.clips, n = `~seq:${loop ? 1 : 0}:${refs.join()}${model.of ? '' : ''}#${model.key || ''}`; if (!R) return null; if (C[n]?.rig === R) return n;
    const d = {}; for (const s of LR) { const v = qRot(R.Ci, sub(R.P0[R.foot[s].e], R.P0[R.j.hips])); d[s] = [v[0] / R.leg, 0, v[2] / R.leg]; }
    /* หมุนรอบสะโพกแล้วเลื่อน · เท้าเก็บเป็นระยะจากท่ายืน จึงต้องหมุนท่ายืนไปด้วย */
    const turn = (k, y, t) => { const Q = yawQ(y), q = {}, a = {}; for (const r in k.q) q[r] = qMul(Q, k.q[r]); for (const s of LR) { const v = qRot(Q, [k.a[s][0] + d[s][0], 0, k.a[s][2] + d[s][2]]); a[s] = [v[0] - d[s][0] + t[0], k.a[s][1], v[2] - d[s][2] + t[1]]; } const h = qRot(Q, [k.h[0], 0, k.h[2]]); return { ...k, h: [h[0] + t[0], k.h[1], h[2] + t[1]], q, a }; };
    let out = [], segs = [], E = [0, 0], Y = 0; for (const ref of refs) {
      const c = this.cans(ref); if (!c) continue; const K = c.K, N = K.length, O = out.length ? Math.floor(Math.min(9, out.length / 3, N / 3)) : 0, base = out.length - O; if (O) { const k = out[base]; E = [k.h[0], k.h[2]]; Y = head(k); }
      const y = wrapAngle(Y - head(K[0])), h = qRot(yawQ(y), [K[0].h[0], 0, K[0].h[2]]), t = [E[0] - h[0], E[1] - h[2]], B = K.map((k) => turn(k, y, t)), x = O ? clamp(Math.round(gap(out.at(-1), B[0]) * 9) - 3, 0, 20) : 0, L = O + x;
      if (O) { const A = out.slice(base); out.length = base; for (let i = 0; i < L; i++) { const u = (i + 1) / (L + 1); out.push(mixK(A[Math.min(A.length - 1, i)], B[Math.max(0, i - x)], u * u * (3 - 2 * u))); } out.push(...B.slice(L - x)); } else out.push(...B);
      segs.push({ id: c.id, ref, f0: base + x, n: N, y, t, a: base, b: 0 }); if (segs.length > 1) segs.at(-2).b = base + L;
    }
    if (!segs.length) return null; segs.at(-1).b = out.length - 1; const a = out[0], b = out.at(-1), far = Math.hypot(b.h[0] - a.h[0], b.h[2] - a.h[2]) * R.leg > 0.6 || Math.abs(wrapAngle(head(b) - head(a))) > 1; if (loop && !far) { const L = clamp(Math.round(gap(b, a) * 9) + 6, 6, 26); for (let i = 1; i <= L; i++) { const u = i / L; out.push(mixK(b, a, u * u * (3 - 2 * u))); } }
    const c = bakeClip(R, out, FPS, (out.length - 1) / FPS); if (!c) return null; const m = R.leg * (model.scale || 1); c.rig = R; c.loop = !!loop && !far; c.bare = 1; c.seq = { far, path: out.map((k) => [k.h[0] * m, k.h[2] * m, head(k)]) }; c.show = segs.filter((s) => s.id).map((s) => ({ id: s.id, f0: s.f0, a: s.a / FPS, b: s.b / FPS, y: s.y, t: s.t, n: s.n })); c.steps = segs.map((s) => [s.ref, s.a / FPS]); C[n] = c; return n;
  }
  /** เริ่มเล่นชุดท่ากับ o (วัตถุในฉาก หรือผู้เล่น) จากจุดที่ยืนอยู่ */
  play(o, refs, loop = false) {
    const A = o.anim, n = A && this.clip(o.model, cleanSeq(refs), loop); if (!n) return false; const old = this.on.get(o); if (old) this.end(o, true); const c = o.model.clips[n], s = o.s?.[0] ?? o.s ?? 1; A.keep(null);
    this.on.set(o, { o, n, c, loop, far: loop && c.seq.far, s, p: o.ch ? [...o.ch.p] : o.ai ? [...o.ai.ch.p] : [...o.cp], yaw: o.ch ? o.yaw : o.ai ? o.ai.yaw : (o.rot[1] * Math.PI) / 180, refs: [...refs], dis: o.dis || 0 }); A.play(n, { loop: c.loop, force: true, fade: 0.25 }); return true;
  }
  /** จุดที่ตัวละครอยู่จริงในโลก และทิศที่หัน */
  where(S) { const P = S.c.seq.path, f = clamp((S.o.anim.cur?.t || 0) * FPS, 0, P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), u = f - i, v = qRot(yawQ(S.yaw), [lerp(P[i][0], P[i + 1][0], u) * S.s, 0, lerp(P[i][1], P[i + 1][1], u) * S.s]); return { p: [S.p[0] + v[0], S.p[1], S.p[2] + v[2]], yaw: S.yaw + P[i][2] + wrapAngle(P[i + 1][2] - P[i][2]) * u }; }
  /** ยังเล่นอยู่ไหม (ถูกท่าอื่นแทรก = ไม่) */
  live(S) { return S.o.anim.cur?.c.name === S.n; }
  /** จบหรือหยุดกลางคัน: เก็บท่าปัจจุบันเป็นคลิปเฟรมเดียวที่จุดใหม่ ท่าถัดไปจึงผสมต่อได้ไม่กระโดด */
  end(o, quiet) {
    const S = this.on.get(o); if (!S) return null; this.on.delete(o); if (S.far) o.dis = S.dis; if (!this.live(S)) return null; const w = this.where(S), A = o.anim, R = rigOf(o.model), y = w.yaw - S.yaw, k = toCan(R, A.t, A.r, A.s), q = {}, a = {}, Q = yawQ(-y); for (const r in k.q) q[r] = qMul(Q, k.q[r]);
    for (const s of LR) { const d = qRot(R.Ci, sub(R.P0[R.foot[s].e], R.P0[R.j.hips])).map((v) => v / R.leg), v = qRot(Q, [k.a[s][0] + d[0] - k.h[0], 0, k.a[s][2] + d[2] - k.h[2]]); a[s] = [v[0] - d[0], k.a[s][1], v[2] - d[2]]; }
    const n = '~seqend', c = toClip(R, [fromCan(R, { ...k, h: [0, k.h[1], 0], q, a })], FPS, 0.01); c.bare = 1; if (A.clips === o.model.clips) A.clips = Object.create(o.model.clips); A.clips[n] = c; A.bound.delete(n); A.play(n, { loop: false, force: true, fade: 0 }); A.prev = null; A.fade = 1; if (!quiet && !o.ch && !o.ai) { if (this.W.play) this.W.mat(o, w.p, yawQ(w.yaw)); if (o.mv) A.play(o.mv.idle, { fade: FADE }); } return w;
  }
  /** เดินเวลาของตัวที่เกมคุม คืน true = ยังทำท่าอยู่ ตัวเกมไม่ต้องขยับเอง */
  hold(o) {
    const S = this.on.get(o); if (!S) return false; const C = o.ch || o.ai?.ch; if (!this.live(S)) { this.on.delete(o); if (S.far) o.dis = S.dis; return false; } const w = this.where(S); if (S.o.anim.cur.done && !S.loop) { this.end(o); C.p = [w.p[0], w.p[1] + 0.02, w.p[2]]; if (o.ai) { o.ai.yaw = w.yaw; o.ai.home = [...C.p]; } else o.yaw = w.yaw; return false; } C.p = w.p; C.v = [0, 0, 0]; C.ground = true; C.air = 0; return true;
  }
  /** หยุดตามสั่ง ให้ตัวละครยืนต่อตรงจุดที่ถึงแล้ว */
  stop(o) { const S = this.on.get(o), C = o.ch || o.ai?.ch, w = S && this.end(o); if (w && C) { C.p = [w.p[0], w.p[1] + 0.02, w.p[2]]; if (o.ai) { o.ai.yaw = w.yaw; o.ai.home = [...C.p]; } else o.yaw = w.yaw; } return !!w; }
  /** เมทริกซ์ตั้งต้นของตัวที่กำลังเล่น (ผู้เล่นและตัวที่มี AI ย้ายจุดจริงทุกเฟรม แต่ภาพยึดจุดเริ่ม) */
  fix(o) { const S = this.on.get(o); if (!S) return; o.M = mTRS(S.p, yawQ(S.yaw), [S.s, S.s, S.s], o.M); const w = this.where(S); o.c = [w.p[0], w.p[1] + 0.9 * S.s, w.p[2]]; }
  /** หลังคำนวณท่าทุกตัว ก่อนวาด: วนรอบ ดึงมือแตะของ และคืนรายการของที่ต้องวาด */
  frame(actors, cam) {
    const L = this.list; L.length = 0; for (const [o, S] of [...this.on]) { if (!o.ch && !this.W.ents.includes(o)) { this.on.delete(o); continue; } if (!this.live(S)) { if (!o.ch && !o.ai) { this.on.delete(o); if (S.far) o.dis = S.dis; } continue; } const cur = o.anim.cur; if (cur.done && (S.loop || (!this.W.play && !o.ai && !o.ch))) { cur.t = 0; cur.done = false; o.anim.update(0); } else if (cur.done && !o.ch && !o.ai) { this.end(o); continue; } if (S.far) { const t = cur.t, D = S.c.dur; o.dis = Math.max(S.dis, 1 - Math.min(smooth(0, 0.35, t), smooth(0, 0.35, D - t))); } this.fix(o); }
    for (const o of actors) { const c = o.anim?.cur?.c.src; if (!c?.show || o.hidden || o.gone || (cam && Math.hypot(o.c[0] - cam[0], o.c[2] - cam[2]) > 70)) continue; this.dress(o, c, o.anim.cur.t, L, cam); } return L;
  }
  dress(o, c, t, L, cam) {
    const R = rigOf(o.model), sp = this.W.lib.sp, m = R.leg * (o.model.scale || 1), k = m / (sp?.leg || 0.89), H = qRot(R.Ci, R.P0[R.j.hips]).map((v) => v * (o.model.scale || 1)), near = !cam || Math.hypot(o.c[0] - cam[0], o.c[2] - cam[2]) < 22;
    for (const s of c.show) {
      const in1 = s.a <= 0 ? 1 : smooth(s.a, s.a + FADE, t), vis = Math.min(in1, s.b >= c.dur - 0.02 || c.show.length < 2 ? 1 : 1 - smooth(s.b - FADE, s.b, t)); if (vis <= 0.001) continue; const K = this.kit(s.id); if (!K) continue; const f = clamp(t * FPS - s.f0, 0, s.n - 1), Q = qMul(R.C, yawQ(s.y)), T = qRot(R.C, [H[0] + s.t[0] * m, 0, H[2] + s.t[1] * m]), B = mTRS(T, Q, [k, k, k]), dis = Math.max(1 - vis, o.dis || 0);
      for (const q of K.props) { const g = gearAt(q, f); if (Math.max(...g.s) < 0.01) continue; const it = (q.pool ||= new WeakMap()).get(o) || {}; q.pool.set(o, it); it.model = q.model; it.M = mMul(o.M, mMul(B, mTRS(g.p, g.q, g.s))); const b = q.model.bounds; it.c = mPoint(it.M, b.c); it.r = b.r * k * Math.max(...g.s) * (o.s?.[0] ?? o.s ?? 1); it.tint = WHITE; it.dis = dis; it.noShadow = dis > 0.6; L.push(it); }
      if (near && vis > 0.5) for (const [h, a, b, W] of K.touch) { const w = smooth(a - 4, a, f) * (1 - smooth(b, b + 4, f)) * smooth(0.5, 1, vis); if (w < 0.02) continue; const e = LR[h], i = R.j['ha' + e]; if (i === undefined) continue; const v = mPoint(B, trackAt(W, clamp(f - a, 0, b - a))); o.anim.pull(R.j['up' + e], R.j['lo' + e], i, v, w); }
    }
  }
}
const WHITE = [1, 1, 1, 0];
