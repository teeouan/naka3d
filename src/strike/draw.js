// วาดเอฟเฟกต์สกิลลงในภาพ HDR ของเรนเดอร์เรา: คอมไพล์เมื่อใช้ครั้งแรก ของทึบก่อน ของโปร่งตาม renderOrder
const NAMES = ['position', 'normal', 'uv'], TEX = { uGrain: 11, mirrorMap: 12, uShadowMap: 13, uSheet: 14 };
/** GLSL แบบเดิม → GLSL ES 3.00 พร้อมชื่อเมทริกซ์ที่ซอร์สเดิมใช้ */
export function modern(src, frag, defs) {
  const s = src.replace(/^\s*#include <\w+>\s*$/gm, '').replace(/\btexture2D\b/g, 'texture').replace(/\battribute\b/g, 'in').replace(/\bvarying\b/g, frag ? 'in' : 'out'), D = Object.entries(defs).map(([k, v]) => `#define ${k} ${v}\n`).join('');
  const top = `#version 300 es\n${D}precision highp float; precision highp int; precision highp sampler2D;\nuniform mat4 viewMatrix, modelMatrix; uniform vec3 cameraPosition;\n`;
  return frag ? top + 'uniform float uOut; out vec4 nkOut;\n' + s.replace(/\bgl_FragColor\b/g, 'nkOut').replace(/void\s+main\s*\(\s*\)/, 'void nkMain()') + '\nvoid main(){ nkMain(); if(!(dot(nkOut,vec4(1.))<1e6)) discard; nkOut=vec4(clamp(nkOut.rgb,0.,24.)*uOut,clamp(nkOut.a,0.,1.)); }\n'
    : top + 'uniform mat4 modelViewMatrix, projectionMatrix; uniform mat3 normalMatrix; in vec3 position, normal; in vec2 uv;\n' + (defs.USE_INSTANCING ? 'in mat4 instanceMatrix;\n' : '') + s;
}
const mul = (a, b, o) => { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
export class StrikeDraw {
  constructor(R) { this.R = R; this.gl = R.gl; this.P = new Map(); this.mv = new Float32Array(16); this.nm = new Float32Array(9); this.tmp = new Float32Array(64); this.freed = []; }
  program(m, inst) {
    const defs = { ...m.defines, ...(inst && { USE_INSTANCING: 1 }) }, key = JSON.stringify(defs) + m.vertexShader + m.fragmentShader; m.kp ||= {}; if (m.kp[+inst]) return m.kp[+inst]; let p = this.P.get(key); if (p) return (m.kp[+inst] = p); const gl = this.gl, g = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, modern(m.vertexShader, false, defs)], [gl.FRAGMENT_SHADER, modern(m.fragmentShader, true, defs)]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('เอฟเฟกต์ ' + m.name + ': ' + gl.getShaderInfoLog(h)); gl.attachShader(g, h); }
    gl.linkProgram(g); if (!gl.getProgramParameter(g, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('เอฟเฟกต์ ' + m.name + ': ' + gl.getProgramInfoLog(g)); gl.useProgram(g); p = { g, u: [], a: {}, id: this.P.size };
    for (let i = 0, n = gl.getProgramParameter(g, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(g, i), k = a.name.replace(/\[0\]$/, ''), l = gl.getUniformLocation(g, a.name); if (k in TEX) gl.uniform1i(l, TEX[k]); else p.u.push({ k, l, t: a.type, n: a.size }); } for (let i = 0, n = gl.getProgramParameter(g, gl.ACTIVE_ATTRIBUTES); i < n; i++) { const a = gl.getActiveAttrib(g, i); p.a[a.name] = gl.getAttribLocation(g, a.name); } this.P.set(key, p); return (m.kp[+inst] = p);
  }
  /** บัฟเฟอร์ของแอตทริบิวต์ อัปใหม่เมื่อเลขรุ่นเปลี่ยน */
  buf(a, T = this.gl.ARRAY_BUFFER) { const gl = this.gl; if (!a.gb) { a.gb = gl.createBuffer(); gl.bindBuffer(T, a.gb); gl.bufferData(T, a.array, a.usage === 35048 || a.version ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); a.gv = a.version; } else { gl.bindBuffer(T, a.gb); if (a.gv !== a.version) { a.gv = a.version; gl.bufferSubData(T, 0, a.array, 0, a.used ?? a.array.length); } } return a.gb; }
  geometry(o, p) {
    const gl = this.gl, g = o.geometry; g.vaos ||= new Map(); g.drop ||= () => { for (const v of g.vaos.values()) gl.deleteVertexArray(v); for (const a of [...Object.values(g.attributes).map((x) => x.data || x), g.index]) if (a?.gb) { gl.deleteBuffer(a.gb); a.gb = null; } g.vaos.clear(); };
    let v = g.vaos.get(p.id); if (v) { gl.bindVertexArray(v); for (const k in p.a) { const a = k === 'instanceMatrix' ? o.instanceMatrix : g.attributes[k], b = a?.data || a; if (b && b.gv !== b.version) this.buf(b); } return; }
    v = gl.createVertexArray(); g.vaos.set(p.id, v); gl.bindVertexArray(v); if (g.index) this.buf(g.index, gl.ELEMENT_ARRAY_BUFFER);
    for (const k in p.a) { const l = p.a[k]; if (k === 'instanceMatrix') { this.buf(o.instanceMatrix); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(l + i); gl.vertexAttribPointer(l + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(l + i, 1); } o.instanceMatrix.drop = () => { if (o.instanceMatrix.gb) gl.deleteBuffer(o.instanceMatrix.gb); o.instanceMatrix.gb = null; }; continue; }
      const a = g.attributes[k]; if (!a) { gl.vertexAttrib4f(l, 0, k === 'normal' ? 1 : 0, 0, 1); continue; } const d = a.data || a; this.buf(d); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, a.itemSize, gl.FLOAT, false, a.data ? d.stride * 4 : 0, a.data ? a.offset * 4 : 0); gl.vertexAttribDivisor(l, a.inst ? 1 : 0); }
  }
  texture(t) { const gl = this.gl; if (!t.gt) { t.gt = this.R.tex(t.image.width, t.image.height, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, t.image.data, { filter: gl.LINEAR, wrap: gl.REPEAT, mip: true }); t.drop = () => { gl.deleteTexture(t.gt); t.gt = null; }; } return t.gt; }
  set(u, v) {
    const gl = this.gl, { l, t, n } = u; if (v == null) return; if (typeof v === 'number') { if (t === gl.FLOAT) gl.uniform1f(l, v); else gl.uniform1i(l, v); return; } const w = t === gl.FLOAT ? 1 : t === gl.FLOAT_VEC2 ? 2 : t === gl.FLOAT_VEC3 ? 3 : t === gl.FLOAT_VEC4 ? 4 : 16; if (this.tmp.length < w * n) this.tmp = new Float32Array(w * n * 2); const b = this.tmp;
    if (w === 16) { b.set(v.elements || v); gl.uniformMatrix4fv(l, false, b, 0, 16); return; } const L = Array.isArray(v) ? v : [v]; for (let i = 0; i < Math.min(n, L.length); i++) { const q = L[i], o = i * w; if (typeof q === 'number') { b[i] = q; continue; } if (q.r !== undefined) { b[o] = q.r; b[o + 1] = q.g; b[o + 2] = q.b; } else { b[o] = q.x; b[o + 1] = q.y; if (w > 2) b[o + 2] = q.z; if (w > 3) b[o + 3] = q.w; } } const c = Math.min(n, L.length) * w; if (w === 1) gl.uniform1fv(l, b, 0, c); else if (w === 2) gl.uniform2fv(l, b, 0, c); else if (w === 3) gl.uniform3fv(l, b, 0, c); else gl.uniform4fv(l, b, 0, c);
  }
  /** คอมไพล์ล่วงหน้า ปล่อยครั้งแรกจะไม่สะดุด */
  warm(root) { const w = (o) => { if (o.material) this.program(o.material, !!o.isInstancedMesh); o.children.forEach(w); }; w(root); }
  /** roots = [Group] · out = ตัวคูณความสว่างให้เข้ากับการรับแสงของฉาก */
  draw(roots, cam, out) {
    const gl = this.gl, L = []; let k = 0; const walk = (o) => { if (!o.visible) return; if (o.geometry) L.push([o, k++]); for (const c of o.children) walk(c); }; for (const r of roots) { r.updateMatrixWorld(); walk(r); } if (!L.length) return;
    L.sort(([a, i], [b, j]) => (a.material.transparent - b.material.transparent) || a.renderOrder - b.renderOrder || i - j); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); let last = null;
    for (const [o] of L) {
      const m = o.material, pic = m.sheet && this.R.slashes?.get(m.sheet); if (m.sheet && !pic) continue; const inst = !!o.isInstancedMesh, g = o.geometry, n = inst ? o.count : g.instanceCount; if (n === 0) continue; const p = this.program(m, inst); if (p !== last) { gl.useProgram(p.g); last = p; } const W = o.matrixWorld.elements, V = cam.view;
      mul(V, W, this.mv); for (const u of p.u) { const q = m.uniforms[u.k]; if (q) this.set(u, q.value); else if (u.k === 'modelMatrix') this.set(u, W); else if (u.k === 'viewMatrix') this.set(u, V); else if (u.k === 'modelViewMatrix') this.set(u, this.mv); else if (u.k === 'projectionMatrix') this.set(u, cam.proj); else if (u.k === 'cameraPosition') gl.uniform3fv(u.l, cam.p); else if (u.k === 'uOut') gl.uniform1f(u.l, out); else if (u.k === 'normalMatrix') { const e = this.mv, a = e[0], b = e[1], c = e[2], d = e[4], f = e[5], h = e[6], i = e[8], j = e[9], q2 = e[10], A = f * q2 - h * j, B = h * i - d * q2, C = d * j - f * i, D = 1 / (a * A + b * B + c * C || 1), N = this.nm; N[0] = A * D; N[1] = B * D; N[2] = C * D; N[3] = (c * j - b * q2) * D; N[4] = (a * q2 - c * i) * D; N[5] = (b * i - a * j) * D; N[6] = (b * h - c * f) * D; N[7] = (c * d - a * h) * D; N[8] = (a * f - b * d) * D; gl.uniformMatrix3fv(u.l, false, N); } }
      if (m.uniforms.uGrain) { this.R.bind(11, this.texture(m.uniforms.uGrain.value)); this.R.bind(12, this.R.clear); this.R.bind(13, this.R.white); }
      if (pic) this.R.bind(14, pic); this.geometry(o, p); const flat = o.rotation.x < -1.5; if (flat) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -30); }
      gl.depthMask(m.depthWrite); if (m.depthTest) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST); if (m.transparent) { gl.enable(gl.BLEND); if (m.blending === 1) gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); else if (m.blending === 5) gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); else gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE); } else gl.disable(gl.BLEND);
      const c = g.index ? g.index.array.length : g.attributes.position.count, T = g.index && (g.index.array.BYTES_PER_ELEMENT === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT); if (n === undefined) { if (g.index) gl.drawElements(gl.TRIANGLES, c, T, 0); else gl.drawArrays(gl.TRIANGLES, 0, c); } else if (g.index) gl.drawElementsInstanced(gl.TRIANGLES, c, T, 0, n); else gl.drawArraysInstanced(gl.TRIANGLES, 0, c, n); this.R.count(c / 3 * (n ?? 1)); if (flat) gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
}
