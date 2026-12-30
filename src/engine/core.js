// ตัวคำนวณกระดูกจาก Rust (rust/core → assets/gpu/core.wasm) · ไม่มีไฟล์นี้หรือเครื่องไม่รองรับ anim.js ก็ใช้ JavaScript เหมือนเดิม
// คลิปอัปเข้าไปเมื่อถูกใช้ซ้ำพอสมควร ท่าที่กำลังแก้ใน editor จึงไม่กินหน่วยความจำ
const WARM = 24, LIMIT = 48 << 20, PATH = { translation: 0, rotation: 1, scale: 2 };
export class Core {
  constructor(x) { this.x = x; this.used = 0; this.keys = new WeakMap(); this.skins = new WeakMap(); this.cap = 0; this.view(); }
  view() { const b = this.x.memory.buffer; if (b !== this.b) { this.b = b; this.f = new Float32Array(b); this.u = new Uint32Array(b); this.i = new Int32Array(b); } }
  /** จองที่ คืนเลขช่อง (ช่องละ 4 ไบต์) */
  take(n) { const p = this.x.take(Math.max(1, n)) >>> 2; this.used += n * 4; this.view(); return p; }
  put(a) { let p = this.keys.get(a); if (p === undefined) { p = this.take(a.length); this.f.set(a, p); this.keys.set(a, p); } return p; }
  skin(S) {
    let k = this.skins.get(S); if (k) return k; const J = S.joints, n = J.length, np = S.pal.length, bind = this.take(n * 10), par = this.take(n), pj = this.take(np), ibm = this.take(np * 16);
    J.forEach((q, i) => { this.f.set(q.t, bind + i * 3); this.f.set(q.r, bind + n * 3 + i * 4); this.f.set(q.s, bind + n * 7 + i * 3); this.i[par + i] = q.parent; }); S.pal.forEach((p, i) => { this.u[pj + i] = p.j; this.f.set(p.ibm, ibm + i * 16); });
    if (n > this.cap || np > this.cap) { this.cap = Math.max(n, np, 96); this.pose = this.take(this.cap * 10); this.world = this.take(this.cap * 16); this.pal = this.take(this.cap * 16); this.root ??= this.take(16); } this.skins.set(S, (k = { n, np, bind, par, pj, ibm, clips: new WeakMap(), masks: new Map() })); return k;
  }
  /** คลิปพร้อมใช้หรือยัง */
  clip(k, c) {
    if (c.core !== undefined) return c.core !== null; if ((c.hot = (c.hot || 0) + 1) < WARM) return false; let q = k.clips.get(c.src);
    if (!q) { if (this.used > LIMIT) { c.core = null; return false; } const L = c.ch, p = this.take(L.length * 6); L.forEach((h, i) => { const t = this.put(h.times), v = this.put(h.vals); this.u.set([h.j, PATH[h.path], h.times.length, t * 4, v * 4, h.step ? 1 : 0], p + i * 6); }); q = { p, n: L.length }; k.clips.set(c.src, q); } c.core = q; return true;
  }
  mask(k, m) { const id = m.join(''); let p = k.masks.get(id); if (p === undefined) { p = this.take(m.length); this.u.set(m, p); k.masks.set(id, p); } return p; }
  sample(k, st, w, mask) { this.x.sample(st.c.core.p * 4, st.c.core.n, this.pose * 4, k.n, k.bind * 4, mask === null ? 0 : mask * 4, st.t, w); }
  solve(k, A) {
    const f = this.f; f.set(A.pose, this.pose); f.set(A.root, this.root); this.x.solve(this.pose * 4, k.n, k.par * 4, this.root * 4, this.world * 4, k.pj * 4, k.ibm * 4, k.np, this.pal * 4);
    A.world.set(f.subarray(this.world, this.world + k.n * 16)); A.pal.set(f.subarray(this.pal, this.pal + k.np * 16));
  }
}
/** ตัวที่ใช้อยู่ · null = JavaScript */
export const CORE = { on: null };
export async function loadCore(url) { try { const r = await fetch(url); if (!r.ok) return false; CORE.on = new Core((await WebAssembly.instantiate(await r.arrayBuffer(), {})).instance.exports); return true; } catch (e) { console.warn('ตัวคำนวณ Rust ใช้ไม่ได้ ใช้ JavaScript แทน: ' + e.message); return false; } }
