// การนับแต้มเทนนิสหนึ่งเซ็ต: 15 30 40 ดิวซ์ ได้เปรียบ ไทเบรก และลำดับคนเสิร์ฟ
const PT = ['0', '15', '30', '40'];
export class Score {
  constructor(to = 4, first = 0) { this.to = to; this.pts = [0, 0]; this.games = [0, 0]; this.sv = first; this.tb = false; this.done = -1; }
  /** ฝั่งที่เสิร์ฟแต้มนี้ */
  get server() { return this.tb ? ((this.pts[0] + this.pts[1] + 1) >> 1) & 1 ? 1 - this.sv : this.sv : this.sv; }
  /** 0 = เสิร์ฟจากฝั่งขวา 1 = ฝั่งซ้าย */
  get half() { return (this.pts[0] + this.pts[1]) % 2; }
  /** ให้แต้มฝั่ง s คืน 'point' 'game' หรือ 'match' */
  win(s) {
    if (this.done >= 0) return 'match'; const p = this.pts, g = this.games, o = 1 - s; p[s]++; if (p[s] < (this.tb ? 7 : 4) || p[s] - p[o] < 2) return 'point';
    g[s]++; this.pts = [0, 0]; if (this.tb || (g[s] >= this.to && g[s] - g[o] >= 2)) { this.done = s; return 'match'; } this.sv = 1 - this.sv; if (g[0] === this.to && g[1] === this.to) this.tb = true; return 'game';
  }
  label(s) { const p = this.pts, o = 1 - s; if (this.tb) return String(p[s]); return p[s] >= 3 && p[o] >= 3 ? (p[s] > p[o] ? 'AD' : '40') : PT[p[s]]; }
  /** ข้อความประกาศ มองจากฝั่งเรา */
  call(names) { const [a, b] = this.pts; if (this.tb) return `ไทเบรก ${a} – ${b}`; if (a >= 3 && b >= 3) return a === b ? 'ดิวซ์' : `${names[a > b ? 0 : 1]}ได้เปรียบ`; return `${PT[a]} – ${PT[b]}`; }
  /** แต้มถัดไปของ s จะจบเกมหรือจบแมตช์ไหม */
  brink(s) { const c = Object.assign(new Score(this.to, this.sv), { pts: [...this.pts], games: [...this.games], tb: this.tb }), r = c.win(s); return r === 'point' ? '' : r; }
}
