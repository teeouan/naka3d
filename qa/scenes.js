// เปิดทุกฉากตัวอย่าง กดเล่น แล้วถ่ายภาพ (เลือกบางฉากด้วย SCENES=tennis,show)   node qa/shot.mjs 1280 720 "fresh&strict&lock&q=low" qa/scenes.js
import assert from 'assert';
export default async ({ page, ev, shot, wait }) => {
  const base = page.url().split('?')[0], miss = []; page.on('response', (r) => { if (r.status() >= 400) miss.push(r.status() + ' ' + r.url()); });
  for (const s of (process.env.SCENES || 'demo,lab,hero,zombie,fps,dark,horde,tennis,show,clay,glide,strike,duel,legion,wild,craft,swarm,rally,village,square,side,pixel,garden,yard,market,sport,pose,climb,work,vfx,blade,maze,blank').split(',')) {
    await page.goto(`${base}?fresh&strict&lock&q=low&scene=${s}`); await page.waitForFunction('window.__ready||window.__err', null, { timeout: 150000 }); assert.equal(await ev('window.__err'), undefined);
    assert.equal(await ev('__naka.missing'), 0, s + ' ของในฉากไม่ครบ'); await wait(1500); await shot('open-' + s);
    if (s !== 'blank') { await ev('__naka.play()'); await wait(3000); assert.equal(await ev('__naka.playing'), true, s + ' เล่นไม่ได้'); await shot('open-' + s + '-play'); await ev('__naka.stop()'); }
    console.log('ผ่าน', s);
  }
  assert.deepEqual(miss, []);
};
