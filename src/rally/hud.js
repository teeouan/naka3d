// หน้าจอและปุ่มของโหมดแรลลี่: เลือกระดับ เวลา ป้ายบอกโค้ง สรุปผล · คีย์บอร์ด จอยเกม จอสัมผัส
import { h, icon } from '../editor/dom.js';
import { optRows } from '../game/opts.js';
import { stickPad } from '../game/hud.js';
import { clamp } from '../engine/math.js';
import { LEVEL } from './bike.js';
const put = (e, t) => { if (e.textContent !== t) e.textContent = t; }, NS = 'http://www.w3.org/2000/svg', time = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${(t % 60).toFixed(2).padStart(5, '0')}`;
/** รูปโน้ต: ลูกศรหักตามระดับโค้งจริง */
function pic(n) {
  const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 48 48'); s.append(p); let d; if (n.type === 'turn') { const A = [168, 122, 92, 66, 44, 24][n.g - 1] * Math.PI / 180, m = n.left ? -1 : 1, r = n.g === 1 ? 6.5 : 9, x0 = n.g < 3 ? 24 - m * 8 : 24 - m * 5, P = [[x0, 44], [x0, 27]]; for (let i = 1; i <= 8; i++) { const a = A * i / 8; P.push([x0 + m * r * (1 - Math.cos(a)), 27 - r * Math.sin(a)]); } const e = P.at(-1), u = [m * Math.sin(A), -Math.cos(A)], q = [e[0] + u[0] * 9, e[1] + u[1] * 9], w = [-u[1], u[0]]; P.push(q); d = 'M' + P.map((v) => v.map((z) => z.toFixed(1)).join(' ')).join('L') + `M${[1, -1].map((k) => [q[0] - u[0] * 8 + w[0] * 8 * k, q[1] - u[1] * 8 + w[1] * 8 * k].map((z) => z.toFixed(1)).join(' ')).join(`L${(q[0] + u[0] * 2).toFixed(1)} ${(q[1] + u[1] * 2).toFixed(1)}L`)}`; }
  else d = { jump: 'M4 40h12l14-14v14h14M20 14c6-6 14-6 20 0M40 6v9h-9', water: 'M4 18c5-6 9-6 13 0s9 6 14 0 8-6 13 0M4 32c5-6 9-6 13 0s9 6 14 0 8-6 13 0', bridge: 'M4 34h40M10 42V10M38 42V10M10 12c8 16 20 16 28 0M18 34V22M24 34V24M30 34V22' }[n.type]; p.setAttribute('d', d); return s;
}
const NAME = { jump: 'เนินกระโดด', water: 'ลุยน้ำ', bridge: 'สะพาน' }, HARD = ['', 'หักศอก', 'แคบมาก', 'แคบ', 'กลาง', 'กว้าง', 'เกือบตรง'];
export class RallyHud {
  constructor(app) {
    this.app = app; this.modal = null; this.time = time; this.clk = h('b'); this.tg = h('span'); this.pr = h('s'); this.spd = h('em'); this.nA = h('div.na'); this.nB = h('div.nb'); this.msA = h('b'); this.msB = h('span'); this.ms = h('div.rm', { role: 'status' }, this.msA, this.msB); this.tip = h('div.rt');
    this.root = h('div', { id: 'ra', hidden: true }, h('div.rc', null, this.clk, h('i', null, this.pr, [1, 2, 3].map((k) => h('u', { style: `left:${k * 25}%` }))), h('div', null, this.tg, this.spd)), h('div.rn', null, this.nA, this.nB), this.ms, this.tip); const I = app.inputR; if (app.touch) this.pads(I); this.root.append(h('button.rp', { type: 'button', 'aria-label': 'พักเกม', onclick: () => this.pause() }, icon('menu'))); document.body.insertBefore(this.root, document.getElementById('load'));
  }
  pads(I) { const b = (c, k, t) => { const e = h('button.' + c, { type: 'button' }, t), off = () => { e.classList.remove('dn'); I.dn[k] = 0; }; e.addEventListener('pointerdown', (x) => { x.preventDefault(); e.setPointerCapture(x.pointerId); e.classList.add('dn'); I.dn[k] = 1; I.app.S.start(); }); for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, off); return e; }; this.root.append(stickPad(I), h('div.pad.rpb', null, b('g', 'gas', 'เร่ง'), b('f', 'f', 'เบรกหน้า'), b('r', 'r', 'เบรกหลัง'))); }
  show(on) { this.root.hidden = !on; if (!on) this.close(); }
  open(kind, el) { this.close(); this.modal = kind; this.dlg = h('div.rd.' + kind, { role: 'dialog' }, el); this.root.append(this.dlg); this.root.classList.add('md'); this.dlg.querySelector('.pri')?.focus({ preventScroll: true }); }
  close() { this.dlg?.remove(); this.dlg = null; this.modal = null; this.root.classList.remove('md'); if (this.G) { if (this.G.paused) this.G.hush(false); this.G.paused = false; } }
  back() { if (this.modal === 'pause') this.close(); else if (this.modal) this.app.stop(); else this.pause(); }
  pause() { if (this.modal || !this.G?.on) return; this.open('pause', h('div.bx', null, h('h2', null, 'พักเกม'), optRows(this.app), this.keys(), h('div.ro', null, h('button.bt.pri', { onclick: () => this.close() }, 'ขี่ต่อ'), h('button.bt', { onclick: () => { this.close(); this.G.start(); } }, 'เริ่มใหม่'), h('button.bt', { onclick: () => this.app.stop() }, 'กลับไปแก้ฉาก')))); this.G.paused = true; this.G.hush(true); }
  keys() { return this.app.touch ? h('p', null, 'ลากซ้ายเพื่อเลี้ยว ปุ่มขวาเร่งและเบรก เบรกหน้าหยุดไว เบรกหลังทำให้ท้ายกวาดเข้าโค้งแคบ') : h('div.ks', null, [['W', 'เร่ง'], ['A D', 'เลี้ยว'], ['S', 'เบรกหน้า'], ['Space', 'เบรกหลัง ท้ายกวาด'], ['R', 'กลับขึ้นทาง +2 วิ'], ['Esc', 'พักเกม']].map(([k, t]) => h('span', null, h('kbd', null, k), t))); }
  lobby() {
    const G = this.G, O = G.opt, row = h('div.sgs'), note = h('p'), draw = () => {
      const seg = (t, l, v, on) => h('div.sg', null, h('span', null, t), h('div', { role: 'group', 'aria-label': t }, l.map(([x, n]) => h('button' + (x === v ? '.on' : ''), { type: 'button', 'aria-pressed': x === v, onclick: () => { on(x); draw(); } }, n)))), b = G.best(O.lv);
      row.replaceChildren(seg('แบบ', [['race', 'จับเวลา'], ['practice', 'ซ้อม']], O.mode, (x) => { O.mode = x; }), seg('ระดับ', LEVEL.map((l, i) => [i, l.n]), O.lv, (x) => { O.lv = x; }), ...(O.mode === 'practice' ? [seg('เริ่มที่', [[0, 'ต้นทาง'], [1, '1/4'], [2, 'ครึ่งทาง'], [3, '3/4']], O.from, (x) => { O.from = x; })] : [])); note.textContent = LEVEL[O.lv].d + (O.mode === 'practice' ? ' · ซ้อมไม่บันทึกเวลา' : ` · เป้าหมาย ${time((G.T.i1 - G.T.i0) * 2 / LEVEL[O.lv].pace)}` + (b ? ` · สถิติของคุณ ${time(b.t)}` : ''));
    }; draw(); this.open('lobby', h('div.bx', null, h('h2', null, this.app.W.name), h('p', null, `ทางโคลนกลางป่าฝน ${(G.T.len / 1000).toFixed(1)} กิโลเมตร`), row, note, this.keys(), h('div.ro', null, h('button.bt.pri', { onclick: () => { this.close(); G.start(); } }, 'ออกตัว'), h('button.bt', { onclick: () => this.app.stop() }, 'กลับไปแก้ฉาก'))));
  }
  go(G) { this.msT = 0; this.ms.classList.remove('on'); this.nk = this.nk2 = null; this.root.classList.toggle('pc', !!G.Q.practice); }
  say(a, b, n = 1.8, good) { put(this.msA, a); put(this.msB, b || ''); this.ms.className = 'rm on' + (good === true ? ' gd' : good === false ? ' bd' : ''); this.msT = n; }
  result(G) {
    const S = G.Q, B = G.B, win = S.t <= S.target; this.open('done', h('div.bx', null, h('h2', null, S.practice ? 'จบรอบซ้อม' : G.rec && G.old ? 'ทำลายสถิติเดิม!' : win ? 'ทันเวลาเป้าหมาย!' : 'ยังไม่ทันเวลาเป้าหมาย'), !S.practice && h('div.fs', null, time(S.t)), h('table', null, h('tbody', null, [!S.practice && ['เป้าหมาย', time(S.target)], !S.practice && G.old && ['สถิติเดิม', time(G.old)], ['ล้ม', B.falls + ' ครั้ง'], ['เร็วสุด', Math.round(B.top * 3.6) + ' กม./ชม.']].filter(Boolean).map(([a, b]) => h('tr', null, h('td', null, a), h('td', null, b))))), h('div.ro', null, h('button.bt.pri', { onclick: () => { this.close(); G.start(); } }, 'ขี่อีกครั้ง'), h('button.bt', { onclick: () => { G.phase = 'menu'; this.lobby(); } }, 'เปลี่ยนระดับ'), h('button.bt', { onclick: () => this.app.stop() }, 'กลับไปแก้ฉาก'))));
  }
  note(el, q, big) { const n = q?.[0], k = big ? 'nk' : 'nk2'; el.style.visibility = n ? '' : 'hidden'; if (!n) { this[k] = null; return; } if (this[k] !== n) { this[k] = n; el.replaceChildren(pic(n), h('div', null, n.type === 'turn' ? h('b', null, String(n.g)) : null, h('span', null, n.type === 'turn' ? (n.left ? 'ซ้าย ' : 'ขวา ') + HARD[n.g] : NAME[n.type]), h('em'))); el.className = (big ? 'na' : 'nb') + (n.type === 'turn' && n.g <= 2 ? ' hot' : ''); } put(el.querySelector('em'), q[1] > 0 ? (q[1] > 12 ? Math.round(q[1] / 5) * 5 : q[1]) + ' ม.' : 'ตอนนี้'); }
  tick(G, dt) {
    const S = G.Q; if (!S || G.paused || G.phase !== 'ride') return; const B = G.B; put(this.clk, S.practice ? 'ซ้อม' : time(S.t)); put(this.tg, S.practice ? '' : 'เป้า ' + time(S.target)); put(this.spd, `${Math.round(Math.max(0, B.v) * 3.6)} กม./ชม.`); this.pr.style.width = S.part * 100 + '%'; const [a, b] = G.next(); this.note(this.nA, a, true); this.note(this.nB, b, false);
    if (S.wait > 0) { put(this.msA, String(Math.ceil(S.wait))); put(this.msB, 'เตรียมตัว'); this.ms.className = 'rm on'; this.msT = 0.05; } else if ((this.msT -= dt) <= 0) this.ms.classList.remove('on'); const t = S.wait <= 0 && S.t < 5 && B.v < 2 && !S.done ? (this.app.touch ? 'กดเร่งค้างไว้เพื่อออกตัว' : 'กด W ค้างไว้เพื่อออกตัว') : ''; put(this.tip, t); this.tip.classList.toggle('on', !!t);
  }
}
export class RallyInput {
  constructor(app) {
    Object.assign(this, { app, on: false, k: new Set(), stick: [0, 0], dn: {}, gp: {}, bk: false }); addEventListener('keydown', (e) => { if (!this.on || e.target.matches?.('input,select')) return; const H = app.hud; if (e.code === 'Escape') { e.preventDefault(); H.back(); return; } if (H.modal) return; if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault(); if (e.repeat) return; this.k.add(e.code); if (e.code === 'KeyR') this.bk = true; }); addEventListener('keyup', (e) => this.k.delete(e.code)); addEventListener('blur', () => { this.k.clear(); this.dn = {}; });
  }
  begin() { this.on = true; this.k.clear(); this.stick = [0, 0]; this.dn = {}; this.bk = false; }
  end() { this.on = false; this.k.clear(); this.dn = {}; }
  read() {
    const k = this.k, ax = (...l) => (l.some((x) => k.has(x)) ? 1 : 0), o = { x: ax('KeyD', 'ArrowRight') - ax('KeyA', 'ArrowLeft') + this.stick[0], gas: Math.max(ax('KeyW', 'ArrowUp'), this.dn.gas || 0), f: Math.max(ax('KeyS', 'ArrowDown'), this.dn.f || 0), r: Math.max(ax('Space', 'ShiftLeft'), this.dn.r || 0), back: this.bk }; this.bk = false;
    const gp = navigator.getGamepads?.()?.find?.((g) => g?.connected); if (gp) { const v = (i) => gp.buttons[i]?.value || 0, e = (i) => { const r = !!gp.buttons[i]?.pressed, w = this.gp[i]; this.gp[i] = r; return r && !w; }, a = gp.axes[0] || 0; if (Math.abs(a) > 0.12) o.x += a; o.gas = Math.max(o.gas, v(7)); o.f = Math.max(o.f, v(6)); const A = e(0); if (this.app.hud.modal) { if (A) document.activeElement?.click?.(); } else o.r = Math.max(o.r, v(0), v(5)); if (e(3)) o.back = true; if (e(9)) this.app.hud.back(); }
    o.x = clamp(o.x, -1, 1); return this.app.hud.modal ? { x: 0, gas: 0, f: 0, r: 0 } : o;
  }
}
