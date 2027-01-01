// แท็บ "คำสั่ง": ต่อบล็อก เมื่อ → ถ้า → ทำ ให้วัตถุที่เลือก ช่องกรอกสร้างจากตารางใน engine/script.js
import { h, icon } from './dom.js';
import { EVENTS, CONDS, ACTIONS, BUILTIN, block, eachField } from '../engine/script.js';
const folded = new WeakSet();
const fits = (e, k) => (k === 'dead' || k === 'arrive' ? !!e.char && e.role !== 'start' : k === 'talk' ? e.role === 'npc' : k === 'pick' ? e.role === 'gem' || e.role === 'heal' || e.role === 'item' : k === 'stand' || k === 'unstand' ? !e.anim : true);
export function cmdForm(ui) {
  const ed = ui.ed, S = ed.sel, W = ed.W; let at = S.indexOf(ui.cmdE); if (at < 0) at = Math.max(0, S.findIndex((e) => e.script)); const e = (ui.cmdE = S[at]);
  const redo = (fn) => { ui.rkey = null; ed.edit(fn); }, names = (ty, extra = []) => { const s = new Set(extra); for (const x of W.ents) eachField(x.script, ty, (o, f) => s.add(o[f])); return [...s]; };
  const lists = h('div', { hidden: true }, h('datalist', { id: 'dl-var' }, names('var', Object.keys(BUILTIN)).map((v) => h('option', { value: v }))), h('datalist', { id: 'dl-sig' }, names('sig').map((v) => h('option', { value: v }))));
  const sel = (label, list, val, on) => h('select.in', { 'aria-label': label, onchange: (ev) => on(ev.target.value, ev.target) }, list.map(([v, t]) => h('option', { value: v, selected: v === val }, t)));
  const ref = (o, k) => {
    const near = W.ents.filter((x) => x !== e && ((e.g && x.g === e.g) || x.u === o[k])), l = [['self', 'ชิ้นนี้'], ...near.map((x) => [x.u || '#' + x.id, x.name])]; if (o[k] !== 'self' && !near.some((x) => x.u === o[k])) l.push([o[k], '(ถูกลบไปแล้ว)']); l.push(['?', 'เลือกจากในฉาก…']);
    const pick = () => { ui.hidePanels(); ui.toast('คลิกของที่ต้องการในฉาก · Esc ยกเลิก'); ed.picking = (x) => redo(() => { o[k] = x === e ? 'self' : W.uid(x); }); };
    return h('div.rf', null, sel('ของ', l, o[k], (v, el) => { if (v === '?') { el.value = o[k]; pick(); } else redo(() => { o[k] = v[0] === '#' ? W.uid(near.find((x) => '#' + x.id === v)) : v; }); }), h('button.ib', { title: 'ชี้ของในฉาก', 'aria-label': 'ชี้ของในฉาก', onclick: pick }, icon('focus')));
  };
  const field = (o, [k, label, ty, , a, b, st, unit]) => {
    if (ty === 'num') return ui.row(label, h('div.un', null, ui.num('n', () => o[k], (v) => { o[k] = v; }, { min: a, max: b, step: Math.max(st, (b - a > 1000 ? 0.1 : 0.05)), label }), unit && h('span', null, unit)));
    if (ty === 'v3') return h('div.rw.wide', null, h('label', null, label), h('div.v3', null, ['x', 'y', 'z'].map((x, i) => ui.num(x, () => o[k][i], (v) => { o[k] = o[k].map((q, n) => (n === i ? v : q)); }, { step: k === 'd' && o.a === 'rot' ? 1 : 0.05, label: label + ' ' + x }))));
    if (ty === 'sel') return ui.row(label, sel(label, Object.entries(a), o[k], (v) => ed.edit(() => { o[k] = v; }))); if (ty === 'color') return ui.row(label, ui.color(() => o[k], (v) => { o[k] = v; })); if (ty === 'ref') return ui.row(label, ref(o, k)); if (ty === 'act') { const l = Object.entries(W.acts).map(([v, x]) => [v, x.name]); if (!l.length) return h('p', null, 'ยังไม่มีท่าที่ทำเอง สร้างได้จากแท็บตัวละคร ปุ่มทำท่าใหม่'); return ui.row(label, sel(label, [...(l.some((x) => x[0] === o[k]) ? [] : [[o[k], 'เลือกท่า']]), ...l], o[k], (v) => ed.edit(() => { o[k] = v; }))); }
    const i = h(k === 'x' ? 'textarea.in' : 'input.in', { value: o[k], maxLength: ty === 'text' ? 160 : 40, 'aria-label': label, onchange: () => ed.edit(() => { const v = i.value.trim(); if (ty === 'text' || v) o[k] = v; else i.value = o[k]; }) }); if (ty !== 'text') i.setAttribute('list', 'dl-' + ty); i.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') i.blur(); }); ui.live.push(() => { if (document.activeElement !== i) i.value = o[k]; }); return ui.row(label, i);
  };
  const tiny = (ic, t, f, off) => h('button.tb', { title: t, 'aria-label': t, onclick: f, disabled: !!off }, icon(ic));
  const card = (T, o, key, list, i, move) => h('div.bk1.' + key, null, h('header', null, move && h('i', null, String(i + 1)), h('b', null, T[o[key]][0]), move && tiny('up', 'เลื่อนขึ้น', () => redo(() => { [list[i - 1], list[i]] = [list[i], list[i - 1]]; }), !i), tiny('x', 'ลบบล็อก', () => redo(() => list.splice(i, 1)))), T[o[key]][1].map((f) => field(o, f)));
  const adder = (label, groups, on) => h('select.in.ad', { 'aria-label': label, onchange: (ev) => { if (ev.target.value) on(ev.target.value); } }, h('option', { value: '' }, '+ ' + label), groups);
  const acts = ['ของ', 'ตัวละคร', 'ลำดับ', 'ผู้เล่นและฉาก'].map((g) => h('optgroup', { label: g }, Object.entries(ACTIONS).filter(([, d]) => d[2] === g).map(([k, d]) => h('option', { value: k }, d[0]))));
  const evs = () => Object.entries(EVENTS).filter(([k]) => fits(e, k)).map(([k, d]) => h('option', { value: k }, d[0]));
  const rule = (r, i) => h('details.rl', { open: !folded.has(r), ontoggle: (ev) => { if (ev.target.open) folded.delete(r); else folded.add(r); } },
    h('summary', null, h('em', null, 'เมื่อ'), h('b', null, EVENTS[r.on][0]), tiny('trash', 'ลบคำสั่งนี้', (ev) => { ev.preventDefault(); redo(() => { e.script.splice(i, 1); if (!e.script.length) e.script = null; }); })),
    h('div.rb', null, EVENTS[r.on][1].map((f) => field(r, f)), r.on !== 'start' && ui.row('ครั้งเดียว', h('input', { type: 'checkbox', checked: !!r.once, 'aria-label': 'ทำครั้งเดียว', onchange: (ev) => ed.edit(() => { if (ev.target.checked) r.once = true; else delete r.once; }) })),
      (r.if || []).length > 0 && h('em', null, 'ถ้า'), (r.if || []).map((c, n) => card(CONDS, c, 'c', r.if, n)), adder('เพิ่มเงื่อนไข', Object.entries(CONDS).map(([k, d]) => h('option', { value: k }, d[0])), (k) => redo(() => { (r.if ||= []).push(block(CONDS, 'c', k)); })),
      h('em', null, 'ทำ'), r.do.map((a, n) => card(ACTIONS, a, 'a', r.do, n, true)), adder('เพิ่มขั้นตอน', acts.map((g) => g.cloneNode(true)), (k) => redo(() => { r.do.push(block(ACTIONS, 'a', k)); }))));
  return h('div.fm.cm', null, lists, S.length > 1 && ui.row('คำสั่งของ', sel('คำสั่งของชิ้น', S.map((x, i) => [String(i), x.name + (x.script ? ` (${x.script.length})` : '')]), String(at), (v) => { ui.cmdE = S[+v]; ui.rkey = null; ui.selection(); })), !e.script && h('p', null, 'ชิ้นนี้ยังไม่มีคำสั่ง เลือกเหตุการณ์ด้านล่างเพื่อเริ่ม หรือวางของสำเร็จรูปจากหมวด "กลไก"'), (e.script || []).map(rule), adder('เพิ่มคำสั่งเมื่อ…', evs(), (k) => redo(() => { (e.script ||= []).push({ ...block(EVENTS, 'on', k), do: [] }); })));
}
