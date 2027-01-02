// เสียงสังเคราะห์จากตัวเลข 20 ค่า · ตัวสร้างคลื่นดัดแปลงจาก ZzFX 1.4.1 (c) 2019 Frank Force, MIT github.com/KilledByAPixel/ZzFX
// ต่างจากต้นฉบับ: สุ่มจากเมล็ดได้ จำกัดความยาว และไม่แตะ AudioContext จึงทดสอบได้โดยไม่มีจอ
export const RATE = 44100, MAXS = 3, MAXN = 40;
/** [คีย์, ชื่อ, ค่าเริ่ม, ต่ำสุด, สูงสุด, ขั้น] ลำดับตรงกับ ZzFX */
export const KNOBS = [['vol', 'ความดัง', 1, 0, 2, 0.05], ['rnd', 'สุ่มเสียง', 0.05, 0, 0.5, 0.01], ['hz', 'ระดับเสียง', 220, 20, 3000, 1], ['att', 'ค่อยดัง', 0, 0, 0.5, 0.01], ['sus', 'ค้าง', 0, 0, 1, 0.01], ['rel', 'ค่อยเงียบ', 0.1, 0.01, 1, 0.01], ['shape', 'ทรงคลื่น', 0, 0, 5, 1], ['curve', 'ความโค้ง', 1, 0, 3, 0.05], ['slide', 'ไล่เสียง', 0, -30, 30, 0.5], ['dslide', 'เร่งการไล่', 0, -30, 30, 0.5], ['jump', 'กระโดดเสียง', 0, -1000, 1000, 10], ['jumpT', 'กระโดดเมื่อ', 0, 0, 0.5, 0.01], ['rep', 'ซ้ำทุก', 0, 0, 0.5, 0.01], ['noise', 'เสียงซ่า', 0, 0, 4, 0.1], ['mod', 'เสียงสั่น', 0, 0, 100, 1], ['crush', 'ความหยาบ', 0, 0, 1, 0.01], ['delay', 'เสียงก้อง', 0, 0, 0.5, 0.01], ['susV', 'ดังตอนค้าง', 1, 0, 1, 0.05], ['decay', 'ลดก่อนค้าง', 0, 0, 0.5, 0.01], ['trem', 'ดังเบาสลับ', 0, 0, 1, 0.05], ['filter', 'กรองเสียง', 0, -3000, 3000, 50]];
export const WAVES = ['กลม', 'สามเหลี่ยม', 'ฟันเลื่อย', 'แตก', 'ซ่า', 'เหลี่ยม'];
const at = Object.fromEntries(KNOBS.map((k, i) => [k[0], i])), rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** ค่าที่อ่านจากไฟล์ฉาก: ตัดให้อยู่ในช่วง ค่าที่ไม่ใช่ตัวเลขใช้ค่าเริ่ม · รวมแล้วยาวไม่เกิน MAXS วินาที */
export function cleanZ(v) { const o = KNOBS.map(([, , d, a, b], i) => { const x = Array.isArray(v) && v[i] != null ? +v[i] : NaN; return Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : d; }); o[at.shape] = Math.round(o[at.shape]); return o; }
export const lenOf = (v) => Math.min(MAXS, (v[at.att] || 9 / RATE) + v[at.decay] + v[at.sus] + v[at.rel] + v[at.delay]);
/** เสียงของฉาก {id: {n ชื่อ, v ค่า 21 ช่อง}} */
export function cleanSnds(o) { const r = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const k of Object.keys(o).slice(0, MAXN)) if (/^z_[a-z0-9]{1,12}$/.test(k) && o[k] && typeof o[k] === 'object') r[k] = { n: String(o[k].n || 'เสียงของฉัน').slice(0, 30), v: cleanZ(o[k].v) }; return r; }

/** คลื่นเสียงหนึ่งช่อง −1..1 · rand = ตัวสุ่มระดับเสียง (ต่างกันเล็กน้อยทุกครั้ง) */
export function synth(v, rand = Math.random) {
  let [volume, randomness, frequency, attack, sustain, release, shape, shapeCurve, slide, deltaSlide, pitchJump, pitchJumpTime, repeatTime, noise, modulation, bitCrush, delay, sustainVolume, decay, tremolo, filter] = v;
  const PI2 = Math.PI * 2, abs = Math.abs, sign = (x) => (x < 0 ? -1 : 1), S = RATE; slide *= 500 * PI2 / S / S; const slide0 = slide; frequency *= (1 + randomness * 2 * rand() - randomness) * PI2 / S; let freq0 = frequency;
  let mo = 0, repeat = 0, crush = 0, jump = 1, t = 0, s = 0, r = 1, f, x2 = 0, x1 = 0, y2 = 0, y1 = 0; const w = PI2 * abs(filter) * 2 / S, cos = Math.cos(w), al = Math.sin(w) / 4, a0 = 1 + al, a1 = -2 * cos / a0, a2 = (1 - al) / a0, b0 = (1 + sign(filter) * cos) / 2 / a0, b1 = -(sign(filter) + cos) / a0;
  attack = attack * S || 9; decay *= S; sustain *= S; release *= S; delay *= S; deltaSlide *= 500 * PI2 / S ** 3; modulation *= PI2 / S; pitchJump *= PI2 / S; pitchJumpTime *= S; repeatTime = (repeatTime * S) | 0; const cr = (bitCrush * 100) | 0;
  const length = Math.min(MAXS * S, attack + decay + sustain + release + delay) | 0, b = new Float32Array(length);
  for (let i = 0; i < length; b[i++] = s * volume) {
    if (!cr || !(++crush % cr)) {
      s = shape > 4 ? (((t / PI2) % 1) < shapeCurve / 2 ? 1 : -1) : shape > 3 ? Math.sin(t ** 3) : shape > 2 ? Math.max(Math.min(Math.tan(t), 1), -1) : shape > 1 ? 1 - (((2 * t / PI2) % 2) + 2) % 2 : shape ? 1 - 4 * abs(Math.round(t / PI2) - t / PI2) : Math.sin(t);
      const env = i < attack ? i / attack : i < attack + decay ? 1 - ((i - attack) / decay) * (1 - sustainVolume) : i < attack + decay + sustain ? sustainVolume : i < length - delay ? (length - i - delay) / release * sustainVolume : 0;
      s = (repeatTime ? 1 - tremolo + tremolo * Math.sin(PI2 * i / repeatTime) : 1) * (shape > 4 ? s : sign(s) * abs(s) ** shapeCurve) * Math.max(0, env);
      if (delay && volume) s = s / 2 + (delay > i ? 0 : (i < length - delay ? 1 : (length - i) / delay) * b[(i - delay) | 0] / 2 / volume);
      if (filter) { const y = b0 * x2 + b1 * x1 + b0 * s - a2 * y2 - a1 * y1; x2 = x1; x1 = s; y2 = y1; y1 = s = y; }
    }
    f = (frequency += slide += deltaSlide) * Math.cos(modulation * mo++); r = (r * 48271) % 2147483647; t += f + f * noise * (r / 2 ** 30 - 1);
    if (jump && ++jump > pitchJumpTime) { frequency += pitchJump; freq0 += pitchJump; jump = 0; }
    if (repeatTime && !(++repeat % repeatTime)) { frequency = freq0; slide = slide0; jump ||= 1; }
  }
  for (let i = 0; i < length; i++) b[i] = Number.isFinite(b[i]) ? Math.max(-1, Math.min(1, b[i])) : 0; for (let i = 0; i < 64 && i < length; i++) b[length - 1 - i] *= i / 64; return b;
}

/** แบบเสียงที่สุ่มได้: ชื่อ → ฟังก์ชันคืนค่าบางช่อง */
export const KINDS = {
  coin: ['เก็บของ', (r) => ({ hz: 500 + r() * 700, sus: 0.03 + r() * 0.08, rel: 0.15 + r() * 0.2, shape: r() < 0.5 ? 1 : 0, curve: 1 + r(), jump: 150 + r() * 400, jumpT: 0.04 + r() * 0.05 })],
  laser: ['ยิงเลเซอร์', (r) => ({ hz: 600 + r() * 900, sus: 0.02 + r() * 0.06, rel: 0.08 + r() * 0.15, shape: 1 + Math.floor(r() * 2), curve: 0.5 + r(), slide: -4 - r() * 12, dslide: r() * 3 })],
  boom: ['ระเบิด', (r) => ({ vol: 1.5, hz: 40 + r() * 70, att: 0.01, sus: 0.08 + r() * 0.15, rel: 0.35 + r() * 0.5, shape: 4, curve: 1 + r(), slide: -r() * 2, noise: 0.5 + r() * 1.5, crush: r() * 0.25, filter: 300 + r() * 900 })],
  power: ['เพิ่มพลัง', (r) => ({ hz: 160 + r() * 260, att: 0.03, sus: 0.15 + r() * 0.2, rel: 0.2 + r() * 0.3, shape: Math.floor(r() * 2), curve: 1, slide: 2 + r() * 5, jump: 40 + r() * 140, jumpT: 0.05 + r() * 0.06, rep: 0.06 + r() * 0.08 })],
  hit: ['โดนตี', (r) => ({ vol: 1.3, hz: 90 + r() * 200, sus: 0.01 + r() * 0.03, rel: 0.08 + r() * 0.12, shape: 2 + Math.floor(r() * 3), curve: 1 + r(), slide: -3 - r() * 6, noise: r() * 1.5 })],
  jump: ['กระโดด', (r) => ({ hz: 180 + r() * 200, att: 0.01, sus: 0.03 + r() * 0.05, rel: 0.1 + r() * 0.12, shape: r() < 0.6 ? 0 : 1, curve: 1 + r() * 0.6, slide: 5 + r() * 10 })],
  blip: ['ปุ่มกด', (r) => ({ vol: 0.8, hz: 300 + r() * 900, sus: 0.01 + r() * 0.02, rel: 0.02 + r() * 0.05, shape: Math.floor(r() * 3), curve: 0.8 + r() })],
  magic: ['เวท', (r) => ({ hz: 250 + r() * 500, att: 0.06 + r() * 0.1, sus: 0.15 + r() * 0.25, rel: 0.3 + r() * 0.4, shape: 0, curve: 1 + r(), slide: (r() - 0.3) * 4, mod: 4 + r() * 25, delay: 0.06 + r() * 0.12, trem: r() * 0.4, rep: 0.05 + r() * 0.1 })],
  odd: ['แปลก ๆ', (r) => ({ hz: 50 + r() * 1200, att: r() * 0.1, sus: r() * 0.3, rel: 0.05 + r() * 0.5, shape: Math.floor(r() * 6), curve: r() * 2, slide: (r() - 0.5) * 20, dslide: (r() - 0.5) * 8, jump: (r() - 0.5) * 800, jumpT: r() * 0.15, rep: r() < 0.5 ? r() * 0.15 : 0, noise: r() < 0.4 ? r() * 2 : 0, mod: r() < 0.4 ? r() * 60 : 0, crush: r() < 0.3 ? r() * 0.5 : 0 })],
};
export function roll(kind, seed) { const K = Object.hasOwn(KINDS, kind) ? KINDS[kind] : KINDS.odd, o = K[1](rng(seed)), v = KNOBS.map((k) => k[2]); for (const k in o) v[at[k]] = Math.round(o[k] / KNOBS[at[k]][5]) * KNOBS[at[k]][5]; return cleanZ(v.map((x) => +x.toFixed(4))); }
/** ขยับค่าเดิมเล็กน้อย ได้เสียงพี่น้อง */
export function vary(v, seed) { const r = rng(seed); return cleanZ(v.map((x, i) => { const [k, , , a, b] = KNOBS[i]; return k === 'vol' || k === 'shape' || (!x && r() < 0.85) ? x : +(x + (r() - 0.5) * (x ? Math.abs(x) * 0.5 : (b - a) * 0.04)).toFixed(4); })); }
/** ไฟล์ WAV 16 บิต */
export function wav(b) { const o = new DataView(new ArrayBuffer(44 + b.length * 2)), T = (p, s) => [...s].forEach((c, i) => o.setUint8(p + i, c.charCodeAt(0))); T(0, 'RIFF'); o.setUint32(4, 36 + b.length * 2, true); T(8, 'WAVEfmt '); o.setUint32(16, 16, true); o.setUint16(20, 1, true); o.setUint16(22, 1, true); o.setUint32(24, RATE, true); o.setUint32(28, RATE * 2, true); o.setUint16(32, 2, true); o.setUint16(34, 16, true); T(36, 'data'); o.setUint32(40, b.length * 2, true); b.forEach((v, i) => o.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true)); return o.buffer; }
