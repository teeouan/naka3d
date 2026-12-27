// ชื่อของในคลังที่อ่านจาก library.js โดยตรง ใช้ในเทสต์แผนที่
import fs from 'fs'; import { TREES } from '../src/engine/tree.js';
const s = fs.readFileSync(new URL('../src/game/library.js', import.meta.url), 'utf8');
export const LIB_KEYS = new Set(['LAND', 'KEEP', 'DUSK'].flatMap((t) => [...s.split(`const ${t} = {`)[1].split('};')[0].matchAll(/(?:^|[\s,{])([A-Za-z_0-9]+): \['/g)].map((m) => m[1])));
for (const k in TREES) LIB_KEYS.add(k);
// ของกลไกที่ปั้นในโค้ด (ป้ายไม้ คันโยก) อยู่อีกตาราง
for (const k of ['sign', 'lever_base', 'lever']) if (new RegExp(`\\n  ${k}: \\['`).test(s)) LIB_KEYS.add(k);
