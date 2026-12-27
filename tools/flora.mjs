// อบพรรณไม้เมืองร้อนจาก TreeGen (MIT, https://github.com/SamG-Coder/ProcThreeTree) เป็น web/assets/flora.glb
// TreeGen และ three ใช้แค่ตอนอบ ไม่เข้าไปอยู่ในเอนจิ้น
//   git clone https://github.com/SamG-Coder/ProcThreeTree && (cd ProcThreeTree && npm i three@0.187.0)
//   TREEGEN=./ProcThreeTree node tools/flora.mjs [ชื่อ,ชื่อ] [ไฟล์ออก]
// ในไฟล์: หนึ่ง node ต่อหนึ่งระยะ ชื่อ <ต้น>.0 ใกล้ · .1 กลาง · .2 ไกล  วัสดุสองตัวต่อต้น: ใบ (ตัดขอบด้วยภาพ) และเปลือกไม้
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'; import sharp from 'sharp';
import { Document, NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, reorder, quantize, meshopt, prune, unpartition } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const SRC = path.resolve(process.env.TREEGEN || 'ProcThreeTree', 'src'), load = (f) => import(pathToFileURL(path.join(SRC, f)));
const { createTree } = await load('index.js'), { createMeshLOD } = await load('lod.js');
/** ชื่อในคลัง: [พันธุ์ใน TreeGen, เลขสุ่ม, ความละเอียดใกล้/กลาง/ไกล, ขนาดภาพใบ, ค่าเสริม] */
const TINT = 2.25; // สีจุดของ TreeGen เกิน 1 ได้ เก็บหารไว้ แล้ว src/game/flora.js คูณคืน (ค่าต้องตรงกัน)
const LIST = {
  coconut: ['Coconut Palm', 7, [0.05, 0.02, 0.01], 512], banana: ['Banana', 7, [0.12, 0.06, 0.03], 512], banyan: ['Indian Banyan', 7, [0.045, 0.015, 0.004], 512], bodhi: ['Sacred Fig', 7, [0.045, 0.015, 0.004], 512],
  mango: ['Mango', 7, [0.03, 0.01, 0.004], 512], poinciana: ['Royal Poinciana', 7, [0.045, 0.015, 0.004], 512], palash: ['Flame of the Forest', 7, [0.1, 0.03, 0.01], 512], canepalm: ['Golden Cane Palm', 7, [0.02, 0.01, 0.005], 512],
  mangrove: ['Red Mangrove', 7, [0.08, 0.02, 0.01], 512], hibiscus: ['Hawaiian Hibiscus', 7, [0.1, 0.03, 0.01], 512], sugarcane: ['Sugarcane', 7, [0.1, 0.03, 0.01], 256], monstera: ['Monstera', 7, [0.15, 0.05, 0.02], 512],
  taro: ['Giant Water Taro', 7, [0.3, 0.1, 0.03], 512], lotus: ['Sacred Lotus', 7, [0.3, 0.1, 0.03], 512], strelitzia: ['Bird of Paradise', 7, [0.25, 0.08, 0.03], 512],
};
/** พันธุ์ที่สีเดิมเข้มเกินไปในแสงของเรา */
const GAIN = { monstera: [2.6, 1.9, 1.1], strelitzia: [1.05, 1.1, 0.75], lotus: [1, 1.05, 0.8], mango: [1.2, 1.75, 0.75], bodhi: [0.8, 1.5, 0.8], hibiscus: [0.72, 0.92, 0.8] };
const only = process.argv[2]?.split(',').filter(Boolean), out = process.argv[3] || 'web/assets/flora.glb';
const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene();
const image = async (tex, size, name, alpha) => {
  const { data, width: w, height: h } = tex.image, raw = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  const s = sharp(raw, { raw: { width: w, height: h, channels: 4 } }); if (size < w) s.resize(size, size, { kernel: 'lanczos3' }); if (!alpha) s.removeAlpha();
  return doc.createTexture(name).setImage(new Uint8Array(await s.webp({ quality: 82, alphaQuality: 90, effort: 6 }).toBuffer())).setMimeType('image/webp');
};
const acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buf);
/** กิ่งปลายที่เล็กกว่าหนึ่งพิกเซลเห็นเป็นจุดดำรอบพุ่ม: หาเส้นกิ่งจากดัชนีที่ต่อกัน แล้วทิ้งทั้งเส้นถ้าหน้าตัดเล็กกว่า lim */
const noTwigs = (g, lim) => {
  const I = g.index.array.subarray(0, g.index.count), p = g.attributes.position, up = new Int32Array(p.count).map((_, i) => i), top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, D = (a, b) => Math.hypot(p.getX(a) - p.getX(b), p.getY(a) - p.getY(b), p.getZ(a) - p.getZ(b)), S = new Map();
  for (let i = 0; i < I.length; i += 3) { up[top(I[i + 1])] = top(I[i]); up[top(I[i + 2])] = top(I[i]); }
  for (let i = 0; i < I.length; i += 3) { const k = top(I[i]), s = S.get(k) || [0, 0]; s[0] += Math.min(D(I[i], I[i + 1]), D(I[i + 1], I[i + 2]), D(I[i + 2], I[i])); s[1]++; S.set(k, s); }
  const out = []; for (let i = 0; i < I.length; i += 3) { const [a, n] = S.get(top(I[i])); if (a / n >= lim) out.push(I[i], I[i + 1], I[i + 2]); } return { idx: Uint32Array.from(out), rods: S.size, kept: [...S.values()].filter(([a, n]) => a / n >= lim).length };
};
/** ตัดจุดที่ไม่ได้ใช้ และใส่ช่องสีที่ 4: ใบ = 1 (ไหวตามลม) ไม้ = 0 */
const prim = (g, mat, leaf, mid, gain = [1, 1, 1], pick = null) => {
  const A = g.attributes, src = pick || (g.index ? g.index.array.subarray(0, g.index.count) : Uint32Array.from({ length: A.position.count }, (_, i) => i)); if (!src.length) return null;
  const map = new Map(), idx = new Uint32Array(src.length); src.forEach((v, i) => { let k = map.get(v); if (k === undefined) map.set(v, (k = map.size)); idx[i] = k; });
  const n = map.size, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Uint8Array(n * 4); let over = 0;
  for (const [v, k] of map) {
    for (let c = 0; c < 3; c++) { P[k * 3 + c] = A.position.getComponent(v, c); N[k * 3 + c] = A.normal.getComponent(v, c); const q = (A.color ? A.color.getComponent(v, c) : 1) * gain[c]; if (q > 1) over = Math.max(over, q); C[k * 4 + c] = Math.round(Math.min(1, Math.max(0, q / TINT)) * 31) * 255 / 31; }
    if (leaf) { // ทิศใบ: เกลี่ยตามทรงพุ่มและยกขึ้นหาฟ้า ด้านเงาจึงไม่ดำ
      const d = [0, 1, 2].map((c) => P[k * 3 + c] - mid[c]), q = Math.hypot(...d) || 1, s = Math.hypot(N[k * 3], N[k * 3 + 1], N[k * 3 + 2]) || 1; for (let c = 0; c < 3; c++) N[k * 3 + c] = N[k * 3 + c] / s * 0.3 + d[c] / q * 0.7 + (c === 1 ? 0.45 : 0);
    }
    const l = Math.hypot(N[k * 3], N[k * 3 + 1], N[k * 3 + 2]); if (l > 1e-6) for (let c = 0; c < 3; c++) N[k * 3 + c] = Math.round(N[k * 3 + c] / l * 15) / 15; else N[k * 3 + 1] = 1;
    for (let c = 0; c < 2; c++) { const q = A.uv.getComponent(v, c); U[k * 2 + c] = leaf ? q : Math.round(q * 64) / 64; } C[k * 4 + 3] = leaf ? 255 : 0;
  }
  return { over, n: idx.length / 3, p: doc.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', idx)).setAttribute('POSITION', acc('VEC3', P)).setAttribute('NORMAL', acc('VEC3', N)).setAttribute('TEXCOORD_0', acc('VEC2', U)).setAttribute('COLOR_0', acc('VEC4', C).setNormalized(true)) };
};
for (const [key, [species, seed, steps, size, o]] of Object.entries(LIST)) {
  if (only?.length && !only.includes(key)) continue;
  const tree = createTree({ species, seed, ...o }), { bark, leaf } = tree.maps, log = []; const fg = tree.children[1].geometry; fg.computeBoundingBox(); const { min: a, max: z } = fg.boundingBox, mid = [(a.x + z.x) / 2, a.y + (z.y - a.y) * 0.25, (a.z + z.z) / 2];
  const ml = doc.createMaterial(key + ' ใบ').setBaseColorTexture(await image(leaf.albedo, size, key + '-leaf', true)).setAlphaMode('MASK').setAlphaCutoff(0.43).setDoubleSided(true).setMetallicFactor(0).setRoughnessFactor(0.72); let mb = null;
  for (let i = 0; i < 3; i++) {
    const L = createMeshLOD(tree, steps[i]), mesh = doc.createMesh(`${key}.${i}`), row = [];
    const w = L.children[0].geometry, f = L.children[1].geometry;
    if ((w.index?.count || 0) > 0) { mb ||= doc.createMaterial(key + ' เปลือกไม้').setBaseColorTexture(await image(bark.albedo, 256, key + '-bark')).setNormalTexture(await image(bark.normal, 256, key + '-bark-n')).setMetallicFactor(0).setRoughnessFactor(0.92); const cut = noTwigs(w, (z.y - 0) * 0.0022), q = prim(w, mb, false, null, undefined, cut.idx); log.push(`กิ่ง ${cut.kept}/${cut.rods}`); if (q) { mesh.addPrimitive(q.p); row.push(q); } }
    const q = prim(f, ml, true, mid, GAIN[key]); if (q) { mesh.addPrimitive(q.p); row.push(q); }
    scene.addChild(doc.createNode(`${key}.${i}`).setMesh(mesh)); log.push(row.map((r) => r.n).join('+')); const ov = Math.max(...row.map((r) => r.over)); if (ov > TINT) log.push('สีเกิน ' + ov.toFixed(2)); L.dispose();
  }
  console.log(key.padEnd(11), species.padEnd(20), log.join(' | ')); tree.dispose();
}
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
await doc.transform(weld(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 12, quantizeNormal: 8, quantizeTexcoord: 10, quantizeColor: 8 }), prune(), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 12, quantizeNormal: 8, quantizeTexcoord: 10, quantizeColor: 8 }), unpartition());
const b = await io.writeBinary(doc); fs.writeFileSync(out, b); console.log(out, (b.length / 1024) | 0, 'KB', 'ภาพ', (doc.getRoot().listTextures().reduce((s, t) => s + t.getImage().length, 0) / 1024) | 0, 'KB');
