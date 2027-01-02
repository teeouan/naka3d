// ฉาก: รายการวัตถุ หน้าที่ของแต่ละชิ้น แสง การบันทึก/โหลด
import { mTRS, qEuler, qRot, qAxis, add, hex3, len } from './math.js';
import { Physics, BVH, Body } from './physics.js';
import { Terrain } from './terrain.js';
import { Gale, cleanBend } from './gale.js';
import { Animator } from './anim.js';
import { cleanScript, eachField } from './script.js';
import { cleanChar } from '../game/cast.js';
import { MoveLib, cleanActs } from '../game/moves.js';
import { cleanRules } from '../fps/data.js';
import { cleanUi } from '../ui/tokens.js';
import { cleanSnds } from '../sound/zz.js';
import { SceneFx, cleanFx } from '../fx/index.js';
import { Stage } from '../game/stage.js';

export const ROLES = { solid: 'ของแข็ง อยู่นิ่ง', deco: 'ตกแต่ง เดินทะลุได้', body: 'ผลักล้ม กลิ้งได้', mover: 'แท่นเคลื่อนที่', gem: 'ของเก็บ', item: 'ไอเทม เก็บเข้ากระเป๋า', heal: 'ฟื้นพลัง', enemy: 'ศัตรู', npc: 'ชาวบ้านหรือเพื่อน', start: 'จุดเริ่มเล่น', goal: 'ประตูชัย' };
export const boxGeo = (a, b) => { const p = [], ix = []; for (let i = 0; i < 8; i++) p.push(i & 1 ? b[0] : a[0], i & 2 ? b[1] : a[1], i & 4 ? b[2] : a[2]); for (const q of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]]) ix.push(q[0], q[1], q[2], q[0], q[2], q[3]); return { pos: p, idx: ix }; };
const num = (v, d, a = -1e4, b = 1e4) => (Number.isFinite(+v) && v !== null ? Math.min(b, Math.max(a, +v)) : d);
const vec = (v, d, a, b) => (Array.isArray(v) && v.length === 3 ? v.map((x, i) => num(x, d[i], a, b)) : [...d]);

const ID = /^[\w-]{1,24}$/, newId = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
const FX0 = JSON.stringify(cleanFx());
export class World {
  constructor() { this.defs = new Map(); this.sets = new Map(); this.us = new Set(); this.phys = new Physics(); this.terrain = null; this.ents = []; this.env = { ...ENV }; this.play = false; this.t = 0; this.nid = 1; this.name = 'ฉากใหม่'; this.rules = null; this.ui = null; this.acts = {}; this.snds = {}; this.lib = new MoveLib(this); this.gale = new Gale(); this.vfx = new SceneFx(this); this.stage = new Stage(this); }
  /** ลงทะเบียนของในคลัง d = {label, group, model, role, col:'mesh|box|trunk|none', tint, metal, rough, glow, light, scale, mass} */
  def(key, d) { d.key = key; d.role ||= 'solid'; const b = d.model.bounds; if (!d.model.bvh) { const g = d.model.skin ? boxGeo(b.min, b.max) : d.model.hull || d.model.geo; d.model.bvh = new BVH(g.pos, g.idx); } let c = d.model.bvh, cb = b; if (d.col === 'trunk') { const r = d.trunk || 0.28; cb = { min: [-r, b.min[1], -r], max: [r, b.max[1] * 0.8, r] }; const g = boxGeo(cb.min, cb.max); c = new BVH(g.pos, g.idx); } else if (d.col === 'box') { const g = boxGeo(b.min, b.max); c = new BVH(g.pos, g.idx); } d.cbvh = c; d.cb = cb; this.defs.set(key, d); return d; }
  add(o) {
    const d = this.defs.get(o.k); if (!d) return null; const L = o.light === undefined ? d.light : o.light;
    const e = { id: this.nid++, k: o.k, def: d, model: d.model, name: String(o.name || d.label).slice(0, 60), p: vec(o.p, [0, 0, 0]), rot: vec(o.rot, [0, 0, 0]), s: vec(o.s, [1, 1, 1], 0.02, 100).map((v) => v * 1), role: ROLES[o.role] ? o.role : d.role, color: /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : d.tint || '#ffffff', metal: o.metal != null ? num(o.metal, 0, 0, 1) : d.metal, rough: o.rough != null ? num(o.rough, 0.7, 0, 1) : d.rough, glow: num(o.glow, d.glow || 0, 0, 20), light: L && typeof L === 'object' ? { c: /^#[0-9a-f]{6}$/i.test(L.c) ? L.c : '#ffb45a', i: num(L.i, 12, 0, 200), r: num(L.r, 9, 0.5, 40) } : null, spin: num(o.spin, d.spin || 0, -720, 720), bob: num(o.bob, d.bob || 0, 0, 10), move: vec(o.move, [0, 0, 6], -200, 200), time: num(o.time, 4, 0.5, 60), hp: num(o.hp, d.hp || 3, 1, 999), phase: num(o.phase, 0, -100, 100), u: ID.test(o.u) && !this.us.has(o.u) ? o.u : null, g: ID.test(o.g) ? o.g : null, hide: o.hide === true, script: cleanScript(o.script) }; if (e.u) this.us.add(e.u); e.noShadow = !!d.zone; if (d.model.sway) e.bend = cleanBend(o.bend); if (d.fx) e.fx = cleanFx(o.fx);
    if (d.char) { e.char = cleanChar(o.char, o.char ? null : d.char); this.dress(e); }
    else if (d.model.skin) { e.anim = new Animator(d.model); e.anim.play(d.idle, { at: (e.id * 0.37) % 1 }); e.anim.update(0); }
    this.sync(e); this.ents.push(e); this.attach(e); return e;
  }
  /** ประกอบโมเดลจากข้อมูลตัวละคร */
  dress(e) { const od = typeof e.char.own === 'string' ? this.defs.get(e.char.own) : e.char.own ? e.def : null, m = od?.model.skin ? od.model : this.cast.model(e.char.own ? cleanChar(null) : e.char, (x) => this.ents.some((q) => q.model === x)), nm = () => (e.pose && m.clips[e.pose] ? e.pose : e.char.ai === 'sit' && e.role !== 'start' ? e.mv.sit : e.mv.idle); if (e.model === m && e.anim) { e.mv = this.lib.moves(e.char, m); e.anim.play(nm()); return; } e.model = m; if (!m.bvh) { const g = boxGeo(m.bounds.min, m.bounds.max); m.bvh = new BVH(g.pos, g.idx); } e.mv = this.lib.moves(e.char, m); const t = e.anim?.cur?.t || (e.id * 0.37) % 1; e.anim = new Animator(m); e.anim.play(nm(), { at: t }); e.anim.update(0); }
  /** รหัสอ้างถึงวัตถุ ใช้ในคำสั่ง */
  uid(e) { if (!e.u) { e.u = newId(); this.us.add(e.u); } return e.u; }
  /** เพิ่มของหลายชิ้นที่อ้างถึงกัน: ได้รหัสใหม่ทั้งชุด · group = ผูกเป็นกลุ่มเดียว */
  addSet(list, group) { const mu = new Map(), mg = new Map(), l = list.map((x) => { const o = { ...JSON.parse(JSON.stringify(x)) }; if (o.u) { mu.set(o.u, newId()); o.u = mu.get(o.u); } const k = o.g || (group && list.length > 1 ? '*' : null); if (k) { if (!mg.has(k)) mg.set(k, newId()); o.g = mg.get(k); } o.script = cleanScript(o.script); return o; }); for (const o of l) eachField(o.script, 'ref', (b, f) => { if (mu.has(b[f])) b[f] = mu.get(b[f]); }); return l.map((o) => this.add(o)).filter(Boolean); }
  look(e) { e.dis = this.play ? 0 : e.def.zone ? 1.72 : e.hide ? 1.3 : 0; }
  sync(e) { this.look(e); e.q = qEuler(e.rot); this.mat(e, e.p, e.q); const c = hex3(e.color); e.tint = [...c, e.glow]; }
  mat(e, p, q) { e.cp = p; e.cq = q; e.M = mTRS(p, q, e.s, e.M); const b = e.model.bounds; e.c = add(p, qRot(q, [b.c[0] * e.s[0], b.c[1] * e.s[1], b.c[2] * e.s[2]])); e.r = b.r * Math.max(...e.s.map(Math.abs)) * (e.anim ? 1.35 : 1); }
  attach(e) {
    this.detach(e); const solid = e.role === 'solid' || e.role === 'mover' || e.role === 'goal'; if (e.def.col === 'none' && e.role === 'solid') return;
    if (e.role === 'body' && this.play) { const b = e.model.bounds, h = [0, 1, 2].map((i) => Math.max(0.04, (b.max[i] - b.min[i]) / 2 * e.s[i])); e.body = new Body(e, h, [0, 1, 2].map((i) => (b.max[i] + b.min[i]) / 2 * e.s[i]), Math.max(2, Math.min(400, h[0] * h[1] * h[2] * 8 * 45)), e.def.shape || 'box'); this.phys.bodies.push(e.body); }
    else if ((solid || e.role === 'body') && !e.model.skin) e.col = this.phys.add({ ent: e, bvh: e.def.cbvh, b: e.def.cb, p: [...e.cp], q: e.cq, s: e.s, mover: (e.role === 'mover' || !!e.kin) && this.play });
  }
  detach(e) { if (e.col) { this.phys.remove(e.col); e.col = null; } if (e.body) { this.phys.bodies = this.phys.bodies.filter((b) => b !== e.body); e.body = null; } }
  touch(e) { if (e.char) this.dress(e); this.sync(e); this.attach(e); }
  remove(e) { this.detach(e); if (e.u) this.us.delete(e.u); const i = this.ents.indexOf(e); if (i >= 0) this.ents.splice(i, 1); }
  clear() { this.stage.reset(); for (const e of this.ents) this.detach(e); this.ents = []; this.us.clear(); this.phys.clear(); this.phys.terrain = this.terrain; }
  setPlay(on) { this.play = on; this.t = 0; this.vfx.reset(); this.stage.reset(); for (const e of this.ents) { this.look(e); this.attach(e); } }
  /** เดินเวลาของวัตถุ (หมุน ลอย แท่นเคลื่อนที่) */
  tick(dt) {
    this.t += dt; this.gale.step(this.ents, dt, this.env.wind); for (const e of this.ents) {
      if (e.anim && !e.ai && !e.hold) e.anim.update(dt); const m = e.mo; if (e.gone && !m) continue;
      if (e.body) { if (!e.body.sleep) { e.body.write(); this.mat(e, e.p, e.q); } continue; }
      if (!this.play) continue; const mv = e.role === 'mover'; if (!mv && !e.spin && !e.bob && !m) continue; if (m) for (const k of ['p', 'r']) { const T = m['t' + k]; if (!T) continue; T.t += dt; let f = T.d > 0 ? Math.min(1, T.t / T.d) : 1; if (f >= 1) { m[k] = [...T.b]; m['t' + k] = null; } else { f = f * f * (3 - 2 * f); m[k] = T.a.map((v, i) => v + (T.b[i] - v) * f); } }
      let p = e.p, q = e.q; if (e.spin || m) { const r = m ? m.r : [0, 0, 0]; q = qEuler([e.rot[0] + r[0], e.rot[1] + e.spin * this.t + r[1], e.rot[2] + r[2]]); } if (e.bob) p = [p[0], p[1] + Math.sin(this.t * 2.2 + e.id) * e.bob, p[2]];
      if (mv) { const f = 0.5 - 0.5 * Math.cos((this.t / e.time + e.phase) * Math.PI); p = [p[0] + e.move[0] * f, p[1] + e.move[1] * f, p[2] + e.move[2] * f]; } if (m) p = add(p, qRot(qAxis([0, 1, 0], e.rot[1] * Math.PI / 180), m.p));
      if (e.col) { const o = e.col.p; e.col.v = mv || m ? [(p[0] - o[0]) / dt, (p[1] - o[1]) / dt, (p[2] - o[2]) / dt] : [0, 0, 0]; e.col.p = p; e.col.q = q; this.phys.fit(e.col); if (len(e.col.v) > 0.02) for (const b of this.phys.bodies) if (b.sleep && Math.hypot(b.p[0] - e.col.c[0], b.p[1] - e.col.c[1], b.p[2] - e.col.c[2]) < e.col.r + b.r + 0.1) b.wake(); } this.mat(e, p, q);
    }
  }
  lights() { const o = []; for (const e of this.ents) if (e.light && !e.hidden && !e.gone && !e.loff) { const c = hex3(e.light.c), k = e.light.i * (e.def.flicker ? 0.88 + 0.12 * Math.sin(this.now * 11 + e.id * 3) * Math.sin(this.now * 7.3 + e.id) : 1), a = e.def.lightAt || [0, e.model.bounds.max[1] * 0.8, 0]; o.push({ p: [e.M[12] + a[0] * e.s[0], e.M[13] + a[1] * e.s[1], e.M[14] + a[2] * e.s[2]], c: c.map((v) => v * k), r: e.light.r }); } return o; }
  pick(o, d, max = 400) { let best = null, zone = null; for (const e of this.ents) { if (e.hidden) continue; const m = [e.c[0] - o[0], e.c[1] - o[1], e.c[2] - o[2]], t = m[0] * d[0] + m[1] * d[1] + m[2] * d[2]; if (t < -e.r || len(m) ** 2 - t * t > e.r * e.r) continue; const iq = [-e.q[0], -e.q[1], -e.q[2], e.q[3]], h = e.model.bvh.ray(qRot(iq, [o[0] - e.p[0], o[1] - e.p[1], o[2] - e.p[2]]), qRot(iq, d), e.s, e.def.zone ? 400 : max); if (h) { if (e.def.zone) { if (!zone || h.t < zone.t) zone = { t: h.t, e }; } else { max = h.t; best = { t: h.t, e }; } } } const g = this.terrain?.ray(o, d, max); if (g != null) return zone && zone.t < g ? zone : { t: g }; return best || zone; }
  // ---------- บันทึก ----------
  entData(e) { const r = (v) => Math.round(v * 1000) / 1000, o = { k: e.k, p: e.p.map(r), rot: e.rot.map(r) }; if (e.s.some((v) => r(v) !== 1)) o.s = e.s.map(r); if (e.name !== e.def.label) o.name = e.name; if (e.role !== e.def.role) o.role = e.role; if (e.color !== (e.def.tint || '#ffffff')) o.color = e.color; for (const k of ['metal', 'rough']) if (e[k] !== e.def[k]) o[k] = e[k]; for (const k of ['glow', 'spin', 'bob']) if (e[k] !== (e.def[k] || 0)) o[k] = e[k]; if (JSON.stringify(e.light) !== JSON.stringify(e.def.light || null)) o.light = e.light; if (e.role === 'mover') { o.move = e.move; o.time = e.time; if (e.phase) o.phase = e.phase; } if (e.role === 'enemy' || (e.char && e.hp !== (e.def.hp || 3))) o.hp = e.hp; if (e.char) { const c = JSON.stringify(e.char); if (c !== (e.def.cj ||= JSON.stringify(cleanChar(null, e.def.char)))) o.char = JSON.parse(c); } if (e.u) o.u = e.u; if (e.g) o.g = e.g; if (e.hide) o.hide = true; if (e.bend) o.bend = [...e.bend]; if (e.fx && JSON.stringify(e.fx) !== FX0) o.fx = { ...e.fx }; if (e.script) o.script = JSON.parse(JSON.stringify(e.script)); return o; }
  save() { return { naka: 1, name: this.name, ...(this.rules ? { rules: { ...this.rules } } : {}), ...(this.ui ? { ui: JSON.parse(JSON.stringify(this.ui)) } : {}), env: { ...this.env }, ...(Object.keys(this.acts).length ? { acts: this.acts } : {}), ...(Object.keys(this.snds).length ? { snds: this.snds } : {}), ents: this.ents.map((e) => this.entData(e)), terrain: this.terrain.save() }; }
  setEnts(list) { this.clear(); for (const o of list) if (o && typeof o === 'object') this.add(o); }
  setEnv(v = {}) { const o = { ...ENV }; for (const k in o) o[k] = num(v[k], ENV[k], 0, k === 'hour' ? 24 : k === 'tone' ? 6 : k === 'dof' ? 1 : 3); this.env = o; }
  load(o) { if (!o || o.naka !== 1 || !Array.isArray(o.ents) || !o.terrain) throw new Error('ไฟล์นี้ไม่ใช่ฉากของนาคาเอนจิ้น'); if (o.ents.length > 5000) throw new Error('ฉากมีวัตถุเกิน 5,000 ชิ้น'); const t = new Terrain().load(o.terrain); this.terrain = t; this.name = String(o.name || 'ฉากที่นำเข้า').slice(0, 60); this.rules = cleanRules(o.rules); this.ui = cleanUi(o.ui); this.setEnv(o.env); this.acts = cleanActs(o.acts); this.snds = cleanSnds(o.snds); this.gale.reset(); this.setEnts(o.ents); }
}
export const ENV = { hour: 16.4, clouds: 0.5, fog: 1, wind: 1, exposure: 1, cycle: 0, paint: 0, pixel: 0, rain: 0, side: 0, torch: 0, body: 0, dof: 0, tone: 0 };
