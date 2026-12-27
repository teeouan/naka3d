// ตัวประกอบตัวละคร: อ่าน .kit แล้วต่อชิ้นส่วน เปลี่ยนสี ปรับสัดส่วน ได้โมเดลพร้อมกระดูก · ไม่แตะ WebGL
import { mMul, mInv, mTRS, mPoint } from './math.js';
import { boundsOf } from './gltf.js';
import { Animator } from './anim.js';

export const SLOT = ['keep', 'skin', 'hair', 'main', 'alt', 'metal', 'leather', 'eye'];
const lin = Float32Array.from({ length: 256 }, (_, i) => Math.pow(i / 255, 2.2)), mat = (name, metal, rough) => ({ name, base: [1, 1, 1, 1], metal, rough, map: null, mr: null, nm: null, nmScale: 1, em: [0, 0, 0], emMap: null, cut: 0, blend: false, two: false, gl: null });
const PATH = { r: 'rotation', t: 'translation', s: 'scale' }, RIGID_CAPE = /^cape\.(knight|barb|mage|rogue|srogue)$/;
/** ร่างเบา: ยุบจุดที่อยู่ช่องเดียวกันเป็นจุดเดียว ใช้จุดชุดเดิม เพิ่มแค่รายการสามเหลี่ยม */
export function coarse(t, pos, s) { const M = new Map(), rep = new Map(), at = (i) => { let r = rep.get(i); if (r === undefined) { const k = Math.round(pos[i * 3] / s) + ',' + Math.round(pos[i * 3 + 1] / s) + ',' + Math.round(pos[i * 3 + 2] / s); r = M.get(k); if (r === undefined) M.set(k, (r = i)); rep.set(i, r); } return r; }, o = []; for (let i = 0; i < t.length; i += 3) { const a = at(t[i]), b = at(t[i + 1]), c = at(t[i + 2]); if (a !== b && b !== c && a !== c) o.push(a, b, c); } return o; }
export class Kit {
  constructor(buf) {
    const dv = new DataView(buf); if (buf.byteLength < 12 || dv.getUint32(0, false) !== 0x4e4b4954) throw new Error('ไฟล์ตัวละครเสีย'); const n = dv.getUint32(4, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))); this.o = 8 + n; this.buf = buf; this.j = j; this.joints = j.joints || []; this.parts = j.parts; this.cache = new Map();
    this.map = null; this.ibm = this.joints.map((_, i) => this.arr(Float32Array, j.ibm + i * 64, 16)); this.clips = {};
    for (const [k, c] of Object.entries(j.clips || {})) this.clips[k] = { dur: c.dur, ch: c.ch.map(([ji, p, cnt, to, vo]) => ({ node: j.joints[ji].name, path: PATH[p], times: Float32Array.from(this.arr(Uint16Array, to, cnt), (v) => v / 1000), vals: p === 'r' ? Float32Array.from(this.arr(Int16Array, vo, cnt * 4), (v) => v / 32767) : this.arr(Float32Array, vo, cnt * 3).slice(), step: false })) };
    // ผ้าคลุมแบบแข็งได้ข้อต่อของตัวเอง จะได้สะบัดตามการเคลื่อนไหว
    const ch = this.joints.findIndex((x) => x.name === 'chest'); this.cape = -1; if (ch >= 0 && Object.keys(j.parts).some((k) => RIGID_CAPE.test(k))) { const p = this.part('cape.knight').p; let y = -1e9, z = 0, c = 0; for (let i = 0; i < p.length; i += 4) y = Math.max(y, p[i + 1]); for (let i = 0; i < p.length; i += 4) if (p[i + 1] > y - 300) { z += p[i + 2]; c++; } const t = mPoint(this.ibm[ch], [0, y / 4096, z / c / 4096]), w = mMul(mInv(this.ibm[ch]), mTRS(t, [0, 0, 0, 1], [1, 1, 1])); this.cape = this.joints.length; this.joints = [...this.joints, { name: 'cape', parent: ch, t, r: [0, 0, 0, 1], s: [1, 1, 1] }]; this.ibm.push(mInv(w)); }
  }
  /** ภาพย่อยในไฟล์: ผิว รายละเอียด และแผนที่ชุดของแต่ละร่าง */
  pics() { return Object.entries(this.j.img || {}).map(([k, [o, n]]) => [k, new Uint8Array(this.buf, this.o + o, n)]); }
  /** ใช้ท่าร่วมกับอีกชุด ปรับความสูงสะโพกตามร่างตัวเอง */
  borrow(k) { const f = this.j.hip / k.j.hip; for (const [m, c] of Object.entries(k.clips)) { if (k.clips[m + '@f']) continue; const n = m.replace('@f', ''); this.clips[n] = { dur: c.dur, ch: c.ch.map((h) => (h.path === 'translation' ? { ...h, vals: h.vals.map((v) => v * f) } : h)) }; } }
  /** ภาพผิวของโมเดลที่เจนมา (webp) */
  image() { const t = this.j.tex; return t ? new Uint8Array(this.buf, this.o + t[0], t[1]) : null; }
  arr(T, o, n) { return new T(this.buf, this.o + o, n); }
  part(k) { if (!this.cache.has(k)) { const q = this.parts[k]; if (!q) return null; const [p, n, c, j, w, i] = q.o, N = q.n * 4, r = { n: q.n, p: this.arr(Int16Array, p, N), nr: this.arr(Int8Array, n, N), c: this.arr(Uint8Array, c, N), j: this.arr(Uint8Array, j, N), w: this.arr(Uint8Array, w, N), i: this.arr(Uint16Array, i, q.i), uv: q.uv == null ? null : this.arr(Uint16Array, q.uv, q.n * 2), kit: this }, sum = new Float32Array(16); for (let v = 0; v < q.n; v++) { const s = r.c[v * 4 + 3]; sum[s] += 0.3 * lin[r.c[v * 4]] + 0.6 * lin[r.c[v * 4 + 1]] + 0.1 * lin[r.c[v * 4 + 2]]; sum[s + 8]++; } r.lum = Array.from({ length: 8 }, (_, s) => sum[s] / (sum[s + 8] || 1) || 1); this.cache.set(k, r); } return this.cache.get(k); }
  /** keys = ชิ้นที่ใช้ · colors = {slot: [r,g,b] แบบเส้นตรง} · b = [ความล่ำ, หัว, มือ, อาวุธ] */
  build(keys, { colors = {}, b = [1, 1, 1, 1], scale = 1, height = 0, base = null, glowEye = false, idle = 'Idle', skin = null, ext = null, suit = null } = {}) {
    const ps = keys.map((k) => [k, this.part(k)]).filter((x) => x[1]); if (skin) ps.unshift(['skin', skin.part('all')]);
    // ของในมือจากอีกชุด: ย้ายจุดมาอยู่ท่าตั้งต้นของโครงกระดูกนี้
    if (ext) for (const k of ext.keys) { const p = ext.kit.part(k), sl = 'handslot.' + k[0], a = ext.kit.joints.findIndex((x) => x.name === sl), b2 = this.joints.findIndex((x) => x.name === sl); if (p) ps.push([k, p, b2, mMul(mInv(this.ibm[b2]), ext.kit.ibm[a])]); } let nv = 0, ni = 0; for (const [, p] of ps) { nv += p.n; ni += p.i.length; }
    const g = { pos: new Float32Array(nv * 3), nrm: new Float32Array(nv * 3), uv: new Float32Array(nv * 2), jo: new Uint16Array(nv * 4), we: new Float32Array(nv * 4), col: new Float32Array(nv * 4), idx: new Uint32Array(ni), parts: [] }, tri = [[], [], [], [], []], pic = ps.find((x) => x[1].uv)?.[1].kit; let v = 0;
    for (const [k, p, slot, M] of ps) {
      const cape = this.cape >= 0 && RIGID_CAPE.test(k); for (let i = 0; i < p.n; i++) { const o = i * 4, q = v + i, s = p.c[o + 3], C = s && colors[SLOT[s]]; let r = lin[p.c[o]], G = lin[p.c[o + 1]], B = lin[p.c[o + 2]]; if (C) { const f = Math.min(1.8, Math.max(0.35, (0.3 * r + 0.6 * G + 0.1 * B) / p.lum[s])); r = Math.min(1, C[0] * f); G = Math.min(1, C[1] * f); B = Math.min(1, C[2] * f); } g.col.set([r, G, B, 1], q * 4); for (let c = 0; c < 3; c++) { g.pos[q * 3 + c] = p.p[o + c] / 4096; g.nrm[q * 3 + c] = p.nr[o + c] / 127; } for (let c = 0; c < 4; c++) { g.jo[q * 4 + c] = cape ? this.cape : p.j[o + c]; g.we[q * 4 + c] = p.w[o + c] / 255; } }
      if (M) for (let i = 0; i < p.n; i++) { const q = v + i, a = [0, 1, 2].map((c) => g.pos[q * 3 + c]), n = [0, 1, 2].map((c) => g.nrm[q * 3 + c]); for (let r = 0; r < 3; r++) { g.pos[q * 3 + r] = M[r] * a[0] + M[4 + r] * a[1] + M[8 + r] * a[2] + M[12 + r]; g.nrm[q * 3 + r] = M[r] * n[0] + M[4 + r] * n[1] + M[8 + r] * n[2]; } for (let c = 0; c < 4; c++) g.jo[q * 4 + c] = slot; }
      if (p.uv) for (let i = 0; i < p.n * 2; i++) g.uv[v * 2 + i] = p.uv[i] / 65535;
      for (let i = 0; i < p.i.length; i += 3) { const s = p.c[p.i[i] * 4 + 3]; tri[p.uv ? 3 : suit && s === 2 ? 4 : s === 5 ? 1 : s === 7 && glowEye ? 2 : 0].push(p.i[i] + v, p.i[i + 1] + v, p.i[i + 2] + v); } v += p.n;
    }
    const full = ni, low = suit ? tri.map((t) => coarse(t, g.pos, 0.034)) : null; if (low) { const I = new Uint32Array(ni + low.reduce((s, t) => s + t.length, 0)); g.idx = I; g.full = full; }
    let o = 0, lo = full; tri.forEach((t, i) => { if (!t.length) return; const m = mat(['ผิวและผ้า', 'โลหะ', 'ตาเรืองแสง', 'ภาพผิว', 'ผม'][i], i === 1 ? 0.45 : 0, i === 1 ? 0.36 : 0.78); if (i === 2) m.em = (colors.eye || [1, 0.66, 0.02]).map((c) => c * 2.6); if (i === 4) { m.two = true; m.rough = 0.6; } if (i === 3) { m.gl = { map: suit ? null : pic.map, nm: null, mr: null }; if (suit) { m.gl.nm = this.tx?.nm || null; m.suit = { tx: this.tx, z: 'z_' + suit, colors }; m.rough = 0.66; m.nmScale = 0.9; } } g.idx.set(t, o); g.parts.push({ mat: m, start: o, count: t.length }); if (low?.[i].length) { g.idx.set(low[i], lo); g.parts.at(-1).low = [lo, low[i].length]; lo += low[i].length; } o += t.length; });
    const S = { head: b[1], Head: b[1], hand_l: b[2], hand_r: b[2], 'wrist.l': b[2], 'wrist.r': b[2], 'handslot.l': b[3] / b[2], 'handslot.r': b[3] / b[2] }, joints = this.joints.map((x) => (S[x.name] && S[x.name] !== 1 ? { ...x, s: x.s.map((q) => q * S[x.name]) } : x));
    const M = { geo: g, bounds: null, skin: { joints, pal: this.ibm.map((ibm, i) => ({ j: i, ibm })), names: new Map(joints.map((x, i) => [x.name, i])) }, clips: this.clips, scale, bulk: b[0], parts: keys }; this.fit(M, idle); if (height) { M.scale *= height / (M.bounds.max[1] - M.bounds.min[1]); this.fit(M, idle); } if (base != null) { M.lift = base - M.bounds.min[1]; this.fit(M, idle); } return M;
  }
  /** ขอบเขตวัดจากท่ายืนจริง */
  fit(M, idle) { const a = new Animator(M); a.play(M.clips[idle] ? idle : Object.keys(M.clips)[0]); a.update(0.01); const g = M.geo, n = g.pos.length / 3, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { const w = g.we[i * 4 + c]; if (!w) continue; const o = g.jo[i * 4 + c] * 16; for (let r = 0; r < 3; r++) P[i * 3 + r] += w * (a.pal[o + r] * g.pos[i * 3] + a.pal[o + 4 + r] * g.pos[i * 3 + 1] + a.pal[o + 8 + r] * g.pos[i * 3 + 2] + a.pal[o + 12 + r]); } M.bounds = boundsOf(P); }
}
