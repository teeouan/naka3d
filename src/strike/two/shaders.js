// ดัดแปลงจาก Nightglass Afterstrike © 2026 Kevin Ngo (MIT) https://github.com/kevintngo/nightglass-afterstrike · สัญญาเต็มใน web/licenses.txt
export default {
'basalt.frag': `varying vec3 Q, P;
varying vec4 args;
void main() {
  vec3 n = safeNorm(cross(dFdx(P), dFdy(P)));
  vec2 st = Q.xz + Q.y * vec2(.43, .62);
  float mottled = fbm(st * 8.42);
  float fleck = noise2(st * 24.87);
  float glint = pow(sat(dot(n, normalize(vec3(-.48, .88, -.19)))), 8.);
  float l = sat(dot(n, keyLight()));
  float grit = pow(max(.01, .88 * mottled + fleck * .51), 2.67);
  vec3 c = (vec3(.06, .072, .088) * (.084 + .92 * l) + vec3(.043, .056, .077) * glint) * grit;
  float noiseMix = fbm(st * 7.83 + uTime * .22);
  float edge = abs(noiseMix - .483);
  float fissure = (1. - smoothstep(.005, .038, edge)) * smoothstep(.41, .75, mottled);
  float heat = args.x;
  float back = sat(-args.y * .81 + .29);
  float base = sat(-n.y + .07);
  float fire = (.009 + .58 * fissure + back * back * (.33 + 1.02 * fleck) + .81 * pow(base, 3.)) * heat;
  if (args.z < .5) {
    float seam = smoothstep(.72, 1.019, args.w + .33 * (noiseMix - .51));
    float flame = smoothstep(.31, .86, noiseMix + .214 * fleck);
    fire += heat * (.34 + flame * 1.34) * seam * (.43 + .57 * back);
    c += vec3(.09, .013, .004) * heat * heat * seam;
  }
  if (args.z > 1.5)
    fire = (.093 + 1.72 * smoothstep(.48, .926, -args.y) + .58 * fissure) * args.x * inv(.072, .88, P.y);
  if (args.z > .5 && args.z < 1.5)
    fire *= .39;
  c += gold(fire * 1.03) * vec3(1., .62, .33) * (.14 + .91 * noiseMix);
  gl_FragColor = vec4(glow(c), 1.);
}
`,
'basalt.vert': `#include "forge"
attribute vec4 block, seed;
varying vec3 Q, P;
varying vec4 args;
void main() {
  float t = uTime, h = t - uHit, dt = max(.0, h), co = min(uHit, t);
  float lift = splitting(co), sep = 1.149 + lift * .218 - .231 * smoothstep(1.31, 1.664, co);
  vec3 q = erode(position, seed);
  Q = q + seed.xyz * 23.;
  vec3 C = block.xyz;
  vec3 axis = normalize(seed.xyz * 2. - 1.);
  vec3 a = forge(C * sep + (seed.xyz - .5) * (.132 + .165 * lift), co);
  float air = .0, rad = .472 + .064 * seed.z;
  vec3 center = a + vec3(0., ballY(co), 0.);
  float heat = .67 + lift * .71 - .44 * smoothstep(1.31, 1.67, t);
  float inward = dot(normalize(C), q);
  if (block.w > .5) {
    float ang = block.x + t * .617;
    float d = block.z + lift * .35;
    center = vec3(cos(ang) * d, block.y + .27 * sin(t * 3.8 + seed.x * 47.), sin(ang) * d);
    rad = .052 + seed.w * seed.w * .274;
    heat = .22;
    inward = 0.;
    air = co;
    center.y -= 1.33 * smoothstep(1.596, 2.07, t);
    rad *= inv(1.51, 2.09, t);
  }
  if (h > 0.) {
    vec2 direction = normalize(a.xz + seed.yw - .5);
    float speed = 2.28 + seed.z * 6.4;
    float vy = 3.28 + seed.y * 5.14;
    float d = (1. - exp(-1.31 * dt)) * .763;
    float touch = (vy + sqrt(max(0., vy * vy + 34. * (center.y - .18)))) / 17.;
    center.xz += direction * speed * d;
    float age = max(.0, h - touch);
    center.y = max(.15, center.y + dt * vy - 8.5 * dt * dt) + max(.0, age * (2.3 - 8.51 * age));
    heat = .92 * inv(.29, 1.54, h);
    air = min(dt, touch) + .36 * age;
    rad *= inv(1.28 + seed.y * .29, 2.09 + seed.x * .36, h);
  }
  q = around(q, axis, air * (4. + 2.1 * seed.w) + (.21 + lift * .38) * (seed.x - .5));
  P = center + forge(q * rad, co);
  vec3 aQ = abs(position);
  float bevel = min(max(aQ.x, aQ.y), min(max(aQ.y, aQ.z), max(aQ.x, aQ.z)));
  args = vec4(heat, inward, block.w, bevel);
  if (rad < .002) {
    gl_Position = vec4(2., 2., 2., 1.);
    return;
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);
}
`,
'breaker.frag': `varying vec3 zone, W;
void main() {
  vec2 p = vec2(zone.x * 136., zone.y * 4. - uTime * 3.61);
  float n = fbm(p + .68 * fbm(p * 1.89));
  float f = bell((zone.y + .1 + .27 * (n - .52)) * 2.42);
  float foam = smoothstep(.41, .92, n + .46 * f);
  float shine = pow(abs(dot(normalize(cross(dFdx(W), dFdy(W))), normalize(cameraPosition - W))), 3.);
  vec3 c = mix(vec3(.014, .172, .352), vec3(.45, 1.05, 1.57), foam * (n + .14));
  c += vec3(.22, .57, .831) * shine * pow(n, 2.);
  gl_FragColor = vec4(glow(c), sat((.26 + 1.23 * foam) * zone.z * sqrt(f)));
}
`,
'breaker.vert': `attribute float ribbon;
varying vec3 zone;
varying vec3 W;
void main() {
  float h = uTime - uHit;
  float s = uv.x, v = uv.y * 2. - 1., a = TAU * s;
  vec2 D = vec2(cos(a), sin(a));
  float n = fbm(D * 23. + v * .38 + h * .82);
  float rough = fbm(D * 72. + v * 3.1);
  float u = sat(h / 1.76);
  float radius = 1.69 + 5.47 * (1. - pow(1. - u, 2.14)) + .51 * (n - .5) + v * .91;
  float fade = gate(-.17, .041, .22, 1.99, h);
  float cap = bell(2.72 * (v + .13));
  float height = (.26 + n * .76 + .64 * rough) * cap * fade;
  vec3 P = vec3(D.x * radius, .033 + height, D.y * radius);
  W = (modelMatrix * vec4(P, 1.)).xyz;
  zone = vec3(s, v, fade);
  gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.);
}
`,
'brush.frag': `varying vec4 detail;
varying vec2 p;
uniform float layer, part;
void main() {
  float s = p.x, z = p.y, t = uTime, d = detail.x;
  if (d < .001)
    discard;
  float edge = inv(.0, 1., abs(z));
  vec2 q = p * vec2(9., 4.) + vec2(-t * 8., .14 * t);
  float n = fbm(q * vec2(1.15, 1.62) + .91 * noise2(q));
  float wave = sin(z * 42. + 6.4 * n + 6.1 * s - 3.8 * t);
  float blade = bell((s - .993) * 138.) * edge;
  float a = 1.;
  vec3 c;
  if (layer == 0.) {
    float f = n + .079 * wave + .21 * sin(PI * s);
    float vel = pow(max(0., f), 4.) * .6 + .044;
    c = vec3(1.24, .001, .011) * vel + vec3(.66, .012, .009) * pow(max(0., f + .51 * abs(z)), 5.) * .29;
    c += vec3(1., .293, .079) * (3.68 * blade + 2.47 * bell((z - .87) * 12.) * detail.w);
    a = d * inv(.85, 1., abs(z)) * smoothstep(.14, .76, n + detail.w * .72) * detail.w * 1.23;
    if (part > 1.5) {
      c += vec3(1., .3, .126) * 4.84 * edge * edge * detail.w * d * d;
    }
  } else {
    float e = edge * detail.y * d * detail.w * (.16 + .95 * smoothstep(.21, .66, n + .17 * wave));
    c = (vec3(1., .009, .005) * e * 1.71 + vec3(1., .37, .16) * pow(e, 3.) * 1.46);
    if (part > 1.5)
      c *= 1.07;
  }
  gl_FragColor = vec4(glow(c), sat(a));
}
`,
'brush.vert': `attribute vec4 seed;
attribute float ribbon;
varying vec4 detail;
varying vec2 p;
uniform float part, layer;
void main() {
  float t = uTime, h = t - uHit, s = uv.x, w = uv.y * 2. - 1.;
  float offset = 0., thickness = .93, offsetY = 0., lag = 0., intensity = 1.;
  if (layer > 0.) {
    float k = seed.x * 7. + seed.z * 22.;
    offset = (seed.y - .5) * 2.25 + .51 * sin(s * 9. + k + 4. * t) + .17 * cos(s * 14. + t * 3. + k);
    offsetY = (seed.z - .5) * 1.56 + .16 * cos(s * 6. + k * .94 + 2. * t);
    lag = .83 * sin(k * .8 + s * 4.7 + 2.4 * t) * (1. - s);
    thickness = .009 + seed.w * seed.w * .047;
    intensity = .22 + .81 * seed.y;
    if (ribbon < 1.5) {
      offset = (.83 - ribbon * 1.55);
      lag = 0.;
      offsetY = 0.;
      thickness = ribbon < .5 ? .073 : .024;
      intensity = 1.38;
    }
  }
  vec3 P;
  float a = -.59 + 10.4 * t - 4.92 * (1. - s + lag * .33), radius = 4.43;
  float tail = pow(max(0., s), .68) * (.76 + .45 * sin(s * PI));
  float fade = inv(.62, .91, t);
  if (part == 1.) {
    fade = gate(1.37, 1.47, 2.013, 2.26, t);
    float d = max(.0, t - 1.385);
    a = -.47 + d * 7.84 - min(d * 8.1, 4.8) * (1. - s + lag * .19);
    radius = 4.16 * (1. - .79 * smoothstep(1.65, 2.36, t - .19 * (1. - s)));
  }
  if (part < 1.5) {
    float wa = (w * thickness + offset) * tail;
    float rad = radius + wa + .33 * sin(2. * a + .98) - .26 * cos(3. * a - 1.3) + .17 * sin(6. * s + 3. * t);
    P = vec3(cos(a) * rad, 1.23 - .71 * sin(a) + offsetY * tail + .35 * wa, sin(a) * .9 * rad);
    if (part > .5)
      P += vec3(-1.32, 1.71, -.12) * smoothstep(1.74, 2.24, t);
    P.y = max(.069, P.y);
    float tip = pow(s, 24.);
    P.xz -= vec2(cos(a), sin(a)) * (.29 + .6 * (1. - w)) * tip;
    P.y += .19 * sin(a * 3. - .9) + tip * .18;
  } else {
    fade = gate(-.125, -.057, .059, .29, h);
    float x = mix(-8., 8., s);
    tail = pow(max(.0, sin(PI * s)), .64);
    float wa = (w * thickness + offset) * tail * (.74 + .24 * sin(13. * h));
    P = vec3(x - .57 * wa, .47 + .3 * wa + .38 * offsetY * tail + .047 * sin(2. * x), x * .757 + .74 * wa);
    fade *= 1. - smoothstep(-.08, .0, s - (h + .124) * 7.36);
  }
  p = vec2(s, w);
  detail = vec4(fade, intensity, seed.w, tail);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);
}
`,
'conduit.vert': `attribute vec4 seed;
attribute float ribbon;
uniform float stage;
varying vec4 charge;
vec2 fuzz(float u, float k) {
  vec2 v = vec2(u, k);
  return vec2(fbm(v), fbm(v + 17.9)) - .5;
}
void main() {
  float t = uTime, s = uv.x, w = uv.y * 2. - 1., h = t - uHit;
  float k = floor(t * 26.) * .39 + seed.w * 62.52;
  float rad = .027, l = 1., intensity = 1.;
  vec3 A = vec3(3.38, .0, -2.32), B = vec3(.5658, 0., .8245), P = vec3(0.);
  vec2 n = fuzz(s * 6., k) + fuzz(s * 31., k) * .29;
  float a = seed.x * TAU + sin(t * 4.6 + seed.w * 3.) * .58;
  if (stage == 0.) {
    float side = mod(ribbon, 2.);
    a = (mod(floor(ribbon * .5), 2.) - .5) * 3.14 + sin(t * 3.32 + floor(ribbon * .5) * .019) * .51 + 1.56;
    float minor = floor(ribbon * .25);
    P = (side - 1. + s) * A + B * 2.14 * sin(a) + vec3(.0, 2.62 + 2.14 * cos(a), .0);
    vec2 scatter = n * sin(s * PI) * (.69 + .145 * minor);
    P += B * scatter.x + vec3(.0, scatter.y, .0);
    l = inv(1.47 + .24 * side, 1.61 + .33 * side, t);
    intensity = (minor < 1. ? 2.1 : .58) * (.68 + .39 * sin(seed.x * 34. + t * 37.));
    rad = minor < 1. ? .054 : .013;
  } else if (stage == 1.) {
    float u = mix(-3.72, 3.72, s);
    vec2 off = n * (ribbon < 1. ? .014 : .35 + .6 * seed.x) * (.31 + .77 * smoothstep(2.35, 2.93, t));
    P = u * A + B * off.x + vec3(0., 2.62 + off.y, .0);
    float farEnd = 1. - smoothstep(.0, .097, u - (t - 1.5) * 3. + 1. - smoothstep(2.14, 2.47, t) * 2.11);
    float back = smoothstep(-.21, .04, u + (t - 1.5) * 6. + 1.15);
    l = farEnd * back * gate(1.478, 1.54, 2.44, 2.65 + seed.x * .47, t);
    if (ribbon < .5) {
      rad = .116 + .019 * sin(52. * t);
      intensity = 2.71;
    } else if (ribbon < 1.5) {
      rad = .53;
      intensity = .39;
    } else {
      rad = .022 + .018 * seed.x;
      intensity = .67 * seed.z + .45;
    }
  } else if (stage == 2.) {
    float dt = h - .29 * seed.w, q = sin(s * PI);
    a = ribbon * 2.4 + seed.x * .51;
    vec3 D = vec3(cos(a), 0., sin(a));
    float d = ease(dt * 4.41) * s * (2.23 + seed.z * 4.29);
    vec2 off = n * (1.1 + seed.z) * q;
    P = A + D * d +
        vec3(-D.z * off.x, abs(off.y) + mix(2.61, .14, smoothstep(.0, .31, h + s * .09)), D.x * off.x);
    if (ribbon < 10.)
      P.y += s * (1. + seed.w * 5.57);
    l = gate(-.064, .001, .18, .37 + .43 * seed.z, dt) * inv(.081, .94, s);
    rad = .011 + seed.x * .052;
    intensity = 1.36 + seed.w * 1.73;
  } else {
    a = seed.w * TAU + t * 4.5 + 5.74 * s;
    float extent = .3 + 1.21 * s;
    P = vec3(.0, 2.62, .0) - A + extent * (sin(a) * B + vec3(0., cos(a), .0));
    P += (s - .5) * A * .73;
    l = inv(1.46, 1.61, t) * sin(PI * s) * .73;
    rad = .041;
  }
  vec4 mv = modelViewMatrix * vec4(P, 1.);
  float ang = stage == 2. ? a + .8 : stage == 3. ? a : .42;
  mv.xy += vec2(-sin(ang), cos(ang)) * w * rad * sizeOf(modelMatrix);
  gl_Position = projectionMatrix * mv;
  charge = vec4(w, l, intensity, s);
}
`,
'crane.frag': `varying vec3 B, pos, W;
varying float face;
void main() {
  vec3 n = safeNorm(cross(dFdx(W), dFdy(W)));
  float f = dot(n, keyLight());
  vec3 width = max(fwidth(B), vec3(.00001));
  vec3 line = B / width;
  float edge = 1. - smoothstep(.06, .89, min(min(line.x, line.y), line.z));
  float k = face * (.93 + .13 * fbm(pos.xy * 54. + pos.z * 17.));
  vec3 c = mix(vec3(.056, .031, .103), vec3(.96, .856, .761), sat(.36 + .62 * f)) * k * k * k *
           (.73 + .22 * abs(n.y));
  c += vec3(.133, .048, .134) * pow(sat(1. - abs(dot(n, normalize(cameraPosition - W)))), 2.);
  c = mix(c, vec3(1.49, .523, .082) * (.52 + k * .46), edge * .76);
  gl_FragColor = vec4(glow(c), 1.);
}
`,
'crane.vert': `#include "foldpath"
attribute float which, wing, paper;
attribute vec3 bary;
attribute vec4 seed;
varying vec3 B, pos, W;
varying float face;
void main() {
  float d = uTime - landing(which), t = min(uTime, landing(which) - .007);
  vec3 center = glide(which, t);
  vec3 F = safeNorm(glide(which, t + .006) - glide(which, t - .006));
  vec3 side = safeNorm(cross(F, vec3(0., 1., 0.)));
  vec3 up = cross(side, F);
  float bank =
      .14 * sin(5. * t + seed.y * 3.) - .58 * gate(.32, .87, -.34 + landing(which), landing(which) + .03, t);
  up = around(up, F, bank);
  side = around(side, F, bank);
  vec3 q = position;
  if (wing > .5) {
    float s = sign(q.z);
    q.yz -= vec2(.045, .128 * s);
    float flap = .53 * sin(t * 12. + which * .81 + .58 * q.x) - .14 + .49 * smoothstep(-.57, -.26, d);
    q.yz = turn(-s * flap) * q.yz;
    q.yz += vec2(.045, .128 * s);
  }
  float scale = (which == 0. ? 1.19 : .791 + .13 * seed.z) * (1. - smoothstep(-.21, .009, d));
  vec3 p = center + scale * (F * q.x + side * q.z + up * q.y);
  B = bary;
  pos = q;
  face = paper;
  W = (modelMatrix * vec4(p, 1.)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.);
}
`,
'crater.frag': `varying vec2 vP;
void main() {
  vec2 p = vec2(vP.x, -vP.y);
  float r = length(p), h = uTime - uHit;
  vec2 dir = p / (r + .001);
  float n = fbm(p * 3.1), grit = fbm(p * 11. + n);
  float edge = 3.71 + .73 * (n - .51);
  float ring = bell(8.6 * (r - 3.04 + .29 * (n - .5)));
  float leading = gate(-2.6, -2.49, -.21, .04, h);
  float impact = smoothstep(-.016, .073, h);
  float speed = inv(7.68 * ease((h + .016) * 2.4), 7.68 * ease((h + .016) * 2.4) + .62, r);
  float ang = atan(p.y, p.x);
  float bend = sin(ang * 4.) * .71 + cos(ang * 6.) * .62;
  float dist = abs(sin(10. * ang + bend + n * 1.45 + grit * .67));
  float cracks = bell(dist * 16.) + .12 * bell(3.57 * dist);
  float inside = abs(n - .45);
  float heat =
      (cracks * 2.36 + (bell(inside * 32.) + .31) * grit * inv(.56, 2.41, r)) * impact * inv(.34, 2.33, h);
  heat *= speed * (.67 + 1.22 * grit);
  vec3 c = gold(heat) + vec3(.016, .011, .012) * grit;
  c += gold(ring * leading * (.21 + grit)) * .92;
  float alpha = impact * speed * inv(edge, edge + .39, r) * inv(1.68, 2.48, h);
  gl_FragColor = vec4(glow(c), sat(leading * (ring + .64 * inv(1.1, 3.41, r)) + alpha));
}
`,
'dust.frag': `varying vec3 vGlow;
varying vec2 coord;
void main() {
  gl_FragColor = vec4(vGlow * inv(.0, .97, length(coord)), 1.);
}
`,
'facing.vert': `varying vec2 vP;
void main() {
  vP = position.xy;
  vec4 pos = modelViewMatrix * vec4(0, 0, 0, 1);
  pos.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
  gl_Position = projectionMatrix * pos;
}
`,
'flight.frag': `varying vec4 trail;
void main() {
  float s = trail.x, w = trail.y, k = trail.w;
  float f = inv(.02, 1., abs(w)) * trail.z * pow(s, .73);
  float n = fbm(vec2(7. * s - uTime * 6., w * 2.3));
  vec3 c = mix(vec3(1.63, .72, .152), vec3(.36, .037, 1.42), step(.5, k));
  if (k < .5)
    f *= .96 + .54 * n;
  if (k > 2.5)
    f *= .18 + .82 * n;
  gl_FragColor = vec4(glow(c * f + vec3(1., .84, .62) * f * f * .25), 1.);
}
`,
'flight.vert': `#include "foldpath"
attribute vec4 seed;
attribute float ribbon;
varying vec4 trail;
void main() {
  float i = floor(ribbon / 8.), j = mod(ribbon, 8.);
  float s = uv.x, w = 2. * uv.y - 1., h = landing(i), t = uTime - (1. - s) * (.29 + .171 * seed.w);
  vec3 P = glide(i, t), D = glide(i, t + .006) - glide(i, t - .006);
  float a = seed.z * TAU + s * 5.5 + t * 4.7;
  if (j > .1)
    P += vec3(.43 * cos(a), .42 * sin(a + .34), .46 * sin(a));
  vec4 mv = modelViewMatrix * vec4(P, 1.);
  vec2 f = normalize((modelViewMatrix * vec4(D, .0)).xy + .0001);
  float radius = j < .5 ? .136 : j < 2.5 ? .059 : .013 + .017 * seed.x;
  mv.xy += vec2(-f.y, f.x) * radius * w * sizeOf(modelMatrix) * (.4 + .6 * s);
  trail = vec4(s, w, inv(h - .034, h + .014, t) * inv(h + .057, h + .36, uTime), j);
  gl_Position = projectionMatrix * mv;
}
`,
'flower.frag': `varying vec3 P, pig;
varying vec2 face;
void main() {
  float s = face.x, w = face.y;
  float n = fbm(vec2(s * 3., w * 8.21 + pig.y));
  float stripe = .5 + .5 * cos(w * 26. + n * 6. + s);
  vec3 N = safeNorm(cross(dFdx(P), dFdy(P)));
  float light = .43 + .72 * sat(dot(N, keyLight()));
  vec3 c = mix(vec3(1.62, .212, .031), vec3(1.14, .039, .027), smoothstep(.0, .49, s));
  c += vec3(.38, .167, .151) * (smoothstep(.74, 1., s) + .44 * stripe * n + .56 * pow(abs(w), 6.));
  c *= light * (.54 + .44 * pig.y + .21 * stripe) * (.64 + .36 * s);
  if (pig.z > 20.5)
    c = vec3(2.89, .97, .062) * (.6 + .62 * n);
  gl_FragColor = vec4(glow(c), 1.);
}
`,
'flower.vert': `#include "vine"
attribute vec4 seed, corolla;
attribute vec2 ids;
attribute float phase;
varying vec3 P, pig;
varying vec2 face;
void main() {
  float j = ids.y, s = uv.x, w = 2. * uv.y - 1.;
  float t = uTime, opening = smoothstep(2.27 + ids.x * .036, 2.67 + ids.x * .037, t);
  float life = opening * inv(3.26 + .013 * ids.x, 3.44 + .012 * ids.x, t);
  vec3 center = corolla.xyz;
  if (ids.x > 7.5) {
    float u = .16 + .048 * (ids.x - 8.);
    vec3 F, U, V;
    frameAt(u, center, F, U, V);
    float ang = twist(u) + seed.x * .1 + floor(phase) * 1.2566;
    center += diameter(u) * (.31 * U + .42 * V + .21 * vec3(.0, 1., .0));
    opening = .82 + .18 * sin(t * 4. + phase);
    life = inv(3.07, 3.46, t);
  }
  float radius = corolla.w * life;
  vec3 view = normalize(vec3(.62 * sin(phase), .746 + .41 * cos(phase * 1.37), .73 + .39 * cos(phase)));
  vec3 right = safeNorm(cross(view, vec3(0., 1., 0.)));
  vec3 up = cross(view, right);
  float a = j * .897598 + phase + floor(j / 7.) * .451 + .09 * sin(t * 3. + phase);
  vec3 N = cos(a) * right + sin(a) * up, S = cross(view, N);
  float tier = floor(j / 7.);
  float v = sqrt(max(0., sin(PI * s))) * (.184 + .28 * s) * w;
  float d = mix(.34, 1., opening) * s * (.84 + .31 * seed.y);
  float ripples = .044 * cos(13. * w + phase) * s * s;
  vec3 petal =
      N * (d - .046 * w * w * s) + S * v +
      view * (s * .49 - .57 * s * s + .36 * w * w * s + .29 * s * tier + ripples + .47 * s * (1. - opening));
  P = center + radius * petal * (1. - .239 * tier);
  if (j > 20.5)
    P = center +
        radius * (view * (.28 + .081 * sin(s * PI)) + s * .152 * (up * cos(w * PI) + right * sin(w * PI)));
  face = vec2(s, w);
  pig = vec3(tier, seed.w, j);
  if (life < .001) {
    gl_Position = vec4(2., 2., 2., 1.);
    return;
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);
}
`,
'foldpath': `float landing(float i) {
  if (i < 3.5)
    return (38. + i * 7.) / 24.;
  return i < 4.5 ? 65. / 24. : i < 5.5 ? 71. / 24. : 76. / 24.;
}
vec3 opening(float i) {
  if (i < .5)
    return vec3(-3.14, 2., 2.25);
  if (i < 1.5)
    return vec3(-1.62, 1.61, -.74);
  if (i < 2.5)
    return vec3(.38, 1.83, -2.2);
  if (i < 3.5)
    return vec3(2.98, 1.71, -3.68);
  if (i < 4.5)
    return vec3(4.13, 1.73, -.21);
  if (i < 5.5)
    return vec3(3.82, 1.68, 2.83);
  return vec3(1.04, 1.78, 3.01);
}
vec3 glide(float i, float s) {
  float h = landing(i), dive = smoothstep(h - .58, h, s);
  float a = 1.47 + .899 * i - 3.84 * (s - .91) - dive * .89;
  float dist = (4.69 - .65 * max(.0, s - .93)) * (1. - dive);
  vec3 arc = vec3(cos(a) * dist, (1.54 + .31 * sin(2.32 * s + .91 * i) + .52 * dive) * (1. - dive) + .11,
                  sin(a) * dist);
  vec3 start = opening(i);
  vec3 end = vec3(cos(1.47 + .899 * i) * 4.69, 1.65, sin(1.47 + .899 * i) * 4.69);
  vec3 ctrl = start + vec3(-3.27, .81, 2.21);
  if (i > 3.5)
    ctrl = start + vec3(-1.43, .39, 1.47);
  vec3 back = end + vec3(-sin(1.47 + .899 * i) * 2.3, .17, cos(1.47 + .899 * i) * 2.3);
  float b = s / .91, c = 1. - b;
  vec3 first = start * c * c * c + 3. * ctrl * b * c * c + 3. * back * b * b * c + end * b * b * b;
  vec3 approach = start + vec3(-6.63, .33, 4.26) * s;
  first = mix(approach, first, smoothstep(-.07, .13, s));
  return mix(first, arc, smoothstep(.754, 1.03, s));
}
`,
'forge': `float splitting(float t) {
  return gate(.18, 1.03, 1.31, 1.665, t);
}
float ballY(float t) {
  return 3.06 + .105 * sin(t * 3.16) + .27 * splitting(t) - 1.69 * pow(smoothstep(2.193, 2.55, t), 2.);
}
vec3 forge(vec3 q, float t) {
  q.xy = turn(.046 + .074 * sin(t * 1.86)) * q.xy;
  q.zy = turn(.089 * sin(t * 2.71)) * q.zy;
  q.xz = turn(.548 + .132 * t + .056 * splitting(t)) * q.xz;
  return q;
}
vec3 erode(vec3 q, vec4 rnd) {
  vec3 b = clamp(q, -.632, .632);
  vec3 d = q - b;
  float rough = (hash(floor(q.xy * 3.94 + q.z * 2.22) + rnd.xy * 65.3) - .5);
  vec3 p = b + safeNorm(d) * (.415 + .182 * rough);
  return p * (.952 + .105 * noise2(q.zy * 3.11 + q.x * 2.9 + rnd.zw * 11.));
}
`,
'furnace.frag': `#include "forge"
varying vec3 point;
void main() {
  float n = fbm(point.xy * 5. + point.z * 2.31 + uTime * 1.62);
  float f = 1.31 + 3.28 * n + 1.34 * splitting(uTime);
  gl_FragColor = vec4(glow(vec3(1., .058, .006) * f + vec3(.71, .11, .008) * f * f * .48), 1.);
}
`,
'furnace.vert': `#include "forge"
varying vec3 point;
void main() {
  float t = uTime, h = t - uHit;
  float s = 1.752 + splitting(t) * .31 - .26 * smoothstep(1.31, 1.664, t);
  point = position;
  vec3 P = forge(point * s * inv(.0, .34, h), t) + vec3(.0, ballY(t), .0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);
}
`,
'gate.frag': `varying vec3 P, paint, worldPos;
varying float energy;
void main() {
  vec3 q = worldPos;
  vec3 n = safeNorm(cross(dFdx(q), dFdy(q)));
  vec3 e = normalize(cameraPosition - q), v = reflect(-e, n);
  vec3 sky = vec3(.16, .32, .58) * smoothstep(.1, .78, v.y);
  float k = pow(max(0., dot(v, normalize(vec3(-.43, .8, -.14)))), 14.);
  float occl = .51 + .55 * max(0., dot(n, keyLight()));
  float scratch = fbm(P.xy * 31. + P.z * 15.);
  vec3 metal = mix(vec3(.042, .061, .084), vec3(.43, .222, .058), smoothstep(.45, 1., paint.x));
  vec3 c = metal * (sky * .47 + .078 + 3.8 * k + .042 * abs(n.z)) * occl * (.27 + .99 * scratch);
  c += vec3(.006, .032, .051) * energy * (.25 + .71 * abs(n.y)) * .51;
  c += vec3(.148, .25, .451) * pow(1. - abs(dot(n, e)), 3.);
  if (paint.x > 1.5)
    c = vec3(.046, .43, 1.1) * energy * (.77 + .29 * cos(13. * paint.y + uTime * 14.));
  gl_FragColor = vec4(glow(c), 1.);
}
`,
'gate.vert': `attribute vec4 seed;
attribute float part;
attribute vec3 finishID;
varying vec3 P, paint, worldPos;
varying float energy;
void main() {
  float t = uTime, i = floor(part / 8.), j = mod(part, 8.);
  float dt = t - 1.5 - i / 3., h = max(.0, dt);
  float angle =
      .785398 * j + (.14 + i * .475) + (i == 1. ? -1. : 1.) * (t * .74 + min(t, 1.65) * min(t, 1.65) * 1.65);
  float locked = .785398 * j + (.14 + i * .475) +
                 (i == 1. ? -1. : 1.) * ((t - h) * .74 + pow(min(t - h, 1.65), 2.) * 1.65);
  angle = mix(angle, locked, smoothstep(0., .16, h));
  vec3 base = vec3(3.38, 0., -2.32) * (i - 1.) + vec3(.0, 2.62, .0);
  vec3 N = vec3(0., cos(angle + .3927), sin(angle + .3927));
  vec3 C = N * 2.235;
  vec3 q = position;
  q.yz = turn(angle) * q.yz;
  vec3 axis = normalize((seed.xyz - .5) + vec3(.25, .0, .0));
  vec3 local = around(q - C, axis, h * (seed.x - .54) * 6.);
  float life = inv(1.03 + seed.w * .34, 1.81 + seed.y * .5, h);
  vec3 B = C + N * (2.1 + seed.x * 2.48) * h +
           vec3((seed.z - .31) * 6. * h, (1.1 + seed.w * 2.81) * h - 5.79 * h * h, 0.);
  B.y = -2.41 + abs(B.y + 2.41) * (B.y < -2.41 ? .174 : 1.);
  vec3 D = local * pow(life, .45) + B;
  D.xz = turn(-.60155) * D.xz;
  P = D + base;
  paint = finishID;
  worldPos = (modelMatrix * vec4(P, 1.)).xyz;
  energy = .73 + .21 * sin(t * 11. + i) + 3.22 * bell(dt * 6.) + 1.2 * smoothstep(.38, 1.55, t);
  energy *= inv(.31, 1.7, dt);
  if (life < .001) {
    gl_Position = vec4(2., 2., 2., 1.);
    return;
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);
}
`,
'geyser.frag': `varying vec3 accent;
void main() {
  float s = accent.x, w = accent.y;
  float v = fbm(vec2(w * 2., s * 8. - 5. * uTime) + fbm(accent.xy * 5.31 - uTime));
  float e = pow(max(.0, v + .087), 2.8) * accent.z * inv(.41, 1., abs(w)) * inv(.18, 1., s);
  gl_FragColor = vec4(glow(gold(e * 3.6)), 1.);
}
`,
'geyser.vert': `attribute vec4 seed;
attribute float ribbon;
varying vec3 accent;
void main() {
  float dt = uTime - uHit - seed.z * .31, a = ribbon * 2.44 + seed.x, s = uv.x, w = 2. * uv.y - 1.;
  float life = gate(-.042, .041, .13, .47 + .61 * seed.w, dt);
  float k = ease(dt * 2.16);
  float r = .16 + seed.z + .74 * seed.w + s * k * (.12 + 3.79 * seed.x);
  float y = .07 + s * (2.57 + 3.73 * seed.y) * k - s * dt * dt * 6.4;
  vec3 q = vec3(cos(a) * r, y, sin(a) * r);
  vec4 mv = modelViewMatrix * vec4(q, 1.);
  mv.x += w * (.14 + .71 * seed.z) * sizeOf(modelMatrix) * (1. - .83 * s);
  accent = vec3(s, w, life);
  gl_Position = projectionMatrix * mv;
}
`,
'lobes.frag': `varying vec3 P;
varying vec2 data;
void main() {
  if (P.y < .02)
    discard;
  float x = pow(abs(cos(data.y * TAU)), 8.);
  gl_FragColor = vec4(glow(vec3(.009, .21, .81) * (.29 + 1.3 * pow(abs(sin(data.y * TAU)), 2.)) +
                           vec3(.71, 1.64, 2.56) * (x + pow(data.x, 7.))),
                      .89);
}
`,
'lobes.vert': `#include "swim"
attribute float ribbon;
varying vec3 P;
varying vec2 data;
void main() {
  float s = uv.x, a = uv.y * TAU, k = 2. * ribbon - 1.;
  float d = 1.46 + 1.43 * s - .33 * s * s;
  float w = .291 * (1. - .74 * s);
  float x = k * (.469 + .381 * sin(s * 3.34) + .529 * pow(s, 5.));
  P = along(d, x + w * cos(a), .19 + .235 * sin(3.31 * s) + w * sin(a) * .66);
  data = vec2(s, uv.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);
}
`,
'mantle.frag': `varying vec3 P, W;
varying vec2 coord;
vec2 atlas(vec2 p) {
  return vec2(hash(p), hash(p + 37.));
}
float constellations(vec2 c) {
  vec2 cell = floor(c), st = fract(c);
  float s = .0;
  for (int i = -1; i <= 1; i++)
    for (int j = -1; j <= 1; j++) {
      vec2 off = vec2(float(i), float(j)), uv = cell + off;
      vec2 A = off + .18 + .64 * atlas(uv), a = st - A;
      float w = hash(uv * 2.1);
      float twinkle = .61 + .39 * cos(w * TAU + uTime * 4.2);
      float r = length(a);
      float starlight = bell(r * 46.) + twinkle * bell(r * 11.) * .62;
      starlight += twinkle * .73 * exp(-abs(a.x) * 127. - abs(a.y) * 13.) +
                   twinkle * .59 * exp(-abs(a.y) * 136. - abs(a.x) * 14.);
      s += w * starlight * 4.1;
      if (w > .39) {
        vec2 neighbor = w > .72 ? vec2(1, 0) : vec2(0, 1);
        vec2 D = off + neighbor + .18 + .64 * atlas(uv + neighbor) - A;
        float b = length(a - sat(dot(a, D) / dot(D, D)) * D);
        s += .27 * bell(b * 72.) * (.43 + .48 * twinkle);
      }
    }
  return s;
}
void main() {
  if (P.y < .02)
    discard;
  vec3 N = safeNorm(cross(dFdx(W), dFdy(W)));
  float fres = pow(1. - abs(dot(N, normalize(cameraPosition - W))), 2.);
  float x = abs(coord.x), f = coord.y, t = uTime;
  vec2 u = vec2(coord.x * 5.34, f * (4.5 - 3.39 * x) + x * 2.65);
  vec2 warp = vec2(fbm(u * .84 + .21 * t), fbm(u * 1.63 - .37 * t));
  float n = fbm(u * 2.13 + warp * 1.91 - vec2(.19, t * .53));
  float caustic = pow(ridges(u * 3.36 + warp * 3.7 - vec2(t * .21, t * .72)), 7.);
  float st = constellations(u * 1.22);
  float dust = hash(floor(u * 26.78));
  vec2 d = fract(u * 26.78) - .5;
  st += step(.958, dust) * inv(.0, .48, length(d)) * 1.62;
  vec3 deep = vec3(.001, .009, .106), blue = vec3(.008, .172, .702), pearl = vec3(.59, 1.76, 2.4);
  float bands = min(f, 1. - f) * max(.13, 1. - .94 * x);
  float rim = 1.47 * exp(-124. * bands) + .47 * exp(-34. * bands);
  float muscle = sin(x * 24. + f * 2.1 + n) * .34 + .59;
  float seam = x - (.128 + .072 * sin(3.1 * f) + .053 * f);
  float vein = bell(seam * 133.) + .15 * bell(seam * 61.);
  float foil = bell((seam - .026) * 244.);
  float quill = fract(17. * pow(x, 1.14) + sin(x * 2.14 - f * 1.09) * .81);
  float rays = exp(-min(quill, 1. - quill) * 13.) * smoothstep(.28, .98, x) * smoothstep(.042, .85, f);
  float center = bell(x * 8.);
  vec3 c = mix(deep, blue, smoothstep(.3, .91, n) * (.49 + .39 * muscle));
  c += blue * (caustic * .33 + .27 * center * muscle);
  c += pearl * (.086 * fres + rim + st * .78 + .22 * rays);
  c += vec3(2.7, 1.26, .136) * (vein + .54 * foil) * (.33 + .79 * sin(PI * f));
  c += vec3(.88, 1.89, 2.24) * bell((P.y - .086) * 7.);
  gl_FragColor = vec4(glow(c), sat(.78 + .31 * rim + .11 * n + .21 * fres));
}
`,
'mantle.vert': `#include "swim"
varying vec3 P, W;
varying vec2 coord;
void main() {
  float x = 2. * uv.x - 1., s = uv.y;
  P = wingPos(x, s);
  W = (modelMatrix * vec4(P, 1.)).xyz;
  coord = vec2(x, s);
  gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.);
}
`,
'motion.frag': `varying vec2 uvP;
varying vec3 vCol, vLocal;
varying vec4 vData;
uniform float mode;
void main() {
  vec2 p = uvP;
  float d = length(p), age = vData.z, alpha = 1.;
  vec3 c = vCol;
  if (mode == 2.) {
    float n = fbm(p * 1.5 + vData.xy * 71. + vec2(-age * .58, age * .94));
    float w = inv(.05, .89, d + .59 * (n - .5));
    alpha = pow(w, 1.4) * (.13 + .3 * n) * vData.w * inv(.06, .97, age) * min(1., uGain);
    c *= .43 + 1.1 * n;
  } else if (mode == 3.) {
    vec3 n = safeNorm(cross(dFdx(vLocal), dFdy(vLocal)));
    float tint = fbm(p * 3. + vData.xy * 6.);
    float a = max(.0, dot(n, keyLight()));
    c = (vec3(.017, .021, .031) + c * (.021 + .45 * inv(.02, .5, age))) * (.51 + a * 1.81) *
        (.3 + 1.28 * tint);
    c += vCol * pow(max(.0, dot(n, normalize(vec3(-.65, -.65, .05)))), 3.) * .76;
    c *= uGain * vData.w;
  } else if (mode == 4. || mode == 5.) {
    vec3 n = safeNorm(cross(dFdx(vLocal), dFdy(vLocal)));
    if (mode == 4.) {
      if (length(vec2(p.x, p.y * .91 + .06 * (1. - p.x * p.x))) > 1.)
        discard;
      c *= .48 + .79 * smoothstep(-.82, .97, p.y) + .16 * sin(p.x * 9.);
    }
    c *= (.46 + .58 * abs(dot(n, keyLight())) + .39 * abs(n.z)) * vData.w;
    c += vCol * .51 * inv(.21, .53, age);
  } else if (mode == 1.)
    c *= inv(.0, .97, abs(p.x)) * inv(.25, 1., abs(p.y)) * 2.63;
  else if (mode == 6.)
    c *= (.45 * inv(.58, .95, d) + 2.61 * inv(.03, .65, length(p + vec2(.16, -.25))));
  else if (mode == 7.) {
    c *= exp(-4. * d) + 1.49 * exp(-abs(p.x) * 39. - 4.7 * abs(p.y)) +
         1.1 * exp(-abs(p.y) * 44. - 4. * abs(p.x));
  } else
    c *= inv(.04, .92, d) * 1.9;
  gl_FragColor = vec4(c, alpha);
}
`,
'motion.vert': `attribute vec4 seed, birth, drift, physics;
attribute vec3 pigment;
uniform float mode;
varying vec2 uvP;
varying vec3 vCol, vLocal;
varying vec4 vData;
void main() {
  float t = uTime - birth.w, age = t / physics.x;
  if (t < 0. || age >= 1.) {
    gl_Position = vec4(2., 2., 2., 1.);
    return;
  }
  float rad = drift.w, drag = physics.z, g = physics.y, fade = inv(.58, 1., age) * smoothstep(0., .009, t);
  vec3 vel = drift.xyz;
  float d = drag > .001 ? (1. - exp(-drag * t)) / drag : t;
  vec3 p = birth.xyz + vel * d;
  p.y = birth.y + vel.y * t - .5 * g * t * t;
  vel.xz *= exp(-drag * t);
  vel.y -= g * t;
  if (g > 0. && p.y < rad * .44) {
    float contact = (drift.y + sqrt(max(.0, drift.y * drift.y + 2. * g * max(.0, birth.y - rad * .44)))) / g;
    float dt = max(0., t - contact), rebound = (g * contact - drift.y) * (.16 + .23 * seed.w);
    float floorTravel = drag > .001 ? (1. - exp(-drag * contact)) / drag : contact;
    p.xz -= drift.xz * max(0., d - floorTravel) * .65;
    p.y = rad * .44 + max(0., dt * (rebound - .5 * dt * g));
    vel.y = max(0., rebound - g * dt);
    if (mode == 6.)
      fade *= inv(.0, .08, dt);
  }
  vec3 c = pigment;
  vec3 dir = normalize(seed.xyz * 2. - 1. + .0001);
  vec4 mv;
  uvP = position.xy;
  if (mode == 3.) {
    vec3 q = position * (.74 + .44 * hash(position.xy + position.z + seed.wx));
    q *= vec3(1.06, .41 + seed.w * .72, .83 + seed.x * .45);
    q = around(q, dir, seed.y * TAU + d * (3. + seed.x * 9.));
    p += q * rad * pow(fade, .4);
    uvP = vec2(position.x + position.y * .71, position.z + position.y * .36);
    mv = modelViewMatrix * vec4(p, 1.);
  } else if (mode == 4. || mode == 5.) {
    p.xz += vec2(sin(6. * t + seed.x * 23.), cos(7.6 * t + seed.z * 24.)) * .22 * smoothstep(.0, .28, t);
    vec3 q = position;
    if (mode == 4.) {
      q.x *= mix(.36, .79, sqrt(max(0., 1. - q.y * q.y)));
      q.z += q.x * q.x * .64 - .32 * q.y * q.y + .1 * sin(t * 9. + seed.y * 33.) * q.y;
    } else
      q.z = abs(q.x * .64 + q.y * .24) * .42;
    q *= vec3(.82 + seed.y * .33, 1., 1.);
    q = around(q, dir, seed.x * TAU + t * (3.2 + seed.w * 7.2));
    p += q * rad * sqrt(fade);
    mv = modelViewMatrix * vec4(p, 1.);
  } else {
    mv = modelViewMatrix * vec4(p, 1.);
    vec2 f = normalize((modelViewMatrix * vec4(vel, 0.)).xy + .0001);
    vec2 side = vec2(-f.y, f.x);
    float streak = 1.;
    if (mode == 1. || mode == 6.)
      streak += min(24., length(vel) * physics.w) * inv(.08, .8, age);
    if (mode == 2.) {
      rad *= .18 + 1.25 * sqrt(age);
      fade *= smoothstep(0., .14, age);
      f = vec2(0, 1);
      side = vec2(1, 0);
    }
    if (mode == 7.) {
      f = vec2(0, 1);
      side = vec2(1, 0);
    }
    mv.xy += (side * position.x + f * position.y * streak) * rad * sizeOf(modelMatrix);
    c *= mode == 2. ? 1. : fade * (.78 + .32 * sin(t * 33. + seed.y * 45.));
  }
  vCol = glow(c);
  vLocal = p;
  vData = vec4(seed.x, seed.z, age, fade);
  gl_Position = projectionMatrix * mv;
}
`,
'needle.frag': `varying vec3 burst;
void main() {
  float k = burst.z * inv(.0, 1., abs(burst.y)) * inv(.05, .97, burst.x);
  gl_FragColor = vec4(glow(vec3(.64, 1.31, .11) * k), 1.);
}
`,
'needle.vert': `attribute vec4 seed;
uniform vec3 from;
uniform float start;
varying vec3 burst;
void main() {
  float s = uv.x, w = 2. * uv.y - 1., h = uTime - start;
  float a = seed.z * TAU;
  float r = (.61 + seed.x * 1.41) * ease(h * 7.) * s;
  vec3 P = from + vec3(r * cos(a), s * (2.3 + seed.y * 5.76) * ease((h + .031) * 10.), r * sin(a));
  vec4 mv = modelViewMatrix * vec4(P, 1.);
  mv.x += w * (.08 + .41 * seed.y) * (1. - s * .93) * sizeOf(modelMatrix);
  burst = vec3(s, w, gate(-.03, .014, .061, .234 + seed.x * .06, h));
  gl_Position = projectionMatrix * mv;
}
`,
'noise': `float hash(vec2 p) {
  uvec2 k = uvec2(ivec2(floor(p * 4096.0)));
  uint h = k.x * 0xf2b31569u + k.y * 0x83d7b945u + 0x8fa37421u;
  h = (h ^ (h >> 13u)) * 0xd4c1a2c7u;
  h = (h ^ (h >> 17u)) * 0x97eb652du;
  return float((h ^ (h >> 16u)) & 0xffffffu) / 16777216.0;
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = smoothstep(0.0, 1.0, fract(p));
  float a = mix(hash(i), hash(i + vec2(1, 0)), f.x);
  float b = mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x);
  return mix(a, b, f.y);
}

float fbm(vec2 p) {
  const mat2 twist = mat2(1.62, 1.24, -1.24, 1.62);
  float v = 0.52 * noise2(p);
  p = twist * p + 15.4;
  v += 0.26 * noise2(p);
  p = twist * p + 19.3;
  v += 0.14 * noise2(p);
  return v + 0.08 * noise2(twist * p + 75.4);
}
`,
'plane.vert': `varying vec2 vP;
void main() {
  vP = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}
`,
'plasma.frag': `varying vec4 charge;
uniform float stage;
void main() {
  float f = inv(.03, 1., abs(charge.x)) * (.8 + 1.65 * bell(charge.x * 4.2));
  float v = charge.y * charge.z * f;
  vec3 c = stage < .5 ? vec3(.11, .34, 1.47) : vec3(.056, .46, 1.37);
  gl_FragColor = vec4(glow(v * (c + v * .117)), 1.);
}
`,
'plume.frag': `varying vec2 p;
varying float weight;
void main() {
  float f = fbm(p * vec2(2.2, 1.94) - vec2(uTime * 4.6, .0));
  float e = inv(.1, 1., abs(p.y)) * weight * pow(f, 2.) * inv(.2, 1., p.x);
  gl_FragColor = vec4(glow(vec3(.92, .187, 1.69) * e * 2.63), 1.);
}
`,
'plume.vert': `attribute vec4 seed;
attribute float ribbon;
varying vec2 p;
varying float weight;
void main() {
  float s = uv.x, w = 2. * uv.y - 1., dt = uTime - uHit - .073 * seed.z;
  float r = ease(dt * 2.8), a = seed.w * TAU + s * 1.91 + dt * 1.27;
  float width = (.241 + .67 * seed.x) * (1. - s) * (.43 + .64 * r);
  float extent = .21 + seed.y * (.52 + 2.8 * s) * r;
  vec3 pt =
      vec3(cos(a) * extent, s * max(.0, 5.1 - 3.8 * max(.0, dt)) * r * (.21 + seed.x * 1.1), sin(a) * extent);
  pt += vec3(-sin(a), .14, cos(a)) * width * w;
  weight = gate(-.09, .041, .14, .63 + .41 * seed.z, dt);
  p = vec2(s, w);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pt, 1.);
}
`,
'pool.frag': `varying vec2 vP;
void main() {
  float t = uTime, h = t - uHit, r = length(vP);
  vec2 p = vec2(vP.x, -vP.y);
  float n = fbm(2.04 * p - t * .69);
  float ripples = fbm(p * 6.81 + 4. * n - t);
  float a = r + .54 * (n - .5);
  float pre = gate(-.41, .0, .63, 1.74, t);
  float entering = gate(-.42, -.19, .67, 1.99, h);
  float outer = 1.69 + 5.47 * (1. - pow(1. - sat(h / 1.76), 2.14));
  float ring = a - outer;
  float crest = bell(2.9 * (ring + .31));
  float froth = smoothstep(.39, .82, ripples + .18 * n);
  float pool = entering * inv(.0, .38, ring);
  float lobe = pow(.5 + .5 * cos(11. * a - 13. * t + 3. * n), 3.);
  vec3 c = vec3(.003, .044, .19) * pool * (.22 + .79 * pow(ripples, 2.));
  c += vec3(.037, .26, .86) * (pool * .41 + .06 * pre * inv(3.1, 6.7, r)) * froth * (.3 + .71 * lobe);
  c += vec3(.23, .82, 1.49) * froth * crest * entering;
  float back = length(p - vec2(-.67, .71)) + n * .31;
  float early = bell((back - 3.36 - 1.16 * t) * 2.39) + .37 * bell((back - 2.73 - 1.3 * t) * 4.);
  c += vec3(.37, .76, 1.21) * pre * early * pow(n + .6 * ripples, 4.) * .67;
  c += vec3(.004, .1, .76) * inv(.0, 3.03, r) * gate(-.49, -.276, .11, 1.24, h) * (.69 + n);
  gl_FragColor = vec4(glow(c), 1.);
}
`,
'pressure.frag': `varying vec2 vP;
uniform float at, size, duration, style, amp;
uniform vec3 paint;
void main() {
  float t = (uTime - at) / duration;
  if (t < 0. || t >= 1.)
    discard;
  vec2 p = vP / size;
  float r = length(p), k = 1. - pow(1. - t, 2.27);
  vec2 dir = p / (r + .001);
  float n = fbm(5. * p + dir * 1.5 - .52 * uTime);
  float q = fbm(p * 18. + vec2(t, 3.4 * t) + 3.4 * n);
  float z = r - k + .145 * (n - .54) * (.3 + .7 * k) + .047 * (q - .5);
  float fade = smoothstep(0., .041, t) * inv(.09, 1., t);
  float lace = pow(max(.001, q * .71 + n * .88), 2.6);
  float edge = bell(z * 57.) + bell((z + .053) * 126.) * .46;
  float body = bell((z + .044) * 12.) * .54 + .19 * bell((z + .12) * 5.);
  float light = (edge * .72 + body) * lace * fade;
  if (style == 1.)
    light = fade * (edge * .57 + body + .51 * bell((z + .14) * 24.)) *
            smoothstep(.29, .76, n * .53 + .71 * q) * mix(.41, 2.06, lace);
  if (style == 2.)
    light = fade * (bell((z + .02) * 12.) * lace + edge * .32) * .54;
  gl_FragColor = vec4(glow((paint + .41 * light) * light * amp), 1.);
}
`,
'rift.vert': `#include "forge"
attribute vec4 seed;
attribute float indexNo;
varying vec3 Q, P;
varying vec4 args;
void main() {
  float h = uTime - uHit, dt = max(0., h);
  float row = floor(indexNo / 20.);
  float show = ease((h - .095 * seed.x) / .29) * inv(1.67, 2.42, h);
  vec3 q = erode(position, seed);
  Q = q + seed.xyz * 16.4;
  float a = TAU * .05 * (indexNo + .27 * row + .104 * seed.x) + q.x * .154;
  float r = 2.73 + row * 1.29 + q.z * (.643 + .276 * seed.y) + .21 * seed.z;
  float y = (.42 + .33 * q.y + .42 * (q.z * .76 + .02) + .51 * seed.z - .38 * row);
  y += .7 * bell((h - .3 - .087 * seed.x) * 4.);
  P = vec3(cos(a) * r, y * show - .57, sin(a) * r);
  args = vec4((1. - row * .7) * inv(.5, 2.47, h), q.z, 2., seed.w);
  if (show < .001) {
    gl_Position = vec4(2., 2., 2., 1.);
    return;
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);
}
`,
'scar.frag': `varying vec2 vP;
void main() {
  float t = uTime - uHit;
  vec2 a = turn(-.648) * vec2(vP.x, -vP.y);
  float n = fbm(vec2(a.x, 1.3) * 5.22);
  float d = abs(a.y + .38 * (n - .5) + .046 * sin(a.x * 18.3));
  float f = gate(-.056, .023, .32, 1.72, t) * inv(3.61, 7.21, abs(a.x));
  float e = bell(d * 16.) * 1.73 + bell(d * 4.) * .35 + .0;
  float hot = inv(.27, 1.57, t);
  vec3 c = (vec3(1., .054, .016) * e + vec3(1., .4, .06) * e * e * n) * hot * hot;
  gl_FragColor = vec4(glow(c), f * inv(.08, .83, d));
}
`,
'shared': `uniform float uTime, uGain, uHit;
uniform vec3 uTint;
const float TAU = 6.28318530718;
const float PI = 3.14159265359;
float sat(float x) {
  return clamp(x, 0., 1.);
}
float inv(float a, float b, float x) {
  return 1. - smoothstep(a, b, x);
}
float gate(float a, float b, float c, float d, float t) {
  return smoothstep(a, b, t) * inv(c, d, t);
}
float bell(float x) {
  return exp(-x * x);
}
#include "noise"
mat2 turn(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, s, -s, c);
}
vec3 glow(vec3 c) {
  return c * uGain * uTint;
}
vec3 gold(float e) {
  return vec3(1., .126, .009) * e + vec3(1., .73, .32) * e * e * .21;
}

float ridges(vec2 p) {
  return 1. - abs(fbm(p) * 2. - 1.);
}
float ease(float x) {
  return 1. - pow(1. - sat(x), 3.);
}
vec3 safeNorm(vec3 d) {
  return d * inversesqrt(max(dot(d, d), 1.e-8));
}
vec3 around(vec3 v, vec3 axis, float a) {
  float co = cos(a);
  return v * co + cross(axis, v) * sin(a) + axis * dot(axis, v) * (1. - co);
}
vec3 keyLight() {
  return normalize(vec3(-.55, .78, -.33));
}
float sizeOf(mat4 m) {
  return length(m[0].xyz);
}
`,
'slip.vert': `#include "foldpath"
attribute vec4 seed;
attribute float ribbon;
varying vec2 coord;
varying vec3 vGlow;
void main() {
  float i = floor(ribbon / 117.), phase = fract(uTime * 1.47 + seed.x), t = uTime - phase * .68;
  vec3 P = glide(i, t);
  P += (seed.yzw - .5) * (.27 + phase * 1.01);
  P.y -= .72 * phase * phase;
  float w = sin(PI * phase) * inv(.0, .47, uTime - landing(i));
  vec4 mv = modelViewMatrix * vec4(P, 1.);
  mv.xy += position.xy * (.018 + .071 * pow(seed.z, 4.)) * sizeOf(modelMatrix);
  coord = position.xy * 2.;
  vGlow = glow(w * vec3(2.84, 1.63, .46));
  gl_Position = projectionMatrix * mv;
}
`,
'sparkle.frag': `varying vec2 vP;
uniform float power, spike, angle;
uniform vec3 hue;
void main() {
  vec2 p = turn(angle) * vP;
  float d = length(p), f = .33 * exp(-5.5 * d) + 1.44 * exp(-18. * d) + 7. * exp(-83. * d);
  vec2 q = turn(1.16) * p, r = turn(-.49) * p;
  f += spike * (exp(-abs(p.y) * 246. - 5. * abs(p.x)) * 1.64 + .53 * exp(-abs(q.y) * 211. - 10. * abs(q.x)) +
                .39 * exp(-abs(r.y) * 190. - 9. * abs(r.x)));
  gl_FragColor = vec4(glow((hue + .11 * f) * f * power * inv(.64, 1., d)), 1.);
}
`,
'splash.frag': `varying vec4 coord;
varying vec3 W;
void main() {
  float s = coord.x, t = coord.y, h = coord.z;
  if (coord.w <= 0.)
    discard;
  vec2 uv = vec2(s * 79., t * 5.6 - h * 7.);
  float n = fbm(uv + 2.7 * fbm(uv * .82));
  float z = fbm(uv * 3.82 + 1.76 * n);
  float air = 1. - smoothstep(.83, 1.26, t + .63 * (.61 - n));
  vec3 N = safeNorm(cross(dFdx(W), dFdy(W)));
  float fres = pow(1. - abs(dot(normalize(cameraPosition - W), N)), 2.);
  float opacity = smoothstep(.16, .673, n + .16 * z - .62 * t * t) * air;
  float cap = smoothstep(.37, .89, n * .63 + t * .33 + .39 * z - .093);
  float glint = smoothstep(.71, .91, n + .31 * z);
  vec3 c = vec3(.001, .039, .31) * (.41 + n) + vec3(.023, .44, 1.18) * (.47 * fres + .84 * cap);
  c += vec3(.49, 1.23, 1.85) * (glint + pow(t, 4.) * n + .22 * cap * z);
  gl_FragColor = vec4(glow(c), opacity * coord.w);
}
`,
'splash.vert': `attribute float ribbon;
attribute vec4 seed;
varying vec4 coord;
varying vec3 W;
void main() {
  float j = ribbon, dt = uTime - 2.293 - j * .086;
  float s = uv.x, t = uv.y, a = s * TAU + .86 * j;
  vec2 D = vec2(cos(a), sin(a));
  float surge = gate(.0, .337, .378, .873, dt);
  float n = fbm(D * 5.71 + j * 7.3), detail = fbm(D * 23.2 + j * 4.3 + t * 1.03);
  float fins = pow(max(.0, sin(8. * a + 6.46 * n)), 4.);
  float top = (.34 + .86 * n + 1.39 * fins + 1.48 * detail * detail) * (.85 + .21 * j);
  float e = ease(dt * .987);
  float radius = (.36 + j * .15 + e * (3.83 - .98 * j)) * t + e * 1.36;
  radius += surge * (.22 * n + .69 * detail) + .21 * sin(9. * t - 4. * dt) * t;
  float H = max(0., (2.47 * t - .98 * t * t) * top * surge + .46 * surge * (detail - .33) - .3 * dt);
  vec3 p = vec3(D.x * radius, .025 + H, D.y * radius);
  W = (modelMatrix * vec4(p, 1.)).xyz;
  coord = vec4(s, t, dt, surge);
  gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.);
}
`,
'stem.frag': `varying vec3 P, skin;
varying float role;
void main() {
  vec3 n = safeNorm(cross(dFdx(P), dFdy(P)));
  float lighting = sat(dot(n, keyLight()));
  float spec = pow(sat(dot(n, normalize(vec3(-.297, .926, .248)))), 17.);
  vec2 uv = skin.xy;
  float line = sin(uv.y * TAU * 8. + 4.1 * fbm(uv * 19. + skin.z));
  float grain = fbm(uv * vec2(53., 21.) + skin.z);
  float dull = .59 + .42 * line + .86 * grain;
  vec3 c = mix(vec3(.009, .015, .004), vec3(.094, .241, .022), lighting) * dull;
  c += vec3(.341, .453, .199) * spec * (.48 + .59 * grain);
  c += vec3(.27, .824, .006) * smoothstep(.798, .966, grain + .18 * line) * .61;
  if (role > .5) {
    float l = pow(uv.x, 1.4);
    c = mix(c, vec3(.39, .713, .051) * (.49 + lighting * .67) + vec3(1.24, 1.93, .39) * l,
            smoothstep(.0, .62, uv.x));
  }
  gl_FragColor = vec4(glow(c), 1.);
}
`,
'stem.vert': `#include "vine"
attribute vec4 seed;
uniform vec3 blooms[8];
attribute float ribbon;
varying vec3 P, skin;
varying float role;
void main() {
  float s = uv.x, angle = uv.y * TAU, j = ribbon;
  vec3 center, F, U, V;
  frameAt(s, center, F, U, V);
  float d = diameter(s) * retreat(s);
  float a = twist(s) + j * 1.256637;
  float k = .296 * d;
  float coil = .43 * d;
  vec3 dir = cos(angle) * U + sin(angle) * V;
  float activity = regrow(), a1 = (j - 5.) * .785398;
  if (j >= 5. && j < 13.) {
    float growth = smoothstep(.58, 1., s);
    k = .136 * d + .089 * growth * activity;
    coil = .72 * d * (1. - growth);
    a = -a + s * 12.21 + seed.y * TAU;
    vec3 target = blooms[int(j) - 5] - tip;
    center += activity * growth *
              (target + vec3(.4 * sin(s * 21. + a1), .12 * cos(s * 24. + a1), .14 * sin(s * 13. + a1)) *
                            (1. - growth));
  } else if (j >= 13.) {
    float q = s;
    s = .053 + .116 * (j - 13.) + .224 * q;
    frameAt(s, center, F, U, V);
    float w = seed.x * TAU;
    d = diameter(s) * retreat(s);
    k = .062 * d * (1. - q * q);
    coil = .43 * d;
    a = w + 2.4 * q;
    float theta = 2.19 * PI * q;
    center += d * ((U * cos(w) + V * sin(w)) * (1.24 * q + .72 * sin(theta)) - .63 * (1. - cos(theta)) * F);
    dir = cos(angle) * U + sin(angle) * V;
  }
  float corrugate = 1. + .071 * sin(angle * 5. + s * 21.) + .063 * cos(angle * 2. + s * 43.);
  P = center + coil * (cos(a) * U + sin(a) * V) + dir * k * corrugate;
  skin = vec3(s, angle / TAU, seed.y);
  role = 0.;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);
}
`,
'stream.frag': `varying vec3 data;
varying float depth;
void main() {
  if (depth < .02)
    discard;
  float w = abs(data.y), s = data.x;
  vec3 c = vec3(.029, .346, .967) + vec3(.59, 1.52, 1.76) * pow(w, 5.);
  float alpha = .91;
  if (data.z > .5) {
    if (data.z < 2.5)
      c = vec3(3.01, 1.63, .393);
    else
      c = vec3(.34, 1.64, 3.81);
    alpha = inv(.0, 1., w) * inv(.53, 1., s) * smoothstep(.0, .069, s);
  }
  gl_FragColor = vec4(glow(c), alpha);
}
`,
'stream.vert': `#include "swim"
attribute float ribbon;
attribute vec4 seed;
varying vec3 data;
varying float depth;
void main() {
  float s = uv.x, w = 2. * uv.y - 1., j = ribbon;
  float d = -1.71 - 6.87 * s;
  float width = (.43 * exp(-6. * s) + .092) * (1. - .91 * s);
  float x = 0., y = .11 + sin(7. * s + uTime * 7.3) * .069;
  if (j > .5) {
    float side = mod(j, 2.) < 1. ? 1. : -1.;
    bool goldThread = j < 2.5;
    float reach = goldThread ? 5.78 : 4.21 + seed.y * 2.89;
    d = .88 - s * reach;
    width = (goldThread ? .043 : .021) * (1. - s * s);
    x = side * (.97 + .42 * s + .18 * sin(s * 5.41 + uTime * 3.6 + seed.y)) * (goldThread ? 1. : .19);
    y = goldThread ? .34 + .54 * sin(uTime * 4.31 - 3. * s) * s : .34 * sin(s * 4.21 + seed.x + uTime * 3.77);
  }
  vec3 pt = along(d, x + width * w, y + .059 * (1. - w * w) * (1. - s));
  depth = pt.y;
  data = vec3(s, w, j);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pt, 1.);
}
`,
'swim': `uniform vec3 centers[65], sides[65], ups[65];
vec3 along(float d, float x, float y) {
  float q = clamp(16. - d / .1875, 0., 63.999);
  int i = int(q);
  vec3 c = mix(centers[i], centers[i + 1], fract(q));
  vec3 right = mix(sides[i], sides[i + 1], fract(q));
  vec3 up = mix(ups[i], ups[i + 1], fract(q));
  return c + x * right + y * up;
}
float shoulder(float x) {
  return 2.04 - 3.48 * pow(x, 1.27) - .22 * smoothstep(.72, .98, x);
}
float edge(float x) {
  return shoulder(x) - max(.059, 4.49 - 1.96 * sqrt(x) - 2.53 * pow(x, .91));
}
float beat(float x, float d) {
  float phase = 5.17 * uTime - 2.34 * x + d * .66 + 1.99;
  float rise = 1.93 * pow(x, 1.67) * sin(phase) + .26 * x * cos(phase * 2.34 - d);
  return mix(rise, 2.43 * x * x, smoothstep(1.964, 2.44, uTime));
}
vec3 wingPos(float sx, float f) {
  float x = abs(sx), d = mix(shoulder(x), edge(x), f);
  float belly = .69 * exp(-x * 4.73) * pow(max(.0, sin(PI * f)), .73);
  float y = beat(x, d) + belly + .171 * (1. - x) * sin(PI * f);
  return along(d, 5.34 * sx, y);
}
`,
'thorn.vert': `#include "vine"
attribute vec4 seed;
attribute float ribbon;
varying vec3 P, skin;
varying float role;
void main() {
  float s = .019 + .955 * (ribbon + seed.y) / 152., q = uv.x, w = uv.y * TAU;
  vec3 center, F, U, V;
  frameAt(s, center, F, U, V);
  float d = diameter(s) * retreat(s), a = floor(seed.z * 5.) * 1.256637 + twist(s);
  vec3 normalD = cos(a) * U + sin(a) * V, side = cross(normalD, F);
  float size = .29 + .76 * seed.x * seed.x;
  float len = size * d;
  float radius = .272 * len * (1. - q) * (1. - .26 * sin(PI * q));
  P = center + normalD * (.61 * d + len * (q - .175 * q * q)) + F * len * q * q * .55;
  P += radius * (F * cos(w) + side * sin(w));
  skin = vec3(q, w / TAU, seed.x);
  role = 1.;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);
}
`,
'thread.frag': `varying vec3 phase;
void main() {
  float n = fbm(phase.xy * vec2(9., 4.) - 2.34 * uTime);
  float f = abs(phase.y);
  vec3 c = vec3(1., .006, .021) * (.089 + .64 * n * n + .71 * pow(f, 4.));
  c += vec3(.67, .012, .005) * bell((f - .85) * 21.) +
       .19 * vec3(1., .07, .009) * bell((f - .34 + .13 * n) * 42.);
  gl_FragColor = vec4(glow(c), phase.z * inv(.7, 1., f) * smoothstep(.19, .44, n) * sin(phase.x * PI));
}
`,
'thread.vert': `attribute vec4 seed;
attribute float ribbon;
varying vec3 phase;
void main() {
  float t = uTime - uHit - seed.x * .074, s = uv.x, w = uv.y * 2. - 1.,
        a = floor(ribbon / 3.) * .69813 + seed.z * .27;
  float l = ease((t + .015) / (.65 + seed.z * .44));
  float rad = l * (.36 + s * (5.2 + 4.1 * seed.w));
  float b = sin(4.84 * rad / 3. - t * 2. + seed.x * TAU);
  float theta = a + b * .062 + .1 * cos(seed.z * 5. + t);
  float width = (.036 + seed.y * .233) * sin(s * PI) * w;
  vec3 P = vec3(cos(theta) * rad, .19 + .43 * s + abs(sin(rad * 1.23 + seed.w * 4. - t)) * (.23 + 1.42 * s),
                sin(theta) * rad);
  P += width * vec3(-sin(theta), sin(t * 5.6 + rad * 2.1), cos(theta));
  phase = vec3(s, w, gate(-.035, .13, .48 + seed.x * .2, 1.14 + seed.z * .67, t));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);
}
`,
'veil.frag': `varying vec2 coord;
varying float height;
void main() {
  if (height < .01)
    discard;
  float n = fbm(coord * vec2(26., 4.) - vec2(.0, uTime * 6.73));
  float mask = smoothstep(.491, .84, n) * inv(.1, .97, coord.y) * sin(PI * coord.x);
  gl_FragColor = vec4(glow(vec3(.43, .88, 1.26) * mask), 1.);
}
`,
'veil.vert': `#include "swim"
attribute float ribbon;
varying vec2 coord;
varying float height;
void main() {
  float s = uv.x, t = uv.y, dt = uTime;
  vec3 P = wingPos((.65 + .344 * s) * (ribbon * 2. - 1.), .83);
  P.x += (ribbon * 2. - 1.) * (.37 + .5 * sin(s * 9. + dt * 4.)) * t;
  P.y -= (.26 + .74 * s) * 2.49 * t;
  P.z += t * (.41 + .61 * s);
  height = P.y;
  coord = vec2(s, t);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);
}
`,
'vine': `uniform vec3 base, tip, hump, bend, lift, elbow;
vec3 spine(float s) {
  if (s < .5) {
    float t = 2. * s, q = 1. - t;
    return base * q * q * q + lift * 3. * t * q * q + hump * 3. * t * t * q + bend * t * t * t;
  }
  float t = 2. * s - 1., q = 1. - t;
  vec3 bridge = bend + (bend - hump) * .53;
  vec3 control = elbow + smoothstep(1.71, 2.43, uTime) * vec3(2.41, .01, .0);
  return bend * q * q * q + bridge * 3. * t * q * q + control * 3. * t * t * q + tip * t * t * t;
}
void frameAt(float s, out vec3 P, out vec3 F, out vec3 U, out vec3 V) {
  P = spine(s);
  F = safeNorm(spine(s + .002) - spine(s - .002));
  U = safeNorm(cross(vec3(.0, .0, 1.), F));
  V = cross(F, U);
}
float twist(float s) {
  return s * 18.51 - uTime * 4.24 + sin(5.16 * s + uTime * 3.28) * .7;
}
float diameter(float s) {
  return (.91 - .49 * s) * (1. - .84 * smoothstep(.81, 1., s));
}
float regrow() {
  return gate(1.76, 2.39, 3.32, 4.21, uTime);
}
float retreat(float s) {
  return 1. - smoothstep(1.1, 1.37, s + 1.51 * smoothstep(3.35, 4.75, uTime));
}
`,
'whorl.frag': `varying vec2 p;
varying float strength;
void main() {
  float f = sin(PI * p.x) * strength * inv(.0, 1., abs(p.y));
  float n = fbm(4.3 * p + uTime);
  gl_FragColor = vec4(glow(vec3(.78, .283, .087) * pow(n, 2.) * f), 1.);
}
`,
'whorl.vert': `attribute vec4 seed;
attribute float ribbon;
varying vec2 p;
varying float strength;
void main() {
  float t = uTime, s = uv.x, w = 2. * uv.y - 1.,
        a = seed.x * TAU + t * (.6 + seed.z * .7) + s * (.61 + seed.w * 2.);
  float r = 2.77 + .7 * seed.w + .16 * sin(a * 5. + seed.z) + w * (.056 + .21 * seed.z);
  vec3 q = vec3(cos(a) * r, .072 + .34 * seed.y + pow(s, 2.) * seed.z, sin(a) * r);
  q.y += sin(PI * s) * w * .18;
  p = vec2(s, w);
  strength = (.41 + .56 * seed.x) * inv(1.625, 1.9 + seed.x * .54, t);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.);
}
`,
'wind.frag': `varying vec3 values;
void main() {
  float s = values.x, w = values.y;
  float n = fbm(values.xy * vec2(11., 2.1) - uTime * 4.);
  gl_FragColor =
      vec4(glow(vec3(.49, .862, .036) * n * n * sin(PI * s) * values.z * inv(.08, 1., abs(w))), 1.);
}
`,
'wind.vert': `#include "vine"
attribute vec4 seed;
attribute float ribbon;
varying vec3 values;
void main() {
  float s = uv.x, w = 2. * uv.y - 1., t = uTime;
  vec3 P, F, U, V;
  frameAt(s, P, F, U, V);
  float ang = 3. * s + seed.w * TAU + t * 3.41;
  float h = min(min(abs(t - .75), abs(t - 1.25)), abs(t - 1.667));
  float d = .34 + .43 * s + .61 * seed.z;
  P += d * (U * cos(ang) + V * sin(ang));
  P.y += bell((h - .121) * 4.) * s * 1.2;
  vec4 mv = modelViewMatrix * vec4(P, 1.);
  mv.xy += vec2(.14, 1.) * (.022 + seed.x * .093) * sizeOf(modelMatrix) * w;
  values = vec3(s, w, retreat(s) * (.103 + .52 * bell(h * 6.)));
  gl_Position = projectionMatrix * mv;
}
`
}
