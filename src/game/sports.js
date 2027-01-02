// คลังท่ากีฬา 2,145 คลิป จาก Booca All Sports (booca.org, ท่า CC BY 4.0) ย่อด้วย tools/sports.mjs · โหลดทีละกลุ่มเมื่อใช้ · ไม่แตะ WebGL
// รวมท่าเคลื่อนไหว 511 คลิปจาก Ajian Motion (ข้อมูลท่า MIT, รหัสขึ้นต้น aj_) ย่อด้วย tools/ajian.mjs · 380 คลิปมีของประกอบท่า (ไฟล์ .gear) วาดโดย stage.js
// ref = 'lib:s:<รหัส>' เล่นอยู่กับที่ · 'lib:s:<รหัส>.at' คงการเคลื่อนที่และตำแหน่งเดิมไว้ ใช้กับท่าคู่ที่วางสองตัวจุดเดียวกัน
import { rigOf, reader, bakeClip } from '../engine/rig.js';
import { qMul } from '../engine/math.js';
import { readClip, sportModel } from '../engine/sportclip.js';
import { holdClear } from '../moves/hold.js';
import { strideOf } from './gcd.js';
export const SREF = /^lib:s:([a-z0-9_]{1,60})(\.at)?$/, HOME = 'https://booca.org';
export const sportRefs = (o) => [...new Set([...JSON.stringify(o?.ents || []).matchAll(/"lib:s:([a-z0-9_]{1,60})(?:\.at)?"/g)].map((m) => m[1]))];
export class Sports {
  /** get(ชื่อไฟล์) → ArrayBuffer · more = ตัวโหลดของคลังที่สอง (ท่าเคลื่อนไหว) */
  constructor(get, more = null) { this.get = get; this.more = more; this.by = new Map(); this.groups = null; this.buf = new Map(); this.gears = new Map(); this.leg = 0.89; this.src = sportModel(); this.clips = new Map(); }
  /** รายชื่อท่าทั้งหมด โหลดครั้งเดียว */
  index() { return (this.ix ||= Promise.all([this.get, this.more].filter(Boolean).map((g) => g('index.json').then((b) => [g, JSON.parse(new TextDecoder().decode(b))]))).then((packs) => { this.files = []; this.groups = packs.flatMap(([get, d]) => { const base = this.files.length; this.files.push(...d.files.map((f) => [get, f])); if (d.leg) this.leg = d.leg; return d.sports.map((s) => { const name = s.th || s.en; return [name, s.m.map(([k, n, f, file, at, size, role, th, gAt, gSize, dur]) => { const x = { id: k, ref: 'lib:s:' + k, label: (th || n) + (role ? ` (${role})` : ''), find: `${name} ${s.en} ${n} ${th || ''} ${role || ''}`.toLowerCase(), sport: name, loop: !!(f & 1), gear: !!(f & 2), pair: !!(f & 4), file: base + file, at, size, name: n, sec: dur || 0, away: !!(f & 32), prop: gSize ? [gAt, gSize] : null }; this.by.set(k, x); return x; }), d.kind || 'กีฬา']; }); }); return this; }).catch((e) => { this.ix = null; throw e; })); }
  has(id) { const x = this.by.get(id); return !!x && this.buf.get(x.file) instanceof Uint8Array; }
  async need(id) { await this.index(); const x = this.by.get(id); if (!x) throw new Error('ไม่พบท่านี้ในคลังกีฬา'); let b = this.buf.get(x.file); if (!b) this.buf.set(x.file, (b = (([get, f]) => Promise.all([get(f + '.bin'), x.id.startsWith('aj_') ? get(f + '.gear').catch(() => null) : null]))(this.files[x.file]).then(([a, g]) => { const u = new Uint8Array(a); if (g) this.gears.set(x.file, new Uint8Array(g)); this.buf.set(x.file, u); return u; }).catch((e) => { this.buf.delete(x.file); throw e; }))); await b; return x; }
  /** คลิปบนโครงต้นทาง · หันกลับ 180 องศาให้ฝ่ายตรงข้ามเมื่อเล่นเดี่ยว */
  raw(id, at) { const n = id + (at ? '.at' : ''), x = this.by.get(id); if (this.clips.has(n)) return this.clips.get(n); if (!this.has(id)) return null; const c = readClip(this.buf.get(x.file).subarray(x.at, x.at + x.size)), q = c.ch[1]; if (!at && x.pair && 1 - 2 * (q.vals[0] ** 2 + q.vals[1] ** 2) < -0.2) { for (let i = 0; i < q.times.length; i++) q.vals.set(qMul([0, 1, 0, 0], q.vals.subarray(i * 4, i * 4 + 4)), i * 4); const p = c.ch[0].vals; for (let i = 0; i < p.length; i += 3) { p[i] = -p[i]; p[i + 2] = -p[i + 2]; } } this.clips.set(n, c); return c; }
  /** ของประกอบท่าเป็นไบต์ · null = ท่านี้ไม่มีของ · undefined = ยังไม่ได้โหลด */
  props(id) { const x = this.by.get(id); if (!x) return undefined; if (!x.prop) return null; if (!this.has(id)) return undefined; const g = this.gears.get(x.file); return g ? g.subarray(x.prop[0], x.prop[0] + x.prop[1]) : null; }
  /** ท่ากลางทุกเฟรม (30 เฟรมต่อวินาที) ที่ตำแหน่งเดิมของคลิป */
  cans(id) { const c = this.raw(id, true); if (!c) return null; const rd = reader(this.src, c), F = Math.max(2, Math.round(c.dur * 30) + 1), f = (F - 1) / c.dur; return Array.from({ length: F }, (_, i) => { const k = rd(Math.min(c.dur - 1e-4, i / f)); k.g = c.grip; return k; }); }
  /** ท่าสำหรับโครงของ model หรือ null ถ้ายังไม่ได้โหลดหรือไม่ใช่โครงคน */
  clip(model, id, at) {
    const R = rigOf(model), c = R && this.raw(id, at); if (!c) return null; const x = this.by.get(id), rd = reader(this.src, c), F = Math.max(2, Math.round(c.dur * 30) + 1), f = (F - 1) / c.dur, K = Array.from({ length: F }, (_, i) => rd(Math.min(c.dur - 1e-4, i / f))), a = K[0].h, b = K[F - 1].h, far = Math.hypot(b[0] - a[0], b[2] - a[2]) > 0.3;
    for (const k of K) k.g = c.grip; if (!at) for (const [i, k] of K.entries()) { const u = far && x.loop ? i / (F - 1) : 0, dx = far && !x.loop ? k.h[0] : a[0] + (b[0] - a[0]) * u, dz = far && !x.loop ? k.h[2] : a[2] + (b[2] - a[2]) * u; k.h = [k.h[0] - dx, k.h[1], k.h[2] - dz]; for (const s of ['L', 'R']) k.a[s] = [k.a[s][0] - dx, k.a[s][1], k.a[s][2] - dz]; }
    const o = bakeClip(R, at || !x.gear || x.prop ? K : holdClear(R, K, x.loop), f, c.dur); if (!o) return null; o.loop = x.loop; if (!x.gear || x.prop) o.bare = 1; if (x.prop && (at || !far)) o.show = [{ id, f0: 0, a: 0, b: c.dur, y: 0, t: at ? [0, 0] : [-a[0], -a[2]], n: F }]; /* ท่ามือเปล่า: เก็บอาวุธระหว่างเล่น */ if (c.hit > 0) o.hit = Math.min(0.95, c.hit / c.dur); if (x.loop && far && !at) { const v = Math.abs(strideOf(K, f)) * R.leg * (model.scale || 1); if (v > 0.25) o.pace = v; } return o;
  }
}
