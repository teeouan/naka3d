// GLSL ES 3.00 ของเอนจิน → GLSL 4.50 แบบที่ naga แปลงเป็น WGSL ได้
// uniform เดี่ยวรวมเป็นบล็อก U · sampler แยกเป็นภาพกับตัวอ่าน · ใส่เลข location/binding เอง
const TYPES = { sampler2D: ['texture2D', 'sampler'], sampler2DArray: ['texture2DArray', 'sampler'], sampler2DShadow: ['texture2D', 'samplerShadow'], sampler2DArrayShadow: ['texture2DArray', 'samplerShadow'] };

/** ตัด #if ที่ตัดสินได้จากธง (defined กับตัวเลข) ค่า #define อื่นคงไว้ให้ naga */
export function pre(src, defs = {}) {
  const D = new Map(Object.entries(defs)), out = [], st = []; const on = () => st.every((s) => s.on);
  const cond = (e) => { const j = e.replace(/\/\/.*$/, '').replace(/defined\s*\(?\s*(\w+)\s*\)?/g, (_, n) => (D.has(n) ? '1' : '0')).replace(/[A-Za-z_]\w*/g, (n) => (D.has(n) ? String(D.get(n) || 0) : '0')); if (!/^[\d\s.()!&|<>=+\-*/]*$/.test(j)) throw new Error('#if อ่านไม่ออก: ' + e); return !!Function('return (' + j + ')')(); };
  for (const l of src.replace(/\\\n/g, ' ').split('\n')) {
    const m = /^\s*#\s*(\w+)\s*(.*)$/.exec(l); if (!m) { if (on()) out.push(l); continue; } const [, k, a] = m;
    if (k === 'ifdef' || k === 'ifndef' || k === 'if') { const up = on(), v = up && (k === 'if' ? cond(a) : D.has(a.trim().split(/\s/)[0]) === (k === 'ifdef')); st.push({ on: v, done: v, up }); }
    else if (k === 'elif') { const s = st.at(-1); s.on = s.up && !s.done && cond(a); s.done ||= s.on; }
    else if (k === 'else') { const s = st.at(-1); s.on = s.up && !s.done; s.done = true; }
    else if (k === 'endif') st.pop();
    else if (!on()) continue;
    else if (k === 'define') { const q = /^(\w+)(\([^)]*\))?\s*(.*)$/.exec(a); if (!q[2]) D.set(q[1], q[3].replace(/\/\/.*$/, '').trim()); if (q[2] || q[3]) out.push(l); }
    else if (k === 'version' || k === 'extension' || k === 'line') continue; else out.push(l);
  }
  return out.join('\n');
}
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, '').replace(/\bprecision\s+\w+\s+\w+\s*;/g, '').replace(/\b(highp|mediump|lowp)\b/g, '');
const names = (l) => { const o = []; let d = 0, c = ''; for (const ch of l) { if (ch === '[') d++; if (ch === ']') d--; if (ch === ',' && !d) { o.push(c.trim()); c = ''; } else c += ch; } o.push(c.trim()); return o.map((x) => { const m = /^(\w+)\s*(?:\[\s*(\w+)\s*\])?$/.exec(x); if (!m) throw new Error('ประกาศอ่านไม่ออก: ' + x); return { n: m[1], a: m[2] }; }); };

/** คืน { vert, frag, u: [{n, t, a}], tex: [{n, t, raw}], attrs, outs } */
export function lower([v, f], defs) {
  const S = [strip(pre(v, defs)), strip(pre(f, defs))], U = new Map(), T = new Map(), V = new Map(), attrs = [], outs = []; let block = '';
  const B = S.map((src, k) => src.replace(/layout\s*\(\s*std140\s*\)\s*uniform\s+Frame\s*\{([^}]*)\}\s*;/, (_, b) => { block = b; return ' '; })
    .replace(/(?:layout\s*\(\s*location\s*=\s*(\d+)\s*\)\s*)?\b(flat\s+)?\b(uniform|in|out)\s+(\w+)\s+([^;(){}]+);/g, (all, loc, flat, q, t, l) => {
      for (const { n, a } of names(l)) {
        if (q === 'uniform') { if (TYPES[t]) { if (!T.has(n)) T.set(n, { n, t }); } else U.set(n, { n, t, a: a && +a }); }
        else if (!k && q === 'in') attrs.push({ n, t, loc: loc === undefined ? -1 : +loc });
        else if (k && q === 'out') outs.push({ n, t, loc: +(loc || outs.length) });
        else if (!k) V.set(n, { n, t, flat: !!flat || /^u?i/.test(t) });
      }
      return ' ';
    }));
  let free = 0; for (const a of attrs) if (a.loc < 0) { while (attrs.some((b) => b.loc === free)) free++; a.loc = free; free += /^mat(\d)/.test(a.t) ? +a.t[3] : 1; }
  const tex = [...T.values()], all = B.join('\n'); for (const x of tex) x.raw = !new RegExp(`\\btexture(Lod|Grad|Offset)?\\s*\\(\\s*${x.n}\\b`).test(all);
  let loc = 0; const vary = [...V.values()].map((x) => { const o = { ...x, loc }; loc += /^mat(\d)/.test(x.t) ? +x.t[3] : 1; return o; });
  const u = [...U.values()], wide = u.filter((x) => x.a && !/^(vec4|mat4)$/.test(x.t));
  const top = (k) => '#version 450\n' + (block ? `layout(std140,set=0,binding=0) uniform Frame_ {${block}};\n` : '') + (u.length ? `layout(std140,set=0,binding=1) uniform U_ { ${u.map((x) => `${wide.includes(x) ? 'vec4' : x.t} ${x.n}${x.a ? `[${x.a}]` : ''};`).join(' ')} };\n` : '')
    + tex.map((x, i) => `layout(set=1,binding=${i * 2}) uniform ${TYPES[x.t][0]} ${x.n}_t;\n` + `layout(set=1,binding=${i * 2 + 1}) uniform ${TYPES[x.t][1]} ${x.n}_s;\n`).join('')
    + (k ? outs.map((x) => `layout(location=${x.loc}) out ${x.t} ${x.n};\n`).join('') : attrs.map((x) => { const m = /^mat(\d)$/.exec(x.t); return m ? Array.from({ length: +m[1] }, (_, i) => `layout(location=${x.loc + i}) in vec${m[1]} ${x.n}_${i};\n`).join('') + `${x.t} ${x.n};\n` : `layout(location=${x.loc}) in ${x.t} ${x.n};\n`; }).join(''))
    + vary.filter((x) => !k || new RegExp(`\\b${x.n}\\b`).test(B[1])).map((x) => `layout(location=${x.loc}) ${x.flat ? 'flat ' : ''}${k ? 'in' : 'out'} ${x.t} ${x.n};\n`).join('');
  const [vert, frag] = B.map((b, k) => {
    for (const x of tex) b = b.replace(new RegExp(`\\b(texture\\w*|texelFetch)\\s*\\(\\s*${x.n}\\b`, 'g'), `$1(${x.t}(${x.n}_t,${x.n}_s)`);
    for (const x of wide) b = b.replace(new RegExp(`\\b${x.n}\\s*\\[([^\\]]+)\\]`, 'g'), `${x.n}[$1].${{ float: 'x', vec2: 'xy', vec3: 'xyz' }[x.t]}`);
    b = b.replace(/\bgl_VertexID\b/g, 'int(gl_VertexIndex)').replace(/\bgl_InstanceID\b/g, 'int(gl_InstanceIndex)') /* naga ให้เลขเป็นแบบไม่ติดลบ ลบกันแล้วค่าวน */;
    // แกนลึก 0..1 และกลับแนวตั้งให้แถวแรกของภาพเป็นขอบล่างเหมือน GL ทุกพิกัด uv จึงใช้ได้ตามเดิม
    if (!k) b = b.replace(/void\s+main\s*\(\s*(void)?\s*\)/, 'void nk_main()') + '\nvoid main(){ ' + attrs.filter((x) => /^mat\d$/.test(x.t)).map((x) => `${x.n}=${x.t}(${Array.from({ length: +x.t[3] }, (_, i) => `${x.n}_${i}`).join(',')}); `).join('') + 'nk_main(); gl_Position.y=-gl_Position.y; gl_Position.z=(gl_Position.z+gl_Position.w)*0.5; }\n';
    return top(k) + b;
  });
  return { vert, frag, u, tex, attrs, outs, frame: !!block };
}
