// หน้าต่างค้นตัวละครจาก OpenGame: ค้น กรอง ดูภาพ แล้วโหลดเข้าคลังของฉันในเบราว์เซอร์นี้
import { h, icon } from './dom.js';
import { search, types, labelOf, FILTER, HOME, LICENSE } from '../game/gcd.js';
export class GcdPanel {
  constructor(ui) {
    this.ui = ui; this.app = ui.app; this.o = {}; this.list = []; this.total = 0; this.busy = null; const go = () => { clearTimeout(this.tm); this.tm = setTimeout(() => this.find(), 350); };
    this.q = h('input.in', { type: 'search', placeholder: 'ค้นเป็นภาษาอังกฤษ เช่น knight, robot, witch', 'aria-label': 'ค้นหาตัวละคร', oninput: () => { this.o.q = this.q.value.trim(); go(); } });
    this.sel = Object.entries(FILTER).map(([k, t]) => h('select.in', { 'aria-label': t, 'data-f': k, onchange: (e) => { this.o[k] = e.target.value; this.find(); } }, h('option', { value: '' }, t + ': ทั้งหมด')));
    this.msg = h('p.gc-m', { role: 'status' }); this.grid = h('div.gc-g'); this.more = h('button.bt', { hidden: true, onclick: () => this.find(true) }, 'ดูเพิ่ม');
    const link = (u, t) => h('a', { href: u, target: '_blank', rel: 'noopener' }, t);
    this.box = h('div.gc', { role: 'dialog', 'aria-label': 'ตัวละครจาก OpenGame', onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Escape') this.close(); } }, h('div.gc-w', null, h('header', null, h('h2', null, 'ตัวละครจาก OpenGame'), h('button.tb', { title: 'ปิด', 'aria-label': 'ปิด', onclick: () => this.close() }, icon('x'))), h('div.gc-f', null, this.q, this.sel), h('div.gc-s', null, this.msg, this.grid, this.more), h('footer', null, 'ใช้ในเกมของคุณได้ รวมถึงเกมที่ขาย ห้ามนำไฟล์ตัวละครหรือท่าไปแจกต่อ ', link(LICENSE, 'อ่านสัญญา'), ' ', link(HOME, 'เว็บต้นทาง'))));
    this.box.addEventListener('pointerdown', (e) => { if (e.target === this.box) this.close(); }); ui.root.append(this.box); if (!this.app.touch) this.q.focus(); this.find(); types().then((T) => this.sel.forEach((s) => { for (const x of T[s.dataset.f] || []) s.append(h('option', { value: x.key }, `${labelOf(x)} (${x.characters})`)); })).catch(() => { });
  }
  close() { this.ac?.abort(); this.dl?.abort(); clearTimeout(this.tm); this.box.remove(); this.ui.gcd = null; }
  async find(more) {
    this.ac?.abort(); const ac = (this.ac = new AbortController()); this.more.hidden = true; if (!more) { this.list = []; this.msg.textContent = 'กำลังค้นหา'; }
    try { const r = await search({ ...this.o, offset: this.list.length }, ac.signal); if (this.ac !== ac) return; const l = r.list.filter((x) => !this.list.some((y) => y.id === x.id)); if (!more) this.grid.replaceChildren(); this.list.push(...l); this.grid.append(...l.map((x) => this.tile(x))); this.msg.textContent = r.total ? `พบ ${r.total.toLocaleString()} ตัว` : 'ไม่พบตัวละคร ลองคำอื่นหรือล้างตัวกรอง'; this.more.hidden = !l.length || this.list.length >= r.total; }
    catch (e) { if (e.name === 'AbortError') return; this.msg.replaceChildren(e.message + ' ', h('button.bt', { onclick: () => this.find(more) }, 'ลองใหม่')); }
  }
  tile(x) {
    const has = () => this.app.W.defs.has('gcd:' + x.id), st = h('small'), show = () => { st.textContent = has() ? 'มีในคลังแล้ว' : ''; }, b = h('button.gc-t', { 'data-id': x.id, title: x.name, onclick: () => this.take(x, b, st, show) }, x.pic && h('img', { src: x.pic, alt: '', loading: 'lazy', crossOrigin: 'anonymous' }), h('span', null, x.name), st); show(); return b;
  }
  async take(x, b, st, show) {
    if (this.dl) return this.ui.toast('กำลังโหลดตัวก่อนหน้าอยู่'); const ac = (this.dl = new AbortController()); b.classList.add('on'); try { await this.app.addGcd(x.id, { signal: ac.signal, onp: (p) => { st.textContent = p < 1 ? `กำลังโหลด ${Math.round(p * 100)}%` : 'กำลังเตรียมโมเดล'; } }); if (ac.signal.aborted) return; this.dl = null; this.close(); const ui = this.ui; ui.group = 'mine'; ui.ltab = 'lib'; ui.left(); ui.ed.ghostStart('gcd:' + x.id); ui.hidePanels(); ui.toast(this.app.touch ? 'แตะบนฉากเพื่อวาง' : 'คลิกบนฉากเพื่อวาง'); }
    catch (e) { if (e.name !== 'AbortError') { this.ui.toast('นำเข้าไม่ได้: ' + e.message); b.classList.remove('on'); show(); } } finally { if (this.dl === ac) this.dl = null; }
  }
}
