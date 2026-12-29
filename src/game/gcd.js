// ต่อคลังตัวละคร OpenGame Game Character Database (opengame.io/gcd) ผ่าน API สาธารณะ · ไม่แตะ WebGL
// สัญญาของคลัง: ใช้ในเกมของตัวเองได้ ห้ามแจกไฟล์ต่อ และห้ามรวมในเอนจิน → เบราว์เซอร์ของผู้ใช้โหลดตรงจาก OpenGame เท่านั้น ห้ามเก็บโมเดล ท่า ภาพ หรือรายชื่อไว้ใน repo นี้
import { rigOf, reader, bakeClip } from '../engine/rig.js';
import { holdClear } from '../moves/hold.js';
const HOST = 'https://characters.opengame.io', ID = /^[a-z0-9-]{1,60}$/, MV = /^[a-z0-9_]{1,60}$/;
export const LICENSE = 'https://github.com/opengamehq/game-character-database/blob/main/LICENSE.md', HOME = 'https://opengame.io/gcd';
export const FILTER = { style: 'ลายเส้น', genre: 'แนวเกม', role: 'บทบาท', body: 'รูปร่าง' };
const TH = { 'stylized-3d': 'การ์ตูน 3 มิติ', photoreal: 'สมจริง', anime: 'อนิเมะ', storybook: 'นิทาน', 'retro-low-poly': 'เหลี่ยมย้อนยุค', painterly: 'ภาพวาด', 'fantasy-rpg': 'แฟนตาซี', 'sci-fi-cyberpunk': 'ไซไฟ', 'adventure-platformer': 'ผจญภัย', 'military-shooter': 'ทหาร', 'horror-dark': 'สยองขวัญ', 'cozy-life-sim': 'ใช้ชีวิตในเมือง', 'fighting-brawler': 'ต่อสู้', hero: 'ตัวเอก', companion: 'เพื่อนร่วมทาง', 'villain-boss': 'บอสและตัวร้าย', 'warrior-knight': 'นักรบ', 'scout-rogue': 'หน่วยสอดแนม', 'npc-merchant': 'ชาวบ้านและพ่อค้า', athletic: 'สมส่วน', compact: 'ตัวเล็ก', heavy: 'ตัวใหญ่ เกราะหนา', creature: 'สัตว์ประหลาด', mech: 'หุ่นยนต์' };
const GR = { 'Idle & stance': 'ยืน', Locomotion: 'เดิน วิ่ง', 'Emotes & social': 'ท่าทาง', 'Dance & fun': 'เต้น', 'Melee & sword': 'ดาบ', 'Martial arts': 'หมัดมวย', 'Jump & parkour': 'กระโดด', 'Magic & powers': 'เวท', 'Ranged & combat': 'ยิง', 'Hit & death': 'โดนตี ล้ม' };
export const labelOf = (x) => TH[x.key] || x.label, groupOf = (g) => 'OpenGame · ' + (GR[g] || g);
const own = (u) => { try { return new URL(u).origin === HOST ? u : null; } catch { return null; } };
const WAIT = [200, 400, 800, 1200], nap = (t) => new Promise((r) => setTimeout(r, t));
/** ต้นทางตอบ 5xx เป็นพัก ๆ (วัดได้ราว 3 ใน 10 ครั้ง) จึงลองซ้ำให้เองก่อนบอกผู้ใช้ */
async function ask(url, signal) { for (let i = 0; ; i++) { let r = null; try { r = await fetch(url, { signal }); } catch (e) { if (signal?.aborted || i >= WAIT.length) throw e; } if (r && ((r.status < 500 && r.status !== 429) || i >= WAIT.length)) return r; r?.body?.cancel().catch(() => { }); await nap(WAIT[i]); signal?.throwIfAborted(); } }
async function json(path, signal) { let r; try { r = await ask(HOST + '/v1/' + path, signal); } catch (e) { if (e.name === 'AbortError') throw e; throw new Error('ต่อ OpenGame ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'); } if (!r.ok) throw new Error('OpenGame ตอบกลับ ' + r.status); return r.json(); }
/** ค้นตัวละคร → { total, list: [{ id, name, pic, page }] } */
export async function search(o = {}, signal) { const q = new URLSearchParams({ limit: 24, offset: o.offset || 0 }); for (const k of ['q', ...Object.keys(FILTER)]) if (o[k]) q.set(k, o[k]); const d = await json('characters?' + q, signal); return { total: +d.total || 0, list: (d.results || []).filter((x) => ID.test(x.id)).map((x) => ({ id: x.id, name: String(x.name).slice(0, 60), pic: own(String(x.picture).replace('.1024.webp', '.480.webp')), page: `${HOME}/${x.id}` })) }; }
export const types = (signal) => json('types', signal);
export async function detail(id, signal) { if (!ID.test(id)) throw new Error('รหัสตัวละครไม่ถูกต้อง'); const d = await json('characters/' + id, signal), url = own(d.model?.glb); if (!url) throw new Error('ไม่พบไฟล์ของตัวละครนี้'); return { id, name: String(d.name).slice(0, 60), url, bytes: +d.model.bytes || 0, tris: +d.model.triangles || 0 }; }
let LIST = null;
/** รายชื่อท่าทั้งหมด (โหลดครั้งเดียวต่อการเปิดหน้า) */
export async function moveList() { return (LIST ||= json('animations?limit=500').then((d) => d.results.filter((x) => MV.test(x.id) && own(x.glb)).map((x) => ({ id: x.id, name: String(x.name).slice(0, 60), group: String(x.group), loop: !!x.loops, url: x.glb }))).catch((e) => { LIST = null; throw e; })); }
/** โหลดไฟล์พร้อมบอกความคืบหน้า 0..1 */
export async function grab(url, { onp, signal, max = 6e7 } = {}) {
  if (!own(url)) throw new Error('ที่อยู่ไฟล์ไม่ใช่ของ OpenGame'); const r = await ask(url, signal); if (!r.ok) throw new Error('โหลดไฟล์ไม่สำเร็จ ' + r.status); const all = +r.headers.get('content-length') || 0, rd = r.body.getReader(), l = []; let n = 0;
  if (all > max) throw new Error('ไฟล์ใหญ่เกินไป'); for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > max) { rd.cancel(); throw new Error('ไฟล์ใหญ่เกินไป'); } l.push(value); onp?.(all ? n / all : 0); } const o = new Uint8Array(n); let k = 0; for (const c of l) { o.set(c, k); k += c.length; } return o.buffer;
}
/** ตัวละครและท่าจากคลังที่ฉากอ้างถึง */
export function refsIn(o) { const s = JSON.stringify(o?.ents || []), f = (re) => [...new Set([...s.matchAll(re)].map((m) => m[1]))]; return { chars: f(/"(?:own|k)":"gcd:([a-z0-9-]{1,60})"/g), moves: f(/"lib:o:([a-z0-9_]{1,60})"/g) }; }
/** จำนวนสามเหลี่ยมหลังลด และรุ่นของวิธีลด (เปลี่ยนวิธีแล้วเพิ่มเลข ของเก่าในเบราว์เซอร์จะถูกโหลดใหม่) */
export const TRIS = 40000, VER = 2;
/** เขียนโมเดลที่ลดแล้วกลับเป็น .glb ก้อนเล็ก · imgs = [{ type, data }] ตามลำดับภาพเดิม · คืน null ถ้าไฟล์ซับซ้อนกว่าหนึ่งวัสดุ */
export function repack(m, imgs) {
  const g = m.geo, j = m.glb.json, nm = (j.nodes || []).filter((n) => n.mesh != null); if (!g.jo || g.parts.length !== 1 || j.skins?.length !== 1 || nm.length !== 1 || nm[0].skin == null) return null;
  const B = [], views = [], acc = []; let o = 0; const view = (u8) => { views.push({ buffer: 0, byteOffset: o, byteLength: u8.length }); B.push([o, u8]); o += (u8.length + 3) & ~3; return views.length - 1; }, put = (a, type, componentType, n) => { acc.push({ bufferView: view(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)), componentType, count: a.length / n, type }); return acc.length - 1; };
  const at = { POSITION: put(g.pos, 'VEC3', 5126, 3), NORMAL: put(g.nrm, 'VEC3', 5126, 3), TEXCOORD_0: put(g.uv, 'VEC2', 5126, 2), JOINTS_0: put(g.jo, 'VEC4', 5123, 4), WEIGHTS_0: put(g.we, 'VEC4', 5126, 4) }; if (g.col) at.COLOR_0 = put(g.col, 'VEC4', 5126, 4); Object.assign(acc[0], { min: m.bounds.min, max: m.bounds.max });
  const ix = put(g.idx, 'SCALAR', 5125, 1), ib = new Float32Array(m.skin.pal.length * 16); m.skin.pal.forEach((p, i) => ib.set(p.ibm, i * 16)); const ibm = put(ib, 'MAT4', 5126, 16), mat = (j.materials || []).findIndex((x) => (x.name || '') === g.parts[0].mat.name);
  const out = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: j.scenes?.[j.scene || 0]?.nodes || [0] }], nodes: j.nodes.map((n) => (n.mesh == null ? n : { ...n, mesh: 0 })), skins: [{ ...j.skins[0], inverseBindMatrices: ibm }], meshes: [{ primitives: [{ attributes: at, indices: ix, ...(mat >= 0 ? { material: mat } : {}) }] }], ...(j.materials ? { materials: j.materials } : {}), ...(j.textures ? { textures: j.textures.map((t) => ({ source: t.extensions?.EXT_texture_webp?.source ?? t.source })) } : {}), ...(imgs.length ? { images: imgs.map((x) => ({ mimeType: x.type, bufferView: view(x.data) })) } : {}), accessors: acc, bufferViews: views, buffers: [{ byteLength: o }] };
  const js = new TextEncoder().encode(JSON.stringify(out)), jn = (js.length + 3) & ~3, u = new Uint8Array(28 + jn + o), d = new DataView(u.buffer); [0x46546C67, 2, u.length, jn, 0x4E4F534A].forEach((v, i) => d.setUint32(i * 4, v, true)); u.fill(32, 20, 20 + jn); u.set(js, 20); d.setUint32(20 + jn, o, true); d.setUint32(24 + jn, 0x004E4942, true); for (const [p, b] of B) u.set(b, 28 + jn + p); return u.buffer;
}
/** ความเร็วเดินจริงของคลิปที่เดินอยู่กับที่ (หน่วย = ความยาวขาต่อวินาที) วัดจากเท้าข้างที่แตะพื้น */
export function strideOf(cans, fps) { const v = [], lo = { L: Math.min(...cans.map((k) => k.a.L[1])), R: Math.min(...cans.map((k) => k.a.R[1])) }; for (let i = 1; i < cans.length; i++) { const a = cans[i - 1].a, b = cans[i].a; for (const s of ['L', 'R']) if (Math.max(a[s][1], b[s][1]) < lo[s] + 0.05) v.push((a[s][2] - b[s][2]) * fps); } v.sort((x, y) => x - y); return v[v.length >> 1] || 0; }
/** ท่าจากคลัง → คลิปของโครง dst · ท่าที่พาตัวเลื่อนไปไกลถูกตรึงให้อยู่กับที่ เพราะเกมเป็นคนย้ายตัวละคร */
export function moveFor(src, dst) {
  const a = src.model, clip = src.clip, R = rigOf(dst), rd = R && reader(a, clip); if (!rd) return null; const F = Math.max(2, Math.round(clip.dur * 30) + 1), f = (F - 1) / Math.max(clip.dur, 0.01), K = Array.from({ length: F }, (_, i) => rd(Math.min(clip.dur - 1e-4, i / f))), h0 = K[0].h, off = (k) => Math.hypot(k.h[0] - h0[0], k.h[2] - h0[2]), walk = src.group === 'Locomotion', far = src.loop ? (walk && Math.max(...K.map(off)) > 1) : src.group !== 'Hit & death' && off(K[F - 1]) > 0.3;
  if (far) for (const k of K) { const x = k.h[0] - h0[0], z = k.h[2] - h0[2]; k.h = [h0[0], k.h[1], h0[2]]; for (const s of ['L', 'R']) k.a[s] = [k.a[s][0] - x, k.a[s][1], k.a[s][2] - z]; }
  const c = bakeClip(R, holdClear(R, K, src.loop), f, clip.dur); if (!c) return null; c.loop = src.loop; if (walk) { const v = Math.abs(strideOf(K, f)) * R.leg * (dst.scale || 1); if (v > 0.25) c.pace = v; }
  // โครงชื่อเดียวกันมีนิ้วครบ ใช้ท่านิ้วต้นฉบับ
  const fin = clip.ch.filter((q) => q.path === 'rotation' && /Hand(Thumb|Index|Middle|Ring|Pinky)/.test(q.node) && R.model.skin.names.has(q.node)); if (fin.length) { const s = new Set(fin.map((q) => q.node)); c.ch = [...c.ch.filter((q) => !s.has(q.node)), ...fin]; } return c;
}
