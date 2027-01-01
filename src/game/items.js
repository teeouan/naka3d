// ไอเทมและกระเป๋าของผู้เล่น · ไม่แตะ WebGL หรือหน้าเว็บ
// ไอคอน 32x32 หนึ่งไฟล์ (assets/items.bin) ใช้ทั้งเป็นภาพในกระเป๋าและปั้นเป็นของ 3 มิติที่วางในฉาก
import { boundsOf } from '../engine/gltf.js';
import { BVH } from '../engine/physics.js';
export const PX = 32;
export const KINDS = { eat: 'กินและดื่ม', key: 'กุญแจและของมีค่า', gear: 'อาวุธและเครื่องแต่งตัว', magic: 'เวทและของใช้', raw: 'วัตถุดิบ' };
/** รหัส: [ชื่อ, หมวด, ผลเมื่อใช้] · ลำดับตรงกับช่องในไฟล์ไอคอน เพิ่มของใหม่ให้ต่อท้าย
 *  ผล: hp ฟื้นหัวใจ · max หัวใจสูงสุด · zip วิ่งเร็ว (วิ) · safe อมตะ (วิ) · r, l อาวุธที่ถือ · fx สกิล · boom แรงระเบิด · bad เสียหัวใจ · lit ถือแล้วสว่าง · fast สวมแล้ววิ่งเร็ว */
export const ITEMS = {
  potion: ['ยาฟื้นพลัง', 'eat', { hp: 3 }], elixir: ['ยาเร่งฝีเท้า', 'eat', { zip: 12 }], poison: ['ยาพิษ', 'eat', { bad: 1 }], apple: ['แอปเปิล', 'eat', { hp: 1 }], bread: ['ขนมปัง', 'eat', { hp: 1 }], meat: ['น่องย่าง', 'eat', { hp: 2 }], cheese: ['ชีส', 'eat', { hp: 1 }], fish: ['ปลา', 'eat', { hp: 2 }], mushroom: ['เห็ดแดง', 'eat', { zip: 6 }],
  herb: ['สมุนไพร', 'eat', { hp: 1 }], goldkey: ['กุญแจทอง', 'key'], silverkey: ['กุญแจเงิน', 'key'], coin: ['เหรียญ', 'key'], coins: ['กองเหรียญ', 'key'], bluegem: ['พลอยน้ำเงิน', 'key'], redgem: ['พลอยแดง', 'key'], greengem: ['พลอยเขียว', 'key'], pearl: ['ไข่มุก', 'key'],
  box: ['กล่องสมบัติ', 'key'], purse: ['ถุงเงิน', 'key'], sword: ['ดาบ', 'gear', { r: 'sword' }], greataxe: ['ขวานสองคม', 'gear', { r: 'greataxe' }], axe: ['ขวาน', 'gear', { r: 'axe' }], hammer: ['ค้อนศึก', 'gear', { r: 'hammer' }], spear: ['หอก', 'gear', { r: 'spear' }], dagger: ['มีดสั้น', 'gear', { r: 'knife' }], crossbow: ['หน้าไม้', 'gear', { r: 'bow2' }],
  staff: ['คทาเวท', 'gear', { r: 'staff' }], wand: ['ไม้กายสิทธิ์', 'gear', { r: 'wand' }], shield: ['โล่', 'gear', { l: 'badge' }], helmet: ['หมวกเหล็ก', 'gear', { hat: 'helm' }], boots: ['รองเท้าบูต', 'gear', { fast: 1 }], ring: ['แหวนมรกต', 'key'], amulet: ['สร้อยทับทิม', 'key'], book: ['หนังสือเวท', 'magic', { fx: 'blaze', dmg: 6 }], scroll: ['ม้วนคาถา', 'magic', { fx: 'storm', dmg: 6 }],
  map: ['แผนที่', 'magic'], rune: ['หินรูน', 'magic', { fx: 'frost', dmg: 5 }], letter: ['จดหมาย', 'magic'], bomb: ['ระเบิด', 'magic', { boom: 4 }], torch: ['คบเพลิง', 'magic', { lit: 1 }], lantern: ['ตะเกียง', 'magic', { lit: 1 }], mug: ['แก้วเบียร์', 'eat', { hp: 1 }], pickaxe: ['อีเต้อ', 'raw'], wood: ['ท่อนไม้', 'raw'],
  stone: ['หิน', 'raw'], ore: ['แร่ทอง', 'raw'], ingot: ['ทองแท่ง', 'raw'], crystal: ['คริสตัล', 'raw'], bone: ['กระดูก', 'raw'], feather: ['ขนนก', 'raw'], flower: ['ดอกไม้', 'raw'], heart: ['หัวใจแกร่ง', 'magic', { max: 1 }], star: ['ดาวอมตะ', 'magic', { safe: 8 }],
};
export const IKEYS = Object.keys(ITEMS), isItem = (k) => Object.hasOwn(ITEMS, k ?? ''), nameOf = (k) => ITEMS[k]?.[0] || '';
const BYNAME = new Map(IKEYS.map((k) => [ITEMS[k][0], k]));
/** ชื่อตัวแปรที่อ่านจำนวนของในกระเป๋า ใช้ในบทพูดและเงื่อนไข เช่น {ของ:เหรียญ >= 5} */
export const itemVar = (v) => (v.startsWith('ของ:') ? BYNAME.get(v.slice(4).trim()) || null : null);
/** ใช้แล้วหมดไปไหม · อาวุธใช้แล้วยังอยู่ */
export const spends = (k) => { const f = ITEMS[k]?.[2]; return !!f && !f.r && !f.l && !f.hat && !f.lit && !f.fast; };
/** บอกผลของไอเทมเป็นคำ */
export function tell(k) {
  const f = ITEMS[k]?.[2]; if (!f) return 'ของสะสมหรือของใช้ในเรื่อง'; if (f.hp) return `ฟื้นหัวใจ ${f.hp} ดวง`; if (f.max) return 'เพิ่มหัวใจสูงสุด 1 ดวง'; if (f.zip) return `วิ่งเร็วขึ้น ${f.zip} วินาที`; if (f.safe) return `ไม่เจ็บ ${f.safe} วินาที`; if (f.bad) return 'กินแล้วเสียหัวใจ 1 ดวง'; if (f.boom) return 'ขว้างไปข้างหน้าแล้วระเบิด'; if (f.fx) return 'ร่ายใส่ศัตรูที่อยู่ข้างหน้า'; if (f.lit) return 'จุดให้แสงรอบตัว ใช้ซ้ำเพื่อดับ'; if (f.fast) return 'สวมแล้ววิ่งเร็วขึ้น'; return f.l ? 'ถือมือซ้าย กันการโจมตีได้' : f.hat ? 'สวมบนหัว' : 'ถือแทนอาวุธเดิม ใช้ซ้ำเพื่อเก็บ';
}

// ---------- กระเป๋า ----------
export const STACK = 999;
export class Bag {
  constructor(on) { this.m = new Map(); this.on = on; }
  count(k) { return this.m.get(k) || 0; }
  /** คืนจำนวนที่ใส่ได้จริง */
  add(k, n = 1) { if (!isItem(k)) return 0; n = Math.max(0, Math.round(n)); const a = this.count(k), b = Math.min(STACK, a + n); if (b > a) { this.m.set(k, b); this.on?.(k, b - a); } return b - a; }
  take(k, n = 1) { n = Math.max(0, Math.round(n)); const a = this.count(k), d = Math.min(a, n); if (d) { if (d === a) this.m.delete(k); else this.m.set(k, a - d); this.on?.(k, -d); } return d; }
  get total() { let n = 0; for (const v of this.m.values()) n += v; return n; }
  list() { return [...this.m]; }
}

// ---------- ไฟล์ไอคอน ----------
/** พิกเซล RGBA ของแผ่น → [จำนวนสี, สี rgb..., (ยาว, สี)...] สี 0 = โปร่ง */
export function packIcons(rgba, w, n) {
  const pal = new Map(), run = []; let len = 0, was = -1; const end = () => { if (len) run.push(len, was); len = 0; };
  for (let i = 0; i < n; i++) for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { const o = (((i / 9 | 0) * PX + y) * w + i % 9 * PX + x) * 4, c = rgba[o + 3] < 128 ? -1 : rgba[o] << 16 | rgba[o + 1] << 8 | rgba[o + 2]; if (c >= 0 && !pal.has(c)) pal.set(c, pal.size + 1); const v = c < 0 ? 0 : pal.get(c); if (v !== was || len === 255) { end(); was = v; } len++; } end();
  if (pal.size > 255) throw new Error('สีเกิน 255'); return Uint8Array.from([pal.size, ...[...pal.keys()].flatMap((c) => [c >> 16, c >> 8 & 255, c & 255]), ...run]);
}
/** → { pal: [[r,g,b]...], px: Uint8Array } · px เรียงทีละไอเทม */
export function readIcons(buf) { const b = new Uint8Array(buf), m = b[0], pal = [null], px = new Uint8Array(IKEYS.length * PX * PX); for (let i = 0; i < m; i++) pal.push([b[1 + i * 3], b[2 + i * 3], b[3 + i * 3]]); let o = 0; for (let i = 1 + m * 3; i + 1 < b.length; i += 2) { px.fill(b[i + 1], o, o + b[i]); o += b[i]; } if (o !== px.length) throw new Error('ไฟล์ไอคอนไอเทมไม่ครบ'); return { pal, px }; }

/** ปั้นไอคอนเป็นแผ่นพิกเซลหนา ๆ สูงราว 0.8 เมตร ก้นอยู่ที่ 0 · รวมพิกเซลสีเดียวกันในแถวเป็นหน้าเดียว */
export function itemModel({ pal, px }, at, size = 0.8) {
  const O = at * PX * PX, g = (x, y) => (x < 0 || y < 0 || x >= PX || y >= PX ? 0 : px[O + y * PX + x]), pos = [], nrm = [], col = [], idx = [], lin = pal.map((c) => c && c.map((v) => Math.pow(v / 255, 2.2)));
  let x0 = PX, x1 = 0, y0 = PX, y1 = 0; for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) if (g(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  const s = size / Math.max(x1 - x0, y1 - y0), cx = (x0 + x1) / 2, X = (x) => (x - cx) * s, Y = (y) => (y1 - y) * s, D = s * 1.5;
  const face = (q, n, c) => { const b = pos.length / 3; for (const v of q) { pos.push(...v); nrm.push(...n); col.push(...lin[c], 1); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX;) { const c = g(x, y); let e = x + 1; if (c) { while (g(e, y) === c) e++; const a = X(x), b = X(e), t = Y(y), u = Y(y + 1); face([[a, u, D], [b, u, D], [b, t, D], [a, t, D]], [0, 0, 1], c); face([[b, u, -D], [a, u, -D], [a, t, -D], [b, t, -D]], [0, 0, -1], c); if (!g(x - 1, y)) face([[a, u, -D], [a, u, D], [a, t, D], [a, t, -D]], [-1, 0, 0], c); if (!g(e, y)) face([[b, u, D], [b, u, -D], [b, t, -D], [b, t, D]], [1, 0, 0], c); } x = e; }
  for (const [dy, n] of [[-1, 1], [1, -1]]) for (let y = 0; y < PX; y++) for (let x = 0; x < PX;) { const c = g(x, y), ok = (i) => g(i, y) === c && !g(i, y + dy); let e = x + 1; if (c && ok(x)) { while (e < PX && ok(e)) e++; const a = X(x), b = X(e), h = n > 0 ? Y(y) : Y(y + 1); face(n > 0 ? [[a, h, D], [b, h, D], [b, h, -D], [a, h, -D]] : [[a, h, -D], [b, h, -D], [b, h, D], [a, h, D]], [0, n, 0], c); } x = e; }
  const P = new Float32Array(pos), n = P.length / 3, mat = { name: 'พิกเซล', base: [1, 1, 1, 1], metal: 0, rough: 0.55, map: null, mr: null, nm: null, nmScale: 1, em: [0, 0, 0], emMap: null, cut: 0, blend: false, two: false, gl: null };
  return { geo: { pos: P, nrm: new Float32Array(nrm), uv: new Float32Array(n * 2), jo: null, we: null, col: new Float32Array(col), idx: Uint32Array.from(idx), parts: [{ mat, start: 0, count: idx.length }] }, bounds: boundsOf(P), skin: null, clips: {} };
}

/** ลงทะเบียนของในคลัง รหัส i_<ไอเทม> · โมเดลปั้นเมื่อใช้ครั้งแรก เปิดเกมจึงไม่ช้าลง */
export function loadItems(W, R, buf) {
  const I = (W.items = readIcons(buf));
  IKEYS.forEach((k, i) => { let m = null; const key = 'i_' + k, model = () => { if (!m) { m = itemModel(I, i); m.bvh = new BVH(m.geo.pos, m.geo.idx); R?.upload(m); } return m; }, d = { key, label: ITEMS[k][0], group: 'item', item: k, role: 'item', col: 'box', tint: '#ffffff', metal: 0, rough: 0.55, spin: 50, bob: 0.07 }; for (const [n, f] of [['model', model], ['cbvh', () => model().bvh], ['cb', () => model().bounds]]) Object.defineProperty(d, n, { enumerable: true, get: f }); W.defs.set(key, d); });
}
