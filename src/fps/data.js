// ข้อมูลโหมดยิง: อาวุธ ราคา กติกา ลายแรงถีบ · ไม่แตะ WebGL
export const BLUE = 0, RED = 1;
export const TEAMS = [{ n: 'หน่วยจู่โจม', s: 'หน่วย', hero: 'swat', c: '#7db8ff' }, { n: 'แก๊งท่าเรือ', s: 'แก๊ง', hero: 'gang', c: '#ffb35c' }];
// dmg ต่อนัด · rate วินาทีต่อนัด · sp ความกระจายเป็นองศา [ยืน, วิ่ง, ลอย] · rc แรงถีบ [ขึ้น, ข้าง, นัดที่เริ่มส่าย] · fall แรงที่เหลือทุก 12 ม. · arm ส่วนที่ทะลุเกราะ · mv ความเร็วตอนถือ
export const GUNS = {
  knife: { n: 'มีด', slot: 3, dmg: 42, rate: 0.55, range: 2.1, mv: 6.3, price: 0, snd: 'knife', arm: 0.85, kill: 1200, pose: 'knife' },
  pistol: { n: 'P-9', slot: 2, dmg: 27, rate: 0.15, mag: 15, res: 60, reload: 1.7, sp: [0.35, 1.7, 5], rc: [0.75, 0.12, 4], fall: 0.8, mv: 6.05, price: 200, snd: 'pistol', arm: 0.55, kill: 300, pose: 'pistol' },
  revolver: { n: 'แม็กนั่ม .357', slot: 2, dmg: 56, rate: 0.42, mag: 6, res: 30, reload: 2.3, sp: [0.25, 2.4, 6], rc: [2.6, 0.3, 9], fall: 0.88, mv: 5.9, price: 700, snd: 'revolver', arm: 0.9, kill: 300, pose: 'pistol' },
  smg: { n: 'SMG-7', slot: 1, dmg: 25, rate: 0.074, mag: 30, res: 120, reload: 2, auto: 1, sp: [0.55, 1.25, 4.5], rc: [0.42, 0.3, 7], fall: 0.72, mv: 6.05, price: 1300, snd: 'smg', arm: 0.6, kill: 600, pose: 'rifle' },
  shotgun: { n: 'ลูกซองปั๊ม', slot: 1, dmg: 18, pel: 9, rate: 0.85, mag: 7, res: 32, reload: 2.6, sp: [2.5, 2.9, 5], rc: [2.4, 0.4, 9], fall: 0.42, mv: 5.7, price: 1600, snd: 'shotgun', arm: 0.55, kill: 900, pose: 'rifle' },
  ak: { n: 'KR-47', slot: 1, team: RED, dmg: 35, rate: 0.1, mag: 30, res: 90, reload: 2.4, auto: 1, sp: [0.2, 2.6, 6.5], rc: [0.8, 0.5, 6], fall: 0.95, mv: 5.6, price: 2700, snd: 'rifle', low: 0.88, arm: 0.78, kill: 300, pose: 'rifle' },
  rifle: { n: 'R-42', slot: 1, team: BLUE, dmg: 31, rate: 0.092, mag: 30, res: 90, reload: 2.2, auto: 1, sp: [0.14, 2.3, 6], rc: [0.66, 0.4, 7], fall: 0.94, mv: 5.7, price: 2900, snd: 'rifle', arm: 0.72, kill: 300, pose: 'rifle' },
  sniper: { n: 'สไนเปอร์ L-96', slot: 1, dmg: 115, rate: 1.35, mag: 5, res: 20, reload: 3, sp: [3.2, 5, 9], zsp: [0.02, 2.6, 7], zoom: [26, 11], rc: [2.2, 0.3, 9], fall: 0.99, mv: 5.1, price: 4500, snd: 'sniper', arm: 0.97, kill: 100, pose: 'rifle' },
  nade: { n: 'ระเบิดขว้าง', slot: 4, mv: 6.1, price: 300, max: 1, rate: 0.9, kill: 300, pose: 'throw' }, can: { n: 'ระเบิดควัน', slot: 4, mv: 6.1, price: 300, max: 1, rate: 0.9, kill: 300, pose: 'throw' }, c4: { n: 'ระเบิดเวลา', slot: 5, mv: 6, price: 0, rate: 1, pose: 'throw' },
};
export const GEAR = { vest: { n: 'เสื้อเกราะ', price: 650 }, helm: { n: 'เกราะพร้อมหมวก', price: 1000 }, kit: { n: 'ชุดกู้ระเบิด', price: 400, team: BLUE } };
export const SHOP = [['ปืนพก', ['pistol', 'revolver']], ['ปืนหลัก', ['smg', 'shotgun', 'ak', 'rifle', 'sniper']], ['อุปกรณ์', ['vest', 'helm', 'kit', 'nade', 'can']]];
export const FUSE = 1.6, NADE = { dmg: 105, r: 7 }, SMOKE = { r: 3.2, t: 15 }, MAXCASH = 16000;
export const RULE = { bomb: { n: 'วางระเบิด', win: 7, half: 6, freeze: 7, round: 105, fuse: 40, plant: 3, defuse: 8, kit: 4, over: 5, cash: 800 }, tdm: { n: 'ดวลทีม', limit: 40, time: 420, respawn: 3, freeze: 4, cash: 16000 } };
// re เวลาตอบสนอง · er คลาดเล็ง · hold ตัวคูณเวลาตอบสนองของหน่วยที่ยืนคุมจุด (วัดด้วย qa/fpsbal.mjs 25/12/2026 หน่วยชนะ ง่าย 47% กลาง 34% ยาก 50% คลาดราว ±10-13 · ระดับกลางแก๊งยังได้เปรียบ และลด hold จาก 0.68 เป็น 0.45 ไม่ช่วย ต้องแก้ที่อื่น)
export const SKILL = [{ n: 'ง่าย', re: 0.7, tr: 5, er: 4.8, bu: 0.5, fov: 0.4, hd: 0.04, hold: 0.3 }, { n: 'กลาง', re: 0.42, tr: 7.5, er: 2.8, bu: 0.75, fov: 0.2, hd: 0.15, hold: 0.45 }, { n: 'ยาก', re: 0.25, tr: 11, er: 1.6, bu: 1, fov: 0, hd: 0.38, hold: 0.4 }];
export const NAMES = [['จ่าเข้ม', 'ดาบแดง', 'ผู้กองต้น', 'หมู่เอก', 'สารวัตรโจ'], ['ไอ้ตี๋', 'เปี๊ยก', 'หมาป่า', 'ไอ้โต้ง', 'จ่าเถื่อน']];
export const EYE = [1.62, 1.12], TALL = [1.76, 1.26];
const D = Math.PI / 180;
/** ลายแรงถีบคงที่ต่อปืน ฝึกดึงเมาส์สวนได้ · คืน [ขึ้น, ข้าง] เรเดียน */
export function kick(id, i) { const [up, side, turn] = GUNS[id].rc, climb = i < turn ? 1 + Math.min(i, 3) * 0.16 : Math.max(0.22, 0.75 - (i - turn) * 0.09), sway = i < 2 ? 0.15 : i < turn ? 0.35 : 1.25; return [up * climb * D, side * sway * Math.sin((i + 1) * (i < turn ? 1.9 : 0.62) + id.length) * D]; }
/** ทิศจากมุมหันและมุมเงย (หน้า = -z) */
export const dirOf = (yaw, pitch) => [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
export const yawTo = (a, b) => Math.atan2(a[0] - b[0], a[2] - b[2]);
/** แรงที่เข้าตัว: [เลือดที่ลด, เกราะที่ลด] */
export function harm(base, part, w, armor, helm) { let d = base * (part === 'head' ? 4 : part === 'leg' ? 0.75 : 1); if (part === 'leg' || armor <= 0 || (part === 'head' && !helm)) return [d, 0]; if (part === 'head') d *= 0.92; const thru = d * w.arm, a = Math.min(armor, (d - thru) * 0.5 + 1); return [thru, a]; }
/** กติกาที่เก็บในไฟล์ฉาก */
export function cleanRules(o) { if (['show', 'clay', 'glide', 'strike', 'duel'].includes(o?.mode)) return { mode: o.mode }; if (o?.mode === 'horde') { const q = (v, d, a, b) => (Number.isFinite(+v) && v != null ? Math.round(Math.min(b, Math.max(a, +v))) : d); return { mode: 'horde', waves: q(o.waves, 5, 1, 12), mates: q(o.mates, 2, 0, 2) }; } if (o?.mode === 'legion') return { mode: 'legion', n: Math.min(2000, Math.max(200, Math.round((+o.n || 1000) / 100) * 100)) }; if (o?.mode === 'rally') return { mode: 'rally', seed: Math.abs(Math.trunc(+o.seed)) % 1e6 || 8 }; if (o?.mode === 'swarm') return { mode: 'swarm', min: Math.min(10, Math.max(1, Math.round(+o.min) || 2)) }; if (o?.mode === 'craft') return { mode: 'craft', seed: Math.abs(Math.trunc(+o.seed)) % 1e9 || 42 }; if (o?.mode === 'tennis') return { mode: 'tennis', surf: ['hard', 'clay', 'grass'].includes(o.surf) ? o.surf : 'hard' }; if (!o || !Object.hasOwn(RULE, o.mode || '')) return null; const n = (v, d, a, b) => (Number.isFinite(+v) && v != null ? Math.round(Math.min(b, Math.max(a, +v))) : d); return { mode: o.mode, team: n(o.team, 5, 1, 5), win: n(o.win, RULE.bomb.win, 1, 16), limit: n(o.limit, RULE.tdm.limit, 5, 100) }; }
