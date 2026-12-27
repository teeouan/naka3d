// ปุ่มของโหมดโชว์ท่า   node qa/shot.mjs 1280 720 "scene=show&fresh&strict&q=low&lock&tiny" qa/showui.js
export default async ({ page, ev, wait, shot }) => {
  const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) throw new Error('FAIL ' + t); }, W = await ev('innerWidth'), btn = (t) => ev(`(() => { const b = [...document.querySelectorAll('#sw .bt')].find((x) => x.textContent.startsWith('${t}')); if (!b) return false; b.click(); return true; })()`);
  await ev('__naka.play()'); for (let i = 0; i < 300 && !(await ev('!!__naka.G.show && !!__naka.G.B')); i++) await wait(200);
  ok(await ev('__naka.G.show && __naka.G.B.frames === 1513'), 'เข้าโหมดและอบท่าแล้ว');
  const t0 = await ev('__naka.G.t'); await wait(2500); ok((await ev('__naka.G.t')) !== t0, 'คอมโบเดินเอง');
  ok(await btn('หยุด'), 'กดหยุด'); await wait(600); const a = await ev('__naka.G.t'); await wait(1200); ok((await ev('__naka.G.t')) === a, 'หยุดจริง');
  await ev("(() => { const r = document.querySelector('#sw input'); r.value = 250; r.dispatchEvent(new Event('input', { bubbles: true })); })()"); ok(Math.abs((await ev('__naka.G.t')) - 3.15) < 0.05, 'เลื่อนเวลาได้');
  ok(await btn('ความเร็ว'), 'กดความเร็ว'); ok((await ev('__naka.G.rate')) === 0.5, 'ช้าครึ่งหนึ่ง'); ok(await btn('กล้อง'), 'กดกล้อง'); ok(!!(await ev('__naka.G.free')), 'กล้องหมุนเอง');
  for (const [t, k] of [['ดาบ', 'sword'], ['ธนู', 'bow'], ['ขวาน', 'axe'], ['ค้อน', 'hammer']]) { ok(await btn(t), 'กด' + t); await wait(500); ok((await ev('__naka.G.w')) === k, 'เปลี่ยนเป็น' + t); ok(await btn('ท่าชุด 1'), 'กดท่าชุด'); await wait(500); ok((await ev('__naka.G.w')) === k + '2' && (await ev('__naka.G.B.frames')) > 900, t + ' ชุดที่ 2'); }
  ok(await btn('หอก'), 'กลับมาหอก'); await wait(400); ok(await ev("document.querySelector('#sw .cb').disabled"), 'หอกมีชุดเดียว ปุ่มท่าชุดปิด');
  const box = await ev("(() => { const r = [...document.querySelectorAll('#sw .bt,#sw .stx,#sw input')].map((e) => e.getBoundingClientRect()); return { out: r.filter((q) => q.left < 0 || q.top < 0 || q.right > innerWidth || q.bottom > innerHeight).length, small: [...document.querySelectorAll('#sw .bt,#sw .stx')].filter((e) => e.getBoundingClientRect().height < 43).length, cut: [...document.querySelectorAll('#sw .bt')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent) }; })()"); console.log(JSON.stringify(box)); ok(!box.out && !box.small && !box.cut.length, 'ปุ่มอยู่ในจอ กดง่าย ข้อความไม่ขาด');
  await wait(800); await shot('showui-' + W); await ev("document.querySelector('#sw .stx').click()"); await wait(500); ok(!(await ev('__naka.playing')) && (await ev("document.getElementById('sw').hidden")), 'กลับไปแก้ฉากได้');
  await ev('__naka.play()'); await wait(1500); ok(await ev('__naka.G.show && __naka.playing'), 'เข้าใหม่ได้'); ok((await ev('__naka.R.gl.getError()')) === 0, 'ไม่มี error การ์ดจอ');
};
