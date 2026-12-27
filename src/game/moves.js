// คลังท่า: ท่าทุกชุดในเอนจิ้น + ท่าที่ผู้ใช้ทำเอง ใส่ให้ตัวละครโครงไหนก็ได้ (ย้ายโครงให้เองครั้งแรกที่ใช้)
// ref = 'lib:p:ชื่อ' คน KayKit · 'lib:m:' 'lib:f:' ร่างสัดส่วนจริง · 'lib:a:' ท่าอาวุธ · 'own:ชื่อ' ท่าในไฟล์ของโมเดล · 'act:รหัส' ท่าที่ทำเอง
import { clipsOf, ARTS } from '../moves/arts.js';
import { movesOf } from './cast.js';
import { rigOf, retarget, bakeAct, cleanAct } from '../engine/rig.js';
import { clamp } from '../engine/math.js';
/** ช่องท่าประจำตัวที่เปลี่ยนได้ */
export const SLOTS = { idle: 'ยืน', walk: 'เดิน', run: 'วิ่ง', sprint: 'วิ่งเร็ว', jump: 'กระโดด', roll: 'กลิ้งหลบ', a0: 'โจมตี 1', a1: 'โจมตี 2', a2: 'โจมตี 3', sp: 'ท่าไม้ตาย', hit: 'โดนตี', die: 'ล้ม', cheer: 'ดีใจ', taunt: 'ท้าทาย', talk: 'พูดคุย', stop: 'หยุดวิ่ง' };
const G = { move: 'ยืน เดิน วิ่ง', fight: 'ต่อสู้', arm: 'ท่าอาวุธ', act: 'ท่าทาง' };
const T = {
  m: { move: { Idle: 'ยืน', Walk: 'เดิน', Run: 'วิ่ง', Sprint: 'วิ่งเร็ว', Jump: 'กระโดด', Fall: 'กลางอากาศ', Land: 'ลงพื้น', Roll: 'กลิ้ง', CrWalk: 'ย่อเดิน', Fly: 'บิน', Hover: 'ลอยนิ่ง', ZIdle: 'ยืนแบบซอมบี้', ZWalk: 'เดินแบบซอมบี้' }, fight: { Jab: 'หมัดแย็บ', Cross: 'หมัดตรง', Hook: 'หมัดฮุก', SwIdle: 'ถือดาบเตรียม', SwA: 'ฟันดาบ 1', SwB: 'ฟันดาบ 2', SwC: 'ฟันดาบ 3', SwDash: 'พุ่งแทง', Slam: 'ทุบพื้น', Block: 'ตั้งการ์ด', BlockHit: 'กันแล้วสะเทือน', Aim: 'เล็ง', Shoot: 'ยิง', Cast: 'ร่ายเวท', Blast: 'ปล่อยพลัง', Throw: 'ขว้าง', ZClaw: 'ตะปบ', Hit: 'โดนตี', Knock: 'กระเด็น', Die: 'ล้ม', Rise: 'ลุกจากพื้น' }, act: { Cheer: 'ดีใจ', Dance: 'เต้น', Wave: 'โบกมือ', Wai: 'ไหว้', Yes: 'พยักหน้า', Talk: 'พูดคุย', Fold: 'กอดอก', Use: 'ใช้ของ', Pick: 'ก้มเก็บของ', Kneel: 'คุกเข่า', Sit: 'นั่ง', SitTalk: 'นั่งคุย', Lie: 'นอน', Ride: 'ขี่สัตว์' } },
  p: { move: { Idle: 'ยืน (การ์ตูน)', Idle_B: 'ยืนขยับตัว', Walking_A: 'เดิน (การ์ตูน)', Walking_C: 'เดินโยกตัว', Walking_Backwards: 'เดินถอยหลัง', Running_A: 'วิ่ง (การ์ตูน)', Running_B: 'วิ่งเร็ว (การ์ตูน)', Running_Strafe_Left: 'วิ่งข้างซ้าย', Running_Strafe_Right: 'วิ่งข้างขวา', Dodge_Forward: 'กลิ้งหน้า', Dodge_Backward: 'กระโดดถอย', Dodge_Left: 'หลบซ้าย', Dodge_Right: 'หลบขวา' }, fight: { '1H_Melee_Attack_Chop': 'สับมือเดียว', '1H_Melee_Attack_Slice_Diagonal': 'ฟันเฉียงมือเดียว', '1H_Melee_Attack_Slice_Horizontal': 'ฟันขวางมือเดียว', '1H_Melee_Attack_Stab': 'แทงมือเดียว', '1H_Melee_Attack_Jump_Chop': 'กระโดดสับ', '2H_Melee_Attack_Chop': 'สับสองมือ', '2H_Melee_Attack_Slice': 'ฟันสองมือ', '2H_Melee_Attack_Spin': 'หมุนฟัน', '2H_Melee_Attack_Stab': 'แทงสองมือ', Dualwield_Melee_Attack_Chop: 'สับอาวุธคู่', Dualwield_Melee_Attack_Slice: 'ฟันอาวุธคู่', Dualwield_Melee_Attack_Stab: 'แทงอาวุธคู่', Unarmed_Melee_Attack_Punch_A: 'ต่อยขวา', Unarmed_Melee_Attack_Punch_B: 'ต่อยซ้าย', Unarmed_Melee_Attack_Kick: 'เตะ', Spellcast_Raise: 'ชูมือร่ายเวท', Spellcasting: 'ร่ายเวทค้าง', Death_A: 'ล้มหงาย', Death_B: 'ล้มคว่ำ' }, act: { Cheer: 'ชูแขนดีใจ', Taunt: 'ท้าทาย', Interact: 'เอื้อมมือ', PickUp: 'หยิบของ', Use_Item: 'ดื่ม', Throw: 'ขว้างของ', Sit_Floor_Idle: 'นั่งพื้น', Sit_Chair_Idle: 'นั่งเก้าอี้', Lie_Idle: 'นอนหงาย' } },
};
const ARM = { sword: 'ดาบ', axe: 'ขวาน', hammer: 'ค้อน', spear: 'หอก', bow: 'ธนู', axesh: 'ขวานคู่โล่', hamsh: 'ค้อนคู่โล่', swordsh: 'ดาบคู่โล่', fist: 'มือเปล่า' }, ARTN = { cross: 'หมัดตรง', high: 'เตะสูง', flip: 'ตีลังกาเตะ', drop: 'ทิ้งส้น', brake: 'เบรกหยุดวิ่ง', idle: 'ยืนเตรียม', hit0: 'ตี 1', hit1: 'ตี 2', hit2: 'ตี 3', hit3: 'ตี 4', cleave: 'กวาดล้าง', smite: 'ฟาดหนัก', stab: 'แทง', perfect: 'ปิดฉาก', leap: 'กระโดดฟาด', slam: 'ทุบปฐพี', quake: 'แผ่นดินไหว', bell: 'ระฆัง', cry: 'คำราม', multi: 'ยิงกระจาย', pierce: 'ยิงทะลุ', snipe: 'เล็งยิง', rain: 'ยิงขึ้นฟ้า', cut1: 'ตี 1', cut3: 'ตี 3', cut4: 'ตี 4', whirl: 'รัวอาวุธ', iai: 'ชักดาบ', wave: 'คลื่นดาบ', needle: 'แทงรัว', hurl: 'ขว้างขวาน', hook: 'เกี่ยวลาก', charge: 'กระแทกไหล่', uplift: 'เสยฟ้า', aftershock: 'ตอกสามครั้ง', ram: 'กระทุ้ง', javelin: 'พุ่งหอก', lunge: 'พุ่งแทง', vault: 'ค้ำหอกเตะ', backshot: 'ถอยยิง', volley: 'ยิงรัว', blastarrow: 'ศรระเบิด' };
const LOOP = /Idle|^Walk|Walking|^Run|Running|Sprint|Fly|Hover|Fall|CrWalk|ZWalk|Dance|Sit|Lie|Kneel|Ride|Spellcasting|^Cast$|Block$|Aim|\.(idle|whirl)$/;
export const loops = (ref) => LOOP.test(ref.split(':').at(-1));
/** ตารางท่าทั้งหมดในคลัง [{ ref, label, group }] */
export const LIB = (() => { const o = []; for (const s of ['m', 'p']) for (const g in T[s]) for (const [k, l] of Object.entries(T[s][g])) o.push({ ref: `lib:${s}:${k}`, label: l, group: G[g] }); for (const a in ARM) for (const [n] of clipsOf(a)) { const k = n.split('.')[1]; if (ARTN[k]) o.push({ ref: `lib:a:${n}`, label: `${ARM[a]} ${ARTN[k]}`, group: G.arm }); } return o; })();
const BY = new Map(LIB.map((x) => [x.ref, x]));
const ID = /^[\w-]{1,24}$/;
export const newActId = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
/** ตรวจท่าทั้งชุดในไฟล์ฉาก */
export function cleanActs(o) { const r = {}; if (o && typeof o === 'object') for (const k of Object.keys(o).slice(0, 80)) { const a = ID.test(k) ? cleanAct(o[k]) : null; if (a) r[k] = a; } return r; }
let uid = 0; const OWN = new WeakMap(), body = (m) => { let l = OWN.get(m.clips); if (!l) OWN.set(m.clips, (l = [])); let i = l.indexOf(m); if (i < 0) i = l.push(m) - 1; return i ? '#' + i : ''; }, UID = new WeakMap(), HUMAN = { idle: 'Idle', walk: 'Walk', run: 'Run', sprint: 'Sprint', jump: 'Jump', fall: 'Fall', land: 'Land', roll: 'Roll', hit: 'Hit', die: 'Die', cheer: 'Cheer', taunt: 'Fold', sit: 'Kneel', lie: 'Lie', talk: 'Talk', pick: 'Pick', use: 'Use', cast: 'Cast', block: 'Block', blockHit: 'BlockHit' };
export class MoveLib {
  constructor(W) { this.W = W; }
  src(s) { const m = (k) => this.W.sets.get(k)?.model; return s === 'p' ? m('p_knight') : s === 'f' ? m('p_gale') : m('p_volt'); }
  /** ต้นทางของท่าในคลัง → { model, clip } */
  origin(ref) { const [, s, k] = ref.match(/^lib:([pmfa]):(.+)$/) || []; if (!s) return null; const model = this.src(s), clip = s === 'a' ? this.W.cast?.arts?.m[k] : model?.clips[k]; return model && clip ? { model, clip, k } : null; }
  label(ref) { return ref.startsWith('act:') ? this.W.acts[ref.slice(4)]?.name || '(ท่าถูกลบไปแล้ว)' : ref.startsWith('own:') ? ref.slice(4) : BY.get(ref)?.label || ref; }
  /** ชื่อคลิปใน model.clips ที่พร้อมเล่น หรือ null ถ้าใส่ท่านี้กับโครงนี้ไม่ได้ */
  clip(model, ref) {
    if (!model?.skin || typeof ref !== 'string') return null; const C = model.clips; if (ref.startsWith('own:')) return Object.hasOwn(C, ref.slice(4)) ? ref.slice(4) : null;
    if (ref.startsWith('act:')) { const a = this.W.acts[ref.slice(4)]; if (!a) return null; if (!UID.has(a)) UID.set(a, ++uid); const b = body(model), n = `~${ref}:${UID.get(a)}${b}`; if (C[n]) return n; const c = bakeAct(model, a); if (!c) return null; for (const k in C) if (k.startsWith(`~${ref}:`) && (k.split('#')[1] || '') === b.slice(1)) delete C[k]; c.hit = a.hit / Math.max(c.dur, 0.05); c.loop = a.loop; C[n] = c; return n; }
    const n = '~' + ref + body(model); if (C[n]) return n; const o = this.origin(ref), R = rigOf(model); if (!o || !R) return null; if (rigOf(o.model).names === R.names && C[o.k]) return o.k; const c = retarget(o.model, o.clip, model); if (!c) return null; C[n] = c === o.clip ? { dur: c.dur, ch: c.ch } : c; C[n].loop = loops(ref); const [, w, a] = /^lib:a:(\w+)\.(\w+)$/.exec(ref) || [], d = w && ARTS[w][a]; if (d?.h) C[n].hit = d.h; if (d?.slam) C[n].slam = 1; return n;
  }
  /** ใส่ท่าประจำตัวทับตารางท่าปกติ */
  moves(c, model) {
    const few = c?.own && rigOf(model) && Object.keys(model.clips).filter((k) => k[0] !== '~').length < 3; let m;
    if (few) { const f = (k) => this.clip(model, 'lib:m:' + k), h = Object.fromEntries(Object.entries(HUMAN).map(([k, v]) => [k, f(v)])); m = { ...h, spawn: null, stop: this.clip(model, 'lib:a:fist.brake') || h.idle, kind: 'power', shield: false, combo: [[f('Jab'), 0.36, 1, 2], [f('Cross'), 0.42, 1, 2.1], [f('Hook'), 0.46, 2, 2.2]], sp: [f('Slam'), 0.95, 4, 3.4, -1, 'slam'] }; } else { m = movesOf(c, model); if (m.pace) for (const k in m) if (typeof m[k] === 'string' && m[k].startsWith('lib:')) m[k] = this.clip(model, m[k]) || m.idle; }
    if (!c?.mv) return m; m = { ...m, combo: [...m.combo] };
    for (const [k, ref] of Object.entries(c.mv)) { const n = this.clip(model, ref); if (!n) continue; if (!/^(a\d|sp)$/.test(k)) { m[k] = n; continue; } const q = model.clips[n], d = clamp(q.dur, 0.25, 2.5), i = +k[1], old = k === 'sp' ? m.sp || [n, d, 3, 2.6, 0] : m.combo[i] || m.combo.at(-1), e = [n, d, old[2], old[3] ?? 2.15, old[4] ?? 0.25, q.slam ? 'slam' : old[5], clamp((q.hit ?? 0.42) / 0.92, 0.05, 0.9)]; if (k === 'sp') m.sp = e; else { while (m.combo.length < i) m.combo.push(m.combo.at(-1)); m.combo[i] = e; } }
    return m;
  }
  /** ท่าที่ตัวละครนี้ใช้ได้ จัดกลุ่ม: [[ชื่อกลุ่ม, [{ ref, label }]]] */
  list(model) { const o = [], acts = Object.entries(this.W.acts).map(([k, a]) => ({ ref: 'act:' + k, label: a.name })), human = !!rigOf(model); if (human && acts.length) o.push(['ท่าที่ทำเอง', acts]); if (human) for (const g of Object.values(G)) o.push([g, LIB.filter((x) => x.group === g)]); const own = this.W.cast && [this.src('p'), this.src('m'), this.src('f')].some((x) => x && x.clips === model.clips) ? [] : Object.keys(model.clips).filter((k) => k[0] !== '~'); if (own.length) o.push(['ท่าในโมเดลนี้', own.map((k) => ({ ref: 'own:' + k, label: k }))]); return o; }
}
