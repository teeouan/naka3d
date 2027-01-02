// ภาพคอมโบดาบคู่ตามเวลา เดินเฟรมเองไม่ขึ้นกับความเร็วเครื่อง   T=0.95,5 NAME=tw node qa/shot.mjs 960 540 "scene=show&fresh&strict&lock&q=high" qa/twinui.js
export default async ({ ev, wait, shot }) => {
  await ev(`(()=>{const a=__naka;a.pause=true;a.play();a.G.pick('twin')})()`); await wait(300);
  for (const t of (process.env.T || '0.6,0.95,1.5,2,2.72,3.3,4,4.4,5,6,6.345,6.6,8,8.6,10').split(',')) {
    await ev(`(()=>{const a=__naka,G=a.G,R=a.R,f=R.render;G.seek(Math.max(0,${t}-.3));G.paused=false;a.fx.l.length=0;R.render=(sc,cam)=>R.camera(cam,R.w/R.h);let n=0;while(G.t<${t}-.004&&n++<400){a.time+=1/120;a.step(1/120)}R.render=f;a.hud.tw.idle=9;const u=G.update;G.update=function(d,i){this.paused=true;const r=u.call(this,d,i);this.paused=false;return r};a.step(.0001);G.update=u})()`);
    console.log(t, await ev(`JSON.stringify([__naka.G.t.toFixed(3),__naka.R.gl.getError()])`)); await wait(120); await shot((process.env.NAME || 'tw') + '-' + t);
  }
};
