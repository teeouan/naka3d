// กติกาโหมดสร้างเมือง: เก็บของ เครื่องมือ ก่อสร้าง เขตเมือง ปรับพื้น (ไม่แตะ WebGL)
// กติกาหลักดัดแปลงจาก BitCraft (extract.rs, project_site_advance_project.rs, claim_add_tile.rs, claim_remove_tile.rs, terraform.rs)
// Copyright Clockwork Laboratories, Inc. · Apache License 2.0 · แก้จากเดิม: เขียนใหม่เป็น JavaScript สำหรับเล่นคนเดียว ตัวเลขและสูตรตั้งใหม่ทั้งหมด
import { SMALL, at, near, key, unkey, center, disc, over, span, whole, same } from './hex.js';
import { levelOf } from './gen.js';
import { ITEMS, SKILLS, POWER, TOOLS, TIER, NODES, BUILDS, RECIPES, FOOD, SUPPLY, LAND, GOALS } from './data.js';
export const costText = (c) => Object.entries(c).map(([k, n]) => `${ITEMS[k]} ${n}`).join(' ');
export class Craft {
  /** height(x,z) = ความสูงพื้น · nodes = [{kind, p}] · half = ครึ่งความกว้างแผนที่ */
  constructor({ height, nodes = [], half = 84, rnd = Math.random }) {
    Object.assign(this, { height, rnd, inv: {}, got: {}, tool: { axe: 0, pick: 0, hammer: 0, shovel: 0 }, xp: {}, sta: 100, rest: 0, B: [], nid: 1, claim: null, lv: new Map(), occ: new Map(), stat: { claim: 0, dig: 0 }, goal: 0, ev: [], t: 0, folk: 0 }); for (const k in SKILLS) this.xp[k] = 0;
    for (const h of disc([0, 0], Math.floor(half / 7.3))) { const c = center(h), e = levelOf(height(c[0], c[1])); this.lv.set(key(h), { e, o: e, w: 0 }); }
    // ปัดพิกัดเท่ากับตอนบันทึกฉาก ไม่งั้นรหัสแผนที่เปลี่ยนแล้วเปิดเมืองเดิมไม่ได้
    this.nodes = nodes.map((n, id) => { const p = n.p.map((v) => Math.round(v * 1000) / 1000), hp = NODES[n.kind].hp, h = at(p[0], p[2], SMALL), o = { id, kind: n.kind, h, p, hp, max: hp, off: 0 }; if (!this.occ.has(key(h))) this.occ.set(key(h), o); return o; });
  }
  level(k) { return Math.floor(Math.sqrt(this.xp[k] / 14)); }
  learn(k, n) { const a = this.level(k); this.xp[k] += n; if (this.level(k) > a) this.ev.push(['level', k, this.level(k)]); }
  power(tool, skill) { return (tool ? POWER[this.tool[tool]] : 1) + this.level(skill) * 0.2; }
  pace(skill) { return 0.72 / (1 + this.level(skill) * 0.05); }
  give(k, n) { if (n <= 0) return; this.inv[k] = (this.inv[k] || 0) + n; this.got[k] = (this.got[k] || 0) + n; this.ev.push(['gain', k, n]); }
  has(c) { return Object.entries(c).every(([k, n]) => (this.inv[k] || 0) >= n); }
  pay(c) { for (const k in c) this.inv[k] -= c[k]; }
  count(k) { return this.B.filter((b) => b.k === k && b.done).length; }
  tire(n) { this.sta = Math.max(0, this.sta - n); this.rest = 1.2; }
  /** เศษของแรงกลายเป็นโอกาสได้เพิ่มอีกหนึ่ง */
  roll(v) { const n = Math.floor(v); return n + (this.rnd() < v - n ? 1 : 0); }
  // ---------- เก็บของ ----------
  gatherErr(n) { const D = NODES[n.kind]; if (n.hp <= 0) return 'หมดแล้ว'; if (D.tier && this.tool[D.tool] < D.tier) return `ต้องมี${TOOLS[D.tool]}${TIER[D.tier]}`; if (D.lvl && this.level(D.skill) < D.lvl) return `ต้องมีทักษะ${SKILLS[D.skill]}ระดับ ${D.lvl}`; if (this.sta < 2) return 'หมดแรง พักหรือกินอะไรก่อน'; return null; }
  gather(n) {
    const er = this.gatherErr(n); if (er) return { er }; const D = NODES[n.kind], d = Math.min(n.hp, Math.max(1, Math.round(this.power(D.tool, D.skill)))); this.tire(2); n.hp -= d; for (const [k, p] of D.out) { n.acc ||= {}; const v = (n.acc[k] || 0) + d * p, w = n.hp <= 0 ? this.roll(v) : Math.floor(v); n.acc[k] = v - w; this.give(k, w); }
    this.learn(D.skill, d); if (n.hp <= 0) { n.hp = 0; n.off = D.back; n.acc = null; if (this.occ.get(key(n.h)) === n) this.occ.delete(key(n.h)); } return { d, done: n.hp <= 0 };
  }
  // ---------- ก่อสร้าง ----------
  foot(k, h) { return disc(h, BUILDS[k].r); }
  mine(h) { return !!this.claim && over(h).every((b) => this.claim.has(key(b))); }
  placeErr(k, h) {
    const D = BUILDS[k], F = this.foot(k, h); if (D.one && this.B.some((b) => b.k === k)) return `มี${D.n}แล้ว`; if (!D.free && !this.claim) return 'ต้องตั้งเสาเมืองก่อน'; if (D.lvl && this.level('build') < D.lvl) return `ต้องมีทักษะก่อสร้างระดับ ${D.lvl}`; if (!D.free && !F.every((f) => this.mine(f))) return 'ต้องอยู่ในเขตเมืองทั้งหลัง'; let lo = 1e9, hi = -1e9; for (const f of F) { const c = center(f, SMALL), y = this.height(c[0], c[1]); lo = Math.min(lo, y); hi = Math.max(hi, y); const o = this.occ.get(key(f)); if (o) return o.kind ? 'มีของขวางอยู่ เก็บออกก่อน' : 'ทับอาคารอื่น'; if (over(f).some((b) => !this.lv.has(key(b)))) return 'นอกแผนที่'; }
    if (lo < 0.35) return 'ใกล้น้ำเกินไป'; if (hi - lo > 0.5) return 'พื้นไม่เรียบ ปรับพื้นหรือขยับที่'; if (!D.free && this.food <= 0) return 'เสบียงเมืองหมด เติมที่เสาเมืองก่อน'; return null;
  }
  place(k, h, rot = 0) { const er = this.placeErr(k, h); if (er) return { er }; const b = { id: this.nid++, k, h: [...h], rot, mat: {}, prog: 0, done: false, t: 0, ripe: 0 }; this.B.push(b); for (const f of this.foot(k, h)) this.occ.set(key(f), b); return { b }; }
  /** ใส่วัสดุที่มีลงไซต์ คืนจำนวนที่ใส่ */
  fill(b) { let n = 0; const C = BUILDS[b.k].cost; for (const k in C) { const v = Math.min(C[k] - (b.mat[k] || 0), this.inv[k] || 0); if (v > 0) { this.inv[k] -= v; b.mat[k] = (b.mat[k] || 0) + v; n += v; } } return n; }
  lack(b) { const C = BUILDS[b.k].cost, o = {}; for (const k in C) if ((b.mat[k] || 0) < C[k]) o[k] = C[k] - (b.mat[k] || 0); return o; }
  /** งานคืบหน้าได้ไม่เกินสัดส่วนวัสดุที่ใส่แล้ว */
  cap(b) { const D = BUILDS[b.k], s = (o) => Object.values(o).reduce((a, v) => a + v, 0); return Math.floor(s(b.mat) / s(D.cost) * D.work); }
  buildErr(b) { if (b.done) return 'สร้างเสร็จแล้ว'; if (b.prog >= this.cap(b)) return 'ยังขาด ' + costText(this.lack(b)); if (this.sta < 2) return 'หมดแรง พักหรือกินอะไรก่อน'; return null; }
  build(b) { this.fill(b); const er = this.buildErr(b); if (er) return { er }; const d = Math.min(this.cap(b) - b.prog, Math.max(1, Math.round(this.power('hammer', 'build')))); this.tire(2); b.prog += d; this.learn('build', d); if (b.prog >= BUILDS[b.k].work) this.finish(b); return { d, done: b.done }; }
  finish(b) { b.done = true; if (b.k === 'totem') { const c = over(b.h)[0]; this.claim = new Set(disc(c, 1).filter((h) => (this.lv.get(key(h))?.e ?? -1) >= 0).map(key)); this.root = c; this.food = 60; } this.ev.push(['built', b]); }
  razeErr(b) { if (b.k === 'totem' && this.B.length > 1 && b.done) return 'รื้ออาคารอื่นให้หมดก่อน'; return null; }
  raze(b) { const er = this.razeErr(b); if (er) return { er }; for (const k in b.mat) this.give(k, b.done ? Math.floor(b.mat[k] / 2) : b.mat[k]); this.B = this.B.filter((x) => x !== b); for (const f of this.foot(b.k, b.h)) if (this.occ.get(key(f)) === b) this.occ.delete(key(f)); if (b.k === 'totem' && b.done) this.claim = null; this.ev.push(['razed', b]); return {}; }
  // ---------- เขตเมือง ----------
  get most() { return LAND.base + this.count('house') * LAND.house + this.count('tower') * LAND.tower; }
  claimErr(h) { const k = key(h), c = this.lv.get(k); if (!this.claim) return 'ต้องตั้งเสาเมืองก่อน'; if (this.claim.has(k)) return 'เป็นของเมืองแล้ว'; if (!c || c.e < 0) return 'ขยายลงน้ำไม่ได้'; if (!near(h).some((n) => this.claim.has(key(n)))) return 'ต้องติดกับเขตเดิม'; if (this.claim.size >= this.most) return `เต็ม ${this.most} ช่องแล้ว สร้างบ้านเพิ่มก่อน`; if (this.food <= 0) return 'เสบียงเมืองหมด'; if (!this.has(LAND.cost)) return 'ต้องใช้ ' + costText(LAND.cost); return null; }
  claimAdd(h) { const er = this.claimErr(h); if (er) return { er }; this.pay(LAND.cost); this.claim.add(key(h)); this.stat.claim++; return {}; }
  dropErr(h) { if (!this.claim?.has(key(h))) return 'ไม่ใช่เขตเมือง'; if (span(h, this.root) <= 1) return 'ช่องรอบเสาเมืองคืนไม่ได้'; if (this.B.some((b) => this.foot(b.k, b.h).some((f) => over(f).some((o) => same(o, h))))) return 'มีอาคารอยู่'; if (!whole(this.claim, this.root, h)) return 'คืนแล้วเขตจะขาดจากกัน'; return null; }
  drop(h) { const er = this.dropErr(h); if (er) return { er }; this.claim.delete(key(h)); return {}; }
  supply(k, n = 1) { if (!SUPPLY[k] || !this.claim || !(this.inv[k] >= n) || this.food >= LAND.max) return false; this.inv[k] -= n; this.food = Math.min(LAND.max, this.food + SUPPLY[k] * n); return true; }
  // ---------- ปรับพื้น ----------
  digErr(h, d) {
    const c = this.lv.get(key(h)); if (!this.claim?.has(key(h))) return 'ปรับพื้นได้เฉพาะในเขตเมือง'; if (!this.tool.shovel) return 'ต้องมีพลั่ว'; const to = c.e + d; if (Math.abs(to - c.o) > LAND.deep) return 'ลึกหรือสูงจากเดิมเกินไป'; if (d < 0 && to < 0) return 'ขุดถึงน้ำแล้ว'; if (d < 0 && near(h).some((n) => { const q = this.lv.get(key(n)); return (!q || q.e < 0) && to < 1; })) return 'ขุดติดน้ำไม่ได้'; for (const f of disc([h[0] * 3, h[1] * 3], 2)) if (over(f).some((o) => same(o, h)) && this.occ.has(key(f))) return 'มีของหรืออาคารอยู่บนช่องนี้'; if (d > 0 && !(this.inv.dirt >= 2)) return 'ต้องใช้ดิน 2 ขุดจากช่องอื่นก่อน'; if (this.sta < 2) return 'หมดแรง พักหรือกินอะไรก่อน'; return null;
  }
  digWork(h, d) { const c = this.lv.get(key(h)); return 6 + 3 * Math.abs(c.e + d - c.o); }
  dig(h, d) { const er = this.digErr(h, d); if (er) return { er }; const c = this.lv.get(key(h)); if (c.d !== d) { c.d = d; c.w = 0; } this.tire(2); const p = Math.max(1, Math.round(this.power('shovel', 'build'))); c.w += p; this.learn('build', p * 0.6); if (c.w < this.digWork(h, d)) return { part: c.w / this.digWork(h, d) }; c.w = 0; c.e += d; this.stat.dig++; if (d < 0) this.give('dirt', 3); else this.inv.dirt -= 2; return { done: true }; }
  // ---------- ประดิษฐ์ กิน ----------
  stations(p) { return new Set(this.B.filter((b) => { const c = center(b.h, SMALL); return b.done && Math.hypot(c[0] - p[0], c[1] - p[2]) < 7; }).map((b) => b.k)); }
  makeErr(id, st) { const r = RECIPES[id]; if (r.tool && this.tool[r.tool] >= r.tier) return 'มีแล้ว'; if (r.at && !st.has(r.at)) return `ต้องอยู่ใกล้${BUILDS[r.at].n}`; if (!this.has(r.cost)) return 'ของไม่พอ'; return null; }
  make(id, st) { const er = this.makeErr(id, st); if (er) return { er }; const r = RECIPES[id]; this.pay(r.cost); if (r.tool) { this.tool[r.tool] = r.tier; this.ev.push(['tool', id]); } else this.give(...r.out); this.learn('craft', 4); return {}; }
  eat(k) { if (!FOOD[k] || !(this.inv[k] > 0) || this.sta >= 99) return false; this.inv[k]--; this.sta = Math.min(100, this.sta + FOOD[k]); return true; }
  reap(b) { if (!b.ripe) return 0; const n = b.ripe; b.ripe = 0; this.give('berry', n); this.learn('forage', n); return n; }
  // ---------- เวลา ----------
  tick(dt) {
    this.t += dt; if (this.rest > 0) this.rest -= dt; else this.sta = Math.min(100, this.sta + 7 * dt);
    for (const n of this.nodes) if (n.off > 0 && (n.off -= dt) <= 0) { if (this.occ.has(key(n.h)) || (this.claim && over(n.h).some((b) => this.claim.has(key(b))))) { n.off = 60; continue; } n.off = 0; n.hp = n.max; this.occ.set(key(n.h), n); this.ev.push(['grow', n]); }
    for (const b of this.B) if (b.done && b.k === 'farm' && b.ripe < 9) { b.t += dt; if (b.t > 90) { b.t = 0; b.ripe += 3; this.ev.push(['ripe', b]); } }
    if (this.claim) { this.food = Math.min(LAND.max, Math.max(0, this.food + (this.count('mill') * 6 - this.claim.size * LAND.eat) * dt / 60)); const n = this.count('house'); if (n && this.food > 0) { this.folk += dt * n; if (this.folk > 40) { this.folk = 0; this.give(['wood', 'stone', 'fiber', 'berry'][Math.floor(this.rnd() * 4)], 1); } } }
    while (this.goal < GOALS.length) { const [a, b] = GOALS[this.goal][1](this); if (a < b) break; this.goal++; this.ev.push(['goal', this.goal]); }
  }
  // ---------- บันทึก ----------
  get sign() { let h = 7; for (const n of this.nodes) h = (Math.imul(h, 31) + Math.round(n.p[0] * 10) * 7 + Math.round(n.p[2] * 10)) | 0; for (const c of this.lv.values()) h = (Math.imul(h, 31) + c.o) | 0; return h; }
  save() { return { v: 1, sign: this.sign, inv: this.inv, got: this.got, tool: this.tool, xp: this.xp, sta: this.sta, B: this.B.map(({ id, k, h, rot, mat, prog, done, t, ripe }) => ({ id, k, h, rot, mat, prog, done, t, ripe })), claim: this.claim && [...this.claim], root: this.root, food: this.food, stat: this.stat, goal: this.goal, off: this.nodes.filter((n) => n.off > 0).map((n) => [n.id, Math.round(n.off)]), lv: [...this.lv].filter(([, c]) => c.e !== c.o).map(([k, c]) => [k, c.e]), t: this.t }; }
  /** เซฟของแผนที่อื่นหรือแผนที่ที่แก้แล้วใช้ไม่ได้ คืน false */
  load(o) {
    if (o?.v !== 1 || o.sign !== this.sign || !Array.isArray(o.B)) return false; const num = (s, d) => { const r = { ...d }; for (const k in s) if (Number.isFinite(s[k]) && s[k] >= 0) r[k] = s[k]; return r; };
    Object.assign(this, { inv: num(o.inv), got: num(o.got), tool: num(o.tool, this.tool), xp: num(o.xp, this.xp), sta: +o.sta || 0, stat: num(o.stat, this.stat), goal: o.goal | 0, t: +o.t || 0, food: +o.food || 0, root: o.root }); for (const [i, t] of o.off || []) { const n = this.nodes[i]; if (n) { n.off = t; n.hp = 0; if (this.occ.get(key(n.h)) === n) this.occ.delete(key(n.h)); } } for (const [k, e] of o.lv || []) { const c = this.lv.get(k); if (c) c.e = e; }
    this.B = o.B.filter((b) => BUILDS[b.k]).map((b) => ({ ...b })); for (const b of this.B) { this.nid = Math.max(this.nid, b.id + 1); for (const f of this.foot(b.k, b.h)) this.occ.set(key(f), b); } this.claim = o.claim ? new Set(o.claim) : null; return true;
  }
}
export { unkey };
