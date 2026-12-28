// เล่นจริงด้วยตัวที่ปั้นทีละห้าตัว: เดิน วิ่ง คอมโบ ไม้ตาย (set=ro|men|town)   node qa/shot.mjs 1280 720 "fresh&strict&lock&q=low&scene=demo&me=rin" qa/roplay.js
import assert from 'assert'; import fs from 'fs';
export default async ({ ev }) => {
  fs.mkdirSync('qa/shots', { recursive: true });
  await ev(`(() => { const A = __naka; A.pause = true; if (!A.playing) A.play(); window.inp = () => ({}); A.input.read = () => ({ x: 0, y: 0, hit: {}, ...inp() }); window.go = (s) => { const R = A.R, f = R.render; R.render = (sc, cam) => R.camera(cam, R.w / R.h); for (let i = 0; i < s * 60; i++) A.step(1 / 60); R.render = f; }; window.cv = document.createElement('canvas'); cv.width = 640 * 5; cv.height = 360 * 2; go(.4); })()`);
  const SETS = { ro: ['rin', 'vela', 'tarn', 'muk', 'ngao'], men: ['kla', 'akki', 'phupha', 'singh', 'yod'], town: ['nuan', 'thian', 'mung', 'yaibua', 'tonhom'] }, set = await ev(`new URLSearchParams(location.search).get('set') || 'ro'`);
  for (const [i, k] of SETS[set].entries()) {
    const r = await ev(`(() => { const A = __naka, G = A.G; G.swap('p_${k}'); inp = () => ({}); go(.3); const P = G.P, a = [...P.ch.p], seen = new Set(), snap = (r) => { A.step(0.0001); A.R.gl.finish(); cv.getContext('2d').drawImage(A.canvas, ${i} * 640, r * 360, 640, 360); }, ok = () => P.anim.pal.every(Number.isFinite); inp = () => ({ y: 1, sprint: 1 }); go(1); snap(0); const far = Math.hypot(P.ch.p[0] - a[0], P.ch.p[2] - a[2]); inp = () => ({}); go(.6); let n = 0; inp = () => (n++ % 14 === 0 ? { hit: { attack: 1 } } : {}); for (let j = 0; j < 40; j++) { go(.05); seen.add(P.anim.cur.c.name); if (j === 5) snap(1); } n = 0; inp = () => (n++ < 50 ? { atk: true } : {}); go(1.1); seen.add(P.anim.cur.c.name); inp = () => ({}); go(1.2); return { me: P.char.mon, far, seen: [...seen], ok: ok() }; })()`);
    console.log(k, r.far.toFixed(1), 'ม.', r.seen.join(' ')); assert.equal(r.me, k); assert(r.far > 2, k + ' ไม่เดิน'); assert(r.seen.length >= 3, k + ' ท่าโจมตีไม่ครบ'); assert(r.ok, k + ' โครงเสีย');
  }
  fs.writeFileSync(`qa/shots/${set}-play.png`, Buffer.from((await ev(`cv.toDataURL('image/png')`)).split(',')[1], 'base64')); assert.equal(await ev('__naka.R.gl.getError()'), 0); console.log('ผ่าน เล่นจริงชุด ' + set);
};
