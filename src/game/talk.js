// บทสนทนาแบบมีตัวเลือก เขียนเป็นข้อความธรรมดาในช่องบทพูด ไม่แตะ WebGL หรือหน้าเว็บ
//   บรรทัดธรรมดา            = พูดทีละประโยค (บทแบบเดิมใช้ได้เหมือนเดิม)
//   ? คำถาม                  = ตัวเลือกให้ผู้เล่นถาม บรรทัดถัดไปคือคำตอบ
//   ? คำถาม -> สัญญาณ        = เลือกแล้วส่งสัญญาณให้บล็อกคำสั่งทำต่อ
//   ! ประโยค                 = ตะโกนตอนเข้าต่อสู้ (สุ่มทีละประโยค)
//   {ศัตรูที่ปราบ >= 3} ...  = พูดหรือถามได้เมื่อตัวแปรถึงค่า ใส่หน้าบรรทัดไหนก็ได้
const COND = /^\{\s*([^{}<>=!]{1,40}?)\s*(>=|==|!=|<)\s*(-?\d+(?:\.\d+)?)\s*\}\s*/;
export const MAXTALK = 4000;

const line = (s) => { const m = COND.exec(s); return m ? { x: s.slice(m[0].length).trim(), if: { v: m[1], op: m[2], n: +m[3] } } : { x: s }; };
/** ข้อความ → { open: [ประโยคเปิด], bark: [ตะโกนตอนสู้], ask: [{ x: คำถาม, a: [คำตอบ], sig, if }] } */
export function parseTalk(text) {
  const open = [], ask = [], bark = []; let to = open;
  for (const raw of String(text || '').split('\n')) {
    const l = line(raw.trim()); if (!l.x) continue;
    if (l.x[0] === '!') { const x = l.x.slice(1).trim(); if (x) bark.push({ ...l, x }); continue; }
    if (l.x[0] !== '?') { to.push(l); continue; }
    const [, q, sig] = /^\?\s*(.*?)(?:\s*->\s*(.{1,40}))?$/.exec(l.x); if (!q) continue;
    const o = { ...line(q), a: [], sig: sig?.trim() || null }; if (l.if) o.if = l.if; ask.push(o); to = o.a;
  }
  return { open, ask, bark };
}

/** ทุกประโยคที่ตัวละครพูด (ไม่รวมคำถามของผู้เล่น) ใช้ตอนอัดเสียงพากย์ */
export const spoken = (text) => { const t = parseTalk(text); return [...t.open, ...t.ask.flatMap((q) => q.a), ...t.bark].map((l) => l.x); };
/** ชื่อไฟล์เสียงของประโยค (FNV-1a 32 บิตสองรอบ) ประโยคเปลี่ยน ชื่อเปลี่ยน จึงไม่มีทางเล่นเสียงเก่าผิดบท */
export function voiceKey(who, x) { const s = who + '|' + x; let a = 0x811c9dc5, b = 0x1000193; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ (c + i), 0x85ebca6b); } return ((a >>> 0).toString(36) + (b >>> 0).toString(36)).padStart(8, '0'); }

/** การคุยหนึ่งครั้ง · pass(เงื่อนไข) ตอบว่าตอนนี้ผ่านไหม · asked = คำถามที่เคยถามแล้ว (จำข้ามครั้ง) */
export class Talk {
  constructor(text, pass, asked = new Set()) { this.t = parseTalk(text); this.ok = (l) => !l.if || pass(l.if); this.asked = asked; this.say(this.t.open); }
  say(l) { this.list = l.filter(this.ok); this.i = 0; }
  get text() { return this.list[this.i]?.x ?? null; }
  /** ตัวเลือกขึ้นเมื่อพูดถึงประโยคสุดท้ายของช่วงนั้น */
  get choices() { return this.i >= this.list.length - 1 ? this.t.ask.filter(this.ok) : []; }
  /** ไปประโยคถัดไป คืน false เมื่อพูดหมดแล้ว (ถ้ามีตัวเลือกค้างอยู่ แปลว่าผู้เล่นขอลา) */
  next() { if (this.i >= this.list.length - 1) return false; this.i++; return true; }
  /** เลือกคำถามลำดับที่ n คืนสัญญาณที่ต้องส่ง (ถ้ามี) หรือ null */
  pick(n) { const q = this.choices[n]; if (!q) return undefined; this.asked.add(q.x); const was = this.list; this.say(q.a); if (!this.list.length) { this.list = was; this.i = Math.max(0, was.length - 1); } return q.sig; }
}
