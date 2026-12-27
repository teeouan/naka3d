// เวกเตอร์ ควอเทอร์เนียน และข้อต่อแบบมีลำดับชั้น เท่าที่ springs / knees / face ต้องใช้ (ชื่อเมธอดตามโค้ดต้นทาง) · ไม่แตะ WebGL
export class Vector2 {
  constructor(x = 0, y = 0) { this.x = x; this.y = y; }
  set(x, y) { this.x = x; this.y = y; return this; }
  copy(v) { this.x = v.x; this.y = v.y; return this; }
}
export class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  setY(y) { this.y = y; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  clone() { return new Vector3(this.x, this.y, this.z); }
  add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
  sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  multiply(v) { this.x *= v.x; this.y *= v.y; this.z *= v.z; return this; }
  addScaledVector(v, k) { this.x += v.x * k; this.y += v.y * k; this.z += v.z * k; return this; }
  multiplyScalar(k) { this.x *= k; this.y *= k; this.z *= k; return this; }
  negate() { return this.multiplyScalar(-1); }
  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
  lengthSq() { return this.dot(this); }
  length() { return Math.sqrt(this.dot(this)); }
  normalize() { return this.multiplyScalar(1 / (this.length() || 1)); }
  setLength(l) { return this.normalize().multiplyScalar(l); }
  lerp(v, k) { this.x += (v.x - this.x) * k; this.y += (v.y - this.y) * k; this.z += (v.z - this.z) * k; return this; }
  lerpVectors(a, b, k) { return this.copy(a).lerp(b, k); }
  crossVectors(a, b) { return this.set(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
  applyQuaternion(q) { const { x, y, z } = this, a = 2 * (q.y * z - q.z * y), b = 2 * (q.z * x - q.x * z), c = 2 * (q.x * y - q.y * x); return this.set(x + q.w * a + q.y * c - q.z * b, y + q.w * b + q.z * a - q.x * c, z + q.w * c + q.x * b - q.y * a); }
  /** m = เมทริกซ์ 16 ช่องเรียงตามคอลัมน์ */
  applyMatrix4(m) { const { x, y, z } = this; return this.set(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]); }
}
export class Quaternion {
  constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; }
  set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; }
  copy(q) { return this.set(q.x, q.y, q.z, q.w); }
  clone() { return new Quaternion(this.x, this.y, this.z, this.w); }
  /** ผกผันของควอเทอร์เนียนหนึ่งหน่วย */
  invert() { return this.set(-this.x, -this.y, -this.z, this.w); }
  normalize() { const l = Math.hypot(this.x, this.y, this.z, this.w) || 1; return this.set(this.x / l, this.y / l, this.z / l, this.w / l); }
  product(a, b) { return this.set(a.x * b.w + a.w * b.x + a.y * b.z - a.z * b.y, a.y * b.w + a.w * b.y + a.z * b.x - a.x * b.z, a.z * b.w + a.w * b.z + a.x * b.y - a.y * b.x, a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z); }
  multiply(q) { return this.product(this, q); }
  premultiply(q) { return this.product(q, this); }
  setFromAxisAngle(v, a) { const s = Math.sin(a / 2); return this.set(v.x * s, v.y * s, v.z * s, Math.cos(a / 2)); }
  setFromUnitVectors(a, b) { const w = a.dot(b) + 1; if (w < 1e-7) return (Math.abs(a.x) > Math.abs(a.z) ? this.set(-a.y, a.x, 0, 0) : this.set(0, -a.z, a.y, 0)).normalize(); return this.set(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x, w).normalize(); }
  slerp(q, t) {
    let d = this.x * q.x + this.y * q.y + this.z * q.z + this.w * q.w; const s = d < 0 ? -1 : 1; d *= s; let a = 1 - t, b = t;
    if (d < 0.9995) { const o = Math.acos(d), n = Math.sin(o); a = Math.sin((1 - t) * o) / n; b = Math.sin(t * o) / n; } b *= s;
    return this.set(this.x * a + q.x * b, this.y * a + q.y * b, this.z * a + q.z * b, this.w * a + q.w * b).normalize();
  }
}
export const MathUtils = { lerp: (a, b, t) => a + (b - a) * t, smoothstep: (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); } };

const Q = new Quaternion(), S = new Vector3();
/** ข้อต่อหนึ่งข้อ: ค่าในโลกคิดไล่จากแม่ทุกครั้งที่ถาม (สเกลไม่เท่ากันทุกแกนใช้ได้เฉพาะข้อปลาย) */
export class Node {
  constructor(name, parent = null) { this.name = name; this.parent = parent; this.children = []; this.position = new Vector3(); this.quaternion = new Quaternion(); this.scale = new Vector3(1, 1, 1); parent?.children.push(this); }
  updateMatrixWorld() {}
  getObjectByName(n) { if (this.name === n) return this; for (const c of this.children) { const r = c.getObjectByName(n); if (r) return r; } return undefined; }
  getWorldQuaternion(o) { o.copy(this.quaternion); for (let p = this.parent; p; p = p.parent) o.premultiply(p.quaternion); return o; }
  getWorldScale(o) { o.copy(this.scale); for (let p = this.parent; p; p = p.parent) o.multiply(p.scale); return o; }
  getWorldPosition(o) { o.copy(this.position); for (let p = this.parent; p; p = p.parent) o.multiply(p.scale).applyQuaternion(p.quaternion).add(p.position); return o; }
  localToWorld(v) { for (let p = this; p; p = p.parent) v.multiply(p.scale).applyQuaternion(p.quaternion).add(p.position); return v; }
  worldToLocal(v) { if (this.parent) this.parent.worldToLocal(v); S.set(1 / this.scale.x, 1 / this.scale.y, 1 / this.scale.z); return v.sub(this.position).applyQuaternion(Q.copy(this.quaternion).invert()).multiply(S); }
}
