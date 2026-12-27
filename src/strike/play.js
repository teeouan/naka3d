// ฉากลองสกิล: เลือกท่า แตะพื้นเพื่อปล่อย หุ่นเป้าโดนตามจังหวะจริงของท่า · ตัวอย่างการใช้ strike/player.js
import { clamp, norm, sub, mad, cross, add, mTRS, qAxis } from '../engine/math.js';
import { FEEL } from '../game/feel.js';
import { Terrain } from '../engine/terrain.js';
import { h, icon } from '../editor/dom.js';
import { Strikes, STRIKES, strikeOf } from './player.js';
import { StrikeDraw } from './draw.js';
const GY = 1.2, sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, r3 = (v) => Math.round(v * 1000) / 1000;
export function strikeScene() {
  const T = new Terrain(160, 161), E = [], at = (k, x, z, ry = 0, s = 1) => E.push({ k, p: [r3(x), r3(T.height(x, z)), r3(z)], rot: [0, r3(ry), 0], s: [s, s, s] });
  for (let k = 0; k < T.res; k++) for (let i = 0; i < T.res; i++) { const x = i * T.cell - 80, z = k * T.cell - 80, d = Math.hypot(x, z), o = (k * T.res + i) * 4; T.h[k * T.res + i] = GY + sm(17, 40, d) * (2 + Math.sin(x * 0.13) * 1.2 + Math.cos(z * 0.1 + x * 0.05) * 1.4) * sm(76, 52, d) - sm(58, 78, d) * 7; T.paint[o] = 255 * sm(17, 13, d) * 0.9; T.paint[o + 2] = 255 * sm(14.5, 12, d); } T.touch();
  for (let i = 0; i < 14; i++) { const a = (i + 0.5) / 14 * Math.PI * 2; at('pillar', Math.sin(a) * 15.6, Math.cos(a) * 15.6, a * 57.3, 1.25); } for (let i = 0; i < 90; i++) { const q = (n) => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); }, a = q(1) * 6.283, d = 20 + q(2) * 26; at(q(3) < 0.5 ? 'pine_dusk' : q(3) < 0.8 ? 'sakura' : 'pine_a', Math.sin(a) * d, Math.cos(a) * d, q(4) * 360, 1 + q(5) * 0.6); }
  E.push({ k: 'start', p: [0, GY, 9], rot: [0, 180, 0] }); return { naka: 1, name: 'ลานลองสกิล', rules: { mode: 'strike' }, env: { hour: 19.1, clouds: 0.35, fog: 0.9, wind: 0.7, exposure: 1.15, cycle: 0 }, ents: E, terrain: T.save() };
}
/** จุดยืนของหุ่นเป้า รอบกลางลาน */
export const POSTS = [[0, 0], [2.3, 1.1], [-2.2, 1.4], [1.7, -2.1], [-1.9, -1.8], [4.1, -0.9], [-4.2, 0.3]];
export class StrikePlay {
  constructor(app) { Object.assign(this, { app, W: app.W, fx: app.fx, S: app.S, show: true, on: false, cam: { p: [0, 8, 14], dir: [0, -0.4, -1], fov: 0.6 }, tracers: { data: new Float32Array(0), n: 0 }, yaw: 0, pitch: 0.55, zoom: 1, id: STRIKES[0].id, tour: true, rate: 1, shake: 0, foes: [] }); }
  begin() { this.on = true; this.W.setPlay(true); for (const e of this.W.ents) if (e.role === 'start' || e.def.zone) e.hidden = true; this.root = this.W.terrain.height(0, 0); this.K = (this.K0 ||= new Strikes({ max: 3, keep: 3 })).sound(this.S); this.foes = POSTS.map(([x, z]) => ({ x, z, tilt: 0, v: 0, ax: [1, 0, 0], glow: 0, hits: 0 })); this.wait = 0.4; this.tour = true; this.pick(STRIKES[0].id, true); }
  end() { this.on = false; this.W.setPlay(false); this.K.clear(); }
  pick(id, tour = false) { this.id = id; this.tour = tour; this.wait = tour ? 0.5 : 0; if (!tour) this.cast(); this.app.hud.lab?.(); }
  cast(p = [0, this.root + 0.02, 0]) { this.K.clear(); for (const f of this.foes) f.hits = 0; const q = this.K.cast(this.id, p, { rate: this.rate, onhit: (e) => this.hit(e), onend: () => { this.wait = 0.7; } }); this.wait = 1e9; return q; }
  hit(e) { this.shake = Math.max(this.shake, Math.min(0.5, 0.07 * e.r)); for (const f of this.foes) { const dx = f.x - e.p[0], dz = f.z - e.p[2], d = Math.hypot(dx, dz); if (d > e.r + 0.35) continue; f.hits++; f.glow = 1; f.v += 5.5 * (1 - 0.5 * d / e.r); const l = d || 1; f.ax = d > 0.05 ? [dz / l, 0, -dx / l] : [1, 0, 0]; } }
  tap(x, y, w, hh) { const c = this.cam, d = c.dir, r = norm(cross(d, [0, 1, 0])), u = cross(r, d), t = Math.tan(c.fov / 2), v = norm(add(add(d, r.map((q) => q * (x / w * 2 - 1) * t * w / hh)), u.map((q) => q * (1 - y / hh * 2) * t))); if (v[1] > -0.02) return; const k = (this.root - c.p[1]) / v[1], p = mad(c.p, v, k); if (Math.hypot(p[0], p[2]) > 14) return; this.tour = false; this.cast([p[0], this.root + 0.02, p[2]]); this.app.hud.lab?.(); }
  update(dt, inp) {
    if (inp?.drag) { this.yaw -= inp.drag[0] * 0.006; this.pitch = clamp(this.pitch + inp.drag[1] * 0.004, 0.12, 1.35); } if (inp?.zoom) this.zoom = clamp(this.zoom * inp.zoom, 0.5, 1.7); if (inp?.tap) this.tap(...inp.tap);
    this.K.update(dt); this.shake *= Math.exp(-dt * 7); if ((this.wait -= dt) <= 0) { if (this.tour && this.was === this.id) { const i = STRIKES.findIndex((s) => s.id === this.id); this.id = STRIKES[(i + 1) % STRIKES.length].id; this.app.hud.lab?.(); } this.was = this.id; this.cast(); }
    for (const f of this.foes) { f.v += (-60 * f.tilt - 5 * f.v) * dt; f.tilt = clamp(f.tilt + f.v * dt, -0.9, 0.9); f.glow *= Math.exp(-dt * 6); }
    const c = this.cam, tall = Math.max(1, 1.3 * innerHeight / innerWidth), D = 23 * this.zoom * tall, cover = this.app.hud.cover?.() || 0, look = [0, this.root + 2 - D * Math.tan(c.fov / 2) * cover * 0.9, 0], j = (s) => Math.sin(this.app.time * 83 + s * 2.1) * this.shake * 0.3 * FEEL.shake; c.p = [Math.sin(this.yaw) * Math.cos(this.pitch) * D + j(1), look[1] + Math.sin(this.pitch) * D + j(2), Math.cos(this.yaw) * Math.cos(this.pitch) * D]; c.dir = norm(sub(look, c.p));
  }
  draw(ents) { const m = this.W.defs.get('target')?.model; if (!m) return; for (const f of this.foes) { const M = mTRS([f.x, this.root, f.z], qAxis(f.ax, f.tilt), [1, 1, 1]); ents.push({ model: m, M, c: [f.x, this.root + 0.8, f.z], r: 1.4, tint: [1, 1, 1, f.glow * 1.4] }); } }
  extra(sc) { sc.strikes = this.K.roots(); sc.StrikeDraw = StrikeDraw; }
  lights() { return this.K.lights(); }
}
export class StrikeHud {
  constructor(app) {
    this.app = app; const b = (t, f) => h('button.bt', { type: 'button', onclick: f }, t); this.bs = STRIKES.map((s) => { const e = b(s.name, () => app.G.pick(s.id)); e.dataset.k = s.id; return e; }); this.tb = b('เล่นวนทุกท่า', () => app.G.pick(app.G.id, !app.G.tour)); this.sp = b('ความเร็ว 100%', () => { const G = app.G, l = [1, 0.5, 0.25]; G.rate = l[(l.indexOf(G.rate) + 1) % 3]; for (const q of G.K.on) q.rate = G.rate; this.lab(); });
    this.tx = h('span.skt', { role: 'status' }); this.root = h('div', { id: 'sk', hidden: true }, h('button.stx', { type: 'button', 'aria-label': 'กลับไปแก้ฉาก', onclick: () => app.stop() }, icon('left')), (this.bar = h('div.skb', null, h('div.skh', null, this.tx, this.tb, this.sp), h('div.skl', { role: 'group', 'aria-label': 'เลือกสกิล' }, this.bs)))); document.body.insertBefore(this.root, document.getElementById('load'));
  }
  show(on) { this.root.hidden = !on; if (on) this.lab(); } off() { }
  lab() { const G = this.app.G; for (const e of this.bs) e.setAttribute('aria-pressed', e.dataset.k === G.id); this.tb.setAttribute('aria-pressed', !!G.tour); this.sp.textContent = `ความเร็ว ${G.rate * 100}%`; const e = this.bs.find((x) => x.dataset.k === G.id), l = e?.parentNode; if (l && l.scrollWidth > l.clientWidth) l.scrollTo({ left: e.offsetLeft - l.clientWidth / 2 + e.offsetWidth / 2 }); }
  cover() { const r = this.bar.getBoundingClientRect(); return r.height ? clamp((innerHeight - r.top) / innerHeight, 0, 0.5) : 0; }
  tick(G) { const t = `${strikeOf(G.id).name} · แตะพื้นเพื่อปล่อย`; if (t !== this.was) this.tx.textContent = this.was = t; }
}
