// โหมดสร้างเมืองบนจอ: ลงมือทำงาน เครื่องมือในมือ วางอาคาร เส้นเขต
// ต่อจากโหมดผจญภัย (เดิน กล้อง ชาวบ้าน คำสั่งบล็อก) · กติกาอยู่ใน sim.js
import { Game } from '../game/game.js';
import { PRESETS } from '../game/cast.js';
import { mTRS, mMul, qAxis, qMul, mad, norm, sub, clamp, dampAngle, wrapAngle, rng } from '../engine/math.js';
import { BIG, SMALL, at, center, corner, near, key, unkey } from './hex.js';
import { sculpt, SEA } from './gen.js';
import { Craft } from './sim.js';
import { BUILDS, NODES, RECIPES, nodeKind, recName, SKILLS, GOALS } from './data.js';
const UP = [0, 1, 0], BIGGER = mTRS([0, 0, 0], qAxis([0, 1, 0], 0), [1.35, 1.35, 1.35]), CHOP = [['1H_Melee_Attack_Chop', 0.6], ['SwC', 0.45]];
// ท่าทำงานของแต่ละเครื่องมือ: [คลิป, สัดส่วนเวลาที่โดน] ตัวแรกที่โครงนี้มี
const ANIM = { axe: [['1H_Melee_Attack_Slice_Diagonal', 0.41], ['SwA', 0.4]], pick: CHOP, hammer: CHOP, shovel: CHOP, '': [['PickUp', 0.5], ['Pick', 0.5]] };
export const MODES = { work: 'ทำงาน', build: 'สร้าง', land: 'ขยายเขต', down: 'ขุดลง', up: 'ถมขึ้น' };
const VERB = { totem: 'ดูเมือง', bench: 'ใช้โต๊ะช่าง', fire: 'ใช้กองไฟ', forge: 'ใช้โรงตีเหล็ก' }, THING = { tree: 'ไม้', rock: 'หิน', ore: 'แร่เหล็ก', weed: 'ใยพืช', berry: 'เบอร์รี' };
const TALK = ['ย้ายมาอยู่เมืองนี้แล้วสบายใจ', 'ข้าเก็บของมาฝากเมืองให้เรื่อย ๆ นะ', 'เสบียงใกล้หมดเมื่อไหร่ เติมที่เสาเมืองได้เลย', 'แร่เหล็กสีส้ม ๆ อยู่บนที่สูง', 'กังหันลมช่วยเติมเสบียงให้เมืองเอง'];
/** เส้นหกเหลี่ยมแนบพื้น ใช้ช่องทางวาดเดียวกับรอยดาบ */
class Lines {
  constructor() { this.data = new Float32Array(7 * 6 * 2600); this.n = 0; }
  clear() { this.n = 0; }
  quad(l, c, k) { if ((this.n + 6) * 7 > this.data.length) return; let o = this.n * 7; const D = this.data; for (const i of [0, 1, 2, 0, 2, 3]) { D.set(l[i], o); D[o + 3] = c[0]; D[o + 4] = c[1]; D[o + 5] = c[2]; D[o + 6] = k; o += 7; } this.n += 6; }
  edge(T, a, b, w, c, k) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(L / 0.7)), nx = -dz / L * w, nz = dx / L * w;
    const P = (t, s) => { const x = a[0] + dx * t + nx * s, z = a[1] + dz * t + nz * s; return [x, Math.max(T.height(x, z), 0) + 0.09, z]; };
    for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n; this.quad([P(t, -1), P(t, 1), P(u, 1), P(u, -1)], c, k); }
  }
  /** ระบายพื้นในช่อง */
  fill(T, h, R, c, k, f = 0.94) { const m = center(h, R), P = (x, z) => [x, Math.max(T.height(x, z), 0) + 0.07, z], o = P(...m); for (let i = 0; i < 6; i++) { const a = corner(h, i, R), b = corner(h, i + 1, R), at = (p, t) => P(m[0] + (p[0] - m[0]) * f * t, m[1] + (p[1] - m[1]) * f * t); for (let j = 0; j < 3; j++) { const t = j / 3, u = (j + 1) / 3; this.quad([j ? at(a, t) : o, j ? at(b, t) : o, at(b, u), at(a, u)], c, k); } } }
  hex(T, h, R, w, c, k, f = 0.94) { const m = center(h, R), q = (i) => { const p = corner(h, i, R); return [m[0] + (p[0] - m[0]) * f, m[1] + (p[1] - m[1]) * f]; }; for (let i = 0; i < 6; i++) this.edge(T, q(i), q(i + 1), w, c, k); }
}
export class CraftGame extends Game {
  constructor(o, gear) { super(o); this.gear = gear; this.craft = true; this.lines = new Lines(); }
  get store() { return 'naka.craft.' + this.S.sign; }
  begin() {
    const W = this.W, T = W.terrain; this.keepT = [T.h.slice(), T.paint.slice()]; Object.assign(this, { moves: [], mode: 'work', pick: null, rotN: 0, tg: null, work: null, job: null, cell: null, why: null, ask: null, saveT: 0, paused: false, big: false });
    const ents = W.ents.filter((e) => nodeKind(e.k, e.name) && !e.hide), nodes = ents.map((e) => ({ kind: nodeKind(e.k, e.name), p: [...e.p] }));
    this.S = new Craft({ height: (x, z) => T.height(x, z), nodes, half: T.size / 2 }); this.S.nodes.forEach((n, i) => { n.e = ents[i]; n.lift = ents[i].p[1] - T.height(ents[i].p[0], ents[i].p[2]); });
    let o = null; try { o = JSON.parse(localStorage.getItem(this.store)); } catch { } const back = o && this.S.load(o);
    super.begin(); if (back) this.restore(); this.hud.start(this); if (back) this.hud.note('กลับมาที่เมืองเดิมของคุณ');
  }
  restore() {
    const S = this.S; for (const [k, c] of S.lv) if (c.e !== c.o) this.reshape(unkey(k)); for (const n of S.nodes) if (n.off > 0) this.hide(n); for (const b of S.B) { this.raise(b); if (b.done) this.done(b, true); }
    if (S.root && S.claim) { const c = center(S.root), p = [c[0], 0, c[1] + 5.5]; p[1] = this.W.terrain.height(p[0], p[2]) + 0.3; if (p[1] > 0.4) this.warp(p); }
  }
  save() { if (!this.S || !this.on) return; try { localStorage.setItem(this.store, JSON.stringify(this.S.save())); } catch { this.hud.note('เบราว์เซอร์เก็บเมืองไว้ไม่ได้ พื้นที่เต็ม'); } }
  wipe() { try { localStorage.removeItem(this.store); } catch { } this.fresh = true; }
  end() { if (this.on && !this.fresh) this.save(); this.fresh = false; const T = this.W.terrain; if (this.keepT) { T.h.set(this.keepT[0]); T.paint.set(this.keepT[1]); T.touch(); this.keepT = null; } this.lines.clear(); super.end(); this.hud.off(); }
  // ---------- ของในฉาก ----------
  hide(n) { n.e.hidden = true; this.W.detach(n.e); }
  regrow(n) { const e = n.e; e.hidden = false; e.p[1] = this.W.terrain.height(e.p[0], e.p[2]) + n.lift; this.W.sync(e); this.W.attach(e); this.fx.burst([e.p[0], e.p[1] + 0.3, e.p[2]], 10, { sp: 1.6, up: 0.8, life: 0.7, s0: 0.1, s1: 0.3, c: [0.35, 0.5, 0.2], a: 0.3, kind: 1 }); }
  /** ปั้นพื้นรอบช่องใหม่ตามระดับ ของใกล้ ๆ ขยับตามพื้น */
  reshape(h) {
    const T = this.W.terrain, S = this.S, c = center(h); sculpt(T, (q) => S.lv.get(key(q))?.e ?? SEA, h);
    for (const n of S.nodes) { const e = n.e; if (e.hidden || Math.hypot(n.p[0] - c[0], n.p[2] - c[1]) > BIG + 2) continue; const y = T.height(e.p[0], e.p[2]) + n.lift; if (Math.abs(y - e.p[1]) > 0.01) { e.p[1] = y; this.W.sync(e); this.W.attach(e); } }
  }
  spot(b) { const c = center(b.h, SMALL); return [c[0], this.W.terrain.height(c[0], c[1]), c[1]]; }
  raise(b) { const D = BUILDS[b.k]; b.e = this.W.add({ k: D.k, p: this.spot(b), rot: [0, b.rot * 60, 0], s: [D.s, D.s, D.s], name: D.n }); if (!b.done) { this.W.detach(b.e); b.e.loff = true; b.tint = b.e.tint; b.e.tint = [0.72, 0.95, 1.15, 0.1]; } }
  done(b, quiet) {
    const e = b.e, D = BUILDS[b.k], P = this.P, p = this.spot(b), R = D.r ? 3.4 : 0.9, d = [P.ch.p[0] - p[0], P.ch.p[2] - p[2]], l = Math.hypot(...d) || 1; e.loff = false; e.dis = 0; if (b.tint) e.tint = b.tint; this.W.detach(e); this.W.attach(e);
    if (e.col && l < R) { const q = [p[0] + d[0] / l * R, 0, p[2] + d[1] / l * R]; q[1] = this.W.terrain.height(q[0], q[2]) + 0.1; P.ch.p = q; this.place(P); } // อย่าให้ค้างในกำแพง
    if (b.k === 'house') this.settler(b); if (quiet) return;
    this.sound.fx(b.k === 'totem' || b.k === 'tower' ? 'win' : 'magic', 0.8); this.fx.burst([p[0], p[1] + 1, p[2]], 34, { sp: 5, up: 0.8, g: 5, life: 1, s0: 0.1, s1: 0.01, c: [3.2, 2.2, 0.6], kind: 2 }); this.dust(p, 14); this.hud.note(b.k === 'totem' ? 'ตั้งเมืองแล้ว ได้เขต 7 ช่อง' : `สร้าง${D.n}เสร็จแล้ว`);
  }
  settler(b) {
    const r = rng(b.id * 97 + 5), c = this.spot(b), a = r() * 6.28, H = ['#b98a4e', '#5f7fa8', '#8c4a4a', '#5d8a5a', '#8a6aa0'], v = PRESETS.villager[2]; let p = [c[0] + Math.sin(a) * 4, 0, c[2] + Math.cos(a) * 4]; p[1] = this.W.terrain.height(p[0], p[2]); if (p[1] < 0.3) p = [...this.P.ch.p];
    const e = this.W.add({ k: 'char', role: 'npc', p, name: 'ลูกบ้าน', char: { ...v, c: { ...v.c, main: H[(r() * 5) | 0] }, ai: 'wander', talk: TALK[b.id % TALK.length] } }); this.foe(e); b.npc = e;
  }
  // ---------- โหมด ----------
  setMode(m, pick = null) {
    if (m === 'build' && !pick) { this.hud.open('build'); return; } const dig = m === 'down' || m === 'up', far = m !== 'work';
    if (dig && !this.S.tool.shovel) { this.hud.note('ต้องมีพลั่ว ทำได้ในหน้าประดิษฐ์'); return; } if ((dig || m === 'land') && !this.S.claim) { this.hud.note('ต้องตั้งเสาเมืองก่อน'); return; }
    this.stopWork(); this.mode = m; this.pick = pick; this.ask = null; if (far && !this.big) { this.old = [this.dist, this.pitch]; this.dist = Math.max(this.dist, 9.5); this.pitch = Math.max(this.pitch, 0.62); this.big = true; } else if (!far && this.big) { [this.dist, this.pitch] = this.old; this.big = false; } this.hud.mode(m);
  }
  /** ช่องที่กลางจอชี้อยู่ ไม่ไกลจากตัวเกินไป */
  aimCell(R, max) { const c = this.cam, p = this.P.ch.p, t = this.W.terrain.ray(c.p, c.dir, 60) ?? 30; let q = mad(c.p, c.dir, t); const d = [q[0] - p[0], q[2] - p[2]], l = Math.hypot(...d); if (l > max) q = [p[0] + d[0] / l * max, 0, p[2] + d[1] / l * max]; return at(q[0], q[2], R); }
  look(dx, dy) { super.look(dx, dy); if (this.big) this.pitch = clamp(this.pitch, 0.3, 1.25); }
  /** ของที่ใกล้และตรงหน้าที่สุด */
  seek() {
    const p = this.P.ch.p, f = this.yaw + Math.PI, S = this.S; let best = null, bs = 1e9;
    const see = (o, q, R) => { const x = q[0] - p[0], z = q[2] - p[2], d = Math.hypot(x, z); if (d > R || Math.abs(q[1] - p[1]) > 2.4) return; const a = Math.abs(wrapAngle(Math.atan2(x, z) - f)); if (a > 1.9 && d > 1.3) return; const s = d - (R - 2) * 0.8 + a * 1.1 - (o === this.tg ? 0.35 : 0); if (s < bs) { bs = s; best = o; } };
    for (const n of S.nodes) if (n.hp > 0) see(n, n.e.p, n.kind === 'rock' || n.kind === 'ore' ? 2.1 + n.e.s[0] * 1.2 : 2.1);
    for (const b of S.B) if (!b.done || VERB[b.k] || (b.k === 'farm' && b.ripe)) see(b, b.e.p, BUILDS[b.k].r ? 4.6 : 2.2); return best;
  }
  /** ป้ายของเป้า: [ข้อความ, เหตุที่ทำไม่ได้, ความคืบหน้า] */
  label(t) {
    const S = this.S; if (t.dig) return ['กำลังปรับพื้น', null]; if (t.kind) return [NODES[t.kind].verb + THING[t.kind], S.gatherErr(t), t.hp / t.max]; const D = BUILDS[t.k]; if (t.done) return [t.k === 'farm' ? `เก็บเบอร์รี ${t.ripe}` : VERB[t.k], null];
    const can = Object.keys(S.lack(t)).some((k) => S.inv[k] > 0); return [`สร้าง${D.n}`, can ? null : S.buildErr(t), t.prog / D.work];
  }
  /** ปุ่มหลัก: ทำงานกับเป้า วางอาคาร หรือจัดการช่องที่เล็ง */
  press() {
    const S = this.S, m = this.mode, c = this.cell; if (this.P.st !== 'move') return;
    if (m === 'work') { const t = this.tg; if (!t) { this.sc.use(); return; } if (!t.done) { if (!this.work) this.startWork(t); return; } if (t.k === 'farm') { S.reap(t); this.sound.fx('roll'); } else this.hud.open(t.k === 'totem' ? 'town' : 'craft'); return; }
    if (!c) return; if (m === 'build') { const r = S.place(this.pick, c, this.rotN); if (r.er) return this.no(r.er); this.raise(r.b); this.sound.fx('lever'); this.dust(r.b.e.p, 8); this.setMode('work'); this.tg = r.b; this.startWork(r.b); return; }
    if (m === 'land') { this.border(c); return; } if (!this.work) this.startWork({ dig: c, d: m === 'up' ? 1 : -1 });
  }
  /** ขยายเขต หรือคืนช่องเมื่อกดซ้ำสองครั้ง */
  border(c) {
    const S = this.S, k = key(c), had = S.claim.has(k), er = had ? S.dropErr(c) : S.claimErr(c); if (er) return this.no(er); if (had && this.ask !== k) { this.ask = k; this.hud.note('กดอีกครั้งเพื่อคืนช่องนี้'); return; }
    this.ask = null; if (had) S.drop(c); else S.claimAdd(c); const p = center(c); this.sound.fx('gem', 0.6); this.fx.burst([p[0], this.W.terrain.height(...p) + 0.4, p[1]], 20, { sp: 4, up: 0.5, life: 0.7, s0: 0.1, s1: 0, c: had ? [2, 1, 0.8] : [3, 2.1, 0.6], kind: 2 }); this.hud.sync();
  }
  no(t) { this.sound.fx('bad', 0.6); this.hud.note(t, 1); }
  // ---------- ลงมือทำงาน ----------
  startWork(t) {
    const S = this.S, P = this.P; if (!P.ch.ground && P.ch.air > 0.15) return; if (!t.dig && !t.kind) S.fill(t); const er = t.dig ? S.digErr(t.dig, t.d) : t.kind ? S.gatherErr(t) : S.buildErr(t); if (er) { this.work = null; this.no(er); return; }
    const tool = t.dig ? 'shovel' : t.kind ? NODES[t.kind].tool || '' : 'hammer', [n, k] = ANIM[tool].find(([x]) => P.anim.clips[x]) || [P.mv.combo[0][0], 0.42], dur = S.pace(t.kind ? NODES[t.kind].skill : 'build');
    this.work = { t, tool, n, k, dur, at: 0, hit: false, sp: P.anim.clips[n].dur / dur }; P.emote = { n, loop: false, t: dur + 0.1 }; P.anim.play(n, { loop: false, force: true, speed: this.work.sp, fade: 0.08 });
  }
  stopWork() { if (!this.work) return; this.work = null; if (this.P) this.P.emote = null; }
  aimAt(t) { if (!t.dig) return t.e.p; const c = center(t.dig); return [c[0], this.W.terrain.height(...c), c[1]]; }
  labor(dt, moving) {
    const w = this.work, P = this.P; if (!w) return; if (moving || P.st !== 'move' || !P.emote) { this.stopWork(); return; } const q = this.aimAt(w.t), v = sub(q, P.ch.p); if (Math.hypot(v[0], v[2]) > 0.3) P.yaw = dampAngle(P.yaw, Math.atan2(v[0], v[2]), 14, dt);
    w.at += dt; P.anim.cur.speed = w.sp; if (!w.hit && w.at >= w.dur * w.k) { w.hit = true; this.blow(w, q); } if (w.at < w.dur || this.work !== w) return;
    const t = w.t, more = w.go && (t.dig ? this.mode === (t.d > 0 ? 'up' : 'down') : t.kind ? t.hp > 0 : !t.done); this.work = null; P.emote = null; if (more) this.startWork(t);
  }
  /** จังหวะโดน */
  blow(w, q) {
    const S = this.S, t = w.t, p = this.P.ch.p, h = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, reach = Math.min(h, 1.15), pt = [p[0] + (q[0] - p[0]) / h * reach, p[1] + 0.75, p[2] + (q[2] - p[2]) / h * reach]; let c = [0.5, 0.4, 0.28], r;
    if (t.dig) {
      r = S.dig(t.dig, t.d); if (r.er) return this.no(r.er); w.go = !r.done; pt[1] = p[1] + 0.15; this.sound.fx('step', 1.6);
      if (r.done) { this.reshape(t.dig); this.sound.fx('thud'); this.dust([q[0], q[1] + 0.2, q[2]], 18); this.hud.note(t.d > 0 ? 'ถมขึ้นหนึ่งขั้น' : 'ขุดลงหนึ่งขั้น ได้ดิน 3'); } else this.hud.bar(r.part);
    } else if (t.kind) {
      r = S.gather(t); if (r.er) return this.no(r.er); w.go = !r.done; c = NODES[t.kind].fx; this.shake = Math.max(this.shake, w.tool ? 0.05 : 0);
      if (t.kind === 'tree') { this.sound.fx('thud'); if (r.done) this.fell(t); else this.jolt(t.e, 0.035); }
      else if (w.tool) { this.sound.fx(r.done ? 'thud' : 'block', 0.7); if (r.done) { this.hide(t); this.dust(t.e.p, 14, [0.5, 0.48, 0.44]); } else this.jolt(t.e, 0.02); }
      else { this.sound.fx('roll'); pt[1] -= 0.4; if (r.done) this.hide(t); else this.jolt(t.e, 0.09); }
    } else { r = S.build(t); if (r.er) return this.no(r.er); w.go = !r.done; this.sound.fx('thud', 0.9); this.shake = Math.max(this.shake, 0.04); if (r.done) this.done(t); }
    this.fx.burst(pt, 9, { sp: 3.2, up: 0.7, g: 9, life: 0.5, s0: 0.055, s1: 0.02, c: c.map((v) => v * 1.3), a: 0.9 });
  }
  jolt(e, a) { const p = this.P.ch.p; this.moves.push({ e, t: 0, d: 0.32, a, ax: norm([p[2] - e.p[2], 0.001, e.p[0] - p[0]]) }); }
  /** ต้นไม้ล้มออกจากตัวคนตัด */
  fell(n) { const e = n.e, p = this.P.ch.p; this.W.detach(e); this.moves = this.moves.filter((m) => m.e !== e); this.moves.push({ e, n, t: 0, d: 1.15, fall: 1, ax: norm([e.p[2] - p[2], 0.001, p[0] - e.p[0]]) }); }
  sway(dt) {
    const W = this.W; this.moves = this.moves.filter((m) => {
      m.t += dt; const k = m.t / m.d, e = m.e; if (k < 1 && (m.fall || !e.hidden)) { W.mat(e, e.p, qMul(qAxis(m.ax, m.fall ? 1.5 * k * k * k : Math.sin(k * 15) * m.a * (1 - k)), e.q)); return true; }
      if (m.fall) { this.hide(m.n); this.sound.fx('land', 0.8); for (let i = 1; i < 5; i++) this.dust([e.p[0] - m.ax[2] * i, e.p[1] + 0.3, e.p[2] + m.ax[0] * i], 5, [0.35, 0.42, 0.2]); } W.mat(e, e.p, e.q); return false;
    });
  }
  // ---------- ประดิษฐ์ กิน ----------
  close() { return this.S.stations(this.P.ch.p); }
  craftStart(id) { if (this.job) return; const er = this.S.makeErr(id, this.close()); if (er) { this.no(er); return; } this.job = { id, t: 0, d: RECIPES[id].sec }; }
  eat() { const S = this.S, k = S.inv.soup > 0 && (S.sta < 60 || !(S.inv.berry > 0)) ? 'soup' : S.inv.berry > 0 ? 'berry' : null; if (!k) { this.no('ไม่มีของกิน เก็บเบอร์รีจากพุ่มดอกไม้'); return; } if (S.eat(k)) { this.sound.fx('gem', 0.5); this.hud.sync(); } else this.hud.note('แรงยังเต็มอยู่'); }
  // ---------- ลูปหลัก ----------
  update(dt, inp) {
    if (!this.on || this.paused) return; const S = this.S, hit = inp.hit || {}, mv = Math.hypot(inp.x, inp.y) > 0.15 || hit.jump || hit.roll;
    if (hit.mode) this.setMode(hit.mode); if (hit.turn) this.rotN = (this.rotN + 1) % 6; if (hit.cancel && this.mode !== 'work') this.setMode('work'); if (hit.eat) this.eat(); if (hit.act) this.press();
    super.update(dt, { ...inp, atk: false, block: false, hit: { jump: hit.jump, roll: hit.roll } }); if (!this.on) return; this.labor(dt, mv); this.sway(dt); S.tick(dt);
    if (this.job && (this.job.t += dt) >= this.job.d) { const id = this.job.id; this.job = null; const r = S.make(id, this.close()); if (r.er) this.no(r.er); else this.sound.fx('block', 0.6); this.hud.sync(); } this.events();
    if (this.mode === 'work') { this.cell = null; if (!this.work) this.tg = this.seek(); } else { this.tg = null; this.cell = this.mode === 'build' ? this.aimCell(SMALL, 10) : this.aimCell(BIG, this.mode === 'land' ? 16 : 7); }
    this.trace(); if ((this.saveT += dt) > 12) { this.saveT = 0; this.save(); }
  }
  /** สิ่งที่กติกาแจ้งมา → เสียง ข้อความ ของในฉาก */
  events() {
    const S = this.S, H = this.hud, n = S.ev.length; for (const [k, a, b] of S.ev) {
      if (k === 'gain') H.gain(a, b); else if (k === 'level') { H.note(`${SKILLS[a]} ขึ้นระดับ ${b}`); this.sound.fx('gem', 0.7); } else if (k === 'tool') H.note(`ได้${recName(a)}แล้ว`); else if (k === 'grow') this.regrow(a);
      else if (k === 'razed') { this.W.remove(a.e); if (a.npc) { a.npc.gone = a.npc.hidden = true; this.np = this.np.filter((x) => x !== a.npc); } if (this.tg === a) this.tg = null; this.stopWork(); this.dust(a.e.p, 16); this.sound.fx('thud'); }
      else if (k === 'goal') { this.sound.fx(a === GOALS.length ? 'win' : 'gem'); H.goal(a); this.save(); }
    } S.ev.length = 0; if (n) H.sync();
  }
  /** เส้นเขตเมือง ช่องที่เล็ง และรอยอาคาร */
  trace() {
    const L = this.lines, S = this.S, T = this.W.terrain, GOLD = [1.5, 0.78, 0.08], OK = [0.04, 0.75, 0.3], NO = [1.1, 0.07, 0.03], SITE = [0.08, 0.42, 0.95], m = this.mode, idle = m === 'work', c = this.cell; L.clear(); this.why = null;
    if (S.claim) for (const k of S.claim) { const h = unkey(k); near(h).forEach((n, i) => { if (!S.claim.has(key(n))) { const a = corner(h, i), b = corner(h, i + 1), w = idle ? 0.07 : 0.1; L.edge(T, a, b, w * 2.1, [-1, 0, 0], 0.42); L.edge(T, a, b, w, GOLD, 1.95); } else if (!idle && i < 3) L.edge(T, corner(h, i), corner(h, i + 1), 0.025, GOLD, 1.4); }); }
    for (const b of S.B) if (!b.done) for (const f of S.foot(b.k, b.h)) L.hex(T, f, SMALL, 0.04, SITE, 1.8);
    if (!c) return; if (m === 'build') { this.why = S.placeErr(this.pick, c); for (const f of S.foot(this.pick, c)) { L.fill(T, f, SMALL, this.why ? NO : OK, 1.28); L.hex(T, f, SMALL, 0.05, this.why ? NO : OK, 1.95); } return; }
    this.why = m === 'land' ? (S.claim?.has(key(c)) ? S.dropErr(c) : S.claimErr(c)) : S.digErr(c, m === 'up' ? 1 : -1); L.fill(T, c, BIG, this.why ? NO : OK, 1.24); L.hex(T, c, BIG, 0.1, this.why ? NO : OK, 1.95);
  }
  /** ของที่วาดเพิ่มจากฉาก: เครื่องมือในมือ เงาอาคารที่กำลังวาง ไซต์ก่อสร้าง */
  extra(sc) { super.extra(sc);
    const P = this.P, S = this.S, w = this.work, tl = w ? w.tool : this.mode === 'down' || this.mode === 'up' ? 'shovel' : '', lv = tl ? S.tool[tl] : 0; sc.trail = this.lines;
    if ((lv || tl === 'hammer') && P.model.skin.names.has('handslot.r') && !P.hidden) sc.ents.push({ model: this.gear[tl][Math.max(0, lv - 1)], M: mMul(mMul(P.M, P.anim.mat('handslot.r')), BIGGER), c: P.c, r: 2, tint: [1, 1, 1, 0] });
    for (const b of S.B) if (!b.done) b.e.dis = 1.5 - 0.42 * b.prog / BUILDS[b.k].work;
    if (this.mode === 'build' && this.cell) { const D = BUILDS[this.pick], d = this.W.defs.get(D.k), p = this.spot({ h: this.cell }); const g = { model: d.model, M: mTRS(p, qAxis(UP, this.rotN * Math.PI / 3), [D.s, D.s, D.s]), c: [p[0], p[1] + 2, p[2]], r: d.model.bounds.r * D.s + 2, tint: this.why ? [1.3, 0.35, 0.3, 0.12] : [0.7, 1.25, 0.8, 0.16], dis: 1.22 }; sc.ents.push(g); sc.sel = [g]; }
    if (this.tg?.e && !w && !this.hud.modal && !this.moves.some((m) => m.fall && m.e === this.tg.e)) sc.sel = [this.tg.e];
  }
}
