// เชเดอร์ชุดธาตุ เขียนใหม่ให้เบาพอสำหรับเกม · แนวทางสายฟ้า เปลวไฟ อักษรรูน จาก VFX Forge © 2026 Kevin Ngo (MIT) https://github.com/kevintngo/vfx-forge · สัญญาเต็มใน web/licenses.txt
export default {
'bolt.vert': `
attribute vec3 pa, pb;
attribute vec4 info, extra;
varying vec2 vP;
varying float vB;
void main() {
  float age = uTime - info.z, life = extra.y;
  if (age < 0. || age > life) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float lead = min(.14, life * .3), grown = age / lead, hot = max(0., age - lead);
  float stroke = exp(-hot * 9.) + .75 * exp(-abs(hot - .11) * 30.) + .5 * exp(-abs(hot - .24) * 26.) + .16 * inv(.3, life - lead, hot);
  vB = info.w * (age < lead ? .22 * step(extra.x, grown) : stroke * 1.5);
  vec4 A = modelViewMatrix * vec4(pa, 1.), B = modelViewMatrix * vec4(pb, 1.);
  float u = position.y * .5 + .5, k = sizeOf(modelMatrix), r = mix(info.x, info.y, u) * k;
  vec3 ax = safeNorm(B.xyz - A.xyz), sd = safeNorm(cross(ax, mix(A.xyz, B.xyz, .5)));
  vP = position.xy;
  gl_Position = projectionMatrix * vec4(mix(A.xyz, B.xyz, u) + ax * position.y * r * .5 + sd * position.x * r * 9., 1.);
}`,
'bolt.frag': `
varying vec2 vP;
varying float vB;
uniform vec3 hue;
void main() {
  float x = abs(vP.x), core = exp(-x * x * 90.), halo = .1 * exp(-x * 5.) * (1. - x);
  gl_FragColor = vec4(glow((vec3(1.6, 1.8, 2.2) * core * 1.7 + hue * (halo + core * .8)) * vB), 1.);
}`,
'warn.frag': `
varying vec2 vP;
uniform float until, size;
uniform vec3 hue;
void main() {
  float r = length(vP) / size, a = atan(vP.y, vP.x), k = uTime / until, on = smoothstep(0., .12, uTime) * inv(until, until + .12, uTime);
  float w = fwidth(r) * 1.2 + .006, ring = inv(0., w, abs(r - .94)), dash = inv(0., w * 1.6, abs(r - .85)) * step(.42, fract(a / TAU * 18. + uTime * .35)), fill = inv(k - .02, k, r) * .16, edge = inv(0., w * 2., abs(r - k * .94)) * .6;
  gl_FragColor = vec4(glow(hue * (ring + dash * .7 + (fill + edge) * step(r, .94)) * on), 1.);
}`,
'burn.frag': `
varying vec2 vP;
uniform float at, size;
uniform vec3 hue, soot;
void main() {
  float t = uTime - at, r = length(vP) / size, n = fbm(vP * 1.7), a = atan(vP.y, vP.x), rays = noise2(vec2(a * 5., 3.)) * .5 + n * .6;
  if (t < 0.) discard;
  float body = inv(.28 + .5 * rays, .5 + .6 * rays, r) * inv(3.6, 5., uTime), crack = pow(ridges(vP * 1.3 + 4.), 9.) * inv(.2, .85, r);
  vec3 c = soot + hue * crack * exp(-t * 1.6) * 5. + hue * exp(-r * 5. - t * 5.) * 1.6;
  gl_FragColor = vec4(glow(c), body * .84);
}`,
'crystal.vert': `
attribute vec4 place, shape;
attribute vec2 edge;
varying vec3 vL, vN, vW;
varying vec2 vE;
varying float vS, vAge, vU;
void main() {
  float t = uTime - place.z, g = sat(t / .2), up = t < 0. ? 0. : 1. - pow(1. - g, 3.) + .14 * sin(g * PI) * (1. - g), end = smoothstep(uHit, uHit + .34 + shape.w * .2, uTime);
  if (t < 0. || end >= 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vec3 q = vec3(position.x * shape.x, position.y * place.w * up - .12, position.z * shape.x) * vec3(1. - end * .5, 1. - end, 1. - end * .5), n = normalize(vec3(normal.x / shape.x, normal.y / place.w, normal.z / shape.x)), ax = vec3(cos(shape.z), 0., -sin(shape.z));
  q = around(q, ax, shape.y); n = around(n, ax, shape.y); q.xz += place.xy;
  vL = vec3(position.x * shape.x, position.y * place.w, position.z * shape.x); vN = mat3(modelMatrix) * n; vS = shape.w; vAge = t; vE = edge; vU = position.y;
  vec4 w = modelMatrix * vec4(q, 1.); vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
'crystal.frag': `
varying vec3 vL, vN, vW;
varying vec2 vE;
varying float vS, vAge, vU;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW), L = keyLight();
  if (dot(N, V) < 0.) N = -N;
  vec3 R = reflect(-V, N);
  float f = pow(1. - sat(dot(N, V)), 3.), lit = sat(dot(N, L) * .6 + .4), e = 1. - abs(vE.x) / max(vE.y, .02), w = fwidth(e) * 1.5 + .05;
  float rim = inv(0., w, e) + inv(0., fwidth(vU) * 1.5 + .012, abs(vU - .8)) * .6, vein = pow(ridges(vec2(vL.x * 1.4 + vL.z, vL.y * .55) * 1.6 + vS * 31.), 8.);
  vec3 c = mix(vec3(.006, .07, .17), vec3(.16, .62, .86), lit * lit) * (.55 + .75 * vU);
  c += vec3(.02, .16, .24) * pow(sat(dot(refract(-V, N, .76), -L)), 2.) * 2. + vec3(.3, .7, .9) * vein * .22 * (1. - vU * .6);
  c += mix(vec3(.03, .12, .24), vec3(.8, 1., 1.15), smoothstep(-.1, .9, R.y)) * (f * .85 + .06) + vec3(3., 3.2, 3.3) * pow(sat(dot(R, L)), 40.);
  c += vec3(.55, .95, 1.1) * rim * (.25 + .5 * vU) + vec3(.35, .55, .65) * inv(.0, .22, vL.y) * .5 + vec3(.5, 1.3, 1.7) * exp(-vAge * 6.);
  gl_FragColor = vec4(c * uGain * uTint, 1.);
}`,
'rime.frag': `
varying vec2 vP;
uniform float size;
void main() {
  float r = length(vP) / size, a = atan(vP.y, vP.x), g = smoothstep(.62, 1.7, uTime), n = fbm(vP * 1.3), fern = pow(ridges(vec2(a * 5., r * 4. - n * 2.)), 5.);
  float body = inv(g * .72, g * .98 + .001, r + n * .34) * inv(3.7, 4.9, uTime);
  gl_FragColor = vec4(glow(mix(vec3(.12, .34, .46), vec3(.62, .86, .95), fern * .7 + n * .35)), body * (.42 + .4 * fern));
}`,
'dome.vert': `
varying vec3 vN, vW, vL;
void main() {
  float grow = .75 + .25 * ease(uTime / .5), end = smoothstep(uHit, uHit + .5, uTime);
  vL = position; vN = mat3(modelMatrix) * normal;
  vec4 w = modelMatrix * vec4(position * 3.2 * (grow + end * .5), 1.); vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
'dome.frag': `
varying vec3 vN, vW, vL;
uniform vec4 imp0, imp1, imp2, imp3, imp4, imp5;
uniform vec3 hue;
vec4 hexes(vec2 p) {
  const vec2 s = vec2(1., 1.7320508);
  vec4 c = floor(vec4(p, p - vec2(.5, 1.)) / s.xyxy) + .5, h = vec4(p - c.xy * s, p - (c.zw + .5) * s);
  return dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, c.xy) : vec4(h.zw, c.zw + .5);
}
float ripple(vec4 i, vec3 n) {
  float t = uTime - i.w;
  if (t < 0. || t > 1.1) return 0.;
  float a = acos(clamp(dot(n, i.xyz), -1., 1.));
  return bell((a - t * 1.9) * 7.) * exp(-t * 3.2) * 1.5 + bell(a * 6.) * exp(-t * 7.) * 4.;
}
void main() {
  vec3 n = normalize(vL), V = normalize(cameraPosition - vW);
  if (n.y < -.02) discard;
  vec4 h = hexes(n.xz / (1. + max(n.y, 0.)) * 8.5);
  vec2 q = abs(h.xy);
  float d = .5 - max(dot(q, vec2(.5, .8660254)), q.x), line = inv(.0, .055, d), id = hash(h.zw * .137), fr = pow(1. - abs(dot(normalize(vN), V)), 2.6), born = smoothstep(.0, .22, uTime - .55 * (1. - n.y) - id * .16), end = smoothstep(uHit, uHit + .5, uTime);
  float hit = ripple(imp0, n) + ripple(imp1, n) + ripple(imp2, n) + ripple(imp3, n) + ripple(imp4, n) + ripple(imp5, n);
  float flare = bell((uTime - .55 * (1. - n.y) - id * .16 - .1) * 9.), foot = exp(-max(n.y, 0.) * 16.);
  float I = (fr * .8 + line * (.2 + fr * .7) + .012 + foot * .5 + .05 * step(.8, id) * (.5 + .5 * sin(uTime * 3. + id * 40.))) * born + flare * (.3 + line) * .8 + hit * (.35 + line * 1.2);
  I *= (1. - smoothstep(id * .6, id * .6 + .4, end)) * (1. + 1.8 * smoothstep(uHit - .35, uHit, uTime));
  if (end > 0. && d < end * .42) discard;
  gl_FragColor = vec4(glow((hue + vec3(.35) * sat(I - .7)) * I), 1.);
}`,
'abyss.frag': `
varying vec2 vP;
uniform float open;
void main() {
  float r = length(vP) / max(open, .001);
  if (r > 1.) discard;
  float a = atan(vP.y, vP.x), sw = a + 2.6 / (r + .22) - uTime * 1.9, n = fbm(vec2(cos(sw), sin(sw)) * (1.2 + r * 2.2) + r * 3.), arms = pow(.5 + .5 * sin(sw * 3. + n * 5.), 3.);
  vec3 c = mix(vec3(.002, .002, .012), vec3(.05, .02, .24), smoothstep(.1, .9, r)) + vec3(.2, .16, 1.1) * arms * r * r * 1.3 + vec3(.5, .8, 1.6) * pow(n, 6.) * 5. * r;
  gl_FragColor = vec4(glow(c), inv(.94, 1., r));
}`,
'runes.frag': `
varying vec2 vP;
uniform float open, burst;
uniform vec3 hue;
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * sat(dot(q, d) / dot(d, d))); }
float rune(vec2 p, float id) {
  float s = hash(vec2(id, 1.3)) < .6 ? -.14 : .14, d = seg(p, vec2(s, -.42), vec2(s, .42));
  for (int i = 0; i < 3; i++) {
    float b = hash(vec2(id, float(i) + 3.1)), z = hash(vec2(id + 7., float(i) + 5.7)), y0 = -.34 + .22 * floor(b * 4.), y1 = y0 + (z < .5 ? .19 : -.19);
    if (i == 2 && z < .4) continue;
    if (abs(y1) > .42) y1 = 2. * y0 - y1;
    d = min(d, seg(p, vec2(s, y0), vec2(s - sign(s) * (.22 + .13 * z), y1)));
  }
  return d;
}
void main() {
  float R = max(open, .001), r = length(vP), a = atan(vP.y, vP.x), n = noise2(vec2(a * 7., uTime * 5.)), w = fwidth(r) + .004;
  float rim = .03 / (abs(r - R - .02 * (n - .5)) + .02), c = rim * rim * .55 + bell((r - R) * 7.) * .3;
  float spin = a + uTime * .22, cell = spin / TAU * 16., id = mod(floor(cell) + 16., 16.), rr = 1.27 * R;
  vec2 q = vec2((fract(cell) - .5) * TAU * rr / 16., r - rr) / (.27 * R);
  float lit = smoothstep(0., .12, uTime - .35 - id * .07), d = rune(q, id + 1.);
  c += (inv(.045, .045 + w * 5., d) * 1.5 + .22 * exp(-d * 9.)) * lit * step(abs(q.y), .72);
  c += (inv(0., w * 1.5, abs(r - 1.09 * R)) + inv(0., w * 1.5, abs(r - 1.45 * R))) * .55 * sat(open * 2.);
  c += burst * exp(-r * 2.6) * 1.3;
  gl_FragColor = vec4(glow((hue + .16 * c) * c * inv(2.3, 2.9, r) * step(.02, open)), 1.);
}`,
'pillar.vert': `
uniform float wide, tall;
varying vec2 vP;
void main() {
  vec4 o = modelViewMatrix * vec4(0., (position.y * .5 + .5) * tall, 0., 1.);
  vec3 up = safeNorm((modelViewMatrix * vec4(0., 1., 0., 0.)).xyz), sd = safeNorm(cross(up, o.xyz));
  vP = vec2(position.x, (position.y * .5 + .5) * tall);
  gl_Position = projectionMatrix * vec4(o.xyz + sd * position.x * wide * 3.2 * sizeOf(modelMatrix), 1.);
}`,
'pillar.frag': `
varying vec2 vP;
uniform float power, tall;
uniform vec3 hue;
void main() {
  float y = vP.y, n = fbm(vec2(vP.x * 2.2, y * .32 - uTime * 7.)), m = noise2(vec2(vP.x * 9. + 4., y * .7 - uTime * 16.));
  float x = abs(vP.x) * 3.2 * (1. + .28 * (n - .5)) / (1. + .9 * exp(-y * 1.4));
  float fl = .55 + .9 * noise2(vec2(vP.x * 14., y * .5 - uTime * 21.)) * n, core = exp(-x * x * 9.) * 1.5 + exp(-x * x * 2.2) * .5 * fl, sheath = bell((x - .92) * 3.2) * (.35 + 1.1 * m * m), halo = exp(-x * 1.5) * .3 * inv(2.2, 3.1, x);
  vec3 c = mix(hue * 1.2, vec3(1.3, 1.7, 2.), exp(-x * x * 5.)) * core + hue * (sheath * 1.7 + halo);
  gl_FragColor = vec4(glow(c * power * inv(tall * .55, tall, y) * inv(.85, 1., abs(vP.x))), 1.);
}`,
'coil.vert': `
attribute float ribbon;
attribute vec4 seed;
uniform float wide, power;
varying vec2 vP;
varying float vI;
vec3 path(float y, float s) {
  float a = s * TAU + ribbon * 2.4 + y * (.75 + s * .5) - uTime * (7. + 3. * seed.y), r = wide * (1.05 + .5 * seed.z + .3 * sin(y * 1.7 + uTime * 5. + s * 20.)) * (1. + .8 * exp(-y));
  return vec3(cos(a) * r, y, sin(a) * r);
}
void main() {
  float u = position.x + .5, s = seed.x, y = u * u * 9.;
  vec3 p = path(y, s), d = path(y + .02, s) - p;
  vec4 o = modelViewMatrix * vec4(p, 1.);
  vec3 sd = safeNorm(cross((modelViewMatrix * vec4(d, 0.)).xyz, o.xyz));
  vP = vec2(u, position.y * 2.);
  vI = power * inv(.5, 1., u) * (.4 + .9 * noise2(vec2(u * 9. + s * 40., uTime * 11.)));
  gl_Position = projectionMatrix * vec4(o.xyz + sd * position.y * (.07 + .06 * seed.w) * 2. * sizeOf(modelMatrix), 1.);
}`,
'coil.frag': `
varying vec2 vP;
varying float vI;
uniform vec3 hue;
void main() { float x = abs(vP.y); gl_FragColor = vec4(glow((vec3(1.3) * exp(-x * x * 26.) + hue * exp(-x * 3.2) * (1. - x)) * vI), 1.); }`,
'flame.vert': `
attribute vec4 place, shape, seed;
varying vec2 vP;
varying vec3 vD;
void main() {
  float t = uTime - place.w, life = shape.z;
  if (t < 0. || uTime > shape.w + life) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float c = fract(t / life), k = floor(t / life), on = place.w + (k + 1.) * life > shape.w + life ? 0. : 1.;
  vec3 b = vec3(place.x, place.y + c * shape.y * .5, place.z);
  b.xz = turn(c * 1.4 + uTime * .5) * b.xz * (1. - .3 * c);
  vec4 o = modelViewMatrix * vec4(b, 1.);
  vec3 up = safeNorm((modelViewMatrix * vec4(0., 1., 0., 0.)).xyz), sd = safeNorm(cross(up, o.xyz));
  float s = sizeOf(modelMatrix), w = shape.x * (.55 + .75 * sin(c * PI));
  vP = position.xy; vD = vec3(c, seed.x * 60. + k * 7., on);
  gl_Position = projectionMatrix * vec4(o.xyz + (sd * position.x * w + up * (position.y * .5 + .42) * shape.y) * s, 1.);
}`,
'flame.frag': `
varying vec2 vP;
varying vec3 vD;
void main() {
  float y = vP.y * .5 + .5, c = vD.x, n = fbm(vec2(vP.x * 1.25 + vD.y, y * 1.5 - uTime * 2.1)), m = noise2(vec2(vP.x * 4.2 + vD.y * 1.7, y * 3.6 - uTime * 4.6));
  float x = vP.x + (n - .5) * .75 * y, body = 1.18 - abs(x) * (1.05 + 1.5 * y * y) - y * .62 - .2 * inv(0., .16, y);
  float up = smoothstep(.05, .45, y), f = body + ((n - .5) * 1.15 + (m - .5) * .42) * (.25 + .75 * up) - c * .55;
  float skin = smoothstep(.12, .42, f), heart = smoothstep(.4, 1.05, f);
  vec3 col = vec3(1.25, .15, .012) * skin + vec3(1.35, .72, .13) * heart + vec3(.5, .6, .42) * heart * heart;
  gl_FragColor = vec4(glow(col * vD.z * smoothstep(0., .12, c) * inv(.55, 1., c) * .5 * smoothstep(0., .3, y) * inv(.8, 1., abs(vP.x)) * inv(.84, 1., y)), 1.);
}`,
};
