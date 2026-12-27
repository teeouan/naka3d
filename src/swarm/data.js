// ตัวเลขของโหมดฝ่าฝูง: คาถา พร จังหวะศัตรู
export const HERO = { head: 'mage', body: 'mage', arms: 'mage', legs: 'mage', hat: 'wizard', cape: 'mage', r: 'staff', l: '', c: { main: '#2c3f8f', alt: '#7fd6e8', hair: '#d9d3c4', leather: '#3b3346' } };
/** คาถาสี่ช่อง: mp = มานา cd = พักกี่วินาที */
export const SPELLS = [
  { k: 'shade', name: 'ร่างเงา', ic: 'user', c: '#5b7dff', mp: 9, cd: 15 },
  { k: 'meteor', name: 'ดาวตก', ic: 'meteor', c: '#ff8a3c', mp: 8, cd: 6.5 },
  { k: 'beam', name: 'ลำแสง', ic: 'beam', c: '#b9a4ff', mp: 10, cd: 9 },
  { k: 'spike', name: 'หนามผลึก', ic: 'spike', c: '#5fd0c8', mp: 6, cd: 5 },
];
export const BASE = { hp: 20, mp: 26, regen: 2.1, power: 1, haste: 1, meteors: 3, shades: 3, beam: 1.6, rows: 1, orbs: 1 };
/** พรตอนขึ้นระดับ: [ชื่อ, คำอธิบาย, ไอคอน, ทำอะไรกับค่าของผู้เล่น, รับได้กี่ครั้ง] */
export const PERKS = {
  power: ['พลังเวท', 'ทุกคาถาแรงขึ้น 25%', 'bolt', (s) => { s.power += 0.25; }, 6],
  haste: ['ร่ายไว', 'คาถาพักสั้นลง 15%', 'rotate', (s) => { s.haste *= 0.85; }, 4],
  regen: ['สายธาร', 'มานาคืนเร็วขึ้น 40%', 'orb', (s) => { s.regen *= 1.4; }, 4],
  mana: ['บ่อลึก', 'มานาสูงสุดเพิ่ม 10', 'gem', (s) => { s.mp += 10; }, 3],
  hp: ['ใจแกร่ง', 'พลังชีวิตสูงสุดเพิ่ม 5 และฟื้น 8', 'heart', (s) => { s.hp += 5; s.heal = 8; }, 4],
  meteors: ['ฝนดาวตก', 'ดาวตกเพิ่มอีก 2 ลูก', 'meteor', (s) => { s.meteors += 2; }, 3],
  shades: ['กองเงา', 'ร่างเงาเพิ่มอีก 1 ร่าง', 'user', (s) => { s.shades += 1; }, 2],
  beam: ['แสงยืนยาว', 'ลำแสงอยู่นานขึ้น 0.8 วินาที', 'beam', (s) => { s.beam += 0.8; }, 2],
  rows: ['ป่าหนาม', 'หนามผลึกแตกแขนงเพิ่มสองข้าง', 'spike', (s) => { s.rows += 1; }, 2],
  orbs: ['ลูกไฟแฝด', 'โจมตีปกติยิงเพิ่มอีก 1 ลูก', 'star', (s) => { s.orbs += 1; }, 2],
};
export const need = (lv) => 4 + lv * 3;
/** จังหวะฝูงตามสัดส่วนเวลา f 0–1: เว้นกี่วินาทีต่อชุด ชุดละกี่ตัว อยู่พร้อมกันได้กี่ตัว */
export const pace = (f) => ({ gap: 2.6 - 1.3 * f, n: 2 + Math.floor(f * 3.2), cap: Math.round(12 + 22 * f) });
/** ชนิดศัตรูที่ออกได้: [แบบ, เริ่มที่สัดส่วนเวลา, น้ำหนัก, ชีวิต, พลังวิญญาณ] */
export const FOES = [['sk_min', 0, 6, 2, 1], ['sk_war', 0.1, 4, 4, 1], ['sk_rogue', 0.3, 1.2, 3, 2], ['sk_guard', 0.4, 1.4, 6, 2], ['sk_mage', 0.55, 1, 3, 2]];
export const BOSS = { at: 0.72, k: 'sk_war', name: 'ขุนพลกระดูก', hp: 60, s: 1.55, xp: 12 };
