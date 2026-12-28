// ตรวจคลิปที่อบแล้วด้วยตัวเล่นของเกมทุกเฟรม รันด้วย node qa/motion.test.mjs
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { World } from '../src/engine/world.js'
import { Animator } from '../src/engine/anim.js'
import { loadLibrary } from '../src/game/library.js'
import { rigOf, bakeAct, cleanAct, fk, lows, toCan, ROLES } from '../src/engine/rig.js'
import { clamp, DEG, dot, len, mix3, mul, qMul, qConj, qRot, sub } from '../src/engine/math.js'
import { WALKS, JUMPS, walkAct, jumpActs } from '../src/moves/motion.js'

const W = new World()
await loadLibrary(W, null, async f => {
  const b = fs.readFileSync('web/assets/' + (f.includes('.') ? f : f + '.glb'))
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
})
const models = ['nara', 'kiri', 'kla', 'rin', 'mung', 'tonhom']
for (const group of [WALKS, JUMPS]) {
  assert.equal(Object.keys(group).length, 8)
  for (const id in group) assert.match(id, /^[a-z]+$/)
}
const sides = [['L', 1], ['R', -1]]
const relative = (a, b) => qMul(qConj(a), b)
function angle(a, b) {
  const [x, y, z, w] = relative(a, b)
  return 2 * Math.atan2(Math.hypot(x, y, z), Math.abs(w)) / DEG
}
const seam = (a, b) => Math.max(...ROLES.map(k => angle(a.q[k], b.q[k])),
  ...a.joints.map((q, i) => angle(q, b.joints[i])))
const stats = {}, errors = new Set()
let model, id
function check(ok, why) {
  if (!ok) errors.add([model, id, why].join(' '))
}

function play(R, act) {
  const clip = bakeAct(R.model, cleanAct(act))
  const A = new Animator(R.model, { clip })
  A.play('clip', { loop: false })
  const frames = []
  assert.ok(Math.abs(Math.round(clip.dur * 60) - clip.dur * 60) < 1e-6)
  for (let i = 0; i <= Math.round(clip.dur * 60); i++) {
    A.cur.t = i / 60
    A.update(0)
    const { P, G } = fk(R.J, A.t, A.r, A.s)
    const pose = toCan(R, A.t, A.r, A.s)
    const pos = k => mul(qRot(R.Ci, P[R.j[k]]), 1 / R.leg)
    const joints = Array.from({ length: R.n }, (_, j) => Array.from(A.r.subarray(j*4, j*4+4)))
    frames.push({ ...pose, pos, joints, low: lows(R, P, G) })
  }
  return frames
}

// เทียบความเร็วเชิงมุมสองช่วงติดกัน รวมเฟรมที่คร่อมรอยต่อ
function acceleration(a, b, c) {
  return angle(relative(a, b), relative(b, c))
}
function inspect(frames, loop, m) {
  const n = frames.length - 1
  if (loop) {
    m.seam = Math.max(m.seam, seam(frames[0], frames[n]))
    check(len(sub(frames[0].h, frames[n].h)) < .001, 'สะโพกวนไม่สนิท')
  }
  for (let i = 0; i <= n; i++) {
    const { q, pos, low } = frames[i]
    m.floor = Math.min(m.floor, ...Object.values(low))
    m.head = Math.max(m.head, angle(q.s3, q.neck), angle(q.s3, q.head))
    for (const [s, sign] of sides) {
      const elbow = relative(q['up'+s], q['lo'+s])
      const knee = relative(q['th'+s], q['ca'+s])
      check(elbow[1]*sign*elbow[3] < 0 && knee[0]*knee[3] >= 0, 'งอผิดด้าน')
      const e = angle(q['up'+s], q['lo'+s])
      m.elbow = Math.max(m.elbow, e)
      m.min = Math.min(m.min, e)
      m.knee = Math.max(m.knee, angle(q['th'+s], q['ca'+s]))
      m.wrist = Math.max(m.wrist, angle(q['lo'+s], q['ha'+s]))
      // ตรวจแนวแขนกับแกนลำตัว ขนาดขึ้นกับช่วงไหล่จริง
      const hip = pos('hips'), shoulder = pos('up'+s)
      const mid = mix3(pos('upL'), pos('upR'), .5), spine = sub(mid, hip)
      const radius = len(sub(shoulder, mid)) * .8
      const elbowPos = pos('lo'+s)
      for (const end of [shoulder, pos('ha'+s)]) {
        for (let j = 0; j <= 8; j++) {
          const p = mix3(elbowPos, end, j/8)
          const u = clamp(dot(sub(p, hip), spine) / dot(spine, spine))
          check(len(sub(p, mix3(hip, mid, u))) >= radius, 'แขนตัดลำตัว')
        }
      }
    }
    if (i === n || (!i && !loop)) continue
    const a = frames[i ? i-1 : n-1], b = frames[i], c = frames[i+1]
    for (const k of ROLES) m.acc = Math.max(m.acc, acceleration(a.q[k], b.q[k], c.q[k]))
    b.joints.forEach((v, j) => {
      m.acc = Math.max(m.acc, acceleration(a.joints[j], v, c.joints[j]))
    })
  }
}

// วัดความเร็วคงเหลือในโลกทั้งแกนข้างและหน้า ไม่หักล้างความคลาดเคลื่อนข้ามเฟรม
const stance = { valor: .60, iron: .62, silk: .61, stalk: .61, swagger: .59, skip: .44, limp: .62, mist: .60 }
function checkFeet(frames, speed, m) {
  const n = frames.length - 1
  // ผิวเท้าเผื่อพื้น .002 บวกความคลาดจากการปัดเศษคีย์ .0003
  const ground = y => Math.abs(y) <= .0023
  const contact = frames.slice(0, n).map(f => [ground(f.low.foL), ground(f.low.foR)])
  if (id === 'skip') {
    check(contact.some(([a, b]) => !a && !b), 'ไม่มีช่วงเด้งพ้นพื้น')
  } else {
    check(contact.every(([a, b]) => a || b), 'ขาดเท้ารับน้ำหนัก')
    check(contact.some(([a, b]) => a && b), 'ไม่มีช่วงสองเท้า')
  }
  for (const [s] of sides) {
    const hurt = id === 'limp' && s === 'R'
    const start = s === 'L' ? 0 : hurt ? .56 : .5
    const st = hurt ? .58 : stance[id]
    const down = contact.map(c => c[s === 'L' ? 0 : 1])
    const strikes = down.filter((v, i) => v && !down[(i+n-1)%n]).length
    check(strikes === (id === 'skip' ? 2 : 1), 'จำนวนครั้งที่วางเท้า ' + s)
    if (id !== 'skip') {
      const fraction = down.filter(Boolean).length / n
      check(fraction >= .58 && fraction <= .64, 'สัดส่วนเหยียบ ' + s + ' ' + fraction)
    }
    const planted = p => id === 'skip' ? (p > .035 && p < .15 || p > .35 && p < .41) : p > st*.18 && p < st*.74
    let count = 0, maxLift = 0
    for (let i = 1; i <= n; i++) {
      const p = ((i-.5)/n + 1 - start) % 1
      const f = frames[i], prev = frames[i-1]
      maxLift = Math.max(maxLift, f.low['fo'+s])
      if (!planted(p)) continue
      count++
      const [x, , z] = mul(sub(f.pos('fo'+s), prev.pos('fo'+s)), 60 / speed)
      m.slide = Math.max(m.slide, Math.hypot(x, z + 1)*100)
      check(ground(f.low['fo'+s]), 'เท้าไม่ติดพื้น')
    }
    check(count >= 8 && maxLift > .025, 'ช่วงเหยียบหรือยกเท้าไม่ครบ')
  }
}

// วัดทิศของท่อนแขนขาเพื่อตัดการบิดรอบแกนกระดูกออกจากระยะห่าง
function distance(a, b) {
  let sum = 0
  for (const [s, sign] of sides) {
    for (const k of ['up', 'lo', 'th', 'ca']) {
      const axis = k === 'up' || k === 'lo' ? [sign, 0, 0] : [0, -1, 0]
      const d = dot(qRot(a.q[k+s], axis), qRot(b.q[k+s], axis))
      sum += (Math.acos(clamp(d, -1, 1)) / DEG) ** 2
    }
  }
  return Math.sqrt((sum + angle(a.q.s3, b.q.s3)**2) / 9)
}
function compare(poses, min) {
  for (const a in poses) for (const b in poses) if (a < b) {
    const d = poses[a].reduce((v, p, i) => v + distance(p, poses[b][i]), 0) / poses[a].length
    for (const k of [a, b]) stats[k].gap = Math.min(stats[k].gap, d)
    if (!(d >= min)) errors.add(model + ' ท่าคล้ายกัน ' + a + ' ' + b)
  }
}

const metrics = () => ({ slide: 0, floor: Infinity, knee: 0, min: 180, elbow: 0, wrist: 0, head: 0,
  acc: 0, seam: 0, join: 0, end: 0, gap: Infinity })
for (model of models) {
  const R = rigOf(W.sets.get('p_'+model).model)
  assert.ok(R)
  const walks = {}, jumps = {}
  for (id in WALKS) {
    const act = walkAct(id, R), m = stats[id] ??= metrics()
    assert.ok(act.loop && act.speed > 0)
    const frames = play(R, act)
    inspect(frames, true, m)
    checkFeet(frames, act.speed, m)
    walks[id] = Array.from({ length: 48 }, (_, i) => frames[Math.round(i*(frames.length-1)/48)])
  }
  for (id in JUMPS) {
    const acts = jumpActs(id, R), m = stats[id] ??= metrics()
    const { up, air, land } = acts
    assert.ok(!up.loop && air.loop && !land.loop)
    const dur = a => a.keys.at(-1).t
    assert.ok(dur(up) >= .25 && dur(up) <= .5 && dur(land) >= .3 && dur(land) <= .7)
    const [u, a, l] = [up, air, land].map(act => {
      const frames = play(R, act)
      inspect(frames, act.loop, m)
      check(frames.every(f => f.h[1] <= .001), 'ยกสะโพกเกินท่ายืน')
      return frames
    })
    m.join = Math.max(m.join, seam(u.at(-1), a[0]), seam(a.at(-1), l[0]))
    for (const [before, after] of [[u, a], [a, l]]) {
      check(len(sub(before.at(-1).h, after[0].h)) < .001, 'สะโพกกระโดดที่รอยต่อ')
      inspect([before.at(-2), after[0], after[1]], false, m)
    }
    const last = l.at(-1), bottom = Math.min(...l.map(f => f.h[1]))
    const lowIndex = l.findIndex(f => f.h[1] === bottom)
    check(bottom < last.h[1] - .07 && l.slice(lowIndex).some(f => f.h[1] > last.h[1] + .005), 'ย่อแล้วคืนตัวไม่ครบ')
    check(seam(a[0], a[Math.round(a.length/2)]) > 1, 'กลางอากาศค้างนิ่ง')
    for (const [s] of sides) {
      const touch = l.findIndex(f => f.low['fo'+s] < .005)
      check(touch > 0 && touch < lowIndex && qRot(l[touch].q['fo'+s], [0,0,1])[1] < -.14, 'ปลายเท้าไม่แตะก่อนย่อ')
      check(u.at(-1).low['fo'+s] > .015, 'ไม่ยกเท้าพ้นพื้น')
      m.end = Math.max(m.end, Math.abs(last.low['fo'+s]))
      check(Math.abs(qRot(last.q['fo'+s], [0,0,1])[1]) < .01, 'เท้าจบไม่ราบ')
    }
    jumps[id] = [a[Math.round((a.length-1)/2)]]
  }
  compare(walks, 10)
  compare(jumps, 20)
}
const labels = { slide: 'ไถล%', floor: 'ต่ำสุด', knee: 'เข่า', min: 'ศอกต่ำสุด', elbow: 'ศอกสูงสุด',
  wrist: 'ข้อมือ', head: 'คอหรือหัว', acc: 'ผลต่างอันดับสอง', seam: 'วน', join: 'ต่อช่วง', end: 'จบ', gap: 'ต่างน้อยสุด' }
for (id in stats) {
  const m = stats[id]
  console.log((WALKS[id] ?? JUMPS[id])[0], Object.entries(m).filter(([k]) =>
    id in JUMPS ? k !== 'slide' : k !== 'join' && k !== 'end'
  ).map(([k,v]) => labels[k]+'='+v.toFixed(4)).join(' '))
  if (!(m.slide <= 12 && m.floor >= (id in JUMPS ? 0 : -.06) && m.knee <= 140 && m.min >= 2 && m.elbow <= 140 &&
    m.wrist <= 35 && m.head <= 45 && m.acc <= 12 && m.seam <= 1 && m.join <= 3 && m.end <= .01)) errors.add(id)
}
assert.equal(errors.size, 0, [...errors].join('\n'))
console.log('ผ่านทั้งหมด 8 ท่าเดินและ 8 ชุดกระโดด บน ' + models.join(' '))
