// ฉากตัวอย่าง "ตลาดเก่า": กระเป๋า ซื้อขาย แลกของ กุญแจ และของที่ศัตรูทำตก ทำด้วยบล็อกคำสั่งกับบทพูดล้วน ๆ
import { Terrain } from '../engine/terrain.js';
import { PRESETS } from './cast.js';
import { SETS } from './mech.js';
import { fbm, smooth, lerp, rng, clamp } from '../engine/math.js';
const give = (i, n = 1) => ({ a: 'give', i, n }), take = (i, n = 1) => ({ a: 'take', i, n }), has = (i, n = 1, op = '>=') => ({ c: 'has', i, op, n }), snd = (s) => ({ a: 'sound', s });
/** ร้านค้าหนึ่งรายการ: สัญญาณจากบทพูด → จ่ายแล้วได้ของ */
const deal = (sig, pay, n, get, m = 1) => ({ on: 'signal', sig, if: [has(pay, n)], do: [take(pay, n), give(get, m)] });
export const TALK = {
  yai: `สร้อยทับทิมของยายหล่นอยู่ในลานร้างหลังกำแพง
{ของ:สร้อยทับทิม >= 1} นั่นสร้อยของยายใช่ไหม
{ของ:สร้อยทับทิม < 1} ? ยายมีกุญแจประตูไหม -> ขอกุญแจ
เอาไปสิ เปิดแล้วระวังตัวด้วย ข้างในมีโครงกระดูก
{ของ:สร้อยทับทิม >= 1} ? คืนสร้อยให้ยาย -> คืนสร้อย
ขอบใจมากนะ`,
  ya: `ยาดีทั้งนั้น ตอนนี้เจ้ามี {ของ:เหรียญ} เหรียญ
{ของ:เหรียญ >= 3} ? ยาฟื้นพลัง 3 เหรียญ -> ซื้อยา
ดื่มตอนเจ็บนะ
{ของ:เหรียญ >= 3} ? ยาเร่งฝีเท้า 3 เหรียญ -> ซื้อยาเร่ง
วิ่งให้ทันล่ะ
{ของ:เหรียญ >= 4} ? ระเบิด 4 เหรียญ -> ซื้อระเบิด
อย่าขว้างใกล้ร้านข้า
{ของ:เหรียญ < 3} ? เงินไม่พอ หาเหรียญได้ที่ไหน
เก็บตามทางก็มี ในลานร้างมีมากกว่า`,
  chang: `ข้าตีขวานให้ได้ ถ้ามีแร่ทองสองก้อน ตอนนี้เจ้ามี {ของ:แร่ทอง}
{ของ:แร่ทอง >= 2} ? แลกแร่ทองเป็นขวานสองคม -> แลกขวาน
หนักหน่อย แต่ทีเดียวจอด
{ของ:แร่ทอง < 2} ? แร่ทองหาได้ที่ไหน
ข้างหินก้อนใหญ่สองฝั่งตลาด ลองเดินดู`,
};
export function marketScene() {
  const T = new Terrain(200, 161), E = [], r = rng(63), hyp = Math.hypot;
  for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) { const x = i * T.cell - 100, z = k * T.cell - 100, d = hyp(x, z * 0.85), o = k * T.res + i, h = 3 + smooth(34, 66, d) * (fbm(x * 0.022 + 3, z * 0.022 + 8, 4) - 0.35) * 20; T.h[o] = lerp(h, -5, smooth(80, 97, hyp(x, z))); const n = fbm(x * 0.22, z * 0.22, 2) - 0.5; T.paint[o * 4] = 255 * clamp(Math.max(smooth(3.2, 1.8, Math.abs(x) + n * 1.6) * smooth(-9, -7, z) * smooth(34, 28, z), smooth(9.5, 7.5, hyp(x, z - 8) + n * 2), Math.abs(x) < 11 && z < -9 && z > -25 ? 0.75 : 0) * 0.95); } T.touch();
  const at = (k, x, z, ry = 0, o = {}) => { const e = { k, p: [x, T.height(x, z) + (o.dy || 0), z], rot: [0, ry, 0], ...o }; delete e.dy; E.push(e); return e; }, it = (k, x, z, o = {}) => at('i_' + k, x, z, 0, { dy: 0.3, s: [0.8, 0.8, 0.8], ...o }), who = (k, x, z, ry, o = {}) => { const [name, role, c, hp] = PRESETS[k]; return at('char', x, z, ry, { name, role, hp, ...o, char: { ...c, ...o.char } }); };
  let gn = 0; const set = (key, x, z, ry = 0) => { const g = 'g' + ++gn, l = JSON.parse(JSON.stringify(SETS[key][2])), id = (u) => g + u, c = Math.cos(ry * Math.PI / 180), s = Math.sin(ry * Math.PI / 180); for (const o of l) { if (o.u) o.u = id(o.u); o.g = g; const [a, b, q] = o.p; o.p = [x + a * c + q * s, T.height(x, z) + b, z - a * s + q * c]; const e = o.rot || [0, 0, 0]; o.rot = [e[0], e[1] + ry, e[2]]; for (const w of o.script || []) for (const a2 of w.do) if (a2.to && a2.to !== 'self') a2.to = id(a2.to); } E.push(...l); return l; };
  at('start', 0, 25, 180, { hp: 8, char: { ...PRESETS.knight[2], hat: '' } });
  set('m_save', -3.2, 20.5);
  // ตลาด: ร้านสองฝั่งลาน
  at('building_market_blue', -12, 10, 90); at('building_blacksmith_blue', 12.5, 9, 270); at('building_home_A_blue', -11, 22, 120); at('building_tavern_blue', 12.5, 21, 235); at('building_well_blue', 0, 8);
  who('mung', -6.4, 9, 90, { name: 'หมอยา', char: { ai: 'stand', talk: TALK.ya }, script: [deal('ซื้อยา', 'coin', 3, 'potion'), deal('ซื้อยาเร่ง', 'coin', 3, 'elixir'), deal('ซื้อระเบิด', 'coin', 4, 'bomb')] });
  who('singh', 7, 8.6, 270, { name: 'ช่างตีเหล็ก', char: { ai: 'stand', talk: TALK.chang }, script: [deal('แลกขวาน', 'ore', 2, 'greataxe')] });
  who('yaibua', 2.6, 17, 200, { name: 'ยายบัว', char: { ai: 'stand', talk: TALK.yai }, script: [{ on: 'signal', sig: 'ขอกุญแจ', if: [has('goldkey', 1, '<')], once: true, do: [give('goldkey')] }, { on: 'signal', sig: 'คืนสร้อย', if: [has('amulet')], do: [take('amulet'), { a: 'win', x: 'ยายได้สร้อยคืนแล้ว' }] }] });
  at('table_long', -8.4, 5.4, 0); it('apple', -4.6, 13.4); it('bread', 4.8, 13); it('herb', -9.4, 15.6); for (const [x, z] of [[0, 21], [-3.6, 18.6], [5.4, 4], [-5.2, 3], [0, 2.6], [8.6, 14.6]]) it('coin', x, z);
  at('rock_single_E', -19, 2, 40); at('rock_single_E', 20, 0.5, 200); it('ore', -15.9, 2.6, { light: { c: '#ffc860', i: 4, r: 4 } }); it('ore', 16.9, 1.6, { light: { c: '#ffc860', i: 4, r: 4 } }); it('torch', 2.9, -5.4);
  for (const [x, z] of [[4.2, 12], [-4.2, 12], [4.2, -3], [-4.2, -3], [3.2, 22], [-3.2, 22]]) at('post_lantern', x, z, r() * 360); for (const [k, x, z] of [['barrel_large', -7.8, 13.4], ['box_large', 8.2, 5.2], ['crates_stacked', -9.2, 2.6], ['barrel_large', 9.6, 13.2]]) at(k, x, z, r() * 360); at('wheelbarrow', 6.4, 15.6, 40);
  // ลานร้าง: ประตูล็อก กำแพงล้อม โครงกระดูกทำของตก
  const wall = (x, z, ry, k = 'wall') => at(k, x, z, ry); for (let i = -4; i <= 4; i++) { if (i) wall(i * 3, -8, 0); wall(i * 3, -26, 0); } for (let z = -9.5; z > -26; z -= 3) { wall(-13.5, z, 90); wall(13.5, z, 90); }
  for (const o of set('m_keydoor', 0, -8)) if (o.k === 'i_goldkey') E.splice(E.indexOf(o), 1);
  const drop = (i, n = 1) => ({ on: 'dead', do: [{ a: 'drop', i, n }] }); for (const [k, x, z, l] of [['sk_min', -5, -13, [drop('coin', 2)]], ['sk_min', 5.5, -13.5, [drop('coin', 2)]], ['sk_rogue', -7.5, -20, [drop('coin', 2), drop('bread')]], ['sk_mage', 7.5, -20, [drop('coin', 3), drop('scroll')]]]) who(k, x, z, 0, { script: l });
  who('sk_guard', 0, -21.5, 0, { name: 'โครงกระดูกเฝ้าลาน', hp: 14, s: [1.45, 1.45, 1.45], script: [drop('amulet'), drop('coin', 5)] }); set('m_loot', -10.4, -23.6, 40); it('heart', 10.6, -23.4, { light: { c: '#ff5f86', i: 5, r: 5 } }); for (const [x, z] of [[-9, -12], [9, -12], [-3.4, -24], [3.4, -24]]) at('gravestone', x, z, r() * 40 - 20); for (const [x, z] of [[-12.6, -14], [12.6, -14], [-12.6, -21], [12.6, -21]]) at('torch_lit', x, z, 0, { dy: 1.7 }); it('poison', 11, -10.4);
  at('zone', 0, 24, 0, { name: 'คำแนะนำ', script: [{ on: 'start', do: [{ a: 'wait', n: 0.6 }, { a: 'say', x: 'เดินชนของเพื่อเก็บ แล้วไปคุยกับยายบัวข้างทาง', n: 6 }] }, { on: 'var', v: 'ของ:สร้อยทับทิม', op: '>=', n: 1, once: true, do: [{ a: 'say', x: 'ได้สร้อยแล้ว กลับไปหายายบัว', n: 5 }] }] });
  const taken = []; let n = 0; for (let i = 0; i < 2400 && n < 85; i++) { const x = r() * 156 - 78, z = r() * 156 - 78, q = r(), R = hyp(x, z); if (R > 77 || (Math.abs(x) < 22 && z > -33 && z < 31) || (Math.abs(x) < 5 && z > 0) || T.height(x, z) < 1.5 || T.normal(x, z)[1] < 0.84) continue; const k = q < 0.3 ? 'wc_bush' : q < 0.62 ? 'wc_oak' : q < 0.84 ? 'wc_tall' : 'wc_gold', w = k === 'wc_bush' ? 1 : 2.8; if (taken.some((t) => hyp(x - t[0], z - t[1]) < t[2] + w)) continue; const s = 0.9 + r() * 0.6; at(k, x, z, r() * 360, { dy: -0.05, s: [s, s, s] }); taken.push([x, z, w]); n++; }
  return { naka: 1, name: 'ตลาดเก่า', env: { hour: 16.6, clouds: 0.5, fog: 0.9, wind: 1, exposure: 1.05, cycle: 0, paint: 0.6 }, ents: E.map((e) => JSON.parse(JSON.stringify(e))), terrain: T.save() };
}
