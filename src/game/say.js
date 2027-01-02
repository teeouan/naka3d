// แปลงประโยคเป็นชุดท่า: ตัดเป็นช่วงแล้วหาท่าที่ชื่อใกล้ที่สุด ทำในเครื่องทั้งหมด ไม่ส่งข้อความออกไปไหน
const CUT = /\s*(?:แล้วก็|จากนั้น|ต่อด้วย|เสร็จแล้ว|แล้วค่อย|,|→|>|\n|\bthen\b|\band\b)\s*/i, FILL = /(?:^|\s)(?:ให้|ช่วย|ทำท่า|ท่า|ตัวละคร|เขา|เธอ|ไป)(?=\S)/g;
/** คำที่คนพิมพ์จริงกับคำในชื่อท่า */
const SAME = [[/กล่อง|ลังไม้/g, 'ลัง'], [/กาแฟดริป|ชงกาแฟ|ทำกาแฟ/g, 'ดริปกาแฟ'], [/ขอบใจ|คำนับ/g, 'โค้งขอบคุณ'], [/บ๊ายบาย|ทักทาย/g, 'โบกมือ'], [/ล้างชาม|ล้างถ้วย/g, 'ล้างจาน'], [/ถ่ายรูปตัวเอง/g, 'เซลฟี่'], [/ออกประตู|เข้าประตู/g, 'เดินผ่านประตู'], [/ซ่อน|แอบ/g, 'หลบ'], [/^\s*(?:take a )?bow\s*$/g, 'โค้งขอบคุณ']];
const norm = (s) => { s = s.toLowerCase().replace(FILL, ' '); for (const [a, b] of SAME) s = s.replace(a, b); return s.replace(/[\s·()]+/g, ''); };
const grams = (s, n) => { const o = new Set(); for (let i = 0; i + n <= s.length; i++) o.add(s.slice(i, i + n)); return o; };
/** คะแนน 0–1: ส่วนของคำสั่งที่พบในชื่อ ชื่อที่สั้นกว่าได้เปรียบเล็กน้อย */
export function score(q, name) { if (!q || !name) return 0; if (q === name) return 1; if (name.includes(q)) return 0.9 - Math.min(0.2, (name.length - q.length) * 0.005); const a = grams(q, 3), b = grams(name, 3); if (!a.size || !b.size) return 0; let n = 0; for (const x of a) if (b.has(x)) n++; return (n / a.size) * 0.72 + (n / b.size) * 0.16; }
const best = (t, list) => { const q = norm(t); let r = null, top = 0; if (q.length < 2) return [null, 0]; for (const x of list) { const s = Math.max(score(q, (x.nm ||= norm(x.label))), /[a-z]/.test(q) ? score(q, (x.ne ||= norm(x.name || x.ref.split(':').at(-1)))) : 0); if (s > top) { top = s; r = x; } } return [r, top]; };
/** คืน [{ text, ref | null }] ตามลำดับที่พูด · "แล้ว" อาจเป็นส่วนหนึ่งของชื่อท่า จึงลองทั้งก้อนก่อนตัด */
export function findMoves(text, list, min = 0.34) {
  const out = []; for (const part of text.split(CUT).filter((x) => x.trim())) { const [w, s] = best(part, list), bits = part.split(/\s*แล้ว\s*/).filter((x) => x.trim()); if (bits.length > 1 && s < 0.8) { const r = bits.map((b) => [b, ...best(b, list)]), mean = r.reduce((a, x) => a + x[2], 0) / r.length; if (mean > s || s < min) { for (const [b, x, v] of r) out.push({ text: b.trim(), ref: v >= min ? x.ref : null }); continue; } } out.push({ text: part.trim(), ref: s >= min ? w.ref : null }); }
  return out;
}
