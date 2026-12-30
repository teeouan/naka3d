//! งานคำนวณกระดูกของเอนจิน: อ่านคีย์ ผสมท่า ต่อเมทริกซ์ · ผลต้องตรงกับ src/engine/anim.js
//! ฝั่ง JS เก็บข้อมูลไว้ในหน่วยความจำก้อนเดียว แล้วส่งมาแค่ตำแหน่ง (หน่วยเป็นช่อง f32/u32)
use std::slice::{from_raw_parts as sl, from_raw_parts_mut as slm};

/// จองที่ n ช่อง (ช่องละ 4 ไบต์) ใช้ตลอดอายุหน้าเว็บ
#[no_mangle]
pub extern "C" fn take(n: usize) -> *mut u32 {
    Box::leak(vec![0u32; n].into_boxed_slice()).as_mut_ptr()
}

type Q = [f32; 4];

#[inline(always)]
fn mix(a: Q, b: Q, t: f32) -> Q {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    let s = if d < 0.0 { -1.0 } else { 1.0 };
    let mut o = [0.0; 4];
    let mut l = 0.0;
    for i in 0..4 {
        o[i] = a[i] + (b[i] * s - a[i]) * t;
        l += o[i] * o[i];
    }
    let l = l.sqrt();
    let k = if l > 0.0 { 1.0 / l } else { 1.0 };
    o.map(|v| v * k)
}

#[inline(always)]
fn quad(v: &[f32], i: usize) -> Q {
    [v[i], v[i + 1], v[i + 2], v[i + 3]]
}

/// อ่านท่าหนึ่งท่าลงในท่าปัจจุบัน
/// ch = [กระดูก, ชนิด 0 เลื่อน 1 หมุน 2 ขนาด, จำนวนคีย์, เวลา, ค่า, ขั้นบันได] ต่อช่องสัญญาณ
/// pose = เลื่อน n*3 · หมุน n*4 · ขนาด n*3 ต่อกัน · mask = 0 ถ้าใช้ทั้งตัว
///
/// # Safety
/// ทุกตำแหน่งต้องมาจาก `take` และยาวพอตามจำนวนที่ส่งมา
#[no_mangle]
pub unsafe extern "C" fn sample(ch: *const u32, nch: usize, pose: *mut f32, n: usize, bind: *const f32, mask: *const u32, time: f32, w: f32) {
    let full = mask.is_null();
    let pose = slm(pose, n * 10);
    if w >= 1.0 && full {
        pose.copy_from_slice(sl(bind, n * 10));
    }
    for c in sl(ch, nch * 6).chunks_exact(6) {
        let j = c[0] as usize;
        if j >= n || (!full && *mask.add(j) == 0) {
            continue;
        }
        let keys = c[2] as usize;
        let t = sl(c[3] as *const f32, keys);
        let a = if keys < 2 { 0 } else { t[..keys - 1].partition_point(|&x| x <= time).max(1) - 1 };
        let b = (a + 1).min(keys - 1);
        let d = t[b] - t[a];
        let f = if c[5] != 0 || d <= 0.0 { 0.0 } else { ((time - t[a]) / d).clamp(0.0, 1.0) };
        if c[1] == 1 {
            let v = sl(c[4] as *const f32, keys * 4);
            let q = mix(quad(v, a * 4), quad(v, b * 4), f);
            let o = n * 3 + j * 4;
            let q = if w >= 1.0 { q } else { mix(quad(pose, o), q, w) };
            pose[o..o + 4].copy_from_slice(&q);
        } else {
            let v = sl(c[4] as *const f32, keys * 3);
            let o = if c[1] == 0 { j * 3 } else { n * 7 + j * 3 };
            for i in 0..3 {
                let x = v[a * 3 + i] + (v[b * 3 + i] - v[a * 3 + i]) * f;
                pose[o + i] += (x - pose[o + i]) * w;
            }
        }
    }
}

type M = [f32; 16];

#[inline(always)]
fn mul(a: &M, b: &M) -> M {
    let mut o = [0.0; 16];
    for c in 0..4 {
        for r in 0..4 {
            o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
        }
    }
    o
}

/// ต่อเมทริกซ์จากรากถึงปลาย แล้วทำชุดเมทริกซ์ผิว
/// parent = -1 คือราก · pj/ibm = กระดูกกับเมทริกซ์ตั้งต้นของผิวแต่ละช่อง
///
/// # Safety
/// ทุกตำแหน่งต้องมาจาก `take` และยาวพอตามจำนวนที่ส่งมา
#[no_mangle]
pub unsafe extern "C" fn solve(pose: *const f32, n: usize, parent: *const i32, root: *const M, world: *mut M, pj: *const u32, ibm: *const M, np: usize, pal: *mut M) {
    let p = sl(pose, n * 10);
    let world = slm(world, n);
    let parent = sl(parent, n);
    for i in 0..n {
        let [x, y, z, w] = quad(p, n * 3 + i * 4);
        let (x2, y2, z2) = (x + x, y + y, z + z);
        let (xx, xy, xz, yy, yz, zz) = (x * x2, x * y2, x * z2, y * y2, y * z2, z * z2);
        let (wx, wy, wz) = (w * x2, w * y2, w * z2);
        let s = &p[n * 7 + i * 3..n * 7 + i * 3 + 3];
        let t = &p[i * 3..i * 3 + 3];
        let l: M = [
            (1.0 - yy - zz) * s[0], (xy + wz) * s[0], (xz - wy) * s[0], 0.0,
            (xy - wz) * s[1], (1.0 - xx - zz) * s[1], (yz + wx) * s[1], 0.0,
            (xz + wy) * s[2], (yz - wx) * s[2], (1.0 - xx - yy) * s[2], 0.0,
            t[0], t[1], t[2], 1.0,
        ];
        world[i] = if parent[i] < 0 { mul(&*root, &l) } else { mul(&world[parent[i] as usize], &l) };
    }
    let (pj, ibm, pal) = (sl(pj, np), sl(ibm, np), slm(pal, np));
    for k in 0..np {
        pal[k] = mul(&world[pj[k] as usize], &ibm[k]);
    }
}
