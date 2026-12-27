// หน้าจอเทนนิส: เลือกนักกีฬา สกอร์ เกจเสิร์ฟ เกจไม้ตาย ปุ่มสัมผัส สรุปผล
import { h, icon } from '../editor/dom.js';
import { optRows } from '../game/opts.js';
import { stickPad } from '../game/hud.js';
import { SUPER } from '../game/cast.js';
import { HEROES, SURF, SKILL, LEN, POWER, SHOT, CUP, TOSS } from './data.js';
const put = (e, t) => { if (e.textContent !== t) e.textContent = t; }, pref = { get: (k, d) => { try { return localStorage.getItem('naka.ten.' + k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('naka.ten.' + k, v); } catch { } } };
const MAX = TOSS.best * 1.36;
export class TennisHud {
  constructor(app) {
    this.app = app; this.modal = null; const d = h, T = (this.T = [0, 1].map(() => ({ sv: d('i'), n: d('span'), g: d('b'), p: d('em') }))); this.root = d('div', { id: 'tn', hidden: true }); document.body.insertBefore(this.root, document.getElementById('load'));
    this.sc = d('div.tsc', null, T.map((t) => d('div', null, t.sv, t.n, t.g, t.p))); this.msA = d('b'); this.msB = d('span'); this.ms = d('div.tms', { role: 'status' }, this.msA, this.msB); this.sup = d('div.tsu'); this.kmN = d('b'); this.kmT = d('span'); this.km = d('div.tkm', null, this.kmN, this.kmT); this.enB = d('s'); this.enT = d('span'); this.en = d('div.ten', null, this.enT, d('i', null, this.enB)); this.nd = d('u'); this.mt = d('div.tmt', { hidden: true }, d('span', null, 'กดตีเมื่อเข็มถึงแถบเขียว'), d('i', null, d('s'), this.nd)); this.tip = d('div.ttp'); this.rl = d('div.trl'); this.rpb = d('div.trp', null, d('b', null, 'ภาพช้า'), d('span', null, 'กดตีเพื่อข้าม'));
    this.root.append(this.sc, this.ms, this.sup, this.km, this.en, this.mt, this.tip, this.rl, this.rpb); if (app.touch) this.pads(app.inputT); this.root.append(d('button.tpz', { type: 'button', 'aria-label': 'พักเกม', onclick: () => this.pause() }, icon('menu')));
  }
  pads(I) { const b = (c, k) => { const e = h('button.' + c, { type: 'button' }, SHOT[k].n); e.addEventListener('pointerdown', (x) => { x.preventDefault(); e.classList.add('dn'); I.press(k); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(n, () => e.classList.remove('dn')); return e; }; this.root.append(stickPad(I), h('div.pad.tpb', null, b('t', 'top'), b('s', 'slice'), b('l', 'lob'), b('d', 'drop'), (this.bS = b('p', 'super')))); }
  rally(n) { if (n >= 4) put(this.rl, 'โต้ ' + n); this.rl.classList.toggle('on', n >= 4); }
  replay(on) { this.root.classList.toggle('rp', on); }
  show(on) { this.root.hidden = !on; if (!on) this.close(); }
  off() { this.close(); }
  open(kind, el) { this.close(); this.modal = kind; this.dlg = h('div.tdl.' + kind, { role: 'dialog' }, el); this.root.append(this.dlg); this.root.classList.toggle('lob', kind === 'lobby'); this.dlg.querySelector('.pri')?.focus({ preventScroll: true }); }
  close() { this.dlg?.remove(); this.dlg = null; this.modal = null; this.root.classList.remove('lob'); if (this.G) this.G.paused = false; }
  back() { if (this.modal === 'pause') this.close(); else if (this.modal) this.app.stop(); else this.pause(); }
  pause() { if (this.modal || !this.G?.on) return; this.open('pause', h('div.bx', null, h('h2', null, 'พักเกม'), optRows(this.app), this.keys(), h('div.ro', null, h('button.bt.pri', { onclick: () => this.close() }, 'เล่นต่อ'), h('button.bt', { onclick: () => this.app.restart() }, 'เลือกนักกีฬาใหม่'), h('button.bt', { onclick: () => this.app.stop() }, 'กลับไปแก้ฉาก')))); this.G.paused = true; }
  keys() { return this.app.touch ? h('p', null, 'ลากซ้ายเพื่อเดินและเล็ง กดปุ่มตีก่อนลูกมาถึง ยิ่งกดเร็วยิ่งแรง ถ้าไม่ลาก ตัวละครวิ่งหาลูกให้เอง') : h('div.ks', null, [['WASD', 'เดินและเล็ง'], ['J / คลิก', 'ท็อปสปิน'], ['K / คลิกขวา', 'สไลซ์'], ['L', 'ลูกโด่ง'], ['I', 'ลูกหยอด'], ['Space', 'ไม้ตาย']].map(([k, t]) => h('span', null, h('kbd', null, k), t))); }
  // ---------- เลือกนักกีฬา ----------
  lobby() {
    const G = this.G, O = G.opt; for (const k of ['me', 'foe']) { const v = pref.get(k, O[k]); if (HEROES[v]) O[k] = v; } O.skill = Math.min(SKILL.length - 1, Math.max(0, +pref.get('lv', [0, 1, 3, 4][pref.get('skill', 0)] || 0) | 0)); O.len = LEN[pref.get('len', 2)] ? +pref.get('len', 2) : 2; const cup = Math.min(CUP.length, Math.max(1, +pref.get('cup', 1) | 0)); O.cup = pref.get('mode', '') === 'cup' ? cup : 0; let who = 'me';
    const grid = h('div.gr'), info = h('div.nf'), row = h('div.trw'), note = h('p'), W = this.app.W, draw = () => {
      const k = O[who], H = HEROES[k], bar = (t, v) => h('span', null, t, h('i', null, Array.from({ length: 5 }, (_, i) => h('s' + (i < v ? '.on' : '')))));
      grid.replaceChildren(...Object.keys(HEROES).map((x) => { const d = W.sets.get('p_' + x), b = h('button' + (x === k ? '.on' : ''), { type: 'button', 'aria-label': SUPER[x].label, 'aria-pressed': x === k, onclick: () => { O[who] = x; pref.set(who, x); G.preview(x); draw(); } }, d && this.app.thumb(d)); return b; })); info.replaceChildren(h('h3', null, SUPER[k].label), h('div', null, bar('ความเร็ว', H.spd), bar('พลัง', H.pow), bar('แม่นยำ', H.ctl)), h('p', null, h('b', null, 'ไม้ตาย ' + POWER[H.sp].n), ' ' + POWER[H.sp].d));
      const seg = (t, list, v, on) => h('div.sg', null, h('span', null, t), h('div', { role: 'group', 'aria-label': t }, list.map(([x, n]) => h('button' + (x === v ? '.on' : ''), { type: 'button', 'aria-pressed': x === v, onclick: () => { on(x); draw(); } }, n)))), pick = (key, f = key) => (x) => { O[f] = x; pref.set(key, x); }; if (O.cup) who = 'me';
      row.replaceChildren(...[seg('แข่ง', [[0, 'แมตช์เดียว'], [1, 'ถ้วย 42']], O.cup ? 1 : 0, (x) => { O.cup = x ? cup : 0; pref.set('mode', x ? 'cup' : ''); if (x) G.preview(O.me); }), !O.cup && seg('เลือก', [['me', 'ตัวเรา'], ['foe', 'คู่แข่ง']], who, (x) => { who = x; G.preview(O[x]); }), !O.cup && seg('ระดับ', SKILL.map((s, i) => [i, s.n]), O.skill, pick('lv', 'skill')), !O.cup && seg('สนาม', Object.entries(SURF).map(([x, s]) => [x, s.n]), O.surf, (x) => G.surface(x)), seg('ยาว', Object.entries(LEN).map(([x, n]) => [+x, n]), O.len, pick('len'))].filter(Boolean)); const c = O.cup && CUP[O.cup - 1]; note.textContent = c ? `รอบ ${O.cup} จาก ${CUP.length} พบ${SUPER[c[0] === O.me ? 'star' : c[0]].label} ระดับ${SKILL[c[1]].n} บน${SURF[c[2]].n}` : SURF[O.surf].d;
    }; draw(); this.open('lobby', h('div.bx', null, h('h2', null, W.name), grid, info, row, note, h('div.ro', null, h('button.bt.pri', { onclick: () => { this.close(); G.start(); } }, 'ลงสนาม'), h('button.bt', { onclick: () => this.app.stop() }, 'กลับไปแก้ฉาก'))));
  }
  match(G) { this.rally(0); this.replay(false); this.T.forEach((t, i) => put(t.n, G.names[i])); this.hints = +pref.get('seen', 0) < 3 ? 1 : 0; pref.set('seen', +pref.get('seen', 0) + 1); this.msT = 0; this.kmV = 0; }
  say(a, b, n = 1.8, good) { put(this.msA, a); put(this.msB, b || ''); this.ms.className = 'tms on' + (good === true ? ' gd' : good === false ? ' bd' : ''); this.msT = n; }
  flash(t, s) { put(this.sup, t); this.sup.className = 'tsu'; void this.sup.offsetWidth; this.sup.className = 'tsu on' + (s ? ' fo' : ''); }
  speed(km, k, q) { put(this.kmN, km + ' กม./ชม.'); put(this.kmT, (q === 1 ? 'จังหวะเป๊ะ · ' : '') + SHOT[k].n); this.km.className = 'tkm on' + (q ? ' hot' : ''); this.kmV = 1.3; }
  result({ won, cup, last }) {
    const G = this.G, M = G.M, st = M.stat, go = () => { this.close(); G.start(); }, nx = won && cup && !last; if (won && cup) { const n = last ? 1 : cup + 1; pref.set('cup', n); G.opt.cup = n; } this.open('done', h('div.bx', null, h('h2', null, won && last && cup ? 'คุณคือแชมป์ถ้วย 42!' : won ? 'คุณชนะ!' : 'แพ้แมตช์นี้'), h('div.fs', null, `${M.sc.games[0]} – ${M.sc.games[1]}`), h('table', null, h('thead', null, h('tr', null, h('th'), G.names.map((n) => h('th', null, n)))), h('tbody', null, [['เอซ', 'ace'], ['ลูกเด็ด', 'win'], ['เสียเอง', 'err'], ['ดับเบิลฟอลต์', 'df'], ['เร็วสุด (กม./ชม.)', 'top']].map(([t, k]) => h('tr', null, h('td', null, t), st.map((s) => h('td', null, String(s[k]))))))), h('p', null, `ตีโต้ยาวสุด ${M.long} ครั้ง`), h('div.ro', null, h('button.bt.pri', { onclick: go }, nx ? 'รอบต่อไป' : 'แข่งอีกครั้ง'), h('button.bt', { onclick: () => this.app.restart() }, 'เลือกนักกีฬาใหม่'), h('button.bt', { onclick: () => this.app.stop() }, 'กลับไปแก้ฉาก'))));
  }
  tick(G, dt) {
    const M = G.M; if (!M || G.paused || G.phase === 'menu') return; const s = M.sc; this.T.forEach((t, i) => { t.sv.classList.toggle('on', M.sv === i); put(t.g, String(s.games[i])); put(t.p, s.label(i)); }); if ((this.msT -= dt) <= 0) this.ms.classList.remove('on'); if ((this.kmV -= dt) <= 0) this.km.classList.remove('on');
    const p = M.P[0], full = p.en >= 1; this.enB.style.width = p.en * 100 + '%'; this.en.classList.toggle('full', full); put(this.enT, full ? POWER[p.h.sp].n + (this.app.touch ? ' พร้อม' : ' พร้อม (Space)') : 'ไม้ตาย'); if (this.bS) this.bS.classList.toggle('on', full);
    const tos = M.phase === 'toss' && M.sv === 0; this.mt.hidden = !tos; if (tos) this.nd.style.left = Math.min(100, M.tt / MAX * 100) + '%'; let t = ''; if (M.phase === 'serve' && M.sv === 0 && M.wait > 0.35) t = this.app.touch ? 'แตะปุ่มตีเพื่อโยนลูก' : 'กด J หรือคลิก เพื่อโยนลูก'; else if (this.hints && M.phase === 'rally' && M.last === 1 && !p.ch && !p.sw) t = 'กดตีก่อนลูกมาถึง แล้วกดทิศเพื่อเล็ง'; put(this.tip, t); this.tip.classList.toggle('on', !!t);
  }
}
