// ส่วนการยิงของโหมดยิง: กระสุน แรงถีบ รีโหลด มีด ระเบิดขว้าง ควัน ความเสียหาย (ผสมเข้า Match ใน match.js)
import { mTRS, qAxis, add, sub, mul, mad, norm, dot, len, dist, damp, clamp, wrapAngle } from '../engine/math.js';
import { GUNS, NADE, SMOKE, FUSE, MAXCASH, kick, dirOf, yawTo, harm } from './data.js';
import { rayLimb, decal } from './shoot.js';
import { beats } from './view.js';

const RAD = Math.PI / 180, rnd = (a, b) => a + Math.random() * (b - a), solid = (c) => !c.ent?.def?.clip;
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export const combat = {
  // ---------- รีโหลด ----------
  reload(a) {
    const id = this.cur(a), w = GUNS[id], m = a.am[id];
    if (!w.mag || !m || a.rel || m[0] >= w.mag || !m[1]) return;
    a.rel = this.t + w.reload; a.zoom = 0; a.si = 0; a.relIn = this.t + w.reload * 0.7; if (a !== this.me || !this.view || !beats(id)) this.snd('reload', a, 0.55);
    if (a === this.me) this.view?.reload(w.reload);
    const c = w.pose === 'rifle' ? 'RfRel' : 'PsRel'; a.anim.playUpper(c, { speed: a.anim.clips[c].dur / w.reload });
  },
  /** กระสุนเข้าตอนเสียบแม็ก สลับปืนหลังจากนั้นจึงไม่เสียของ */
  reloaded(a) {
    const id = this.cur(a), m = a.am[id]; a.relIn = 0; if (!m) return;
    const n = Math.min(GUNS[id].mag - m[0], m[1]); m[0] += n; m[1] -= n;
  },

  // ---------- ยิง ----------
  /** ความกระจายเป็นองศา ตามการยืน เดิน ลอย และจำนวนนัดที่ยิงติดกัน */
  spread(a, w) {
    const z = a.zoom && w.zsp ? w.zsp : w.sp; if (!a.ch.ground) return z[2];
    return z[0] * (a.crouch ? 0.75 : 1) + z[1] * clamp((a.sp - 1.6) / 3.6) + (w.auto || w.slot === 2 ? Math.min(a.si, 10) * 0.045 : 0);
  },
  trigger(a, press) {
    const id = this.cur(a), w = GUNS[id], t = this.t;
    if (t < a.next || this.phase === 'freeze' || this.phase === 'end' || a.slot === 5) return;
    if (w.slot === 4) { if (press) this.toss(a, id, a.yaw, a.pitch); return; }
    if (w.slot === 3) { this.stab(a, w); return; }
    if ((!w.auto && !press) || a.rel) return;
    const m = a.am[id];
    if (!m?.[0]) { if (a === this.me) this.sound.shot?.('empty', 0.5); a.next = t + 0.25; this.reload(a); return; }
    m[0]--; a.si = t - a.shotT < w.rate + 0.22 ? a.si + 1 : 0; a.shotT = t; a.next = t + w.rate;
    const eye = this.eye(a), sp = this.spread(a, w) * RAD, yaw = a.yaw + a.ry, pit = a.pitch + a.rp, from = (a === this.me && this.view?.muzzle(this.cam)) || this.tip(a);
    for (let i = 0; i < (w.pel || 1); i++) {
      const g = Math.random() * 6.283, r = Math.sqrt(Math.random()) * sp;
      this.bullet(a, eye, dirOf(yaw + Math.cos(g) * r / Math.max(0.3, Math.cos(pit)), pit + Math.sin(g) * r), w, id, from, i < 3);
    }
    const [u, s] = kick(id, a.si), k = a.bot ? 0.3 : a.crouch ? 0.85 : 1; a.rp += u * k; a.ry += s * k;
    this.snd(w.snd, a, w.snd === 'sniper' ? 1 : 0.85, id); this.noise.push({ p: [...a.ch.p], side: a.side, t }); this.lamps.push({ p: from, c: [14, 9, 4], r: 6, t: 0.045 });
    if (a === this.me) { this.view?.fire(id); this.shake = Math.max(this.shake, w.pel || id === 'sniper' ? 0.06 : 0.02); if (w.zoom) a.zoom = 0; }
    if (!m[0] && a.bot) this.reload(a);
  },
  /** ปากกระบอกโดยประมาณของคนอื่น */
  tip(a) { const e = this.eye(a), d = dirOf(a.yaw, a.pitch); return [e[0] + d[0] * 0.75 + Math.cos(a.yaw) * 0.12, e[1] + d[1] * 0.75 - 0.12, e[2] + d[2] * 0.75 - Math.sin(a.yaw) * 0.12]; },
  /** ส่วนของร่างที่โดน จากตำแหน่งกระดูกจริง */
  limb(v, o, d, max) {
    const m = sub([v.ch.p[0], v.ch.p[1] + 0.9, v.ch.p[2]], o), t = dot(m, d);
    if (!v.hit || t < -1 || t > max + 1 || dot(m, m) - t * t > 1.6) return null;
    let b = null; for (const [part, p, q, r] of v.hit) { const x = rayLimb(o, d, p, q, r); if (x != null && x < max && (!b || x < b.t + (part === 'head' ? 0.02 : 0))) b = { t: x, part }; }
    return b;
  },
  bullet(a, o, d, w, id, from, show) {
    let dm = w.dmg, s = o, far = 0; const skip = new Set();
    for (let n = 0; n < 3; n++) {
      const h = this.W.phys.ray(s, d, 140 - far, { bodies: true, filter: (c) => solid(c) && !skip.has(c) }); let v = null, b = null;
      for (const q of this.list) { if (!q.alive || q.side === a.side) continue; const x = this.limb(q, s, d, b ? b.t : h ? h.t : 140 - far); if (x) { b = x; v = q; } }
      const hitAt = v ? mad(s, d, b.t) : h ? h.p : mad(s, d, 90); if (show && !n) this.tracers.add(from, hitAt);
      if (v) { this.blood(hitAt, d); this.hurt(v, dm * Math.pow(w.fall, (far + b.t) / 12), b.part, a, id); return; }
      if (!h) return;
      this.impact(h); if (h.body) h.body.push(h.p, mul(d, Math.min(60, dm) * 0.015 / h.body.im));
      // ไม้บางยิงทะลุได้ แรงลดลง ปืนพกกับลูกซองไม่ทะลุ
      if (!h.col?.ent?.def.pen || id === 'pistol' || w.pel) return;
      skip.add(h.col); far += h.t; s = mad(h.p, d, 0.02); dm *= 0.6;
    }
  },
  impact(h) {
    const m = h.col?.ent?.def.stuff || 'stone', F = this.fx, p = mad(h.p, h.n, 0.02);
    if (m === 'metal') F.burst(p, 6, { sp: 4, up: 0.3, g: 11, life: 0.3, s0: 0.022, s1: 0.004, c: [5, 3, 1.1] });
    F.burst(p, 3, { sp: 0.7, up: 0.4, life: 0.55, s0: 0.05, s1: 0.24, c: m === 'wood' ? [0.42, 0.3, 0.18] : m === 'metal' ? [0.4, 0.4, 0.42] : [0.55, 0.52, 0.47], a: 0.45, kind: 1, drag: 3 });
    if (!this.holeM || h.body || h.col?.mover) return;
    this.holes.push({ model: this.holeM, M: decal(h.p, h.n, rnd(0.8, 1.25)), c: h.p, r: 0.06, tint: [1, 1, 1, 0], noShadow: true }); if (this.holes.length > 90) this.holes.shift();
  },
  blood(p) { this.fx.burst(p, 7, { sp: 1.6, up: 0.3, g: 6, life: 0.35, s0: 0.05, s1: 0.015, c: [0.4, 0.02, 0.02], a: 0.8, kind: 1 }); },
  stab(a, w) {
    a.next = this.t + w.rate; a.shotT = this.t; if (a === this.me) this.view?.fire('knife'); a.anim.playUpper('Jab', { speed: 1.8 }); this.snd('knife', a, 0.5);
    const o = this.eye(a), d = dirOf(a.yaw, 0); let v = null, bd = w.range;
    for (const q of this.live(1 - a.side)) { const e = this.eye(q), l = flat(e, o), k = ((e[0] - o[0]) * d[0] + (e[2] - o[2]) * d[2]) / (l || 1); if (l < bd && Math.abs(e[1] - o[1]) < 1.6 && (k > 0.75 || l < 0.7) && this.sees(o, e)) { bd = l; v = q; } }
    if (!v) return;
    this.blood([v.ch.p[0], v.ch.p[1] + 1.2, v.ch.p[2]]); this.hurt(v, Math.abs(wrapAngle(a.yaw - v.yaw)) < 0.9 ? 220 : w.dmg, 'body', a, 'knife');
  },

  // ---------- ความเสียหาย ----------
  hurt(v, base, part, by, id) {
    if (!v.alive || this.phase === 'freeze' || this.phase === 'end') return;
    const [n, ar] = harm(base, part, GUNS[id]?.arm ? GUNS[id] : { arm: 0.6 }, v.armor, v.helm), hp = v.hp, other = by && by !== v;
    v.armor = Math.max(0, v.armor - ar); v.hp -= n; v.slow = this.t + 0.35; v.tint[3] = 0.35;
    if (other) { v.hurtBy.set(by, (v.hurtBy.get(by) || 0) + Math.min(hp, n)); if (v.ai) v.ai.alert = [...by.ch.p, this.t]; }
    if (other && by === this.me) { this.hud?.mark(v.hp <= 0, part === 'head'); this.sound.shot?.('hit', part === 'head' ? 0.8 : 0.5, 0, 0, part === 'head' ? 1.5 : 1); }
    if (v === this.me) { this.hud?.pain(other ? yawTo(v.ch.p, by.ch.p) : null, n); this.shake = Math.max(this.shake, 0.12); this.sound.shot?.('hurt', 0.5); }
    if (v.hp <= 0) this.kill(v, by, id, part === 'head');
  },
  kill(v, by, id, head) {
    Object.assign(v, { alive: false, hp: 0, dieT: 0, use: 0, zoom: 0, rel: 0, armor: 0, helm: false, kit: false }); v.d++;
    if (v.inv[1]) this.drop(v, v.inv[1]); if (v.bomb) this.loose(v);
    if (by && by !== v) {
      by.k++; if (this.mode === 'bomb') by.cash = Math.min(MAXCASH, by.cash + (GUNS[id]?.kill || 300)); else if (this.phase === 'live') this.score[by.squad]++;
      let as = null, bd = 40; for (const [q, n] of v.hurtBy) if (q !== by && n > bd) { bd = n; as = q; } if (as) as.as++;
    }
    v.inv = [0, 0, 'pistol', 'knife']; v.nades = {};
    v.anim.up = null; v.anim.keep(null); v.anim.play('Die', { loop: false, force: true, fade: 0.08, speed: 1.5 });
    this.hud?.feed(by, v, id, head); if (v === this.me) this.hud?.died(this, by, id);
  },

  // ---------- ระเบิดขว้างและควัน ----------
  toss(a, id, yaw, pitch) {
    if (!a.nades[id] || this.phase === 'freeze' || this.phase === 'end') return;
    const d = dirOf(yaw, clamp(pitch + 0.12, -1.4, 1.4)), o = this.eye(a), h = this.W.phys.ray(o, d, 0.6, { filter: solid }); a.nades[id] = 0;
    this.shots.push({ id, model: this.guns?.get(id), by: a, p: mad(o, d, h ? Math.max(0.02, h.t - 0.1) : 0.5), v: add(mul(d, 16.5), [a.vx * 0.5, 1.2, a.vz * 0.5]), t: id === 'nade' ? FUSE : 1.7, sp: 0, tint: [1, 1, 1, 0], r: 0.2, c: o, M: null });
    a.next = this.t + 0.7; if (a === this.me) this.view?.fire(id); else a.anim.playUpper('Throw', { speed: 1.8 });
    if (a.slot === 4) { const l = ['nade', 'can'].find((k) => a.nades[k]); if (l && !a.bot) a.nid = l; else a.slot = this.best(a); }
  },
  fly(dt) {
    for (const q of this.shots) {
      q.t -= dt; q.v[1] -= 15 * dt; let left = dt;
      for (let i = 0; i < 3 && left > 1e-5; i++) {
        const s = len(q.v), L = s * left; if (L < 1e-5) break;
        const d = mul(q.v, 1 / s), h = this.W.phys.ray(q.p, d, L + 0.05, { filter: solid }); if (!h) { q.p = mad(q.p, d, L); break; }
        q.p = mad(q.p, d, Math.max(0, h.t - 0.05)); left *= 1 - clamp(h.t / L); const n = dot(q.v, h.n);
        if (n < -1.5) this.snd('mag', { ch: { p: q.p } }, clamp(-n / 14)); q.v = mul(sub(q.v, mul(h.n, n * 1.42)), h.n[1] > 0.6 ? 0.66 : 0.78); if (len(q.v) < 0.5) { q.v = [0, 0, 0]; break; }
      }
      q.sp += len(q.v) * dt * 2.2; q.M = mTRS(q.p, qAxis([0.8, 0, 0.6], q.sp), [1, 1, 1]); q.c = q.p; if (q.t > 0) continue;
      q.gone = true; if (q.id === 'nade') this.blast(q.p, NADE.r, NADE.dmg, q.by, 'nade'); else { this.smokes.push({ p: [q.p[0], q.p[1] + 1.1, q.p[2]], t: SMOKE.t, r: 0.4, e: 0 }); this.snd('empty', { ch: { p: q.p } }); }
    }
    this.shots = this.shots.filter((q) => !q.gone);
    for (const s of this.smokes) { s.t -= dt; s.r = damp(s.r, s.t > 1.5 ? SMOKE.r : 0.5, 2.6, dt); } this.smokes = this.smokes.filter((s) => s.t > 0);
  },
  /** พ่นอนุภาคควัน */
  smoke(dt) {
    for (const s of this.smokes) for (s.e += dt * 26; s.e > 1; s.e--) {
      const a = Math.random() * 6.283, y = rnd(-0.65, 0.85), k = Math.sqrt(Math.max(0.05, 1 - y * y * 0.6) * Math.random()) * s.r * 0.86, g = rnd(0.42, 0.56);
      this.fx.add({ p: [s.p[0] + Math.cos(a) * k, s.p[1] + Math.max(-0.8, y * s.r * 0.62), s.p[2] + Math.sin(a) * k], v: [Math.cos(a) * 0.12, 0.08, Math.sin(a) * 0.12], life: rnd(1.5, 2.2), s0: 1.05, s1: 1.7, c: [g, g * 1.01, g * 1.03], a: 0.92, kind: 1, vr: rnd(-0.3, 0.3) });
    }
  },
  /** มีควันบังระหว่างสองจุดไหม */
  smoky(a, b) {
    const d = sub(b, a), l = dot(d, d) || 1;
    return this.smokes.some((s) => { const q = mad(a, d, clamp(dot(sub(s.p, a), d) / l)); return s.r > 1.4 && Math.hypot(q[0] - s.p[0], (q[1] - s.p[1]) * 1.2, q[2] - s.p[2]) < s.r * 0.8; });
  },
  blast(p, R, dmg, by, id) {
    const q = [p[0], p[1] + 0.35, p[2]], big = id === 'c4', F = this.fx, z = big ? 3 : 1;
    for (const v of this.live()) {
      if (by && v !== by && v.side === by.side && !big) continue;
      const c = [v.ch.p[0], v.ch.p[1] + 1, v.ch.p[2]], d = dist(c, q); if (d > R || (!big && !this.sees(q, c) && !this.sees(q, this.eye(v)))) continue;
      this.hurt(v, dmg * Math.pow(1 - d / R, big ? 1.6 : 1.15), 'body', big && v.side === 1 ? null : by, id);
    }
    for (const b of this.W.phys.bodies) { const d = dist(b.p, q); if (d < R) b.push(b.p, mul(norm(add(sub(b.p, q), [0, 0.6, 0])), 9 * (1 - d / R) / b.im)); }
    F.add({ p: q, life: 0.16, s0: 1.2 * z, s1: 3.4 * z, c: [7, 4.4, 1.8], kind: 2 });
    F.burst(q, 26, { sp: 9 * Math.sqrt(z), up: 0.5, g: 9, life: 0.6, s0: 0.09 * z, s1: 0.01, c: [6, 2.6, 0.6] });
    F.burst(q, 18 + 12 * z, { sp: 3.4 * z, up: 0.7, life: 1.6, s0: 0.7 * z, s1: 1.9 * z, c: [0.16, 0.14, 0.12], a: 0.62, kind: 1, drag: 2.2 });
    this.lamps.push({ p: [q[0], q[1] + 0.8, q[2]], c: [60 * z, 34 * z, 13 * z], r: 11 * z, t: 0.16 }); this.snd('explode', { ch: { p } }, big ? 1.6 : 1.1);
    this.shake = Math.max(this.shake, clamp(1.2 - dist(p, this.cam.p) / (big ? 60 : 22)) * 0.6); this.noise.push({ p: [...p], side: by?.side ?? 1, t: this.t });
  },

  // ---------- เสียง ----------
  beep(p) { const d = dist(p, this.cam.p), S = this.sound; if (d < 60 && S.c?.state === 'running') S.tone(1850, S.c.currentTime, { d: 0.08, v: 0.16 * clamp(1.15 - d / 50, 0.08, 1), type: 'square' }); },
  snd(n, a, v = 1, id) {
    if (!this.sound.shot) return; const rate = id === 'ak' ? 0.88 : 1; if (a === this.me && a.alive) { this.sound.shot(n, v * 0.8, 0, 0, rate); return; }
    const p = a.ch.p, c = this.cam, d = dist(p, c.p), x = d > 0.5 ? ((p[0] - c.p[0]) * -c.dir[2] + (p[2] - c.p[2]) * c.dir[0]) / d : 0;
    this.sound.shot(n, v * 0.9 / (1 + d * (n.startsWith('boot') ? 0.22 : 0.055)), x * 0.8, clamp(d / 75), rate);
  },
};
