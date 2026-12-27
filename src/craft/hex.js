// ตารางหกเหลี่ยมสองชั้น: ช่องใหญ่ = พื้นที่ดินหนึ่งระดับ แบ่งเป็นช่องเล็กสามต่อหนึ่งไว้วางของ
// ดัดแปลงจาก BitCraft (hex_coordinates.rs) Copyright Clockwork Laboratories, Inc. · Apache License 2.0
// แก้จากเดิม: เขียนใหม่เป็น JavaScript ตัดมิติและพิกัดแบบเลื่อนแถวออก เปลี่ยนขนาดช่อง
const RATIO = 0.8660254;
export const BIG = 4.2, SMALL = BIG / 3;
export const DIRS = [[0, 1], [1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1]];
export const key = (h) => h[0] + ',' + h[1], unkey = (k) => k.split(',').map(Number);
export const same = (a, b) => a[0] === b[0] && a[1] === b[1];
export const near = (h) => DIRS.map((d) => [h[0] + d[0], h[1] + d[1]]);
export const span = (a, b) => { const x = b[0] - a[0], z = b[1] - a[1]; return (Math.abs(x) + Math.abs(x + z) + Math.abs(z)) / 2; };
export const center = (h, R = BIG) => [(2 * h[0] + h[1]) * R * RATIO, 1.5 * h[1] * R];
export function at(px, pz, R = BIG) {
  let x = px / (R * RATIO * 2), y = -x; const o = pz / (R * 3); x -= o; y -= o; const z = -x - y; let a = Math.round(x), c = Math.round(z); const b = Math.round(y);
  if (a + b + c !== 0) { const dx = Math.abs(x - a), dy = Math.abs(y - b), dz = Math.abs(z - c); if (dx > dy && dx > dz) a = -b - c; else if (dz > dy) c = -a - b; } return [a + 0, c + 0];
}
/** วงแหวนรอบช่อง · disc = ทุกช่องในรัศมี */
export function ring(h, n) { if (n <= 0) return [h]; const o = []; let c = [h[0] + DIRS[2][0] * n, h[1] + DIRS[2][1] * n]; for (const d of [0, 5, 4, 3, 2, 1]) for (let k = 0; k < n; k++) { c = [c[0] + DIRS[d][0], c[1] + DIRS[d][1]]; o.push(c); } return o; }
export const disc = (h, n) => { const o = []; for (let i = 0; i <= n; i++) o.push(...ring(h, i)); return o; };
export const mid = (h) => [h[0] * 3, h[1] * 3];
/** ช่องใหญ่ที่ช่องเล็กทับอยู่: ช่องมุมทับสามช่อง ช่องอื่นทับช่องเดียว */
export function over(h) {
  const r = (x, z) => [Math.round(x / 3) + 0, Math.round(z / 3) + 0], c = r(...h), x = h[0] - c[0] * 3, z = h[1] - c[1] * 3;
  if ((x === -1 && (z === -1 || z === 2)) || (x === 2 && z === -1)) return [r(h[0] - 2, h[1] + 1), r(h[0] + 1, h[1] - 2), r(h[0] + 1, h[1] + 1)];
  if ((x === 1 && (z === -2 || z === 1)) || (x === -2 && z === 1)) return [r(h[0] + 2, h[1] - 1), r(h[0] - 1, h[1] + 2), r(h[0] - 1, h[1] - 1)];
  return [c];
}
/** มุมที่ k ของช่อง · ขอบ k (มุม k ถึง k+1) ติดกับเพื่อนบ้าน DIRS[k] */
export const corner = (h, k, R = BIG) => { const c = center(h, R), a = k * Math.PI / 3; return [c[0] + Math.sin(a) * R, c[1] + Math.cos(a) * R]; };
/** ถอดช่อง x แล้วเขตที่เหลือยังต่อถึงกันจากจุดศูนย์กลางไหม */
export function whole(set, root, x) { const left = new Set(set); left.delete(key(x)); const seen = new Set([key(root)]), q = [root]; while (q.length) for (const n of near(q.pop())) { const k = key(n); if (left.has(k) && !seen.has(k)) { seen.add(k); q.push(n); } } return seen.size === left.size; }
