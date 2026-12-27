// ตั้งค่าของเครื่องนี้ ใช้ร่วมกันทุกแนวเกม: ภาพ เสียง กล้องสั่น
import { FEEL } from './feel.js';
import { h } from '../editor/dom.js';
import { QUALITY } from '../engine/render.js';
const pct = (v) => Math.round(v * 100) + '%';
/** ระบายรางสไลเดอร์ให้ตรงกับค่า */
export const fill = (r) => { const f = () => r.style.setProperty('--f', ((r.value - r.min) / (r.max - r.min)) * 100 + '%'); r.addEventListener('input', f); f(); return r; };
export function optRows(app) {
  const sl = (label, get, set, step = 0.05) => { const o = h('output', null, pct(get())), r = h('input', { type: 'range', min: 0, max: 1, step, value: get(), 'aria-label': label }); r.addEventListener('input', () => { set(+r.value); o.textContent = pct(+r.value); }); return h('label', null, label, fill(r), o); };
  const q = h('select', { 'aria-label': 'คุณภาพภาพ' }, Object.entries(QUALITY).map(([k, v]) => h('option', { value: k, selected: k === app.R.q }, v.name))); q.addEventListener('change', () => app.setQuality(q.value));
  return h('div.opt', null, h('label', null, 'ภาพ', q), sl('เสียง', () => app.S.vol, (v) => app.setVol(v)), sl('กล้องสั่น', () => FEEL.shake, (v) => app.setShake(v)));
}
