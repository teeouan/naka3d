// หน้าจอของโหมดยิง: เลือกฝ่าย เป้าเล็ง เลือด กระสุน เงิน เรดาร์ ร้านค้า ตารางคะแนน
import { optRows, fill } from '../game/opts.js';
import { h, icon } from '../editor/dom.js';
import { stickPad } from '../game/hud.js';
import { clamp } from '../engine/math.js';
import { GUNS, GEAR, TEAMS, SHOP, SKILL, RULE } from './data.js';

const put = (e, t) => { if (e.textContent !== t) e.textContent = t; }, clock = (s) => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
const nameOf = (id) => (GUNS[id] || GEAR[id])?.n || (id === 'fall' ? 'ตกจากที่สูง' : 'ระเบิด');
const pref = { get: (k, d) => { try { return localStorage.getItem('naka.fps.' + k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('naka.fps.' + k, v); } catch { } } };

/** ภาพเงาปืนมุมข้าง วาดจากสามเหลี่ยมของโมเดลจริง */
function outline(models, w = 176, hh = 60) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = hh; let a = [1e9, 1e9], b = [-1e9, -1e9];
  for (const m of models) for (const [i, k] of [[0, 2], [1, 1]]) { a[i] = Math.min(a[i], m.bounds.min[k]); b[i] = Math.max(b[i], m.bounds.max[k]); }
  const s = Math.min((w - 6) / (b[0] - a[0]), (hh - 6) / (b[1] - a[1])), X = (z) => w / 2 + (z - (a[0] + b[0]) / 2) * s, Y = (y) => hh / 2 - (y - (a[1] + b[1]) / 2) * s; x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 0.6; x.beginPath();
  for (const { geo: { pos: p, idx: t } } of models) for (let i = 0; i < t.length; i += 3) { for (let k = 0; k < 3; k++) { const o = t[i + k] * 3; x[k ? 'lineTo' : 'moveTo'](X(p[o + 2]), Y(p[o + 1])); } x.closePath(); }
  x.fill(); x.stroke(); return c.toDataURL();
}

export class FpsHud {
  constructor(app) {
    this.app = app; this.modal = null; this.opt = { mode: '', side: +pref.get('side', 0), skill: +pref.get('skill', 1) }; const I = (this.I = app.inputF), d = h;
    this.root = d('div', { id: 'fh', hidden: true }); document.body.insertBefore(this.root, document.getElementById('load'));
    this.map = d('canvas.rd', { width: 320, height: 320, role: 'img' }); this.map.setAttribute('aria-label', 'แผนที่ย่อ'); this.cash = d('b.ca');
    this.s0 = d('b'); this.s1 = d('b'); this.ck = d('span.ck'); this.a0 = d('i'); this.a1 = d('i'); this.top = d('div.sc', null, d('div', null, this.a0, this.s0), this.ck, d('div', null, this.s1, this.a1));
    this.hpN = d('b'); this.arN = d('b'); this.hpB = d('s'); this.hpBox = d('div.hv', null, icon('heart'), this.hpN, d('i', null, this.hpB), (this.arBox = d('span', null, icon('shield'), this.arN)));
    this.mag = d('b'); this.res = d('span'); this.gn = d('em'); this.sl = d('div.sl2'); this.am = d('div.am', null, this.sl, this.gn, (this.amN = d('div', null, this.mag, this.res)));
    this.xh = d('div.ch', null, d('i'), d('i'), d('i'), d('i')); this.hm = d('div.hm'); this.scope = d('div.zo', { hidden: true }); this.dm = d('div.dm'); this.vg = d('div.vg');
    this.fd = d('div.fd', { role: 'log' }); this.bn = d('div.bn', { role: 'status' }); this.pr = d('div.ps'); this.pgT = d('span'); this.pgB = d('s'); this.pg = d('div.pg', { hidden: true }, this.pgT, d('i', null, this.pgB)); this.sb = d('div.sb', { hidden: true }); this.root.append(this.vg, this.dm, this.scope, this.xh, this.hm, this.map, this.cash, this.top, this.hpBox, this.am, this.fd, this.bn, this.pr, this.pg, this.sb);
    if (app.touch) this.touchPads(I);
    this.root.append(d('button.pz', { type: 'button', 'aria-label': 'พักเกม', onclick: () => this.pause() }, icon('menu')));
  }
  touchPads(I) {
    const bt = (c, t, on, off, look) => { const b = h('button.' + c, { type: 'button' }, t); b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('dn'); if (look) I.drag(b, e); else b.setPointerCapture(e.pointerId); on(b); }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { b.classList.remove('dn'); off?.(b); }); if (look) I.bindDrag(b); return b; };
    this.bAim = bt('z', 'ซูม', () => { I.hit.aim = 1; }); this.bUse = bt('u', 'ใช้', () => { I.hit.use = 1; I.dn.use = 1; }, () => { I.dn.use = 0; }); this.bNade = bt('n', 'ขว้าง', () => { I.hit.slot = 4; });
    this.root.append(stickPad(I), h('div.pad.fb', null, bt('f', 'ยิง', () => { I.hit.attack = 1; I.dn.atk = 1; }, () => { I.dn.atk = 0; }, true), bt('j', 'โดด', () => { I.hit.jump = 1; }), bt('c', 'ย่อ', (b) => { I.dn.crouch = I.dn.crouch ? 0 : 1; b.classList.toggle('on', !!I.dn.crouch); }), bt('l', 'รีโหลด', () => { I.hit.reload = 1; }), bt('w', 'สลับ', () => { I.hit.wheel = 1; }), this.bAim, this.bNade, this.bUse), (this.bBuy = h('button.by', { type: 'button', onclick: () => this.toggleBuy() }, 'ซื้อของ')));
  }
  // ---------- หน้าต่างซ้อน ----------
  open(kind, el) { this.close(false); this.modal = kind; this.dlg = h('div.dl.' + kind, { role: 'dialog' }, el); this.root.append(this.dlg); this.I.free(); this.dlg.querySelector('button:not(:disabled)')?.focus({ preventScroll: true }); }
  close(lock = true) { this.dlg?.remove(); this.dlg = null; this.modal = null; if (this.G) this.G.paused = false; if (lock) this.I.lock(); }
  back() { if (this.modal === 'buy' || this.modal === 'pause') this.close(); else if (this.modal) this.app.stop(); else this.pause(); }
  pause() {
    if (this.modal || !this.G?.on) return;
    const r = h('input', { type: 'range', min: 0.2, max: 3, step: 0.05, value: this.G.sens, 'aria-label': 'ความไวเมาส์' }), o = h('output', null, this.G.sens.toFixed(2)); r.addEventListener('input', () => { this.G.sens = +r.value; o.textContent = (+r.value).toFixed(2); pref.set('sens', r.value); });
    this.open('pause', h('div.bx', null, h('h2', null, 'พักเกม'), h('label', null, 'ความไวในการหัน', fill(r), o), optRows(this.app), this.keys(), h('div.ro', null, h('button.bt.pri', { onclick: () => this.close() }, 'เล่นต่อ'), h('button.bt', { onclick: () => this.app.restart() }, 'เริ่มใหม่'), h('button.bt', { onclick: () => this.app.stop() }, 'กลับไปแก้ฉาก')))); this.G.paused = true;
  }
  keys() { return this.app.touch ? h('p', null, 'ซ้ายลากเพื่อเดิน ขวาลากเพื่อหัน ลากบนปุ่มยิงได้') : h('div.ks', null, [...(this.app.W.env.torch > 0 ? [['L', 'ไฟฉาย']] : []), ['WASD', 'เดิน'], ['Shift', 'เดินเบา'], ['C', 'ย่อ'], ['Space', 'กระโดด'], ['คลิก', 'ยิง'], ['คลิกขวา', 'ซูม'], ['R', 'รีโหลด'], ['B', 'ซื้อของ'], ['E', 'วาง กู้ หรือเก็บปืน'], ['1–5', 'สลับอาวุธ'], ['G', 'ทิ้งปืน'], ['Tab', 'คะแนน']].map(([k, t]) => h('span', null, h('kbd', null, k), t))); }
  lobby(G) {
    this.G = G; G.sens = clamp(+pref.get('sens', 1) || 1, 0.2, 3); if (!this.icons) { this.icons = {}; for (const id in GUNS) { const l = [G.guns.get(id), G.guns.get(id + '.part'), G.guns.get(id + '.mag')].filter(Boolean); if (l.length) this.icons[id] = outline(l); } } this.radarBase(); this.root.classList.add('lob'); this.fd.replaceChildren(); this.sb.hidden = true;
    const O = this.opt; O.mode = G.mode; const seg = (t, k, list, on) => h('div.sg', null, h('span', null, t), h('div', { role: 'group', 'aria-label': t }, list.map(([v, n]) => { const b = h('button', { type: 'button', onclick: () => { O[k] = v; on?.(v); for (const x of b.parentNode.children) { const y = x === b; x.classList.toggle('on', y); x.setAttribute('aria-pressed', y); } } }, n); b.classList.toggle('on', O[k] === v); b.setAttribute('aria-pressed', O[k] === v); return b; })));
    const about = h('p'), tell = () => { about.textContent = G.mode === 'bomb' ? `แก๊งวางระเบิดที่จุด ${G.sites.map((s) => s.n).join(' หรือ ')} หน่วยต้องหยุดหรือกู้ให้ทัน ชนะ ${G.rule.win} รอบก่อนคือจบ` : `เกิดใหม่ตลอด ทีมแรกที่ปราบครบ ${G.rule.limit} ชนะ`; }; tell();
    this.open('lobby', h('div.bx', null, h('h2', null, G.W.name), about, G.sites.length > 0 && seg('โหมด', 'mode', Object.entries(RULE).map(([k, r]) => [k, r.n]), (v) => { G.setMode(v); tell(); }), seg('เล่นเป็น', 'side', [[0, TEAMS[0].n], [1, TEAMS[1].n], [2, 'ดูบอทเล่น']]), seg('ฝีมือบอท', 'skill', SKILL.map((s, i) => [i, s.n])), this.keys(), h('div.ro', null, h('button.bt.pri', { onclick: () => { pref.set('side', O.side); pref.set('skill', O.skill); this.close(); G.start({ side: O.side === 1 ? 1 : 0, skill: O.skill, watch: O.side === 2 }); } }, 'เริ่มเล่น'), h('button.bt', { onclick: () => this.app.stop() }, 'กลับไปแก้ฉาก'))));
    this.dlg.querySelector('.pri').focus({ preventScroll: true });
  }
  // ---------- ร้านค้า ----------
  toggleBuy() {
    if (this.modal === 'buy') { this.close(); return; } const G = this.G, a = G?.me; if (this.modal || !a?.alive) return; if (!G.canBuy(a)) { this.tip(G.mode === 'bomb' ? 'ซื้อได้ใกล้จุดเกิดช่วงต้นรอบ' : 'ตอนนี้ซื้อไม่ได้'); return; }
    const col = SHOP.map(([t, l]) => h('div', null, h('h3', null, t), l.filter((id) => { const w = GUNS[id] || GEAR[id]; return (w.team === undefined || w.team === a.side) && !(id === 'kit' && G.mode === 'tdm'); }).map((id) => { const b = h('button', { type: 'button', 'data-id': id, onclick: () => { if (G.buy(a, id)) this.shopState(); } }, this.icons[id] ? h('img', { src: this.icons[id], alt: '' }) : icon(id === 'kit' ? 'magnet' : 'shield'), h('span', null, nameOf(id)), h('b'), h('small')); return b; })));
    this.open('buy', h('div.bx', null, h('header', null, h('h2', null, 'ซื้อของ'), (this.shopC = h('b')), h('button.bt', { onclick: () => this.close() }, this.app.touch ? 'ปิด' : 'ปิด (B)')), h('div.co', null, col))); this.shopState();
  }
  shopState() { const G = this.G, a = G.me; put(this.shopC, '$' + a.cash); for (const b of this.dlg.querySelectorAll('[data-id]')) { const id = b.dataset.id, w = G.why(a, id); b.disabled = !!w; put(b.children[2], '$' + G.price(id)); put(b.children[3], w); } }
  // ---------- เหตุการณ์จากเกม ----------
  begin(G) { this.root.classList.remove('lob'); this.lastTip = 0; this.bn.classList.remove('on'); this.fd.replaceChildren(); this.setup(G); }
  setup(G) { const m = G.me?.side ?? 0; this.top.children[0].style.setProperty('--t', TEAMS[m].c); this.top.children[2].style.setProperty('--t', TEAMS[1 - m].c); }
  round(G) { this.setup(G); if (this.modal === 'buy') this.close(); this.vg.className = 'vg'; const a = G.me; if (a) this.banner(G.mode === 'bomb' ? `รอบที่ ${G.round}` : 'เตรียมตัว', G.mode === 'bomb' ? (a.side ? (a.bomb ? 'คุณถือระเบิด พาไปวางที่จุด A หรือ B' : 'พาคนถือระเบิดไปถึงจุดวาง') : 'กันจุด A และ B ไม่ให้ถูกวางระเบิด') : 'ปราบอีกฝ่ายให้ครบก่อน', 3.2); }
  banner(t, p, s = 3) { this.bn.replaceChildren(h('b', null, t), p ? h('span', null, p) : ''); this.bn.classList.add('on'); this.bT = s; }
  tip(t) { put(this.pr, t); this.lastTip = 2; }
  note(G, side, t) { if (!G.me || G.me.side === side) this.tip(t); }
  mark(kill, head) { this.hm.className = 'hm'; void this.hm.offsetWidth; this.hm.className = 'hm on' + (kill ? ' ki' : '') + (head ? ' hd' : ''); }
  pain(yaw, n) { this.vg.className = 'vg'; void this.vg.offsetWidth; this.vg.className = 'vg on'; this.vg.style.setProperty('--k', clamp(0.35 + n / 90, 0.35, 0.95)); if (yaw == null) return; const e = h('i'); e.yaw = yaw; e.t = 1.1; this.dm.append(e); if (this.dm.childElementCount > 4) this.dm.firstChild.remove(); }
  feed(by, v, id, head) { const me = this.G.me, n = (a) => h('b', { style: `color:${TEAMS[a.side].c}` }, a.name), e = h('div' + (by === me || v === me ? '.me' : ''), null, by && by !== v && n(by), this.icons?.[id] ? h('img', { src: this.icons[id], alt: nameOf(id) }) : h('span', null, nameOf(id)), head && h('span.hs', null, 'หัว'), n(v)); this.fd.append(e); while (this.fd.childElementCount > 5) this.fd.firstChild.remove(); setTimeout(() => e.remove(), 6500); }
  died(G, by, id) { if (this.modal === 'buy') this.close(); this.banner('คุณล้มแล้ว', by && by !== G.me ? `${by.name} ใช้${nameOf(id)}` : nameOf(id), 2.6); }
  alive() { this.bn.classList.remove('on'); }
  over(G, side, why) { const w = !G.me || side === G.me.side; if (this.modal === 'buy') this.close(); this.banner(G.me ? (w ? 'ชนะรอบนี้' : 'แพ้รอบนี้') : TEAMS[side].n + 'ชนะ', why, G.rule.over - 0.6); }
  end(G, q) { this.bn.classList.remove('on'); this.board(false); this.open('fin', h('div.bx', null, h('h2', null, q < 0 ? 'เสมอ' : G.me ? (q === 0 ? 'ทีมคุณชนะ' : 'ทีมคุณแพ้') : `${TEAMS[q ^ G.flip].n}ชนะ`), h('p.fs', null, G.score.join(' : ')), this.table(G), h('div.ro', null, h('button.bt.pri', { onclick: () => this.app.restart() }, 'เล่นอีกครั้ง'), h('button.bt', { onclick: () => this.app.stop() }, 'กลับไปแก้ฉาก')))); }
  off() { this.close(false); this.G = null; }
  show(on) { this.root.hidden = !on; if (!on) { this.close(false); this.dm.replaceChildren(); } }
  table(G) { return h('div.tb2', null, [0, 1].map((q) => h('table', { style: `--t:${TEAMS[q ^ G.flip].c}` }, h('thead', null, h('tr', null, h('th', null, TEAMS[q ^ G.flip].n), ['ปราบ', 'ล้ม', 'ช่วย', q === 0 && G.mode === 'bomb' && 'เงิน'].filter(Boolean).map((t) => h('th', null, t)))), h('tbody', null, G.list.filter((a) => a.squad === q).sort((a, b) => b.k - a.k || a.d - b.d).map((a) => h('tr' + (a === G.me ? '.me' : '') + (a.alive ? '' : '.x'), null, h('td', null, a.name), [a.k, a.d, a.as, q === 0 && G.mode === 'bomb' && '$' + a.cash].filter((v) => v !== false).map((v) => h('td', null, String(v))))))))); }
  board(on) { if (on === !this.sb.hidden || (on && (!this.G || this.G.phase === 'menu'))) return; this.sb.hidden = !on; if (on) this.sb.replaceChildren(this.table(this.G)); this.bdT = 0.5; }
  // ---------- เรดาร์ ----------
  radarBase() { const g = this.G.grid, c = (this.rb = document.createElement('canvas')); let a = 1e9, b = 1e9, p = -1e9, q = -1e9; for (let n = 0; n < g.n; n++) { a = Math.min(a, g.i[n]); p = Math.max(p, g.i[n]); b = Math.min(b, g.k[n]); q = Math.max(q, g.k[n]); } const S = (this.rs = 4); c.width = (p - a + 3) * S; c.height = (q - b + 3) * S; this.ro = [a - 1.5, b - 1.5]; const x = c.getContext('2d'); x.fillStyle = '#0b100ee6'; for (let n = 0; n < g.n; n++) x.fillRect((g.i[n] - a) * S, (g.k[n] - b) * S, S * 2.6, S * 2.6); for (let n = 0; n < g.n; n++) { x.fillStyle = g.y[n] > this.G.home[0].p[1] + 1 ? '#9aa8a2' : '#6d7a75'; x.fillRect((g.i[n] - a + 1) * S, (g.k[n] - b + 1) * S, S, S); } }
  radar(G) {
    const x = this.map.getContext('2d'), W = 320, me = G.me?.alive ? G.me : G.spec || G.list[0]; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, W); if (!me) return;
    const Z = 4.6, p = me.ch.p, side = G.me?.side, cs = Math.cos(me.yaw), sn = Math.sin(me.yaw), at = (q) => { const dx = (q[0] - p[0]) * Z, dz = (q[2] - p[2]) * Z; return [W / 2 + dx * cs - dz * sn, W / 2 + dx * sn + dz * cs]; }, edge = ([u, v]) => { const d = Math.hypot(u - W / 2, v - W / 2), r = W / 2 - 16; return d > r ? [W / 2 + (u - W / 2) * r / d, W / 2 + (v - W / 2) * r / d] : [u, v]; };
    x.save(); x.beginPath(); x.arc(W / 2, W / 2, W / 2 - 3, 0, 6.3); x.clip(); x.fillStyle = '#10161499'; x.fillRect(0, 0, W, W); const c = G.grid.c, k = Z * c / this.rs; x.translate(W / 2, W / 2); x.rotate(me.yaw); x.scale(k, k); x.translate((this.ro[0] * c - p[0]) / c * this.rs, (this.ro[1] * c - p[2]) / c * this.rs); x.drawImage(this.rb, 0, 0); x.restore();
    const dot = (q, col, r = 9) => { const [u, v] = q; x.fillStyle = col; x.strokeStyle = '#0b100e'; x.lineWidth = 3; x.beginPath(); x.arc(u, v, r, 0, 6.3); x.stroke(); x.fill(); }, tx = (t, q, col) => { x.font = '700 32px Chakra'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 6; x.strokeStyle = '#0b100e'; x.strokeText(t, ...q); x.fillStyle = col; x.fillText(t, ...q); };
    if (G.mode === 'bomb') for (const s of G.sites) tx(s.n, edge(at(s.c)), '#f2c230'); const b = G.bomb, seen = new Set(); for (const a of G.live()) if (side === undefined || a.side === side) if (a.ai?.see) seen.add(a.ai.see);
    for (const a of G.live()) { if (a === me) continue; const ally = side === undefined || a.side === side; if (!ally && !seen.has(a)) continue; dot(ally ? edge(at(a.ch.p)) : at(a.ch.p), ally ? (a.bomb ? '#f2c230' : TEAMS[a.side].c) : '#ff4a3a', ally ? 9 : 11); } if (b.st === 'on' || (b.st === 'drop' && side !== 0)) dot(edge(at(b.p)), '#ff4a3a', 7 + 4 * Math.abs(Math.sin(G.t * 5)));
    x.fillStyle = '#fff'; x.strokeStyle = '#0b100e'; x.lineWidth = 4; x.beginPath(); x.moveTo(W / 2, W / 2 - 15); x.lineTo(W / 2 + 11, W / 2 + 11); x.lineTo(W / 2, W / 2 + 5); x.lineTo(W / 2 - 11, W / 2 + 11); x.closePath(); x.stroke(); x.fill();
  }
  // ---------- ทุกเฟรม ----------
  tick(G, dt) {
    if (!this.G || G.phase === 'menu' || G.paused) return; const a = G.me, live = !!a?.alive, bomb = G.mode === 'bomb'; this.radar(G); if ((this.bT -= dt) <= 0) this.bn.classList.remove('on');
    put(this.s0, String(G.score[0])); put(this.s1, String(G.score[1])); for (const q of [0, 1]) { const l = G.list.filter((x) => x.squad === q), t = l.map((x) => (x.alive ? '●' : '○')).join(''); put(q ? this.a1 : this.a0, t); }
    const planted = G.phase === 'planted'; put(this.ck, planted ? 'ระเบิด' : G.phase === 'freeze' ? String(Math.max(1, Math.ceil(G.clock))) : bomb ? (G.phase === 'live' ? clock(G.clock) : '0:00') : clock(G.left)); this.ck.classList.toggle('al', planted || (bomb && G.phase === 'live' && G.clock < 15));
    for (const e of [this.hpBox, this.am, this.cash]) e.hidden = !live; if (a) { put(this.cash, '$' + a.cash); this.cash.hidden = !live || !bomb; }
    if (live) {
      const id = G.cur(a), w = GUNS[id], m = a.am[id]; put(this.hpN, String(Math.max(1, Math.ceil(a.hp)))); this.hpB.style.width = clamp(a.hp / 100) * 100 + '%'; this.hpBox.classList.toggle('lo', a.hp <= 25); this.arBox.hidden = a.armor <= 0; put(this.arN, Math.ceil(a.armor) + (a.helm ? '+' : ''));
      put(this.gn, a.rel ? 'กำลังรีโหลด' : w.n); this.amN.hidden = !m; if (m) { put(this.mag, String(m[0])); put(this.res, ' / ' + m[1]); this.mag.classList.toggle('lo', m[0] <= w.mag * 0.2); }
      const sig = [a.inv, a.slot, a.nid, a.bomb, a.nades.nade, a.nades.can].join(); if (sig !== this.sig) { this.sig = sig; const l = [[1, a.inv[1]], [2, a.inv[2]], [3, a.inv[3]], ...['nade', 'can'].filter((k) => a.nades[k]).map((k) => [4, k]), a.bomb && [5, 'c4']].filter((x) => x && x[1]); this.sl.replaceChildren(...l.map(([s, k]) => h('span' + (s === a.slot && (s !== 4 || k === a.nid) ? '.on' : ''), null, h('img', { src: this.icons[k], alt: nameOf(k) }), h('small', null, String(s))))); }
      const z = a.zoom > 0, aimed = w.sp && !z; this.scope.hidden = !z; this.xh.hidden = z || (!!w.zoom && !z) || G.phase === 'end'; const gap = w.sp ? Math.min(90, 3 + Math.tan((G.spread(a, w) + (a.rp || 0) * 28) * Math.PI / 180) / Math.tan(G.cam.fov / 2) * innerHeight / 2) : 5; this.xh.style.setProperty('--g', (aimed ? gap : 5).toFixed(1) + 'px');
      if (this.bAim) { this.bAim.hidden = !w.zoom; this.bNade.hidden = !a.nades.nade && !a.nades.can; }
    } else { this.scope.hidden = true; this.xh.hidden = true; }
    const use = live ? G.useable(a) : '', K = this.app.touch ? 'กดปุ่มใช้ค้าง' : 'กด E ค้าง'; if (this.bUse) this.bUse.hidden = !use && !(live && G.near1(a)); if (this.bBuy) this.bBuy.hidden = !G.canBuy(a); let t = '';
    if ((this.lastTip -= dt) <= 0) { if (use && !a.use) t = `${K} เพื่อ${use === 'plant' ? 'วางระเบิด' : 'กู้ระเบิด'}`; else if (live && !a.use) { const d = G.near1(a); if (d && !use) t = `${this.app.touch ? 'กดปุ่มใช้' : 'กด E'} เพื่อเก็บ ${nameOf(d.id)}`; else if (G.phase === 'freeze' && G.canBuy(a) && this.modal !== 'buy') t = this.app.touch ? 'กดซื้อของก่อนเริ่มรอบ' : 'กด B ซื้อของ'; } else if (a && !live) t = G.mode === 'tdm' ? `เกิดใหม่ใน ${Math.max(1, Math.ceil(G.rule.respawn - a.dieT))}` : a.dieT > 1.6 && G.spec ? `กำลังดู ${G.spec.name} · ${this.app.touch ? 'แตะ' : 'คลิก'}เพื่อเปลี่ยน` : ''; put(this.pr, t); }
    const on = live && a.use > 0; this.pg.hidden = !on; if (on) { const T = a.side ? G.rule.plant : G.bomb.need; put(this.pgT, a.side ? 'กำลังวางระเบิด' : 'กำลังกู้ระเบิด'); this.pgB.style.width = clamp(a.use / T) * 100 + '%'; }
    for (const e of [...this.dm.children]) { e.t -= dt; if (e.t <= 0 || !live) e.remove(); else { e.style.transform = `rotate(${(a.yaw - e.yaw).toFixed(3)}rad)`; e.style.opacity = clamp(e.t * 1.6); } }
    if (this.modal === 'buy') { if (!G.canBuy(a)) this.close(); else this.shopState(); } if (!this.sb.hidden && (this.bdT -= dt) <= 0) { this.bdT = 0.5; this.sb.replaceChildren(this.table(G)); }
  }
}
