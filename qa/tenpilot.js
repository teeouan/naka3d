// ผู้เล่นอัตโนมัติฝีมือดี: กดเร็ว เล็งหนีคู่แข่ง สลับลูก ใช้ไม้ตายเมื่อเต็ม · ใช้สถานะเกมอย่างเดียวจึงเล่นซ้ำได้ผลเดิม
export function pilot(G) {
  const M = G.M, o = { x: 0, y: 0, press: null }; if (!M || G.phase !== 'play' || G.rp?.on) return o; const p = M.P[0], q = M.P[1], h = (k) => Math.abs(Math.sin((M.rally + 1) * 12.9898 + M.sc.pts[0] * 3.1 + M.sc.pts[1] * 7.7 + k) * 43758.5) % 1;
  if (M.sv === 0 && M.phase === 'serve' && M.wait > 0.9) o.press = 'top'; else if (M.sv === 0 && (M.phase === 'toss' || M.phase === 'srvhit')) { o.x = h(1) < 0.5 ? -0.8 : 0.8; if (M.phase === 'toss' && M.tt > 0.74 + (h(2) - 0.5) * 0.12) o.press = 'top'; }
  else if (M.phase === 'rally' && M.last === 1) { const pl = M.plan(p); if (p.ch || p.sw) { o.x = (q.x > 0.4 ? -1 : q.x < -0.4 ? 1 : h(3) < 0.5 ? -1 : 1) * (0.55 + h(4) * 0.4); o.y = h(5) < 0.3 ? -0.7 : 0.5; } else if (pl && pl[0] - M.t < 0.75) o.press = p.en >= 1 ? 'super' : Math.abs(q.z) < 6 && h(6) < 0.5 ? 'lob' : Math.abs(q.z) > 12.6 && Math.abs(pl[2]) < 12 && h(7) < 0.35 ? 'drop' : h(8) < 0.2 ? 'slice' : 'top'; }
  return o;
}
