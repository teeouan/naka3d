// ตารางไหล: คำนวณระยะจากเป้าหมายไปทุกช่องครั้งเดียว ฝูงกี่ตัวก็เดินตามได้โดยไม่ต้องหาทางทีละตัว
// ใช้กับ Grid ของ src/fps/grid.js · ไม่แตะ WebGL
const UP = 0.56, FAR = 1e9;
export class Flow {
  constructor(grid) { this.g = grid; this.d = new Int32Array(grid.n).fill(FAR); this.key = ''; }
  /** goals = จุดเป้าหมาย [[x, y, z], ...] · คำนวณใหม่เฉพาะเมื่อเป้าย้ายช่อง */
  aim(goals) {
    const g = this.g, s = goals.map((p) => g.near(p)).filter((n) => n >= 0), key = s.join();
    if (!s.length || key === this.key) return false;
    this.key = key; const d = this.d.fill(FAR), B = Array.from({ length: 8 }, () => []); let left = 0;
    for (const n of s) { d[n] = 0; B[0].push(n); left++; }
    // ก้าวตรงราคา 5 ก้าวเฉียงราคา 7 ถังแปดใบจึงเรียงลำดับได้โดยไม่ต้องใช้ฮีป
    for (let c = 0; left > 0; c++) {
      const b = B[c & 7];
      while (b.length) {
        const n = b.pop(); left--; if (d[n] !== c) continue;
        for (let k = 0; k < 8; k++) {
          const m = g.nb[n * 8 + k]; if (m < 0 || g.y[n] - g.y[m] > UP) continue;
          const v = c + (k > 3 ? 7 : 5); if (v < d[m]) { d[m] = v; B[v & 7].push(m); left++; }
        }
      }
    }
    return true;
  }
  /** ระยะเดินถึงเป้า (เมตร) หรือ Infinity ถ้าไปไม่ถึง */
  dist(p) { const n = this.g.near(p, 3); return n < 0 || this.d[n] >= FAR ? Infinity : this.d[n] / 5 * this.g.c; }
  /** จุดที่ควรเดินไปต่อ มองล่วงหน้า step ช่อง */
  next(p, step = 3) {
    const { g, d } = this; let n = g.near(p, 3); if (n < 0) return null;
    for (let i = 0; i < step; i++) { let b = n; for (let k = 0; k < 8; k++) { const m = g.nb[n * 8 + k]; if (m >= 0 && d[m] < d[b]) b = m; } if (b === n) break; n = b; }
    return g.p(n);
  }
}
