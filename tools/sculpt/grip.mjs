// ทิศที่อาวุธในมือขวาชี้ในท่าพักของนารา คิดจากโครงที่ท่าอาวุธในคลังใช้   node tools/sculpt/grip.mjs → ค่า SPD ของ nara.mjs
import fs from 'fs'; import { World } from '../../src/engine/world.js'; import { loadLibrary } from '../../src/game/library.js'; import { rigOf } from '../../src/engine/rig.js'; import { parseGLB, buildModels } from '../../src/engine/gltf.js'; import { qRot, qConj, qMul, norm } from '../../src/engine/math.js';
const rd = async (f) => { const b = fs.readFileSync(`web/assets/${f.includes('.') ? f : f + '.glb'}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, W = new World(); await loadLibrary(W, null, rd);
const m = W.sets.get('p_volt').model, A = rigOf(m), N = rigOf([buildModels(parseGLB(await rd('nara')))].flat()[0]); console.log('ข้อที่จับคู่ได้', Object.keys(N.j).length, N.j);
for (const [n, ax] of [['x', [1, 0, 0]], ['y', [0, 1, 0]], ['z', [0, 0, 1]]]) { const g = qRot(qMul(A.al.slR, qMul(A.Ci, A.G0[A.j.slR])), ax), d = qRot(qMul(N.C, qConj(N.al.slR)), g); console.log(n, norm(d).map((v) => v.toFixed(3)).join(',')); }
process.exit(0);
