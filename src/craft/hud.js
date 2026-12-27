// หน้าจอโหมดสร้างเมือง: เป้าหมาย ของในตัว แรง แถบเครื่องมือ และหน้าประดิษฐ์ สร้าง เมือง
import { h, icon } from '../editor/dom.js';
import { optRows } from '../game/opts.js';
import { stickPad } from '../game/hud.js';
import { ITEMS, BUILDS, RECIPES, SKILLS, TOOLS, TIER, FOOD, SUPPLY, LAND, GOALS, recName } from './data.js';
import { MODES } from './play.js';
const put = (e, t) => { if (e.textContent !== t) e.textContent = t; }, btn = (o, ...c) => h('button', { type: 'button', ...o }, ...c);
const DOT = { wood: '#a9713f', stone: '#a7a59d', fiber: '#9cc25a', berry: '#e2607a', dirt: '#7d5a3c', ore: '#d98a5a', plank: '#d9a866', brick: '#c9c4b8', ingot: '#b9c6d6', soup: '#e8a23c' }, dot = (k) => h('i', { style: 'background:' + DOT[k] });
const TABS = { craft: 'ประดิษฐ์', build: 'สร้าง', town: 'เมือง' }, ICO = { work: 'hand', build: 'cube', land: 'world', down: 'down', up: 'up' };
const KEYS = [['WASD', 'เดิน'], ['Shift', 'วิ่ง'], ['E / คลิก', 'ทำงาน วาง'], ['1–5', 'เปลี่ยนโหมด'], ['Tab', 'ประดิษฐ์'], ['B', 'สร้าง'], ['T', 'เมือง'], ['F', 'กิน'], ['R', 'หมุนอาคาร']];
export class CraftHud {
  constructor(app) {
    this.app = app; this.modal = null; const I = () => app.inputC; this.root = h('div', { id: 'cf', hidden: true }); document.body.insertBefore(this.root, document.getElementById('load'));
    this.goN = h('small'); this.goT = h('b'); this.goB = h('s'); this.go = h('div.cgo', null, this.goN, this.goT, h('i', null, this.goB)); this.inv = h('div.civ'); this.sta = h('s'); this.staE = h('div.cst', { role: 'img' }, icon('bolt'), h('i', null, this.sta)); this.msg = h('div.cms', { role: 'status' }); this.feed = h('div.cfd');
    this.prT = h('span'); this.prS = h('small'); this.prB = h('s'); this.pr = btn({ className: 'cpr', hidden: true, onclick: () => I().press('act') }, !app.touch && h('kbd', null, 'E'), h('span', null, this.prT, this.prS), h('i', null, this.prB)); this.tk = h('div.ctk', { hidden: true }); this.dot = h('div.cxh', { hidden: true });
    this.mb = {}; this.bar_ = h('div.cbr', null, Object.entries(MODES).map(([k, t], i) => (this.mb[k] = btn({ onclick: (e) => { I().press('mode', k); e.currentTarget.blur(); } }, icon(ICO[k]), h('span', null, t), !app.touch && h('kbd', null, String(i + 1))))));
    this.menu = h('div.cmn', null, btn({ onclick: () => this.open('craft') }, icon('star'), TABS.craft), btn({ onclick: () => this.open('town') }, icon('world'), TABS.town), btn({ 'aria-label': 'พักเกม', onclick: () => this.pause() }, icon('menu')));
    this.root.append(this.go, this.inv, this.menu, this.staE, this.msg, this.feed, this.dot, this.pr, this.tk, this.bar_); if (app.touch) this.pads(I());
  }
  pads(I) {
    const b = (c, ic, t, f, up) => { const e = btn({ className: c }, icon(ic), t); e.addEventListener('pointerdown', (x) => { x.preventDefault(); e.classList.add('dn'); f(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(n, () => { e.classList.remove('dn'); up?.(); }); return e; };
    this.root.append(stickPad(I), h('div.pad.cpb', null, b('a', 'hand', 'ทำ', () => I.press('act')), b('j', 'jump', 'กระโดด', () => { I.press('jump'); I.dn.jump = 1; }, () => { I.dn.jump = 0; }), b('f', 'bolt', 'กิน', () => I.press('eat')), (this.bT = b('t', 'rotate', 'หมุน', () => I.press('turn')))));
  }
  show(on) { this.root.hidden = !on; if (!on) this.close(); }
  off() { this.close(); }
  start(G) { this.G = G; this.feed.replaceChildren(); this.mode('work'); this.sync(); this.note(this.app.touch ? 'ลากจอเพื่อมองรอบตัว เข้าใกล้ต้นไม้แล้วกดทำ' : 'ขยับเมาส์เพื่อมองรอบตัว เข้าใกล้ต้นไม้แล้วกด E', 0, 5); this.tip = true; }
  // ---------- ข้อความ ----------
  note(t, bad, sec = 2.8) { this.msg.textContent = t; this.msg.className = 'cms on' + (bad ? ' bad' : ''); this.msT = sec; this.tip = false; }
  gain(k, n) {
    if (this.tip) { this.tip = false; this.msT = Math.min(this.msT, 0.01); }
    const o = [...this.feed.children].find((e) => e.dataset.k === k && e.t > 0.4); if (o) { o.n += n; o.t = 2.2; put(o.lastChild, `+${o.n} ${ITEMS[k]}`); return; }
    const e = h('div', null, dot(k), h('span', null, `+${n} ${ITEMS[k]}`)); e.dataset.k = k; e.n = n; e.t = 2.2; this.feed.append(e); while (this.feed.children.length > 5) this.feed.firstChild.remove();
  }
  goal(i) { this.note(i >= GOALS.length ? 'ครบทุกเป้าหมายแล้ว เมืองนี้เป็นของคุณ' : 'สำเร็จ เป้าหมายถัดไปมาแล้ว', 0, 4); this.go.classList.remove('pop'); void this.go.offsetWidth; this.go.classList.add('pop'); }
  bar(k) { this.digK = k; this.digT = 1.4; }
  /** วาดส่วนที่เปลี่ยนตามเหตุการณ์ */
  sync() {
    const S = this.G?.S; if (!S) return; this.inv.replaceChildren(...Object.keys(ITEMS).filter((k) => S.inv[k] > 0).map((k) => h('div', { title: ITEMS[k] }, dot(k), h('span', null, ITEMS[k]), h('b', null, String(S.inv[k]))))); const g = GOALS[S.goal], [a, b] = g ? g[1](S) : [1, 1];
    put(this.goN, g ? `เป้าหมาย ${S.goal + 1}/${GOALS.length}` : 'ครบทุกเป้าหมาย'); put(this.goT, g ? g[0] : 'ขยายเมืองต่อได้ตามใจ'); this.goB.style.width = Math.min(1, a / b) * 100 + '%'; if (this.modal && this.modal !== 'pause') this.fill();
  }
  mode(m) { for (const k in MODES) { this.mb[k].classList.toggle('on', k === m); this.mb[k].setAttribute('aria-pressed', k === m); } this.dot.hidden = m === 'work'; if (this.bT) this.bT.hidden = m !== 'build'; }
  /** ป้ายกลางจอ: [ข้อความ, เหตุที่ทำไม่ได้, ความคืบหน้า, คำแนะนำ] */
  hint(G) {
    const S = G.S, m = G.mode; if (m === 'work') { const t = G.work?.t || G.tg; return t ? G.label(t) : this.ask ? [this.ask, null] : null; } if (m === 'build') return [`วาง${BUILDS[G.pick].n}`, G.why, null, this.app.touch ? '' : 'R หมุน · คลิกขวา ยกเลิก'];
    if (m === 'land') return [G.cell && S.claim?.has(String(G.cell)) ? 'คืนช่องนี้' : `ขยายเขต ใช้ไม้ ${LAND.cost.wood} หิน ${LAND.cost.stone}`, G.why]; return [m === 'up' ? 'ถมขึ้นหนึ่งขั้น ใช้ดิน 2' : 'ขุดลงหนึ่งขั้น', G.why, this.digT > 0 ? this.digK : null];
  }
  tick(G, dt) {
    const S = G.S; if (!S) return; if (this.msT > 0 && (this.msT -= dt) <= 0) this.msg.classList.remove('on'); for (const e of [...this.feed.children]) if ((e.t -= dt) <= 0) e.remove(); else e.style.opacity = Math.min(1, e.t * 2); if (this.digT > 0) this.digT -= dt;
    this.sta.style.width = S.sta + '%'; this.staE.classList.toggle('low', S.sta < 20); this.staE.setAttribute('aria-label', `แรง ${Math.round(S.sta)} จาก 100`);
    const l = this.hint(G); this.pr.hidden = !l || !!this.modal || !this.tk.hidden; if (l) { put(this.prT, l[0]); put(this.prS, l[1] || l[3] || ''); this.pr.classList.toggle('no', !!l[1]); this.pr.classList.toggle('pg', l[2] != null); this.prB.style.width = (l[2] ?? 0) * 100 + '%'; }
    if (!this.modal || this.modal === 'pause') return; if (G.job && this.jobE) this.jobE.style.width = Math.min(1, G.job.t / G.job.d) * 100 + '%'; if ((this.rf = (this.rf || 0) - dt) <= 0) { this.rf = 1; if (this.modal === 'town') this.fill(); }
  }
  // ---------- หน้าต่าง ----------
  flip(k) { if (this.modal === k) this.close(); else this.open(k); }
  back() { if (this.modal) this.close(); else if (this.G?.mode !== 'work') this.G.setMode('work'); else this.pause(); }
  free() { if (document.pointerLockElement) document.exitPointerLock(); this.app.inputC.k.clear(); }
  open(k) {
    const G = this.G; if (!G?.on) return; const was = this.modal; this.box?.remove(); G.paused = false; this.modal = k; this.jobE = null; this.sure = null; this.free(); this.bd = h('div.cbd');
    this.box = h('div.cbx', { role: 'dialog', 'aria-label': TABS[k] }, h('header', null, Object.entries(TABS).map(([q, t]) => btn({ className: q === k ? 'on' : '', 'aria-pressed': q === k, onclick: () => this.open(q) }, t)), btn({ className: 'x', 'aria-label': 'ปิด', onclick: () => this.close() }, icon('x'))), this.bd);
    this.root.append(this.box); this.root.classList.add('md'); this.fill(); if (!was) G.stopWork(); (this.bd.querySelector('button:not(:disabled)') || this.box.querySelector('.x')).focus({ preventScroll: true });
  }
  close() { this.box?.remove(); this.box = null; this.modal = null; this.jobE = null; this.sure = null; this.root.classList.remove('md'); if (this.G) this.G.paused = false; }
  step(d) { const l = [...(this.box?.querySelectorAll('button:not(:disabled),input,select') || [])]; if (l.length) l[(l.indexOf(document.activeElement) + d + l.length) % l.length].focus(); }
  /** วาดหน้าที่เปิดอยู่ใหม่โดยไม่เสียตำแหน่งเลื่อนและปุ่มที่เลือก */
  fill() { const i = [...this.bd.querySelectorAll('button')].indexOf(document.activeElement), y = this.bd.scrollTop; this.bd.replaceChildren(...{ craft: () => this.craft(), build: () => this.builds(), town: () => this.town() }[this.modal]().flat().filter(Boolean)); this.bd.scrollTop = y; if (i >= 0) this.bd.querySelectorAll('button')[i]?.focus({ preventScroll: true }); }
  cost(c) { const S = this.G.S; return h('div.cco', null, Object.entries(c).map(([k, n]) => h('span' + ((S.inv[k] || 0) < n ? '.no' : ''), null, dot(k), `${ITEMS[k]} ${S.inv[k] || 0}/${n}`))); }
  craft() {
    const G = this.G, S = G.S, st = G.close(); this.jobE = null; const row = (id) => {
      const r = RECIPES[id], er = S.makeErr(id, st), job = G.job?.id === id, far = r.at && !st.has(r.at); if (job) this.jobE = h('s');
      return h('div.crw', null, h('div', null, h('b', null, recName(id)), this.cost(r.cost)), btn({ disabled: !!er || !!G.job, onclick: () => { G.craftStart(id); this.fill(); } }, job && this.jobE, h('span', null, job ? 'กำลังทำ' : er === 'มีแล้ว' || far ? er : 'ทำ')));
    };
    const ids = Object.keys(RECIPES), tools = ids.filter((id) => RECIPES[id].tool && RECIPES[id].tier === S.tool[RECIPES[id].tool] + 1);
    return [tools.length && h('h3', null, 'เครื่องมือ'), tools.map(row), h('h3', null, 'วัสดุและอาหาร'), ids.filter((id) => !RECIPES[id].tool).map(row), h('h3', null, 'กินเพื่อเติมแรง'), h('div.cbs', null, Object.keys(FOOD).map((k) => btn({ disabled: !(S.inv[k] > 0) || S.sta >= 99, onclick: () => { if (S.eat(k)) this.app.S.fx('gem', 0.5); this.sync(); } }, `${ITEMS[k]} ${S.inv[k] || 0} (แรง +${FOOD[k]})`)))];
  }
  builds() {
    const G = this.G, S = G.S, W = this.app.W; return [h('div.cgr', null, Object.entries(BUILDS).map(([k, D]) => {
      const lock = D.one && S.B.some((b) => b.k === k) ? 'มีแล้ว' : !D.free && !S.claim ? 'ต้องตั้งเสาเมืองก่อน' : D.lvl && S.level('build') < D.lvl ? `ต้องมีทักษะก่อสร้างระดับ ${D.lvl}` : null;
      return btn({ disabled: !!lock, onclick: () => { this.close(); G.setMode('build', k); if (!this.app.touch) this.app.inputC.lock(); } }, this.app.thumb(W.defs.get(D.k)), h('div', null, h('b', null, D.n), h('p', null, lock || D.d), this.cost(D.cost)));
    }))];
  }
  skills() { const S = this.G.S; return [h('h3', null, 'ทักษะ'), h('div.csk', null, Object.keys(SKILLS).map((k) => { const l = S.level(k), a = 14 * l * l, b = 14 * (l + 1) ** 2; return h('div', null, h('span', null, SKILLS[k]), h('b', null, String(l)), h('i', null, h('s', { style: `width:${(S.xp[k] - a) / (b - a) * 100}%` }))); })), h('h3', null, 'เครื่องมือ'), h('div.cco', null, Object.keys(TOOLS).map((k) => h('span', null, `${TOOLS[k]}: ${TIER[S.tool[k]]}`)))]; }
  town() {
    const G = this.G, S = G.S; if (!S.claim) return [h('p', null, 'ยังไม่มีเมือง เลือกที่ราบแล้วสร้างเสาเมืองจากหน้าสร้าง'), ...this.skills()];
    const use = S.claim.size * LAND.eat - S.count('mill') * 6, left = use > 0 ? S.food / use : Infinity, box = (t, v) => h('div', null, h('span', null, t), h('b', null, v)), num = {};
    const rows = S.B.map((b) => { num[b.k] = (num[b.k] || 0) + 1; const er = S.razeErr(b), q = this.sure === b.id; return h('div.crw', null, h('div', null, h('b', null, `${BUILDS[b.k].n} ${num[b.k]}`), h('small', null, er || (b.done ? 'ใช้งานได้' : `ก่อสร้าง ${Math.round(b.prog / BUILDS[b.k].work * 100)}%`))), btn({ className: q ? 'warn' : 'sec', disabled: !!er, onclick: () => { if (q) { this.sure = null; S.raze(b); G.events(); } else { this.sure = b.id; this.fill(); } } }, h('span', null, q ? 'ยืนยันรื้อ' : 'รื้อ'))); });
    return [h('div.cts', null, box('เขตเมือง', `${S.claim.size}/${S.most} ช่อง`), box('ลูกบ้าน', `${S.count('house')} คน`), box('เสบียง', `${Math.ceil(S.food)}/${LAND.max}`), box('อยู่ได้อีก', left === Infinity ? 'ไม่ลดลง' : left > 90 ? `${(left / 60).toFixed(1)} ชม.` : `${Math.floor(left)} นาที`)), h('p', null, 'เสบียงหมดแล้วขยายเขตและสร้างอาคารเพิ่มไม่ได้ อาคารเดิมไม่หาย'),
      h('div.cbs', null, Object.keys(SUPPLY).map((k) => btn({ disabled: !(S.inv[k] > 0) || S.food >= LAND.max, onclick: () => { S.supply(k, Math.min(5, S.inv[k])); this.sync(); } }, `ใส่${ITEMS[k]} (มี ${S.inv[k] || 0} ชิ้นละ +${SUPPLY[k]})`))), h('h3', null, 'อาคาร รื้อแล้วได้วัสดุคืนครึ่งหนึ่ง'), ...rows, ...this.skills()];
  }
  pause() {
    const a = this.app, G = this.G; if (!G?.on) return; this.close(); this.free(); this.modal = 'pause'; let sure = false; const wipe = btn({ onclick: () => { if (!sure) { sure = true; wipe.textContent = 'กดอีกครั้ง เมืองนี้จะหายไป'; wipe.classList.add('warn'); return; } G.wipe(); this.close(); a.restart(); } }, 'เริ่มเมืองใหม่'), go = btn({ className: 'pri', onclick: () => { this.close(); if (!a.touch) a.inputC.lock(); } }, 'เล่นต่อ');
    this.box = h('div.cbx.ps', { role: 'dialog', 'aria-label': 'พักเกม' }, h('h2', null, 'พักเกม'), h('p', null, 'เมืองบันทึกในเบราว์เซอร์เครื่องนี้ให้เอง'), optRows(a), !a.touch && h('div.cks', null, KEYS.map(([k, t]) => h('span', null, h('kbd', null, k), t))), h('div.cbs', null, go, wipe, btn({ onclick: () => a.stop() }, 'กลับไปแก้ฉาก')));
    this.root.append(this.box); this.root.classList.add('md'); G.paused = true; G.save(); go.focus({ preventScroll: true });
  }
  // ---------- ช่องทางเดิมที่โหมดผจญภัยเรียก ----------
  prompt(t) { this.ask = t; }
  talk(n, t) { this.tk.hidden = !n; if (n) this.tk.replaceChildren(h('b', null, n), t); }
  say(t, n) { if (t) this.note(t, 0, n || 3); }
  reset() { this.talk(null); this.ask = null; }
  gear() { } hp() { } gem() { } enemy() { } vars() { } dead() { } win() { }
}
