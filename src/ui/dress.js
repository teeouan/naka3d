// ใส่ธีมให้หน้าจอตอนเล่น และเสียงปุ่ม · หน้าจอแต่ละโหมดไม่ต้องรู้จักธีม
import { skin } from './tokens.js';
import { UiSynth } from './sound.js';
/** ปุ่มต่อสู้บนจอสัมผัสและแถบสกิลมีเสียงของเกมเองแล้ว */
const FIGHT = '.pad,#du .db,.hs,.hb,.b3,.fb,.pr,#rh :is(.sk,.fk,.rlb,.lb)', BACK = '.stx,.wx,.xx,.bk,.pz,.rp,.tpz,[aria-label="ปิด"]', TAB = '.sg button,.wg button,.wd button,[aria-pressed],.cbr button,.gr button';
/** เลือกเสียงจากปุ่มที่กด */
export const cue = (b) => (!b || b.closest(FIGHT) ? null : b.matches(BACK) ? 'cancel' : b.matches('.pri') ? 'confirmMajor' : b.matches(TAB) ? 'tabSwitch' : 'press');
export class Dress {
  constructor(S) {
    this.S = S; this.on = null; const ev = (n, f) => document.addEventListener(n, (e) => { if (this.on) f(e); }, true);
    ev('click', (e) => { const b = e.target.closest?.('button'); if (b) this.say(cue(b)); }); ev('animationstart', (e) => { if (e.animationName === 'uin') this.say('modalOpen'); }); ev('input', (e) => { if (e.target.type === 'range') this.say('sliderTick'); }); ev('change', (e) => { if (e.target.type === 'checkbox') this.say(e.target.checked ? 'toggle' : 'toggleOff'); });
    if (matchMedia('(hover:hover)').matches) ev('pointerover', (e) => { const b = e.target.closest?.('button'); if (b && b !== this.over && !b.disabled && cue(b)) this.say('hover'); this.over = b; });
  }
  say(n) { const c = this.S.c; if (!n || !c || c.state !== 'running') return; this.syn ||= new UiSynth(c, this.S.out); if (this.syn.play(n, this.on.synth)) this.S.count['ui.' + n] = (this.S.count['ui.' + n] || 0) + 1; }
  /** ui = ธีมของฉาก ไม่มี = หน้าจอแบบเดิม */
  wear(ui, el = document.body) { const s = ui && skin(ui); for (const k of [...el.style]) if (k.startsWith('--u-')) el.style.removeProperty(k); if (s) for (const k in s.v) el.style.setProperty(k, s.v[k]); if (el === document.body) { el.classList.toggle('ui', !!s); el.classList.toggle('ui-light', !!s && !s.dark); this.on = s; } return s; }
}
