// ของใช้ หิน และรูปปั้นสมจริงจาก Poly Haven (CC0) อบด้วย tools/haven.mjs · ไฟล์ละชิ้น โหลดเฉพาะที่ฉากใช้
import { parseGLB, buildModels } from '../engine/gltf.js';
import { mergeLods } from './flora.js';
/** ชื่อในคลัง: n ป้าย · by ผู้สร้าง · src ชื่อที่ Poly Haven · s ขยาย · tri สามเหลี่ยมระยะใกล้ · only/no เลือกชิ้นส่วน · o ค่าเสริมของคลัง */
const fire = (at, i = 10, r = 7) => ({ light: { c: '#ffb052', i, r }, lightAt: at, flicker: 1 }), small = { col: 'none', role: 'deco' }, roll = (mass) => ({ role: 'body', mass });
export const HAVEN = {
  ph_chest: { n: 'หีบสมบัติโบราณ', by: 'Rico Cilliers', src: 'treasure_chest', tri: 7000 },
  ph_bucket: { n: 'ถังน้ำไม้', by: 'James Ray Cock', src: 'wooden_bucket_01', o: roll(4) }, ph_tub: { n: 'อ่างไม้', by: 'James Ray Cock', src: 'wooden_bucket_02', o: roll(8) },
  ph_crate: { n: 'ลังไม้มีฝา', by: 'James Ray Cock, Jurita Burger', src: 'wooden_crate_02', o: { ...roll(18), shape: 'box' } },
  ph_barrel: { n: 'ถังไวน์', by: 'James Ray Cock', src: 'wine_barrel_01', o: roll(30) },
  ph_lantern: { n: 'ตะเกียงไม้', by: 'James Ray Cock', src: 'wooden_lantern_01', s: 1.1, o: fire([0, 0.25, 0]) }, ph_diya: { n: 'ตะเกียงทองเหลืองแขวน', by: 'Bhargav Kubal', src: 'brass_diya_lantern', s: 1.8, no: 'chain', o: { ...small, ...fire([0, 0.3, 0], 8, 6) } },
  ph_oillamp: { n: 'ตะเกียงน้ำมัน', by: 'Monsta3D', src: 'vintage_oil_lamp', no: 'glass|flame', o: fire([0, 0.5, 0], 8, 6) }, ph_chandelier: { n: 'โคมแขวนจีน', by: 'Kirill Sannikov', src: 'chinese_chandelier', o: { ...small, ...fire([0, 0.4, 0], 14, 9) } },
  ph_basket: { n: 'ตะกร้าหวาย', by: 'Kuutti Siitonen', src: 'wicker_basket_01', o: small }, ph_pot: { n: 'กระถางดินเผา', by: 'Amal Kumar', src: 'planter_pot_clay', s: 1.3, two: 1, o: roll(3) },
  ph_jug: { n: 'เหยือกกระเบื้อง', by: 'Kuutti Siitonen', src: 'jug_01', s: 1.2, two: 1, o: roll(2) }, ph_vase: { n: 'แจกันลายคราม', by: 'James Ray Cock', src: 'antique_ceramic_vase_01', s: 1.3, o: roll(3) },
  ph_goblets: { n: 'จอกทองเหลือง', by: 'Tina', src: 'brass_goblets', o: small }, ph_brasspot: { n: 'หม้อทองเหลือง', by: 'Rico Cilliers', src: 'brass_pot_01', two: 1, o: roll(4) },
  ph_teaset: { n: 'ชุดน้ำชา', by: 'James Ray Cock, Rico Cilliers, Jurita Burger', src: 'tea_set_01', o: small }, ph_chess: { n: 'ชุดหมากรุก', by: 'Riley Queen', src: 'chess_set', tri: 9000, o: small },
  ph_books: { n: 'ชุดหนังสือ', by: 'John Malcolm', src: 'book_encyclopedia_set_01', o: small }, ph_wheel: { n: 'เครื่องปั่นด้าย', by: 'Sofia Pahaoja', src: 'spinning_wheel_01', tri: 8000 }, ph_can: { n: 'บัวรดน้ำ', by: 'Charles Nderitu', src: 'watering_can_metal_01', s: 1.2, o: roll(2) },
  ph_firepit: { n: 'เตาก่อไฟหิน', by: 'Sebastian Platen', src: 'stone_fire_pit', o: { light: { c: '#ff9a3c', i: 18, r: 9 }, lightAt: [0, 0.4, 0], fire: 1, flicker: 1 } }, ph_cannon: { n: 'ปืนใหญ่โบราณ', by: 'Yann Kervran, James Ray Cock', src: 'cannon_01', no: 'ball|pusher', tri: 8000 },
  ph_katana: { n: 'แท่นวางดาบ', by: 'Rico Cilliers', src: 'katana_stand_01', s: 1.5, o: small },
  ph_door: { n: 'ประตูปราสาท', by: 'Tina', src: 'large_castle_door', tri: 7000, g: 'wall' }, ph_gate: { n: 'ประตูเหล็กดัด', by: 'Josh Dean', src: 'large_iron_gate', tri: 9000, g: 'wall' },
  ph_cat: { n: 'แมวปูน', by: 'Rico Cilliers, Riley Queen', src: 'concrete_cat_statue', s: 1.6 }, ph_horse: { n: 'รูปปั้นม้า', by: 'Rico Cilliers', src: 'horse_statue_01', s: 4 }, ph_gothic: { n: 'รูปปั้นผู้เฝ้า', by: 'Benny Weimer', src: 'gothic_statue', tri: 8000 },
  ph_bust: { n: 'รูปปั้นครึ่งตัว', by: 'Rico Cilliers', src: 'marble_bust_01', s: 1.3 }, ph_elephant: { n: 'ช้างไม้แกะ', by: 'Greg Zaal', src: 'carved_wooden_elephant', s: 6 },
  ph_stump: { n: 'ตอไม้ใหญ่', by: 'Rob Tuytel', src: 'tree_stump_01', g: 'nature', tri: 6000 }, ph_stump2: { n: 'ตอไม้มอส', by: 'Rob Tuytel', src: 'tree_stump_02', g: 'nature', tri: 6000 }, ph_log: { n: 'ขอนไม้แห้ง', by: 'Rob Tuytel', src: 'dead_tree_trunk', g: 'nature', s: 1.3 },
  ph_rocks: { n: 'หมู่หินมอส', by: 'Kless Gyzen', src: 'rock_moss_set_01', g: 'nature', tri: 9000, px: 1024 }, ph_rocks2: { n: 'แนวหินมอส', by: 'Kless Gyzen', src: 'rock_moss_set_02', g: 'nature', tri: 9000, px: 1024 }, ph_boulder: { n: 'หินชั้น', by: 'Rico Cilliers', src: 'boulder_01', g: 'nature', s: 1.4, tri: 6000 }, ph_boulder2: { n: 'หินทะเลทราย', by: 'Greg Zaal, Rico Cilliers', src: 'namaqualand_boulder_02', g: 'nature', s: 1.3, tri: 6000 },
  ph_plant: { n: 'ไม้กระถาง', by: 'Rico Cilliers', src: 'potted_plant_02', g: 'nature', tri: 9000 }, ph_succulent: { n: 'กระถางไม้อวบน้ำ', by: 'James Ray Cock', src: 'potted_plant_04', g: 'nature', s: 1.4, o: small },
};
/** ชิ้นที่ฉากนี้ต้องใช้ รวมของที่ถูกสร้างจากบล็อกคำสั่ง (สำเนาใช้แบบเดียวกับต้นฉบับ) */
export const havenOf = (o) => [...new Set((o?.ents || []).map((e) => e?.k).filter((k) => Object.hasOwn(HAVEN, k)))];
export async function loadHaven(W, k, buf, up) {
  const o = HAVEN[k], ms = buildModels(parseGLB(buf), { kit: true }), l = [0, 1, 2].map((i) => ms.get(k + '.' + i)); if (l.some((m) => !m)) throw new Error('ไฟล์ของสมจริงไม่ครบ ' + k);
  for (const m of l) if (!m.geo.col) { m.geo.col = new Float32Array(m.geo.pos.length / 3 * 4).fill(1); }
  const m = mergeLods(l); m.leaf = 0; W.def(k, { label: o.n, group: 'real', ...o.o, model: await up(m) });
}
/** โหลดไม่ได้: วางกล่องแทนไว้ก่อน ของในฉากจะไม่หายเมื่อบันทึก */
export const holdHaven = (W, k) => { if (!W.defs.has(k)) W.def(k, { label: HAVEN[k].n + ' (ยังโหลดไม่ได้)', group: 'wait', model: W.defs.get('chest').model, ...HAVEN[k].o }); };
