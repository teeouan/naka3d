// เลขเวกเตอร์ รูปทรง และกราฟวัตถุเท่าที่เอฟเฟกต์สกิลใช้ ชื่อเมธอดและลำดับจุดของรูปทรงตรงกับ three.js (MIT, ดู web/licenses.txt) เพื่อให้ซอร์สเดิมทำงานได้ผลเท่าเดิม · ไม่แตะ WebGL (ตัววาดอยู่ใน draw.js)
const TAU = Math.PI * 2;
export const DoubleSide = 2, NormalBlending = 1, AdditiveBlending = 2, CustomBlending = 5, ZeroFactor = 200, OneFactor = 201, SrcAlphaFactor = 204, DynamicDrawUsage = 35048, RepeatWrapping = 1000, LinearFilter = 1006, LinearMipmapLinearFilter = 1008;
export class Vector2 { constructor(x = 0, y = 0) { this.x = x; this.y = y; } set(x, y) { this.x = x; this.y = y; return this; } toArray() { return [this.x, this.y]; } }
export class Vector4 { constructor(x = 0, y = 0, z = 0, w = 1) { this.set(x, y, z, w); } set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; } toArray() { return [this.x, this.y, this.z, this.w]; } }
export class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  setX(x) { this.x = x; return this; } setY(y) { this.y = y; return this; } setZ(z) { this.z = z; return this; }
  setScalar(s) { return this.set(s, s, s); } copy(v) { return this.set(v.x, v.y, v.z); } clone() { return new Vector3(this.x, this.y, this.z); }
  add(v) { return this.set(this.x + v.x, this.y + v.y, this.z + v.z); } sub(v) { return this.set(this.x - v.x, this.y - v.y, this.z - v.z); }
  addVectors(a, b) { return this.set(a.x + b.x, a.y + b.y, a.z + b.z); } subVectors(a, b) { return this.set(a.x - b.x, a.y - b.y, a.z - b.z); }
  addScaledVector(v, s) { return this.set(this.x + v.x * s, this.y + v.y * s, this.z + v.z * s); }
  multiply(v) { return this.set(this.x * v.x, this.y * v.y, this.z * v.z); } multiplyScalar(s) { return this.set(this.x * s, this.y * s, this.z * s); }
  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; } lengthSq() { return this.dot(this); } length() { return Math.sqrt(this.dot(this)); } distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
  normalize() { return this.multiplyScalar(1 / (this.length() || 1)); }
  cross(v) { return this.crossVectors(this, v); } crossVectors(a, b) { return this.set(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
  lerp(v, t) { return this.set(this.x + (v.x - this.x) * t, this.y + (v.y - this.y) * t, this.z + (v.z - this.z) * t); } lerpVectors(a, b, t) { return this.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t); }
  projectOnPlane(n) { return this.addScaledVector(n, -this.dot(n) / (n.lengthSq() || 1)); }
  applyQuaternion(q) { const { x, y, z } = this, a = 2 * (q.y * z - q.z * y), b = 2 * (q.z * x - q.x * z), c = 2 * (q.x * y - q.y * x); return this.set(x + q.w * a + q.y * c - q.z * b, y + q.w * b + q.z * a - q.x * c, z + q.w * c + q.x * b - q.y * a); }
  applyAxisAngle(n, a) { return this.applyQuaternion(new Quaternion().setFromAxisAngle(n, a)); }
  applyMatrix4(m) { const e = m.elements, { x, y, z } = this; return this.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); }
  toArray(a = [], i = 0) { a[i] = this.x; a[i + 1] = this.y; a[i + 2] = this.z; return a; } fromArray(a, i = 0) { return this.set(a[i], a[i + 1], a[i + 2]); }
}
export class Color { constructor(v = 0xffffff) { this.set(v); } set(v) { if (v instanceof Color) { this.r = v.r; this.g = v.g; this.b = v.b; return this; } const f = (s) => { const c = ((v >> s) & 255) / 255; return c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; this.r = f(16); this.g = f(8); this.b = f(0); return this; } toArray() { return [this.r, this.g, this.b]; } }
export class Quaternion {
  constructor(x = 0, y = 0, z = 0, w = 1) { this.set(x, y, z, w); } get isQuaternion() { return true; }
  set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; } copy(q) { return this.set(q.x, q.y, q.z, q.w); } clone() { return new Quaternion(this.x, this.y, this.z, this.w); }
  setFromAxisAngle(n, a) { const s = Math.sin(a / 2); return this.set(n.x * s, n.y * s, n.z * s, Math.cos(a / 2)); }
  multiplyQuaternions(a, b) { return this.set(a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z); } multiply(q) { return this.multiplyQuaternions(this, q); }
  normalize() { const l = 1 / (Math.hypot(this.x, this.y, this.z, this.w) || 1); return this.set(this.x * l, this.y * l, this.z * l, this.w * l); }
  setFromEuler(e) { const t = new Quaternion(); this.set(0, 0, 0, 1); for (const c of e.order) this.multiply(t.setFromAxisAngle(AX[c], e[c.toLowerCase()])); return this; }
  setFromUnitVectors(a, b) { const w = a.dot(b) + 1; if (w < 1e-8) return (Math.abs(a.x) > Math.abs(a.z) ? this.set(-a.y, a.x, 0, 0) : this.set(0, -a.z, a.y, 0)).normalize(); const c = new Vector3().crossVectors(a, b); return this.set(c.x, c.y, c.z, w).normalize(); }
  setFromRotationMatrix(m) { const e = m.elements, a = e[0], b = e[5], c = e[10], t = a + b + c; if (t > 0) { const s = 0.5 / Math.sqrt(t + 1); return this.set((e[6] - e[9]) * s, (e[8] - e[2]) * s, (e[1] - e[4]) * s, 0.25 / s); } if (a > b && a > c) { const s = 2 * Math.sqrt(1 + a - b - c); return this.set(0.25 * s, (e[4] + e[1]) / s, (e[8] + e[2]) / s, (e[6] - e[9]) / s); } if (b > c) { const s = 2 * Math.sqrt(1 + b - a - c); return this.set((e[4] + e[1]) / s, 0.25 * s, (e[9] + e[6]) / s, (e[8] - e[2]) / s); } const s = 2 * Math.sqrt(1 + c - a - b); return this.set((e[8] + e[2]) / s, (e[9] + e[6]) / s, 0.25 * s, (e[1] - e[4]) / s); }
  slerpQuaternions(a, b, t) { let d = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w; const k = d < 0 ? -1 : 1; d *= k; let u = 1 - t, v = t; if (d < 0.9995) { const h = Math.acos(d), s = Math.sin(h); u = Math.sin(u * h) / s; v = Math.sin(v * h) / s; } v *= k; return this.set(a.x * u + b.x * v, a.y * u + b.y * v, a.z * u + b.z * v, a.w * u + b.w * v).normalize(); }
}
const AX = { X: new Vector3(1, 0, 0), Y: new Vector3(0, 1, 0), Z: new Vector3(0, 0, 1) };
export class Euler { constructor(x = 0, y = 0, z = 0, order = 'XYZ') { this.x = x; this.y = y; this.z = z; this.order = order; } }
/** มุมหมุนของวัตถุ: เขียนค่าแล้วควอเทอร์เนียนตามทันที */
class Turn { constructor(q) { this.q = q; this.v = { x: 0, y: 0, z: 0 }; this.order = 'XYZ'; } put() { this.q.setFromEuler(this); } get x() { return this.v.x; } set x(a) { this.v.x = a; this.put(); } get y() { return this.v.y; } set y(a) { this.v.y = a; this.put(); } get z() { return this.v.z; } set z(a) { this.v.z = a; this.put(); } set(x, y, z, order = this.order) { Object.assign(this.v, { x, y, z }); this.order = order; this.put(); return this; } }
export class Matrix4 {
  constructor() { this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; } copy(m) { for (let i = 0; i < 16; i++) this.elements[i] = m.elements[i]; return this; }
  makeBasis(x, y, z) { this.elements = [x.x, x.y, x.z, 0, y.x, y.y, y.z, 0, z.x, z.y, z.z, 0, 0, 0, 0, 1]; return this; }
  compose(p, q, s) { const { x, y, z, w } = q, e = this.elements, xx = 2 * x * x, yy = 2 * y * y, zz = 2 * z * z, xy = 2 * x * y, xz = 2 * x * z, yz = 2 * y * z, wx = 2 * w * x, wy = 2 * w * y, wz = 2 * w * z; e[0] = (1 - yy - zz) * s.x; e[1] = (xy + wz) * s.x; e[2] = (xz - wy) * s.x; e[3] = 0; e[4] = (xy - wz) * s.y; e[5] = (1 - xx - zz) * s.y; e[6] = (yz + wx) * s.y; e[7] = 0; e[8] = (xz + wy) * s.z; e[9] = (yz - wx) * s.z; e[10] = (1 - xx - yy) * s.z; e[11] = 0; e[12] = p.x; e[13] = p.y; e[14] = p.z; e[15] = 1; return this; }
  multiplyMatrices(A, B) { const a = A.elements, b = B.elements, o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; this.elements = o; return this; }
  /** ผกผันของเมทริกซ์ย้าย-หมุน-ย่อ (แถวล่าง 0 0 0 1) */
  invert() { const e = this.elements, [a, b, c, , d, f, g, , h, i, j, , x, y, z] = e, A = f * j - g * i, B = g * h - d * j, C = d * i - f * h, D = a * A + b * B + c * C || 1, k = 1 / D, m = [A * k, (c * i - b * j) * k, (b * g - c * f) * k, 0, B * k, (a * j - c * h) * k, (c * d - a * g) * k, 0, C * k, (b * h - a * i) * k, (a * f - b * d) * k, 0, 0, 0, 0, 1]; m[12] = -(m[0] * x + m[4] * y + m[8] * z); m[13] = -(m[1] * x + m[5] * y + m[9] * z); m[14] = -(m[2] * x + m[6] * y + m[10] * z); this.elements = m; return this; }
  toArray() { return this.elements; }
}
// ---------- วัตถุ ----------
export class Object3D {
  constructor() { this.name = ''; this.parent = null; this.children = []; this.visible = true; this.renderOrder = 0; this.position = new Vector3(); this.scale = new Vector3(1, 1, 1); this.quaternion = new Quaternion(); this.rotation = new Turn(this.quaternion); this.matrix = new Matrix4(); this.matrixWorld = new Matrix4(); this.layers = { enable() { } }; } get isObject3D() { return true; }
  add(o) { o.removeFromParent(); o.parent = this; this.children.push(o); return this; } removeFromParent() { const l = this.parent?.children, i = l ? l.indexOf(this) : -1; if (i >= 0) l.splice(i, 1); this.parent = null; return this; } clear() { for (const o of [...this.children]) o.removeFromParent(); return this; }
  spin(c, a) { this.quaternion.multiply(new Quaternion().setFromAxisAngle(AX[c], a)); return this; } rotateX(a) { return this.spin('X', a); } rotateY(a) { return this.spin('Y', a); } rotateZ(a) { return this.spin('Z', a); }
  updateMatrix() { this.matrix.compose(this.position, this.quaternion, this.scale); }
  updateMatrixWorld() { this.updateMatrix(); if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix); for (const o of this.children) o.updateMatrixWorld(); }
  updateWorldMatrix(up, down) { if (up) this.parent?.updateWorldMatrix(true, false); this.updateMatrix(); if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix); if (down) for (const o of this.children) o.updateWorldMatrix(false, true); }
}
export class Group extends Object3D { }
export class Mesh extends Object3D { constructor(geometry = null, material = null) { super(); this.geometry = geometry; this.material = material; } get isMesh() { return true; } }
export class InstancedMesh extends Mesh { constructor(g, m, n) { super(g, m); this.count = n; this.instanceMatrix = new InstancedBufferAttribute(new Float32Array(n * 16), 16); } get isInstancedMesh() { return true; } setMatrixAt(i, m) { this.instanceMatrix.array.set(m.elements, i * 16); } dispose() { this.instanceMatrix.drop?.(); } }
export class ShaderMaterial { constructor(o) { Object.assign(this, { name: '', depthTest: true, depthWrite: true, transparent: false, blending: NormalBlending, defines: {} }, o); } dispose() { } }
export class DataTexture { constructor(data, w, h) { this.image = { data, width: w, height: h }; } dispose() { this.drop?.(); } }
// ---------- ข้อมูลจุด ----------
export class BufferAttribute {
  constructor(array, itemSize, normalized = false) { this.array = array; this.itemSize = itemSize; this.normalized = normalized; this.version = 0; this.usage = 35044; } get count() { return this.array.length / this.itemSize; } set needsUpdate(v) { if (v) this.version++; } setUsage(u) { this.usage = u; return this; }
  getX(i) { return this.array[i * this.itemSize]; } getY(i) { return this.array[i * this.itemSize + 1]; } getZ(i) { return this.array[i * this.itemSize + 2]; } setX(i, x) { this.array[i * this.itemSize] = x; return this; } setXYZ(i, x, y, z) { const o = i * this.itemSize; this.array[o] = x; this.array[o + 1] = y; this.array[o + 2] = z; return this; }
}
export class InstancedBufferAttribute extends BufferAttribute { get inst() { return true; } }
export class InstancedInterleavedBuffer { constructor(array, stride) { this.array = array; this.stride = stride; this.version = 0; this.usage = 35048; this.used = array.length; } setUsage(u) { this.usage = u; return this; } clearUpdateRanges() { this.used = this.array.length; } addUpdateRange(_, n) { this.used = n; } set needsUpdate(v) { if (v) this.version++; } }
export class InterleavedBufferAttribute { constructor(data, itemSize, offset) { this.data = data; this.itemSize = itemSize; this.offset = offset; } get inst() { return true; } }
const T3 = new Vector3();
export class BufferGeometry {
  constructor() { this.attributes = {}; this.index = null; } setAttribute(k, a) { this.attributes[k] = a; return this; } getAttribute(k) { return this.attributes[k]; } dispose() { this.drop?.(); }
  setIndex(i) { this.index = Array.isArray(i) ? new BufferAttribute(new (i.some((v) => v > 65534) ? Uint32Array : Uint16Array)(i), 1) : i; return this; }
  each(k, f) { const a = this.attributes[k]; if (a) for (let i = 0; i < a.count; i++) { f(T3.fromArray(a.array, i * 3)); T3.toArray(a.array, i * 3); } return this; }
  applyQuaternion(q) { this.each('position', (v) => v.applyQuaternion(q)); return this.each('normal', (v) => v.applyQuaternion(q)); } rot(c, a) { return this.applyQuaternion(new Quaternion().setFromAxisAngle(AX[c], a)); } rotateX(a) { return this.rot('X', a); } rotateY(a) { return this.rot('Y', a); } rotateZ(a) { return this.rot('Z', a); }
  translate(x, y, z) { return this.each('position', (v) => v.set(v.x + x, v.y + y, v.z + z)); } scale(x, y, z) { this.each('position', (v) => v.set(v.x * x, v.y * y, v.z * z)); return this.each('normal', (v) => v.set(v.x / x, v.y / y, v.z / z).normalize()); }
  toNonIndexed() { if (!this.index) return this; const g = new BufferGeometry(), ix = this.index.array; for (const [k, a] of Object.entries(this.attributes)) { const n = a.itemSize, o = new a.array.constructor(ix.length * n); for (let i = 0; i < ix.length; i++) for (let c = 0; c < n; c++) o[i * n + c] = a.array[ix[i] * n + c]; g.setAttribute(k, new BufferAttribute(o, n)); } return g; }
  computeVertexNormals() {
    const p = this.attributes.position.array, ix = this.index?.array, m = ix ? ix.length : p.length / 3; let N = this.attributes.normal; if (!N) this.setAttribute('normal', (N = new BufferAttribute(new Float32Array(p.length), 3))); const n = N.array; n.fill(0);
    for (let i = 0; i < m; i += 3) { const a = (ix ? ix[i] : i) * 3, b = (ix ? ix[i + 1] : i + 1) * 3, c = (ix ? ix[i + 2] : i + 2) * 3, x1 = p[c] - p[b], y1 = p[c + 1] - p[b + 1], z1 = p[c + 2] - p[b + 2], x2 = p[a] - p[b], y2 = p[a + 1] - p[b + 1], z2 = p[a + 2] - p[b + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; for (const k of [a, b, c]) { n[k] += x; n[k + 1] += y; n[k + 2] += z; } }
    for (let i = 0; i < n.length; i += 3) { const l = 1 / (Math.hypot(n[i], n[i + 1], n[i + 2]) || 1); n[i] *= l; n[i + 1] *= l; n[i + 2] *= l; } N.needsUpdate = true;
  }
}
export class InstancedBufferGeometry extends BufferGeometry { constructor() { super(); this.instanceCount = 0; } }
// ---------- รูปทรง ----------
/** ตาราง (nu+1)×(nv+1) จุด · f(u, v) → [x, y, z, nx, ny, nz] · byU = เรียงจุดตาม u ก่อน · cut = แนวตัดทแยง 1 ห่วง 2 ทรงกลม (ขั้วไม่มีสามเหลี่ยมซ้อน) */
class Sheet extends BufferGeometry {
  put(list) { const p = [], n = [], t = [], ix = []; for (const { nu, nv, f, uv = (u, v) => [u, 1 - v], byU, cut } of list) { const o = p.length / 3, A = byU ? nu : nv, B = byU ? nv : nu; for (let a = 0; a <= A; a++) for (let b = 0; b <= B; b++) { const u = byU ? a / nu : b / nu, v = byU ? b / nv : a / nv, q = f(u, v); p.push(q[0], q[1], q[2]); n.push(q[3], q[4], q[5]); t.push(...uv(u, v)); if (!a || !b) continue; const w = B + 1, i = o + (a - 1) * w + b - 1, k = i + w; if (byU) ix.push(i, k, i + 1, k + 1, i + 1, k); else if (cut) { if (cut === 1 || a > 1) ix.push(...(cut === 1 ? [k, i, k + 1] : [i + 1, i, k + 1])); if (cut === 1 || a < A) ix.push(...(cut === 1 ? [i, i + 1, k + 1] : [i, k, k + 1])); } else ix.push(i, k, i + 1, k, k + 1, i + 1); } }
    this.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); this.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3)); this.setAttribute('uv', new BufferAttribute(new Float32Array(t), 2)); return this.setIndex(ix); }
}
export class PlaneGeometry extends Sheet { constructor(w = 1, h = 1, nu = 1, nv = 1) { super(); this.put([{ nu, nv, f: (u, v) => [(u - 0.5) * w, (0.5 - v) * h, 0, 0, 0, 1] }]); } }
export class BoxGeometry extends Sheet { constructor(w = 1, h = 1, d = 1, a = 1, b = 1, c = 1) { super(); const S = (nu, nv, f) => ({ nu, nv, f: (u, v) => f(u - 0.5, 0.5 - v) }); this.put([S(c, b, (u, v) => [w / 2, v * h, -u * d, 1, 0, 0]), S(c, b, (u, v) => [-w / 2, v * h, u * d, -1, 0, 0]), S(a, c, (u, v) => [u * w, h / 2, -v * d, 0, 1, 0]), S(a, c, (u, v) => [u * w, -h / 2, v * d, 0, -1, 0]), S(a, b, (u, v) => [u * w, v * h, d / 2, 0, 0, 1]), S(a, b, (u, v) => [-u * w, v * h, -d / 2, 0, 0, -1])]); } }
export class SphereGeometry extends Sheet { constructor(r = 1, nu = 32, nv = 16) { super(); this.put([{ nu, nv, cut: 2, uv: (u, v) => [u + (v === 0 ? 0.5 / nu : v === 1 ? -0.5 / nu : 0), 1 - v], f: (u, v) => { const s = Math.sin(v * Math.PI), x = -Math.cos(u * TAU) * s, y = Math.cos(v * Math.PI), z = Math.sin(u * TAU) * s; return [x * r, y * r, z * r, x, y, z]; } }]); } }
export class TorusGeometry extends Sheet { constructor(R = 1, r = 0.4, nv = 12, nu = 48, arc = TAU) { super(); this.put([{ nu, nv, cut: 1, uv: (u, v) => [u, v], f: (u, v) => { const a = u * arc, b = v * TAU, c = Math.cos(b), s = Math.sin(b); return [(R + r * c) * Math.cos(a), (R + r * c) * Math.sin(a), r * s, c * Math.cos(a), c * Math.sin(a), s]; } }]); } }
export class CylinderGeometry extends Sheet {
  constructor(a = 1, b = 1, h = 1, n = 32) { super(); const k = (b - a) / h, l = Math.hypot(1, k), L = [{ nu: n, nv: 1, f: (u, v) => { const r = a + (b - a) * v, x = Math.sin(u * TAU), z = Math.cos(u * TAU); return [x * r, h * (0.5 - v), z * r, x / l, k / l, z / l]; } }]; this.put(L); const P = [...this.attributes.position.array], N = [...this.attributes.normal.array], T = [...this.attributes.uv.array], I = [...this.index.array]; for (const [r, s] of [[a, 1], [b, -1]]) { if (!(r > 0)) continue; const c = P.length / 3, e = c + n; for (let i = 0; i < n; i++) { P.push(0, s * h / 2, 0); N.push(0, s, 0); T.push(0.5, 0.5); } for (let i = 0; i <= n; i++) { const t = i / n * TAU; P.push(r * Math.sin(t), s * h / 2, r * Math.cos(t)); N.push(0, s, 0); T.push(Math.cos(t) * 0.5 + 0.5, Math.sin(t) * 0.5 * s + 0.5); } for (let i = 0; i < n; i++) I.push(...(s > 0 ? [e + i, e + i + 1, c + i] : [e + i + 1, e + i, c + i])); } this.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); this.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3)); this.setAttribute('uv', new BufferAttribute(new Float32Array(T), 2)); this.setIndex(I); }
}
export class LatheGeometry extends Sheet {
  constructor(P, nu = 12, start = 0, len = TAU) { super(); const m = P.length - 1, e = []; for (let i = 0; i < m; i++) e.push([P[i + 1].y - P[i].y, P[i].x - P[i + 1].x]); const N = P.map((_, i) => { if (i === m) return e[m - 1]; if (!i) return e[0]; return [e[i][0] + e[i - 1][0], e[i][1] + e[i - 1][1]]; }).map(([x, y], i) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
    this.put([{ nu, nv: m, byU: true, uv: (u, v) => [u, v], f: (u, v) => { const i = Math.round(v * m), a = start + u * len, s = Math.sin(a), c = Math.cos(a); return [P[i].x * s, P[i].y, P[i].x * c, N[i][0] * s, N[i][1], N[i][0] * c]; } }]); }
}
export class CatmullRomCurve3 {
  constructor(points, closed = false, type = 'centripetal', tension = 0.5) { Object.assign(this, { points, closed, type, tension }); }
  getPoint(t, out = new Vector3()) {
    const P = this.points, l = P.length, x = (l - (this.closed ? 0 : 1)) * t; let i = Math.floor(x), w = x - i; if (this.closed) i += i > 0 ? 0 : (Math.floor(Math.abs(i) / l) + 1) * l; else if (w === 0 && i === l - 1) { i = l - 2; w = 1; }
    const b = P[i % l], c = P[(i + 1) % l], a = this.closed || i > 0 ? P[(i - 1) % l] : new Vector3().subVectors(P[0], P[1]).add(P[0]), d = this.closed || i + 2 < l ? P[(i + 2) % l] : new Vector3().subVectors(P[l - 1], P[l - 2]).add(P[l - 1]), h = (p, q, m, n) => p + w * (m + w * (-3 * p + 3 * q - 2 * m - n + w * (2 * p - 2 * q + m + n)));
    if (this.type === 'catmullrom') { const k = this.tension; return out.set(h(b.x, c.x, k * (c.x - a.x), k * (d.x - b.x)), h(b.y, c.y, k * (c.y - a.y), k * (d.y - b.y)), h(b.z, c.z, k * (c.z - a.z), k * (d.z - b.z))); }
    let e = Math.sqrt(a.distanceTo(b)), f = Math.sqrt(b.distanceTo(c)), g = Math.sqrt(c.distanceTo(d)); if (f < 1e-4) f = 1; if (e < 1e-4) e = f; if (g < 1e-4) g = f; const u = (p, q, r, s) => h(q, r, ((q - p) / e - (r - p) / (e + f) + (r - q) / f) * f, ((r - q) / f - (s - q) / (f + g) + (s - r) / g) * f); return out.set(u(a.x, b.x, c.x, d.x), u(a.y, b.y, c.y, d.y), u(a.z, b.z, c.z, d.z));
  }
  getTangent(t, out = new Vector3()) { const a = this.getPoint(Math.max(0, t - 1e-4)); return this.getPoint(Math.min(1, t + 1e-4), out).sub(a).normalize(); }
  /** สัดส่วนความยาวจริง → ค่า t */
  at(u) { if (!this.L) { this.L = [0]; let p = this.getPoint(0); for (let i = 1; i <= 200; i++) { const q = this.getPoint(i / 200); this.L.push(this.L[i - 1] + q.distanceTo(p)); p = q; } } const L = this.L, s = u * L[200]; let a = 0, b = 200; while (a <= b) { const m = (a + b) >> 1; if (L[m] < s) a = m + 1; else if (L[m] > s) b = m - 1; else { b = m; break; } } if (L[b] === s) return b / 200; return (b + (s - L[b]) / (L[b + 1] - L[b])) / 200; }
}
export class TubeGeometry extends BufferGeometry {
  constructor(path, n = 64, r = 1, m = 8, closed = false) {
    super(); const T = [], N = [], B = [], C = []; for (let i = 0; i <= n; i++) { const t = path.at(i / n); C.push(path.getPoint(t)); T.push(path.getTangent(t)); }
    { const t = T[0], a = [Math.abs(t.x), Math.abs(t.y), Math.abs(t.z)]; let q = Infinity, w = new Vector3(); if (a[0] <= q) { q = a[0]; w.set(1, 0, 0); } if (a[1] <= q) { q = a[1]; w.set(0, 1, 0); } if (a[2] <= q) w.set(0, 0, 1); const v = new Vector3().crossVectors(t, w).normalize(); N[0] = new Vector3().crossVectors(t, v); B[0] = new Vector3().crossVectors(t, N[0]); }
    const ang = (d) => Math.acos(Math.max(-1, Math.min(1, d))); for (let i = 1; i <= n; i++) { N[i] = N[i - 1].clone(); const v = new Vector3().crossVectors(T[i - 1], T[i]); if (v.length() > Number.EPSILON) N[i].applyAxisAngle(v.normalize(), ang(T[i - 1].dot(T[i]))); B[i] = new Vector3().crossVectors(T[i], N[i]); }
    if (closed) { let a = ang(N[0].dot(N[n])) / n; if (T[0].dot(new Vector3().crossVectors(N[0], N[n])) > 0) a = -a; for (let i = 1; i <= n; i++) { N[i].applyAxisAngle(T[i], a * i); B[i].crossVectors(T[i], N[i]); } }
    const p = [], q = [], t = [], ix = []; for (let i = 0; i <= n; i++) { const k = closed && i === n ? 0 : i; for (let j = 0; j <= m; j++) { const v = j / m * TAU, s = Math.sin(v), c = -Math.cos(v), o = new Vector3().addScaledVector(N[k], c).addScaledVector(B[k], s).normalize(); q.push(o.x, o.y, o.z); p.push(C[k].x + r * o.x, C[k].y + r * o.y, C[k].z + r * o.z); t.push(i / n, j / m); if (i && j) { const w = m + 1, a = w * (i - 1) + j - 1, b = w * i + j - 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } } }
    this.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); this.setAttribute('normal', new BufferAttribute(new Float32Array(q), 3)); this.setAttribute('uv', new BufferAttribute(new Float32Array(t), 2)); this.setIndex(ix);
  }
}
/** ทรงหลายหน้า ผิวแบน · detail แบ่งแต่ละด้านเป็น detail+1 ช่อง */
class Solid extends BufferGeometry { constructor(v, f, r, detail) { super(); const n = detail + 1, p = [], V = (i) => new Vector3(...v[i]), put = (q) => { q.normalize().multiplyScalar(r); p.push(q.x, q.y, q.z); }; for (const [a, b, c] of f) { const A = V(a), B = V(b), C = V(c), g = (i, j) => { const s = A.clone().lerp(C, i / n), e = B.clone().lerp(C, i / n); return i === n ? s : s.lerp(e, j / (n - i)); }; for (let i = 0; i < n; i++) for (let j = 0; j < 2 * (n - i) - 1; j++) { const k = j >> 1; for (const q of j % 2 ? [g(i, k + 1), g(i + 1, k + 1), g(i + 1, k)] : [g(i, k + 1), g(i + 1, k), g(i, k)]) put(q); } } this.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); this.setAttribute('uv', new BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); if (detail) this.setAttribute('normal', new BufferAttribute(new Float32Array(p.map((x) => x / r)), 3)); else this.computeVertexNormals(); } }
const G = (1 + Math.sqrt(5)) / 2, g = 1 / G;
export class OctahedronGeometry extends Solid { constructor(r = 1, d = 0) { super([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], [[0, 2, 4], [0, 4, 3], [0, 3, 5], [0, 5, 2], [1, 2, 5], [1, 5, 3], [1, 3, 4], [1, 4, 2]], r, d); } }
export class IcosahedronGeometry extends Solid { constructor(r = 1, d = 0) { super([[-1, G, 0], [1, G, 0], [-1, -G, 0], [1, -G, 0], [0, -1, G], [0, 1, G], [0, -1, -G], [0, 1, -G], [G, 0, -1], [G, 0, 1], [-G, 0, -1], [-G, 0, 1]], [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]], r, d); } }
export class DodecahedronGeometry extends Solid { constructor(r = 1, d = 0) { super([[-1, -1, -1], [-1, -1, 1], [-1, 1, -1], [-1, 1, 1], [1, -1, -1], [1, -1, 1], [1, 1, -1], [1, 1, 1], [0, -g, -G], [0, -g, G], [0, g, -G], [0, g, G], [-g, -G, 0], [-g, G, 0], [g, -G, 0], [g, G, 0], [-G, 0, -g], [G, 0, -g], [-G, 0, g], [G, 0, g]], [[3, 11, 7], [3, 7, 15], [3, 15, 13], [7, 19, 17], [7, 17, 6], [7, 6, 15], [17, 4, 8], [17, 8, 10], [17, 10, 6], [8, 0, 16], [8, 16, 2], [8, 2, 10], [0, 12, 1], [0, 1, 18], [0, 18, 16], [6, 10, 2], [6, 2, 13], [6, 13, 15], [2, 16, 18], [2, 18, 3], [2, 3, 13], [18, 1, 9], [18, 9, 11], [18, 11, 3], [4, 14, 12], [4, 12, 0], [4, 0, 8], [11, 9, 5], [11, 5, 19], [11, 19, 7], [19, 5, 14], [19, 14, 4], [19, 4, 17], [1, 12, 14], [1, 14, 5], [1, 5, 9]], r, d); } }
