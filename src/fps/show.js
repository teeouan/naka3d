// ท่าทางตัวละคร กล้อง และรายการสิ่งที่ต้องวาดของโหมดยิง (ผสมเข้า Match ใน match.js)
import { FEEL } from '../game/feel.js';
import { mTRS, mMul, mPoint, qAxis, add, sub, mul, mad, norm, damp, clamp, wrapAngle } from '../engine/math.js';
import { GUNS, dirOf } from './data.js';
import { clipOf } from './view.js';

const UP = [0, 1, 0], RAD = Math.PI / 180, solid = (c) => !c.ent?.def?.clip;

export const show = {
  /** หันเมาส์ (dx, dy เป็นเรเดียน) */
  look(dx, dy) {
    const a = this.me; if (this.phase === 'menu') return;
    if (!a?.alive) { this.sy = (this.sy || 0) - dx; this.sp = clamp((this.sp ?? 0.25) + dy, -0.3, 1.1); return; }
    const k = this.sens * (a.zoom ? GUNS[this.cur(a)].zoom[a.zoom - 1] / 53 : 1);
    a.yaw = wrapAngle(a.yaw - dx * k); a.pitch = clamp(a.pitch - dy * k, -1.5, 1.5); this.ldx = (this.ldx || 0) + dx; this.ldy = (this.ldy || 0) + dy;
  },
  pose(a, dt) {
    const A = a.anim, p = a.ch.p, id = this.cur(a), w = GUNS[id], up = clipOf(id), sp = a.spS || 0; a.tint[3] = a.tint[3] > 0.001 ? damp(a.tint[3], 0, 9, dt) : 0;
    if (a.alive) {
      // ขาหันตามทางเดิน ลำตัวบนหันตามปืน ถอยหลังเล่นท่าเดินย้อน
      let off = 0, sg = 1; if (sp > 0.5) { off = wrapAngle((a.mv ?? a.yaw) - a.yaw); if (Math.abs(off) > 1.75) { off = wrapAngle(off + Math.PI); sg = -1; } off = clamp(off, -1.1, 1.1); } a.hy = damp(a.hy, off, 10, dt);
      if (!a.ch.ground && a.ch.air > 0.12) A.play('Fall', { fade: 0.15 });
      else if (a.crouch) A.play('CrWalk', { speed: sp > 0.4 ? sg * sp / 1.4 : 0, fade: 0.18 });
      else if (sp > 3) A.play('Run', { speed: sg * sp / 4.8 }); else if (sp > 0.4) A.play('Walk', { speed: sg * sp / 1.6 }); else A.play('Idle', { fade: 0.2 });
      A.keep(a.use ? null : up); A.aim = { ref: a.rig[up].spine, yaw: -a.hy, pitch: -clamp(a.pitch + a.rp, -1.1, 1.1) * 0.85, w: a.use ? 0 : Math.min(1, (A.aim?.w ?? 0) + dt * 8) };
    } else { A.keep(null); if (A.aim) A.aim.w = Math.max(0, A.aim.w - dt * 6); }
    A.update(dt); a.M = mTRS(p, qAxis(UP, a.yaw + Math.PI + (a.hy || 0)), [1, 1, 1], a.M); a.c = [p[0], p[1] + 0.9, p[2]];
    const B = (n) => mPoint(a.M, A.bone(n)), hd = B('Head'), nk = B('neck_01'), pv = B('pelvis'), fl = B('foot_l'), fr = B('foot_r'), kl = B('calf_l'), kr = B('calf_r');
    a.head = hd; a.hit = [['head', hd, add(hd, mul(norm(sub(hd, nk)), 0.1)), 0.135], ['body', pv, mad(pv, sub(nk, pv), 0.68), 0.215], ['leg', pv, kl, 0.12], ['leg', pv, kr, 0.12], ['leg', kl, fl, 0.095], ['leg', kr, fr, 0.095]];
    const m = this.guns?.get(id + '.low') || this.guns?.get(id); a.gun = a.alive && m && !(a.use && a.side === 0) && w ? { model: m, M: mMul(mMul(a.M, A.mat('hand_r')), a.rig.off[id]), tint: [1, 1, 1, 0], c: a.c, r: 1.4 } : null;
  },
  /** คนที่กล้องตามดูหลังเราล้ม */
  watch() {
    const a = this.me; if (a && a.dieT < 1.6) return a;
    if (!this.spec?.alive || (a && this.spec.side !== a.side)) this.spec = this.live(a?.side)[0] || this.live()[0] || this.list[0]; return this.spec;
  },
  /** เปลี่ยนคนที่ตามดู */
  turn(d) { const l = this.live(this.me?.side); if (l.length) this.spec = l[(l.indexOf(this.spec) + d + l.length) % l.length]; },
  camera(dt) {
    const c = this.cam, a = this.me; this.shake = Math.max(0, this.shake - dt * 0.8); if (this.phase === 'menu') return;
    const j = () => (Math.random() - 0.5) * this.shake * 0.16 * FEEL.shake; let hide = true;
    if (a?.alive) {
      const e = this.eye(a), z = a.zoom ? GUNS[this.cur(a)].zoom?.[a.zoom - 1] : 0, v = this.view, bob = v ? -Math.abs(Math.sin(v.bob)) * 0.022 * v.run : 0;
      c.p = [e[0] + j(), e[1] + j() + bob, e[2] + j()]; c.dir = dirOf(a.yaw + a.ry, clamp(a.pitch + a.rp + (v?.jolt || 0) * FEEL.shake, -1.54, 1.54)); c.fov = damp(c.fov, z ? z * RAD : 1.02, 22, dt); hide = !!z || a.use > 0; this.sy = a.yaw;
    } else {
      const s = this.watch(), t = [s.ch.p[0], s.ch.p[1] + (s.alive ? 1.6 : 0.8), s.ch.p[2]]; if (s !== this.was1) { this.sy = s.yaw; this.was1 = s; } if (s.alive) this.sy = wrapAngle(this.sy + wrapAngle(s.yaw - this.sy) * Math.min(1, dt * 2.5));
      const p = this.sp ?? 0.25, b = [Math.sin(this.sy) * Math.cos(p), Math.sin(p), Math.cos(this.sy) * Math.cos(p)], h = this.W.phys.ray(t, b, 3.2, { filter: solid });
      c.p = mad(t, b, h ? Math.max(0.4, h.t - 0.25) : 3); c.dir = mul(b, -1); c.fov = damp(c.fov, 1.02, 10, dt);
    }
    if (this.view && a) { if (a.alive) this.view.set(this.cur(a), a.model); this.view.update(dt, c, { speed: a.sp || 0, ground: a.ch.ground, t: this.t, dx: this.ldx || 0, dy: this.ldy || 0, hide }); } this.ldx = this.ldy = 0;
  },
  /** เติมสิ่งที่ต้องวาดนอกจากของในฉาก */
  draw(ents, chars) {
    for (const a of this.list) { if ((a === this.me && a.alive) || (!a.alive && this.mode === 'tdm' && a.dieT > 2.8)) continue; chars.push(a); if (a.gun) ents.push(a.gun); }
    for (const q of this.shots) if (q.model && q.M) ents.push(q);
    for (const d of this.drops) { d.e ||= { model: this.guns.get(d.id + '.low') || this.guns.get(d.id), M: mMul(mTRS(d.p, qAxis(UP, d.yaw), [1, 1, 1]), mTRS([0, 0, 0], qAxis([0, 0, 1], Math.PI / 2), [1, 1, 1])), c: d.p, r: 0.8, tint: [1, 1, 1, 0] }; ents.push(d.e); }
    ents.push(...this.holes); const b = this.bomb;
    if (['on', 'drop', 'off'].includes(b.st)) ents.push({ model: this.guns.get('c4'), M: mTRS([b.p[0], b.p[1] + 0.01, b.p[2]], [0, 0, 0, 1], [1, 1, 1]), c: b.p, r: 0.3, tint: b.lit > 0 ? [3, 1, 1, 0.6] : [1, 1, 1, 0] });
  },
  lights() { return this.lamps.map(({ p, c, r }) => ({ p, c, r })); },
};
