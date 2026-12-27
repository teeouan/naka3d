// เชเดอร์ลงสีแบบอนิเมะ: สีแบน เงาหนึ่งชั้นขอบคม และเส้นขอบ
// Adapted from anime-pilot by Andrew DiZenzo (MIT, see web/licenses.txt): src/player/toon.ts, src/world/light.ts
// ต่างจากต้นทาง: ใช้แสง เงา หมอก และโคมไฟของเอนจินนี้ แล้วแปลงสีย้อนผ่าน ACES เพื่อให้สีบนจอตรงกับที่วาด
import { HEAD, LIGHT, VMODEL, MAXL } from '../engine/shaders.js';
import { FACE } from './face.js';
import { PAINT as COAT } from './paint/coat.js';
import { BEND, PAINT as HAIR } from './paint/hair.js';
import { PAINT as LEGS } from './paint/legs.js';
import { PAINT as TORSO } from './paint/torso.js';

/** GLSL ES 1 → 3: ชื่อฟังก์ชันเก่า และคำว่า patch ที่กลายเป็นคำสงวน */
const es3 = (s) => s.replace(/\btexture2D\b/g, 'texture').replace(/\bcameraPosition\b/g, 'uCam.xyz').replace(/\bpatch\(/g, 'patch_(').replace(/getShadowMask\(\)/g, 'gSun');
const bend = es3(BEND).replace(/\bcolor\b/g, 'aC').replace(/\buv\b/g, 'aUV');
const LAMP = `
vec3 lamplight(vec3 P,vec3 n){ vec3 s=vec3(0.); for(int i=0;i<${MAXL};i++){ if(i>=int(uMisc.x)) break; vec3 l=uLP[i].xyz-P; float r=uLP[i].w,d2=dot(l,l); if(d2>r*r) continue; float w=1.-d2/(r*r); s+=uLC[i].rgb*w*w/(d2+.6)*(.4+.6*max(0.,dot(n,normalize(l)))); } s*=.32; return s/(1.+.9*max(s.r,max(s.g,s.b))); }`;
/** จากด้านข้าง แก้มฝั่งที่ใกล้ตาถอยไปตามภาพวาดด้านข้าง ใบหน้าจึงแบนได้จากด้านหน้า */
const CHEEK = `
uniform float uSide; uniform vec3 uAhead,uMiddle;
float cheek(vec3 at,vec2 spot){
  if(uSide==0.||spot.y<1424.||spot.y>1590.||abs(spot.x)>90.) return 0.;
  float x=spot.x*sign(uSide),part=abs(uSide)*(x<0.?smoothstep(.86,1.,abs(uSide)):1.); x=abs(x);
  float o=x-19.4,m=x-14.,eye=70.8-(o<0.?1.6*o:.356*o+.0089*o*o),mouth=68.7-(m<0.?.98*m:.45*m+.008*m*m)+2.*max(0.,6.-x);
  float most=mix(mouth,eye,smoothstep(1438.,1462.,spot.y))+1.1*max(0.,spot.y-1516.),ahead=dot(at-uMiddle,uAhead)/dot(uAhead,uAhead)-6.;
  return part*max(0.,ahead-most)*smoothstep(1424.,1431.,spot.y);
}
float tuck(vec3 at,vec2 spot){ return spot.x>200.&&spot.y>1400.?.35*smoothstep(-.70,-.80,dot(normalize(at-uMiddle),normalize(uCam.xyz-uMiddle))):0.; }`;
const MOVE = { face: 'at.xyz-=uAhead*cheek(at.xyz,aUV); at.xyz=mix(at.xyz,uMiddle,tuck(at.xyz,aUV));', hair: bend };
const vert = (k) => HEAD + '#define SKIN\n' + VMODEL + LAMP + CHEEK + `
out vec4 vPaint,vT; out vec2 vArt; out vec3 vN,vWorld,vLamp; out float vD;
void main(){ mat4 M=model(); vPaint=aC; vArt=aUV; vec4 at=M*vec4(aP,1.);
${MOVE[k] || ''}
  vWorld=at.xyz; vN=normalize(mat3(M)*aN); vLamp=lamplight(at.xyz,vN); vT=iT; vD=iB.z; gl_Position=uVP*at; }`;
/** วัตถุที่กำลังสลายหรืออยู่ชิดกล้อง ใช้ลายจุดเดียวกับโมเดลอื่น */
const FADE = `if(vD>1.){ if(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))<vD-1.) discard; } else if(vD>0.&&texture(uNoise,vWorld.xy*.6+vWorld.z*.4).b*.75+texture(uNoise,vWorld.zy*.3).a*.25<vD) discard;`;
/** สีที่อยากเห็นบนจอ → ความสว่างก่อนผ่าน ACES (uExp = 0 คือไม่มีขั้นหลังภาพ เช่นภาพย่อ) */
const SHOW = `uniform float uExp;
vec3 screen(vec3 c){ if(uExp<=0.) return c; c=clamp(c,0.,.985); vec3 a=2.51-2.43*c,b=.03-.59*c,d=-.14*c; return (-b+sqrt(max(b*b-4.*a*d,0.)))/(2.*a)/uExp; }`;

const frag = (paint) => HEAD + LIGHT + SHOW + `
in vec4 vPaint,vT; in vec2 vArt; in vec3 vN,vWorld,vLamp; in float vD; out vec4 o;
uniform vec3 uAir,uDusk;
#define uKey uSunD.xyz
#define uKeyTint vec3(1.,.985,.97)
float gBright,gSun;
${es3(paint)}
void main(){
  ${FADE}
  float code=clamp(vPaint.a,0.,.999)*4.,kind=floor(code),open=code-kind;
  float skin=step(kind,.5),gear=step(1.5,kind)*step(kind,2.5),hair=step(2.5,kind),cloth=1.-skin-gear-hair,drawn; gBright=0.;
  vec3 n=normalize(vN),v=normalize(uCam.xyz-vWorld); gSun=shadow(vWorld,n)*cloudShade(vWorld); vec3 paint=decorate(vPaint.rgb,kind,drawn);
  float turned=dot(n,uKey)*.5+.5+(open-.5)*mix(.9,.45,cloth),deep=smoothstep(.50,.08,open);
  float lit=smoothstep(mix(.47,.495,cloth),mix(.57,.525,cloth),turned)*mix(1.,smoothstep(.15,.85,gSun),mix(.75,.90,cloth)); lit*=1.-.75*deep*cloth;
  float dark=smoothstep(.30,.10,dot(paint,vec3(.2126,.7152,.0722))); lit=mix(lit,max(lit,.92),skin*step(.76,open));
  vec3 sh=skin*vec3(.93,.76,.73)+cloth*mix(vec3(.640,.620,.780),vec3(.50,.50,.62),dark)+gear*vec3(.52,.52,.64)+hair*vec3(.60,.60,.74);
  sh=mix(sh,vec3(.97,.93,.94),skin*drawn*.8); sh*=mix(1.,mix(.90,1.12,smoothstep(.45,.90,dot(n,v))),cloth); sh*=.92+.12*n.y;
  vec3 c=paint*mix(sh,uKeyTint,lit)*mix(vec3(1.),mix(vec3(1.14,1.17,1.19),vec3(1.24,1.22,1.24),step(.76,open)),skin*(1.-.7*drawn));
  c*=mix(vec3(1.),cloth*vec3(.66,.64,.74)+skin*vec3(.90,.80,.77)+gear*vec3(.66,.66,.72)+hair*vec3(.80,.80,.86),deep);
  float facing=max(0.,dot(n,v)),edge=smoothstep(.60,.80,1.-facing);
  c+=(paint*(.10+.30*lit)+vec3(.020,.024,.036)*dark)*edge*(1.-.80*skin);
  c+=gear*(paint*.9+.035)*smoothstep(.90,.95,dot(n,normalize(v+uKey)))*(.35+.65*lit);
  c=finish(c,paint,kind,lit,n,v);
  vec3 air=mix(uDusk,uAir,lit); c*=mix(air,mix(vec3(1.),vec3(1.05,1.,.95),.6)*mix(air,vec3(dot(air,vec3(.333))),.5),skin);
  float most=mix(.87,.88,skin); c*=most/max(most,dot(c,vec3(.2126,.7152,.0722)));
  float top=max(.93,max(c.r,max(c.g,c.b))); c+=paint*vLamp*(.22+.75*edge); c*=min(1.,top/max(.001,max(c.r,max(c.g,c.b))));
  c*=mix(1.,.89/max(.89,dot(c,vec3(.2126,.7152,.0722))),skin); c*=1.+gBright; c=max(c,0.)*vT.rgb; c+=(paint*.5+.12)*vT.a;
  o=vec4(fog(screen(c),vWorld),uExp<=0.?1.:clamp(gBright+vT.a,0.,1.));
}`;
const FACEPAINT = FACE + `
float gDrawn;
vec3 decorate(vec3 base,float kind,out float drawn){ vec3 c=drawFace(base,vArt,drawn); gDrawn=drawn; return c; }
vec3 finish(vec3 c,vec3 base,float kind,float lit,vec3 n,vec3 v){
  float under=(.80-4.*vPaint.a)/.03; c=c*(1.+(1.-lit)*vec3(.14,.31,.34))-base*(.02+.06*lit)*smoothstep(.60,.80,1.-max(0.,dot(n,v)));
  return c*mix(vec3(1.),vec3(.80,.65,.65),(1.-gDrawn)*clamp((under-.5)/max(fwidth(under),1.0e-4)+.5,0.,1.));
}`;
const MAP = 'uniform sampler2D uMap;\n';
export const paints = { face: [vert('face'), frag(FACEPAINT)], hair: [vert('hair'), frag(MAP + HAIR)], coat: [vert('coat'), frag(MAP + COAT)], legs: [vert('legs'), frag(MAP + LEGS)], torso: [vert('torso'), frag(MAP + TORSO)] };

/** เส้นขอบ: ด้านหลังของโมเดล พองออกเล็กน้อย ทาเกือบดำ รอบผิวออกน้ำตาล */
const ink = (k) => [HEAD + '#define SKIN\n' + VMODEL + CHEEK + `
uniform float uPixel,uTurned; out vec4 vPaint; out vec3 vWorld; out float vShown,vD;
void main(){ mat4 M=model(); vPaint=aC; vec4 at=M*vec4(aP,1.); vShown=1.;
${k === 'hair' ? bend : ''}
  vec3 n=normalize(mat3(M)*aN); float far=distance(uCam.xyz,at.xyz);
${k === 'face' ? `  vec2 uv=aUV;
  float nose=smoothstep(1420.,1425.,uv.y)*smoothstep(1487.,1480.,uv.y)*smoothstep(20.,15.,abs(uv.x)),tip=smoothstep(17.,7.,abs(uv.y-1460.)); vShown=mix(1.,smoothstep(mix(.80,.22,tip),mix(1.,.42,tip),uTurned),nose);
  float x=uv.x*sign(uSide),above=smoothstep(1410.,1413.,uv.y-.6*x),aside=abs(uSide),hollow=smoothstep(6.,8.,x)*smoothstep(1478.,1475.,uv.y)*smoothstep(.88,.97,aside),middle=smoothstep(13.,16.,x)*smoothstep(1524.,1518.,uv.y)*smoothstep(.02,.15,aside);
  vShown*=1.-smoothstep(66.,60.,x)*above*max(hollow,middle);
  if(uv.x>200.&&uv.y>1400.){ float across=uv.x-300.; vShown*=across>-22.?smoothstep(9.,4.,across):smoothstep(-53.,-48.,across); }
  ${MOVE.face}` : ''}
  at.xyz+=n*clamp(far*uPixel*1.6,.0004,.006)*vShown; vWorld=at.xyz; vD=iB.z; gl_Position=uVP*at; }`,
HEAD + LIGHT + SHOW + `
in vec4 vPaint; in vec3 vWorld; in float vShown,vD; out vec4 o; uniform vec3 uDusk;
void main(){ if(vShown<.30||(vPaint.a>.845/4.&&vPaint.a<.90/4.)) discard; ${FADE}
  float skin=step(vPaint.a,.2499); vec3 c=mix(max(vPaint.rgb,0.)*.06+vec3(.0040,.0045,.0085),vPaint.rgb*vec3(.16,.07,.06)+vec3(.030,.012,.012),skin); o=vec4(fog(screen(c*uDusk),vWorld),uExp<=0.?1.:0.); }`];
export const inks = { face: ink('face'), hair: ink('hair'), body: ink('body') };
