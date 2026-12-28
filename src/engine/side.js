// มุมข้าง: ฉากแบ่งเป็นระยะ ไกลซีด ใกล้เข้ม หมอกหนาที่โคน · ไม่แตะ WebGL
// หลักการจัดชั้นและโทนสีเรียนจาก pixel-map-art โดย TuqL3 (MIT ดู web/licenses.txt) เขียนใหม่เป็นฉาก 3 มิติ ไม่ได้ใช้โค้ดหรือภาพของเขา
import { hex3, norm } from './math.js';
/** [ชื่อ, ฟ้าบน, หมอก, พื้นสะท้อน, แสงหลัก, แรง, แสงฟุ้ง, exposure] ลำดับ = env.side 1 2 3 */
export const TONES = [null, ['ป่าเช้า', '#7d9c62', '#d6d79a', '#3c4a2c', '#ffeab0', 8.4, '#fff0a0', 0.95], ['หนองม่วง', '#4a3c78', '#c79fc4', '#3a2c48', '#ffd0dc', 5.6, '#ffc0e0', 1.12], ['ผาหิมะ', '#6f9ad0', '#e6cfd6', '#5c6c88', '#fff0ea', 7.6, '#ffd8d0', 0.95]];
export const toneOf = (env) => TONES[Math.round(env?.side || 0)] || null;
/** ฟ้าของมุมข้าง: แสงมาจากซ้ายบนฝั่งคนดูเสมอ ตัวละครจึงไม่ย้อนแสง */
export function sideSky(env) { const t = toneOf(env); return t && { zen: hex3(t[1]), hor: hex3(t[2]), gnd: hex3(t[3]), sun: hex3(t[4]).map((v) => v * t[5]), glow: hex3(t[6]).map((v) => v * 0.5), exp: t[7], amb: 0.9, dir: norm([-0.55, 0.66, 0.52]), day: true, stars: 0 }; }
/** หมอกตอนเล่น: [ความหนา, บางลงตามความสูงแค่ไหน] */
export const sideFog = (env) => [6.2 * env.fog, 0.1];
