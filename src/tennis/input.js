// ปุ่มของเทนนิส: คีย์บอร์ด เมาส์ จอยเกม จอสัมผัส · ทิศเดียวกันใช้ทั้งเดินและเล็ง
import { dead } from '../game/feel.js';
const KEY = { KeyJ: 'top', KeyK: 'slice', KeyL: 'lob', KeyI: 'drop', Space: 'super', KeyZ: 'top', KeyX: 'slice', KeyC: 'lob', KeyV: 'drop' };
export class TennisInput {
  constructor(app) {
    this.app = app; this.on = false; this.k = new Set(); this.stick = [0, 0]; this.q = null; this.gp = {}; const c = app.canvas;
    addEventListener('keydown', (e) => { if (!this.on || e.target.matches?.('input,select')) return; const H = app.hud; if (e.code === 'Escape') { e.preventDefault(); H.back(); return; } if (H.modal) return; if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault(); if (e.repeat) return; this.k.add(e.code); if (KEY[e.code]) this.press(KEY[e.code]); }); addEventListener('keyup', (e) => this.k.delete(e.code)); addEventListener('blur', () => this.k.clear());
    c.addEventListener('mousedown', (e) => { if (!this.on || app.touch || app.hud.modal) return; e.preventDefault(); this.press(e.button === 2 ? 'slice' : e.button === 1 ? 'lob' : 'top'); }); c.addEventListener('contextmenu', (e) => { if (this.on) e.preventDefault(); });
  }
  press(k) { this.q = k; this.app.S.start(); }
  begin() { this.on = true; this.k.clear(); this.q = null; this.stick = [0, 0]; }
  end() { this.on = false; this.k.clear(); this.q = null; }
  read() {
    const k = this.k, ax = (...l) => (l.some((x) => k.has(x)) ? 1 : 0), o = { x: ax('KeyD', 'ArrowRight') - ax('KeyA', 'ArrowLeft') + this.stick[0], y: ax('KeyW', 'ArrowUp') - ax('KeyS', 'ArrowDown') + this.stick[1], press: this.q }; this.q = null;
    const gp = navigator.getGamepads?.()?.find?.((g) => g?.connected); if (gp) { const mv = dead(gp.axes[0], gp.axes[1]), e = (i) => { const r = !!gp.buttons[i]?.pressed, w = this.gp[i]; this.gp[i] = r; return r && !w; }; o.x += mv[0]; o.y -= mv[1]; for (const [i, s] of [[0, 'top'], [1, 'slice'], [3, 'lob'], [2, 'drop'], [5, 'super'], [7, 'super']]) if (e(i)) o.press = s; if (e(9)) this.app.hud.back(); }
    if (this.app.hud.modal) { o.x = o.y = 0; o.press = null; } return o;
  }
}
