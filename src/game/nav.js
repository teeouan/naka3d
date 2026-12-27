// หาทางอ้อมสิ่งกีดขวาง: แผ่ระยะทางจากผู้เล่นออกไปบนตาราง แล้วให้ศัตรูเดินลงตามระยะ (ไม่แตะ WebGL)
const N = 72, H = N / 2, SQ = Math.SQRT2, DIR = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, SQ], [1, -1, SQ], [-1, 1, SQ], [-1, -1, SQ]];
export class Nav {
  constructor(phys) { this.P = phys; this.wall = new Map(); this.d = new Float32Array(N * N); this.key = ''; this.t = -9; }
  /** ช่องนี้เดินไม่ได้ (จำผลไว้ ล้างทุก 4 วินาทีเผื่อประตูเปิด) */
  shut(x, z) { const k = x * 8192 + z; let v = this.wall.get(k); if (v === undefined) { const y = this.P.height(x, z); v = y < 0.1 || !!this.P.sphere([x, y + 0.95, z], 0.42); this.wall.set(k, v); } return v; }
  /** คำนวณใหม่เมื่อผู้เล่นย้ายช่อง ไม่เกินสองครั้งต่อวินาที */
  update(p, now) {
    const cx = Math.round(p[0]), cz = Math.round(p[2]), key = cx + ',' + cz; if (now - (this.tw ?? -9) > 4 || now < this.tw) { this.wall.clear(); this.tw = now; this.key = ''; } if (key === this.key || (now - this.t < 0.5 && now >= this.t)) return; this.key = key; this.t = now; this.cx = cx; this.cz = cz;
    const d = this.d.fill(Infinity), q = [H * N + H]; d[q[0]] = 0;
    for (let h = 0; h < q.length; h++) { const o = q[h], i = o % N, k = (o - i) / N, b = d[o]; for (const [a, c, w] of DIR) { const x = i + a, z = k + c; if (x < 0 || z < 0 || x >= N || z >= N || b + w >= d[z * N + x] - 1e-4) continue; const X = cx + x - H, Z = cz + z - H; if (this.shut(X, Z) || (w > 1 && (this.shut(X - a, Z) || this.shut(X, Z - c)))) continue; d[z * N + x] = b + w; q.push(z * N + x); } if (q.length > N * N * 8) break; }
  }
  /** จุดถัดไปที่ควรเดินไป หรือ null ถ้าไม่มีทาง */
  next(p) { if (!this.key) return null; const i = Math.round(p[0]) - this.cx + H, k = Math.round(p[2]) - this.cz + H; let best = null, bd = Infinity; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const x = i + a, z = k + c; if (x < 0 || z < 0 || x >= N || z >= N || (!a && !c)) continue; const v = this.d[z * N + x] + Math.hypot(this.cx + x - H - p[0], this.cz + z - H - p[2]); if (v < bd) { bd = v; best = [this.cx + x - H, p[1], this.cz + z - H]; } } return best; }
}
