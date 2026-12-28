/** เสียงของชุดธาตุ สังเคราะห์ทั้งหมด · ฟังก์ชันเดียวจบในตัว เพราะถูกส่งไปรันในเธรดแยก */
export function synth(spec, rate = 48000) {
  const N = 5 * rate, L = new Float32Array(N), R = new Float32Array(N), TAU = Math.PI * 2;
  let s = 77137;
  const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296, bi = () => rnd() * 2 - 1;
  const put = (at, d, pan, vol, f) => { const a = Math.round(at * rate), n = Math.min(Math.round(d * rate), N - a), l = vol * Math.sqrt((1 - pan) / 2), r = vol * Math.sqrt((1 + pan) / 2); for (let i = Math.max(0, -a); i < n; i++) { const q = f(i / rate, i / rate / d); L[a + i] += q * l; R[a + i] += q * r; } };
  const e = (t, d, a, k) => Math.min(1, t / a) * Math.exp(-k * t / d) * Math.min(1, Math.max(0, (d - t) / (d * 0.15)));
  /** ลม/ซู่: เสียงรบกวนผ่านตัวกรองที่กวาดจาก f0 ไป f1 */
  const air = (at, d, f0, f1, vol, { q = 1, a = 0.01, k = 3, pan = 0 } = {}) => { let lo = 0, ba = 0; put(at, d, pan, vol, (t, x) => { const f = 2 * Math.sin(Math.PI * Math.min(0.16, f0 * (f1 / f0) ** x / rate)); lo += f * ba; const hi = bi() - lo - ba / q; ba += f * hi; return ba * e(t, d, a, k); }); };
  const tone = (at, d, f0, f1, vol, { a = 0.004, k = 4, pan = 0, fm = 0, r = 1.5 } = {}) => { let p = 0; put(at, d, pan, vol, (t, x) => { p += TAU * f0 * (f1 / f0) ** x / rate; return Math.sin(p + fm * Math.sin(p * r) * Math.exp(-4 * x)) * e(t, d, a, k); }); };
  const boom = (at, v = 1) => { tone(at, 1.3, 120, 34, 0.9 * v, { k: 5 }); air(at, 0.9, 700, 90, 0.8 * v, { q: 0.7, k: 5 }); air(at, 0.12, 5200, 1800, 0.6 * v, { k: 4, a: 0.001 }); };
  const crack = (at, v = 1) => { for (let i = 0; i < 9; i++) air(at + rnd() * 0.16, 0.03 + rnd() * 0.05, 6500, 2600, v * (0.5 + rnd()), { q: 0.8, a: 0.0006, k: 5, pan: bi() * 0.7 }); };
  const ping = (at, f, v = 0.2, d = 1.1) => [1, 2.76, 5.4].forEach((m, i) => tone(at, d / (1 + i * 0.7), f * m, f * m * 0.998, v / (1 + i), { k: 5, a: 0.001, pan: bi() * 0.6 }));
  const H = spec.hits;
  switch (spec.id) {
    case 'storm':
      H.forEach((h, i) => { const v = i === 3 ? 1.2 : 0.75; air(h.at - 0.5, 0.5, 300, 3000, 0.1, { a: 0.4, k: 0.5 }); crack(h.at - 0.02, v); boom(h.at, v); air(h.at + 0.1, i === 3 ? 2.4 : 1.2, 240, 70, v * 0.9, { q: 0.8, a: 0.12, k: 3 }); });
      break;
    case 'frost':
      H.slice(0, 3).forEach((h, i) => { crack(h.at, 0.5); tone(h.at, 0.35, 210 - i * 25, 70, 0.6); for (let k = 0; k < 7; k++) ping(h.at + rnd() * 0.22, 1300 + rnd() * 2600, 0.07, 0.7); });
      boom(H[3].at, 0.75); for (let k = 0; k < 46; k++) ping(H[3].at + rnd() ** 1.6 * 0.9, 1800 + rnd() * 2400, 0.075, 0.45);
      break;
    case 'aegis':
      tone(0.05, 1, 130, 420, 0.35, { a: 0.5, k: 1, fm: 1.4 }); air(0.05, 0.9, 500, 3400, 0.18, { a: 0.5, k: 1 }); ping(H[0].at, 520, 0.4, 1.4); tone(0.9, 2.8, 98, 98, 0.13, { a: 0.4, k: 0.5, fm: 1.1, r: 2.01 });
      [1.35, 1.75, 2.1, 2.5, 2.8, 3.1].forEach((t) => { ping(t, 700 + rnd() * 400, 0.26, 0.6); air(t, 0.18, 3000, 900, 0.3); }); tone(H[1].at - 0.4, 0.4, 180, 900, 0.3, { a: 0.35, k: 0.4 }); boom(H[1].at, 1.1);
      break;
    case 'gate':
      tone(0.1, 2.1, 52, 96, 0.4, { a: 0.8, k: 0.5, fm: 2.2, r: 1.01 }); air(0.1, 2.1, 180, 1700, 0.3, { a: 1.2, k: 0.4, q: 2.4 }); for (let i = 0; i < 16; i++) ping(0.35 + i * 0.07, 420 * 2 ** ((i * 5 % 12) / 12), 0.06, 0.6);
      boom(H[0].at, 1.1); H.slice(1).forEach((h) => { crack(h.at, 0.5); tone(h.at, 0.6, 140, 45, 0.6); }); air(H[0].at, 1.5, 2600, 220, 0.6, { a: 0.03, k: 2.5 });
      break;
    case 'ray':
      tone(0.1, 1.2, 160, 1250, 0.24, { a: 0.9, k: 0.3, fm: 0.8 }); air(0.1, 1.2, 400, 5000, 0.2, { a: 1, k: 0.3 }); boom(H[0].at, 1.2); tone(1.3, 1.5, 74, 70, 0.55, { a: 0.03, k: 0.6, fm: 2.6, r: 2.98 }); air(1.3, 1.5, 1500, 1200, 0.5, { a: 0.03, k: 0.6, q: 0.8 });
      H.slice(1, 4).forEach((h) => tone(h.at, 0.4, 110, 50, 0.5)); boom(H[4].at, 1); air(H[4].at, 1.5, 3000, 200, 0.35, { k: 3 });
      break;
    default:
      air(0.1, 0.8, 200, 900, 0.2, { a: 0.6, k: 0.5 }); boom(H[0].at, 1); air(0.85, 2.9, 420, 300, 1, { a: 0.1, k: 1.2, q: 0.7 }); air(0.85, 2.6, 1500, 900, 0.3, { a: 0.1, k: 1 }); for (let i = 0; i < 70; i++) air(0.9 + rnd() * 2.6, 0.015 + rnd() * 0.03, 4200, 1700, 0.5 * rnd(), { a: 0.0006, pan: bi() });
      H.slice(1).forEach((h) => tone(h.at, 0.35, 105, 48, 0.35)); boom(H[4].at, 0.7);
  }
  // ปรับระดับให้เท่ากันทุกท่า เติมเสียงสะท้อนสั้น แล้วกันยอดคลื่นล้น
  let en = 0; for (let i = 0; i < N; i++) en += L[i] ** 2 + R[i] ** 2;
  const g = Math.min(6, 0.13 / Math.sqrt(en / N / 2 || 1)), D = Math.round(0.043 * rate), E2 = Math.round(0.071 * rate);
  for (let i = E2 + 1; i < N; i++) { L[i] += 0.16 * R[i - D] + 0.1 * L[i - E2]; R[i] += 0.16 * L[i - D] + 0.1 * R[i - E2]; }
  for (const c of [L, R]) for (let i = 0; i < N; i++) c[i] = 0.9 * Math.tanh(c[i] * g) * Math.min(1, (N - i) / (0.12 * rate));
  return [L, R];
}
