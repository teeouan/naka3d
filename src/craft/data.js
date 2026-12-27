// ของ สูตร อาคาร และตัวเลขทั้งหมดของโหมดสร้างเมือง (ตั้งเองทั้งหมด)
export const ITEMS = { wood: 'ไม้', stone: 'หิน', fiber: 'ใยพืช', berry: 'เบอร์รี', dirt: 'ดิน', ore: 'แร่เหล็ก', plank: 'ไม้แผ่น', brick: 'หินสกัด', ingot: 'เหล็กแท่ง', soup: 'ซุป' };
export const SKILLS = { wood: 'ตัดไม้', mine: 'ขุดหิน', forage: 'เก็บของป่า', build: 'ก่อสร้าง', craft: 'งานช่าง' };
/** แรงต่อครั้งตามขั้นเครื่องมือ: มือเปล่า หิน เหล็ก */
export const POWER = [1, 2, 5], TIER = ['มือเปล่า', 'หิน', 'เหล็ก'];
export const TOOLS = { axe: 'ขวาน', pick: 'อีเต้อ', hammer: 'ค้อน', shovel: 'พลั่ว' };
export const ORE = 'สายแร่เหล็ก';
/** ทรัพยากร: hp = แรงที่ต้องใช้ · out = [ของ, จำนวนต่อแรง 1] */
export const NODES = {
  tree: { verb: 'ตัด', hp: 12, tool: 'axe', skill: 'wood', out: [['wood', 0.5]], back: 260, fx: [0.42, 0.27, 0.13] },
  rock: { verb: 'ทุบ', hp: 14, tool: 'pick', skill: 'mine', out: [['stone', 0.5]], back: 320, fx: [0.5, 0.48, 0.45] },
  ore: { verb: 'ขุด', hp: 20, tool: 'pick', skill: 'mine', tier: 1, lvl: 1, out: [['ore', 0.3], ['stone', 0.15]], back: 380, fx: [0.75, 0.36, 0.18] },
  weed: { verb: 'เก็บ', hp: 3, skill: 'forage', out: [['fiber', 0.9]], back: 120, fx: [0.3, 0.5, 0.15] },
  berry: { verb: 'เก็บ', hp: 3, skill: 'forage', out: [['berry', 0.9], ['fiber', 0.2]], back: 150, fx: [0.8, 0.3, 0.4] },
};
const TREE = /^(oak|birch|maple|sakura|willow|pine|tree_single|tree_pine|palm)/;
export const nodeKind = (k, name) => (name === ORE ? 'ore' : TREE.test(k) ? 'tree' : /^rock_single/.test(k) ? 'rock' : k === 'bush_rose' ? 'berry' : k === 'bush_a' || k === 'fern' || k === 'bush_dusk' ? 'weed' : null);
/** อาคาร: r = รัศมีเป็นช่องเล็ก · work = แรงก่อสร้าง · s = ขนาดโมเดล */
export const BUILDS = {
  totem: { n: 'เสาเมือง', k: 'shrine', s: 1.5, r: 1, cost: { wood: 6, stone: 6 }, work: 10, d: 'ตั้งแล้วได้เขตเมือง 7 ช่อง สร้างอาคารอื่นได้ในเขตเท่านั้น', free: 1, one: 1 },
  fire: { n: 'กองไฟ', k: 'campfire', s: 1, r: 0, cost: { wood: 4, stone: 3 }, work: 6, d: 'ต้มซุป', free: 1 },
  bench: { n: 'โต๊ะช่าง', k: 'table_long', s: 1.1, r: 1, cost: { wood: 8, stone: 4 }, work: 12, d: 'ทำไม้แผ่น หินสกัด' },
  farm: { n: 'แปลงเบอร์รี', k: 'bush_rose', s: 1.5, r: 0, cost: { wood: 3, fiber: 4, berry: 4 }, work: 8, d: 'ออกเบอร์รีให้เก็บทุกนาทีครึ่ง' },
  lamp: { n: 'เสาโคม', k: 'post_lantern', s: 1, r: 0, cost: { wood: 3, stone: 2 }, work: 5, d: 'ให้แสงตอนกลางคืน' },
  house: { n: 'บ้านเล็ก', k: 'building_home_A_blue', s: 1.1, r: 1, cost: { plank: 8, brick: 4 }, work: 26, d: 'มีลูกบ้านย้ายเข้า 1 คน ขยายเขตได้อีก 5 ช่อง' },
  forge: { n: 'โรงตีเหล็ก', k: 'building_blacksmith_blue', s: 0.95, r: 1, cost: { plank: 8, brick: 10 }, work: 34, lvl: 2, d: 'หลอมเหล็ก ทำเครื่องมือเหล็ก' },
  mill: { n: 'กังหันลม', k: 'building_windmill_blue', s: 0.85, r: 1, cost: { plank: 14, brick: 8, ingot: 2 }, work: 44, lvl: 3, d: 'เติมเสบียงให้เมืองเอง' },
  tower: { n: 'หอคอย', k: 'building_tower_A_blue', s: 1, r: 1, cost: { plank: 12, brick: 20, ingot: 6 }, work: 70, lvl: 4, d: 'ขยายเขตได้อีก 10 ช่อง' },
};
/** ของที่ประดิษฐ์ได้: at = ต้องอยู่ใกล้อาคารนี้ · sec = เวลาทำ */
export const RECIPES = {
  axe1: { tool: 'axe', tier: 1, cost: { wood: 4, stone: 3, fiber: 3 }, sec: 2 }, pick1: { tool: 'pick', tier: 1, cost: { wood: 4, stone: 4, fiber: 3 }, sec: 2 }, hammer1: { tool: 'hammer', tier: 1, cost: { wood: 3, stone: 3, fiber: 2 }, sec: 2 }, shovel1: { tool: 'shovel', tier: 1, cost: { wood: 4, stone: 2, fiber: 2 }, sec: 2 },
  plank: { out: ['plank', 2], cost: { wood: 3 }, at: 'bench', sec: 1.4 }, brick: { out: ['brick', 2], cost: { stone: 3 }, at: 'bench', sec: 1.4 }, soup: { out: ['soup', 1], cost: { berry: 3, wood: 1 }, at: 'fire', sec: 1.6 }, ingot: { out: ['ingot', 1], cost: { ore: 2, wood: 1 }, at: 'forge', sec: 2 },
  axe2: { tool: 'axe', tier: 2, cost: { plank: 3, ingot: 2 }, at: 'forge', sec: 3 }, pick2: { tool: 'pick', tier: 2, cost: { plank: 3, ingot: 2 }, at: 'forge', sec: 3 }, hammer2: { tool: 'hammer', tier: 2, cost: { plank: 2, ingot: 2 }, at: 'forge', sec: 3 }, shovel2: { tool: 'shovel', tier: 2, cost: { plank: 2, ingot: 2 }, at: 'forge', sec: 3 },
};
export const recName = (id) => { const r = RECIPES[id]; return r.tool ? TOOLS[r.tool] + TIER[r.tier] : ITEMS[r.out[0]] + (r.out[1] > 1 ? ' ×' + r.out[1] : ''); };
export const FOOD = { berry: 14, soup: 60 };
/** ค่าเสบียงของแต่ละอย่างเมื่อใส่คลังเมือง */
export const SUPPLY = { berry: 2, wood: 1, soup: 8, plank: 3 };
export const LAND = { cost: { wood: 2, stone: 2 }, base: 12, house: 5, tower: 10, deep: 4, eat: 0.12, max: 400 };
/** เป้าหมายทีละข้อ: [ข้อความ, (S) => [ทำแล้ว, ต้องทำ]] */
export const GOALS = [
  ['เก็บไม้ หิน และใยพืช อย่างละ 4', (S) => [['wood', 'stone', 'fiber'].reduce((a, k) => a + Math.min(4, S.got[k] || 0), 0), 12]],
  ['ทำขวานหินและค้อนหิน ในหน้าประดิษฐ์', (S) => [(S.tool.axe > 0) + (S.tool.hammer > 0), 2]],
  ['เลือกที่ราบ แล้วสร้างเสาเมือง', (S) => [S.count('totem'), 1]],
  ['สร้างโต๊ะช่างในเขตเมือง', (S) => [S.count('bench'), 1]],
  ['ทำไม้แผ่นกับหินสกัด แล้วสร้างบ้าน 1 หลัง', (S) => [S.count('house'), 1]],
  ['ขยายเขตเมือง 3 ช่อง', (S) => [S.stat.claim, 3]],
  ['ทำพลั่ว แล้วยกหรือขุดพื้น 1 ช่อง', (S) => [S.stat.dig, 1]],
  ['สร้างโรงตีเหล็ก', (S) => [S.count('forge'), 1]],
  ['ขุดแร่บนที่สูง แล้วหลอมเหล็ก 6 แท่ง', (S) => [S.got.ingot || 0, 6]],
  ['มีบ้าน 3 หลังและหอคอย', (S) => [Math.min(3, S.count('house')) + S.count('tower'), 4]],
];
