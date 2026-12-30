// ปุ่มและหน้าจอของโหมดดวลแรงโน้มถ่วง
import { h, icon } from '../editor/dom.js';
import { dead } from '../game/feel.js';
import { stickPad } from '../game/hud.js';
import { KIT, other } from './sim.js';
const KEYS = { Space: 'jump', KeyJ: 'atk', Digit1: 's1', KeyQ: 's1', Digit2: 's2', KeyE: 's2', Digit3: 's3', KeyR: 's3' };
export class DuelInput {
  constructor(app) {
    this.app = app; this.on = false; this.rest(); addEventListener('keydown', (e) => { if (!this.on) return; if (e.code === 'Escape') { app.stop(); return; } if (!app.G.who || app.hud.box) return; if (/^(Space|Arrow)/.test(e.code)) e.preventDefault(); if (!e.repeat && KEYS[e.code]) this.hit[KEYS[e.code]] = 1; this.k.add(e.code); }); addEventListener('keyup', (e) => this.k.delete(e.code)); addEventListener('blur', () => this.rest());
    const c = app.canvas; c.addEventListener('mousedown', (e) => { if (!this.on || app.touch || !app.G.who) return; if (e.button === 2) this.dn.guard = 1; else if (!e.button) { this.hit.atk = 1; this.dn.atk = 1; } }); addEventListener('mouseup', (e) => { if (e.button === 2) this.dn.guard = 0; else if (!e.button && !app.touch) this.dn.atk = 0; });
  }
  rest() { this.k = new Set(); this.hit = {}; this.dn = {}; this.stick = [0, 0]; } begin() { this.on = true; this.rest(); } end() { this.on = false; this.rest(); }
  read() {
    const k = this.k, a = (x, y) => (k.has(x) || k.has(y) ? 1 : 0), o = { x: a('KeyD', 'ArrowRight') - a('KeyA', 'ArrowLeft') + this.stick[0], y: a('KeyW', 'ArrowUp') - a('KeyS', 'ArrowDown') + this.stick[1], atk: k.has('KeyJ') || !!this.dn.atk, guard: k.has('KeyF') || k.has('ShiftLeft') || !!this.dn.guard, jump: k.has('Space') || !!this.dn.jump, hit: this.hit }; this.hit = {};
    const g = navigator.getGamepads?.()?.find?.((q) => q?.connected); if (g) { const m = dead(g.axes[0], g.axes[1]), b = (i) => !!g.buttons[i]?.pressed, w = this.gp || {}; o.x += m[0]; o.y -= m[1]; for (const [i, n] of [[0, 'jump'], [2, 'atk'], [3, 's1'], [1, 's2'], [5, 's3']]) if (b(i) && !w[i]) o.hit[n] = 1; o.guard ||= b(4) || b(6); o.jump ||= b(0); this.gp = Object.fromEntries([0, 1, 2, 3, 5].map((i) => [i, b(i)])); } return o;
  }
}
const put = (e, t) => { if (e.textContent !== t) e.textContent = t; };
export class DuelHud {
  constructor(app) {
    this.app = app; const I = app.inputU, bar = (k) => { const hp = h('s'), en = h('s'), st = h('s'), nm = h('b', null, KIT[k].name), tx = h('small'), e = h('div.dp.' + k, null, h('div.dn', null, nm, tx), h('i.dh', null, hp), h('i.de', null, en), k === 'phupha' && h('i.dc', null, st)); return { e, hp, en, st, tx }; }; this.b = { vela: bar('vela'), phupha: bar('phupha') };
    const act = (k, cl) => { const cd = h('i'), t = h('span'), kb = h('kbd'), e = h('button.db' + cl, { type: 'button' }, cd, t, !app.touch && kb), off = () => { I.dn[k] = 0; e.classList.remove('dn'); }; e.addEventListener('pointerdown', (x) => { x.preventDefault(); I.hit[k] = 1; I.dn[k] = 1; e.classList.add('dn'); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(n, off); return { e, cd, t, kb, k }; };
    this.ac = [['atk', '.a', 'คลิก / J'], ['guard', '.g', 'คลิกขวา / F'], ['s1', '.s1', '1'], ['s2', '.s2', '2'], ['s3', '.s3', '3'], ['jump', '.j', 'เว้นวรรค']].map(([k, c, key]) => { const q = act(k, c); q.kb.textContent = key; return q; }); this.tip = h('div.dt', { role: 'status' }); this.pd = stickPad(I);
    this.root = h('div', { id: 'du', hidden: true }, h('button.stx', { type: 'button', 'aria-label': 'กลับไปแก้ฉาก', onclick: () => app.stop() }, icon('left')), h('div.dtop', null, this.b.vela.e, this.b.phupha.e), this.pd, (this.row = h('div.dr', null, this.ac.map((q) => q.e))), this.tip); document.body.insertBefore(this.root, document.getElementById('load'));
  }
  show(on) { this.root.hidden = !on; if (!on) this.close(); } off() { } close() { this.box?.remove(); this.box = null; }
  panel(t, p, l) { this.close(); this.root.append((this.box = h('div.dx', { role: 'dialog', 'aria-label': t }, h('h2', null, t), p && h('p', null, p), h('div', null, l.map(([a, s, f]) => h('button.bt', { type: 'button', onclick: () => { this.close(); f(); } }, h('b', null, a), s && h('span', null, s))))))); this.lab(); this.box.querySelector('button')?.focus({ preventScroll: true }); }
  lobby() { const G = this.app.G; this.panel('ดวลแรงโน้มถ่วง', '', [...Object.entries(KIT).map(([k, d]) => [`เล่นเป็น${d.name}`, d.tip, () => G.pick(k)]), ['ดูบอทสู้กัน', 'กล้องหมุนรอบลาน จบแล้วเริ่มใหม่เอง', () => G.pick(null)]]); }
  result(win) { const G = this.app.G; this.panel(win ? 'ชนะ' : 'แพ้', '', [['เล่นอีกครั้ง', '', () => G.pick(G.who)], [`สลับไปเล่น${KIT[other(G.who)].name}`, '', () => G.pick(other(G.who))], ['กลับไปเลือกตัว', '', () => { G.pick(null); this.lobby(); }]]); }
  lab() { const w = this.app.G.who, on = !!w && !this.box; this.root.classList.toggle('pl', on); if (w) for (const q of this.ac) q.t.textContent = q.k === 'jump' ? 'กระโดด' : KIT[w].acts[q.k] ? KIT[w].label[q.k] : KIT[w].label.guard; if (on) { const k = this.app.touch ? '' : ' (ปุ่ม 1)'; this.say(w === 'vela' ? `กดยกหิน${k} แล้วกดขว้างหิน` : `กดรับแรงค้างตอนโดนหิน แล้วกดคืนแรง${k}`, 5); } }
  say(t, s = 1.6) { this.tip.textContent = t; this.tip.classList.add('on'); this.tt = s; }
  no(k) { const G = this.app.G, f = G.me, a = f.K.acts[k]; if (k === 'atk') return; this.say(f.cd[k] > 0 ? `${f.K.label[k]}ยังไม่พร้อม` : f.k === 'phupha' && k === 's1' ? 'ยังไม่มีแรงให้คืน ตั้งรับก่อน' : f.en < a[2] ? 'พลังไม่พอ' : ''); }
  tick(G, dt) {
    if (!G.D) return; this.root.classList.toggle('ik', !!G.I.ink()); if (this.tt > 0 && (this.tt -= dt) <= 0) this.tip.classList.remove('on'); for (const f of G.D.f) { const b = this.b[f.k]; b.hp.style.width = Math.max(0, f.hp / f.K.hp * 100) + '%'; b.en.style.width = f.en + '%'; if (f.k === 'phupha') b.st.style.width = f.C.k * 100 + '%'; put(b.tx, f.k === 'vela' ? (f.held ? `หิน ${f.held}` : '') : f.C.broke > 0 ? 'การ์ดแตก' : f.C.k > 0.05 ? `แรงสะสม ${Math.round(f.C.k * 100)}%` : ''); }
    if (!G.who) return; const f = G.me; for (const q of this.ac) { const a = f.K.acts[q.k]; if (!a) continue; const c = f.cd[q.k] || 0; q.cd.style.height = clampPct(c / (a[0] + a[3])) + '%'; q.e.classList.toggle('no', f.en < a[2] || (f.k === 'phupha' && q.k === 's1' && f.C.k <= 0.1)); }
  }
}
const clampPct = (v) => Math.max(0, Math.min(1, v || 0)) * 100;
