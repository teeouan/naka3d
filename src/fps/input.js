// ปุ่มควบคุมของโหมดยิง: เมาส์ คีย์บอร์ด จอยเกม จอสัมผัส
import { clamp } from '../engine/math.js';
import { dead } from '../game/feel.js';

const KEY = { Space: { jump: 1 }, KeyR: { reload: 1 }, KeyE: { use: 1 }, KeyQ: { last: 1 }, KeyG: { drop: 1 }, Digit1: { slot: 1 }, Digit2: { slot: 2 }, Digit3: { slot: 3 }, Digit4: { slot: 4 }, Digit5: { slot: 5 } };

export class FpsInput {
  constructor(app) {
    this.app = app; this.on = false; this.k = new Set(); this.hit = {}; this.dn = {}; this.stick = [0, 0]; this.touch = new Map();
    const c = (this.c = app.canvas), locked = () => document.pointerLockElement === c;
    addEventListener('keydown', (e) => {
      if (!this.on || e.target.matches?.('input')) return;
      const H = app.hud;
      if (e.code === 'Escape') { e.preventDefault(); H.back(); return; }
      if (/^(Space|Arrow|Tab)/.test(e.code) && !H.modal) e.preventDefault(); if (e.repeat) return;
      if (e.code === 'KeyB') { H.toggleBuy(); return; }
      if (e.code === 'Tab' && !H.modal) H.board(true);
      this.k.add(e.code); if (!H.modal) Object.assign(this.hit, KEY[e.code]);
    });
    addEventListener('keyup', (e) => { this.k.delete(e.code); if (this.on && e.code === 'Tab') app.hud.board(false); });
    addEventListener('blur', () => this.clear());
    c.addEventListener('mousedown', (e) => {
      if (!this.on || app.touch || app.hud.modal) return; e.preventDefault(); if (!locked()) { this.lock(); return; }
      if (e.button === 0) { this.hit.attack = 1; this.dn.atk = 1; if (!app.G.me?.alive) app.G.turn(1); } else if (e.button === 2) this.hit.aim = 1;
    });
    addEventListener('mouseup', (e) => { if (e.button === 0 && !app.touch) this.dn.atk = 0; });
    addEventListener('mousemove', (e) => { if (this.on && locked()) app.G.look(clamp(e.movementX, -400, 400) * 0.0015, clamp(e.movementY, -400, 400) * 0.0015); });
    c.addEventListener('wheel', (e) => { if (this.on && Math.abs(e.deltaY) > 1) this.hit.wheel = Math.sign(e.deltaY); }, { passive: true });
    c.addEventListener('contextmenu', (e) => { if (this.on) e.preventDefault(); });
    // หลุดจากการล็อกเมาส์ (กด Esc) = พักเกม
    document.addEventListener('pointerlockchange', () => { if (this.on && !app.touch && !locked() && !app.hud.modal) app.hud.pause(); });
    c.addEventListener('pointerdown', (e) => { if (this.on && e.pointerType !== 'mouse') { if (!app.G.me?.alive) app.G.turn(1); this.drag(c, e); } });
    this.bindDrag(c);
  }
  /** ลากนิ้วหันกล้อง ใช้ได้ทั้งบนจอและบนปุ่มยิง */
  drag(el, e) { this.touch.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); }
  bindDrag(el) {
    el.addEventListener('pointermove', (e) => { const o = this.touch.get(e.pointerId); if (!this.on || !o) return; this.app.G.look((e.clientX - o[0]) * 0.0056, (e.clientY - o[1]) * 0.0048); o[0] = e.clientX; o[1] = e.clientY; });
    for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, (e) => this.touch.delete(e.pointerId));
  }
  lock() { if (this.app.touch) return; try { const c = this.c, p = c.requestPointerLock?.({ unadjustedMovement: true }); p?.catch?.(() => c.requestPointerLock()?.catch?.(() => { })); } catch { } }
  free() { this.clear(); if (document.pointerLockElement) document.exitPointerLock(); }
  clear() { this.k.clear(); this.hit = {}; this.dn = {}; }
  begin() { this.on = true; this.clear(); this.stick = [0, 0]; }
  end() { this.on = false; this.touch.clear(); this.free(); }
  read(dt) {
    const k = this.k, h = this.hit, d = this.dn, ax = (a, b) => (k.has(a) ? 1 : 0) - (k.has(b) ? 1 : 0); this.hit = {};
    const o = { x: ax('KeyD', 'KeyA') + ax('ArrowRight', 'ArrowLeft') + this.stick[0], y: ax('KeyW', 'KeyS') + ax('ArrowUp', 'ArrowDown') + this.stick[1], sprint: k.has('ShiftLeft') || k.has('ShiftRight'), crouch: k.has('KeyC') || !!d.crouch, use: k.has('KeyE') || !!d.use, atk: !!d.atk, hit: h };
    const gp = navigator.getGamepads?.()?.find?.((g) => g?.connected); if (gp) this.pad(gp, o, dt);
    if (this.app.hud.modal) Object.assign(o, { atk: false, hit: {}, use: false }); return o;
  }
  pad(gp, o, dt) {
    const mv = dead(gp.axes[0], gp.axes[1], 0.15), lk = dead(gp.axes[2], gp.axes[3], 0.15), was = (this.gp ||= {}), b = (i) => !!gp.buttons[i]?.pressed, e = (i) => { const r = b(i) && !was[i]; was[i] = b(i); return r; }, H = this.app.hud;
    o.x += mv[0]; o.y -= mv[1]; this.app.G.look(lk[0] * Math.abs(lk[0]) * dt * 3.4, lk[1] * Math.abs(lk[1]) * dt * 2.4);
    if (e(0)) o.hit.jump = 1; if (e(2)) { o.hit.reload = 1; o.hit.use = 1; } if (e(3)) o.hit.wheel = 1; if (e(5)) o.hit.slot = 4; if (e(6)) o.hit.aim = 1; if (e(7)) o.hit.attack = 1; if (e(12)) H.toggleBuy(); if (e(9)) H.back();
    o.atk ||= b(7); o.crouch ||= b(1); o.use ||= b(2); o.sprint ||= b(4);
  }
}
