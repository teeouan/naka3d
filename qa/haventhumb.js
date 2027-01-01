// ทำแผ่นรูปย่อของสมจริง web/assets/haven/thumbs.webp (8x5 ช่อง ช่องละ 112)   node qa/shot.mjs 1280 720 "scene=blank&fresh&tiny&q=low" qa/haventhumb.js
import fs from 'fs'; import sharp from 'sharp'; import { HAVEN } from '../src/game/haven.js';
export default async ({ ev }) => {
  const l = []; for (const [i, k] of Object.keys(HAVEN).entries()) { const u = await ev(`(async()=>{const A=__naka;await A.haven('${k}');return A.R.thumb(A.W.defs.get('${k}').model,112,null).toDataURL('image/png')})()`); l.push({ input: Buffer.from(u.split(',')[1], 'base64'), left: i % 8 * 112, top: (i >> 3) * 112 }); }
  const b = await sharp({ create: { width: 896, height: 560, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(l).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toBuffer(); fs.writeFileSync('web/assets/haven/thumbs.webp', b); console.log('thumbs', l.length, (b.length / 1024) | 0, 'KB');
};
