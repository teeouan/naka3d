// WebGPU ในหน้าตาของ WebGL2: ตัววาด (render.js) เรียกคำสั่งชุดเดิม แล้วไฟล์นี้แปลเป็น WebGPU
// ทำเฉพาะคำสั่งที่เอนจินใช้ · เชเดอร์แปลจาก GLSL เป็น WGSL ในเครื่องด้วย naga (Rust → WASM, rust/glsl)
// พิกัด: เก็บทุกภาพโดยให้แถวแรกเป็นขอบล่างแบบ GL แล้วกลับหัวครั้งเดียวตอนส่งขึ้นจอ
import { lower } from './glsl450.js';

const ALIGN = 256, CHUNK = 4 << 20;
const SIZE = { float: [4, 4, 1], int: [4, 4, 1], uint: [4, 4, 1], vec2: [8, 8, 2], ivec2: [8, 8, 2], vec3: [16, 12, 3], ivec3: [16, 12, 3], vec4: [16, 16, 4], ivec4: [16, 16, 4], mat3: [16, 48, 9], mat4: [16, 64, 16] };
const KIND = { float: 'FLOAT', vec2: 'FLOAT_VEC2', vec3: 'FLOAT_VEC3', vec4: 'FLOAT_VEC4', mat3: 'FLOAT_MAT3', mat4: 'FLOAT_MAT4', int: 'INT', ivec2: 'INT_VEC2', ivec3: 'INT_VEC3', ivec4: 'INT_VEC4', uint: 'UNSIGNED_INT', sampler2D: 'SAMPLER_2D', sampler2DArray: 'SAMPLER_2D_ARRAY', sampler2DArrayShadow: 'SAMPLER_2D_ARRAY_SHADOW', sampler2DShadow: 'SAMPLER_2D_SHADOW' };

/** ตัวแปลเชเดอร์จาก Rust */
export class Naga {
  constructor(x) { this.x = x; this.e = new TextEncoder(); this.d = new TextDecoder(); }
  static async load(url) { const r = await fetch(url); if (!r.ok) throw new Error('โหลดตัวแปลเชเดอร์ไม่ได้ ' + r.status); return new Naga((await WebAssembly.instantiate(await r.arrayBuffer(), {})).instance.exports); }
  run(src, frag) {
    const x = this.x, b = this.e.encode(src), p = x.take(b.length); new Uint8Array(x.memory.buffer, p, b.length).set(b); const q = x.translate(p, b.length, frag ? 1 : 0); x.give(p, b.length);
    const v = new DataView(x.memory.buffer), ok = v.getUint32(q, true), n = v.getUint32(q + 4, true), s = this.d.decode(new Uint8Array(x.memory.buffer, q + 8, n)); x.give(q, 8 + n); if (!ok) throw new Error(s.slice(0, 900)); return s;
  }
}

/** เปิด WebGPU · คืน null ถ้าเครื่องไม่รองรับ (ยังไม่แตะ canvas จึงถอยไป WebGL2 ได้) */
export async function openGPU(canvas, wasm) {
  if (!navigator.gpu) return null; const ad = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); if (!ad || ad.info?.isFallbackAdapter && !wasm.soft) return null;
  const [dev, naga] = await Promise.all([ad.requestDevice(), Naga.load(wasm.url)]), cx = canvas.getContext('webgpu'); if (!cx) return null; return new GPU(canvas, cx, dev, naga, ad.info || {});
}

let uid = 0;
export class GPU {
  constructor(canvas, cx, dev, naga, info) {
    const C = WebGL2RenderingContext; for (const k of Object.getOwnPropertyNames(C)) if (typeof C[k] === 'number' && /^[A-Z]/.test(k)) this[k] = C[k];
    Object.assign(this, { gpu: true, canvas, cx, dev, q: dev.queue, naga, info, lost: false, errs: 0 }); this.fmt = navigator.gpu.getPreferredCanvasFormat(); cx.configure({ device: dev, format: this.fmt, alphaMode: 'opaque' });
    dev.addEventListener('uncapturederror', (e) => { if (this.errs++ < 12) console.error('WebGPU: ' + e.error.message.slice(0, 700)); this.onbad?.(e.error); }); dev.lost.then((r) => { this.lost = true; console.error('WebGPU หลุด: ' + r.reason + ' ' + r.message); canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true })); });
    this.units = Array.from({ length: 16 }, () => ({ [C.TEXTURE_2D]: null, [C.TEXTURE_2D_ARRAY]: null, s: null })); this.unit = 0; this.arr = null; this.uni = null; this.vao = this.vao0 = this.createVertexArray(); this.cst = Array.from({ length: 16 }, () => new Float32Array([0, 0, 0, 1])); this.cstAt = new Array(16).fill(null);
    this.st = { blend: false, bs: C.ONE, bd: C.ZERO, as: C.ONE, ad: C.ZERO, depth: false, mask: true, func: C.LESS, cull: false, face: C.BACK, off: false, fac: 0, un: 0 }; this.sk = -1; this.vp = [0, 0, 1, 1]; this.dr = [0, 1]; this.cc = [0, 0, 0, 0]; this.px = { al: 4, len: 0, sx: 0, sy: 0, flip: false };
    this.fb = null; this.rfb = null; this.back = { id: 0, color: null, depth: null, isBack: true }; this.enc = null; this.pass = null; this.want = 0; this.serial = 1; this.epoch = 1; this.trash = []; this.chunks = []; this.ci = 0; this.at = 0; this.smp = new Map(); this.groups = new Map(); this.layouts = new Map(); this.shapes = new Map(); this.stat = { pipes: 0, groups: 0, passes: 0, submits: 0, bytes: 0 };
    this.l0 = dev.createBindGroupLayout({ entries: [0, 1].map((binding) => ({ binding, visibility: 3, buffer: { type: 'uniform', hasDynamicOffset: true } })) }); this.dummy = new Map();
  }
  // ---------- ที่เก็บข้อมูลชั่วคราวของเฟรม: รวมทุกอย่างแล้วส่งครั้งเดียว ----------
  alloc(n, al) {
    let o = Math.ceil(this.at / al) * al, c = this.chunks[this.ci]; if (!c || o + n > c.size) { if (c) { c.used = this.at; this.ci++; } while (this.chunks[this.ci] && this.chunks[this.ci].size < n) this.ci++; c = this.chunks[this.ci]; if (!c) { const size = Math.max(CHUNK, Math.ceil(n / CHUNK) * CHUNK); c = { size, cpu: new Uint8Array(size), sent: 0, used: 0, id: ++uid, b: this.dev.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.UNIFORM | GPUBufferUsage.VERTEX }) }; this.chunks[this.ci] = c; } this.at = 0; o = 0; }
    this.at = o + n; c.used = this.at; return { c, o };
  }
  push(a, al = 4, n = a.byteLength) { const r = this.alloc(Math.ceil(n / 4) * 4, al); r.c.cpu.set(new Uint8Array(a.buffer, a.byteOffset, n), r.o); return r; }
  submit() {
    this.endPass(); for (const c of this.chunks) if (c.used > c.sent) { this.q.writeBuffer(c.b, c.sent, c.cpu, c.sent, c.used - c.sent); this.stat.bytes += c.used - c.sent; c.sent = c.used; }
    if (this.enc) { this.q.submit([this.enc.finish()]); this.enc = null; this.serial++; this.stat.submits++; } if (this.trash.length) { for (const x of this.trash) x.destroy(); this.trash.length = 0; }
  }
  E() { return (this.enc ||= this.dev.createCommandEncoder()); }
  endPass() { if (this.pass) { this.pass.end(); this.pass = null; } else if (this.want) this.open(0); if (this.pass) { this.pass.end(); this.pass = null; } }
  /** จบเฟรม: กลับหัวขึ้นจอแล้วส่งงาน */
  present() {
    this.endPass(); const b = this.back.color; if (b) { const p = this.E().beginRenderPass({ colorAttachments: [{ view: this.cx.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' }] }); this.blit(p, b, this.fmt, true); p.end(); }
    this.submit(); for (const c of this.chunks) c.sent = c.used = 0; this.ci = 0; this.at = 0; this.epoch++; this.cstAt.fill(null);
  }
  blit(p, t, format, flip) {
    const k = format + flip; let o = (this.blits ||= new Map()).get(k); if (!o) { const m = this.dev.createShaderModule({ code: `struct V{@builtin(position) p:vec4f,@location(0) u:vec2f}; @group(0) @binding(0) var t:texture_2d<f32>; @group(0) @binding(1) var s:sampler;
@vertex fn v(@builtin(vertex_index) i:u32)->V{ let c=vec2f(f32((i<<1u)&2u),f32(i&2u)); var o:V; o.p=vec4f(c*2.-1.,0.,1.); o.u=vec2f(c.x,${flip ? 'c.y' : '1.-c.y'}); return o; } @fragment fn f(v:V)->@location(0) vec4f{ return textureSampleLevel(t,s,v.u,0.); }` }); o = this.dev.createRenderPipeline({ layout: 'auto', vertex: { module: m }, fragment: { module: m, targets: [{ format }] } }); this.blits.set(k, o); this.lin ||= this.dev.createSampler({ minFilter: 'linear', magFilter: 'linear' }); }
    p.setPipeline(o); p.setBindGroup(0, this.dev.createBindGroup({ layout: o.getBindGroupLayout(0), entries: [{ binding: 0, resource: t.g ? t.g.createView() : t }, { binding: 1, resource: this.lin }] })); p.draw(3);
  }
  // ---------- บัฟเฟอร์ ----------
  createBuffer() { return { id: ++uid, b: null, size: 0, shift: 0, r: null, used: 0 }; }
  deleteBuffer(b) { if (b?.b) { this.trash.push(b.b); b.b = null; } }
  bindBuffer(t, b) { if (t === this.ARRAY_BUFFER) this.arr = b; else if (t === this.UNIFORM_BUFFER) this.uni = b; else if (this.vao.ix !== b) this.vao.ix = b; }
  bindBufferBase(t, i, b) { this.uni = this.frame = b; }
  of(t) { return t === this.ARRAY_BUFFER ? this.arr : t === this.UNIFORM_BUFFER ? this.uni : this.vao.ix; }
  bufferData(t, a, mode) {
    const b = this.of(t); if (t === this.UNIFORM_BUFFER) { b.cpu = new Uint8Array(typeof a === 'number' ? a : a.byteLength); b.epoch = 0; return; } b.stream = mode === this.STREAM_DRAW; if (b.stream) { if (typeof a !== 'number') b.r = this.push(a); return; }
    const n = typeof a === 'number' ? a : a.byteLength, size = Math.max(4, Math.ceil(n / 4) * 4); if (b.b) this.trash.push(b.b); b.b = this.dev.createBuffer({ size, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST, mappedAtCreation: typeof a !== 'number' }); b.size = size; b.gen = ++uid; if (typeof a !== 'number') { new Uint8Array(b.b.getMappedRange()).set(new Uint8Array(a.buffer, a.byteOffset, n)); b.b.unmap(); }
  }
  bufferSubData(t, o, a, so = 0, len = 0) {
    const b = this.of(t), n = (len || a.length - so) * a.BYTES_PER_ELEMENT, v = new Uint8Array(a.buffer, a.byteOffset + so * a.BYTES_PER_ELEMENT, n); if (t === this.UNIFORM_BUFFER) { b.cpu.set(v, o); b.epoch = 0; return; } if (b.stream) { b.r = this.push(v); return; }
    if (b.used === this.serial && this.enc) this.submit(); const m = n & ~3; if (m) this.q.writeBuffer(b.b, o, v, 0, m); if (n > m) { const e = new Uint8Array(4); e.set(v.subarray(m)); this.q.writeBuffer(b.b, o + m, e); }
  }
  /** เลื่อนจุดเริ่มของข้อมูลต่อชิ้น แทนการตั้ง vertexAttribPointer ใหม่ทุกครั้งที่วาด */
  shift(b, o) { b.shift = o; }
  createVertexArray() { return { id: ++uid, a: [], ix: null, shape: null }; }
  bindVertexArray(v) { this.vao = v || this.vao0; }
  deleteVertexArray(v) { if (this.vao === v) this.vao = this.vao0; }
  attr(l) { this.vao.shape = null; return (this.vao.a[l] ||= { on: false, div: 0, n: 4, t: this.FLOAT, st: 0, o: 0, b: null, int: false }); }
  enableVertexAttribArray(l) { this.attr(l).on = true; }
  vertexAttribDivisor(l, d) { this.attr(l).div = d; }
  vertexAttribPointer(l, n, t, norm, st, o) { Object.assign(this.attr(l), { n, t, st, o, b: this.arr, int: false }); }
  vertexAttribIPointer(l, n, t, st, o) { Object.assign(this.attr(l), { n, t, st, o, b: this.arr, int: true }); }
  vertexAttrib4f(l, ...v) { const c = this.cst[l]; if (c.some((x, i) => x !== v[i])) { c.set(v); this.cstAt[l] = null; } }
  /** จัดแอตทริบิวต์ที่ใช้บัฟเฟอร์เดียวกันไว้ช่องเดียว (มือถือมีแค่ 8 ช่อง) */
  shape(v, p) {
    const m = (v.shape ||= new Map()); let s = m.get(p.id); if (s) return s; const G = []; for (const { loc, n } of p.slots) { const a = v.a[loc]; if (!a?.on) { G.push({ cst: loc, st: 0, div: 0, at: [{ shaderLocation: loc, offset: 0, format: 'float32x' + n }] }); continue; }
      const w = a.t === this.UNSIGNED_SHORT ? 2 : 4, st = a.st || a.n * w, f = a.int ? 'uint16x' + a.n : 'float32' + (a.n > 1 ? 'x' + a.n : ''); let g = G.find((q) => q.b === a.b && q.st === st && q.div === a.div && Math.floor(a.o / st) === q.k); if (!g) G.push((g = { b: a.b, st, div: a.div, k: Math.floor(a.o / st), at: [] })); g.at.push({ shaderLocation: loc, offset: a.o - g.k * st, format: f }); }
    const buffers = G.map((g) => ({ arrayStride: g.st, stepMode: g.div ? 'instance' : 'vertex', attributes: g.at })), key = JSON.stringify(buffers); let q = this.shapes.get(key); if (!q) this.shapes.set(key, (q = { id: this.shapes.size, buffers })); s = { G, q }; m.set(p.id, s); return s;
  }
  // ---------- ภาพ ----------
  createTexture() { return { id: ++uid, g: null, w: 0, h: 0, f: '', min: this.LINEAR_MIPMAP_LINEAR, mag: this.LINEAR, wrap: 'repeat', an: 1, cmp: false, lv: 1, used: 0, sk: null }; }
  deleteTexture(t) { if (t?.g) { this.trash.push(t.g); t.g = null; } for (const u of this.units) for (const k of [this.TEXTURE_2D, this.TEXTURE_2D_ARRAY]) if (u[k] === t) u[k] = null; }
  activeTexture(u) { this.unit = u - this.TEXTURE0; }
  bindTexture(k, t) { this.units[this.unit][k] = t; }
  format(i) { return { [this.RGBA8]: 'rgba8unorm', [this.SRGB8_ALPHA8]: 'rgba8unorm-srgb', [this.RGBA16F]: 'rgba16float', [this.RGBA32F]: 'rgba32float', [this.R32F]: 'r32float', [this.R8]: 'r8unorm', [this.RG8]: 'rg8unorm', [this.DEPTH_COMPONENT24]: 'depth24plus' }[i] || (() => { throw new Error('ชนิดภาพ ' + i); })(); }
  make(t, w, h, f, lv = 1, layers = 1, samples = 1) {
    if (t.g) this.trash.push(t.g); const U = GPUTextureUsage, d = f.startsWith('depth'); t.g = this.dev.createTexture({ size: [w, h, layers], format: f, mipLevelCount: lv, sampleCount: samples, usage: samples > 1 ? U.RENDER_ATTACHMENT | U.TEXTURE_BINDING : d ? U.RENDER_ATTACHMENT | U.TEXTURE_BINDING : U.RENDER_ATTACHMENT | U.TEXTURE_BINDING | U.COPY_DST | U.COPY_SRC });
    Object.assign(t, { w, h, f, lv, layers, gen: ++uid, view: null, filt: !d && !f.endsWith('32float') }); t.view = t.g.createView(layers > 1 ? { dimension: '2d-array' } : {}); t.rv = lv > 1 ? t.g.createView({ baseMipLevel: 0, mipLevelCount: 1 }) : t.view; return t;
  }
  texImage2D(k, lv, int, w, h, bd, fmt, type, data) {
    const t = this.units[this.unit][k]; if (data === undefined) { const src = bd; /* แบบสั้น: (k, lv, int, fmt, type, ภาพ) */ const f = this.format(int); if (!t.g || t.w !== src.width || t.h !== src.height || t.f !== f) this.make(t, src.width, src.height, f); else if (t.used === this.serial && this.enc) this.submit(); this.q.copyExternalImageToTexture({ source: src, flipY: false }, { texture: t.g, premultipliedAlpha: false }, [src.width, src.height]); return; }
    this.make(t, w, h, this.format(int)); if (data) this.write(t, 0, 0, w, h, data);
  }
  texStorage3D(k, lv, int, w, h, n) { this.make(this.units[this.unit][k], w, h, this.format(int), 1, n); }
  texSubImage2D(k, lv, x, y, w, h, fmt, type, data) { this.write(this.units[this.unit][k], x, y, w, h, data); }
  write(t, x, y, w, h, a) { if (t.used === this.serial && this.enc) this.submit(); const bpp = { r8unorm: 1, rg8unorm: 2, rgba32float: 16, rgba16float: 8 }[t.f] || 4, row = (this.px.len || w) * bpp; this.q.writeTexture({ texture: t.g, origin: [x, y] }, a.buffer, { offset: a.byteOffset + this.px.sy * row + this.px.sx * bpp, bytesPerRow: row, rowsPerImage: h }, [w, h]); }
  texParameteri(k, n, v) { const t = this.units[this.unit][k]; t.sk = null; if (n === this.TEXTURE_MIN_FILTER) t.min = v; else if (n === this.TEXTURE_MAG_FILTER) t.mag = v; else if (n === this.TEXTURE_WRAP_S || n === this.TEXTURE_WRAP_T) t.wrap = v === this.REPEAT ? 'repeat' : 'clamp-to-edge'; else if (n === this.TEXTURE_COMPARE_MODE) t.cmp = v === this.COMPARE_REF_TO_TEXTURE; }
  texParameterf(k, n, v) { const t = this.units[this.unit][k]; t.an = v; t.sk = null; }
  pixelStorei(k, v) { const p = this.px; if (k === this.UNPACK_ROW_LENGTH) p.len = v; else if (k === this.UNPACK_SKIP_PIXELS) p.sx = v; else if (k === this.UNPACK_SKIP_ROWS) p.sy = v; }
  generateMipmap(k) {
    const t = this.units[this.unit][k], n = 1 + Math.floor(Math.log2(Math.max(t.w, t.h))); this.endPass(); const E = this.E(); if (t.lv !== n) { const old = t.g; t.g = null; this.make(t, t.w, t.h, t.f, n); E.copyTextureToTexture({ texture: old }, { texture: t.g }, [t.w, t.h]); this.trash.push(old); }
    for (let i = 1; i < n; i++) { const p = E.beginRenderPass({ colorAttachments: [{ view: t.g.createView({ baseMipLevel: i, mipLevelCount: 1 }), loadOp: 'clear', storeOp: 'store' }] }); this.blit(p, t.g.createView({ baseMipLevel: i - 1, mipLevelCount: 1 }), t.f, false); p.end(); } t.used = this.serial;
  }
  createSampler() { return { id: ++uid, min: this.NEAREST, mag: this.NEAREST, wrap: 'clamp-to-edge', an: 1, cmp: false, sk: null }; }
  samplerParameteri() { } // ใช้ที่เดียว: ตัวอ่านค่าดิบของแผนที่เงา ค่าเริ่มด้านบนตรงแล้ว
  bindSampler(u, s) { this.units[u].s = s; }
  sampler(t, cmp, filt) {
    if (!cmp && filt && t.sk) return t.sk; const mip = t.min !== this.LINEAR && t.min !== this.NEAREST, lin = filt || cmp, mi = lin && (t.min === this.LINEAR || t.min === this.LINEAR_MIPMAP_LINEAR), ma = lin && t.mag === this.LINEAR, an = filt && !cmp && mip && mi && ma ? t.an : 1, k = [mip, mi, ma, an, t.wrap, cmp].join(); let s = this.smp.get(k);
    if (!s) { const f = (b) => (b ? 'linear' : 'nearest'); s = this.dev.createSampler({ minFilter: f(mi), magFilter: f(ma), mipmapFilter: f(mip && mi), lodMaxClamp: mip ? 32 : 0, maxAnisotropy: an, addressModeU: t.wrap, addressModeV: t.wrap, ...(cmp && { compare: 'less-equal' }) }); s.nk = this.smp.size; this.smp.set(k, s); } if (!cmp && filt) t.sk = s; return s;
  }
  // ---------- เป้าวาด ----------
  createFramebuffer() { return { id: ++uid, color: null, depth: null, layer: 0 }; }
  deleteFramebuffer(f) { if (this.fb === f) this.bindFramebuffer(this.FRAMEBUFFER, null); }
  createRenderbuffer() { return this.createTexture(); }
  bindRenderbuffer(k, r) { this.rb = r; }
  deleteRenderbuffer(r) { if (r.g) { this.trash.push(r.g); r.g = null; } }
  renderbufferStorageMultisample(k, n, int, w, h) { this.make(this.rb, w, h, this.format(int), 1, 1, n); this.rb.ms = n; }
  framebufferRenderbuffer(k, at, rk, r) { this.framebufferTexture2D(k, at, 0, r); this.fb.ms = r.ms; }
  framebufferTexture2D(k, at, tk, t) { if (at === this.DEPTH_ATTACHMENT) this.fb.depth = t; else this.fb.color = t; }
  framebufferTextureLayer(k, at, t, lv, i) { this.fb.depth = t; this.fb.layer = i; }
  checkFramebufferStatus() { return this.FRAMEBUFFER_COMPLETE; }
  drawBuffers() { }
  bindFramebuffer(k, f) { if (k === this.READ_FRAMEBUFFER) { this.rfb = f; return; } if (f === this.fb) return; this.endPass(); this.fb = f; }
  viewport(x, y, w, h) { const v = this.vp; if (v[0] === x && v[1] === y && v[2] === w && v[3] === h) return; this.vp = [x, y, w, h]; this.vpD = true; }
  depthRange(a, b) { this.dr = [a, b]; this.vpD = true; }
  clearColor(...c) { this.cc = c; }
  clear(m) { this.endPass(); this.want = m; }
  /** บอกล่วงหน้าว่าภาพลบรอยหยักของ ms จะรวมลงภาพไหน รวมในรอบวาดเดียวกัน ไม่ต้องอ่านซ้ำ */
  resolveTo(ms, f) { ms.to = f; }
  open(fast) {
    const f = this.fb || this.back; if (f.isBack && (!f.color || f.color.w !== this.canvas.width || f.color.h !== this.canvas.height)) f.color = this.make(f.color || this.createTexture(), this.canvas.width, this.canvas.height, 'rgba8unorm'); const w = this.want; this.want = 0; const c = f.color, d = f.depth, cl = w & this.COLOR_BUFFER_BIT, dc = w & this.DEPTH_BUFFER_BIT;
    if (c) c.used = this.serial; if (d) d.used = this.serial; const E = this.E(); this.stat.passes++; if (c) c.used = this.serial; if (d) d.used = this.serial;
    this.pass = E.beginRenderPass({ colorAttachments: c ? [{ view: c.rv, loadOp: cl || dc || fast ? 'clear' : 'load', clearValue: cl ? this.cc : [0, 0, 0, 0], storeOp: f.to && this.thin ? 'discard' : 'store', ...(f.to && { resolveTarget: f.to.color.view }) }] : [], ...(d && { depthStencilAttachment: { view: d.layers > 1 ? (d.lay ||= []).gen === d.gen && d.lay[f.layer] || (d.lay.gen !== d.gen && ((d.lay = []).gen = d.gen), d.lay[f.layer] = d.g.createView({ dimension: '2d', baseArrayLayer: f.layer, arrayLayerCount: 1 })) : d.view, depthLoadOp: dc ? 'clear' : 'load', depthClearValue: 1, depthStoreOp: 'store' } }) });
    f.sig ||= `${c?.f || ''}/${d?.f || ''}/${f.ms || 1}`; this.sig = f.sig; this.sw = (c || d).w; this.sh = (c || d).h; this.vpD = true; this.pp = this.pg = this.pi = null; this.po = -1; this.pq = -1; this.pv = []; this.pc = null;
  }
  blitFramebuffer(a, b, w, h) {
    // สีรวมไปแล้วในรอบวาด เหลือความลึก: WebGPU ไม่รวมให้ จึงหยิบจุดย่อยแรกของแต่ละจุดภาพ
    const s = this.rfb, d = this.fb; this.endPass(); if (!this.dres) { const m = this.dev.createShaderModule({ code: `@group(0) @binding(0) var t:texture_depth_multisampled_2d; @vertex fn v(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{ return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.); } @fragment fn f(@builtin(position) p:vec4f)->@builtin(frag_depth) f32{ return textureLoad(t,vec2i(p.xy),0); }` }); this.dres = this.dev.createRenderPipeline({ layout: 'auto', vertex: { module: m }, fragment: { module: m, targets: [] }, depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'always' } }); }
    const p = this.E().beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: d.depth.view, depthLoadOp: 'clear', depthClearValue: 1, depthStoreOp: 'store' } }); p.setPipeline(this.dres); p.setBindGroup(0, this.dev.createBindGroup({ layout: this.dres.getBindGroupLayout(0), entries: [{ binding: 0, resource: s.depth.view }] })); p.draw(3); p.end(); d.depth.used = this.serial;
  }
  invalidateFramebuffer() { }
  /** อ่านภาพกลับแบบไม่รอ ผลส่งให้ cb ทีหลัง แถวแรก = ขอบล่างเหมือน GL */
  readLater(w, h, cb) {
    this.endPass(); const t = (this.fb || this.back).color, row = Math.ceil(w * 4 / 256) * 256, b = this.dev.createBuffer({ size: row * h, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }); this.E().copyTextureToBuffer({ texture: t.g }, { buffer: b, bytesPerRow: row }, [w, h]); this.submit();
    return b.mapAsync(GPUMapMode.READ).then(() => { const s = new Uint8Array(b.getMappedRange()), o = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) o.set(s.subarray(y * row, y * row + w * 4), y * w * 4); b.destroy(); cb(o); }, () => { });
  }
  // ---------- สถานะ ----------
  flag(k, v) { const s = this.st, n = { [this.BLEND]: 'blend', [this.DEPTH_TEST]: 'depth', [this.CULL_FACE]: 'cull', [this.POLYGON_OFFSET_FILL]: 'off' }[k]; if (n && s[n] !== v) { s[n] = v; this.sk = -1; } }
  enable(k) { this.flag(k, true); }
  disable(k) { this.flag(k, false); }
  set1(k, v) { if (this.st[k] !== v) { this.st[k] = v; this.sk = -1; } }
  depthMask(v) { this.set1('mask', v); }
  depthFunc(v) { this.set1('func', v); }
  cullFace(v) { this.set1('face', v); }
  polygonOffset(a, b) { this.set1('fac', a); this.set1('un', b); }
  blendFunc(a, b) { this.blendFuncSeparate(a, b, a, b); }
  blendFuncSeparate(a, b, c, d) { this.set1('bs', a); this.set1('bd', b); this.set1('as', c); this.set1('ad', d); }
  key() { if (this.sk !== -1) return this.sk; const s = this.st, B = s.blend ? [s.bs, s.bd, s.as, s.ad].join() : '', D = s.depth ? s.func + (s.mask ? 'w' : '') : '-', k = `${B}|${D}|${s.cull ? s.face : 0}|${s.off ? s.fac + ',' + s.un : 0}`; return (this.sk = k); }
  // ---------- โปรแกรม ----------
  createShader(t) { return { t, src: '' }; }
  shaderSource(h, s) { h.src = s; }
  compileShader() { }
  getShaderParameter() { return true; }
  getShaderInfoLog() { return ''; }
  createProgram() { return { id: ++uid, sh: [], err: '' }; }
  attachShader(p, h) { p.sh.push(h); }
  deleteProgram(p) { p.pipes?.clear(); }
  linkProgram(p) {
    try {
      const v = p.sh.find((h) => h.t === this.VERTEX_SHADER).src, f = p.sh.find((h) => h.t === this.FRAGMENT_SHADER).src, L = lower([v, f]); const mod = (s, k) => this.dev.createShaderModule({ code: 'diagnostic(off,derivative_uniformity);\n' + this.naga.run(s, k) }); p.vm = mod(L.vert, false); p.fm = mod(L.frag, true); p.tex = L.tex.map((x) => ({ ...x, unit: 0, cmp: x.t.endsWith('Shadow'), arr: x.t.includes('Array') })); p.pipes = new Map(); p.frame = L.frame;
      let o = 0; p.u = L.u.map((x) => { const [al, sz, n] = SIZE[x.t] || (() => { throw new Error('uniform ' + x.t + ' ' + x.n); })(), a = x.a ? 16 : al, st = x.a ? (x.t === 'mat4' ? 64 : 16) : sz; o = Math.ceil(o / a) * a; const r = { p, n: x.n, t: x.t, a: x.a || 1, arr: !!x.a, o: o / 4, st: st / 4, c: n }; o += x.a ? st * x.a : sz; return r; }); p.size = Math.max(16, Math.ceil(o / 16) * 16); p.f = new Float32Array(p.size / 4); p.i = new Int32Array(p.f.buffer); p.epoch = 0; p.off = 0;
      p.slots = L.attrs.flatMap((a) => { const m = /^mat(\d)$/.exec(a.t); return m ? Array.from({ length: +m[1] }, (_, i) => ({ n: +m[1], loc: a.loc + i })) : [{ n: +(/\d/.exec(a.t)?.[0] || 1), loc: a.loc }]; }); p.at = L.attrs; p.nout = L.outs.length;
    } catch (e) { p.err = e.message; }
  }
  getProgramParameter(p, k) { return k === this.LINK_STATUS ? !p.err : k === this.ACTIVE_UNIFORMS ? p.u.length + p.tex.length : k === this.ACTIVE_ATTRIBUTES ? p.at.length : 0; }
  getProgramInfoLog(p) { return p.err; }
  isContextLost() { return this.lost; }
  getActiveUniform(p, i) { const x = p.u[i] || p.tex[i - p.u.length]; return { name: x.arr && x.st ? x.n + '[0]' : x.n, type: this[KIND[x.t]], size: x.a || 1 }; }
  getUniformLocation(p, n) { const k = n.replace(/\[0\]$/, ''); return p.u.find((x) => x.n === k) || p.tex.find((x) => x.n === k) || null; }
  getActiveAttrib(p, i) { return { name: p.at[i].n }; }
  getAttribLocation(p, n) { return p.at.find((a) => a.n === n)?.loc ?? -1; }
  getUniformBlockIndex(p) { return p.frame ? 0 : this.INVALID_INDEX; }
  uniformBlockBinding() { }
  useProgram(p) { this.p = p; }
  uniform1i(l, v) { if (!l) return; if (l.unit !== undefined) { l.unit = v; return; } if (l.t === 'float') { this.uniform1f(l, v); return; } if (l.p.i[l.o] !== v) { l.p.i[l.o] = v; l.p.epoch = 0; } }
  uniform1f(l, x) { if (!l) return; const f = l.p.f, o = l.o; if (f[o] !== x) { f[o] = x; l.p.epoch = 0; } }
  uniform2f(l, x, y) { if (!l) return; const f = l.p.f, o = l.o; if (f[o] !== x || f[o + 1] !== y) { f[o] = x; f[o + 1] = y; l.p.epoch = 0; } }
  uniform3f(l, x, y, z) { if (!l) return; const f = l.p.f, o = l.o; f[o] = x; f[o + 1] = y; f[o + 2] = z; l.p.epoch = 0; }
  uniform4f(l, x, y, z, w) { if (!l) return; const f = l.p.f, o = l.o; f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = w; l.p.epoch = 0; }
  many(l, v, n, so = 0, len = 0) { if (!l) return; const f = l.p.f, c = Math.min(l.a, Math.floor((len || v.length - so) / n)); let ch = false; for (let i = 0; i < c; i++) for (let k = 0; k < n; k++) { const o = l.o + i * l.st + k, x = Math.fround(v[so + i * n + k]); if (f[o] !== x) { f[o] = x; ch = true; } } if (ch) l.p.epoch = 0; }
  uniform1fv(l, v, so, n) { this.many(l, v, 1, so, n); }
  uniform2fv(l, v, so, n) { this.many(l, v, 2, so, n); }
  uniform3fv(l, v, so, n) { this.many(l, v, 3, so, n); }
  uniform4fv(l, v, so, n) { this.many(l, v, 4, so, n); }
  uniformMatrix4fv(l, tr, v, so, n) { this.many(l, v, 16, so, n); }
  uniformMatrix3fv(l, tr, v, so = 0) { if (!l) return; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) l.p.f[l.o + c * 4 + r] = v[so + c * 3 + r]; l.p.epoch = 0; }
  // ---------- วาด ----------
  layout(p, bits) {
    const e = []; p.tex.forEach((x, i) => { const u = bits[i] === '1'; e.push({ binding: i * 2, visibility: 3, texture: { sampleType: x.cmp ? 'depth' : u ? 'float' : 'unfilterable-float', viewDimension: x.arr ? '2d-array' : '2d' } }, { binding: i * 2 + 1, visibility: 3, sampler: { type: x.cmp ? 'comparison' : u ? 'filtering' : 'non-filtering' } }); }); const k = JSON.stringify(e); let l = this.layouts.get(k);
    if (!l) { const g = this.dev.createBindGroupLayout({ entries: e }); this.layouts.set(k, (l = { id: this.layouts.size, g, pl: this.dev.createPipelineLayout({ bindGroupLayouts: [this.l0, g] }) })); } return l;
  }
  pipeline(p, sh, bits, topo) {
    const s = this.st, C = this, F = { [C.ZERO]: 'zero', [C.ONE]: 'one', [C.SRC_ALPHA]: 'src-alpha', [C.ONE_MINUS_SRC_ALPHA]: 'one-minus-src-alpha', [C.SRC_COLOR]: 'src', [C.ONE_MINUS_SRC_COLOR]: 'one-minus-src', [C.DST_COLOR]: 'dst', [C.ONE_MINUS_DST_COLOR]: 'one-minus-dst', [C.DST_ALPHA]: 'dst-alpha', [C.ONE_MINUS_DST_ALPHA]: 'one-minus-dst-alpha' }, [cf, df, ms] = this.sig.split('/'), strip = topo === C.TRIANGLE_STRIP; this.stat.pipes++;
    return this.dev.createRenderPipeline({ layout: this.layout(p, bits).pl, vertex: { module: p.vm, entryPoint: 'main', buffers: sh.q.buffers }, primitive: { topology: strip ? 'triangle-strip' : 'triangle-list', frontFace: 'cw', cullMode: s.cull ? (s.face === C.FRONT ? 'front' : 'back') : 'none' }, multisample: { count: +ms },
      fragment: { module: p.fm, entryPoint: 'main', targets: cf ? [{ format: cf, writeMask: p.nout ? 15 : 0, ...(s.blend && { blend: { color: { srcFactor: F[s.bs], dstFactor: F[s.bd] }, alpha: { srcFactor: F[s.as], dstFactor: F[s.ad] } } }) }] : [] }, ...(df && { depthStencil: { format: df, depthWriteEnabled: s.depth && s.mask, depthCompare: s.depth ? { [C.LEQUAL]: 'less-equal', [C.LESS]: 'less', [C.ALWAYS]: 'always', [C.EQUAL]: 'equal' }[s.func] : 'always', ...(s.off && { depthBias: Math.round(s.un), depthBiasSlopeScale: s.fac }) } }) });
  }
  blank(x) { const k = x.arr + '' + x.cmp; let t = this.dummy.get(k); if (!t) { t = this.make(this.createTexture(), 1, 1, x.cmp ? 'depth24plus' : 'rgba8unorm', 1, x.arr ? 2 : 1); this.dummy.set(k, t); } return t; }
  ready(topo, full) {
    const p = this.p, v = this.vao; if (!this.pass) this.open(full && !this.st.blend); const P = this.pass, sh = this.shape(v, p);
    let bits = '', gk = ''; const T = p.tex, B = (this.tb ||= []); for (let i = 0; i < T.length; i++) { const x = T[i], u = this.units[x.unit]; let t = u[x.arr ? this.TEXTURE_2D_ARRAY : this.TEXTURE_2D]; if (!t?.g || (x.arr && t.layers < 2)) t = this.blank(x); const f = !x.raw && t.filt, s = this.sampler(u.s || t, x.cmp, f && !u.s); t.used = this.serial; bits += f && !u.s ? '1' : '0'; gk += t.gen + '.' + s.nk + ','; B[i * 2] = t; B[i * 2 + 1] = s; }
    const pk = sh.q.id + '~' + this.sig + '~' + this.key() + '~' + topo + '~' + bits; let pl = p.pipes.get(pk); if (!pl) p.pipes.set(pk, (pl = this.pipeline(p, sh, bits, topo))); if (this.pp !== pl) { P.setPipeline(pl); this.pp = pl; }
    // บล็อกค่าคงที่: ตัดชิ้นใหม่เฉพาะเมื่อค่าเปลี่ยน
    const fr = this.frame; if (fr.epoch !== this.epoch) { fr.r = this.push(fr.cpu, ALIGN); fr.epoch = this.epoch; } if (p.epoch !== this.epoch || p.r.c !== fr.r.c) { if (p.epoch !== this.epoch || fr.r.c.id > p.r.c.id) p.r = this.push(p.f, ALIGN); p.epoch = this.epoch; if (p.r.c !== fr.r.c) fr.r = this.push(fr.cpu, ALIGN); if (p.r.c !== fr.r.c) p.r = this.push(p.f, ALIGN); }
    const c = p.r.c, g0 = (c.g ||= new Map()); let g = g0.get(p.size); if (!g) g0.set(p.size, (g = this.dev.createBindGroup({ layout: this.l0, entries: [{ binding: 0, resource: { buffer: c.b, size: fr.cpu.byteLength } }, { binding: 1, resource: { buffer: c.b, size: p.size } }] }))); if (this.pg !== g || this.po !== p.r.o || this.pq !== fr.r.o) { P.setBindGroup(0, g, [fr.r.o, p.r.o]); this.pg = g; this.po = p.r.o; this.pq = fr.r.o; }
    if (this.pc !== gk || this.pcl !== p) { gk = this.layout2(p, bits) + ':' + gk; let q = this.groups.get(gk); if (!q) { if (this.groups.size > 3000) this.groups.clear(); this.stat.groups++; const l = this.layout(p, bits); this.groups.set(gk, (q = this.dev.createBindGroup({ layout: l.g, entries: T.flatMap((x, i) => [{ binding: i * 2, resource: B[i * 2].view }, { binding: i * 2 + 1, resource: B[i * 2 + 1] }]) }))); } P.setBindGroup(1, q); this.pc = gk.slice(gk.indexOf(':') + 1); this.pcl = p; }
    for (let i = 0; i < sh.G.length; i++) { const q = sh.G[i]; let b, o; if (q.cst !== undefined) { const r = (this.cstAt[q.cst] ||= this.push(this.cst[q.cst], 16)); b = r.c.b; o = r.o; } else if (q.b.stream) { b = q.b.r.c.b; o = q.b.r.o + q.b.shift + q.k * q.st; } else { b = q.b.b; o = q.b.shift + q.k * q.st; q.b.used = this.serial; } const w = (this.pv[i] ||= { b: null, o: -1 }); if (w.b !== b || w.o !== o) { P.setVertexBuffer(i, b, o); w.b = b; w.o = o; } }
    if (this.vpD) { const [x, y, w, h] = this.vp; P.setViewport(x, y, Math.min(w, this.sw - x), Math.min(h, this.sh - y), this.dr[0], this.dr[1]); this.vpD = false; } return P;
  }
  layout2(p, bits) { const m = (p.lay ||= new Map()); let i = m.get(bits); if (i === undefined) m.set(bits, (i = this.layout(p, bits).id)); return i; }
  drawArraysInstanced(topo, a, n, k) { if (n && k) this.ready(topo, false).draw(n, k, a); }
  drawArrays(topo, a, n) { if (n) this.ready(topo, n === 3 && !this.p.slots.length).draw(n, 1, a); }
  drawElementsInstanced(topo, n, t, o, k) { if (!n || !k) return; const P = this.ready(topo, false), ix = this.vao.ix, w = t === this.UNSIGNED_SHORT ? 2 : 4; ix.used = this.serial; if (this.pi !== ix.b) { P.setIndexBuffer(ix.b, w === 2 ? 'uint16' : 'uint32'); this.pi = ix.b; } P.drawIndexed(n, k, o / w); }
  drawElements(topo, n, t, o) { this.drawElementsInstanced(topo, n, t, o, 1); }
  // ---------- ข้อมูลเครื่อง ----------
  getExtension(n) { return n === 'EXT_texture_filter_anisotropic' ? { TEXTURE_MAX_ANISOTROPY_EXT: 34046 } : n === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: 37446 } : /color_buffer/.test(n) ? {} : null; }
  getParameter(k) { return k === 37446 ? `WebGPU ${this.info.vendor || ''} ${this.info.architecture || ''}`.trim() : 0; }
  getInternalformatParameter() { return [4]; }
  getError() { return 0; }
}
