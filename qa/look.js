// ถ่ายภาพหลายมุม: หยุดลูปหลักแล้วสั่งทีละเฟรม
export default async ({ ev, shot }) => {
  await ev('__naka.pause=true'); const go = (js) => ev(`(()=>{const a=__naka,e=a.ed,G=a.G;${js};a.step(1/60);a.step(1/60);return JSON.stringify({...a.R.stat,hp:G.P?.hp,p:G.P?.ch.p.map(v=>+v.toFixed(1))})})()`);
  await go(''); await shot('ed'); await go("e.piv=[14,5,36];e.dist=17;e.yaw=2.7;e.pitch=.35;e.select(a.W.ents.find(x=>x.k==='building_tavern_blue'));e.setTool('move')"); await shot('ed-sel');
  await go("e.select([]);e.setTool('terrain');a.scene.brush={x:0,z:30,r:7};e.piv=[0,3,30];e.dist=30"); await shot('ed-ter'); await go("e.setTool('select');a.play()"); const sim = (n, i = '{}') => `for(let q=0;q<${n};q++)G.update(1/60,{x:0,y:0,hit:{},...${i}})`; await go(sim(40)); await shot('p-start');
  await go(`G.P.ch.p=[4,3.4,38];G.yaw=0.15;${sim(50, '{y:1,sprint:1}')}`); await shot('p-run'); await go(`G.P.ch.p=[38,8.4,-13];G.yaw=0.1;G.pitch=.25;G.P.inv=99;${sim(60, '{y:.4}')};${sim(15, '{hit:{attack:1}}')}`); await shot('p-fight');
  await go(`G.P.ch.p=[-29,13,-26];G.yaw=.35;G.pitch=.05;${sim(30)}`); await shot('p-castle'); await go(`a.W.env.hour=21;G.P.ch.p=[-41,5,36];G.yaw=1.2;G.pitch=.2;${sim(30)}`); await shot('p-night'); await go(`a.W.env.hour=6.3;G.P.ch.p=[2,2.2,71];G.yaw=-2.2;G.pitch=.1;${sim(30)}`); await shot('p-dawn');
};
