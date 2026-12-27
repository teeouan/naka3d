// หน้าจอของโหมดยิงฝูง: ระลอก พลัง กระสุน ทักษะ ทิศที่โดน ปุ่มสัมผัส สรุปผล
import { h, icon } from '../editor/dom.js';
import { optRows, fill } from '../game/opts.js';
import { stickPad } from '../game/hud.js';
import { GUN, ORDER, SKILL, LEVEL } from './data.js';
const put = (e, t) => { if (e.textContent !== t) e.textContent = t; }, pref = { get: (k, d) => { try { return localStorage.getItem('naka.horde.' + k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('naka.horde.' + k, v); } catch { } } };
export class HordeHud {
  constructor(app, input) {
    this.app = app; this.I = input; this.modal = null; const d = h; this.root = d('div', { id: 'hd', hidden: true }); document.body.insertBefore(this.root, document.getElementById('load'));
    this.wv = d('b'); this.lf = d('span'); this.top = d('div.tp', null, this.wv, this.lf); this.bsB = d('s'); this.bs = d('div.bs', { hidden: true }, d('span', null, 'จอมอสูร'), d('i', null, this.bsB)); this.sc = d('div.sc');
    this.hpN = d('b'); this.hpB = d('s'); this.shB = d('s'); this.hpX = d('div.vt', null, d('div', null, icon('heart'), this.hpN), d('i', null, this.hpB), d('i.sh', null, this.shB)); this.mt = d('div.mt');
    this.mg = d('b'); this.rs = d('span'); this.gs = ORDER.map((k, i) => d('span', null, app.touch ? '' : d('kbd', null, String(i + 1)), GUN[k].n)); this.am = d('div.am', null, d('div.gs', null, this.gs), d('div.mg', null, this.mg, this.rs));
    this.sk = Object.entries(SKILL).map(([k, s]) => { const t = d('b', null, s.k), e = d('div', null, t, d('span', null, s.n)); return { k, s, t, e }; }); this.skx = d('div.sk', null, this.sk.map((s) => s.e));
    this.xh = d('div.cx', null, d('i'), d('i'), d('i'), d('i')); this.hm = d('div.hm'); this.vg = d('div.vg'); this.dm = d('div.dm'); this.bnA = d('b'); this.bnB = d('span'); this.bn = d('div.bn', { role: 'status' }, this.bnA, this.bnB); this.fd = d('div.fd'); this.tip = d('div.ti');
    this.root.append(this.vg, this.dm, this.xh, this.hm, this.top, this.bs, this.sc, this.hpX, this.mt, this.am, this.skx, this.bn, this.fd, this.tip); if (app.touch) this.pads(input); this.root.append(d('button.pz', { type: 'button', 'aria-label': 'พักเกม', onclick: () => this.pause() }, icon('menu')));
  }
  pads(I) {
    const bt = (c, t, on, off, look) => { const b = h('button.' + c, { type: 'button' }, t); b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('dn'); if (look) I.drag(b, e); else b.setPointerCapture(e.pointerId); on(); }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { b.classList.remove('dn'); off?.(); }); if (look) I.bindDrag(b); return b; }, hit = (k) => () => { I.hit[k] = 1; };
    this.tb = { nade: bt('n', 'ระเบิด', hit('last')), dash: bt('c', 'พุ่ง', hit('use')), wave: bt('u', 'คลื่น', hit('drop')) };
    this.root.append(stickPad(I), h('div.pad.fb', null, bt('f', 'ยิง', () => { I.hit.attack = 1; I.dn.atk = 1; }, () => { I.dn.atk = 0; }, true), bt('j', 'โดด', hit('jump')), bt('l', 'รีโหลด', hit('reload')), bt('w', 'สลับ', hit('wheel')), bt('z', 'เล็ง', hit('aim')), this.tb.nade, this.tb.dash, this.tb.wave));
  }
  show(on) { this.root.hidden = !on; if (!on) this.close(false); }
  off() { this.close(false); }
  toggleBuy() { this.I.hit.drop = 1; }
  board() { }
  // ---------- หน้าต่างซ้อน ----------
  open(kind, el) { this.close(false); this.modal = kind; this.dlg = h('div.dl.' + kind, { role: 'dialog' }, el); this.root.append(this.dlg); this.I.free(); this.dlg.querySelector('.pri')?.focus({ preventScroll: true }); }
  close(lock = true) { this.dlg?.remove(); this.dlg = null; this.modal = null; if (this.G) this.G.paused = false; if (lock) this.I.lock(); }
  back() { if (this.modal === 'pause') this.close(); else if (this.modal) this.app.stop(); else this.pause(); }
  keys() { return this.app.touch ? h('p', null, 'ซ้ายลากเพื่อเดิน ขวาลากเพื่อหัน ลากบนปุ่มยิงได้') : h('div.ks', null, [['WASD', 'เดิน'], ['Shift', 'วิ่ง'], ['Space', 'กระโดด'], ['คลิก', 'ยิง'], ['คลิกขวา', 'เล็ง'], ['R', 'รีโหลด'], ['1–3', 'สลับปืน'], ['Q', 'ระเบิด'], ['E', 'พุ่งหลบ'], ['G', 'คลื่นกระแทก']].map(([k, t]) => h('span', null, h('kbd', null, k), t))); }
  lobby(G) {
    G.opt.level = LEVEL[pref.get('level', 1)] ? +pref.get('level', 1) : 1; G.sens = +pref.get('sens', 1) || 1; const box = h('div.op'), seg = (t, l, get, set) => h('div.sg', null, h('span', null, t), h('div', { role: 'group', 'aria-label': t }, l.map(([v, n]) => h('button' + (v === get() ? '.on' : ''), { type: 'button', 'aria-pressed': v === get(), onclick: () => { set(v); draw(); } }, n)))), draw = () => box.replaceChildren(seg('ความยาก', LEVEL.map((l, i) => [i, l.n]), () => G.opt.level, (v) => { G.opt.level = v; pref.set('level', v); }), seg('เพื่อน AI', [[0, 'ไม่มี'], [1, '1 คน'], [2, '2 คน']], () => G.opt.mates, (v) => { G.opt.mates = v; })); draw();
    this.open('lobby', h('div.bx', null, h('h2', null, G.W.name), h('p', null, `ป้องกันฐานให้ครบ ${G.rule.waves} ระลอก จอมอสูรมากับระลอกสุดท้าย`), box, this.keys(), h('div.ro', null, h('button.bt.pri', { onclick: () => { this.close(); G.start(); } }, 'เริ่มเล่น'), h('button.bt', { onclick: () => this.app.stop() }, 'กลับไปแก้ฉาก'))));
  }
  play() { this.fd.replaceChildren(); this.bn.classList.remove('on'); this.bnT = 0; }
  pause() {
    const G = this.G; if (this.modal || !G?.on) return; const r = h('input', { type: 'range', min: 0.2, max: 3, step: 0.05, value: G.sens, 'aria-label': 'ความไวในการหัน' }), o = h('output', null, G.sens.toFixed(2)); r.addEventListener('input', () => { G.sens = +r.value; o.textContent = G.sens.toFixed(2); pref.set('sens', r.value); });
    this.open('pause', h('div.bx', null, h('h2', null, 'พักเกม'), h('label', null, 'ความไวในการหัน', fill(r), o), optRows(this.app), this.keys(), h('div.ro', null, h('button.bt.pri', { onclick: () => this.close() }, 'เล่นต่อ'), h('button.bt', { onclick: () => this.app.restart() }, 'เริ่มใหม่'), h('button.bt', { onclick: () => this.app.stop() }, 'กลับไปแก้ฉาก')))); G.paused = true;
  }
  result(G) {
    const best = +pref.get('best', 0), acc = G.used.shots ? Math.round(G.used.hits / G.used.shots * 100) : 0; if (G.score > best) pref.set('best', G.score);
    this.open('fin', h('div.bx', null, h('h2', null, G.won ? 'ป้องกันฐานสำเร็จ' : 'ฐานแตก'), h('div.fs', null, G.score.toLocaleString(), h('small', null, ' คะแนน')), h('p', null, G.score > best && best ? 'สถิติใหม่' : best ? `สถิติของเครื่องนี้ ${Math.max(best, G.score).toLocaleString()}` : ''), h('div.rz', null, [['ระลอก', `${G.wave}/${G.rule.waves}`], ['ปราบ', G.kills], ['ยิงโดน', acc + '%'], ['เวลา', `${Math.floor(G.t / 60)}:${String(Math.floor(G.t % 60)).padStart(2, '0')}`]].map(([t, v]) => h('div', null, h('b', null, String(v)), h('span', null, t)))), h('div.ro', null, h('button.bt.pri', { onclick: () => this.app.restart() }, 'เล่นอีกครั้ง'), h('button.bt', { onclick: () => this.app.stop() }, 'กลับไปแก้ฉาก'))));
  }
  // ---------- ระหว่างเล่น ----------
  banner(a, b, t = 2.8) { put(this.bnA, a); put(this.bnB, b || ''); this.bn.classList.add('on'); this.bnT = t; }
  feed(a, b, bad) { const e = h('div' + (bad ? '.bad' : ''), null, h('b', null, a), bad ? ' ' + b : ' ปราบ ' + b); this.fd.append(e); while (this.fd.children.length > 4) this.fd.firstChild.remove(); setTimeout(() => e.remove(), 3200); }
  again(e, c) { e.className = e.className.split(' ')[0]; void e.offsetWidth; e.className += c; }
  hit(dead) { this.again(this.hm, dead ? ' on ki' : ' on'); }
  hurt(a, k) { this.vg.style.setProperty('--k', 0.35 + k * 0.5); this.again(this.vg, ' on'); const e = h('i', { style: `transform:rotate(${-a}rad)` }); this.dm.append(e); setTimeout(() => e.remove(), 800); }
  tick(G, dt) {
    const a = G.me; this.root.classList.toggle('lob', G.phase === 'menu'); if (!a || G.paused) return; put(this.wv, G.wave ? `ระลอก ${G.wave}/${G.rule.waves}` : 'เตรียมตัว'); put(this.lf, G.left ? `เหลือ ${G.left} ตัว` : G.wave ? 'ปลอดภัย' : ''); put(this.sc, G.score.toLocaleString()); const b = G.boss; this.bs.hidden = !b?.alive; if (b) this.bsB.style.width = b.hp / b.max * 100 + '%';
    put(this.hpN, String(Math.ceil(a.hp))); this.hpB.style.width = a.hp + '%'; this.shB.style.width = a.sh / 0.6 + '%'; this.hpX.classList.toggle('lo', a.hp < 35); const m = a.ammo[a.id]; put(this.mg, String(m[0])); put(this.rs, '/' + m[1]); this.mg.classList.toggle('lo', m[0] <= GUN[a.id].mag * 0.2); this.gs.forEach((e, i) => e.classList.toggle('on', ORDER[i] === a.id));
    for (const { k, s, t, e } of this.sk) { const c = a.cd[k]; put(t, c > 0 ? String(Math.ceil(c)) : s.k); e.classList.toggle('cd', c > 0); this.tb?.[k].classList.toggle('cd', c > 0); } const l = G.list.filter((x) => x.bot); if (this.mt.children.length !== l.length) this.mt.replaceChildren(...l.map((x) => h('div', null, h('span', null, x.name), h('i', null, h('s'))))); l.forEach((x, i) => { const e = this.mt.children[i]; e.classList.toggle('dd', !x.alive); e.querySelector('s').style.width = x.hp + '%'; });
    if ((this.bnT -= dt) <= 0) this.bn.classList.remove('on'); this.xh.classList.toggle('hot', !!G.aimed?.alive); this.xh.style.setProperty('--g', (G.zoom ? 3 : 6) + Math.min(14, a.rp * 160 + (a.sp > 3 ? 4 : 0)) + 'px'); put(this.tip, a.rel > 0 ? 'กำลังรีโหลด' : !m[0] && !m[1] ? 'กระสุนหมด สลับปืน' : '');
  }
}
