// เชเดอร์เอฟเฟกต์การ์ตูน: ทุกอย่างเป็นฟังก์ชันของเวลา uT จึงเลื่อนเฟรมไปหน้าหรือย้อนหลังได้ ไม่ใช้ไฟล์ภาพ
const COMMON = `
uniform float uT, uHue, uBri, uA, uStop, uCyc;
const float PI = 3.14159265, TAU = 6.2831853;
float sat(float x) { return clamp(x, 0., 1.); }
float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float h3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// อายุของชิ้นนี้ · uCyc > 0 = เกิดใหม่วนไปเรื่อย ๆ และหยุดเกิดหลัง uStop · y = เลขรอบ
vec2 clock(float birth, float life) {
  float t = uT - birth; if (uCyc <= 0.) return vec2(t, 0.); if (t < 0.) return vec2(-1., 0.);
  float n = floor(t / uCyc), a = t - n * uCyc; if (birth + n * uCyc > uStop) a = -1.; return vec2(a, n);
}
// หมุนสีรอบแกนเทา แล้วปรับสว่าง
vec3 paint(vec3 c) {
  float s = sin(uHue), k = cos(uHue); vec3 g = vec3(.57735);
  float top = max(c.r, max(c.g, c.b)); c = max(c * k + cross(g, c) * s + g * dot(g, c) * (1. - k), 0.);
  c *= top / max(max(c.r, max(c.g, c.b)), 1e-4); return c * exp2(uBri * 1.6);
}
`;
const GONE = 'gl_Position = vec4(2., 2., 2., 1.); return;';
export default {
  // ---------- รอยฟันจากแผ่นภาพ: ครึ่งซ้ายคือสี ครึ่งขวาคือความทึบ คูณกันไว้แล้วทั้งคู่ ดัดแผ่นตามมุมที่ฟัน ----------
  'sheet.vert': COMMON + `
uniform float uBend, uFlip, uWide; uniform vec2 uMid; varying vec3 vP;
void main() {
  float a = (uv.x - .5) * TAU, s = sin(a), c = cos(a), far = min(uMid.x / max(abs(s), 1e-4), (c > 0. ? uMid.y : 1. - uMid.y) / max(abs(c), 1e-4)), r = far * uv.y, w = clamp(a * uBend, -PI, PI) * uFlip;
  vP = vec3(uMid.x + s * r, uMid.y - c * r, r * uWide);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(-sin(w) * r * uWide, 0., cos(w) * r * uWide, 1.);
}`,
  'sheet.frag': COMMON + `
uniform sampler2D uSheet; uniform vec3 c0; uniform float uDur, uKeep; varying vec3 vP;
vec4 cell(float n) { vec2 q = (vec2(mod(n, 4.), floor(n / 4.)) + clamp(vP.xy, .004, .996)) / 4. * vec2(.5, 1.); return vec4(textureLod(uSheet, q, 0.).rgb, textureLod(uSheet, q + vec2(.5, 0.), 0.).g); }
void main() {
  float k = uT / uDur; if (k < 0. || k > 1.) discard; float f = clamp(k * 15.5 - .5, 0., 15.), n = floor(f);
  vec4 c = mix(cell(n), cell(min(n + 1., 15.)), f - n) * mix(uKeep, 1., smoothstep(.62, .92, vP.z)) * sat((1. - k) / .45) * uA;
  gl_FragColor = vec4(paint(c.rgb * c0), c.a * .85);
}`,
  // ---------- ก้อนปั้น: ไฟ ควัน ฝุ่น ----------
  'puff.vert': COMMON + `
attribute vec4 seed, pos, vel, body; attribute vec2 heat;
uniform float uLump, uFlow, uUp, uLong, uErode;
varying vec3 vN, vL, vV; varying vec3 vI; varying float vS;
float shape(vec3 q, vec3 o) { return 1. + (n3(q * 1.5 + o) - .5) * uLump + (n3(q * 3.7 + o * 1.7) - .5) * uLump * .34; }
void main() {
  vec2 k = clock(pos.w, body.z); float t = k.x, age = t / body.z; if (t < 0. || age >= 1.) { ${GONE} }
  float turn = h1(seed.x + k.y * .37) * TAU; vec3 v = vel.xyz, c = pos.xyz;
  if (uCyc > 0.) { float a = turn * .16 - .5; mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a)); v.xz = m * v.xz; c.xz = m * c.xz; }
  c += v * (1. - exp(-vel.w * t)) / vel.w; c.y += uUp * t * t;
  float grow = 1. - pow(1. - age, 2.6), r = mix(body.x, body.y, grow) * smoothstep(0., .09, age + .012) * (1. - mix(.8, 1., step(.8, uErode)) * smoothstep(mix(.6, .42, step(.8, uErode)) + .12 * h1(seed.w * 7.), 1., age));
  vec3 o = seed.yzw * 31. + k.y * 3.1 - vec3(0., uFlow * t, 0.), q = position, up = abs(q.y) < .9 ? vec3(0, 1, 0) : vec3(1, 0, 0), a = normalize(cross(up, q)), b = cross(q, a);
  float e = .16, d = shape(q, o); vec3 P = q * d, A = normalize(q + a * e), B = normalize(q + b * e); A *= shape(A, o); B *= shape(B, o);
  vec3 N = normalize(cross(A - P, B - P)); if (dot(N, q) < 0.) N = -N;
  vec3 F = normalize(v + vec3(0., 1e-4, 0.)); float fl = uLong * (1. - .6 * age); P += F * dot(P, F) * fl; N = normalize(N - F * dot(N, F) * fl / (1. + fl)); vec4 w = modelMatrix * vec4(c + P * r, 1.); vN = normalize(mat3(modelMatrix) * N); vV = cameraPosition - w.xyz; vL = q * 1.15 + o; vI = vec3(age, heat); vS = (d - 1.) / max(uLump, .01);
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
  'puff.frag': COMMON + `
uniform vec3 c0, c1, c2, c3, c4; uniform float uErode;
varying vec3 vN, vL, vV; varying vec3 vI; varying float vS;
void main() {
  float age = vI.x, n = n3(vL * 1.5) * .76 + n3(vL * 3.6) * .24; if (n < mix(-.02, .74, smoothstep(uErode, 1., age))) discard;
  vec3 N = normalize(vN), V = normalize(vV); float face = sat(dot(N, V)), sun = dot(N, normalize(vec3(-.45, .8, .4)));
  // ความร้อน: เริ่มสูง เย็นลงตามอายุ ร่องลึกยังร้อนอยู่
  float h = vI.y - age * vI.z + (n - .5) * .62 - vS * .5 + (face - .6) * .3, w = .035;
  float lit = sun + (n - .5) * .22 + .12; vec3 smoke = mix(c4, mix(c4, c3, .55), smoothstep(-.34, -.1, lit)); smoke = mix(smoke, c3, smoothstep(.12, .3, lit)); smoke = mix(smoke, c3 * 1.18, smoothstep(.66, .78, lit));
  smoke = mix(smoke, c3 * 1.1, age * .4); vec3 c = mix(smoke, c2, smoothstep(.24 - w, .24 + w, h)); c = mix(c, c1, smoothstep(.47 - w, .47 + w, h)); c = mix(c, c0, smoothstep(.72 - w, .72 + w, h));
  gl_FragColor = vec4(paint(c), uA);
}`,
  // ---------- รอยฟันโค้ง ----------
  'arc.vert': COMMON + `
uniform float uOn, uDur, uSpan, uRad, uFast, uHold; varying vec3 vP;
void main() {
  float u = uv.x, v = uv.y, a = (u - .5) * uSpan, k = sat((uT - uOn) / uDur), hd = 1. - pow(1. - sat(k * uFast), 3.), tl = smoothstep(uHold, 1., k) * 1.06, q = sat((u - tl) / max(hd - tl, .001)), wide = pow(sat(sin(PI * sat(u))), .55) * .56 * pow(sat(4. * q * (1. - q)), .6), r = uRad * (1. - wide * (1. - v));
  vP = vec3(u, v, uT - uOn); if (vP.z < 0. || vP.z > uDur) { ${GONE} }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(sin(a) * r, (1. - v) * .1 * uRad, cos(a) * r, 1.);
}`,
  'arc.frag': COMMON + `
uniform vec3 c0, c1, c2; uniform float uDur, uSeed, uFast, uHold; varying vec3 vP;
void main() {
  float u = vP.x, v = vP.y, k = vP.z / uDur, head = 1. - pow(1. - sat(k * uFast), 3.), tail = smoothstep(uHold, 1., k) * 1.06, s = sat((head - u) / max(head - tail, .001));
  if (u > head || u < tail) discard;
  float n = n3(vec3(u * 17. - uT * 5., v * 5., uSeed)) * .6 + n3(vec3(u * 46., v * 9. + uT * 4., uSeed + 7.)) * .4, cut = (1. - v) * .78 + s * .42 + max(0., k - uHold + .16) * .5;
  if (n < cut - .42) discard;
  float edge = v + (n - .5) * .18; vec3 c = mix(c2, c1, smoothstep(.36, .42, edge - s * .2)); c = mix(c, c0, smoothstep(.8, .84, edge - s * .1 - k * .12)); c = mix(c, c0, smoothstep(.93, .97, 1. - s) * step(.5, v));
  gl_FragColor = vec4(paint(c), uA);
}`,
  // ---------- ลำไอพ่น ----------
  'cone.vert': COMMON + `
uniform float uLen, uRad; varying vec2 vP; varying vec3 vN, vV;
void main() {
  float a = uv.x * TAU, v = uv.y, on = sat(uT * 8.) * (1. - sat((uT - uStop) * 2.5)), n = n3(vec3(cos(a) * 1.3, sin(a) * 1.3, v * 5. - uT * 16.)) - .5;
  float beat = 1. + .05 * sin(uT * 47.) + .04 * sin(uT * 31.), r = uRad * on * (.62 + .5 * sin(PI * pow(v, .45))) * pow(1. - v, .8) * (1. + n * .55 * smoothstep(.05, .5, v)) + .002;
  vec3 p = vec3(cos(a) * r, sin(a) * r, -v * uLen * on * beat), N = vec3(cos(a), sin(a), -uRad / uLen); vec4 w = modelMatrix * vec4(p, 1.); vN = normalize(mat3(modelMatrix) * N); vV = cameraPosition - w.xyz; vP = vec2(a, v); gl_Position = projectionMatrix * viewMatrix * w;
}`,
  'cone.frag': COMMON + `
uniform vec3 c0, c1, c2; varying vec2 vP; varying vec3 vN, vV;
void main() {
  float v = vP.y, n = n3(vec3(cos(vP.x) * 1.6, sin(vP.x) * 1.6, v * 7. - uT * 18.)); if (n < smoothstep(.6, 1.02, v) * .9) discard;
  float f = abs(dot(normalize(vN), normalize(vV))), h = f * (1.2 - v * .95) + (n - .5) * .3, k = .1 * sin(v * 26. - uT * 3.) * (1. - v), w = .03; vec3 c = mix(c2, c1, smoothstep(.34 - w, .34 + w, h)); c = mix(c, c0, smoothstep(.74 - w, .74 + w, h + k)); gl_FragColor = vec4(paint(c), uA);
}`,
  // ---------- สายฟ้าหักมุม เปลี่ยนทรงทีละจังหวะ ----------
  'bolt.vert': COMMON + `
attribute vec4 seed, pa, pb, bend; varying vec2 vP; varying float vK;
uniform float uSeg, uJag;
vec3 at(float i, float beat) {
  float s = i / uSeg; vec3 p = mix(pa.xyz, pb.xyz, s) + bend.xyz * 4. * s * (1. - s); if (i < .5 || i > uSeg - .5) return p;
  float q = seed.x * 91. + i * 7.3 + beat * 13.7; return p + (vec3(h1(q), h1(q + 1.7), h1(q + 3.1)) - .5) * uJag * length(pb.xyz - pa.xyz);
}
void main() {
  vec2 k = clock(pa.w, pb.w); float t = k.x, age = t / pb.w; if (t < 0. || age >= 1.) { ${GONE} }
  float beat = floor(t * 15.) + k.y * 5., i = floor(uv.x * uSeg + .5), s = i / uSeg, grow = sat(age * 5.), die = smoothstep(.45, 1., age);
  if (h1(seed.y * 51. + floor(s * 4.) + beat * 3.1) < die * .9) { ${GONE} }
  vec3 P = at(min(i, grow * uSeg), beat), D = at(min(i + 1., uSeg), beat) - at(max(i - 1., 0.), beat); vec4 w = modelMatrix * vec4(P, 1.);
  vec3 T = normalize(mat3(modelMatrix) * D), S = normalize(cross(T, normalize(cameraPosition - w.xyz)));
  float fat = pow(sin(PI * clamp(s, .03, .97)), .8) * (.55 + .9 * h1(seed.z * 17. + i + beat * 2.3)) * (1. - die * .6);
  w.xyz += S * (uv.y - .5) * 2. * bend.w * fat * length(modelMatrix[0].xyz); vP = vec2(uv.y * 2. - 1., age); vK = fat;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
  'bolt.frag': COMMON + `
uniform vec3 c0, c1, c2; varying vec2 vP; varying float vK;
void main() { float y = abs(vP.x), w = fwidth(y) + .02; vec3 c = mix(c0, mix(c1, c2, smoothstep(.4, .8, vP.y)), smoothstep(.5 - w, .5 + w, y)); gl_FragColor = vec4(paint(c), uA); }`,
  // ---------- ชิ้นเล็ก: สะเก็ด ใบไม้ กระดาษ ----------
  'bit.vert': COMMON + `
attribute vec4 seed, pos, vel, body; uniform float uKind, uG, uSwirl; varying vec2 vP; varying vec3 vI; varying float vLit;
void main() {
  vec2 k = clock(pos.w, body.z); float t = k.x, age = t / body.z; if (t < 0. || age >= 1.) { ${GONE} }
  float d = (1. - exp(-vel.w * t)) / vel.w; vec3 v = vel.xyz * exp(-vel.w * t), c = pos.xyz + vel.xyz * d; c.y -= .5 * uG * t * t; v.y -= uG * t;
  if (uSwirl != 0.) { float a = uSwirl * t * (.7 + .6 * seed.x) + k.y * 1.3; mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a)); c.xz = m * c.xz; c.y += sin(t * 3.1 + seed.y * TAU) * .12; }
  if (uG > 0. && pos.y < .6) c.y = max(c.y, .03);
  float size = body.x * (uKind < .5 ? 1. - age * age : smoothstep(0., .08, age) * (1. - smoothstep(.85, 1., age))); vec4 w = modelMatrix * vec4(c, 1.); float sc = length(modelMatrix[0].xyz);
  vP = position.xy; vI = vec3(age, seed.zw);
  if (uKind < .5) { vec3 T = mat3(modelMatrix) * v, E = normalize(cameraPosition - w.xyz); float l = length(T) / sc; T = normalize(T + 1e-5); w.xyz += (T * position.y * size * (1. + min(l * body.y, 9.)) + normalize(cross(T, E)) * position.x * size) * sc; vLit = 1.; }
  else { float a = t * (2.5 + 5. * seed.w) + seed.x * TAU, b = t * (1.7 + 4. * seed.z) + seed.y * TAU; vec3 X = vec3(cos(a), sin(b) * .5, sin(a)), Y = normalize(cross(vec3(sin(b), .6, cos(b)), X)); X = normalize(X); vec3 Z = normalize(cross(X, Y)); w.xyz += (X * position.x + Y * position.y * body.y + Z * (position.y * position.y - .4) * .45 * sin(t * 5. + seed.x * 9.)) * size * sc; vLit = .62 + .38 * abs(normalize(cross(X, Y)).y); }
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
  'bit.frag': COMMON + `
uniform float uKind; uniform vec3 c0, c1, c2; varying vec2 vP; varying vec3 vI; varying float vLit;
void main() {
  vec3 c; if (uKind < .5) { float e = abs(vP.x) + abs(vP.y); if (e > 1.) discard; c = mix(c0, c1, smoothstep(.36, .5, e + vI.x * .7)); c = mix(c, c2, smoothstep(.82, .95, e + vI.x * .6)); }
  else if (uKind < 1.5) { vec2 q = vec2(abs(vP.x), vP.y); if (q.x > (1. - q.y * q.y) * .55) discard; c = mix(c0, mix(c1, c2, step(.66, vI.y)), step(.33, vI.y)); c *= q.x < .05 ? .72 : 1.; }
  else c = mix(c0, c1, step(.6, vI.y)) * (abs(vP.x) > .88 || abs(vP.y) > .9 ? .82 : 1.);
  gl_FragColor = vec4(paint(c * vLit), uA);
}`,
  // ---------- โล่รังผึ้ง ----------
  'hex.vert': COMMON + `
varying vec2 vP; void main() { vP = position.xy; float r2 = dot(vP, vP); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP * 1.1, sqrt(max(0., 2.6 - r2)) - 1.3, 1.); }`,
  'hex.frag': COMMON + `
uniform vec3 c0, c1; uniform float uDur; varying vec2 vP;
void main() {
  vec2 p = vP * 5.2, s = vec2(1., 1.7320508), a = mod(p, s) - s * .5, b = mod(p - s * .5, s) - s * .5, g = dot(a, a) < dot(b, b) ? a : b, id = p - g; float r = length(id) / 5.2; if (r > .93) discard;
  g = abs(g); float e = .5 - max(dot(g, normalize(s)), g.x), w = fwidth(e), q = h1(dot(id, vec2(3.7, 9.1))), on = smoothstep(r * .34 + q * .1, r * .34 + q * .1 + .09, uT), off = smoothstep(uDur - .5 + q * .3, uDur - .36 + q * .3, uT); if (e > .5 * on * (1. - off)) discard; if (on <= 0. || off >= 1.) discard;
  float line = 1. - smoothstep(.035, .035 + w, e), wave = exp(-pow((r - fract(uT * .7) * 1.5) * 6., 2.)), born = exp(-max(0., uT - r * .34 - q * .1) * 7.);
  vec3 c = c1 * (line * (.55 + .7 * r * r) + .07 + .2 * wave * (.4 + q)) + c0 * (born * .22 + line * wave * .22); c += c1 * (smoothstep(.7, .93, r) * .5 * on * (1. - off)); gl_FragColor = vec4(paint(c) * uA, 1.);
}`,
  // ---------- วงคลื่นบนพื้น และแสงวาบ ----------
  'ring.vert': COMMON + `varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  'ring.frag': COMMON + `
uniform vec3 c0; uniform vec4 uRing; varying vec2 vP;
void main() {
  float t = (uT - uRing.x) / uRing.y; if (t < 0. || t >= 1.) discard; float r = length(vP), k = 1. - pow(1. - t, 2.6), n = n3(vec3(normalize(vP + 1e-4) * 3.4, t * 2.)), w = uRing.z * (1. - t) * (.5 + n), d = abs(r - k * .92); if (d > w) discard;
  gl_FragColor = vec4(paint(c0), uA * uRing.w * (1. - t * t));
}`,
  'glow.vert': COMMON + `varying vec2 vP; void main() { vP = position.xy; vec4 p = modelViewMatrix * vec4(0., 0., 0., 1.); p.xy += position.xy * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * p; }`,
  'glow.frag': COMMON + `uniform vec3 c0; uniform float uPow; varying vec2 vP; void main() { float r = length(vP), f = sat(1. - r); gl_FragColor = vec4(paint(c0) * f * f * f * uPow * uA, 1.); }`,
};
