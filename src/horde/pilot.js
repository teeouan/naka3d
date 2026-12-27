// บอทเล่นแทนคนในโหมดยิงฝูง ใช้ทดสอบและถ่ายคลิป · หันช้าลงและเล็งพลาดบ้างเหมือนคน
import { wrapAngle, clamp, dist } from '../engine/math.js';
export class HordePilot {
  constructor(G, skill = 1) { this.G = G; this.k = skill; this.side = 1; this.t = 0; }
  think(dt) {
    const G = this.G, a = G.me, I = { x: 0, y: 0, sprint: false, atk: false, hit: {} }; if (!a?.alive || G.phase !== 'play') return I; if ((this.t += dt) > 2.4) { this.t = 0; this.side = -this.side; }
    const p = a.ch.p, eye = [p[0], p[1] + 1.5, p[2]]; let f = null, best = 1e9, close = 0; for (const e of G.foes) { if (!e.alive) continue; const d = dist(e.center(), eye); if (d < 6) close++; const s = d - (e.kind === 'fly' || e.kind === 'spit' ? 5 : 0) + (G.W.phys.ray(eye, e.center().map((v, i) => (v - eye[i]) / d), d - e.r) ? 40 : 0); if (s < best) { best = s; f = e; } }
    const go = (q, k = 1) => { const x = (q[0] - p[0]) * k, z = (q[2] - p[2]) * k, l = Math.hypot(x, z) || 1, c = Math.cos(a.yaw), s = Math.sin(a.yaw); I.x += (x * c - z * s) / l; I.y += (-x * s - z * c) / l; };
    const heart = a.hp < 70 && G.drops.find((d) => dist(d.p, p) < 14); if (!f) { if (heart) go(heart.p); else if (dist(p, G.home.p) > 3) { const n = G.grid.path(p, G.home.p)?.[1]; if (n) go(n); } if (a.ammo[a.id][0] < 12) I.hit.reload = 1; return I; }
    const c = f.center(), w = Math.sin(G.t * 1.9) * 0.3 / this.k, o = G.cam.p, x = c[0] + w - o[0], y = c[1] - o[1], z = c[2] - w - o[2], k = 1 - Math.exp(-dt * 8 * this.k); a.yaw = wrapAngle(a.yaw + wrapAngle(Math.atan2(-x, -z) - a.yaw) * k); a.pitch += (clamp(Math.atan2(y, Math.hypot(x, z)), -1, 0.9) - a.pitch) * k;
    const d = dist(c, eye) - f.r; I.x = this.side * 0.8; if (d < 7) I.y = -1; else if (best > 30) { const n = G.grid.path(p, f.p)?.[1]; I.x = 0; if (n) go(n); } if (heart && d > 4) go(heart.p); I.atk = !!G.aimed || (d < 4 && a.id === 'shotgun'); I.sprint = false;
    const id = d < 8 && !f.big && a.ammo.shotgun[0] + a.ammo.shotgun[1] ? 1 : d > 16 && f.big && a.ammo.sniper[0] + a.ammo.sniper[1] ? 2 : 0; if ((this.sw = (this.sw || 0) - dt) <= 0) { this.sw = 1.6; I.hit.slot = [1, 2, 3][id]; } if ((close >= 3 || f.big) && d > 5 && d < 20) I.hit.nade = 1; if (close >= 3 || a.hp < 40 && close) I.hit.wave = 1; if ((f.mode === 'rush' && d < 7) || (f.mode === 'slam' && d < 4) || G.pools.some((q) => dist(q.p, p) < 2.4)) I.hit.dash = 1; return I;
  }
}
