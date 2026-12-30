// ธีมหน้าจอเกม: สี กรอบ จังหวะ ฟอนต์ จากค่าชุดเดียว แปลงเป็นตัวแปร CSS
// ดัดแปลงจาก Game Design Tokens โดย Imeamangryang (MIT) ดู web/licenses.txt · ไม่แตะ DOM เทสต์ใน node ได้
import { PAL, FRAME, MOTION, SYNTH, THEME } from './themes.js';
export const NAMES = { graphite: 'ยุทธวิธี', frost: 'กระจกน้ำแข็ง', ticket: 'สมุดตั๋ว', 'iron-gothic': 'เหล็กโบราณ', 'pop-arcade': 'ตู้เกม', 'celestial-ink': 'หมึกหยก', 'retro-pixel': 'จอพิกเซล', 'cyber-chrome': 'ไซเบอร์', 'royal-parchment': 'พงศาวดาร', 'candy-casual': 'ลูกกวาด', 'survival-industrial': 'บังเกอร์', 'minimal-nordic': 'เรียบสว่าง' };
const FONT = { 'classic-serif': 'Trirong', 'editorial-craft': 'Mali', 'arcade-display': 'Kanit' }, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), own = Object.hasOwn;
// ---------- สี ----------
const lin = ([l, c, h]) => { const a = c * Math.cos(h * Math.PI / 180), b = c * Math.sin(h * Math.PI / 180), L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3, M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3, S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S]; };
const fits = (v) => v.every((x) => x >= -1e-4 && x <= 1.0001), enc = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055), dec = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** OKLCH → sRGB 0–1 สีที่จอแสดงไม่ได้ลดความสดลง คงความสว่างและเฉดไว้ */
export function rgb([l, c, h]) { l = clamp(l); let q = lin([l, c, h]); if (!fits(q)) { let a = 0, b = c; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (fits(lin([l, m, h]))) a = m; else b = m; } q = lin([l, a, h]); } return q.map((v) => enc(clamp(v))); }
export const css = (c) => { const v = rgb(c).map((x) => Math.round(x * 255)), a = c[3] ?? 1; return a > 0.999 ? '#' + v.map((x) => x.toString(16).padStart(2, '0')).join('') : `rgba(${v.join(',')},${+a.toFixed(3)})`; };
/** '#rrggbb' → OKLCH */
export function oklch(s) { const [r, g, b] = [1, 3, 5].map((i) => dec(parseInt(s.slice(i, i + 2), 16) / 255)), L = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), M = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), S = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b), A = 1.9779984951 * L - 2.428592205 * M + 0.4505937099 * S, B = 0.0259040371 * L + 0.7827717662 * M - 0.808675766 * S; return [0.2104542553 * L + 0.793617785 * M - 0.0040720468 * S, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360, 1]; }
const lum = (v) => { const [r, g, b] = v.map(dec); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** ความต่างแสงของตัวหนังสือบนพื้นโปร่ง คิดฉากหลังที่แย่ที่สุด (ขาวล้วนหรือดำล้วน) */
export const contrast = (t, bg) => { const T = rgb(t), B = rgb(bg), a = bg[3] ?? 1; return Math.min(...[0, 1].map((s) => ratio(T, B.map((v) => v * a + s * (1 - a))))); };
const lab = ([l, c, h]) => [l, c * Math.cos(h * Math.PI / 180), c * Math.sin(h * Math.PI / 180)];
/** สองสีห่างกันแค่ไหนในสายตา (0.02 = เริ่มเห็นต่าง) */
export const gap = (a, b) => { const x = lab(a), y = lab(b); return Math.hypot(...x.map((v, i) => v - y[i])); };
/** ขยับความสว่างจนอ่านออกบนพื้นทุกแบบที่ให้มา */
export function readable(t, bgs, min = 4.5) { const up = bgs[0][0] < 0.55, q = [...t]; for (let i = 0; i < 100 && bgs.some((b) => contrast(q, b) < min); i++) q[0] = clamp(q[0] + (up ? 0.01 : -0.01)); return q; }
// ---------- จังหวะ ----------
/** สปริง 0→1 ที่เวลา t วิ · ms = คาบ z = ความหน่วง (ต่ำ = เด้ง) */
export function spring(ms, z, t) { if (t <= 0) return 0; const w = 2 * Math.PI / (ms / 1000); if (z >= 0.999) return 1 - Math.exp(-w * t) * (1 + w * t); const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + (z * w / d) * Math.sin(d * t)); }
/** สปริงเป็นคำสั่งเวลาใน CSS: [มิลลิวินาที, 'linear(...)'] */
export function springCss(ms, z, n = 20) { let end = 60; for (let t = 8; t < 1500; t += 8) if (Math.abs(1 - spring(ms, z, t / 1000)) > 0.004) end = t + 8; return [end, `linear(0,${Array.from({ length: n - 1 }, (_, i) => +spring(ms, z, end / 1000 * (i + 1) / n).toFixed(3)).join(',')},1)`]; }
// ---------- กรอบ ----------
/** เส้นรอบรูปในกล่อง N หน่วย ร่นเข้า d */
function outline(s, c, N, d) {
  const a = d, b = N - d, [p, q, r, t] = c.map((v) => Math.max(0, v - d * 0.6)); if (s === 'rounded') return `M${a + p} ${a}H${b - q}A${q} ${q} 0 0 1 ${b} ${a + q}V${b - r}A${r} ${r} 0 0 1 ${b - r} ${b}H${a + t}A${t} ${t} 0 0 1 ${a} ${b - t}V${a + p}A${p} ${p} 0 0 1 ${a + p} ${a}Z`;
  if (s === 'step') return `M${a + p} ${a}H${b - q}V${a + q}H${b}V${b - r}H${b - r}V${b}H${a + t}V${b - t}H${a}V${a + p}H${a + p}Z`;
  if (s === 'notch') return `M${a + p} ${a}H${b - q}A${q} ${q} 0 0 0 ${b} ${a + q}V${b - r}A${r} ${r} 0 0 0 ${b - r} ${b}H${a + t}A${t} ${t} 0 0 0 ${a} ${b - t}V${a + p}A${p} ${p} 0 0 0 ${a + p} ${a}Z`;
  return `M${a + p} ${a}H${b - q}L${b} ${a + q}V${b - r}L${b - r} ${b}H${a + t}L${a} ${b - t}V${a + p}Z`;
}
/** ลายมุม วาดที่มุมซ้ายบน แล้วพลิกไปมุมอื่น */
const ORN = { bracket: (s, i, c) => { const k = Math.max(3, c - i * 0.6), e = i + k + s * 0.6; return `M${i} ${e}V${i + k}L${i + k} ${i}H${e}`; }, crosshair: (s, i) => `M${i} ${i + s}V${i + 3}M${i + 3} ${i}H${i + s}`, filigree: (s, i) => `M${i} ${i + s}Q${i} ${i + s * 0.45} ${i + s * 0.4} ${i + s * 0.4}Q${i + s * 0.45} ${i} ${i + s} ${i}M${i + s * 0.4} ${i + s * 0.4}l3 3`, rune: (s, i) => `M${i} ${i + s}V${i + s * 0.55}H${i + s * 0.55}V${i}H${i + s}`, diamond: (s, i) => { const r = s * 0.3, k = i + s * 0.3; return `M${k} ${k - r}l${r} ${r}l${-r} ${r}l${-r} ${-r}z`; }, stepped: (s, i) => `M${i} ${i + s}V${i + s * 0.5}H${i + s * 0.5}V${i}H${i + s}`, tack: (s, i) => { const k = i + s * 0.7; return `M${k - 1.5} ${k}a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0`; } };
/** กรอบเก้าช่องเป็นภาพ SVG: [ที่อยู่ภาพ, ขนาดมุม] */
export function frame(f, fill, line, mark, size) {
  const N = size * 2 + 16, s = f.o === 'stepped' ? 'step' : f.s, k = Math.min(1, (size - 3) / Math.max(...f.c, 1)), c = f.c.map((v) => v * k), h = f.w / 2, lip = Math.min(f.lip, 4), A = `<path d='${outline(s, c, N, h)}' fill='${fill}' stroke='${line}' stroke-width='${f.w}'/>`, i = Math.min(f.i, size * 0.3);
  const inner = f.in === 'none' || f.io < 0.05 ? '' : `<path d='${outline(s, c, N, i + h)}' fill='none' stroke='${line}' stroke-opacity='${f.io}'${/stitch|dashed/.test(f.in) ? " stroke-dasharray='4 3'" : ''}/>`, d = f.os > 0 && ORN[f.o]?.(Math.min(f.os, size - i - 1), i, c[0]), orn = d ? [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, y]) => (f.o === 'bracket' && x !== y ? '' : `<path transform='translate(${x < 0 ? N : 0} ${y < 0 ? N : 0}) scale(${x} ${y})' d='${d}' fill='none' stroke='${mark}' stroke-width='1.5'/>`)).join('') : '';
  const edge = lip > 1 ? `<path d='M${c[3] + 1} ${N - f.w - lip / 2}H${N - c[2] - 1}' stroke='${line}' stroke-opacity='.45' stroke-width='${lip * 0.6}'/>` : ''; return [`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${N}' height='${N}'>${A}${edge}${inner}${orn}</svg>`)}")`, size];
}
const cut = ({ s, c }) => (s === 'rounded' ? [`${c[0]}px`, 'none'] : s === 'skew' ? ['0', 'polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%)'] : s === 'rect' ? ['0', 'none'] : ['0', `polygon(${c[0]}px 0,calc(100% - ${c[1]}px) 0,100% ${c[1]}px,100% calc(100% - ${c[2]}px),calc(100% - ${c[2]}px) 100%,${c[3]}px 100%,0 calc(100% - ${c[3]}px),0 ${c[0]}px)`]);
// ---------- ไฟล์ฉาก ----------
const HEX = /^#[0-9a-f]{6}$/i, KEYS = Object.keys(PAL.graphite);
/** ธีมที่เก็บในไฟล์ฉาก · ไม่ได้เลือก = null หน้าจอแบบเดิม */
export function cleanUi(o) { if (!o || typeof o !== 'object' || !own(THEME, o.t || '')) return null; const r = { t: o.t }; for (const [k, D] of [['fr', FRAME], ['mo', MOTION], ['au', SYNTH]]) if (typeof o[k] === 'string' && own(D, o[k]) && o[k] !== THEME[o.t][k]) r[k] = o[k]; const c = {}; for (const k of KEYS) { const v = o.c?.[k]; if (typeof v === 'string' && HEX.test(v)) c[k] = v.toLowerCase(); } if (Object.keys(c).length) r.c = c; return r; }
/** สีทั้งชุดหลังแก้ให้อ่านออก */
export function palette(ui) {
  const th = THEME[ui.t], P = Object.fromEntries(KEYS.map((k) => [k, [...PAL[th.pal][k]]])); const o = ui.c || {}; for (const k in o) P[k] = [...oklch(o[k]).slice(0, 3), P[k][3]];
  // เปลี่ยนสีแผงแล้วพื้นอื่นตามไปทั้งชุด · สีกลาง ๆ ไม่มีตัวหนังสือสีไหนอ่านออก จึงดันไปฝั่งมืดหรือสว่าง
  if (o.pn) { const B = PAL[th.pal]; for (const k of ['cv', 'cd', 'el', 'in', 'hb']) if (!o[k]) P[k] = [clamp(P.pn[0] + B[k][0] - B.pn[0]), P.pn[1], P.pn[2], B[k][3]]; } const dark = P.pn[0] < 0.6; for (const k of ['cv', 'pn', 'cd', 'el', 'in', 'hb']) P[k][0] = dark ? Math.min(P[k][0], 0.38) : Math.max(P[k][0], 0.84);
  P.tx = readable(P.tx, [P.pn, P.cd], 7); for (const k of ['hb', 'pn', 'cd', 'in']) while (P[k][3] < 1 && contrast(P.tx, P[k]) < 7) P[k][3] = Math.min(1, P[k][3] + 0.02); const on = [P.hb, P.pn, P.cd, P.in]; P.tx = readable(P.tx, on, 7); P.t2 = readable(P.t2, on); P.mu = readable(P.mu, on);
  const ink = [[0.14, 0.02, P.ac[2], 1], [0.98, 0.01, P.ac[2], 1]]; if (contrast(P.on, P.ac) < 4.5) P.on = ink.sort((a, b) => contrast(b, P.ac) - contrast(a, P.ac))[0];
  for (const [k, v] of [['act', P.ac], ['a2t', P.a2], ['ok', [0.76, 0.17, 152, 1]], ['wr', [0.82, 0.17, 82, 1]], ['bad', [0.66, 0.21, 26, 1]]]) P[k] = readable(v, on); const far = (a, l) => l.every((b) => gap(a, b) > 0.13), pool = [P.a2t, P.act, ...[245, 165, 85, 310].map((h) => readable([0.74, 0.15, h, 1], on))]; P.en = pool.find((c) => far(c, [P.bad, P.ok])) || pool[2]; P.sp = [P.act, ...pool].find((c) => far(c, [P.bad, P.ok, P.en])) || P.act; P.dark = dark; return P;
}
/** ธีม → ตัวแปร CSS ทั้งหมด */
export function skin(ui) {
  const th = THEME[ui.t], P = palette(ui), F = FRAME[ui.fr || th.fr], M = MOTION[ui.mo || th.mo], v = {}; for (const k in P) if (Array.isArray(P[k])) v['--u-' + k] = css(P[k]);
  const plain = { ...F.card, in: 'none', o: F.card.o === 'stepped' ? 'stepped' : 'none', os: 0, w: Math.min(F.card.w, 1.5) }, pic = (n, f, fill, size) => { const [u, s] = frame(f, css(fill), css(P.bd), css(P.act), size); v[`--u-${n}`] = u; v[`--u-${n}s`] = s; }; pic('fp', F.panel, P.pn, 22); pic('fh', plain, P.hb, 12); pic('fk', plain, P.cd, 12);
  [v['--u-br'], v['--u-bc']] = cut(F.button); { const sk = F.button.s === 'skew', b = { ...plain, ...F.button, w: 1.5, lip: 3, o: F.panel.o === 'stepped' ? 'stepped' : 'none' }, B = (n, fill, line) => { v[`--u-${n}`] = sk ? 'none' : frame(b, css(fill), css(line), css(line), 10)[0]; v[`--u-${n}b`] = sk ? css(fill) : 'transparent'; }; B('fb', P.el, P.bd); B('fo', P.el, P.act); B('fa', P.ac, readable(P.ac, [P.ac], 1.6)); v['--u-bk'] = sk ? v['--u-bc'] : 'none'; } const [d1, e1] = springCss(...M.ui), [d2, e2] = springCss(...M.bouncy); Object.assign(v, { '--u-d': d1 + 'ms', '--u-e': e1, '--u-d2': d2 + 'ms', '--u-e2': e2, '--u-fast': M.fast + 'ms', '--u-font': FONT[th.ty] || 'Chakra' }); return { v, dark: P.dark, synth: SYNTH[ui.au || th.au] };
}
// ---------- เปิดไฟล์จาก Game Design Tokens ----------
const PATH = { surface: { canvas: 'cv', panel: 'pn', card: 'cd', elevated: 'el', inset: 'in', hudBackplate: 'hb' }, border: { subtle: 'bs', default: 'bd', focus: 'fc' }, text: { primary: 'tx', secondary: 't2', muted: 'mu', onAccent: 'on', halo: 'ha' }, accent: { primary: 'ac', secondary: 'a2' } };
/** gdt.project.json → ธีมของเรา เอาเฉพาะค่าที่เอนจินใช้ */
export function fromGdt(o) {
  if (!o || typeof o !== 'object' || (!o.axes && !o.tokenOverrides && !o.taste && !o.authoredDesign && !o.baseTheme)) throw new Error('ไฟล์นี้ไม่ใช่โปรเจกต์ของ Game Design Tokens'); const sh = (s) => String(s || '').replace(/^(palette|frame|motion|audio)-/, ''), a = o.axes || {}, t = own(THEME, o.baseTheme || '') ? o.baseTheme : Object.keys(THEME).find((k) => THEME[k].pal === sh(a.palette)) || 'graphite', c = {};
  const put = (g, k, n) => { const key = PATH[g]?.[k]; let v = n?.$value ?? n; if (!key) return; if (typeof v === 'string' && HEX.test(v)) c[key] = v; else if (v && Number.isFinite(v.l) && Number.isFinite(v.c) && Number.isFinite(v.h)) c[key] = css([v.l, v.c, v.h, 1]); };
  const q = o.taste?.palette; if (q) { for (const [k, g, n] of [['canvas', 'surface', 'canvas'], ['panel', 'surface', 'panel'], ['card', 'surface', 'card'], ['border', 'border', 'default'], ['text', 'text', 'primary'], ['secondaryText', 'text', 'secondary'], ['accent', 'accent', 'primary'], ['secondaryAccent', 'accent', 'secondary']]) put(g, n, q[k]); } const fr = sh(a.frame) || { bracket: 'tactical-chamfer', crosshair: 'tactical-chamfer', filigree: 'gothic-filigree', rune: 'eastern-octagon', stepped: 'pixel-stepped', tack: 'crafted-notch', diamond: 'arcade-skew', none: 'glass-minimal' }[o.taste?.ornament];
  for (const T of [o.authoredDesign?.tokens, o.tokenOverrides]) if (T && typeof T === 'object') for (const g in PATH) for (const k in PATH[g]) put(g, k, T[`color.${g}.${k}`]); return cleanUi({ t, fr, mo: sh(a.motion), au: sh(a.audio), c });
}
