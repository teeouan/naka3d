// โหมดฝ่าฝูง: นักเวทยืนรับฝูงโครงกระดูกให้ครบเวลา ร่ายสี่คาถา เก็บวิญญาณ เลือกพร
// จังหวะคาถาไล่จากเบาไปเต็มจอได้แนวคิดจากคลิปเกมอินดี้ของ Kristiyan Kralev · โค้ด ตัวเลข และเอฟเฟกต์เขียนใหม่ทั้งหมด
import { Game } from '../game/game.js';
import { mTRS, mPoint, qAxis, qMul, add, sub, mul, mad, norm, dot, cross, dist, clamp, dampAngle } from '../engine/math.js';
import { SPELLS, BASE, PERKS, FOES, BOSS, need, pace } from './data.js';
const UP = [0, 1, 0], alive = (e) => !e.gone && e.ai.st !== 'dead', R = Math.random, flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** ริบบิ้นแสงและรอยบนพื้น ใช้ช่องทางวาดเดียวกับรอยดาบ */
class Ribbon {
  constructor() { this.data = new Float32Array(7 * 6 * 1400); this.n = 0; }
  quad(P, c, A) { if ((this.n + 6) * 7 > this.data.length) return; let o = this.n * 7; for (const i of [0, 1, 2, 0, 2, 3]) { this.data.set(P[i], o); this.data.set(c, o + 3); this.data[o + 6] = A[i] > 1 ? A[i] + 1 : A[i]; o += 7; } this.n += 6; }
  /** ลำแสงหันเข้ากล้อง ขอบจางออก */
  beam(a, b, w0, w1, eye, c, k) { const d = norm(sub(b, a)), s = norm(cross(d, sub(eye, a))); for (const q of [-1, 1]) this.quad([a, b, mad(b, s, w1 * q), mad(a, s, w0 * q)], c, [k, k, 1.003, 1.003]); }
  /** วงบนพื้น: r0 = ขอบใน r1 = ขอบนอก ความทึบ k0 k1 */
  ring(T, p, r0, r1, c, k0, k1, n = 24) { const P = (i, r) => { const a = i / n * 6.2832, x = p[0] + Math.cos(a) * r, z = p[2] + Math.sin(a) * r; return [x, Math.max(T.height(x, z), p[1] - 0.05) + 0.07, z]; }; for (let i = 0; i < n; i++) this.quad([P(i, r0), P(i + 1, r0), P(i + 1, r1), P(i, r1)], c, [k0, k0, k1, k1]); }
}
export class SwarmGame extends Game {
  constructor(o) { super(o); this.swarm = true; this.lines = new Ribbon(); }
  begin() {
    const r = this.W.rules; Object.assign(this, { limit: (r?.min || 2) * 60, st: { ...BASE }, mp: BASE.mp, cds: [0, 0, 0, 0], lv: 1, xp: 0, boons: {}, pick: null, owe: 0, souls: [], stars: [], spikes: [], scars: [], ray: null, sp: 1.2, boss: null, bossed: false, ended: false });
    super.begin(); const P = this.P; P.max = P.hp = BASE.hp; this.dist = 6.4 * Math.max(0.8, P.s); this.pitch = 0.3; this.snapCam(); P.mv = { ...P.mv, combo: P.mv.combo.map((c) => [...c]) }; this.hud?.start?.(this); this.hud?.hp(P);
  }
  end() { super.end(); this.souls = []; this.stars = []; this.spikes = []; this.scars = []; this.ray = null; this.pick = null; }
  /** กล้องเยื้องไหล่ขวาและสูงขึ้น เป้าเล็งไม่ทับหมวก */
  camPos(dt, snap) { super.camPos(dt, snap); if (this.iso || !this.P) return; const c = this.cam, up = this.hud?.tall?.(), v = add(mul([Math.cos(this.yaw), 0, -Math.sin(this.yaw)], up ? 0.75 : 1.05), [0, up ? 0.1 : 0.7, 0]), l = Math.hypot(...v), h = this.W.phys.ray(c.p, mul(v, 1 / l), l + 0.2); c.p = mad(c.p, v, h ? Math.max(0, h.t - 0.2) / l : 1); }
  spark(p, c = [3, 1.7, 0.5], n = 6) { this.fx.burst(p, Math.min(n, 6), { sp: 5, up: 0.5, g: 10, life: 0.35, s0: 0.05, s1: 0.01, c }); }
  get left() { return Math.max(0, this.limit - this.time); }
  // ---------- ฝูง ----------
  spawn(k, hp, xp, o = {}) {
    const P = this.P.ch.p, T = this.W.terrain, it = this.W.sets.get('p_' + k).items[0]; let p = null; for (let i = 0; i < 14 && !p; i++) { const a = R() * 6.283, d = 17 + R() * 9, x = P[0] + Math.cos(a) * d, z = P[2] + Math.sin(a) * d, y = T.height(x, z); if (y > 0.5 && Math.hypot(x, z) < 46) p = [x, y, z]; } if (!p) return null;
    const e = this.W.add({ ...it, p, rot: [0, 0, 0], hp: hp, role: 'enemy', ...o, char: { ...it.char, ai: 'hunt', ...o.char } }); if (!e) return null; this.foe(e); e.xp = xp; e.ai.home = [...p]; this.wake(e); return e;
  }
  flow(dt) {
    const f = clamp(this.time / this.limit); if (this.won || (this.sp -= dt) > 0) return; const q = pace(f); this.sp = q.gap; const l = FOES.filter((x) => f >= x[1]), W = l.reduce((a, x) => a + x[2], 0);
    if (f >= BOSS.at && !this.bossed) { this.boss = this.spawn(BOSS.k, BOSS.hp, BOSS.xp, { name: BOSS.name, s: [BOSS.s, BOSS.s, BOSS.s], char: { r: 'greataxe', dmg: 1.5, c: { main: '#5b1f2a', alt: '#c9a24a' } } }); if (this.boss) { this.bossed = true; this.sound.fx('bad'); this.hud?.say(BOSS.name + 'มาแล้ว', 2.6); } }
    for (let i = 0; i < q.n && this.en.length < q.cap; i++) { let r = R() * W; const x = l.find((y) => (r -= y[2]) <= 0) || l[0]; this.spawn(x[0], Math.round(x[3] * (1 + f * 0.8)), x[4]); }
  }
  slay(e) { const was = e.ai.st !== 'dead'; super.slay(e); if (!was || e.role !== 'enemy') return; for (let i = 0; i < Math.min(5, e.xp || 1); i++) this.souls.push({ p: [...e.c], v: [(R() - 0.5) * 5, 3 + R() * 2, (R() - 0.5) * 5], t: 0, n: (e.xp || 1) / Math.min(5, e.xp || 1) }); if (R() < 0.05) { const p = e.ai.ch.p; this.W.add({ k: 'heart', p: [...p] }); } }
  wound(e, n, d, o = {}) { const a = e.ai.hp; super.wound(e, n, d, o); const k = a - e.ai.hp; if (e.role === 'enemy') e.tint[3] = Math.min(e.tint[3], 0.45); if (k > 0 && e.role === 'enemy') this.hud?.pop?.(add(e.c, [(R() - 0.5) * 1.1, (0.6 + R() * 0.6) * e.ai.s, 0]), Math.max(1, Math.round(k * 5)), k >= 3, e); }
  hurt(n, from, by) { const r = super.hurt(n, from, by); if (this.P.st === 'dead' && !this.won) { this.ray = null; this.finish(false, 'ฝูงกลืนลานเวทไปแล้ว'); } return r; }
  // ---------- ระดับและพร ----------
  turn() { return true; } // ฝูงตั้งใจให้รุม
  gain(n) { this.xp += n; while (this.xp >= need(this.lv)) { this.xp -= need(this.lv); this.lv++; this.owe++; } this.hud?.level?.(this); }
  offer() {
    const l = Object.keys(PERKS).filter((k) => (this.boons[k] || 0) < PERKS[k][4]); if (!l.length) { this.owe = 0; return; } this.owe--; this.pick = []; while (this.pick.length < 3 && l.length) this.pick.push(l.splice(Math.floor(R() * l.length), 1)[0]);
    const c = this.P.c; this.sound.fx('gem'); this.mp = this.st.mp; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; this.fx.add({ p: [c[0] + Math.cos(a) * 0.7, c[1] - 0.8, c[2] + Math.sin(a) * 0.7], v: [Math.cos(a), 3 + R() * 2.5, Math.sin(a)], life: 0.9, s0: 0.12, s1: 0, c: [4, 2.7, 0.7], kind: 2 }); } this.hud?.offer?.(this);
  }
  take(i) { const k = this.pick?.[i]; if (!k) return; const s = this.st, P = this.P; this.boons[k] = (this.boons[k] || 0) + 1; PERKS[k][3](s); if (s.heal) { P.max = s.hp; P.hp = Math.min(P.max, P.hp + s.heal); s.heal = 0; } for (const c of P.mv.combo) if (s.orbs > 1) c[5] = 'fan' + s.orbs; this.pick = null; P.inv = Math.max(P.inv, 0.8); this.sound.fx('magic', 0.6); this.hud?.taken?.(this); this.hud?.hp(P); }
  // ---------- คาถา ----------
  /** จุดที่เล็ง: ศัตรูใกล้แนวกล้องก่อน ไม่มีก็พื้นตรงเป้า */
  spot(far = 24) {
    const c = this.cam, P = this.P.c; let b = 0.3, t = null; for (const e of this.en) if (alive(e) && dist(e.c, P) < far) { const v = norm(sub(e.c, c.p)), a = Math.acos(clamp(dot(v, c.dir), -1, 1)) + dist(e.c, P) * 0.004; if (a < b) { b = a; t = e; } } if (t) return [...t.ai.ch.p];
    const h = this.W.phys.ray(c.p, c.dir, 60, { bodies: false }), f = [-Math.sin(this.yaw), 0, -Math.cos(this.yaw)]; let p = h ? h.p : mad(P, f, 14); const d = flat(p, P); if (d > far || d < 2) p = mad(P, f, clamp(d, 5, far)); return [p[0], this.W.terrain.height(p[0], p[2]), p[2]];
  }
  ready(i) { return this.cds[i] <= 0 && this.mp >= SPELLS[i].mp; }
  cast(i) {
    const P = this.P, S = SPELLS[i]; if (!S || this.won || this.ray || !['move', 'atk'].includes(P.st)) return false; if (!this.ready(i)) { this.hud?.deny?.(i); return false; }
    this.hud?.say?.('', 0); this.mp -= S.mp; this.cds[i] = S.cd * this.st.haste; const n = ['Spellcast_Raise', 'Cast', P.mv.cast].find((k) => P.anim.clips[k]); if (n && S.k !== 'beam') P.anim.playUpper(n, { speed: 1.7 }); this.sound.fx('cast'); P.yaw = this.yaw + Math.PI; this[S.k](this.spot()); return true;
  }
  shade() {
    const P = this.P, n = this.st.shades; for (let i = 0; i < n; i++) { const a = this.yaw + Math.PI + (i - (n - 1) / 2) * 0.7, p = [P.ch.p[0] + Math.sin(a) * 2, 0, P.ch.p[2] + Math.cos(a) * 2]; p[1] = Math.max(P.ch.p[1], this.W.terrain.height(p[0], p[2])) + 0.05;
      const e = this.W.add({ k: 'char', name: 'ร่างเงา', role: 'npc', p, rot: [0, a * 180 / Math.PI, 0], hp: 8, char: { ...P.char, mv: undefined, hero: undefined, mon: undefined, own: undefined, r: 'sword', l: '', ai: 'hunt', see: 34, spd: 1.5, dmg: 2 * this.st.power, talk: '' } }); if (!e) continue; this.foe(e); e.shade = 11; e.tint = [0.16, 0.24, 0.75, 0]; e.glow = 0.12; this.smoke(p, 12); }
  }
  smoke(p, n) { for (let i = 0; i < n; i++) this.fx.add({ p: [p[0] + (R() - 0.5), p[1] + 0.2 + R() * 0.5, p[2] + (R() - 0.5)], v: [(R() - 0.5) * 2.4, 0.5 + R(), (R() - 0.5) * 2.4], drag: 2, life: 0.9, s0: 0.35, s1: 0.95, c: [0.03, 0.05, 0.09], a: 0.6, kind: 1 }); }
  meteor(at) { for (let i = 0; i < this.st.meteors; i++) { const a = R() * 6.283, d = i ? 1.4 + R() * 3.4 : 0, p = [at[0] + Math.cos(a) * d, 0, at[2] + Math.sin(a) * d]; p[1] = this.W.terrain.height(p[0], p[2]); this.stars.push({ p, from: add(add(p, mul([Math.cos(this.yaw), 0, -Math.sin(this.yaw)], -9 + R() * 2)), [0, 13, 0]), t: -0.12 - i * 0.2 }); } }
  beam() { this.ray = { t: 0, life: this.st.beam, tick: 0 }; this.sound.fx('magic'); }
  spike(at) {
    const p = this.P.ch.p, d0 = norm([at[0] - p[0], 0, at[2] - p[2]]), hit = new Set(), T = this.W.terrain, w = this.st.rows; for (let r = -(w - 1); r < w; r++) { const a = r * 0.42, d = [d0[0] * Math.cos(a) + d0[2] * Math.sin(a), 0, d0[2] * Math.cos(a) - d0[0] * Math.sin(a)], s = [d[2], 0, -d[0]]; for (let i = 0; i < 9; i++) for (const q of i % 2 ? [-1, 1] : [0]) { const l = 2 + i * 1.35, x = p[0] + d[0] * l + s[0] * q * 0.75 + (R() - 0.5) * 0.4, z = p[2] + d[2] * l + s[2] * q * 0.75 + (R() - 0.5) * 0.4, h = 1.5 + R() * 1.3; this.spikes.push({ p: [x, T.height(x, z) - 0.15, z], t: -i * 0.055, h, w: 0.75 + R() * 0.4, q: qMul(qAxis(UP, R() * 6.283), qAxis([1, 0, 0], (R() - 0.5) * 0.7)), hit, on: false, d }); } }
  }
  /** ผลกระทบวงกว้างของดาวตก: ใช้ระเบิดของเอนจิน แล้วเติมก้อนไฟ แฉก และรอยไหม้ */
  crash(p) {
    this.boom(p, 3.1, 3 * this.st.power, this.P); for (let i = 0; i < 14; i++) { const a = R() * 6.283, s = 1 + R() * 3.4; this.fx.add({ p: [p[0], p[1] + 0.5, p[2]], v: [Math.cos(a) * s, 1.4 + R() * 3.4, Math.sin(a) * s], drag: 2.6, life: 0.5 + R() * 0.5, s0: 1, s1: 0.25, c: i % 3 ? [2.6, 0.75, 0.08] : [3.2, 1.7, 0.3], a: 0.8, kind: 1 }); }
    for (let i = 0; i < 9; i++) this.fx.add({ p: [p[0] + (R() - 0.5) * 2, p[1] + 0.4, p[2] + (R() - 0.5) * 2], v: [0, 1.2 + R(), 0], life: 1, s0: 0.4, s1: 1.2, c: [0.08, 0.06, 0.06], a: 0.28, kind: 1 }); this.scars.push({ p, t: 0 }); if (this.scars.length > 12) this.scars.shift();
  }
  spells(dt) {
    const T = this.W.terrain, P = this.P, fx = this.fx;
    for (const s of this.stars) { s.t += dt; if (s.t < 0) continue; const k = s.t / 0.5; if (k >= 1) { s.end = true; this.crash(s.p); continue; } const q = s.from.map((v, i) => v + (s.p[i] - v) * k * k), d = norm(sub(s.p, s.from)); s.q = q; s.d = d; for (let i = 0; i < 5; i++) fx.add({ p: mad(add(q, [(R() - 0.5) * 0.5, (R() - 0.5) * 0.5, (R() - 0.5) * 0.5]), d, -i * 0.3), v: mul(d, 2), life: 0.42, s0: 0.75, s1: 0.1, c: i % 2 ? [2.6, 0.55, 0.05] : [3.4, 1.5, 0.2], a: 0.9, kind: 1 }); } this.stars = this.stars.filter((s) => !s.end);
    for (const s of this.spikes) { s.t += dt; if (s.t < 0) continue; if (!s.on) { s.on = true; if (R() < 0.3) this.sound.fx('stone', this.vol(s.p)); fx.burst(s.p, 5, { sp: 3, up: 0.9, g: 9, life: 0.5, s0: 0.08, s1: 0.02, c: [0.5, 2, 2] }); for (const e of this.en) if (alive(e) && !s.hit.has(e) && flat(e.c, s.p) < 1.25 + 0.3 * e.ai.s && Math.abs(e.c[1] - s.p[1]) < 2.6) { s.hit.add(e); this.wound(e, 3 * this.st.power, s.d, { heavy: true, own: P }); } } if (s.t > 1.5) { s.end = true; fx.burst(add(s.p, [0, s.h * 0.4, 0]), 5, { sp: 2.6, up: 0.5, g: 9, life: 0.6, s0: 0.09, s1: 0.02, c: [0.4, 1.2, 1.5] }); } } this.spikes = this.spikes.filter((s) => !s.end);
    const r = this.ray; if (r) {
      r.t += dt; if (r.t > r.life || P.st === 'hurt' || P.st === 'dead' || this.won) this.ray = null; else {
        P.yaw = dampAngle(P.yaw, this.yaw + Math.PI, 20, dt); const o = P.model.skin.names.has('handslot.r') ? mPoint(P.M, P.anim.bone('handslot.r', [0, 0.9, 0])) : add(P.c, [0, 0.5, 0]), t = this.spot(26), q = add(t, [0, 0.8, 0]); r.to = r.to ? r.to.map((v, i) => v + (q[i] - v) * (1 - Math.exp(-7 * dt))) : q; const d = norm(sub(r.to, o)), w = this.W.phys.ray(o, d, 24, { bodies: false }), L = w ? Math.max(2, w.t) : 24; r.o = o; r.d = d; r.L = L;
        const n = ['Spellcasting', 'Cast', P.mv.cast].find((k) => P.anim.clips[k]); if (n && !(P.anim.up && !P.anim.up.done)) P.anim.playUpper(n, { speed: 1 }); this.shake = Math.max(this.shake, 0.05); for (let i = 0; i < 4; i++) { const l = R() * L; fx.add({ p: mad(o, d, l).map((v) => v + (R() - 0.5) * 0.6), v: mad([(R() - 0.5) * 3, R() * 2, (R() - 0.5) * 3], d, 5), life: 0.35, s0: 0.11, s1: 0, c: [1.8, 1.4, 4], kind: 2 }); } const at = mad(o, d, L); fx.add({ p: at, life: 0.12, s0: 1.3, s1: 0.5, c: [1.6, 1.4, 3], kind: 2 });
        if ((r.tick -= dt) <= 0) { r.tick = 0.16; for (const e of this.en) if (alive(e)) { const v = sub(e.c, o), l = dot(v, d); if (l > 0 && l < L + 1 && Math.hypot(...mad(v, d, -l)) < 0.85 + 0.5 * e.ai.s) this.wound(e, 0.9 * this.st.power, norm([d[0], 0, d[2]]), { heavy: true, own: P }); } }
      }
    }
    for (const s of this.scars) s.t += dt; this.scars = this.scars.filter((s) => s.t < 7);
    for (const s of this.souls) { s.t += dt; const v = sub(P.c, s.p), l = Math.hypot(...v) || 1; if (s.t > 0.45) s.v = mul(v, Math.min(17, 5 + s.t * 7) / l); else s.v[1] -= 9 * dt; s.p = mad(s.p, s.v, dt); const g = T.height(s.p[0], s.p[2]) + 0.15; if (s.p[1] < g) s.p[1] = g; fx.add({ p: [...s.p], life: 0.1, s0: 0.17, s1: 0.1, c: [0.7, 3, 2.2], kind: 2 }); if (l < 0.6 || s.t > 6) { s.end = true; if (!this.won) this.gain(s.n); } } this.souls = this.souls.filter((s) => !s.end);
  }
  update(dt, inp) {
    if (!this.on) return; if (this.pick) { if (inp.hit.cast) this.take(inp.hit.cast - 1); return; } const s = this.st, P = this.P; if (!this.won) { this.mp = Math.min(s.mp, this.mp + s.regen * dt); this.cds = this.cds.map((c) => Math.max(0, c - dt)); if (inp.hit.cast) this.cast(inp.hit.cast - 1); }
    if (this.ray) inp = { ...inp, x: inp.x * 0.4, y: inp.y * 0.4, sprint: false, atk: false, hit: {} }; super.update(dt, inp); if (!this.on) return; this.spells(Math.min(dt, 0.05)); this.flow(dt);
    for (const e of this.np) if (e.shade && alive(e)) { e.tint[0] = 0.16; e.tint[1] = 0.24; e.tint[2] = 0.75; if ((e.shade -= dt) <= 0 || this.won) { this.smoke(e.ai.ch.p, 8); e.gone = e.hidden = true; } }
    for (const k of ['en', 'np']) if (this[k].some((e) => e.gone)) { for (const e of this[k]) if (e.gone) { this.W.remove(e); if (e === this.boss) this.boss = null; } this[k] = this[k].filter((e) => !e.gone); }
    if (!this.won && this.time >= this.limit) { this.time = this.limit; this.finish(true, 'รอดจนรุ่งสาง'); for (const e of [...this.en]) if (alive(e)) this.slay(e); this.owe = 0; } if (this.owe > 0 && !this.won && !this.ray && P.st === 'move') this.offer();
  }
  /** ของที่วาดเพิ่ม: หนามผลึก ลำแสง วงเตือน รอยไหม้ */
  extra(sc) { super.extra(sc);
    const L = this.lines, T = this.W.terrain, eye = this.cam.p, m = this.W.defs.get('spike').model; L.n = 0; for (const s of this.spikes) { if (s.t < 0) continue; const u = s.t < 0.13 ? s.t / 0.13 : s.t > 1.2 ? Math.max(0.02, 1 - (s.t - 1.2) / 0.3) : 1; sc.ents.push({ model: m, M: mTRS(s.p, s.q, [s.w, s.h * u, s.w]), c: s.p, r: 3, tint: [0.08, 0.5, 0.62, 0.55], metal: 0.1, rough: 0.12 }); }
    for (const s of this.scars) { const k = 0.6 * (1 - s.t / 7); L.ring(T, s.p, 0, 1.3, [-1, 0, 0], k, k); L.ring(T, s.p, 1.3, 2.7, [-1, 0, 0], k, 0); } for (const s of this.stars) if (s.t > -0.4) L.ring(T, s.p, 2.6, 3, [3.4, 0.5, 0.05], 1.15, 1.95);
    const rk = this.W.defs.get('rock_single_C').model, rs = 0.62 / rk.bounds.r; for (const s of this.stars) if (s.q) sc.ents.push({ model: rk, M: mTRS(s.q, qAxis(norm([1, 0.4, 0.7]), s.t * 14), [rs, rs, rs]), c: s.q, r: 2, tint: [1, 0.34, 0.1, 2.4], rough: 0.8 });
    for (const e of this.np) if (e.shade && alive(e)) e.dis = Math.max(e.dis || 0, 1.16);
    const r = this.ray; if (r?.o) { const b = mad(r.o, r.d, r.L), f = Math.min(1, r.t * 7, (r.life - r.t) * 7) * (0.9 + 0.1 * Math.sin(r.t * 70)); L.beam(r.o, b, 0.34 * f, 1.05 * f, eye, [0.22, 0.08, 1.5], 1.9); L.beam(r.o, b, 0.2 * f, 0.6 * f, eye, [1.1, 0.7, 4], 1.95); L.beam(r.o, b, 0.09 * f, 0.26 * f, eye, [5, 4.6, 6], 2); sc.lights.push({ p: mad(b, r.d, -1), c: [9, 8, 18], r: 8 }); } sc.trail = L;
  }
}
