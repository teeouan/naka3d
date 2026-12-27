// หน้าจอโหมดฝ่าฝูง: ต่อจาก HUD ผจญภัย เพิ่มลูกแก้วเลือดมานา แถบคาถา เวลา เลขดาเมจ และการ์ดพร
import { h, icon } from '../editor/dom.js';
import { cross, dot, norm, sub, clamp } from '../engine/math.js';
import { SPELLS, PERKS, need } from './data.js';
const put = (e, t) => { if (e.textContent !== t) e.textContent = t; }, clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function swarmHud(app) {
  const base = app.hud, I = app.input, B = Object.getPrototypeOf(base), H = Object.create(base), orb = (c, t) => { const f = h('s'), b = h('b'), e = h('div.ho.' + c, { role: 'img' }, f, b); return { e, set: (v, m) => { f.style.height = clamp(v / m) * 100 + '%'; put(b, String(Math.ceil(v))); e.setAttribute('aria-label', `${t} ${Math.ceil(v)} จาก ${m}`); } }; };
  const life = orb('l', 'พลังชีวิต'), mana = orb('m', 'มานา'), sl = SPELLS.map((s, i) => { const cd = h('i'), n = h('b'), e = h('button', { type: 'button', title: s.name, 'aria-label': `${s.name} ใช้มานา ${s.mp}`, style: '--c:' + s.c }, icon(s.ic), h('span', null, s.name), cd, n, !app.touch && h('kbd', null, String(i + 1))); e.addEventListener('pointerdown', (x) => { x.preventDefault(); I.hit.cast = i + 1; }); return { e, cd, n }; });
  const time = h('b'), kills = h('span'), lv = h('b'), xp = h('s'), nums = h('div.hn', { 'aria-hidden': 'true' }), top = h('div.ht', null, h('div.hl', null, lv), h('div', null, time, h('i', null, xp)), kills), bar = h('div.hb', null, life.e, h('div.hs', null, sl.map((x) => x.e)), mana.e); let cards = null; const pops = [];
  const box = h('div', { id: 'hz', hidden: true }, nums, top, bar); document.body.insertBefore(box, document.getElementById('load'));
  const close = () => { cards?.remove(); cards = null; base.root.classList.remove('pk'); box.classList.remove('pk'); }, veil = () => { base.root.classList.add('pk'); box.classList.add('pk'); };
  return Object.assign(H, {
    show(on) { B.show.call(this, on); box.hidden = !on; base.root.classList.toggle('hz', on); if (!on) { close(); nums.replaceChildren(); pops.length = 0; } },
    start(g) { close(); box.classList.remove('over'); this.level(g); this.say(app.touch ? 'รอดให้ครบเวลา แตะรูปคาถาเพื่อร่าย' : 'รอดให้ครบเวลา กด 1–4 เพื่อร่ายคาถา', 4); },
    hp(P) { life.set(P.hp, P.max); }, dead() { },
    level(g) { put(lv, String(g.lv)); lv.parentNode.setAttribute('aria-label', 'ระดับ ' + g.lv); xp.style.width = g.xp / need(g.lv) * 100 + '%'; },
    deny(i) { const e = sl[i].e; e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); },
    /** เลขดาเมจลอยขึ้นจากจุดในฉาก */
    pop(p, n, big, who) { const o = pops.find((x) => x.who === who && x.t > 0.3); if (o) { o.n += n; o.t = Math.max(o.t, 0.6); put(o.e, String(o.n)); if (o.n >= 15) o.e.className = 'g'; return; } let q = pops.find((x) => x.t <= 0); if (!q) { if (pops.length >= 28) return; q = { e: h('b') }; pops.push(q); nums.append(q.e); } Object.assign(q, { p, n, who, t: 0.75 }); put(q.e, String(n)); q.e.className = big ? 'g' : ''; },
    /** การ์ดพรสามใบ */
    offer(g) {
      close(); veil(); cards = h('div.hc', { role: 'dialog', 'aria-label': 'เลือกพร' }, h('h2', null, 'ระดับ ' + g.lv), h('p', null, 'เลือกพรหนึ่งอย่าง'), h('div', null, g.pick.map((k, i) => { const [t, d, ic, , max] = PERKS[k]; return h('button', { type: 'button', onclick: () => g.take(i) }, icon(ic), h('b', null, t), h('span', null, d), h('small', null, `มีแล้ว ${g.boons[k] || 0}/${max}`), !app.touch && h('kbd', null, String(i + 1))); }))); box.append(cards); if (document.pointerLockElement) document.exitPointerLock();
    },
    taken() { close(); if (!app.touch && app.playing && I.on) I.lock(); },
    win(g, t) { close(); veil(); box.classList.add('over'); B.win.call(this, g, t); },
    tick(g, dt) {
      B.tick.call(this, g, dt); put(time, clock(g.left)); put(kills, `ปราบ ${g.kills}`); mana.set(g.mp, g.st.mp); life.set(g.P.hp, g.P.max); sl.forEach((x, i) => { const c = g.cds[i], k = SPELLS[i].cd * g.st.haste; x.cd.style.height = clamp(c / k) * 100 + '%'; put(x.n, c > 0 ? (c < 1 ? c.toFixed(1) : String(Math.ceil(c))) : ''); x.e.classList.toggle('off', c > 0 || g.mp < SPELLS[i].mp); });
      const c = g.cam, r = norm(cross(c.dir, [0, 1, 0])), u = cross(r, c.dir), w = innerWidth, y = innerHeight, f = 1 / Math.tan(c.fov / 2); for (const q of pops) { if (q.t <= 0) continue; q.t -= dt; const v = sub(q.p, c.p), z = dot(v, c.dir); if (q.t <= 0 || z < 0.5) { q.t = 0; q.e.style.opacity = 0; continue; } const X = w / 2 + dot(v, r) / z * f * y / 2, Y = y / 2 - dot(v, u) / z * f * y / 2 - (0.75 - q.t) * 60; q.e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-50%)`; q.e.style.opacity = Math.min(1, q.t * 4); }
    },
  });
}
