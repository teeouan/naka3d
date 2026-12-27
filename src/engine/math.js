// คณิตศาสตร์ของเอนจิ้น: เวกเตอร์ [x,y,z], ควอเทอร์เนียน [x,y,z,w], เมทริกซ์ 4x4 แบบ column-major
export const DEG = Math.PI / 180;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(b, a, Math.exp(-k * dt));
export const wrapAngle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
export const dampAngle = (a, b, k, dt) => a + wrapAngle(b - a) * (1 - Math.exp(-k * dt));

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const mad = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export const qId = () => [0, 0, 0, 1];
export const qAxis = (ax, a) => { const s = Math.sin(a / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(a / 2)]; };
export const qMul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qConj = (q) => [-q[0], -q[1], -q[2], q[3]];
export const qNorm = (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
export const qRot = (q, v) => {
  const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
};
// มุมออยเลอร์เป็นองศา ลำดับ Y → X → Z
export const qEuler = (r) => qMul(qMul(qAxis([0, 1, 0], r[1] * DEG), qAxis([1, 0, 0], r[0] * DEG)), qAxis([0, 0, 1], r[2] * DEG));
export const eulerFromQ = (q) => {
  const [x, y, z, w] = q, sx = clamp(2 * (w * x - y * z), -1, 1);
  if (Math.abs(sx) > 0.9999) return [Math.asin(sx) / DEG, Math.atan2(2 * (w * y - x * z), 1 - 2 * (y * y + z * z)) / DEG, 0];
  return [Math.asin(sx) / DEG, Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)) / DEG, Math.atan2(2 * (x * y + w * z), 1 - 2 * (x * x + z * z)) / DEG];
};
export const qSlerpTo = (out, o, a, ai, b, bi, t) => {
  let bx = b[bi], by = b[bi + 1], bz = b[bi + 2], bw = b[bi + 3];
  const ax = a[ai], ay = a[ai + 1], az = a[ai + 2], aw = a[ai + 3];
  if (ax * bx + ay * by + az * bz + aw * bw < 0) { bx = -bx; by = -by; bz = -bz; bw = -bw; }
  const x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t, w = aw + (bw - aw) * t, l = Math.hypot(x, y, z, w) || 1;
  out[o] = x / l; out[o + 1] = y / l; out[o + 2] = z / l; out[o + 3] = w / l;
};

export const mId = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
export function mTRS(p, q, s, out = new Float32Array(16)) {
  const [x, y, z, w] = q, x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
  out[0] = (1 - yy - zz) * s[0]; out[1] = (xy + wz) * s[0]; out[2] = (xz - wy) * s[0]; out[3] = 0;
  out[4] = (xy - wz) * s[1]; out[5] = (1 - xx - zz) * s[1]; out[6] = (yz + wx) * s[1]; out[7] = 0;
  out[8] = (xz + wy) * s[2]; out[9] = (yz - wx) * s[2]; out[10] = (1 - xx - yy) * s[2]; out[11] = 0;
  out[12] = p[0]; out[13] = p[1]; out[14] = p[2]; out[15] = 1;
  return out;
}
// คูณเมทริกซ์แบบระบุตำแหน่งใน buffer ได้ (ใช้กับกระดูกจำนวนมาก)
export function mMulTo(o, oi, a, ai, b, bi) {
  for (let c = 0; c < 4; c++) {
    const b0 = b[bi + c * 4], b1 = b[bi + c * 4 + 1], b2 = b[bi + c * 4 + 2], b3 = b[bi + c * 4 + 3];
    for (let r = 0; r < 4; r++) o[oi + c * 4 + r] = a[ai + r] * b0 + a[ai + 4 + r] * b1 + a[ai + 8 + r] * b2 + a[ai + 12 + r] * b3;
  }
  return o;
}
export const mMul = (a, b, o = new Float32Array(16)) => mMulTo(o, 0, a, 0, b, 0);
export const mPoint = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];
export const mDir = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2], m[1] * v[0] + m[5] * v[1] + m[9] * v[2], m[2] * v[0] + m[6] * v[1] + m[10] * v[2]];
export const mProject = (m, v) => {
  const w = m[3] * v[0] + m[7] * v[1] + m[11] * v[2] + m[15], p = mPoint(m, v);
  return [p[0] / w, p[1] / w, p[2] / w, w];
};
export function mPersp(fov, asp, n, f) {
  const t = 1 / Math.tan(fov / 2), o = new Float32Array(16);
  o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f);
  return o;
}
export function mOrtho(l, r, b, t, n, f) {
  const o = new Float32Array(16);
  o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n); o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1;
  return o;
}
export function mLook(eye, dir, up = [0, 1, 0]) {
  const z = norm(mul(dir, -1)); let x = cross(up, z);
  if (len(x) < 1e-5) x = cross([0, 0, 1], z);
  x = norm(x); const y = cross(z, x), o = new Float32Array(16);
  o[0] = x[0]; o[4] = x[1]; o[8] = x[2]; o[12] = -dot(x, eye);
  o[1] = y[0]; o[5] = y[1]; o[9] = y[2]; o[13] = -dot(y, eye);
  o[2] = z[0]; o[6] = z[1]; o[10] = z[2]; o[14] = -dot(z, eye); o[15] = 1;
  return o;
}
export function mInv(m) {
  const o = new Float32Array(16), [a, b, c, d, e, f, g, h, i, j, k, l, n, p, q, r] = m;
  const s0 = a * f - b * e, s1 = a * g - c * e, s2 = a * h - d * e, s3 = b * g - c * f, s4 = b * h - d * f, s5 = c * h - d * g;
  const c5 = k * r - l * q, c4 = j * r - l * p, c3 = j * q - k * p, c2 = i * r - l * n, c1 = i * q - k * n, c0 = i * p - j * n;
  const t = 1 / (s0 * c5 - s1 * c4 + s2 * c3 + s3 * c2 - s4 * c1 + s5 * c0);
  o[0] = (f * c5 - g * c4 + h * c3) * t; o[1] = (-b * c5 + c * c4 - d * c3) * t; o[2] = (p * s5 - q * s4 + r * s3) * t; o[3] = (-j * s5 + k * s4 - l * s3) * t;
  o[4] = (-e * c5 + g * c2 - h * c1) * t; o[5] = (a * c5 - c * c2 + d * c1) * t; o[6] = (-n * s5 + q * s2 - r * s1) * t; o[7] = (i * s5 - k * s2 + l * s1) * t;
  o[8] = (e * c4 - f * c2 + h * c0) * t; o[9] = (-a * c4 + b * c2 - d * c0) * t; o[10] = (n * s4 - p * s2 + r * s0) * t; o[11] = (-i * s4 + j * s2 - l * s0) * t;
  o[12] = (-e * c3 + f * c1 - g * c0) * t; o[13] = (a * c3 - b * c1 + c * c0) * t; o[14] = (-n * s3 + p * s1 - q * s0) * t; o[15] = (i * s3 - j * s1 + k * s0) * t;
  return o;
}
// ระนาบ 6 ด้านของกล้อง ใช้ตัดของที่อยู่นอกจอ
export function frustum(m) {
  const pl = [];
  for (let i = 0; i < 3; i++) for (const s of [1, -1]) {
    const p = [m[3] + s * m[i], m[7] + s * m[4 + i], m[11] + s * m[8 + i], m[15] + s * m[12 + i]], l = Math.hypot(p[0], p[1], p[2]);
    pl.push(p.map((v) => v / l));
  }
  return pl;
}
export const inFrustum = (pl, x, y, z, r) => { for (const p of pl) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false; return true; };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const hex3 = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));

// noise แบบ value + fbm ใช้ปั้นพื้นและทำพื้นผิว
const H = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const vnoise = (x, y, per = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = (a) => (per ? ((a % per) + per) % per : a);
  return lerp(lerp(H(w(xi), w(yi)), H(w(xi + 1), w(yi)), u), lerp(H(w(xi), w(yi + 1)), H(w(xi + 1), w(yi + 1)), u), v);
};
export const fbm = (x, y, o = 4, per = 0) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x, y, per); t += a; a *= 0.5; x *= 2; y *= 2; per *= 2; } return s / t; };
