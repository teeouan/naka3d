// ปุ่มของโหมดสร้างเมือง: คีย์บอร์ด เมาส์ จอยเกม จอสัมผัส
import { clamp } from '../engine/math.js';
import { dead } from '../game/feel.js';
const KEY = { Space: ['jump'], KeyE: ['act'], KeyJ: ['act'], KeyR: ['turn'], KeyF: ['eat'], ControlLeft: ['roll'], KeyX: ['cancel'], Digit1: ['mode', 'work'], Digit2: ['mode', 'build'], Digit3: ['mode', 'land'], Digit4: ['mode', 'down'], Digit5: ['mode', 'up'] };
const PAGE = { Tab: 'craft', KeyC: 'craft', KeyB: 'build', KeyT: 'town' };
export class CraftInput {
  constructor(app) {
    Object.assign(this, { app, on: false, k: new Set(), hit: {}, stick: [0, 0], dn: {}, gp: {}, fin: new Map() }); const c = app.canvas, H = () => app.hud;
    addEventListener('keydown', (e) => {
      if (!this.on || e.target.matches?.('input,select')) return; if (e.code === 'Escape') { e.preventDefault(); H().back(); return; }
      if (/^(Arrow|Tab)/.test(e.code) || (e.code === 'Space' && !H().modal)) e.preventDefault(); if (e.repeat) return; if (PAGE[e.code]) { H().flip(PAGE[e.code]); return; }
      if (H().modal) { if (/^Arrow/.test(e.code)) H().step(/Down|Right/.test(e.code) ? 1 : -1); return; } if (KEY[e.code]) this.press(...KEY[e.code]); this.k.add(e.code);
    });
    addEventListener('keyup', (e) => this.k.delete(e.code)); addEventListener('blur', () => { this.k.clear(); this.dn = {}; });
    c.addEventListener('mousedown', (e) => { if (!this.on || app.touch) return; if (H().modal) H().close(); else if (document.pointerLockElement === c) { this.press(e.button === 2 ? 'cancel' : 'act'); return; } this.lock(); });
    c.addEventListener('contextmenu', (e) => { if (this.on) e.preventDefault(); }); addEventListener('mousemove', (e) => { if (this.on && document.pointerLockElement === c) app.G.look(clamp(e.movementX, -200, 200) * 0.0024, clamp(e.movementY, -200, 200) * 0.0021); });
    c.addEventListener('wheel', (e) => { if (this.on) app.G.dist = clamp(app.G.dist * Math.exp(e.deltaY * 0.001), 2.6, 15); }, { passive: true });
    c.addEventListener('pointerdown', (e) => { if (this.on && e.pointerType !== 'mouse') { this.fin.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture(e.pointerId); } });
    c.addEventListener('pointermove', (e) => { const o = this.fin.get(e.pointerId); if (this.on && o) { app.G.look((e.clientX - o[0]) * 0.0062, (e.clientY - o[1]) * 0.005); o[0] = e.clientX; o[1] = e.clientY; } });
    for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, (e) => this.fin.delete(e.pointerId));
  }
  press(a, v = 1) { this.hit[a] = v; }
  lock() { try { this.app.canvas.requestPointerLock?.()?.catch?.(() => { }); } catch { } }
  begin() { this.on = true; this.k.clear(); this.hit = {}; this.stick = [0, 0]; this.dn = {}; if (!this.app.touch) this.lock(); }
  end() { this.on = false; this.fin.clear(); if (document.pointerLockElement) document.exitPointerLock(); }
  read(dt) {
    const k = this.k, ax = (...l) => (l.some((x) => k.has(x)) ? 1 : 0), G = this.app.G, H = this.app.hud;
    const o = { x: ax('KeyD', 'ArrowRight') - ax('KeyA', 'ArrowLeft') + this.stick[0], y: ax('KeyW', 'ArrowUp') - ax('KeyS', 'ArrowDown') + this.stick[1], sprint: k.has('ShiftLeft') || k.has('ShiftRight') || Math.hypot(...this.stick) > 0.94, jump: k.has('Space') || !!this.dn.jump, hit: this.hit }; this.hit = {};
    if (k.has('KeyQ')) G.look(-dt * 2.2, 0); this.pad(dt, o, G, H); return H.modal ? { x: 0, y: 0, hit: {} } : o;
  }
  pad(dt, o, G, H) {
    const gp = navigator.getGamepads?.()?.find?.((g) => g?.connected); if (!gp) return; const mv = dead(gp.axes[0], gp.axes[1]), lk = dead(gp.axes[2], gp.axes[3]), dn = (i) => !!gp.buttons[i]?.pressed, b = Array.from({ length: 16 }, (_, i) => { const w = dn(i), r = w && !this.gp[i]; this.gp[i] = w; return r; });
    if (H.modal) { if (b[12] || b[14]) H.step(-1); if (b[13] || b[15]) H.step(1); if (b[0]) document.activeElement?.click?.(); if (b[1] || b[9]) H.close(); return; }
    o.x += mv[0]; o.y -= mv[1]; G.look(lk[0] * dt * 2.8, lk[1] * dt * 2); if (b[0]) o.hit.jump = 1; if (b[2] || b[7]) o.hit.act = 1; if (b[1]) o.hit.cancel = 1; if (b[5]) o.hit.turn = 1; if (b[4]) o.hit.eat = 1;
    for (const [i, m] of [[12, 'build'], [14, 'land'], [13, 'down'], [15, 'up']]) if (b[i]) o.hit.mode = m; o.jump ||= dn(0); o.sprint ||= dn(6) || dn(10); if (b[3]) H.open('craft'); if (b[8]) H.open('town'); if (b[9]) H.back();
  }
}
