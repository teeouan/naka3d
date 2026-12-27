// ตัวอ่าน glTF 2.0 (.glb) ของเอนจิ้น: mesh, วัสดุ PBR, กระดูก, อนิเมชัน · ไม่แตะ WebGL จึงทดสอบใน node ได้
import { unpack } from './meshopt.js';
import { mTRS, mMul, mPoint, mDir, norm, mId } from './math.js';

const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const TYPE = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const NORMV = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
const SUPPORTED = new Set(['KHR_mesh_quantization', 'EXT_texture_webp', 'KHR_materials_emissive_strength', 'KHR_materials_unlit', 'KHR_materials_specular', 'KHR_materials_ior', 'KHR_texture_transform', 'EXT_meshopt_compression', 'KHR_meshopt_compression']);

export function parseGLB(buf) {
  const dv = new DataView(buf);
  if (buf.byteLength < 20 || dv.getUint32(0, true) !== 0x46546C67) throw new Error('ไฟล์นี้ไม่ใช่ .glb');
  if (dv.getUint32(4, true) !== 2) throw new Error('รองรับเฉพาะ glTF 2.0');
  let o = 12, json = null, bin = null;
  while (o + 8 <= buf.byteLength) {
    const n = dv.getUint32(o, true), t = dv.getUint32(o + 4, true);
    if (o + 8 + n > buf.byteLength) throw new Error('ไฟล์ .glb ไม่สมบูรณ์');
    if (t === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, o + 8, n)));
    else if (t === 0x004E4942) bin = buf.slice(o + 8, o + 8 + n);
    o += 8 + n;
  }
  if (!json) throw new Error('ไม่พบข้อมูลในไฟล์ .glb');
  const bad = (json.extensionsRequired || []).filter((e) => !SUPPORTED.has(e));
  if (bad.length) throw new Error('ไฟล์นี้บีบอัดด้วย ' + bad.join(', ') + ' ซึ่งยังไม่รองรับ ให้ส่งออกแบบไม่บีบอัด');
  return unpack({ json, bin });
}

function reader({ json: j, bin }) {
  const cache = new Map();
  return (i, keepInt) => {
    const key = i + (keepInt ? 'i' : 'f');
    if (cache.has(key)) return cache.get(key);
    const a = j.accessors[i], n = SIZE[a.type], T = TYPE[a.componentType], out = keepInt ? new (a.componentType === 5126 ? Uint32Array : T)(a.count * n) : new Float32Array(a.count * n);
    const read = (bv, off, cnt, comp, cb) => {
      const v = j.bufferViews[bv], C = TYPE[comp], bs = C.BYTES_PER_ELEMENT, start = (v.byteOffset || 0) + (off || 0), st = v.byteStride || bs * n;
      if (st % bs || start % bs) throw new Error('ข้อมูลในไฟล์ .glb จัดเรียงไม่ถูกต้อง');
      const src = new C(bin, start, Math.floor((bin.byteLength - start) / bs)), step = st / bs;
      for (let k = 0; k < cnt; k++) cb(k, src, k * step);
    };
    const sc = a.normalized && !keepInt ? 1 / NORMV[a.componentType] : 1;
    if (a.bufferView != null) read(a.bufferView, a.byteOffset, a.count, a.componentType, (k, s, o) => { for (let c = 0; c < n; c++) out[k * n + c] = sc === 1 ? s[o + c] : Math.max(-1, s[o + c] * sc); });
    if (a.sparse) {
      const v = j.bufferViews[a.sparse.indices.bufferView], ids = new TYPE[a.sparse.indices.componentType](bin, (v.byteOffset || 0) + (a.sparse.indices.byteOffset || 0), a.sparse.count);
      read(a.sparse.values.bufferView, a.sparse.values.byteOffset, a.sparse.count, a.componentType, (k, s, o) => { for (let c = 0; c < n; c++) out[ids[k] * n + c] = s[o + c] * sc; });
    }
    cache.set(key, out);
    return out;
  };
}

const nodeTRS = (n) => {
  if (!n.matrix) return { t: n.translation || [0, 0, 0], r: n.rotation || [0, 0, 0, 1], s: n.scale || [1, 1, 1] };
  const m = n.matrix, s = [Math.hypot(m[0], m[1], m[2]), Math.hypot(m[4], m[5], m[6]), Math.hypot(m[8], m[9], m[10])];
  const a = m[0] / s[0], b = m[5] / s[1], c = m[10] / s[2], T = a + b + c; let q;
  if (T > 0) { const k = 2 * Math.sqrt(T + 1); q = [(m[6] / s[1] - m[9] / s[2]) / k, (m[8] / s[2] - m[2] / s[0]) / k, (m[1] / s[0] - m[4] / s[1]) / k, k / 4]; }
  else if (a > b && a > c) { const k = 2 * Math.sqrt(1 + a - b - c); q = [k / 4, (m[4] / s[1] + m[1] / s[0]) / k, (m[8] / s[2] + m[2] / s[0]) / k, (m[6] / s[1] - m[9] / s[2]) / k]; }
  else if (b > c) { const k = 2 * Math.sqrt(1 + b - a - c); q = [(m[4] / s[1] + m[1] / s[0]) / k, k / 4, (m[9] / s[2] + m[6] / s[1]) / k, (m[8] / s[2] - m[2] / s[0]) / k]; }
  else { const k = 2 * Math.sqrt(1 + c - a - b); q = [(m[8] / s[2] + m[2] / s[0]) / k, (m[9] / s[2] + m[6] / s[1]) / k, k / 4, (m[1] / s[0] - m[4] / s[1]) / k]; }
  return { t: [m[12], m[13], m[14]], r: q, s };
};

export function boundsOf(pos) {
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < pos.length; i += 3) for (let c = 0; c < 3; c++) { const v = pos[i + c]; if (v < mn[c]) mn[c] = v; if (v > mx[c]) mx[c] = v; }
  const c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2]; let r = 0;
  for (let i = 0; i < pos.length; i += 3) r = Math.max(r, Math.hypot(pos[i] - c[0], pos[i + 1] - c[1], pos[i + 2] - c[2]));
  return { min: mn, max: mx, c, r };
}

// รวม primitive ที่ใช้วัสดุเดียวกันเป็นก้อนเดียว เพื่อให้วาดครั้งเดียวต่อวัสดุ
function mergeParts(list) {
  const by = new Map();
  for (const p of list) { if (!by.has(p.mat)) by.set(p.mat, []); by.get(p.mat).push(p); }
  let nv = 0, ni = 0; for (const p of list) { nv += p.pos.length / 3; ni += p.idx.length; }
  const skin = list.some((p) => p.jo), color = list.some((p) => p.col);
  const g = { pos: new Float32Array(nv * 3), nrm: new Float32Array(nv * 3), uv: new Float32Array(nv * 2), jo: skin ? new Uint16Array(nv * 4) : null, we: skin ? new Float32Array(nv * 4) : null, col: color ? new Float32Array(nv * 4).fill(1) : null, idx: new Uint32Array(ni), parts: [] };
  let v = 0, i = 0;
  for (const [mat, ps] of by) {
    const start = i;
    for (const p of ps) {
      g.pos.set(p.pos, v * 3); g.nrm.set(p.nrm, v * 3); if (p.uv) g.uv.set(p.uv, v * 2);
      if (p.jo) { g.jo.set(p.jo, v * 4); g.we.set(p.we, v * 4); }
      if (p.col) g.col.set(p.col, v * 4);
      for (let k = 0; k < p.idx.length; k++) g.idx[i + k] = p.idx[k] + v;
      i += p.idx.length; v += p.pos.length / 3;
    }
    g.parts.push({ mat, start, count: i - start });
  }
  return g;
}
const flatNormals = (pos, idx) => {
  const n = new Float32Array(pos.length);
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const k of [a, b, c]) { n[k] += x; n[k + 1] += y; n[k + 2] += z; }
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return n;
};

/** แปลง GLB เป็นโมเดลพร้อมใช้
 *  opts.scale ขนาด · opts.kit = true แปลว่าในไฟล์มีของหลายชิ้น คืน Map ชื่อ → โมเดล */
export function buildModels(glb, opts = {}) {
  const j = glb.json, get = reader(glb), K = opts.scale || 1, nodes = j.nodes || [], roots = (j.scenes?.[j.scene || 0]?.nodes) || nodes.map((_, i) => i);
  const mats = (j.materials || []).map((m) => {
    const p = m.pbrMetallicRoughness || {}, tex = (t) => (t ? { src: j.textures[t.index].extensions?.EXT_texture_webp?.source ?? j.textures[t.index].source, uv: t.texCoord || 0 } : null), es = m.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1;
    return { name: m.name || '', base: p.baseColorFactor || [1, 1, 1, 1], metal: p.metallicFactor ?? 1, rough: p.roughnessFactor ?? 1, map: tex(p.baseColorTexture), mr: tex(p.metallicRoughnessTexture), nm: tex(m.normalTexture), nmScale: m.normalTexture?.scale ?? 1, em: (m.emissiveFactor || [0, 0, 0]).map((v) => v * es), emMap: tex(m.emissiveTexture), cut: m.alphaMode === 'MASK' ? m.alphaCutoff ?? 0.5 : 0, blend: m.alphaMode === 'BLEND', two: !!m.doubleSided };
  });
  const DEF = { name: 'default', base: [0.8, 0.8, 0.8, 1], metal: 0, rough: 0.7, map: null, mr: null, nm: null, nmScale: 1, em: [0, 0, 0], emMap: null, cut: 0, blend: false, two: false };
  const prims = (mi, fn) => {
    for (const p of j.meshes[mi].primitives) {
      if (p.mode != null && p.mode !== 4) continue;
      const pos = get(p.attributes.POSITION); let idx = p.indices != null ? get(p.indices, true) : Uint32Array.from({ length: pos.length / 3 }, (_, i) => i);
      const nrm = p.attributes.NORMAL != null ? get(p.attributes.NORMAL) : flatNormals(pos, idx);
      let col = p.attributes.COLOR_0 != null ? get(p.attributes.COLOR_0) : null;
      if (col && j.accessors[p.attributes.COLOR_0].type === 'VEC3') { const c = new Float32Array(pos.length / 3 * 4); for (let i = 0; i < c.length / 4; i++) c.set([col[i * 3], col[i * 3 + 1], col[i * 3 + 2], 1], i * 4); col = c; }
      fn({ pos, nrm, uv: p.attributes.TEXCOORD_0 != null ? get(p.attributes.TEXCOORD_0) : null, col, idx, jo: p.attributes.JOINTS_0 != null ? get(p.attributes.JOINTS_0, true) : null, we: p.attributes.WEIGHTS_0 != null ? get(p.attributes.WEIGHTS_0) : null, mat: p.material != null ? mats[p.material] : DEF });
    }
  };
  const animated = !opts.kit && ((j.skins || []).length > 0 || (j.animations || []).length > 0);
  const images = j.images || [];
  const done = (m) => { m.images = images; m.glb = glb; return m; };

  if (!animated) {
    const build = (list, base) => {
      const parts = [], walk = (i, M) => {
        const n = nodes[i], t = nodeTRS(n), W = mMul(M, mTRS(t.t, t.r, t.s));
        if (n.mesh != null) prims(n.mesh, (p) => {
          const pos = new Float32Array(p.pos.length), nrm = new Float32Array(p.nrm.length);
          for (let k = 0; k < pos.length; k += 3) { pos.set(mPoint(W, [p.pos[k], p.pos[k + 1], p.pos[k + 2]]), k); nrm.set(norm(mDir(W, [p.nrm[k], p.nrm[k + 1], p.nrm[k + 2]])), k); }
          parts.push({ ...p, pos, nrm, jo: null, we: null });
        });
        (n.children || []).forEach((c) => walk(c, W));
      };
      list.forEach((i) => walk(i, base));
      if (!parts.length) return null;
      const g = mergeParts(parts);
      return done({ geo: g, bounds: boundsOf(g.pos), skin: null, clips: {} });
    };
    const S = (k) => mTRS([0, 0, 0], [0, 0, 0, 1], [k, k, k]);
    if (!opts.kit) return build(roots, S(K));
    const out = new Map();
    for (const i of roots) { const m = build([i], S(opts.kitScale?.(nodes[i].name) ?? K)); if (m) out.set(nodes[i].name, m); }
    return out;
  }

  // โมเดลมีกระดูก: ทุก node กลายเป็นข้อต่อ ของที่ติดกระดูก (ดาบ โล่) ถูกแปลงเป็น skin น้ำหนัก 1
  const joints = [], map = new Map(), pal = [], parts = [];
  const walk = (i, parent) => { const t = nodeTRS(nodes[i]), id = joints.length; joints.push({ name: nodes[i].name || 'n' + i, parent, ...t }); map.set(i, id); (nodes[i].children || []).forEach((c) => walk(c, id)); };
  roots.forEach((r) => walk(r, -1));
  const palOf = new Map();
  (j.skins || []).forEach((s, si) => { const ibm = s.inverseBindMatrices != null ? get(s.inverseBindMatrices) : null; palOf.set(si, pal.length); s.joints.forEach((n, k) => pal.push({ j: map.get(n), ibm: ibm ? ibm.slice(k * 16, k * 16 + 16) : mId() })); });
  for (const [i, id] of map) {
    const n = nodes[i]; if (n.mesh == null) continue;
    let base; if (n.skin != null) base = palOf.get(n.skin); else { base = pal.length; pal.push({ j: id, ibm: mId() }); }
    prims(n.mesh, (p) => {
      const nv = p.pos.length / 3, jo = new Uint16Array(nv * 4), we = new Float32Array(nv * 4);
      for (let k = 0; k < nv; k++) {
        if (n.skin != null && p.jo) { let s = 0; for (let c = 0; c < 4; c++) { jo[k * 4 + c] = p.jo[k * 4 + c] + base; s += p.we[k * 4 + c]; } for (let c = 0; c < 4; c++) we[k * 4 + c] = p.we[k * 4 + c] / (s || 1); }
        else { jo[k * 4] = base; we[k * 4] = 1; }
      }
      parts.push({ ...p, jo, we });
    });
  }
  const names = new Map(joints.map((x, i) => [x.name, i])), clips = {};
  for (const a of j.animations || []) {
    const ch = []; let dur = 0;
    for (const c of a.channels) {
      if (c.target.node == null || c.target.path === 'weights' || !map.has(c.target.node)) continue;
      const s = a.samplers[c.sampler], times = get(s.input); let vals = get(s.output);
      const w = c.target.path === 'rotation' ? 4 : 3;
      if (s.interpolation === 'CUBICSPLINE') { const v = new Float32Array(times.length * w); for (let k = 0; k < times.length; k++) v.set(vals.subarray((k * 3 + 1) * w, (k * 3 + 2) * w), k * w); vals = v; }
      dur = Math.max(dur, times[times.length - 1]);
      ch.push({ node: joints[map.get(c.target.node)].name, path: c.target.path, times, vals, step: s.interpolation === 'STEP' });
    }
    clips[a.name || 'clip' + Object.keys(clips).length] = { dur, ch };
  }
  const g = mergeParts(parts), model = done({ geo: g, bounds: null, skin: { joints, pal, names }, clips, scale: K });
  // ขอบเขตของตัวละครวัดจากท่ายืนตั้งต้น
  const W = restWorld(model), P = new Float32Array(g.pos.length);
  for (let k = 0; k < g.pos.length / 3; k++) {
    const v = [g.pos[k * 3], g.pos[k * 3 + 1], g.pos[k * 3 + 2]], o = [0, 0, 0];
    for (let c = 0; c < 4; c++) { const w = g.we[k * 4 + c]; if (!w) continue; const q = mPoint(W[g.jo[k * 4 + c]], v); o[0] += q[0] * w; o[1] += q[1] * w; o[2] += q[2] * w; }
    P.set(o, k * 3);
  }
  model.bounds = boundsOf(P);
  return model;
}
function restWorld(m) {
  const S = mTRS([0, 0, 0], [0, 0, 0, 1], [m.scale, m.scale, m.scale]), W = [];
  m.skin.joints.forEach((n, i) => { W[i] = mMul(n.parent < 0 ? S : W[n.parent], mTRS(n.t, n.r, n.s)); });
  return m.skin.pal.map((p) => mMul(W[p.j], p.ibm));
}
export const imageBlob = (glb, i) => {
  const im = glb.json.images[i];
  if (im.uri) { if (!im.uri.startsWith('data:')) throw new Error('ภาพของโมเดลอยู่นอกไฟล์ ให้ส่งออกเป็น .glb แบบรวมไฟล์เดียว'); const b = atob(im.uri.split(',')[1]); return new Blob([Uint8Array.from(b, (c) => c.charCodeAt(0))]); }
  const v = glb.json.bufferViews[im.bufferView];
  return new Blob([new Uint8Array(glb.bin, v.byteOffset || 0, v.byteLength)], { type: im.mimeType });
};
