// ย่อท่าจาก Ajian Motion (ส่วนข้อมูลท่าเป็น MIT) ให้อยู่ในรูปแบบเดียวกับคลังท่ากีฬา: 22 ข้อ 30 เฟรม/วิ
//   node tools/ajian.mjs <โฟลเดอร์ ajian-motion> [องศาที่ยอมให้เพี้ยน]
// ต้นทาง github.com/Ajian-Motion/ajian-motion commit f2fcfed · อ่านแค่ rig.json กับ Motions/JSON ไม่แตะไฟล์ตัวละคร (สัญญาคนละฉบับ) · ชื่อไทยอยู่ใน tools/ajian-th.json
import fs from 'fs'; import { rigOf, toCan, fromCan, slerp } from '../src/engine/rig.js'; import { BONES, packClip, sportModel } from '../src/engine/sportclip.js';
const D = process.argv[2], TOL = +(process.argv[3] || 1), OUT = 'web/assets/ajian/', js = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')), RIG = js(D + '/rig.json'), TH = js('tools/ajian-th.json');
// ต้นทางให้ +x เป็นขวาของตัวละคร ของเรา +x เป็นซ้าย จึงกลับแกน x ทั้งตำแหน่งและการหมุน
const ID = { Hips: 1, Spine: 2, Spine1: 3, Neck: 4, Head: 5, LeftShoulder: 6, LeftArm: 7, LeftForeArm: 8, LeftHand: 9, RightShoulder: 32, RightArm: 33, RightForeArm: 34, RightHand: 35, LeftUpLeg: 69, LeftLeg: 70, LeftFoot: 71, LeftToeBase: 72, RightUpLeg: 83, RightLeg: 84, RightFoot: 85, RightToeBase: 86 };
const NM = Object.keys(ID), at = Object.fromEntries(RIG.ids.map((id, i) => [id, i])), rest = (id) => { const p = RIG.rest[id]; return [-p[0], p[1], p[2]]; }, par = (id) => (Array.isArray(RIG.parent) ? RIG.parent[id] : RIG.parent[String(id)]);
const J = NM.map((name) => { const id = ID[name], p = par(id), a = rest(id), b = p ? rest(p) : [0, 0, 0]; return { name, parent: p ? NM.findIndex((n) => ID[n] === p) : -1, t: a.map((v, c) => v - b[c]), r: [0, 0, 0, 1], s: [1, 1, 1] }; });
const src = rigOf({ skin: { joints: J, pal: [], names: new Map(J.map((x, i) => [x.name, i])) }, clips: {}, geo: null, scale: 1, lift: 0 }), dst = rigOf(sportModel()); if (!src || J.some((x, i) => i && x.parent < 0)) throw new Error('โครงต้นทางไม่ตรงกับที่รู้จัก');
const FING = { Left: [22, 10, 13, 16, 19], Right: [48, 36, 39, 42, 45] }, ang = (q) => 2 * Math.acos(Math.min(1, Math.abs(q[3])));
/** ไฟล์ท่า → { q, p, dur, grip } บนโครง BONES */
export function read(file) {
  const j = js(file), P = j.poses, n = P.length, dur = j.duration, M = Math.max(2, Math.round(dur * 30) + 1), q = [], p = [], rot = (f, id) => { const o = 3 + at[id] * 4; return [f[o], -f[o + 1], -f[o + 2], f[o + 3]]; }; let low = 9, high = -9;
  for (let m = 0; m < M; m++) { const x = m / (M - 1) * (n - 1), i = Math.min(n - 2, Math.floor(x)), u = x - i, A = P[i], B = P[i + 1], t = src.t0.slice(), r = src.r0.slice(); t.set([-(A[0] + (B[0] - A[0]) * u), A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u], 0); NM.forEach((k, b) => r.set(slerp(rot(A, ID[k]), rot(B, ID[k]), u), b * 4)); const can = toCan(src, t, r), o = fromCan(dst, can), f = Math.min(can.a.L[1], can.a.R[1]); q.push(BONES.map((_, b) => [...o.r.subarray(b * 4, b * 4 + 4)])); p.push([...o.t.subarray(0, 3)]); low = Math.min(low, f); high = Math.max(high, f); }
  const grip = ['Left', 'Right'].flatMap((s) => [...FING[s].map((a, f) => { const v = P.map((fr) => [0, 1, 2].reduce((w, k) => w + ang(rot(fr, a + k)), 0)).sort((x, y) => x - y)[Math.floor(n * 0.75)]; return Math.min(1, v / (f ? 3.9 : 1.4)); }), 0]);
  return { q, p, dur, grip, hit: 0, uneven: high - low > 0.22, gear: Object.keys(j.props || {}).some((k) => k !== 'environment' && k !== 'terrain') };
}
if (process.argv[1].endsWith('ajian.mjs')) {
  const csv = fs.readFileSync(D + '/Motions/index.csv', 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).slice(1).map((l) => l.split(',')), files = {}, cats = new Map(), num = {}; let n = 0, raw = 0; const PLAY = new Set(TH.play);
  for (const [id, en] of csv) {
    const [dir, name] = id.split('/'), c = TH.dirs[dir]; if (!c) throw new Error('ยังไม่มีชื่อหมวดไทยของ ' + dir); const f = `${D}/Motions/JSON/${id}.json`, o = read(f), b = packClip(o, TOL), g = PLAY.has(id) ? 'play' : c[0], l = (files[g] ||= { n: 0, l: [] }), G = TH.groups[c[0]]; raw += fs.statSync(f).size;
    const th = TH.moves[id] || `${c[1]} แบบ ${(num[dir] = (num[dir] || 0) + 1)}`; if (!cats.has(c[0])) cats.set(c[0], { en: c[0], th: G, m: [] }); cats.get(c[0]).m.push([`aj_${dir}_${name}`.toLowerCase(), en.replace(/ · \w+$/, '') + ' ' + name, (o.gear ? 2 : 0) | (o.uneven ? 16 : 0), g, l.n, b.length, 0, th]); l.l.push(b); l.n += b.length; n++;
  }
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true }); const gs = Object.keys(files), S = Object.keys(TH.groups).map((k) => cats.get(k)); for (const g of gs) fs.writeFileSync(OUT + g + '.bin', Buffer.concat(files[g].l)); for (const s of S) for (const m of s.m) m[3] = gs.indexOf(m[3]);
  const ids = S.flatMap((s) => s.m.map((m) => m[0])), lab = S.flatMap((s) => s.m.map((m) => m[7])), dup = (l) => l.filter((x, i) => l.indexOf(x) !== i); if (dup(ids).length || dup(lab).length) throw new Error('ชื่อซ้ำ ' + [...dup(ids), ...dup(lab)].join());
  fs.writeFileSync(OUT + 'index.json', JSON.stringify({ by: 'Ajian Motion contributors, MIT (motion data)', kind: 'เคลื่อนไหว', files: gs, sports: S })); fs.copyFileSync(D + '/LICENSE', OUT + 'LICENSE.txt'); console.log({ clips: n, groups: S.map((s) => `${s.th} ${s.m.length}`), KB: gs.map((g) => `${g} ${(files[g].n / 1024) | 0}`).join(), from: (raw / 1e6).toFixed(0) + ' MB' });
}
