// หน้าจอบทสนทนาในฉากหมู่บ้าน   node qa/shot.mjs 1280 720 "fresh&strict&lock&q=low&scene=village" qa/talkui.js
import assert from 'assert'; import fs from 'fs';
export default async ({ ev, shot: raw }) => {
  // เบราว์เซอร์ไม่มี GPU ประกอบผืน WebGL ไม่ทันเวลา จึงวางภาพนิ่งแทนผืนวาดแล้วค่อยถ่ายหน้า
  const shot = async (n) => { await ev(`(async () => { const c = __naka.canvas; __naka.step(0.0001); const i = new Image(); i.id = 'still'; i.src = c.toDataURL('image/png'); await i.decode(); i.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:0'; c.before(i); c.style.display = 'none'; })()`); await raw(n); await ev(`document.getElementById('still').remove(); __naka.canvas.style.display = ''`); };
  const tag = await ev('innerWidth'), snap = async (n) => { const u = await ev(`(() => { __naka.step(0.0001); return __naka.canvas.toDataURL('image/png'); })()`); fs.writeFileSync(`qa/shots/tk-${n}-${tag}.png`, Buffer.from(u.split(',')[1], 'base64')); };
  await ev(`(() => { const A = __naka; A.pause = true; A.play(); window.go = (s) => { for (let i = 0; i < s * 30; i++) A.step(1 / 30); }; window.near = (n) => { const e = A.W.ents.find((q) => q.name === n), a = e.rot[1] * Math.PI / 180, x = e.c[0] + Math.sin(a) * 1.6, z = e.c[2] + Math.cos(a) * 1.6; A.G.endTalk(); A.G.warp([x, A.W.terrain.height(x, z) + 0.1, z]); go(0.4); A.G.talk(e); go(1.4); return !!A.G.tk; }; go(0.5); })()`);
  await snap('view');
  assert(await ev(`near('ยายจันทร์')`), 'เริ่มคุยไม่ได้');
  const box = () => ev(`(() => { const d = document.querySelector('#hud .dl'), r = d.getBoundingClientRect(), b = [...d.querySelectorAll('.dla button')].map((x) => x.getBoundingClientRect()); return { hid: d.hidden, in: r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1, n: b.length, h: Math.min(...b.map((x) => x.height)), face: !!d.querySelector('.dlf canvas'), text: d.querySelector('p').textContent, r: [r.left, r.top, r.right, r.bottom].map(Math.round) }; })()`);
  let q = await box(); console.log(JSON.stringify(q)); assert(!q.hid && q.in && q.n >= 2 && q.h >= 43 && q.face && q.text, 'กล่องบทสนทนา'); await shot('tk-ask-' + tag);
  await ev(`document.querySelector('.dla button').click(); go(0.3)`); const w = await box(); assert.notEqual(w.text, q.text, 'กดตัวเลือกแล้วต้องตอบ'); assert(await ev(`!!document.querySelector('.dla .old')`), 'ป้ายถามแล้ว'); await shot('tk-answer-' + tag);
  await ev(`__naka.G.endTalk(); go(0.2)`); assert((await box()).hid, 'ปิดกล่อง'); assert.equal(await ev('__naka.R.gl.getError()'), 0); console.log('ผ่าน หน้าจอบทสนทนา ' + tag);
};
