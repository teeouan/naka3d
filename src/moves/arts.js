// ท่าต่อสู้ของอาชีพใน ARPG: ตัดช่วงจากคอมโบใน src/show มาเป็นท่าสั้นรายสกิล · ไม่แตะ WebGL
// tools/moves.mjs อบเป็น web/assets/moves.bin ตอน build · หน้าเว็บอ่านแค่ชื่อท่ากับจังหวะ
/** จังหวะโดนในคลิป (สัดส่วนเวลา) ปกติ 0.42 ของเวลาท่า กระโดดโดนตอนถึงพื้น 0.5/0.62 */
export const HIT = 0.42, LAND = 0.5 / 0.62;
/** ระยะจากท้ายด้ามถึงจุดที่มือขวาจับ (เมตร) */
export const GRIP = { sword: 0.2, axe: 0.56, hammer: 0.5, spear: 0.8, bow: 0.75, axesh: 0.16, hamsh: 0.16, swordsh: 0.2, fist: 0 };
/** ท่ารายสกิลใน src/moves/forms/ : F ปกติ · FL กระโดด · LO กดค้างวนซ้ำ */
const F = { form: 1, h: HIT }, FL = { form: 1, h: LAND }, LO = { form: 1, loop: 1 }, ID = { form: 1, loop: 1, dur: 2.6 }, CA = { form: 1, hold: 1 }, K = (dur, h = HIT, o) => ({ form: 1, h, dur, ...o });
/** [ชุดคอมโบ, เริ่ม, โดน, จบ, จังหวะโดนในคลิป] · hold = ท่าค้างเฟรมเดียว · idle = วนไปกลับระหว่างสองเวลา · carry = ท่อนบนตอนวิ่ง */
export const ARTS = {
  sword: {
    idle: { idle: ['sword', 0, 0.5] }, carry: { hold: ['sword2', 0] }, hit: [F, F, F, F],
    cleave: F, smite: F, stab: F, perfect: F, leap: FL, slam: F, quake: F, bell: F, cry: F, whirl: LO, iai: F, wave: F, needle: F,
  },
  axe: {
    idle: { idle: ['axe', 0, 0.5] }, carry: { hold: ['axe', 0] }, hit: [F, F, F, F],
    cleave: F, smite: F, stab: F, perfect: F, leap: FL, slam: F, quake: F, bell: F, cry: F, whirl: LO, hurl: F, hook: F, charge: F,
  },
  hammer: {
    idle: { idle: ['hammer', 0, 0.5] }, carry: { hold: ['hammer', 0] }, hit: [F, F, F, F],
    cleave: F, smite: F, stab: F, perfect: F, leap: FL, slam: F, quake: F, bell: F, cry: F, whirl: LO, uplift: F, aftershock: F, ram: F,
  },
  spear: {
    idle: { idle: ['spear', 0, 0.5] }, carry: { hold: ['spear', 0] }, hit: [F, F, F, F],
    cleave: F, smite: F, stab: F, perfect: F, leap: FL, slam: F, quake: F, bell: F, cry: F, whirl: LO, javelin: F, lunge: F, vault: F,
  },
  bow: {
    idle: { idle: ['bow', 0, 0.5] }, carry: { hold: ['bow', 0] }, hit: [F, F, F],
    multi: F, pierce: F, snipe: F, rain: F, backshot: F, volley: F, blastarrow: F,
  },
  // มือเปล่า · brake ใช้ตอนหยุดวิ่งเร็ว
  fist: { cross: K(0.62), high: K(0.8), flip: K(1.0, 0.4), drop: K(1.0, 0.54, { slam: 1 }), brake: K(0.8), brace: CA, ward: CA, bear: CA, blown: CA, lift: K(0.8), press: K(0.8), fling: K(0.6), heave: K(1.3), burst: K(0.9), rush: K(0.6) },
  // มือเดียวคู่โล่ · swordsh มีเฉพาะท่าที่ชุดดาบใช้สองมือ (SHIELD บอกว่าแทนท่าไหน)
  swordsh: { cut1: F, cut3: F, cut4: F, perfect: F, leap: FL, slam: F, bell: F, smite: F, stab: F, needle: F, iai: F },
  axesh: { idle: ID, carry: CA, hit: [F, F, F, F], cleave: F, smite: F, stab: F, perfect: F, leap: FL, slam: F, quake: F, bell: F, cry: F, whirl: LO, hurl: F, hook: F, charge: F },
  hamsh: { idle: ID, carry: CA, hit: [F, F, F, F], cleave: F, smite: F, stab: F, perfect: F, leap: FL, slam: F, quake: F, bell: F, cry: F, whirl: LO, uplift: F, aftershock: F, ram: F },
};
export const SHIELD = { 'sword.hit0': 'swordsh.cut1', 'sword.hit2': 'swordsh.cut3', 'sword.hit3': 'swordsh.cut4', 'sword.perfect': 'swordsh.perfect', 'sword.leap': 'swordsh.leap', 'sword.slam': 'swordsh.slam', 'sword.bell': 'swordsh.bell', 'sword.smite': 'swordsh.smite', 'sword.stab': 'swordsh.stab', 'sword.needle': 'swordsh.needle', 'sword.iai': 'swordsh.iai' };
/** ชิ้นในมือ → ชุดท่า · ขวาน/ค้อนที่ถือคู่กับของมือซ้ายใช้ชุดมือเดียว เพราะมือซ้ายไม่ว่างจับด้าม */
export const artOf = (hand, off) => ({ sword: 'sword', big: 'sword', axe: off ? 'axesh' : 'axe', greataxe: 'axe', hammer: off ? 'hamsh' : 'hammer', spear: 'spear', bow1: 'bow', bow2: 'bow' }[hand] || null);
/** แนวอาวุธ ณ เวลา t ของคลิป (พิกัดตัวละคร): [ท้ายด้าม, ทิศด้าม] โค้งเนียนผ่านทุกเฟรม */
export function lineAt(c, t) { const T = c.t, W = c.w, n = T.length; let i = 0, j = n - 1; while (j - i > 1) { const m = (i + j) >> 1; if (T[m] <= t) i = m; else j = m; } const k = Math.min(1, Math.max(0, (t - T[i]) / (T[j] - T[i] || 1))), a = Math.max(0, i - 1) * 6, b = i * 6, d = j * 6, e = Math.min(n - 1, j + 1) * 6, o = [0, 0, 0, 0, 0, 0]; for (let q = 0; q < 6; q++) { const p0 = W[a + q], p1 = W[b + q], p2 = W[d + q], p3 = W[e + q]; o[q] = p1 + 0.5 * k * (p2 - p0 + k * (2 * p0 - 5 * p1 + 4 * p2 - p3 + k * (3 * (p1 - p2) + p3 - p0))); } const l = Math.hypot(o[3], o[4], o[5]) || 1; return [[o[0], o[1], o[2]], [o[3] / l, o[4] / l, o[5] / l]]; }
/** ค่าน้าวสาย 0..1 ณ เวลา t */
export function drawAt(c, t) { const T = c.t, D = c.dr; if (!D) return 0; if (T.length < 2) return D[0]; let i = 0; while (i < T.length - 2 && T[i + 1] <= t) i++; const k = Math.min(1, Math.max(0, (t - T[i]) / (T[i + 1] - T[i] || 1))); return D[i] + (D[i + 1] - D[i]) * k; }
/** ชื่อคลิปทั้งหมดของชุดหนึ่ง: [ชื่อ, นิยาม] */
/** ช่วงข้อมูลทั้งหมดในไฟล์ท่าตามลำดับที่บีบ: [ตำแหน่ง, จำนวนเฟรม, จำนวนแกน] */
export function runsOf(j) { const o = []; for (const x of ['m', 'f']) for (const c of Object.values(j[x])) { for (const [, p, n, at] of c.ch) o.push([at, n, p === 'r' ? 4 : 3]); if (c.w != null) o.push([c.w, c.t.length, 6]); } return o; }
/** คลายส่วนต่างซ้อน + แยกไบต์ กลับเป็นค่าเดิมทุกตัว */
function unpack(j, B) { const N = B.length / 2, V = new Int16Array(N); let k = 0; for (const [at, n, d] of runsOf(j)) for (let e = 0; e < d; e++) for (let i = 0, p = 0, q = 0; i < n; i++) { const z = B[k] | (B[k++ + N] << 8), v = ((i > 1 ? 2 * p - q : p) + ((z >>> 1) ^ -(z & 1))) << 16 >> 16; V[at + i * d + e] = v; q = p; p = v; } return V; }
/** ไฟล์ moves.bin → { m: ท่าร่างชาย, f: ท่าร่างหญิง } รูปแบบเดียวกับท่าใน .kit */
export function readArts(buf) {
  const dv = new DataView(buf); if (buf.byteLength < 12 || dv.getUint32(0, false) !== 0x4e4b4d56) throw new Error('ไฟล์ท่าต่อสู้เสีย'); const n = dv.getUint32(4, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), V = j.pk ? unpack(j, new Uint8Array(buf, 8 + n)) : new Int16Array(buf, 8 + n), o = {};
  for (const x of ['m', 'f']) { o[x] = {}; for (const [k, c] of Object.entries(j[x])) { const T = Float32Array.from(c.t), one = Float32Array.of(0); o[x][k] = { dur: c.dur, art: 1, dr: c.dr || null, w: c.w == null ? null : Float32Array.from(V.subarray(c.w, c.w + T.length * 6), (v) => v / 4000), t: T, ch: c.ch.map(([node, p, cnt, at]) => { const s = p === 'r' ? 4 : 3, f = p === 'r' ? 32767 : 8000; return { node, path: p === 'r' ? 'rotation' : 'translation', times: cnt === 1 ? one : T, vals: Float32Array.from(V.subarray(at, at + cnt * s), (v) => v / f), step: false }; }) }; } }
  return o;
}
export function clipsOf(k) { const o = []; for (const [s, d] of Object.entries(ARTS[k])) if (s === 'hit') d.forEach((q, i) => o.push([`${k}.hit${i}`, q])); else o.push([`${k}.${s}`, d]); return o; }
