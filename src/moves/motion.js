// ท่ากลางในแกนของตัวละคร ระยะเทียบความยาวขา มุมเป็นองศา
import { DEG, add, sub, mul, len, mix3, clamp, lerp, smooth, qAxis, qMul, qRot, qEuler } from '../engine/math.js'
import { HANDS, slerp, cleanAct } from '../engine/rig.js'
import { feetOf } from '../engine/gait.js'

export const WALKS = {
  valor: ['อกผายก้าวนำ', 'ฮีโร่ก้าวยาว กำหมัด แกว่งแขนเต็มช่วง'],
  iron: ['ย่ำเกราะเหล็ก', 'นักรบฐานกว้าง ยกเข่าแล้วทิ้งน้ำหนักลงทั้งตัว'],
  silk: ['เยื้องย่างบนเส้นไหม', 'นางแบบเชิดคาง วางเท้าชิดแนวกลาง สะบัดข้อมือ'],
  stalk: ['ย่องตามรอย', 'นักล่ากดสะโพกต่ำ ชูมือระวังภัย วางเท้าเบา'],
  swagger: ['โยกไหล่คุมซอย', 'นักเลงเดินโยนไหล่ข้างหนึ่ง อีกมือชูท้าทาย'],
  skip: ['เขย่งข้ามแอ่ง', 'เด็กเด้งซ้ำบนเท้าเดิมก่อนสลับข้าง เหวี่ยงแขนสูง'],
  limp: ['ฝืนก้าวกลับบ้าน', 'คนเจ็บหลบลงน้ำหนักขาขวา ลากเท้า แขนขวางอค้างข้างลำตัว'],
  mist: ['ลอยผ่านหมอก', 'นักเวทก้าวสั้น ตัวนิ่ง กางแขนผ่อนมือเหมือนลอยน้ำ']
}
export const JUMPS = {
  ascent: ['ทะยานนำศึก', 'เข่าซ้ายนำ หมัดขวาพุ่งขึ้นสวนกัน'],
  stride: ['ข้ามหุบผา', 'วิ่งส่งตัว เหยียดขาหน้า ทิ้งขาหลังเป็นแนวยาว'],
  coil: ['ขดเงา', 'นินจารวบเข่าคู่ ก้มตัว ศอกถอยหลัง'],
  cheer: ['ไชโยสุดเสียง', 'ดีดส้นคู่ ชูกำปั้นเหนือศีรษะ'],
  drift: ['ปีกเมฆ', 'นักเวทกางแขนระดับไหล่ ทอดปลายเท้าลง'],
  anvil: ['ทั่งตกพื้น', 'ร่างหนัก ยกเข่าคู่ง้างสองแขน แล้วทิ้งตัวลงฐานกว้างย่อลึก'],
  arch: ['คันศรกลางฟ้า', 'แอ่นอก หงายหน้า พับขาไปด้านหลัง แขนปาดลง'],
  star: ['ดาวกระจาย', 'เด็กกางแขนขาเป็นแฉกแล้วรวบกลับ']
}

const sides = [['L', 1], ['R', -1]]
const X = a => qAxis([1, 0, 0], a * DEG)
const Y = a => qAxis([0, 1, 0], a * DEG)
const Z = a => qAxis([0, 0, 1], a * DEG)
const cos = p => Math.cos(2 * Math.PI * p)
const sin = p => Math.sin(2 * Math.PI * p)
const wrap = p => p - Math.floor(p)
const hump = u => sin(clamp(u) / 2) ** 2

// วัดสองขาแยกกัน เก็บจุดผิวในแกนยืนเทียบข้อเท้าสำหรับกลิ้งส้นและปลายเท้า
function measure(R) {
  const F = feetOf(R)
  const local = v => mul(qRot(R.Ci, v), 1 / R.leg)
  const floor = -(R.model.lift || 0) / (R.model.scale || 1)
  return sides.map(([s, sign]) => {
    const [a, b, c] = ['th', 'ca', 'fo'].map(k => R.P0[R.j[k + s]])
    const hip = local(sub(a, R.P0[R.j.hips])), foot = local(sub(c, R.P0[R.j.hips]))
    const l = len(sub(b, a)) / R.leg, r = len(sub(c, b)) / R.leg
    const ah = (c[1] - floor) / R.leg, sole = []
    R.part.forEach((part, i) => {
      if (part !== 'fo' + s) return
      for (const p of R.pts[i] || []) {
        const v = qRot(R.G0[i], p.map((x, k) => x * R.S0[i][k]))
        sole.push(local(add(sub(R.P0[i], c), v)))
      }
    })
    if (!sole.length) sole.push([0, -ah, -F.hl], [0, -ah, F.fl])
    const front = Math.max(...sole.map(p => p[2]))
    function roll(angle) {
      const t = angle * DEG, sn = Math.sin(t), cs = Math.cos(t)
      const y = Math.max(...sole.map(p => sn * p[2] - cs * p[1])) - ah + 0.002
      const z = (angle > 0 ? front : -F.hl) * (1 - cs) + ah * sn
      return [0, y, z]
    }
    return { s, sign, hip, foot, l, r, roll, F }
  })
}

function torso(h, pelvis, chest, head, grip) {
  const hips = qEuler(pelvis), s3 = qEuler(chest)
  const q = { hips, s1: slerp(hips, s3, 0.33), s2: slerp(hips, s3, 0.67), s3, head: qEuler(head) }
  q.neck = slerp(s3, q.head, 0.55)
  return { h, q, a: {}, f: 0, g: { L: HANDS[grip][1], R: HANDS[grip][1] } }
}

// บานพับศอกอยู่ในระนาบของต้นแขน แม้ตอนกางแขนสูง
function arm({ q }, { s, sign }, yaw, [swing, out, elbow, wrist], shrug) {
  const plane = qMul(Y(yaw), qMul(X(-swing), Z(sign * out)))
  const bend = angle => qMul(qMul(plane, X(-angle)), Z(-90 * sign))
  q['cl' + s] = qMul(q.s3, Z(sign * shrug))
  q['up' + s] = bend(0)
  q['lo' + s] = bend(elbow)
  q['ha' + s] = q['sl' + s] = bend(elbow + wrist)
}

const socket = (o, leg) => add(o.h, qRot(o.q.hips, leg.hip))
// หาระดับสูงสุดจากระยะเอื้อมจริง เกลี่ยช่วงใกล้เหยียดสุดไม่ให้เข่าดีด
function limitHeight(o, leg, target) {
  const [x, y, z] = sub(target, socket(o, leg))
  const spare = y + Math.sqrt(Math.max(0, (leg.l + leg.r - 0.008) ** 2 - x*x - z*z))
  o.h[1] += (spare - Math.hypot(spare, 0.018)) / 2
}

// แก้สามเหลี่ยมในระนาบที่หันตามปลายเท้า ส่งทั้งมุมและหมุดให้ตัวอบ
function plant(o, { s, hip, foot, l, r }, { target, pitch, yaw }) {
  const v = sub(target, add(o.h, qRot(o.q.hips, hip)))
  const [x, y, z] = qRot(Y(-yaw), v), d = len(v)
  const plane = qMul(Y(yaw), Z(Math.atan2(x, -y) / DEG))
  const axis = Math.atan2(-z, Math.hypot(x, y)) / DEG
  const inner = (a, b) => Math.acos(clamp((a*a + d*d - b*b) / (2*a*d), -1, 1)) / DEG
  o.q['th' + s] = qMul(plane, X(axis - inner(l, r)))
  o.q['ca' + s] = qMul(plane, X(axis + inner(r, l)))
  o.q['fo' + s] = o.q['to' + s] = qMul(Y(yaw), X(pitch))
  o.a[s] = sub(target, foot)
}

function clip(name, time, loop, pose) {
  const n = Math.round(time * 60)
  const keys = Array.from({ length: n + 1 }, (_, i) => {
    const t = Math.round(1000 * time * i / n) / 1000
    return { t, ...pose(loop && i === n ? 0 : t / time) }
  })
  return cleanAct({ name, loop, keys })
}

// วินาทีต่อรอบ ก้าวเฉลี่ย สัดส่วนเหยียบ เอนอก ย่อ ขึ้นลง โยก บิดสะโพก บิดอก เอียง ยกเท้า ปลายเท้าถีบ
const walks = {
  valor:   [1.00, .74, .60,   4, .030, .028, .037, 10, 15,  4, .105, 24],
  iron:    [1.40, .59, .62,  11, .107, .055, .080,  6,  9,  5, .165, 13],
  silk:    [1.20, .68, .61,  -5, .018, .016, .070, 15,  8,  9, .075, 25],
  stalk:   [1.60, .55, .61,  31, .242, .018, .064, 11, 14,  6, .132, 10],
  swagger: [1.25, .63, .59,  -3, .074, .036, .088, 13, 21, 10, .103, 21],
  skip:    [1.10, .77, .44,  -6, .044, .062, .050, 11, 16,  6, .264, 24],
  limp:    [1.50, .41, .62,  20, .100, .022, .065,  5,  7,  5, .093, 16],
  mist:    [1.35, .33, .60,  -2, .029, .004, .015,  4,  5,  2, .048,  9]
}

function footPath(id, leg, phase) {
  const { s, sign, foot, roll, F } = leg
  const [, step, stance, , , , , , , , lift, push] = walks[id]
  const hurt = id === 'limp' && s === 'R', skip = id === 'skip'
  const p = wrap(phase - (s === 'L' ? 0 : id === 'limp' ? .56 : .5))
  const st = hurt ? .58 : stance, u = clamp((p - st) / (1 - st))
  const width = { silk: -Math.max(0, F.w - F.hw * 1.05), iron: .075, stalk: .028,
    swagger: .047, mist: -.025, limp: hurt ? .048 : 0 }[id] ?? 0
  const yaw = sign * ({ silk: 1, iron: 13, swagger: 11, stalk: 7 }[id] ?? 4)
  // เหยียบแล้วถอยด้วยความเร็วคงที่ ช่วงลอยเร่งผ่านใต้ลำตัวแล้วผ่อนรอรับน้ำหนัก
  const sweep = smooth(0, 1, u)
  const z = step * (st - 2*p + 2*sweep) + (id === 'limp' ? sign * .041 : 0)
  const toe = hurt ? 7 : push
  const hit = { stalk: 5, mist: 3, iron: -5 }[id] ?? (hurt ? -2 : -11)
  const pitch = skip ? toe * hump(u / .63) : p < st
    ? hit * (1 - smooth(0, .10, p)) + toe * smooth(st * .77, st, p)
    : lerp(toe, hit, smooth(.08, .86, u))
  const arc = hump(u + (id === 'iron' ? -.07 : .07) * sin(u / 2))
  const bounce = skip ? .107 * hump((p - .18) / .14) : 0
  const y = (hurt ? .036 : lift) * arc + bounce
  const x = sign * (width + (id === 'silk' ? .046 : .024) * arc)
  const target = add(add(foot, [x, y, z]), qRot(Y(yaw), roll(pitch)))
  return { target, pitch, yaw }
}

// แยกสำเนียงแขนตามบทบาท ค่าบวกคือเหวี่ยงไปหน้า กางออก พับศอก และงอข้อมือ
function gesture(id, p, sign) {
  const swing = lag => -sign * cos(p - .028 - lag)
  const a = swing(0), b = swing(.065), c = swing(.125)
  const drag = 14 * (c - b)
  switch (id) {
    case 'valor': return [32*a, 17, 34 + 16*b, drag]
    case 'iron': return [-13 + 14*a, 35 + 4*a, 53 + 9*b, -6 + drag]
    case 'silk': return [-7 + 19*a, 11 + 3*a, 17 + 7*b, -15 + 9*c]
    case 'stalk': return [4 + 24*a, 24, 83 + 17*b, -12 + drag]
    case 'swagger': return sign > 0
      ? [-16 + 19*a, 28, 106 + 13*b, 8*c]
      : [-18 + 32*a, 23 + 9*a, 22 + 11*b, drag]
    case 'skip': return [13 + 49*a, 34 + 20*cos(2*p - .5), 47 + 31*b, 2*drag]
    case 'limp': return sign > 0
      ? [-15 + 12*a, 25 + 5*a, 12 + 6*b, -9 + 6*c]
      : [-38 + 4*a, 14, 116 + 5*b, 12 + 3*c]
    case 'mist': return [-16 + 6*a, 61 + 4*b, 23 + 6*b, 21 + 6*c]
  }
}

export function walkAct(id, R) {
  const legs = measure(R)
  const [time, step, , lean, drop, bob, sway, twist, counter, tilt] = walks[id]
  const grip = { valor: 'fist', iron: 'fist', stalk: 'open', skip: 'open', mist: 'open' }[id] ?? 'relax'
  const act = clip(WALKS[id][0], time, true, p => {
    const beat = cos(2*(p - .075)), shift = cos(p - .26)
    const limp = id === 'limp' ? hump((p - .49) / .34) : 0
    const hop = id === 'skip' ? cos(4*p) : 0
    const yaw = -twist * cos(p + .035), bank = tilt * cos(p - .14)
    const cy = counter * cos(p - .017)
    const cr = (id === 'swagger' ? -14 : -.52*tilt) * cos(p - .18) - 11*limp
    const cx = lean + 84*bob*cos(2*(p - .14)) + 9*limp - 4*hop
    const h = [sway*shift + (id === 'limp' ? .035 : 0), -drop - bob*beat - .093*limp + .044*hop, 0]
    const head = id === 'limp' ? 29 + 4*limp : lean*.26 + 27*bob*cos(2*(p - .19))
    const o = torso(h, [lean*.3, yaw, bank], [cx, cy, cr], [head, .14*cy, cr*.18], grip)
    const feet = legs.map(leg => footPath(id, leg, p))
    legs.forEach((leg, i) => limitHeight(o, leg, feet[i].target))
    legs.forEach((leg, i) => {
      plant(o, leg, feet[i])
      const lift = id === 'swagger' ? 11 : id === 'iron' ? -4 : 3
      arm(o, leg, cy * .68, gesture(id, p, leg.sign), lift * leg.sign * sin(p - .04))
    })
    return o
  })
  act.speed = 2 * step / time
  return act
}

// ท่าค้างกลางอากาศ อก [ก้ม บิด เอียง] ขา [ยกต้นขา งอเข่า กาง จิกเท้า]
// แขนใช้ลำดับเดียวกับท่าเดิน ลงพื้นกำหนดระยะย่อและระยะกางเพิ่มจากท่ายืน
const jumps = {
  ascent: {
    up: .35, air: .80, land: .50, depth: .21, width: .025, grip: 'fist',
    chest: [12, 20, 8], legs: [[96, 108, 8, 23], [-9, 34, 3, 30]],
    arms: [[-51, 23, 51, -6], [122, 20, 40, 2]],
    start: [[21, 19, 64, 4], [-46, 21, 35, -9]], brace: [-31, 34, 56, -9]
  },
  stride: {
    up: .35, air: .70, land: .55, depth: .25, width: .02, grip: 'relax',
    chest: [24, 24, -6], legs: [[65, 24, 4, -8], [-39, 39, 7, 48]],
    arms: [[-68, 26, 27, -9], [65, 19, 52, 5]],
    start: [[32, 17, 63, 7], [-51, 20, 48, -9]], brace: [-44, 43, 30, -14]
  },
  coil: {
    up: .40, air: .65, land: .55, depth: .34, width: .045, grip: 'fist',
    chest: [39, -12, -6], legs: [[115, 127, 14, 31], [106, 133, 13, 37]],
    arms: [[-46, 38, 112, 7], [-36, 37, 116, 7]],
    start: [[25, 17, 42, -9], [37, 20, 35, -6]], brace: [18, 42, 38, 6]
  },
  cheer: {
    up: .35, air: .75, land: .50, depth: .17, width: .01, grip: 'fist',
    chest: [-13, 5, 7], legs: [[4, 73, 7, 45], [17, 89, 9, 48]],
    arms: [[148, 23, 28, 1], [145, 25, 30, 1]],
    start: [[-32, 22, 40, -9], [-39, 25, 43, -8]], brace: [-19, 34, 61, -12]
  },
  drift: {
    up: .45, air: 1.20, land: .55, depth: .12, width: 0, grip: 'open',
    chest: [-7, -10, -4], legs: [[-4, 39, 1, 32], [36, 65, -3, 36]],
    arms: [[-12, 87, 13, 22], [9, 78, 22, 24]],
    start: [[-29, 30, 24, -15], [-22, 35, 27, -15]], brace: [-16, 57, 23, 19]
  },
  anvil: {
    up: .40, air: .90, land: .55, depth: .44, width: .103, grip: 'fist',
    chest: [30, 6, 3], legs: [[98, 112, 25, -8], [94, 110, 25, -6]],
    arms: [[72, 52, 74, 0], [66, 54, 80, -3]],
    start: [[-48, 34, 46, -4], [-46, 32, 43, -4]], brace: [24, 42, 51, -12]
  },
  arch: {
    up: .40, air: .85, land: .55, depth: .23, width: .026, grip: 'open',
    chest: [-32, 14, -8], legs: [[-24, 84, 8, 62], [-36, 72, 10, 65]],
    arms: [[-33, 37, 16, -16], [-57, 29, 18, -11]],
    start: [[52, 22, 40, -9], [44, 25, 33, -9]], brace: [32, 26, 31, 10]
  },
  star: {
    up: .35, air: .70, land: .50, depth: .19, width: .05, grip: 'open',
    chest: [-4, 0, 0], legs: [[8, 13, 43, 22], [8, 13, 43, 22]],
    arms: [[6, 135, 10, -8], [6, 135, 10, -8]],
    start: [[-21, 12, 20, -9], [-21, 12, 20, -9]], brace: [-18, 27, 21, -14]
  }
}

// หาเป้าจากเส้นขากลางอากาศ เพื่อรวบข้อเท้ากลับสู่จุดรับน้ำหนักเดียวกันได้ทุกโครง
function flightFoot(o, leg, angles, wind, reach, roll, width, stagger) {
  const { sign, l, r, foot } = leg
  const [lift, bend, spread, point] = angles
  const yaw = sign * (5 + width * 60)
  const plane = qMul(Y(yaw), Z(sign * spread))
  const bone = (angle, length) => qRot(qMul(plane, X(angle)), [0, -length, 0])
  const thigh = -lift - wind * 2
  const air = add(socket(o, leg), add(bone(thigh, l), bone(thigh + bend + wind * 3, r)))
  const pitch = lerp(roll, point + wind * 3, reach)
  const ground = add(foot, [sign * width, 0, sign * stagger])
  const pivot = qRot(Y(yaw), leg.roll(pitch))
  const target = mix3(add(ground, pivot), air, reach)
  target[1] = Math.max(target[1], foot[1] + pivot[1] + .022 * reach)
  return { target, pitch, yaw }
}

function jumpPose(id, legs, stage, t) {
  const j = jumps[id], up = stage === 'up', land = stage === 'land'
  const wind = !land && !up ? sin(t) : 0
  const wave = !land && !up ? hump(t) : 0
  // สะโพกนำตอนถีบ ตามด้วยเข่าและข้อเท้า ตอนกลับแตะปลายเท้าก่อนลงส้น
  const reach = up ? smooth(.25, .97, t) : land ? 1 - smooth(0, .34, t) : 1
  const roll = up ? 16 * smooth(.155, .415, t) : land ? 15 * (1 - smooth(.34, .51, t)) : 0
  const take = up ? 1 - smooth(-.12, .26, t) : 0
  const sink = land ? smooth(.29, .54, t) * (1 - smooth(.54, .84, t)) : 0
  const recoil = land ? hump((t - .72) / .28) : 0
  const drive = up ? hump((t - .04) / .42) : 0
  const depth = .036 + .112*take - .014*drive + (j.depth - .036)*sink - .019*recoil
  const h = [0, -depth, -.12*sink - .034*take]
  const body = up ? smooth(.02, .80, t) : land ? 1 - smooth(.02, .48, t) : 1
  const chest = mix3([5 + 19*take + (10 + 52*j.depth)*sink - 4*recoil, 0, 0], j.chest, body)
  chest[0] += 2*wind
  chest[2] += 2*wave
  const [cx, cy, cz] = chest
  const o = torso(h, [cx*.32, -cy*.58, -cz*.39], chest, [cx*.36, cy*.12, cz*.22], j.grip)
  const stagger = id === 'stride' ? .12 : id === 'ascent' ? .065 : 0
  const feet = legs.map((leg, i) => flightFoot(o, leg, j.legs[i], wind * leg.sign, reach, roll, j.width, stagger))
  legs.forEach((leg, i) => limitHeight(o, leg, feet[i].target))
  legs.forEach((leg, i) => {
    plant(o, leg, feet[i])
    // กำหนดวงเหวี่ยงออกตัวและท่ารับน้ำหนักแยกกัน ปลายแขนตามไหล่ มือช้าสุด
    const ready = [-7, 17, 25, 0], aim = j.arms[i], start = j.start[i], brace = j.brace
    const values = aim.map((v, k) => {
      const lag = [0, .014, .055, .105][k]
      const flutter = [4, 5, 4, 6][k] * (wind*cos(lag) - 2*wave*sin(lag))
      if (up) return lerp(start[k], v, smooth(-.04 + lag, .84 + lag, t))
      if (!land) return v + flutter
      const u = t - lag
      const settle = lerp(brace[k], ready[k], smooth(.52, .89, u))
      return lerp(v, settle, smooth(.045, .52, u)) + (k === 0 ? 7*hump((u - .68)/.28) : 0)
    })
    arm(o, leg, cy*.68, values, 8*body - 6*sink + 2*wind)
  })
  return o
}

export function jumpActs(id, R) {
  const legs = measure(R)
  const make = (key, label) => clip(JUMPS[id][0] + ' · ' + label, jumps[id][key], key === 'air',
    t => jumpPose(id, legs, key, t))
  return { up: make('up', 'ถีบตัว'), air: make('air', 'กลางอากาศ'), land: make('land', 'รับน้ำหนัก') }
}
