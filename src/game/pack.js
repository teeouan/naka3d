// หน้าจอกระเป๋า: ช่องใช้ด่วนสี่ช่อง ป้ายของที่เพิ่งได้ และแผงกระเป๋า เกมหยุดรอระหว่างเปิดแผง
import { h, icon } from '../editor/dom.js';
import { ITEMS, IKEYS, KINDS, PX, nameOf, tell, spends } from './items.js';
/** วาดไอคอนเป็นผืนภาพ 32x32 (ขยายด้วย CSS แบบไม่เบลอ) */
export function itemIcon(I, k) { const c = document.createElement('canvas'); c.width = c.height = PX; c.className = 'ii'; const x = c.getContext('2d'), d = x.createImageData(PX, PX), o = IKEYS.indexOf(k) * PX * PX; for (let i = 0; i < PX * PX; i++) { const q = I.pal[I.px[o + i]]; if (q) d.data.set([...q, 255], i * 4); } x.putImageData(d, 0, 0); return c; }
export class Pack {
  constructor(app, root) {
    this.app = app; this.root = root; const t = app.touch; this.btn = h('button.bgb', { type: 'button', 'aria-label': 'เปิดกระเป๋า', onclick: () => this.toggle() }, icon('bag'), !t && h('kbd', null, 'B'));
    this.qs = [0, 1, 2, 3].map((i) => { const b = h('button.qs', { type: 'button' }); b.addEventListener('pointerdown', (e) => { e.preventDefault(); app.input.hit.quick = i + 1; }); b.addEventListener('click', (e) => { if (!e.detail) app.input.hit.quick = i + 1; }); return b; });
    this.bar = h('div.qb', { hidden: true }, this.btn, this.qs); this.got = h('div.gn', { role: 'status' }); root.append(this.bar, this.got);
    document.addEventListener('pointerlockchange', () => { if (this.box && document.pointerLockElement) document.exitPointerLock(); });
  }
  get G() { return this.app.G; }
  get ready() { const G = this.G; return G === this.app.adv?.[0] && !!G.bag && (G.packs || G.bag.total > 0); }
  /** วาดช่องใหม่ · k, d = ของที่เพิ่งเปลี่ยนและจำนวน */
  draw(k, d) {
    const G = this.G, on = this.ready; this.bar.hidden = !on; this.root.classList.toggle('pk4', on); if (!on) { this.got.replaceChildren(); return; }
    this.qs.forEach((b, i) => { const q = G.slots[i], n = q ? G.bag.count(q) : 0, key = q + ':' + n; if (b.dataset.k === key) return; b.dataset.k = key; b.replaceChildren(...[q && itemIcon(G.W.items, q), n > 0 && h('b', null, String(n)), !this.app.touch && h('kbd', null, String(i + 1))].filter(Boolean)); b.classList.toggle('no', !n); b.disabled = !n; b.setAttribute('aria-label', q ? `ใช้${nameOf(q)} เหลือ ${n}` : `ช่องใช้ด่วน ${i + 1} ว่าง`); });
    if (d > 0) this.note(k, d); if (this.box) this.fill();
  }
  note(k, d) { const l = [...this.got.children].find((e) => e.dataset.k === k); if (l) { l.n += d; l.lastChild.textContent = `+${l.n} ${nameOf(k)}`; l.t = 2.6; return; } const e = h('div', { 'data-k': k }, itemIcon(this.G.W.items, k), h('span', null, `+${d} ${nameOf(k)}`)); e.n = d; e.t = 2.6; this.got.append(e); while (this.got.children.length > 4) this.got.firstChild.remove(); }
  tick(dt) { for (const e of [...this.got.children]) if ((e.t -= dt) <= 0) e.remove(); else e.style.opacity = Math.min(1, e.t / 0.4); }
  toggle() { if (this.box) this.close(); else this.open(); }
  open() {
    const G = this.G; if (this.box || G.menu || !this.ready || !G.canSwap()) return; G.menu = true; this.app.input.rest(); if (document.pointerLockElement) document.exitPointerLock();
    this.grid = h('div.wg.bgg'); this.det = h('div.bgd', { 'aria-live': 'polite' }); this.sel = G.bag.count(this.sel) ? this.sel : null; this.msg = '';
    this.box = h('div.wb', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'กระเป๋า' }, h('div.wi.bgw', null, h('div.wh', null, h('h2', null, 'กระเป๋า'), h('button.wx', { type: 'button', 'aria-label': 'ปิด', onclick: () => this.close() }, icon('x'))), h('div.bgm', null, this.grid, this.det)));
    this.box.addEventListener('pointerdown', (e) => { if (e.target === this.box) this.close(); }); this.root.append(this.box); this.fill(); (this.grid.querySelector('.on') || this.box.querySelector('.wx')).focus();
  }
  order() { const K = Object.keys(KINDS); return this.G.bag.list().map(([k]) => k).sort((a, b) => K.indexOf(ITEMS[a][1]) - K.indexOf(ITEMS[b][1]) || IKEYS.indexOf(a) - IKEYS.indexOf(b)); }
  fill() {
    const G = this.G, l = this.order(), had = this.grid.contains(document.activeElement); if (!l.includes(this.sel)) this.sel = l[Math.min(this.at || 0, l.length - 1)] || null; this.at = Math.max(0, l.indexOf(this.sel)); let g = ''; const top = this.grid.scrollTop;
    this.grid.replaceChildren(...(l.length ? l.flatMap((k) => { const n = G.bag.count(k), w = G.worn(k), t = ITEMS[k][1], b = h('button' + (k === this.sel ? '.on' : ''), { type: 'button', 'data-item': k, 'aria-pressed': String(k === this.sel), 'aria-label': `${nameOf(k)} ${n} ชิ้น${w ? ' ใช้อยู่' : ''}`, onclick: () => this.pick(k), ondblclick: () => this.use() }, itemIcon(G.W.items, k), h('span', null, nameOf(k)), n > 1 && h('b', null, String(n)), w && h('em', null, 'ใช้อยู่')); if (t === g) return [b]; g = t; return [h('h3.wt', null, KINDS[t]), b]; }) : [h('p.bge', null, 'กระเป๋ายังว่าง เดินชนของที่ลอยอยู่เพื่อเก็บ')])); this.grid.scrollTop = top; if (had) this.grid.querySelector('.on')?.focus({ preventScroll: true }); this.info();
  }
  pick(k) { if (this.sel !== k) this.msg = ''; this.sel = k; for (const b of this.grid.querySelectorAll('[data-item]')) { const on = b.dataset.item === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); } this.info(); }
  info() {
    const G = this.G, k = this.sel; this.det.hidden = !k; if (!k) return; const f = ITEMS[k][2], w = G.worn(k);
    this.det.replaceChildren(itemIcon(G.W.items, k), h('div', null, h('h3', null, nameOf(k)), h('p', null, tell(k))), h('div.bga', null, f && h('button.bt.pri', { type: 'button', onclick: () => this.use() }, spends(k) ? 'ใช้' : w ? 'เก็บ' : f.lit ? 'จุด' : f.hat || f.fast ? 'สวม' : 'ถือ'), f && h('div.bgs', { role: 'group', 'aria-label': 'ใส่ช่องใช้ด่วน' }, h('span', null, 'ช่องด่วน'), [0, 1, 2, 3].map((i) => h('button' + (G.slots[i] === k ? '.on' : ''), { type: 'button', 'aria-pressed': String(G.slots[i] === k), 'aria-label': 'ช่อง ' + (i + 1), onclick: () => { const o = G.slots.indexOf(k); if (o >= 0) G.slots[o] = o === i ? null : G.slots[i]; if (o !== i) G.slots[i] = k; this.draw(); } }, String(i + 1))))), h('p.bgr', { role: 'status' }, this.msg));
  }
  use() { const k = this.sel; if (!k) return; const no = this.G.useItem(k); this.msg = no || (spends(k) ? `ใช้${nameOf(k)}แล้ว` : this.G.worn(k) ? 'ใช้อยู่' : 'เก็บแล้ว'); if (!no && (ITEMS[k][2].fx || ITEMS[k][2].boom || ITEMS[k][2].bad)) { this.close(); return; } this.draw(); }
  close() { if (!this.box) return; this.box.remove(); this.box = this.grid = this.det = null; this.G.menu = false; const I = this.app.input; if (this.app.playing && I.on && !this.app.touch) I.lock(); }
  move(d, row) { const l = [...this.grid.querySelectorAll('[data-item]')]; if (!l.length) return; const i = l.findIndex((b) => b.dataset.item === this.sel); let n = i + d; if (row) { const a = l[i].getBoundingClientRect(), c = l.map((b, j) => [j, b.getBoundingClientRect()]).filter(([, r]) => (d > 0 ? r.top > a.top + 8 : r.top < a.top - 8)); if (!c.length) return; const y = d > 0 ? Math.min(...c.map(([, r]) => r.top)) : Math.max(...c.map(([, r]) => r.top)); n = c.filter(([, r]) => Math.abs(r.top - y) < 8).sort((p, q) => Math.abs(p[1].left - a.left) - Math.abs(q[1].left - a.left))[0][0]; } const b = l[Math.max(0, Math.min(l.length - 1, n))]; this.pick(b.dataset.item); b.focus(); }
  key(e) {
    if (e.code === 'Escape' || e.code === 'KeyB') { e.preventDefault(); if (!e.repeat) this.close(); return; } const m = { ArrowLeft: [-1], ArrowRight: [1], ArrowUp: [-1, 1], ArrowDown: [1, 1] }[e.code]; if (m) { e.preventDefault(); this.move(...m); return; }
    if (e.code === 'Enter' && document.activeElement?.dataset.item) { e.preventDefault(); if (!e.repeat) this.use(); return; } if (e.code === 'Tab') { const l = [...this.box.querySelectorAll('button')], a = document.activeElement; if (e.shiftKey ? a === l[0] : a === l.at(-1) || !l.includes(a)) { e.preventDefault(); (e.shiftKey ? l.at(-1) : l[0]).focus(); } }
  }
}
