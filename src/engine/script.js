// คำสั่งแบบบล็อก: เมื่อ (เหตุการณ์) → ถ้า (เงื่อนไข) → ทำ (ทีละขั้น)
// ตารางด้านล่างคือทุกบล็อกที่มี หน้า editor สร้างช่องกรอกจากตารางนี้เอง และใช้ตรวจไฟล์ฉากตอนโหลดด้วย
import { STRIKE } from '../strike/names.js';
import { FXS } from '../fx/names.js';
import { POSES, MINDS } from '../game/cast.js';
import { ITEMS, itemVar } from '../game/items.js';
import { cleanSeq } from '../game/stage.js';
import { sub, add, qRot, qConj, hex3, clamp } from './math.js';

// ช่องกรอก: [ชื่อในข้อมูล, ป้าย, ชนิด, ค่าเริ่ม, ...ตัวเลือก]
//   num [ต่ำสุด, สูงสุด, ก้าว, หน่วย] · text · var · sig · ref · v3 · color · sel [{ค่า: ป้าย}]
const R = (d = 0.3) => ['r', 'ระยะ', 'num', d, 0, 40, 0.05, 'ม.'], TO = ['to', 'กับ', 'ref', 'self'], SEC = (d = 0.6) => ['t', 'ใช้เวลา', 'num', d, 0, 120, 0.05, 'วิ'], OPS = { '>=': 'ถึงหรือเกิน', '==': 'เท่ากับ', '<': 'น้อยกว่า', '!=': 'ไม่เท่ากับ' }, GO = { go: 'ไป', back: 'กลับที่เดิม', toggle: 'สลับไป-กลับ', add: 'ต่อจากเดิม' }, ONOFF = { on: 'เปิด', off: 'ปิด', toggle: 'สลับ' };
const ITEM = ['i', 'ไอเทม', 'sel', 'coin', Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, v[0]]))], MANY = (t, a = 1) => ['n', t, 'num', 1, a, 999, 1, 'ชิ้น'];
export const SOUNDS = { click: 'คลิก', door: 'ประตู', lever: 'คันโยก', gem: 'เก็บของ', magic: 'เวทมนตร์', spring: 'สปริง', bad: 'ผิดพลาด', win: 'ชนะ', thud: 'กระแทก', bone: 'กระดูก' };
export const EVENTS = {
  start: ['เริ่มเกม', []], use: ['ผู้เล่นกดใช้', [['label', 'ข้อความปุ่ม', 'text', 'ใช้'], R(1.2)]], touch: ['ผู้เล่นเข้ามาใกล้', [R()]], leave: ['ผู้เล่นออกไป', [R()]], stand: ['ถูกเหยียบหรือมีของทับ', []], unstand: ['เลิกถูกเหยียบ', []], hit: ['โดนฟัน', []], dead: ['ตัวละครนี้ล้มลง', []], talk: ['คุยจบ', []], arrive: ['เดินถึงที่หมาย', []], pick: ['ของชิ้นนี้ถูกเก็บ', []], gems: ['เก็บผลึกครบทั้งฉาก', []],
  timer: ['ทุก ๆ ช่วงเวลา', [['n', 'ทุก', 'num', 3, 0.1, 600, 0.1, 'วิ'], ['d', 'ครั้งแรกหลัง', 'num', 0, 0, 600, 0.1, 'วิ']]], signal: ['ได้รับสัญญาณ', [['sig', 'ชื่อ', 'sig', 'เปิด']]], var: ['ตัวแปรถึงค่า', [['v', 'ตัวแปร', 'var', 'คะแนน'], ['op', 'เมื่อ', 'sel', '>=', OPS], ['n', 'ค่า', 'num', 1, -1e6, 1e6, 1]]],
};
export const CONDS = { var: ['ตัวแปร', [['v', 'ตัวแปร', 'var', 'กุญแจ'], ['op', 'ต้อง', 'sel', '>=', OPS], ['n', 'ค่า', 'num', 1, -1e6, 1e6, 1]]], chance: ['สุ่มได้', [['n', 'โอกาส', 'num', 50, 0, 100, 1, '%']]], has: ['มีในกระเป๋า', [ITEM, ['op', 'ต้อง', 'sel', '>=', OPS], MANY('จำนวน', 0)]], seen: ['ของยังอยู่ในฉาก', [['to', 'ของ', 'ref', 'self'], ['is', 'ต้อง', 'sel', 'on', { on: 'ยังอยู่', off: 'ไม่อยู่แล้ว' }]]] };
export const ACTIONS = {
  move: ['เลื่อน', [['to', 'ของ', 'ref', 'self'], ['m', 'แบบ', 'sel', 'go', GO], ['d', 'ไปทาง', 'v3', [0, 3, 0]], SEC(1)], 'ของ'], rot: ['หมุน', [['to', 'ของ', 'ref', 'self'], ['m', 'แบบ', 'sel', 'go', GO], ['d', 'องศา', 'v3', [0, 90, 0]], SEC()], 'ของ'], show: ['ทำให้โผล่', [TO], 'ของ'], hide: ['ซ่อน', [TO], 'ของ'], destroy: ['ทำลาย', [TO], 'ของ'], color: ['เปลี่ยนสี', [TO, ['c', 'สี', 'color', '#35e0c0'], ['g', 'เรืองแสง', 'num', 1, 0, 20, 0.1]], 'ของ'], fxset: ['เอฟเฟกต์ที่วางไว้', [TO, ['m', 'ให้', 'sel', 'on', { on: 'เริ่มเล่น', off: 'หยุด' }]], 'ของ'], light: ['แสงไฟ', [TO, ['m', 'ให้', 'sel', 'on', ONOFF]], 'ของ'], spawn: ['สร้างสำเนา', [['to', 'ของ', 'ref', 'self'], ['r', 'กระจายรอบ ๆ', 'num', 1, 0, 40, 0.1, 'ม.']], 'ของ'],
  walk: ['สั่งเดินไปหา', [['to', 'ใคร', 'ref', 'self'], ['at', 'ไปที่', 'ref', 'self']], 'ตัวละคร'], pose: ['เล่นท่า', [['to', 'ใคร', 'ref', 'self'], ['p', 'ท่า', 'sel', 'cheer', POSES], ['t', 'นาน', 'num', 2, 0, 600, 0.1, 'วิ']], 'ตัวละคร'], act: ['เล่นท่าที่ทำเอง', [['to', 'ใคร', 'ref', 'self'], ['id', 'ท่า', 'act', ''], ['m', 'แบบ', 'sel', 'once', { once: 'ครั้งเดียว', loop: 'วนซ้ำ', hold: 'ค้างท่าสุดท้าย' }], ['t', 'วนนาน', 'num', 3, 0, 600, 0.1, 'วิ']], 'ตัวละคร'], seq: ['ทำท่าต่อกัน', [['to', 'ใคร', 'ref', 'self'], ['x', 'ท่า', 'seq', []], ['m', 'แบบ', 'sel', 'once', { once: 'ครั้งเดียว', loop: 'วนซ้ำ' }]], 'ตัวละคร'], side: ['เปลี่ยนฝ่าย', [['to', 'ใคร', 'ref', 'self'], ['m', 'เป็น', 'sel', 'enemy', { enemy: 'ศัตรู', npc: 'พวกเดียวกัน' }]], 'ตัวละคร'], mind: ['เปลี่ยนนิสัย', [['to', 'ใคร', 'ref', 'self'], ['m', 'เป็น', 'sel', 'follow', MINDS]], 'ตัวละคร'], become: ['แปลงร่างผู้เล่นเป็น', [['to', 'ใคร', 'ref', 'self']], 'ตัวละคร'],
  give: ['ให้ไอเทม', [ITEM, MANY('จำนวน')], 'ผู้เล่นและฉาก'], take: ['เอาไอเทมไป', [ITEM, MANY('จำนวน')], 'ผู้เล่นและฉาก'], drop: ['ทำไอเทมตก', [ITEM, ['n', 'จำนวน', 'num', 1, 1, 20, 1, 'ชิ้น']], 'ของ'],
  wait: ['รอ', [['n', 'นาน', 'num', 1, 0, 600, 0.1, 'วิ']], 'ลำดับ'], signal: ['ส่งสัญญาณ', [['sig', 'ชื่อ', 'sig', 'เปิด']], 'ลำดับ'], set: ['ตั้งตัวแปร', [['v', 'ตัวแปร', 'var', 'คะแนน'], ['n', 'เป็น', 'num', 0, -1e6, 1e6, 1]], 'ลำดับ'], add: ['บวกตัวแปร', [['v', 'ตัวแปร', 'var', 'คะแนน'], ['n', 'เพิ่ม', 'num', 1, -1e6, 1e6, 1]], 'ลำดับ'], hud: ['แสดงตัวแปรบนจอ', [['v', 'ตัวแปร', 'var', 'คะแนน'], ['m', 'ให้', 'sel', 'on', { on: 'แสดง', off: 'เลิกแสดง' }]], 'ลำดับ'],
  say: ['ขึ้นข้อความ', [['x', 'ข้อความ', 'text', 'สวัสดี'], ['n', 'นาน', 'num', 3, 0.5, 60, 0.5, 'วิ']], 'ผู้เล่นและฉาก'], sound: ['เล่นเสียง', [['s', 'เสียง', 'snd', 'click']], 'ผู้เล่นและฉาก'], hurt: ['ทำให้ผู้เล่นเจ็บ', [['n', 'หัวใจ', 'num', 1, 1, 99, 1]], 'ผู้เล่นและฉาก'], heal: ['เพิ่มพลังผู้เล่น', [['n', 'หัวใจ', 'num', 1, 1, 99, 1]], 'ผู้เล่นและฉาก'], launch: ['ดีดผู้เล่นขึ้น', [['n', 'แรง', 'num', 14, 1, 40, 0.5]], 'ผู้เล่นและฉาก'], tele: ['ย้ายผู้เล่นไปที่', [['to', 'ของ', 'ref', 'self']], 'ผู้เล่นและฉาก'], check: ['ตั้งจุดเกิดใหม่ที่', [['to', 'ของ', 'ref', 'self']], 'ผู้เล่นและฉาก'], fx: ['เล่นเอฟเฟกต์', [['to', 'ที่', 'ref', 'self'], ['id', 'แบบ', 'sel', 'burst', Object.fromEntries(Object.entries(FXS).map(([k, v]) => [k, v.n]))], ['s', 'ขนาด', 'num', 1, 0.2, 6, 0.05, 'เท่า'], ['h', 'หมุนสี', 'num', 0, -180, 180, 1, 'องศา']], 'ผู้เล่นและฉาก'], strike: ['ปล่อยสกิล', [['to', 'ที่', 'ref', 'self'], ['id', 'ท่า', 'sel', 'crownfall', STRIKE], ['m', 'โดนใคร', 'sel', 'foe', { foe: 'ศัตรู', me: 'ผู้เล่น', none: 'ไม่โดนใคร' }], ['n', 'แรงรวม', 'num', 4, 0, 99, 0.5], ['s', 'ขนาด', 'num', 0.8, 0.3, 2, 0.05, 'เท่า']], 'ผู้เล่นและฉาก'], gust: ['ลมกระโชก', [['n', 'แรงลม', 'num', 14, 2, 28, 1], ['d', 'พัดไปทาง', 'num', 90, 0, 360, 5, '°']], 'ผู้เล่นและฉาก'], shake: ['เขย่ากล้อง', [['n', 'แรง', 'num', 0.3, 0.05, 1, 0.05]], 'ผู้เล่นและฉาก'], hour: ['เปลี่ยนเวลาในฉาก', [['h', 'เป็น', 'num', 20, 0, 24, 0.25, 'น.'], SEC(3)], 'ผู้เล่นและฉาก'], win: ['จบเกม ชนะ', [['x', 'ข้อความ', 'text', '']], 'ผู้เล่นและฉาก'], lose: ['จบเกม แพ้', [['x', 'ข้อความ', 'text', '']], 'ผู้เล่นและฉาก'],
};
export const BUILTIN = { 'ผลึกที่เก็บ': (g) => g.got, 'ศัตรูที่ปราบ': (g) => g.kills, 'พลังชีวิต': (g) => g.P.hp, 'เวลาที่เล่น': (g) => g.time };

// ---------- ตรวจข้อมูล ----------
const str = (v, d, n) => (typeof v === 'string' && v.trim() ? v.slice(0, n) : d);
const field = (f, v) => { const [, , ty, d, a, b] = f; if (ty === 'num') return v != null && Number.isFinite(+v) ? clamp(+v, a, b) : d; if (ty === 'v3') return Array.isArray(v) && v.length === 3 && v.every((x) => Number.isFinite(+x)) ? v.map((x) => clamp(+x, -3600, 3600)) : [...d]; if (ty === 'sel') return Object.hasOwn(a, v) ? v : d; if (ty === 'snd') return typeof v === 'string' && (Object.hasOwn(SOUNDS, v) || /^z_[a-z0-9]{1,12}$/.test(v)) ? v : d; if (ty === 'color') return /^#[0-9a-f]{6}$/i.test(v) ? v : d; if (ty === 'seq') return cleanSeq(v); if (ty === 'text') return typeof v === 'string' ? v.slice(0, 160) : d; return str(v, d, 40); };
const pick = (T, key, o) => { const D = Object.hasOwn(T, o?.[key]) && T[o[key]]; if (!D) return null; const r = { [key]: o[key] }; for (const f of D[1]) r[f[0]] = field(f, o[f[0]]); return r; };
/** สร้างบล็อกใหม่ด้วยค่าเริ่ม */
export const block = (T, key, k) => pick(T, key, { [key]: k });
export function cleanScript(l) {
  if (!Array.isArray(l)) return null; const out = []; for (const o of l.slice(0, 40)) { const r = pick(EVENTS, 'on', o); if (!r) continue; if (o.once) r.once = true; const c = (Array.isArray(o.if) ? o.if : []).slice(0, 10).map((x) => pick(CONDS, 'c', x)).filter(Boolean); if (c.length) r.if = c; r.do = (Array.isArray(o.do) ? o.do : []).slice(0, 60).map((x) => pick(ACTIONS, 'a', x)).filter(Boolean); out.push(r); } return out.length ? out : null;
}
/** วนทุกบล็อกในสคริปต์ที่มีช่องชนิดที่ต้องการ f(บล็อก, ชื่อช่อง) */
export function eachField(l, type, f) { for (const r of l || []) for (const [o, D] of [[r, EVENTS[r.on]], ...(r.if || []).map((c) => [c, CONDS[c.c]]), ...r.do.map((a) => [a, ACTIONS[a.a]])]) for (const q of D[1]) if (q[2] === type) f(o, q[0]); }

// ---------- ระยะจากจุดถึงกล่องของวัตถุ ----------
export function boxDist(e, p) { const b = e.model.bounds, l = qRot(qConj(e.cq), sub(p, e.cp)); let s = 0; for (let i = 0; i < 3; i++) { const a = b.min[i] * e.s[i], c = b.max[i] * e.s[i], d = l[i] < a ? a - l[i] : l[i] > c ? l[i] - c : 0; s += d * d; } return Math.sqrt(s); }
const topOf = (e) => { const b = e.model.bounds, m = add(e.cp, qRot(e.cq, [(b.min[0] + b.max[0]) / 2 * e.s[0], 0, (b.min[2] + b.max[2]) / 2 * e.s[2]])); return [m[0], e.def.zone ? e.cp[1] : e.cp[1] + b.max[1] * e.s[1], m[2]]; };
const over = (e, p, y0, y1, pad) => { const b = e.model.bounds, l = qRot(qConj(e.cq), sub(p, e.cp)), t = l[1] - b.max[1] * e.s[1]; return t > y0 && t < y1 && l[0] > b.min[0] * e.s[0] - pad && l[0] < b.max[0] * e.s[0] + pad && l[2] > b.min[2] * e.s[2] - pad && l[2] < b.max[2] * e.s[2] + pad; };
const FLIP = { '>=': '<', '<': '>=', '==': '!=', '!=': '==' };
import { ladderNear, climb } from '../game/park.js';
const PAIR = { touch: 'leave', leave: 'touch', stand: 'unstand', unstand: 'stand' };

export class Script {
  constructor(G) { Object.assign(this, { G, W: G.W, vars: new Map(), hud: new Map(), rules: [], runs: [], sig: [], made: 0, near: null }); this.byU = new Map(); for (const e of this.W.ents) if (e.u) this.byU.set(e.u, e); for (const e of this.W.ents) this.link(e); }
  /** ผูกคำสั่งของวัตถุ และทำเครื่องหมายของที่ต้องขยับได้ */
  link(e) { for (const r of e.script || []) { this.rules.push({ e, r, in: false, t: r.on === 'timer' ? r.d : 0, done: false, run: null }); for (const a of r.do) if (a.a === 'move' || a.a === 'rot') { const t = this.ref(e, a.to); if (t && !t.kin) { t.kin = true; if (t.col) this.W.attach(t); } } } }
  ref(e, u) { return u === 'self' ? e : this.byU.get(u) || null; }
  begin() { for (const e of this.W.ents) if (e.hide) this.hide(e); for (const e of [...this.W.ents]) this.emit(e, 'start'); }
  get(v) { const k = itemVar(v); if (k) return this.G.bag?.count(k) || 0; return Object.hasOwn(BUILTIN, v) ? BUILTIN[v](this.G) : this.vars.get(v) || 0; }
  put(v, n) { if (Object.hasOwn(BUILTIN, v) || itemVar(v)) return; this.vars.set(v, n); if (this.hud.has(v)) { this.hud.set(v, n); this.G.hud?.vars(this.hud); } }
  cmp(o, a = this.get(o.v)) { const n = o.n; return o.op === '>=' ? a >= n : o.op === '<' ? a < n : o.op === '==' ? Math.abs(a - n) < 1e-6 : Math.abs(a - n) >= 1e-6; }
  test(c) { return (c.r.if || []).every((o) => (o.c === 'var' ? this.cmp(o) : o.c === 'has' ? this.cmp(o, this.G.bag?.count(o.i) || 0) : o.c === 'chance' ? Math.random() * 100 < o.n : (() => { const t = this.ref(c.e, o.to), on = !!t && !t.gone && t.ai?.st !== 'dead'; return o.is === 'on' ? on : !on; })())); }
  /** ไขประตูแล้วกุญแจหมด เงื่อนไข "ไม่มีกุญแจ" จะกลับมาเป็นจริง: กฎกดใช้ที่เป็นด้านตรงข้ามของกฎครั้งเดียวที่ทำไปแล้ว ไม่ใช้อีก */
  spent(c) { const f = c.r.if; if (c.r.on !== 'use' || f?.length !== 1) return false; const q = f[0]; return this.rules.some((o) => { const p = o.r.if?.[0]; return o !== c && o.e === c.e && o.done && o.r.once && o.r.on === 'use' && o.r.if.length === 1 && p.c === q.c && (p.c === 'has' ? p.i === q.i : p.c === 'var' && p.v === q.v) && p.n === q.n && FLIP[p.op] === q.op; }); }
  /** เหตุการณ์เกิดกับวัตถุ: ตรวจเงื่อนไขทุกกฎก่อน แล้วค่อยเริ่มทำ */
  emit(e, on, f) { this.start(this.rules.filter((c) => c.e === e && c.r.on === on && (!f || f(c)))); }
  start(l) { for (const c of l.filter((c) => !c.done && !c.run && this.test(c) && !this.spent(c))) { if (c.r.once) c.done = true; const q = PAIR[c.r.on]; if (q) for (const o of this.rules) if (o.e === c.e && o.r.on === q && o.run) { o.run.i = 1e9; o.run = null; } c.run = { c, i: 0, w: 0 }; this.runs.push(c.run); } }
  close(e, r) { const p = this.G.P.ch.p; let d = 1e9; for (const y of [0.3, 0.9, 1.45]) d = Math.min(d, boxDist(e, [p[0], p[1] + y, p[2]])); return d - 0.36 <= r + 0.04; }
  pressed(e) { const C = this.G.P.ch; if (C.ground && over(e, C.p, -0.3, 0.25, 0.16)) return true; return this.W.phys.bodies.some((b) => b.ent !== e && over(e, b.p, 0, b.r + 0.1, Math.min(...b.h) * 0.5)); }
  state(c) { const o = c.r.on; if (o === 'touch' || o === 'leave') return !c.e.gone && this.G.P.st !== 'dead' && this.close(c.e, c.r.r); if (o === 'stand' || o === 'unstand') return !c.e.gone && this.pressed(c.e); return this.cmp(c.r); }
  /** หลังย้ายผู้เล่น ไม่ให้จุดปลายทางทำงานซ้ำทันที */
  settle() { for (const c of this.rules) if (Object.hasOwn(PAIR, c.r.on)) c.in = this.state(c); }
  /** เดินขั้นตอนที่กำลังทำอยู่ */
  run(dt) { const G = this.G; let left = 500; for (const r of this.runs) { r.w -= dt; while (r.w <= 0 && r.i < r.c.r.do.length && left-- > 0) { const a = r.c.r.do[r.i++]; if (a.a === 'wait') r.w = a.n; else { this.act(r.c.e, a); if (G.won) return; } } if (r.i >= r.c.r.do.length && r.w <= 0) { r.end = true; if (r.c.run === r) r.c.run = null; } } this.runs = this.runs.filter((r) => !r.end); }
  /** ส่งสัญญาณแล้วทำทันที ใช้ตอนเลือกคำตอบในบทสนทนา ตัวเลือกถัดไปจึงเห็นของที่เพิ่งซื้อขาย */
  fire(s) { this.start(this.rules.filter((c) => c.r.on === 'signal' && c.r.sig === s)); this.run(0); }
  tick(dt) {
    const G = this.G; if (G.won) return; const go = [];
    for (const c of this.rules) { const o = c.r.on; if (Object.hasOwn(PAIR, o) || o === 'var') { const s = this.state(c); if (s !== c.in) { c.in = s; if (s === (o !== 'leave' && o !== 'unstand')) go.push(c); } } else if (o === 'timer' && !c.e.gone && (c.t -= dt) <= 0) { c.t += Math.max(0.1, c.r.n); go.push(c); } else if (o === 'gems' && !c.in && G.gems.length && G.got >= G.gems.length) { c.in = true; go.push(c); } }
    const s = this.sig; this.sig = []; if (s.length) go.push(...this.rules.filter((c) => c.r.on === 'signal' && s.includes(c.r.sig))); this.start(go);
    this.run(dt); if (G.won) return;
    // ของที่กดใช้ได้ใกล้ที่สุด
    let best = null, bd = 1e9; if (G.P.st !== 'dead') for (const c of this.rules) if (c.r.on === 'use' && !c.done && !c.run && !c.e.gone && !(c.r.do[0]?.a === 'become' && c.r.do[0].to === 'self' && c.e.char === G.P.char) && this.close(c.e, c.r.r)) { const d = boxDist(c.e, G.P.c); if (d < bd && this.test(c) && !this.spent(c)) { bd = d; best = c; } } const n = best ? null : G.talkable(), ld = best || n ? null : ladderNear(G), key = best || n || ld?.e; const lb = best ? best.r.label : n ? (G.tk ? (G.tk.T.choices.length ? (G.tk.sel >= 0 ? 'ถาม' : 'ลาก่อน') : 'ต่อไป') : 'คุยกับ' + n.name) : ld ? ld.label : null; this.ld = ld; if (key !== this.near || lb !== this.lb) { this.near = key; this.lb = lb; G.hud?.prompt(lb); }
    if (this.day) { const d = this.day; d.t += dt; const f = d.d > 0 ? Math.min(1, d.t / d.d) : 1; this.W.env.hour = (((d.a + d.k * f) % 24) + 24) % 24; if (f >= 1) this.day = null; }
  }
  use() { const n = this.near; if (this.ld) { climb(this.G, this.ld); this.near = this.ld = null; this.lb = ''; this.G.hud?.prompt(null); return true; } if (n && !n.r?.on) { this.G.talk(n); return true; } if (n) { this.emit(n.e, 'use', (c) => this.close(c.e, c.r.r)); return true; } return false; }
  fill(x) { return x.replace(/\{([^{}]{1,40})\}/g, (_, v) => String(Math.round(this.get(v.trim()) * 100) / 100)); }
  hide(e) { e.gone = e.hidden = true; this.W.detach(e); }
  show(e) { if (e.ai && (e.ai.st === 'dead' || e.gone)) this.G.wake(e); e.gone = false; e.hidden = !!e.def.zone || e.role === 'start'; e.dis = 0; if (!e.ai && !e.body && !e.col) this.W.attach(e); }
  tween(e, k, a) { const m = (e.mo ||= { p: [0, 0, 0], r: [0, 0, 0], tp: null, tr: null, on: {} }), c = m['t' + k]?.b || m[k], z = [0, 0, 0]; let b = a.d, on = true; if (a.m === 'back' || (a.m === 'toggle' && m.on[k])) { b = z; on = false; } else if (a.m === 'add') b = add(c, a.d); m.on[k] = on; m['t' + k] = { a: [...m[k]], b: [...b], t: 0, d: a.t }; }
  act(e, a) {
    const G = this.G, W = this.W, S = G.sound, P = G.P, needs = 'to' in a, t = needs ? this.ref(e, a.to) : null; if (needs && !t) return; const T = t || e;
    switch (a.a) {
      case 'move': if (!T.ai) this.tween(T, 'p', a); break; case 'rot': if (!T.ai) this.tween(T, 'r', a); break;
      case 'walk': { const q = this.ref(e, a.at); if (T.ai && q) { T.ai.goal = q === T ? null : q; T.ai.poseT = 0; } break; } case 'pose': if (T.anim) G.act(T, a.p, a.t); break; case 'act': G.perform(T, 'act:' + a.id, a.m, a.t); break; case 'seq': G.seq(T, a.x, a.m === 'loop'); break; case 'side': G.side(T, a.m); break; case 'mind': if (T.ai) { T.ai.mind = a.m; T.ai.home = [...T.ai.ch.p]; T.ai.way = null; } break; case 'become': if (T.char) { P.as = T; G.wear(T.char, T.model); G.poof(P.c); } break;
      case 'show': if (T.gone) { this.show(T); G.fx.burst(T.c, 14, { sp: 2.2, life: 0.6, s0: 0.1, s1: 0.4, c: [0.7, 0.75, 0.8], a: 0.3, kind: 1, drag: 2 }); } break; case 'hide': if (!T.gone) this.hide(T); break;
      case 'destroy': if (T.gone) break; if (T.ai && T.ai.st !== 'dead') { G.slay(T); break; } G.fx.burst(T.c, 26, { sp: 4, up: 0.6, g: 9, life: 0.7, s0: 0.12, s1: 0.03, c: T.tint.slice(0, 3).map((v) => v * 1.4 + 0.1) }); this.hide(T); break;
      case 'color': T.dab = true; T.color = a.c; T.glow = a.g; T.tint = [...hex3(a.c), a.g]; if (T.light) T.light = { ...T.light, c: a.c }; break;
      case 'light': T.dab = true; T.loff = a.m === 'toggle' ? !!T.light && !T.loff : a.m === 'off'; if (!T.light && !T.loff) T.light = { ...(T.def.light || { c: '#ffb45a', i: 14, r: 9 }) }; break;
      case 'spawn': { if (this.made >= 150 || W.ents.length > 5000) break; this.made++; const o = JSON.parse(JSON.stringify(W.entData(T))), g = Math.random() * 6.283, r = Math.sqrt(Math.random()) * a.r, c = e.cp; o.p = [c[0] + Math.cos(g) * r, c[1] + 0.05, c[2] + Math.sin(g) * r]; o.p[1] = Math.max(o.p[1], W.terrain.height(o.p[0], o.p[2]) + 0.05); delete o.hide; delete o.g; if (o.role === 'start') break; const n = W.addSet([o])[0]; if (!n) break; if (n.u) this.byU.set(n.u, n); this.link(n); if ((n.role === 'enemy' || n.role === 'npc') && n.anim) { G.foe(n); G.wake(n); } if (n.role === 'gem') { G.gems.push(n); G.hud?.gem(G); } this.show(n); this.emit(n, 'start'); break; }
      case 'give': G.gain(a.i, a.n, e.c); break; case 'take': G.bag?.take(a.i, a.n); break;
      case 'drop': { const c = e.ai ? e.ai.ch.p : topOf(e); for (let i = 0; i < a.n && this.made < 150 && W.ents.length <= 5000; i++) { this.made++; const g = Math.random() * 6.283, r = a.n > 1 ? 0.35 + Math.random() * 0.5 : 0, x = c[0] + Math.cos(g) * r, z = c[2] + Math.sin(g) * r; W.addSet([{ k: 'i_' + a.i, p: [x, Math.max(c[1] + (e.ai ? 0.25 : 0.1), W.terrain.height(x, z) + 0.25), z], s: [0.7, 0.7, 0.7] }]); } G.hud?.pack?.(G); break; }
      case 'signal': if (!this.sig.includes(a.sig)) this.sig.push(a.sig); break; case 'set': this.put(a.v, a.n); break; case 'add': this.put(a.v, clamp(this.get(a.v) + a.n, -1e9, 1e9)); break;
      case 'hud': if (a.m === 'on') this.hud.set(a.v, this.get(a.v)); else this.hud.delete(a.v); G.hud?.vars(this.hud); break; case 'say': G.hud?.say(this.fill(a.x), a.n); this.said = a.x; break; case 'sound': { const z = W.snds[a.s]; if (z) S.zz?.(z.v, G.vol(e.c)); else if (SOUNDS[a.s]) S.fx(a.s, G.vol(e.c)); break; }
      case 'hurt': G.hurt(a.n, e.cp); break; case 'heal': if (P.st !== 'dead') { P.hp = Math.min(P.max, P.hp + a.n); G.hud?.hp(P); G.fx.burst(P.c, 16, { sp: 2, up: 1, life: 0.8, s0: 0.08, s1: 0, c: [4, 1, 1.6] }); } break;
      case 'launch': if (P.st === 'dead') break; P.ch.v[1] = a.n; P.ch.ground = false; P.ch.on = null; P.ch.air = 0.2; P.jumped = false; if (P.st !== 'move') { P.st = 'move'; P.t = 0; } P.anim.play(P.mv.jump, { loop: false, speed: 2, fade: 0.06, force: true }); G.dust(P.ch.p, 8); break;
      case 'tele': if (P.st !== 'dead') { const p = topOf(T); G.warp([p[0], p[1] + 0.06, p[2]]); this.settle(); } break; case 'check': { const p = topOf(T); G.home = [p[0], p[1] + 0.05, p[2]]; G.sv = true; G.svT = 0; break; }
      case 'fx': W.vfx.shot(a.id, T.ai ? T.ai.ch.p : topOf(T), { yaw: T.ai ? T.ai.yaw : (T.rot[1] * Math.PI) / 180, s: a.s, hue: a.h }); break; case 'fxset': if (T.def.fx) W.vfx[a.m === 'on' ? 'fire' : 'halt'](T); break;
      case 'strike': G.strikeAt(a.id, T.ai ? T.ai.ch.p : topOf(T), { dmg: a.n, scale: a.s, who: a.m, yaw: T.ai?.yaw || 0 }); break; case 'gust': W.gale.gust(a.n, a.d, G.P.ch.p); G.sound.fx('swing', 0.6); break; case 'shake': G.shake = Math.max(G.shake, a.n); break; case 'hour': { const h = W.env.hour; let k = a.h - h; if (k < -12) k += 24; else if (k > 12) k -= 24; this.day = { a: h, k, t: 0, d: a.t }; break; } case 'win': G.finish(true, a.x); break; case 'lose': G.finish(false, a.x);
    }
  }
}
