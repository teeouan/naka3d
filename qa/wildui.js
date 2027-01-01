// ทุ่งอสูร: เปิดฉาก เล่นจริง ตีโดน ล้มได้ สลับเล่นเป็นอสูร และปราบครบแล้วชนะ   node qa/shot.mjs 1280 720 "fresh&strict&lock&q=low&scene=wild" qa/wildui.js
import assert from 'assert';
export default async ({ ev, shot, wait }) => {
  assert.equal(await ev('__naka.missing'), 0); await ev('__naka.play()'); await wait(2500); const n = await ev('__naka.G.en.length'); assert(n >= 10, 'อสูร ' + n); await shot('wild-play'); console.log('ผ่าน อสูร', n, 'ตัว');
  const st = () => ev(`__naka.G.en.map((e) => [e.char.rec.name, e.ai.st, +e.ai.hp.toFixed(1), e.p.every(Number.isFinite)])`); assert((await st()).every((x) => x[3]));
  const atk = await ev(`(() => { const g = __naka.G, e = g.en.find((x) => x.char.rec.name === 'นักล่าหงอนไฟ'); window.tg = e; g.P.ch.p[0] = e.ai.ch.p[0] + 1.6; g.P.ch.p[2] = e.ai.ch.p[2] + 0.2; g.P.ch.p[1] = e.ai.ch.p[1] + 0.1; window.hp0 = g.P.hp; return e.ai.st; })()`);
  await ev(`window.seen = new Set(); window.iv = setInterval(() => seen.add(tg.ai.st + ':' + (tg.anim.cur?.c?.name || '')), 30)`); await wait(6000); const hit = await ev('({ seen: [...seen], hp: __naka.G.P.hp, hp0 })'); await ev('clearInterval(iv)'); console.log('เริ่ม', atk, JSON.stringify(hit)); await shot('wild-fight'); assert(hit.seen.some((s) => /Attack/.test(s)), 'อสูรไม่โจมตี');
  await ev(`(() => { const g = __naka.G; for (const e of [...g.en]) if (!e.gone) g.wound(e, 999, [0, 0, 1], { own: g.P }); })()`); await wait(900); await shot('wild-down'); await wait(5000); console.log('ชนะ', await ev('__naka.G.won')); assert.equal(!!(await ev('__naka.G.won')), true); await ev('__naka.stop()');
  await wait(400); await ev('__naka.play()'); await wait(800); assert.equal(await ev(`__naka.G.swap('p_z_drake')`), true); await wait(600); assert.equal(await ev('__naka.G.P.char.rec.name'), 'มังกรถ่านไฟ'); console.log('ผ่าน เล่นเป็นมังกร');
  assert.equal(await ev('__naka.R.gl.getError()'), 0);
};
