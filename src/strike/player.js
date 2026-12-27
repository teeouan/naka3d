// ปล่อยท่า: ยืมเอฟเฟกต์จากคลัง เดินเวลา แจ้งจังหวะโดน ส่งไฟเข้าฉาก และเล่นเสียงที่สังเคราะห์ไว้ · ไม่แตะ WebGL
import { createAttack as two, catalog as C2 } from './two/index.js';
import { createAttack as three, catalog as C3 } from './three/index.js';
import { makeGrain } from './three/grain.js';
import { synth as s2 } from './two/synth.js';
import { synth as s3 } from './three/synth.js';
const TH = { 'silk-reaver': 'ดาบผ้าแดง', 'choir-rail': 'ลำแสงประสาน', 'paper-tempest': 'นกกระดาษ', 'fault-engine': 'ลูกบาศก์ลาวา', 'thorn-rush': 'แส้หนาม', 'star-manta': 'กระเบนดาว', crownfall: 'มงกุฎถล่ม', 'razor-noon': 'จักรสุริยคราส', slipstitch: 'เข็มเย็บมิติ', 'split-second': 'ผ่าพริบตา', afterbell: 'ระฆังน้ำพุ' };
/** ท่าทั้งหมด { id, name, dur, set, spec } */
export const STRIKES = [...C2.map((s) => ({ id: s.id, name: TH[s.id], dur: 5, set: 2, spec: s })), ...C3.map((s) => ({ id: s.id, name: TH[s.id], dur: s.duration, set: 3, spec: s }))];
export const strikeOf = (id) => STRIKES.find((s) => s.id === id);
export class Strikes {
  constructor({ max = 3, keep = 4 } = {}) { this.max = max; this.keep = keep; this.on = []; this.idle = []; this.pcm = new Map(); }
  /** จังหวะโดนของท่า [{ t, p: [x,y,z] ในท่า, r, kind }] */
  static hits(S, fx) { return S.set === 2 ? S.spec.hits.map((h) => ({ t: h.at, p: [h.x, 0, h.z], r: h.radius, kind: h.kind })) : fx.markers.map((m) => ({ t: m.time, p: m.position.toArray(), r: m.radius, kind: m.kind, wave: m.waveSpeed })); }
  make(id) { const S = strikeOf(id); if (!S) return null; const i = this.idle.findIndex((q) => q.S === S); if (i >= 0) return this.idle.splice(i, 1)[0]; const fx = S.set === 2 ? two(id) : three(id, { grain: (this.grain ||= makeGrain()) }); return { S, fx, hits: Strikes.hits(S, fx) }; }
  /** เตรียมไว้ก่อนใช้ การปล่อยครั้งแรกจะไม่สะดุด */
  warm(id) { if (!this.idle.some((q) => q.S.id === id) && !this.on.some((q) => q.S.id === id)) { const q = this.make(id); if (q) this.rest(q); } }
  cast(id, p, { yaw = 0, scale = 1, rate = 1, gain = 1, vol = 1, onhit = null, onend = null } = {}) {
    const q = this.make(id); if (!q) return null; while (this.on.length >= this.max) this.stop(this.on[0]); const r = q.fx.root; r.position.set(...p); r.rotation.set(0, yaw, 0); r.scale.setScalar(scale); (q.fx.uni || q.fx.u).uGain.value = gain; Object.assign(q, { t: 0, i: 0, rate, scale, yaw, p: [...p], onhit, onend, vol }); r.updateMatrixWorld(); q.fx.seek(0); this.on.push(q); this.play(q); return q;
  }
  world(q, l) { const c = Math.cos(q.yaw) * q.scale, s = Math.sin(q.yaw) * q.scale; return [q.p[0] + l[0] * c + l[2] * s, q.p[1] + l[1] * q.scale, q.p[2] - l[0] * s + l[2] * c]; }
  update(dt) { for (const q of [...this.on]) { q.t += dt * q.rate; q.fx.seek(Math.min(q.t, q.S.dur)); while (this.on.includes(q) && q.i < q.hits.length && q.hits[q.i].t <= q.t) { const h = q.hits[q.i++]; q.onhit?.({ id: q.S.id, kind: h.kind, p: this.world(q, h.p), r: h.r * q.scale, i: q.i - 1, last: q.i === q.hits.length }); } if (this.on.includes(q) && q.t >= q.S.dur) { this.stop(q, true); q.onend?.(); } } }
  rest(q) { q.fx.root.visible = false; this.idle.push(q); while (this.idle.length > this.keep) this.idle.shift().fx.dispose(); }
  stop(q, end) { const i = this.on.indexOf(q); if (i < 0) return; this.on.splice(i, 1); if (!end && q.src) { const t = this.S.c.currentTime; q.gn.gain.setTargetAtTime(0, t, 0.05); q.src.stop(t + 0.3); } q.src = null; this.rest(q); }
  clear() { for (const q of [...this.on]) this.stop(q); }
  dispose() { this.clear(); for (const q of this.idle) q.fx.dispose(); this.idle = []; this.grain?.dispose(); this.grain = null; this.wk?.terminate(); this.wk = null; }
  roots() { return this.on.map((q) => { q.fx.root.visible = true; return q.fx.root; }); }
  /** ไฟที่สว่างสุดของแต่ละท่า ให้ส่องพื้นและตัวละครในฉากจริง */
  lights(n = 4) { const o = []; for (const q of this.on) { const l = []; if (q.S.set === 2) for (const a of q.fx.lights) l.push([this.world(q, [a.p.x, a.p.y, a.p.z]), a.p.w * q.scale, a.c]); else q.fx.u.uLights.value.forEach((a, i) => l.push([[a.x, a.y, a.z], a.w, q.fx.u.uEnergy.value[i]])); o.push(...l.map(([p, r, c]) => ({ p, r: r * 3.2, c: [c.x * 9, c.y * 9, c.z * 9], k: r > 0 ? c.x + c.y + c.z : 0 })).filter((a) => a.k > 0.02).sort((a, b) => b.k - a.k).slice(0, n)); } return o; }
  // ---------- เสียง: สังเคราะห์ในเธรดแยก เก็บไว้ใช้ซ้ำ ----------
  sound(S) { this.S = S; return this; }
  buffer(S) { let b = this.pcm.get(S.id); if (b) return b; b = new Promise((ok, no) => { const code = `const two=${s2.toString()};const three=${s3.toString()};onmessage=({data:[set,spec,id]})=>{const a=(set===2?two:three)(spec,48000);postMessage([id,a],a.map(c=>c.buffer))}`; if (!this.wk) { const u = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })); this.wk = new Worker(u); URL.revokeObjectURL(u); this.wait = new Map(); this.wk.onmessage = ({ data: [id, a] }) => { this.wait.get(id)?.[0](a); this.wait.delete(id); }; this.wk.onerror = (e) => { e.preventDefault?.(); for (const [, f] of this.wait.values()) f(new Error('เสียงเอฟเฟกต์')); this.wait.clear(); }; } this.wait.set(S.id, [ok, no]); this.wk.postMessage([S.set, JSON.parse(JSON.stringify(S.spec)), S.id]); }).then((a) => { const x = this.S.c.createBuffer(2, a[0].length, 48000); a.forEach((c, i) => x.copyToChannel(c, i)); return x; }); this.pcm.set(S.id, b); b.catch(() => this.pcm.delete(S.id)); return b; }
  async play(q) { const S = this.S, c = S?.c; if (!c || q.vol <= 0 || typeof Worker === 'undefined') return; S.count['strike.' + q.S.id] = (S.count['strike.' + q.S.id] || 0) + 1; const tag = (q.tag = {}); try { const b = await this.buffer(q.S); if (q.tag !== tag || !this.on.includes(q) || c.state !== 'running' || q.t >= q.S.dur - 0.1) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = q.rate; g.gain.value = 0.8 * q.vol; s.connect(g).connect(S.sfx); s.start(0, Math.min(q.t, b.duration)); q.src = s; q.gn = g; } catch { } }
}
