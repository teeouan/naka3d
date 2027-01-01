// แผงปรับอสูรในแท็บตัวละคร: สัดส่วน สี ผิว ท่าโจมตี และสูตรที่เขียนเองหรือให้ AI เขียน
import { h, icon } from './dom.js';
import { cleanBeast, HIDES, STRIKES, voiceOf, pitchOf } from '../engine/beast.js';
import { VOICES } from '../engine/bank.js';
import { GUIDE, randomBeast } from '../game/beasts.js';
const VT = { drake: 'มังกร', clock: 'เฟืองไขลาน', sting: 'แมงป่อง', boulder: 'หินคำราม', raptor: 'นักล่า', moth: 'ผีเสื้อ', crab: 'ปู', jelly: 'เจล' };
const K = ['ความหนา', 'ความยาวขา', 'ขนาดหัว', 'ความยาวหาง'], PAL = ['ตัว', 'ท้อง', 'เขา', 'เน้น', 'แสง'], HT = { hide: 'หนัง', fur: 'ขน', scale: 'เกล็ด', stone: 'หิน', metal: 'โลหะ', shell: 'กระดอง', bone: 'กระดูก', wood: 'ไม้', slime: 'เจล' }, MT = { '': 'ไม่มี', stripe: 'ลายพาด', spot: 'ลายจุด', crack: 'รอยแตก' }, ST = { bite: 'งับ', slam: 'ทุบ', sting: 'ต่อยด้วยหาง', ram: 'พุ่งชน', swipe: 'ตวัด' };
export function beastRows(ui, e, set, live) {
  const r = e.char.rec, sel = (label, v, o, put) => ui.row(label, h('select.in', { 'aria-label': label, onchange: (ev) => set((n) => put(n.rec, ev.target.value)) }, Object.entries(o).map(([k, t]) => h('option', { value: k, selected: k === v }, t))));
  const box = h('textarea.in.tall', { value: JSON.stringify(r), 'aria-label': 'สูตร', spellcheck: false, 'data-rec': 1 }), msg = h('p', { role: 'status' });
  const use = () => { let o; try { const s = box.value; o = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)); } catch { msg.textContent = 'อ่านสูตรไม่ได้ ต้องเป็น JSON ที่วงเล็บครบ'; return; } const { rec, err } = cleanBeast(o); if (!rec) { msg.textContent = 'สร้างไม่ได้: ' + err.join(' · '); return; } set((n, x) => { if (x.name === n.rec.name) x.name = rec.name; n.rec = rec; }); ui.toast(err.length ? 'สร้างแล้ว แต่ข้ามบางส่วน: ' + err[0] : 'สร้างจากสูตรแล้ว'); };
  const copy = async () => { try { await navigator.clipboard.writeText(GUIDE); ui.toast('คัดลอกแล้ว วางในแชท AI แล้วพิมพ์ชื่อสัตว์ต่อท้าย'); } catch { box.value = GUIDE; box.select(); msg.textContent = 'คัดลอกอัตโนมัติไม่ได้ กด Ctrl+C เพื่อคัดลอกข้อความในช่องนี้'; } };
  return [h('button.bt', { onclick: () => set((n, x) => { const q = cleanBeast(randomBeast()).rec; if (x.name === n.rec.name) x.name = q.name; n.rec = q; }) }, icon('dice'), 'สุ่มอสูร'),
    h('h2', null, 'สัดส่วน'), K.map((t, i) => ui.row(t, ui.slider(() => e.char.rec.k[i], (v) => live((n) => { n.rec = { ...n.rec, k: n.rec.k.map((q, j) => (j === i ? v : q)) }; }), 0.6, 1.6, 0.02, (v) => Math.round(v * 100) + '%', { label: t }))),
    h('h2', null, 'สีและผิว'), h('div.cols', { style: 'grid-template-columns:repeat(5,minmax(0,1fr))' }, PAL.map((t, i) => { const c = ui.color(() => e.char.rec.pal[i], (v) => live((n) => { n.rec = { ...n.rec, pal: n.rec.pal.map((q, j) => (j === i ? v : q)) }; })); c.setAttribute('aria-label', 'สี' + t); return h('label', null, c, h('span', null, t)); })),
    sel('ผิว', r.hide, Object.fromEntries(Object.keys(HIDES).filter((k) => HT[k]).map((k) => [k, HT[k]])), (q, v) => { q.hide = v; }), sel('ลาย', r.mark || '', MT, (q, v) => { if (v) q.mark = v; else delete q.mark; }),
    h('h2', null, 'ท่าโจมตี'), ...[0, 1].map((i) => sel('แบบที่ ' + (i + 1), r.strike[i] || r.strike[0], Object.fromEntries(STRIKES.map((k) => [k, ST[k]])), (q, v) => { const l = [q.strike[0], q.strike[1] || q.strike[0]]; l[i] = v; q.strike = l; })),
    h('h2', null, 'เสียงร้อง'), sel('เสียง', r.voice || '', { '': 'เลือกให้ตามรูปร่าง (' + VT[voiceOf({ ...r, voice: undefined })] + ')', ...Object.fromEntries(VOICES.map((k) => [k, VT[k]])) }, (q, v) => { if (v) q.voice = v; else delete q.voice; }),
    h('div.g2', null, [['roar', 'ฟังเสียงคำราม'], ['die', 'ฟังเสียงล้ม']].map(([k, t]) => h('button.bt', { 'data-cry': k, onclick: () => { const S = ui.app.S, q = e.char.rec, v = voiceOf(q); S.start(); S.need(v); setTimeout(() => S.cry(v, k, 1, pitchOf(q, e.s[0])), S.buf?.[v + '_' + k] ? 0 : 450); } }, t))),
    h('details.rg-more', null, h('summary', null, 'สูตรของอสูร'), h('div', null, box, msg, h('div.g2', null, h('button.bt.pri', { 'data-use': 1, onclick: use }, 'สร้างจากสูตร'), h('button.bt', { onclick: copy }, 'คัดลอกคู่มือให้ AI'))))];
}
