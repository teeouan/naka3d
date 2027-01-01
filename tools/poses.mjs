// ย่อคลังท่านิ่งจาก Karada Pose (CC0) เป็นท่ากลางของริกเรา
//   node tools/poses.mjs <โฟลเดอร์ karada-pose>
// ต้นทาง github.com/hanageruge/karada-pose commit ed4169b · ชื่อไทยอยู่ใน tools/poses-th.json · three.js ของต้นทางใช้เฉพาะตอนแปลง ไม่ติดไปกับเกม
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
import { rigOf, toCan } from '../src/engine/rig.js'; import { BONES } from '../src/engine/sportclip.js'; import { qMul, qConj, qNorm } from '../src/engine/math.js'; import { packPoses, DOTS } from '../src/game/poses.js';
const D = path.resolve(process.argv[2]), imp = (f) => import(pathToFileURL(`${D}/${f}`).href), json = (f) => JSON.parse(fs.readFileSync(`${D}/data/${f}`, 'utf8')), TH = fs.existsSync('tools/poses-th.json') ? JSON.parse(fs.readFileSync('tools/poses-th.json', 'utf8')) : {};
await imp('test/three.mjs'); const { Figure } = await imp('model/figure.js'), { Quaternion, Vector3, Matrix4 } = await import(pathToFileURL(`${D}/vendor/three.module.min.js`).href);
const fig = await Figure.load('woman', json), B = fig.body, MAP = ['root', 'spine04', 'spine03', 'spine01', 'neck02', 'head', ...['L', 'R'].flatMap((s) => ['clavicle', 'upperarm01', 'lowerarm01', 'wrist'].map((b) => `${b}.${s}`)), ...['L', 'R'].flatMap((s) => ['upperleg01', 'lowerleg01', 'foot', 'toe2-1'].map((b) => `${b}.${s}`))], ix = MAP.map((n) => { if (B.ix[n] === undefined) throw new Error('ไม่มีกระดูก ' + n); return B.ix[n]; });
const H = ix.map((i) => B.H[i].toArray()), names = new Map(BONES.map((b, i) => [b[0], i])), model = { skin: { joints: BONES.map(([name, parent], i) => ({ name, parent, t: parent < 0 ? H[i] : H[i].map((v, c) => v - H[parent][c]), r: [0, 0, 0, 1], s: [1, 1, 1] })), pal: [], names }, clips: {}, geo: null, scale: 1, lift: 0 }, R = rigOf(model);
const q = new Quaternion(), p = new Vector3(), s = new Vector3(), { poses } = json('poses.json'), out = [], rows = []; let bad = 0;
for (const row of poses) {
  fig.setPose(row); fig.toFloor(row); const G = ix.map((i) => { B.m[i].decompose(p, q, s); return qNorm(q.toArray()); }), O = ix.map((i) => B.O[i].toArray()), t = R.t0.slice(), r = R.r0.slice(); t.set(O[0], 0); BONES.forEach(([, par], i) => r.set(par < 0 ? G[i] : qNorm(qMul(qConj(G[par]), G[i])), i * 4));
  const can = toCan(R, t, r); if (![...can.h, ...Object.values(can.q).flat()].every(Number.isFinite)) { bad++; continue; } const fist = row.fist || '', grip = (k) => (fist.includes(k) ? 1 : Math.min(1, Math.max(0, fig.pose.grip[k] * 2.6)));
  const a = -(row.view || 0) * Math.PI / 180, dots = DOTS.map((n) => { const o = O[names.get(n)]; return [o[0] * Math.cos(a) + o[2] * Math.sin(a), o[1]]; }); out.push({ can, grip: [grip('L'), grip('R')], dots, air: !!row.air });
  const g = row.cat === 'action' ? (row.sub?.includes('fight') ? 'fight' : 'action') : row.cat; rows.push([row.id.replace('/', '-'), g, row.en, TH[row.id] || '', row.words.split(' ').filter((w) => /^[a-z]/.test(w)).join(' '), row.missing?.en || '', row.air ? 1 : 0]);
}
fs.mkdirSync('web/assets/poses', { recursive: true }); const b = packPoses(out); fs.writeFileSync('web/assets/poses/poses.bin', b); fs.writeFileSync('web/assets/poses/index.json', JSON.stringify({ from: 'Karada Pose by @hanageruge (CC0)', poses: rows })); console.log(rows.length, 'ท่า เสีย', bad, b.length, 'ไบต์', fs.statSync('web/assets/poses/index.json').size);
