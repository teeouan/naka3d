// เซฟเกม: เก็บความคืบหน้าทั้งฉากเมื่อแตะจุดเซฟ แล้วเล่นต่อได้หลังปิดหน้าเว็บ · กลับมาเหมือนตอนเกิดใหม่ = ยืนที่จุดเซฟ หัวใจเต็ม ของและโลกเหมือนเดิม
// เก็บเฉพาะสิ่งที่ต่างจากฉากตั้งต้น อ้างวัตถุด้วยลำดับในฉาก ฉากถูกแก้ = ลายเซ็นไม่ตรง = ไม่ใช้เซฟเก่า
import { h } from '../editor/dom.js';
const r3 = (v) => v.map((x) => Math.round(x * 1000) / 1000), LIVE = (e) => !e.gone && (e.ai?.st !== 'dead' || (e.role === 'npc' && e.ai.mind === 'follow'));
/** ลายเซ็นของฉากตั้งต้น (FNV-1a สองชุด) */
export const signOf = (o) => { const s = JSON.stringify(o); let a = 0x811c9dc5, b = 0x1b873593; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 13; } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length.toString(36); };

export function freeze(G) {
  const W = G.W, S = G.sc, P = G.P, n0 = G.n0, at = new Map(), L = [], add = []; W.ents.forEach((e, i) => { if (i < n0) at.set(e, i); else if (LIVE(e)) { at.set(e, n0 + add.length); add.push(W.entData(e)); } });
  const by = new Map(); for (const c of S.rules) { if (!by.has(c.e)) by.set(c.e, []); by.get(c.e).push(c); }
  for (const [e, i] of at) {
    const o = {}, a = e.ai, b = e.body, R = by.get(e), gone = !LIVE(e); if (gone !== (i < n0 && !!e.hide)) o.x = gone ? 1 : 0; if (e.taken) o.tk = 1; if (e.mo) o.m = e.mo; if (e.dab) o.c = [e.color, e.glow, e.light, e.loff ? 1 : 0];
    if (b && Math.hypot(b.p[0] - b.home[0], b.p[1] - b.home[1], b.p[2] - b.home[2]) > 0.02) o.b = [r3(b.p), b.q.map((v) => Math.round(v * 1e5) / 1e5)];
    if (a && !gone) { o.a = { p: r3(a.ch.p), y: Math.round(a.yaw * 1000) / 1000, hp: a.hp, h: r3(a.home), m: a.mind, r: e.role }; if (a.asked?.size) o.a.q = [...a.asked]; if (a.goal && at.has(a.goal)) o.a.g = at.get(a.goal); if (a.poseT > 0 && a.pose) o.a.s = [a.pose, a.poseL ? 1 : 0, Math.min(a.poseT, 1e9)]; }
    if (R?.some((c) => c.done || c.in || c.r.on === 'timer')) o.r = R.map((c) => [c.done ? 1 : 0, c.in ? 1 : 0, Math.round(c.t * 100) / 100]); if (Object.keys(o).length) L.push([i, o]);
  }
  return { v: 1, n: n0, home: r3(G.home), yaw: G.homeYaw, time: G.time, kills: G.kills, got: G.got, t: W.t, hour: W.env.hour, day: S.day || null, made: S.made, add, L, vars: [...S.vars], hud: [...S.hud.keys()], sig: [...S.sig],
    runs: S.runs.filter((q) => !q.end && at.has(q.c.e)).map((q) => [at.get(q.c.e), by.get(q.c.e).indexOf(q.c), q.i, Math.max(0, q.w)]), bag: G.bag.list(), slots: [...G.slots], gear: { ...P.gear }, max: P.max, me: G.me ? { k: G.me.k, c: G.me.c || null } : null, as: P.as && at.has(P.as) ? at.get(P.as) : -1 };
}

/** คืนสภาพ: เรียกหลัง begin() สร้างผู้เล่น ศัตรู และ Script แล้ว แทน sc.begin() */
export function thaw(G, s) {
  const W = G.W, S = G.sc, P = G.P; if (s?.v !== 1 || s.n !== W.ents.length) throw new Error('เซฟไม่ตรงกับฉาก'); for (const e of W.ents) if (e.hide) S.hide(e);
  const E = [...W.ents]; for (const o of s.add) { const e = W.add(o); if (!e) throw new Error('เซฟมีของที่ไม่รู้จัก'); E.push(e); if (e.u) S.byU.set(e.u, e); S.link(e); if ((e.role === 'enemy' || e.role === 'npc') && e.anim) G.foe(e); if (e.role === 'gem') G.gems.push(e); }
  const by = new Map(); for (const c of S.rules) { if (!by.has(c.e)) by.set(c.e, []); by.get(c.e).push(c); }
  W.t = s.t; W.env.hour = s.hour; S.day = s.day; S.made = s.made; S.sig = s.sig; for (const [k, v] of s.vars) S.vars.set(k, v);
  for (const [i, o] of s.L) {
    const e = E[i], a = e.ai; if (o.m) e.mo = o.m; if (o.tk) e.taken = true; if (o.c) { [e.color, e.glow, e.light] = o.c; e.loff = !!o.c[3]; e.dab = true; W.sync(e); }
    if (o.x === 1) { S.hide(e); if (a) { a.st = 'dead'; a.hp = 0; a.t = 99; } } else if (o.x === 0) S.show(e);
    if (o.b && e.body) { const b = e.body; b.p = [...o.b[0]]; b.q = [...o.b[1]]; b.sync(); b.write(); W.mat(e, e.p, e.q); }
    if (o.a && a) { const q = o.a; G.side(e, q.r); a.ch.p = [...q.p]; a.ch.v = [0, 0, 0]; a.yaw = q.y; a.hp = q.hp > 0 ? q.hp : e.hp; a.home = [...q.h]; a.mind = q.m; if (q.q) a.asked = new Set(q.q); if (q.g != null) a.goal = E[q.g]; if (q.s && e.model.clips[q.s[0]]) { [a.pose, a.poseL, a.poseT] = [q.s[0], !!q.s[1], q.s[2]]; e.anim.play(a.pose, { loop: a.poseL, force: true }); } }
    if (o.r) by.get(e)?.forEach((c, k) => { const q = o.r[k]; if (q) { c.done = !!q[0]; c.in = !!q[1]; c.t = q[2]; } });
  }
  for (const [i, k, n, w] of s.runs) { const c = by.get(E[i])?.[k]; if (c) { c.run = { c, i: n, w }; S.runs.push(c.run); } }
  // ให้ประตูและแท่นไปอยู่ตำแหน่งที่ค้างไว้ก่อนเริ่มเฟรมแรก ไม่ให้นับเป็นการเคลื่อนที่ที่เร็วผิดปกติ
  W.tick(1e-4); for (const e of W.ents) if (e.col) e.col.v = [0, 0, 0];
  if (s.as >= 0 && E[s.as]?.char) { P.as = E[s.as]; G.wear(P.as.char, P.as.model); }
  G.bag.m = new Map(s.bag); G.slots = [...s.slots]; for (const k of ['r', 'l', 'hat', 'lit', 'boots']) if (s.gear[k] && G.bag.count(s.gear[k])) G.equip(s.gear[k]);
  G.time = s.time; G.kills = s.kills; G.got = s.got; if (G.gems.length && G.got >= G.gems.length) G.goals.forEach((g) => { g.tint[3] = 1.3; }); P.hp = P.max = s.max; G.home = [...s.home]; G.homeYaw = P.yaw = s.yaw; P.safe = [...s.home]; P.ch.p = [s.home[0], s.home[1] + 0.05, s.home[2]]; P.ch.v = [0, 0, 0]; G.camT = [s.home[0], s.home[1] + 1.45 * P.s, s.home[2]]; G.place(P); G.snapCam(); S.settle(); G.sv = true; G.svT = 10;
  for (const k of s.hud) S.hud.set(k, S.get(k)); const H = G.hud; H?.hp(P); H?.gem(G); H?.vars(S.hud); H?.pack?.(G);
}

/** กล่องถามก่อนเริ่ม: เล่นต่อหรือเริ่มใหม่ */
export class Resume {
  constructor(app, root) { this.app = app; this.root = root; this.box = null; /* คำขอล็อกเมาส์ตอนเริ่มเกมมาถึงช้ากว่ากล่องนี้ ปล่อยคืนทันที ไม่งั้นกดปุ่มไม่ได้ */ document.addEventListener('pointerlockchange', () => { if (this.box && document.pointerLockElement) document.exitPointerLock(); }); }
  open(s, go) {
    const G = this.app.G, m = Math.floor(s.time / 60), d = new Date(s.at), when = s.at ? d.toLocaleString('th-TH-u-ca-gregory', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '', end = (on) => { this.close(); go(on); };
    G.menu = true; this.app.input.rest(); if (document.pointerLockElement) document.exitPointerLock();
    this.box = h('div.wb', { role: 'dialog', 'aria-label': 'เล่นต่อจากจุดเซฟ' }, h('div.wi.rs', null, h('h2', null, 'เล่นต่อจากจุดเซฟไหม'), h('p', null, [`เล่นไปแล้ว ${m ? m + ' นาที' : Math.round(s.time) + ' วินาที'}`, when && 'บันทึก ' + when].filter(Boolean).join(' · ')), h('div', null, h('button.bt.pri', { type: 'button', 'data-rs': 'go', onclick: () => end(true) }, 'เล่นต่อ'), h('button.bt', { type: 'button', 'data-rs': 'new', onclick: () => end(false) }, 'เริ่มใหม่')), h('p.rn', null, 'เริ่มใหม่จะลบเซฟเดิม')));
    this.root.append(this.box); this.box.querySelector('button').focus();
  }
  close() { if (!this.box) return; this.box.remove(); this.box = null; this.app.G.menu = false; const I = this.app.input; if (this.app.playing && I.on && !this.app.touch) I.lock(); }
  move() { const l = [...this.box.querySelectorAll('button')]; l[l.indexOf(document.activeElement) === 0 ? 1 : 0].focus(); }
  use() { (this.box.contains(document.activeElement) ? document.activeElement : this.box.querySelector('button')).click(); }
  key(e) { if (e.code === 'Escape') { e.preventDefault(); this.close(); this.app.stop(); } else if (/^(Arrow|Tab)/.test(e.code)) { e.preventDefault(); this.move(); } }
}
