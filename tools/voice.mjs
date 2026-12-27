// อัดเสียงพากย์ให้ทุกประโยคใน src/game/village.js (ใช้ตอนพัฒนาเท่านั้น เกมไม่เรียก API)
//   OPENAI_API_KEY=... node tools/voice.mjs [ชื่อคน]     ต้องมี ffmpeg
// ข้ามประโยคที่มีไฟล์แล้ว ลบไฟล์ของบทเก่า และเขียน src/game/voices.js ใหม่ · ถอดเสียงกลับมาเทียบบท แล้วเก็บเทคที่ตรงที่สุด
import fs from 'fs'; import { spawnSync } from 'child_process';
import { FOLK } from '../src/game/village.js'; import { spoken, parseTalk, voiceKey } from '../src/game/talk.js';
const KEY = process.env.OPENAI_API_KEY, DIR = 'web/assets/voice', TAKES = +process.env.TAKES || 3, only = process.argv[2]; if (!KEY) throw new Error('ต้องตั้ง OPENAI_API_KEY');
const CAST = {
  'ยายจันทร์': ['sage', 'หญิงชราใจดี เสียงแหบนิด ๆ พูดช้า อบอุ่น'], 'ช่างเพิ่ม': ['onyx', 'ชายร่างใหญ่ เสียงทุ้มห้าว ห้วน มีอารมณ์ขันแห้ง ๆ'], 'ผู้กองเข้ม': ['ash', 'นายทหารวัยกลางคน เสียงหนักแน่น ชัดถ้อยชัดคำ'], 'แม่แสง': ['coral', 'แม่ค้าร่าเริง คล่องแคล่ว เป็นกันเอง'], 'เจ้าหนูต้น': ['nova', 'เด็กชายอายุแปดขวบ เสียงใส ตื่นเต้น'], 'ครูใบลาน': ['fable', 'ครูชราสุขุม พูดเบาและช้า ลึกลับเล็กน้อย'],
  'พรานเขียว': ['echo', 'พรานป่าหนุ่ม พูดเบา ระวังตัว'], 'ป้าอิ่ม': ['shimmer', 'หญิงวัยกลางคน เจ้าของร้านอาหาร เสียงดังฟังชัด ใจดี'], 'หมอเงิน': ['ballad', 'หมอหนุ่มใหญ่ สุภาพ นิ่ง ประชดเล็กน้อย'], 'น้ำค้าง': ['coral', 'หญิงสาวนักดาบ กระตือรือร้น มั่นใจ ซุกซน'], 'ลุงคำ': ['verse', 'ชายชราชาวไร่ พูดเนิบ อารมณ์ดี'], 'เงาไผ่': ['alloy', 'นินจา พูดกระซิบ เรียบเฉย ตลกหน้าตาย'],
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const call = async (url, o) => { for (let i = 0; ; i++) { const r = await fetch('https://api.openai.com/v1/audio/' + url, { method: 'POST', ...o, headers: { Authorization: 'Bearer ' + KEY, ...o.headers } }); if (r.ok) return r; const t = (await r.text()).slice(0, 200); if (i >= 4 || (r.status < 500 && r.status !== 429) || /insufficient_quota/.test(t)) throw new Error(r.status + ' ' + t); await wait(3000 * (i + 1)); } };
const bare = (s) => s.replace(/[\s,.!?"“”ฯๆ]/g, ''), near = (a, b) => { a = bare(a); b = bare(b); let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return 1 - p[b.length] / Math.max(1, a.length, b.length); };
fs.mkdirSync(DIR, { recursive: true }); const all = new Set(), jobs = [], report = [];
for (const [who, , , , , , talk] of FOLK) { const loud = new Set(parseTalk(talk).bark.map((l) => l.x)); for (const x of spoken(talk)) { const k = voiceKey(who, x); all.add(k); if (!fs.existsSync(`${DIR}/${k}.mp3`) && (!only || only === who)) jobs.push([who, x, k, loud.has(x)]); } }
const one = async ([who, x, k, loud]) => {
  const [voice, tone] = CAST[who]; let best = null; for (let i = 0; i < TAKES && !(best?.s >= 0.97); i++) {
    const a = Buffer.from(await (await call('speech', { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'gpt-4o-mini-tts', voice, input: x, response_format: 'wav', instructions: `พูดภาษาไทยกลาง สำเนียงคนไทยแท้ วรรณยุกต์ชัด บทบาท: ${tone}. ${loud ? 'ตะโกนสั้น ๆ ระหว่างต่อสู้' : 'พูดกับคนที่ยืนตรงหน้า เป็นธรรมชาติ ไม่ใช่การอ่าน'}` }) })).arrayBuffer());
    const f = new FormData(); f.set('model', 'gpt-4o-transcribe'); f.set('language', 'th'); f.set('file', new Blob([a], { type: 'audio/wav' }), 'a.wav'); const t = (await (await call('transcriptions', { body: f })).json()).text, s = near(x, t); if (!best || s > best.s) best = { a, s, t };
  }
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', 'pipe:0', '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-17:TP=-2,apad=pad_dur=0.08', '-ac', '1', '-ar', '24000', '-b:a', '48k', '-map_metadata', '-1', `${DIR}/${k}.mp3`], { input: best.a }); if (r.status) throw new Error(String(r.stderr)); report.push([best.s, who, x, best.t]);
};
let i = 0; await Promise.all(Array.from({ length: 4 }, async () => { while (i < jobs.length) await one(jobs[i++]); }));
for (const f of fs.readdirSync(DIR)) if (f.endsWith('.mp3') && !all.has(f.slice(0, -4))) fs.rmSync(`${DIR}/${f}`);
const have = [...all].filter((k) => fs.existsSync(`${DIR}/${k}.mp3`)).sort(); fs.writeFileSync('src/game/voices.js', `// ประโยคที่มีเสียงพากย์แล้ว สร้างโดย tools/voice.mjs อย่าแก้ด้วยมือ\nexport const VOICES = new Set(${JSON.stringify(have).replaceAll('"', "'")});\n`);
for (const [s, w, x, t] of report.sort((a, b) => a[0] - b[0]).filter((q) => q[0] < 0.93)) console.log(s.toFixed(2), w, '|', x, '|', t);
console.log(`อัดใหม่ ${report.length} ประโยค มีเสียง ${have.length}/${all.size} รวม ${(have.reduce((n, k) => n + fs.statSync(`${DIR}/${k}.mp3`).size, 0) / 1024) | 0} KB`);
