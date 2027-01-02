// bake.mjs <slashfx folder> <out folder> [names] : sword slashes seen from straight above, as sheets a game can lay flat and turn.
// Drawn by slashfx (KanghyuckMoon, MIT, https://github.com/KanghyuckMoon/slashfx), its own browser build, run here in node.
// Each sheet: colour on the left half, coverage on the right half, both premultiplied; light without coverage survives that, in a PNG it would not.
import fs from 'fs'; import { createRequire } from 'module';
const [, , SRC, OUT, only] = process.argv, sharp = createRequire(process.env.MODS)('sharp');
const CELL = +(process.env.CELL || 192), NX = +(process.env.NX || 4), NY = +(process.env.NY || 4), SIZE = { arc: 2.9, ring: 3.6 }, MID = { arc: [0.5, 0.66], ring: [0.5, 0.5] }, Q = +(process.env.Q || 86), FMT = process.env.FMT || 'jpg';
const X = (await WebAssembly.instantiate(fs.readFileSync(`${SRC}/web/slashfx.wasm`), {})).instance.exports, enc = new TextEncoder();
const take = (n) => new Uint8Array(X.memory.buffer, X.out(), n).slice(), text = (n) => new TextDecoder().decode(take(n));
/** Blade going round the owner at the origin: from angle a to b (degrees, 0 = straight ahead = -z), tip at 1, hand at `grip`. */
export const path = ({ a, b, grip = 0.3, n = 13, swing = 0.24, life = 0.8, hit = 0.5 }) => {
  const S = 2.2, at = (k, r, y) => { const t = (a + (b - a) * k) * Math.PI / 180; return `[${(Math.sin(t) * r * S).toFixed(3)}, ${y}, ${(-Math.cos(t) * r * S).toFixed(3)}]`; };
  let s = `swing = ${swing}\nlife = ${life}\nhit = ${hit}\nplayer = [0.0, 0.0, 0.0]\ntarget = ${at(hit, 0.8, 0)}\n[camera]\neye = [0.0, 16.0, 0.02]\nlook_at = [0.0, 1.0, 0.0]\n`;
  for (let i = 0; i < n; i++) { const k = i / (n - 1); s += `[[key]]\nbase = ${at(k, grip, 1)}\ntip = ${at(k, 1, 1)}\n`; } return s;
};
export const PATHS = { arc: path({ a: 78, b: -78 }), ring: path({ a: 200, b: -200, n: 21, swing: 0.3 }) };
const SETS = JSON.parse(fs.readFileSync(process.env.SETS));
const SRGB = Array.from({ length: 256 }, (_, i) => { const v = i / 255; return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); });
fs.mkdirSync(OUT, { recursive: true }); const info = {};
for (const [name, { path: p, element }] of Object.entries(SETS)) {
  if (only && !only.split(',').includes(name)) continue;
  const t0 = Date.now(), AT = MID[p], WIDE = SIZE[p], P = enc.encode(PATHS[p]), E = enc.encode(element.endsWith('.toml') ? fs.readFileSync(`${SRC}/elements/${element}`, 'utf8') : element), at = X.room(P.length + E.length), M = new Uint8Array(X.memory.buffer); M.set(P, at); M.set(E, at + P.length);
  const bad = X.load(P.length); if (bad) throw new Error(name + ': ' + text(bad));
  const fr = new DataView(take(X.frame(CELL, CELL, NX, NY, false)).buffer), f = [0, 4, 8].map((o) => fr.getFloat32(o, true)), W = CELL * NX, H = CELL * NY, rgb = Buffer.alloc(W * 2 * H * 3);
  // every element in the same frame: the owner at AT, the picture WIDE blade lengths across, so the game needs no table
  { const j = JSON.parse(text(X.info(CELL, CELL, NX, NY, false, false, ...f))), k = j.metres[0] / 2.2 / WIDE, P = [0, 1].map((i) => j.player[i] * CELL * 2 + f[1 + i]); f[0] *= k; for (const i of [0, 1]) f[1 + i] = P[i] * k - AT[i] * CELL * 2; }
  for (let n = 0; n < NX * NY; n++) { const c = take(X.cell(CELL, CELL, NX, NY, false, false, ...f, n)), x0 = (n % NX) * CELL, y0 = Math.floor(n / NX) * CELL; for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) { const s = (y * CELL + x) * 4, d = ((y0 + y) * W * 2 + x0 + x) * 3, e = d + W * 3; for (let k = 0; k < 3; k++) { rgb[d + k] = c[s + k]; rgb[e + k] = SRGB[c[s + 3]]; } } }
  const j = JSON.parse(text(X.info(CELL, CELL, NX, NY, false, false, ...f)));
  // in blade lengths: how wide one picture is, and where in it the owner stands
  info[name] = { size: +(j.metres[0] / 2.2).toFixed(3), at: j.player.map((v) => +v.toFixed(4)), life: +(NX * NY / j.fps).toFixed(3), hit: j.hit_seconds };
  await sharp(rgb, { raw: { width: W * 2, height: H, channels: 3 } })[FMT === 'webp' ? 'webp' : 'jpeg'](FMT === 'webp' ? { quality: Q, smartSubsample: true } : { quality: Q, chromaSubsampling: '4:4:4' }).toFile(`${OUT}/${name}.${FMT}`);
  console.log(name, JSON.stringify(info[name]), (fs.statSync(`${OUT}/${name}.${FMT}`).size / 1024).toFixed(0) + ' KB', ((Date.now() - t0) / 1000).toFixed(1) + ' s');
}
fs.writeFileSync(`${OUT}/slash.json`, JSON.stringify({ cols: NX, rows: NY, sets: info }, null, 1));
