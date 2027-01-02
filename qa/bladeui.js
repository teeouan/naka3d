// ลานดาบห้าธาตุ: รอยฟันทุกธาตุตอนเล่นจริง ทั้งคอมโบและหมุนฟัน เป็นแถบภาพตามเวลา   node qa/shot.mjs 1280 720 "scene=blade&fresh&strict&lock&q=mid" qa/bladeui.js
import fs from 'fs'; import assert from 'assert';
export default async ({ page, ev }) => {
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await ev(`(()=>{const A=__naka;A.pause=true;A.play();window.adv=(n)=>{const R=A.R,f=R.render;R.render=(sc,c)=>R.camera(c,R.w/R.h);for(let i=0;i<n;i++)A.step(1/60);R.render=f};return 1})()`);
  await page.waitForFunction('__naka.R.slashes?.size===10', null, { timeout: 60000 });
  for (const k of (process.env.CUT || 'steel,fire,ice,volt,ghost').split(',')) {
    const u = await ev(`(()=>{const A=__naka,G=A.G,P=G.P,c=document.createElement('canvas');c.width=6*400;c.height=3*300;const x=c.getContext('2d');for(const e of A.W.ents)if(e.role==='enemy'){e.hidden=true;e.gone=true}G.en=[];P.char.cut='${k}';G.warp([0,3.05,1]);P.yaw=Math.PI;G.yaw=.5;G.pitch=.5;adv(30);
      const row=(r,go)=>{for(let w=0;w<90&&P.st==='atk';w++)adv(1);go();let t=0;while(!A.W.vfx.shots.length&&t++<60)adv(1);for(let i=0;i<6;i++){A.step(1e-4);const C=A.canvas,h=C.height*.8,w=h*4/3;x.drawImage(C,(C.width-w)/2,C.height*.12,w,h,i*400,r*300,400,300);adv(5)}adv(40)};
      const V=A.W.vfx;row(0,()=>G.swing(0,0,0));P.combo=0;G.swing(0,0,0);adv(18);V.reset();row(1,()=>{P.st='move';P.combo=1;G.swing(0,0,0)});row(2,()=>{P.st='move';G.swing(0,0,0,P.mv.sp)});return c.toDataURL('image/jpeg',.9)})()`);
    fs.writeFileSync(`qa/shots/blade-${k}.jpg`, Buffer.from(u.split(',')[1], 'base64')); assert.equal(await ev('__naka.R.gl.getError()'), 0, k); console.log('ผ่าน', k);
  }
  assert.deepEqual(errs, []);
};
