// แผงเปลี่ยนตัวละครระหว่างเล่น: เลือกจากทุกแบบในคลังและตัวที่ผู้ใช้เก็บเอง เกมหยุดรอระหว่างเลือก
import { h, icon } from '../editor/dom.js';
import { SCHEMES, isSculpt } from './cast.js';
/** หมวดในแผง: ตัวที่ปั้นด้วยโค้ดขึ้นก่อน ที่เหลืออยู่หมวดสุดท้าย */
export const GROUPS = [['ผู้ชาย', ['kla', 'akki', 'phupha', 'tarn', 'ngao', 'singh', 'yod', 'kiri']], ['ผู้หญิง', ['rin', 'vela', 'muk', 'nara']], ['ชาวเมือง', ['nuan', 'thian', 'mung', 'yaibua', 'tonhom']], ['อสูร', ['z_drake', 'z_boulder', 'z_raptor', 'z_clock', 'z_sting', 'z_crab', 'z_moth', 'z_jelly']]];
const RANK = new Map(GROUPS.flatMap(([, l], g) => l.map((k, i) => ['p_' + k, g * 100 + i])));
/** ตัวละครทุกแบบที่เล่นได้ เรียงตามคลัง */
export const roster = (W) => [...W.sets.values()].filter((d) => d.items?.length === 1 && d.items[0].char).map((d, i) => [d, RANK.get(d.key) ?? 1000 + i]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
export class Who {
  constructor(app, root) { this.app = app; this.root = root; this.btn = h('button.who', { type: 'button', onclick: () => this.toggle() }, icon('user'), app.touch ? 'เปลี่ยนตัว' : 'เปลี่ยนตัว (G)'); root.append(this.btn);
    // คำขอล็อกเมาส์ที่ค้างอยู่อาจสำเร็จหลังเปิดแผง ต้องปลดซ้ำ ไม่งั้นคลิกตกที่ผืนวาด
    document.addEventListener('pointerlockchange', () => { if (this.box && document.pointerLockElement) document.exitPointerLock(); });
  }
  get G() { return this.app.G; }
  toggle() { if (this.box) this.close(); else this.open(); }
  open() {
    const G = this.G; if (this.box || !G.canSwap?.()) return; G.menu = true; this.app.input.rest?.(); if (document.pointerLockElement) document.exitPointerLock();
    const cur = G.me?.k || '', todo = [], tile = (k, label, d) => { const pic = h('span.wp', null, !d && icon('undo')), b = h('button' + (k === cur ? '.on' : ''), { type: 'button', 'data-who': k, 'aria-pressed': String(k === cur), onclick: () => { this.close(); G.swap(k); } }, pic, h('span', null, label)); if (d) todo.push([pic, d]); return b; };
    this.grid = h('div.wg', null, tile('', 'ตัวของฉาก'), this.tiles(tile));
    this.box = h('div.wb', { role: 'dialog', 'aria-label': 'เลือกตัวละคร' }, h('div.wi', null, h('div.wh', null, h('h2', null, 'เลือกตัวละคร'), h('button.wx', { type: 'button', 'aria-label': 'ปิด', onclick: () => this.close() }, icon('x'))), this.dyes(), this.grid)); this.box.addEventListener('pointerdown', (e) => { if (e.target === this.box) this.close(); }); this.root.append(this.box); (this.grid.querySelector('.on') || this.grid.firstChild).focus();
    const box = this.box, fill = () => { if (this.box !== box) return; for (const [p, d] of todo.splice(0, 3)) p.append(this.app.thumb(d)); if (todo.length) requestAnimationFrame(fill); }; fill(); // ภาพย่อทยอยวาด ไม่ให้เฟรมค้าง
  }
  /** แถวสีชุด: มีเฉพาะตัวละครที่ปั้นด้วยโค้ด */
  dyes() {
    const G = this.G, c = G.P?.char; if (!isSculpt(c)) return ''; const base = this.app.W.cast.swatch(G.P.model, c), on = JSON.stringify(G.me?.c || {});
    return h('div.wd', { role: 'group', 'aria-label': 'สีชุด' }, h('b', null, 'สีชุด'), SCHEMES.map(([n, q]) => h('button' + (JSON.stringify(q) === on ? '.on' : ''), { type: 'button', 'data-dye': n, 'aria-pressed': String(JSON.stringify(q) === on), onclick: () => { this.close(); G.dye(q); } }, h('i', { style: `background:linear-gradient(135deg,${q.main || base.main || '#888'} 50%,${q.alt || base.alt || '#ccc'} 50%)` }), h('span', null, n))));
  }
  tiles(tile) { let g = -1; return roster(this.app.W).flatMap((d) => { const r = RANK.get(d.key), n = r === undefined ? GROUPS.length : Math.floor(r / 100), t = tile(d.key, d.label, d); if (n === g) return [t]; g = n; return [h('h3.wt', null, GROUPS[n]?.[0] || 'ตัวอื่นในคลัง'), t]; }); }
  close() { if (!this.box) return; this.box.remove(); this.box = this.grid = null; this.G.menu = false; const I = this.app.input; if (this.app.playing && I.on && !this.app.touch) I.lock(); }
  /** ปุ่มลูกศรเลื่อนช่องเลือก */
  key(e) { if (e.code === 'Escape' || e.code === 'KeyG') { e.preventDefault(); if (!e.repeat) this.close(); return; } const l = [...this.grid.querySelectorAll('button')], n = getComputedStyle(this.grid).gridTemplateColumns.split(' ').length, d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[e.code]; if (!d) return; e.preventDefault(); l[Math.max(0, Math.min(l.length - 1, l.indexOf(document.activeElement) + d))].focus(); }
  /** ตัวถัดไปหรือก่อนหน้าโดยไม่เปิดแผง */
  step(n) { const G = this.G; if (!G.canSwap?.()) return; const l = ['', ...roster(this.app.W).map((d) => d.key)]; G.swap(l[(l.indexOf(G.me?.k || '') + n + l.length) % l.length]); }
}
