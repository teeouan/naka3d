// ปุ่มและหน้าจอของโหมดศึกพันนาย
import { h, icon } from '../editor/dom.js';
import { clamp } from '../engine/math.js';
import { dead } from '../game/feel.js';
import { stickPad } from '../game/hud.js';
import { POW, HP, EN } from './sim.js';
const KEYS = { Digit1: 'lift', KeyQ: 'lift', Digit2: 'spear', KeyE: 'spear', Digit3: 'wing', KeyR: 'wing', Digit4: 'giant', KeyF: 'giant', Space: 'jump', KeyJ: 'atk' }, HOLD = ['lift', 'spear', 'atk'];
export class LegionInput {
  constructor(app) {
    this.app = app; this.on = false; this.pt = new Map(); this.rest(); const c = app.canvas, look = (x, y) => app.G.look?.(x, y);
    addEventListener('keydown', (e) => { if (!this.on) return; if (e.code === 'Escape') { app.stop(); return; } if (app.hud.box) return; if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault(); if (!e.repeat && KEYS[e.code]) this.hit[KEYS[e.code]] = 1; this.k.add(e.code); }); addEventListener('keyup', (e) => this.k.delete(e.code)); addEventListener('blur', () => this.rest());
    c.addEventListener('mousedown', (e) => { if (!this.on || app.touch || app.hud.box) return; if (document.pointerLockElement !== c) { this.lock(); return; } if (e.button === 2) { this.hit.lift = 1; this.dn.lift = 1; } else if (!e.button) { this.hit.atk = 1; this.dn.atk = 1; } }); addEventListener('mouseup', (e) => { if (app.touch) return; if (e.button === 2) this.dn.lift = 0; else if (!e.button) this.dn.atk = 0; });
    addEventListener('mousemove', (e) => { if (this.on && document.pointerLockElement === c) look(clamp(e.movementX, -200, 200) * 0.0024, clamp(e.movementY, -200, 200) * 0.002); });
    c.addEventListener('pointerdown', (e) => { if (this.on && e.pointerType !== 'mouse') { this.pt.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture(e.pointerId); } }); c.addEventListener('pointermove', (e) => { const o = this.pt.get(e.pointerId); if (this.on && o) { look((e.clientX - o[0]) * 0.0062, (e.clientY - o[1]) * 0.005); o[0] = e.clientX; o[1] = e.clientY; } }); for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, (e) => this.pt.delete(e.pointerId));
  }
  lock() { try { this.app.canvas.requestPointerLock?.()?.catch?.(() => { }); } catch { } }
  rest() { this.k = new Set(); this.hit = {}; this.dn = {}; this.stick = [0, 0]; this.pt.clear(); } begin() { this.on = true; this.rest(); if (!this.app.touch) this.lock(); } end() { this.on = false; this.rest(); if (document.pointerLockElement) document.exitPointerLock(); }
  read(dt) {
    const k = this.k, a = (...l) => (l.some((x) => k.has(x)) ? 1 : 0), o = { x: a('KeyD', 'ArrowRight') - a('KeyA', 'ArrowLeft') + this.stick[0], y: a('KeyW', 'ArrowUp') - a('KeyS', 'ArrowDown') + this.stick[1], sprint: !!a('ShiftLeft', 'ShiftRight') || Math.hypot(...this.stick) > 0.94, up: !!a('Space') || !!this.dn.jump, down: !!a('KeyC', 'ControlLeft'), hit: this.hit }; for (const n of HOLD) o[n] = !!this.dn[n] || Object.keys(KEYS).some((c) => KEYS[c] === n && k.has(c)); this.hit = {};
    const g = navigator.getGamepads?.()?.find?.((q) => q?.connected); if (g) { const m = dead(g.axes[0], g.axes[1]), l = dead(g.axes[2], g.axes[3]), b = (i) => !!g.buttons[i]?.pressed, w = this.gp || {}; o.x += m[0]; o.y -= m[1]; this.app.G.look?.(l[0] * dt * 2.8, l[1] * dt * 2); for (const [i, n] of [[0, 'jump'], [2, 'atk'], [7, 'atk'], [4, 'lift'], [5, 'spear'], [3, 'wing'], [1, 'giant']]) { if (b(i) && !w[i]) o.hit[n] = 1; if (b(i) && HOLD.includes(n)) o[n] = true; } o.up ||= b(0); o.sprint ||= b(6) || b(10); this.gp = Object.fromEntries([0, 1, 2, 3, 4, 5, 7].map((i) => [i, b(i)])); } return o;
  }
}
const put = (e, t) => { if (e.textContent !== t) e.textContent = t; }, ACT = [['atk', '.a', 'โจมตี', 'คลิก'], ['lift', '.s1', 'ยกทัพ', '1 ค้าง'], ['spear', '.s2', 'หอกน้ำ', '2 ค้าง'], ['wing', '.s3', 'ปีก', '3'], ['giant', '.s4', 'ร่างยักษ์', '4'], ['jump', '.j', 'กระโดด', 'เว้นวรรค']];
export class LegionHud {
  constructor(app) {
    this.app = app; const I = app.inputL; this.hp = h('s'); this.en = h('s'); this.left = h('b'); this.kl = h('span');
    this.ac = ACT.map(([k, c, t, key]) => { const cd = h('i'), tx = h('span', null, t), e = h('button.lb' + c, { type: 'button' }, cd, tx, !app.touch && h('kbd', null, key)), off = () => { I.dn[k] = 0; e.classList.remove('dn'); }; e.addEventListener('pointerdown', (x) => { x.preventDefault(); I.hit[k] = 1; I.dn[k] = 1; e.classList.add('dn'); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(n, off); return { e, cd, tx, k }; });
    this.tip = h('div.lt', { role: 'status' }); this.red = h('div.lr'); this.root = h('div', { id: 'lg', hidden: true }, this.red, h('button.stx', { type: 'button', 'aria-label': 'กลับไปแก้ฉาก', onclick: () => app.stop() }, icon('left')), h('div.lv', null, h('div', { role: 'img', 'aria-label': 'พลังชีวิต' }, h('i.lh', null, this.hp)), h('div', { role: 'img', 'aria-label': 'พลังน้ำ' }, h('i.le', null, this.en))), h('div.lc', null, h('small', null, 'ข้าศึกเหลือ'), this.left, this.kl), !app.touch && h('div.lx', { 'aria-hidden': 'true' }), stickPad(I), h('div.la', null, this.ac.map((q) => q.e)), this.tip); document.body.insertBefore(this.root, document.getElementById('load'));
  }
  show(on) { this.root.hidden = !on; if (on) { const t = this.app.touch; this.say(t ? 'กดยกทัพค้างไว้ แล้วปล่อยเพื่อทุ่มลง' : 'กด 1 ค้างเพื่อยกทัพ ปล่อยเพื่อทุ่มลง', 5); } else this.close(); } off() { } close() { this.box?.remove(); this.box = null; this.root.classList.remove('bx'); }
  result(win, L) { this.close(); this.root.classList.add('bx'); const s = Math.round(L.t); this.root.append((this.box = h('div.dx', { role: 'dialog', 'aria-label': win ? 'ชนะศึก' : 'พ่ายศึก' }, h('h2', null, win ? 'ชนะศึก' : 'พ่ายศึก'), h('p', null, `ล้มข้าศึก ${L.kills.toLocaleString()} นาย ใช้เวลา ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`), h('div', null, h('button.bt.pri', { type: 'button', onclick: () => { this.app.G.reset(); if (!this.app.touch) this.app.input.lock(); } }, 'สู้อีกครั้ง'), h('button.bt', { type: 'button', onclick: () => this.app.stop() }, 'กลับไปแก้ฉาก'))))); this.box.querySelector('button').focus({ preventScroll: true }); }
  say(t, s = 1.6) { put(this.tip, t); this.tip.classList.add('on'); this.tt = s; }
  hurt() { this.red.classList.remove('on'); void this.red.offsetWidth; this.red.classList.add('on'); }
  no(k) { const P = this.app.G.L.P; this.say(P.giant && k === 'giant' ? 'ร่างยักษ์ยังอยู่' : P.cd[k] > 0 ? `${POW[k].name}ยังไม่พร้อม` : 'พลังน้ำไม่พอ'); }
  tick(G, dt) {
    const L = G.L; if (!L) return; const P = L.P; if (this.tt > 0 && (this.tt -= dt) <= 0) this.tip.classList.remove('on'); this.hp.style.width = P.hp / HP * 100 + '%'; this.en.style.width = P.en / EN * 100 + '%'; put(this.left, L.left.toLocaleString()); { const f = L.n - L.left - L.kills; put(this.kl, `ล้ม ${L.kills.toLocaleString()}${f > 0 ? ' หนี ' + f : ''}`); }
    for (const q of this.ac) { const w = POW[q.k]; if (q.k === 'jump') { put(q.tx, P.fly ? 'บินสูง' : 'กระโดด'); continue; } if (!w) continue; if (q.k === 'wing') put(q.tx, P.fly ? 'ทิ้งตัว' : 'ปีก'); q.cd.style.height = clamp((P.cd[q.k] || 0) / w.cd) * 100 + '%'; q.e.classList.toggle('no', !(q.k === 'wing' && P.fly) && (P.en < w.en || P.cd[q.k] > 0)); }
  }
}
