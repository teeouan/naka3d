// ผังท่าเรือ 42 (จากเกม dock42 ของเรา): b(x0,x1,z0,z1,สูง,วัสดุ,{y,tint}) · crate(x,z,ขนาด,y) · prop(ชนิด,x,z,หมุน90,y,สี)
export function layout({ b, bld, crate, prop }) {
  const OCHRE = '#e9c98f', TEAL = '#79aaa4', CORAL = '#d98f70', CREAM = '#efe3c9', SLATE = '#8fa0ad', RED = '#c9826a', MINT = '#a9c7b0', WHITE = '#ffffff'

  // ---- ขอบแผนที่ ----
  bld(-46, -14, -38, -32, 8.5, 'brick', WHITE); bld(-14, 12, -38, -32, 6.5, 'metal', TEAL, { sign: 'สถานีตำรวจน้ำ' }); bld(12, 38.5, -38, -32, 7.5, 'plaster', OCHRE)
  bld(-46, -38, -32, -6, 9.5, 'brick', '#e8c9b8'); bld(-46, -38, -6, 20, 7.2, 'metal', SLATE); bld(-46, -38, 20, 36, 7, 'plaster', MINT)
  bld(-38, -14, 32, 38, 7.5, 'plaster', CORAL); bld(-14, 12, 32, 38, 5.2, 'metal', '#b5715c', { sign: 'โกดัง 42' }); bld(12, 38.5, 32, 38, 8.5, 'brick', WHITE)
  b(38, 38.6, -32, 32, 1.05, 'concrete', { trim: 1 }); b(38, 38.6, -38, 38, 14, 'clip', { y: 1.05 })
  // ---- อาคารใน ----
  bld(-38, -14, 27, 32, 5.8, 'plaster', OCHRE); bld(14, 38, 27, 32, 6.2, 'plaster', TEAL)
  bld(-26, -4, 6, 20, 7.4, 'plaster', OCHRE, { sign: 'ร้านน้ำชา' }); bld(-26, -10, 3, 6, 5.2, 'plaster', CREAM)
  bld(4, 26, 8, 20, 8.2, 'brick', '#f0d0c0'); bld(10, 26, 3, 8, 5.6, 'brick', '#f0d0c0')
  bld(-16, -5, -20, -6, 7, 'plaster', TEAL); bld(-18, -10, -6, -3, 5, 'plaster', CREAM)
  bld(5, 14, -20, -6, 6.6, 'plaster', CORAL, { sign: 'ศุลกากร' }); bld(10, 18, -6, -3, 4.8, 'plaster', CREAM)
  bld(24, 26, -6, 3, 4.4, 'concrete', WHITE, { plain: 1 })
  bld(14, 38, -32, -28, 5.5, 'metal', RED); bld(-38, -16, -32, -28, 6, 'plaster', MINT)
  // ---- ทางยกระดับ (ชอร์ต) + บันได ----
  b(10, 24, -3, 3, 1.5, 'concrete', { trim: 1 }); b(18, 24, -8, -3, 1.5, 'concrete', { trim: 1 })
  for (let i = 0; i < 5; i++) b(5 + i, 6 + i, -1.6, 1.6, .3 * (i + 1) - .02, 'concrete', { step: 1 })
  for (let i = 0; i < 5; i++) b(18, 20.6, -13 + i, -12 + i, .3 * (i + 1) - .02, 'concrete', { step: 1 })
  b(10, 10.25, 1.6, 3, .9, 'concrete', { y: 1.5 }); b(10, 10.25, -3, -1.6, .9, 'concrete', { y: 1.5 })
  // ---- ประตูกลาง ----
  b(-5, -1.7, -6, -5.5, 4.2, 'plaster', { tint: CREAM }); b(1.7, 5, -6, -5.5, 4.2, 'plaster', { tint: CREAM }); b(-1.7, 1.7, -6, -5.5, 1.2, 'plaster', { y: 3, tint: CREAM })
  b(-5, -4, 13, 13.6, 3.4, 'plaster', { tint: OCHRE }); b(-4, -1.6, 13, 13.6, 3.4, 'plaster', { tint: OCHRE }); b(-1.6, 4, 13, 13.6, .8, 'plaster', { y: 2.9, tint: OCHRE }); b(3.2, 4, 13, 13.6, 3.4, 'plaster', { tint: OCHRE })
  // ---- โกดังอุโมงค์ (ทางไป B) ----
  const wh = { tint: SLATE, inside: 1 }
  b(-38, -34.6, 19.5, 20, 5.2, 'metal', wh); b(-30, -26, 19.5, 20, 5.2, 'metal', wh); b(-34.6, -30, 19.5, 20, 1.8, 'metal', { y: 3.4, ...wh })
  b(-38, -35.6, -6, -5.5, 5.2, 'metal', wh); b(-31, -26, -6, -5.5, 5.2, 'metal', wh); b(-35.6, -31, -6, -5.5, 1.8, 'metal', { y: 3.4, ...wh })
  b(-26.4, -26, -6, -2.6, 5.2, 'metal', wh); b(-26.4, -26, .2, 3, 5.2, 'metal', wh); b(-26.4, -26, -2.6, .2, 2.4, 'metal', { y: 2.8, ...wh })
  b(-26.4, -26, 3, 20, 5.2, 'metal', wh)
  for (const [z0, z1] of [[-6, -2.4], [-.6, 5.6], [7.6, 13.4], [15.2, 20]]) b(-38, -26, z0, z1, .3, 'metal', { y: 5.2, tint: '#7d8790', roof: 1 })
  b(-38, -33.6, -2.4, -.6, .3, 'metal', { y: 5.2, tint: '#7d8790', roof: 1 }); b(-30.4, -26, -2.4, -.6, .3, 'metal', { y: 5.2, tint: '#7d8790', roof: 1 })
  b(-38, -34, 5.6, 7.6, .3, 'metal', { y: 5.2, tint: '#7d8790', roof: 1 }); b(-29, -26, 13.4, 15.2, .3, 'metal', { y: 5.2, tint: '#7d8790', roof: 1 }); b(-38, -33, 13.4, 15.2, .3, 'metal', { y: 5.2, tint: '#7d8790', roof: 1 })
  for (const z of [-1.5, 6.6, 14.3]) b(-32.2, -31.8, z - .2, z + .2, 5.2, 'concrete', { col: 1 })
  // ---- ประตูด่าน CT / ข้างไซต์ ----
  b(14, 14.6, -28, -25.4, 3.2, 'concrete', { trim: 1 }); b(14, 14.6, -22, -20, 3.2, 'concrete', { trim: 1 })
  b(-16.6, -16, -28, -25.4, 3.2, 'concrete', { trim: 1 }); b(-16.6, -16, -22, -20, 3.2, 'concrete', { trim: 1 })
  b(-26, -23.4, -6, -5.5, 3.6, 'plaster', { tint: CREAM }); b(-20.6, -18, -6, -5.5, 3.6, 'plaster', { tint: CREAM }); b(-23.4, -20.6, -6, -5.5, .9, 'plaster', { y: 2.7, tint: CREAM })
  // ---- ไซต์ A: แท่นยก ----
  b(22, 32, -20.5, -12.5, .45, 'concrete', { trim: 1, site: 'A' })
  // ---- กล่องไม้ (ยิงทะลุได้) ----
  crate(24, -14.2, 1.3, .45); crate(24, -14.2, 1, 1.75); crate(25.35, -14.1, 1.3, .45); crate(30.6, -19, 1.4, .45); crate(29.1, -19.2, 1.4, .45); crate(30.4, -19, 1, 1.85)
  crate(35.9, -9.4, 1.4); crate(37.2, -9.6, 1.4); crate(37.1, -9.6, 1.1, 1.4); crate(16, -9, 1.3); crate(16.1, -23.2, 1.2)
  crate(-24.8, -13, 1.4); crate(-23.4, -13.2, 1.4); crate(-24.7, -13, 1.1, 1.4); crate(-31.6, -21.2, 1.4); crate(-31.6, -22.6, 1.4); crate(-36.6, -26, 1.5); crate(-35.1, -26.6, 1.3); crate(-36.7, -9, 1.3); crate(-18, -26.8, 1.3)
  crate(-8.8, 4.6, 1.3); crate(-7.4, 4.9, 1.1); crate(-8.8, 4.6, 1, 1.3); crate(8.7, 6.8, 1.4); crate(3.2, 10.6, 1.2); crate(-3.2, 17.6, 1.2); crate(-3.7, -10.4, 1.3); crate(4.1, -16.4, 1.2)
  crate(-28, 10.6, 1.4); crate(-28, 9.1, 1.4); crate(-28, 10, 1.1, 1.4); crate(-36.9, 3, 1.4); crate(-36.9, 4.5, 1.4); crate(-36.9, 3.4, 1.1, 1.4); crate(-29, -.5, 1.2); crate(-35, 17, 1.3)
  crate(-20, 21, 1.4); crate(-21.4, 20.9, 1.2); crate(20.6, 26, 1.4); crate(28.2, 14, 1.4); crate(28.1, 12.6, 1.2); crate(-15.2, -1.6, 1.2); crate(21, 2.2, 1.1, 1.5)
  // ---- ของประกอบฉาก ----
  prop('container', 36.6, 9, 0, 0, 0); prop('container', 36.6, 9.2, 0, 2.59, 2); prop('container', 28.9, 3.2, 1, 0, 1); prop('container', 30.6, 21.4, 1, 0, 3); prop('container', 35.6, -24.2, 0, 0, 4); prop('container', 27.6, -8.6, 1, 0, 2)
  prop('container', 16.2, -14.8, 0, 0, 0); prop('container', 24.4, -26.4, 1, 0, 3); prop('container', 24.4, -26.5, 1, 2.59, 1)
  prop('container', -36.6, -15, 0, 0, 1); prop('container', -36.6, -15, 0, 2.59, 4); prop('container', -21, -17.4, 1, 0, 0); prop('container', -28, -26.4, 1, 0, 2); prop('container', -18.6, 24.9, 1, 0, 4); prop('container', 9.6, 29.2, 1, 0, 1); prop('container', 9.6, 29.4, 1, 2.59, 0)
  prop('forklift', -30, 3.4, 0); prop('forklift', 20, 23, 1); prop('truck', -9.6, 28, 0); prop('cruiser', 9, -28.6, 1); prop('cruiser', -9, -29, 1); prop('cruiser', -1.2, -23, 1)
  prop('sandbag', 1, -9.4, 0); prop('sandbag', 33.4, 0, 0); prop('sandbag', -29.8, -11, 0); prop('sandbag', -7.4, -1.8, 1); prop('sandbag', 27, -21.6, 0); prop('sandbag', 32, 15.8, 0); prop('sandbag', 6, -24.6, 0)
  for (const [x, z, y, v] of [[-3.4, 9, 0, 0], [-2.7, 8.6, 0, 1], [13.2, 2.4, 1.5, 1], [22.8, -5, 1.5, 2], [37, -3, 0, 0], [36.4, -2.5, 0, 1], [-17, -9, 0, 2], [-17.1, -8.3, 0, 0], [-37.3, 10, 0, 1], [-37.3, 10.8, 0, 0], [-27, 17.6, 0, 2], [13, 21, 0, 0], [12.4, 21.6, 0, 1], [-12.8, 21, 0, 2], [31, -13.4, .45, 1], [-30, -14.6, 0, 1], [9.2, -4.8, 0, 2]]) prop('drum', x, z, 0, y, v)
  prop('barrier', -12, -22.6, 1); prop('barrier', 11.4, -22.4, 1); prop('barrier', 2.6, 21.6, 0); prop('barrier', -2.6, 21.6, 0); prop('barrier', 34.6, 24.6, 1); prop('barrier', -25, 24.6, 1)
  prop('sacks', -22.4, 1.9, 0); prop('sacks', 8.9, 3.6, 1); prop('sacks', -33.8, 8, 1); prop('dump', 25, 25.7, 0); prop('dump', -11.4, -30.7, 0); prop('supply', -14.2, 23.2); prop('supply', 27.6, -17.6, 0, .45); prop('ammo', -20, -10.6, 1); prop('ammo', 33.6, -15, 0)
  prop('stall', 6.4, 21.4, 0); prop('stall', -23, 26, 0)
  for (const [x, z] of [[-12.9, 8 - 13.4], [37.2, 17], [37.2, -19], [12.8, 31], [-15.2, 31 - 4.8], [15, -31]]) prop('palm', x, z, 0, 0, 0, 0)
}
