// เชเดอร์ทั้งหมดของเอนจิ้น (GLSL ES 3.00)
export const MAXL = 12;
export const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow; precision highp sampler2DArrayShadow; precision highp sampler2DArray;
layout(std140) uniform Frame { mat4 uVP; mat4 uShad[3]; vec4 uCam, uSunD, uSunC, uZen, uHor, uGnd, uGlow, uFog, uCas, uMisc, uPl, uTer; vec4 uLP[${MAXL}]; vec4 uLC[${MAXL}]; };
`;
const SKY = `
vec3 skyCol(vec3 d){
  float y=max(d.y,0.); vec3 c=mix(uZen.rgb,uHor.rgb,exp(-y*5.5)); c=mix(c,uGnd.rgb,smoothstep(0.,-.3,d.y));
  float s=max(dot(d,uSunD.xyz),0.); return c+uGlow.rgb*(pow(s,6.)*.22+pow(s,48.)*.5);
}`;
export const LIGHT = SKY + `
uniform sampler2DArrayShadow uSM; uniform sampler2DArray uSR; uniform sampler2D uNoise; float gLeaf=0.;
float ign(){ return fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); }
vec2 disc(float i,float n,float a){ float r=sqrt((i+.5)/n),t=i*2.39996+a; return vec2(cos(t),sin(t))*r; }
#ifdef TORCH
// ไฟฉายแทนดวงอาทิตย์: ทุกผิวที่ถามเงาแดดได้ลำแสงคูณเงาจากตัวไฟ
float cone(vec3 P,out vec3 L){ vec3 l=uPl.xyz-P; float d=length(l); L=l/d; float c=dot(L,uSunD.xyz); return (smoothstep(.905,.975,c)+smoothstep(.76,.93,c)*.2+smoothstep(.993,.999,c)*.35)/(1.+d*d*.05)*smoothstep(27.,15.,d)*smoothstep(.1,1.,d); }
float shadow(vec3 P,vec3 N){ vec3 L; float k=cone(P,L); if(k<.0008) return 0.; vec4 h=uShad[0]*vec4(P+N*(.018+.004*length(uPl.xyz-P)),1.); vec3 q=h.xyz/h.w*.5+.5; return min(k,1.)*texture(uSM,vec4(q.xy,0.,q.z-.00025)); }
#else
float shadow(vec3 P,vec3 N){
  float d=length(P-uCam.xyz); if(d>uCas.z||uSunC.w<.01) return 1.;
  int c=d<uCas.x?0:d<uCas.y?1:2; float k=float(c); vec3 q=(uShad[c]*vec4(P+N*(.035+.07*k+.09*k*k),1.)).xyz*.5+.5;
  if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) return 1.; float t=uMisc.y,s=0.,z=q.z-.0006-.0004*k-uCas.w;
#ifdef SOFT
  if(c<2){ // เงาคมตรงที่แตะพื้น แล้วนุ่มขึ้นตามระยะห่างจากตัวบัง
    mat4 m=uShad[c]; float ux=.5*length(vec3(m[0][0],m[1][0],m[2][0])),dz=.5*length(vec3(m[0][2],m[1][2],m[2][2])),an=ign()*6.283,b=0.,n=0.;
    for(int i=0;i<8;i++){ float v=textureLod(uSR,vec3(q.xy+disc(float(i),8.,an)*ux*.3,k),0.).r; if(v<z){ b+=v; n+=1.; } }
    if(n<.5) s=1.; else { float r=clamp((z-b/n)/dz*.022*ux,t*1.1,ux*.16); for(int i=0;i<16;i++) s+=texture(uSM,vec4(q.xy+disc(float(i),16.,an)*r,k,z-r*.06)); s/=16.; }
  } else
#endif
  { for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) s+=texture(uSM,vec4(q.xy+vec2(x,y)*t,k,z)); s/=9.; }
  return mix(s,1.,smoothstep(uCas.z*.85,uCas.z,d));
}
#endif
float cloudShade(vec3 P){ float n=texture(uNoise,P.xz*.0035+uCam.w*.0022).r; return mix(1.,.62,smoothstep(.5,.68,n)*uMisc.w); }
vec3 ambient(vec3 N){ return mix(uGnd.rgb*(.8+uSunC.rgb*.09*max(uSunD.y,0.)),mix(uHor.rgb,uZen.rgb,.68)*.95,N.y*.5+.5)*uGnd.w; }
vec3 brdf(vec3 N,vec3 V,vec3 L,vec3 al,vec3 f0,float metal,float a){
  vec3 H=normalize(L+V); float nl=max(dot(N,L),0.),nv=max(dot(N,V),1e-3),nh=max(dot(N,H),0.),a2=a*a,d=nh*nh*(a2-1.)+1.;
  float D=a2/(3.14159*d*d+1e-5),k=(a+1.)*(a+1.)/8.,G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.); vec3 F=f0+(1.-f0)*pow(1.-max(dot(H,V),0.),5.);
  return (al*(1.-metal)*(1.-F)/3.14159+min(D*G,40.)*F)*nl;
}
#ifdef TORCH
// ไฟฉาย: uPl = ตำแหน่ง uSunD = ทิศย้อนลำแสง uSunC = สี
vec3 torch(vec3 P,vec3 N,out vec3 L){ float k=cone(P,L); if(k<.0008||uSunC.g<.001||dot(N,L)<-.02) return vec3(0.); vec4 h=uShad[0]*vec4(P+N*(.018+.004*length(uPl.xyz-P)),1.); vec3 q=h.xyz/h.w*.5+.5; float s=0.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) s+=texture(uSM,vec4(q.xy+vec2(x,y)*uMisc.y*1.3,0.,q.z-.00025)); return uSunC.rgb*k*s/9.; }
#endif
vec3 shade(vec3 P,vec3 N,vec3 V,vec3 al,float metal,float rough,float ao,vec3 em){
  float a=max(rough*rough,.02); vec3 f0=mix(vec3(.04),al,metal); float nv=max(dot(N,V),0.);
#ifdef TORCH
  float sh=0.; vec3 tl,tc=torch(P,N,tl),c=brdf(N,V,tl,al,f0,metal,max(a,.06))*tc;
#else
  float sh=gLeaf>0.||dot(N,uSunD.xyz)>-.05?shadow(P,N)*cloudShade(P):0.; vec3 c=brdf(N,V,uSunD.xyz,al,f0,metal,a)*uSunC.rgb*sh;
#endif
  if(gLeaf>0.) c+=al*uSunC.rgb*sh*(pow(max(dot(-V,uSunD.xyz),0.),4.)*.17+.012)*gLeaf; vec3 R=reflect(-V,N),amb=ambient(N),fr=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
  c+=al*(1.-metal)*amb*ao+mix(skyCol(R),amb,rough*rough)*fr*ao*mix(.35,1.,ao);
  for(int i=0;i<${MAXL};i++){ if(i>=int(uMisc.x)) break; vec3 l=uLP[i].xyz-P; float r=uLP[i].w,d2=dot(l,l); if(d2>r*r) continue; float w=1.-d2/(r*r); c+=brdf(N,V,normalize(l),al,f0,metal,max(a,.08))*uLC[i].rgb*w*w/(d2+.6); }
  return c+em;
}
vec3 fog(vec3 c,vec3 P){ vec3 v=P-uCam.xyz; float d=length(v); vec3 r=v/d; float h=exp(-max(P.y,0.)*uFog.y),f=1.-exp(-pow(d*uFog.x*mix(.55,1.,h),1.6)); return mix(c,skyCol(vec3(r.x,max(r.y,.01),r.z)),f*uFog.z); }
`;
export const VMODEL = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUV; layout(location=5) in vec4 aC;
layout(location=6) in mat4 iM; layout(location=10) in vec4 iT; layout(location=11) in vec3 iB; layout(location=12) in vec4 iA; layout(location=13) in vec4 iD;
// ตัวไม่มีกระดูก: ขาซอย ปีกกระพือ ตัวยุบก่อนกระโจน · iA = จังหวะ น้ำหนักเดิน ย่อ สะดุ้ง · iD = พุ่ง หุบปีก แรงปีก ยังมีชีวิต · uBk = ขา ปีก พอง เปิดใช้
uniform vec3 uBc,uBe; uniform vec4 uBk;
vec3 beast(vec3 v,vec3 n){ if(uBk.w<.5) return v; vec3 q=(v-uBc)/uBe; float s=q.x,u=q.y,f=q.z,on=step(.001,uBk.x),outer=smoothstep(.2,.85,abs(s)),lm=outer*(1.-smoothstep(0.,.65,u))*on,cy=iA.x+f*5.+sign(s)*1.57;
  v.y+=max(0.,sin(cy))*lm*uBe.y*uBk.x*iA.y; v.z+=cos(cy)*lm*uBe.z*.11*iA.y; float up=smoothstep(-.25,.65,u),fr=smoothstep(-.3,.75,f),br=sin(iA.x*.19+f*1.5);
  v.x+=sin(iA.x*.5+f*2.)*up*uBe.x*.035*on*iD.w+sign(s)*lm*uBe.x*iA.z*.13; v.y+=up*uBe.y*(-.16*iA.z+.09*iD.x-.1*iA.w); v.z+=up*fr*uBe.z*(-.12*iA.z+.18*iD.x-.14*iA.w);
  v.y+=sin(iA.x-abs(s)*1.2)*outer*uBe.x*uBk.y*(1.-.75*iD.y)*iD.z*iD.w; v.z+=outer*uBe.z*uBk.y*(-1.5*iD.y+.22*cos(iA.x-abs(s))); v.x-=s*uBe.x*uBk.y*iD.y*.65;
  return v+n*uBk.z*uBe.y*up*(.35+.25*br+2.2*iA.z-.6*iD.x)*iD.w; }
// ต้นไม้เอนตามลม: iA.xy = เอน/ความสูง iA.z = ใบสั่น (ลบ = ค้างทรง) iD.w = มีข้อมูลลม · เอนแล้วยอดต่ำลง ต้นจึงไม่ยืด
uniform float uSway;
vec3 swayed(vec3 p,vec3 o){ if(uSway<=0.) return p; float h=max(p.y-o.y,0.),k=iD.w>.5?step(-.5,iA.z):1.; p.xz+=vec2(sin(uCam.w*1.3+o.x*.7+p.y*.4),cos(uCam.w*1.1+o.z*.6))*h*h*uSway*k; if(iD.w>.5){ p.xz+=iA.xy*h*h; p.y-=.667*dot(iA.xy,iA.xy)*h*h*h; } return p; }
#ifdef SKIN
layout(location=3) in uvec4 aJ; layout(location=4) in vec4 aW; uniform sampler2D uBones; uniform int uRow;
mat4 bm(uint j){ int x=int(j)*4; return mat4(texelFetch(uBones,ivec2(x,uRow),0),texelFetch(uBones,ivec2(x+1,uRow),0),texelFetch(uBones,ivec2(x+2,uRow),0),texelFetch(uBones,ivec2(x+3,uRow),0)); }
#endif
#ifdef CROWD
// กองทัพ: กระดูกอบไว้เป็นตาราง · iA = เฟรมท่าใหม่, เฟรมท่าเดิม, น้ำหนักท่าเดิม
layout(location=3) in uvec4 aJ; layout(location=4) in vec4 aW; uniform sampler2D uBones; uniform int uNp;
vec4 ct(int i){ return texelFetch(uBones,ivec2(i%1024,i/1024),0); }
vec4 cr(ivec4 q){ vec4 r=ct(q.x)*aW.x; if(aW.y>0.) r+=ct(q.y)*aW.y; if(aW.z>0.) r+=ct(q.z)*aW.z; if(aW.w>0.) r+=ct(q.w)*aW.w; return r; }
mat4 cm(int f){ ivec4 q=(ivec4(aJ)+f*uNp)*3; return transpose(mat4(cr(q),cr(q+1),cr(q+2),vec4(0.,0.,0.,dot(aW,vec4(1.))))); }
#endif
mat4 model(){
#ifdef CROWD
  mat4 b=cm(int(iA.x+.5)); if(iA.z>.004) b=b*(1.-iA.z)+cm(int(iA.y+.5))*iA.z; return iM*b;
#elif defined(SKIN)
  return iM*(bm(aJ.x)*aW.x+bm(aJ.y)*aW.y+bm(aJ.z)*aW.z+bm(aJ.w)*aW.w);
#else
  return iM;
#endif
}`;
// ลายผิวจากสูตร ยึดกับพิกัดก่อนขยับกระดูก ลายจึงติดผิวไปด้วยและไม่ต้องมีไฟล์ภาพ
// uFab: 1 ผ้า 2 โลหะ 3 หนัง 4 ผม 5 ไม้ 6 ใบมีด · ลายเล็กกว่าพิกเซลจางหายเอง ไม่ระยิบ
const FAB = `
#if defined(SKIN)&&!defined(LITE)
in vec3 vK; uniform vec2 uFab; // x ชนิด y ความแรง
vec4 tri(vec3 p,vec3 w,vec2 s){ return texture(uNoise,p.zy*s)*w.x+texture(uNoise,p.xz*s)*w.y+texture(uNoise,p.xy*s)*w.z; }
float twill(vec2 p){ return sin(p.x*1500.)*sin(p.y*1500.); }
void fabric(inout vec3 N,inout vec3 c,inout float rough,vec3 P,vec3 L,vec3 K,vec2 U){
  vec3 w=pow(abs(normalize(K)),vec3(4.)); w/=w.x+w.y+w.z; float px=max(length(dFdx(L)),length(dFdy(L))),h=0.,m; vec3 c0=c; float r0=rough;
  if(uFab.x<1.5){ vec4 a=tri(L,w,vec2(1.7)); float fine=1.-smoothstep(.0006,.0015,px),v=(twill(L.zy)*w.x+twill(L.xz)*w.y+twill(L.xy)*w.z)*fine; float q=1.-.6*smoothstep(.25,.7,dot(c,vec3(.3,.6,.1))); m=a.r-.5; c*=1.+(m*.1+(a.b-.5)*.05+v*.05)*q; rough=clamp(rough+m*.08,.5,1.); h=(a.g-.5)*.0009*q; }
  else if(uFab.x<2.5||uFab.x>5.5){ float e=uFab.x>5.5?.3:1.; vec4 a=tri(L,w,vec2(1.4)),b=tri(L,w,vec2(1.3,19.)); float s=smoothstep(.74,.88,b.b)*(1.-smoothstep(.0012,.0035,px)); m=a.r-.5; c*=1.+(m*.1-s*.05)*e; rough=clamp(rough+(m*.16+s*.05)*e,.12,.9); }
  else if(uFab.x<3.5){ vec4 a=tri(L,w,vec2(2.4)),b=tri(L,w,vec2(15.)); float fine=1.-smoothstep(.0009,.0026,px),g=smoothstep(.34,.58,b.g); m=a.r-.5; c*=1.+m*.2+(g-.7)*.055*fine+smoothstep(.6,.78,a.g)*.07; rough=clamp(rough-m*.2+(1.-g)*.1*fine,.3,1.); h=g*.00007*fine; }
  else if(uFab.x<4.5){ vec4 a=texture(uNoise,vec2(U.x*4.4,U.y*.13)),b=texture(uNoise,vec2(U.x*13.,U.y*.21)); float fine=1.-smoothstep(.0018,.005,px); m=(a.b-.5)*mix(.5,1.,fine)+(b.b-.5)*.6*fine; c*=1.+m*.3; rough=clamp(rough-m*.2,.3,1.); }
  else { vec4 a=tri(L,w,vec2(7.,.7)),b=tri(L,w,vec2(1.9)); m=a.g-.5; c*=1.+m*.32+(b.r-.5)*.16; rough=clamp(rough+m*.16,.4,1.); }
  vec3 dx=dFdx(P),dy=dFdy(P),r1=cross(dy,N),r2=cross(N,dx); float D=dot(dx,r1); vec3 g=sign(D)*(dFdx(h)*r1+dFdy(h)*r2); N=normalize(abs(D)*N-g*uFab.y); c=mix(c0,c,uFab.y); rough=mix(r0,rough,uFab.y);
}
#endif
`;
const SK = (k) => (k === 2 ? '#define CROWD\n' : k ? '#define SKIN\n' : ''); // 0 ของแข็ง 1 ตัวละคร 2 กองทัพ
export const model = (skin) => {
  const D = SK(skin);
  return [HEAD + D + VMODEL + `
uniform float uLeaf; uniform vec2 uGrow; out vec3 vP,vN; out vec2 vUV; out vec4 vC,vT; out vec3 vB,vL;
#if defined(SKIN)&&!defined(LITE)
out vec3 vK;
#endif
void main(){ mat4 M=model(); vec4 p=M*vec4(beast(aP,aN),1.); vec3 a=M[0].xyz,b=M[1].xyz,c=M[2].xyz;
  p.xyz=swayed(p.xyz,M[3].xyz); if(uSway>0.){ float fl=iD.w>.5?(iA.z<-.5?0.:1.+iA.z*3.2):1.; if(uLeaf>1.5) p.xyz+=fl*vec3(sin(uCam.w*2.6+p.x*2.1+p.y),cos(uCam.w*3.1+p.z*2.3)*.6,cos(uCam.w*2.2+p.z*1.9))*aC.a*.03*uMisc.z; }
  vN=mat3(M)*(aN/vec3(dot(a,a),dot(b,b),dot(c,c))); vUV=aUV;
  if(uLeaf>2.5&&aC.a>.05){ // ใบสีน้ำ: เลือกสีทั้งใบจากทิศแสงกับความลึก แล้วกางแผ่นใบให้หันหากล้องพอประมาณ
    vec3 n=normalize(vN),e=normalize(uCam.xyz-p.xyz); float q=aUV.y; vUV.x=(dot(n,uSunD.xyz)*.5+.5)*.74+aUV.x*.26+(aC.a>.9?(q-.5)*.07:-.1);
    vec3 f=normalize(mix(n,e,.62)+(vec3(fract(q*17.3),fract(q*41.7),fract(q*73.1))-.5)*.9),s=normalize(cross(f,vec3(.31,.9,.3))),t=cross(f,s); float w=aC.z+sin(uCam.w*1.9+q*40.+p.x*.6)*.22*uMisc.z,k=length(a)*uGrow.x; vec2 c=mat2(cos(w),sin(w),-sin(w),cos(w))*aC.xy*k; p.xyz+=s*c.x+t*c.y; }
  vP=p.xyz; vC=aC; vT=iT; vB=iB; vL=aP;
#if defined(SKIN)&&!defined(LITE)
  vK=aN;
#endif
  gl_Position=uVP*p; }`,
  HEAD + D + LIGHT + FAB + `
in vec3 vP,vN,vB,vL; in vec2 vUV; in vec4 vC,vT; out vec4 o;
uniform vec4 uBase; uniform vec4 uMat; uniform vec3 uEm; uniform sampler2D uMap,uNM,uMR; uniform vec3 uHas,uPal[4],uAir,uDusk; uniform vec2 uGrow; uniform float uExp; uniform float uTile,uLeaf,uClay;
void main(){
  float sg=.5; vec2 uv=vUV; if(uTile>0.){ vec3 g=abs(vN); uv=(g.y>g.x&&g.y>g.z?vP.xz:g.x>g.z?vec2(vP.z,-vP.y):vec2(vP.x,-vP.y))*uTile; } vec4 t=uBase*vC; if(uHas.x>.5){ vec4 q=texture(uMap,uv); if(uHas.x>1.5){ sg=q.a; q.a=1.; } t*=vec4(pow(q.rgb,vec3(2.2)),q.a); } if(t.a<uMat.z) discard;
  float dn=0.; if(vB.z>0.){ dn=texture(uNoise,vP.xy*.6+vP.z*.4).b*.75+texture(uNoise,vP.zy*.3).a*.25; if(vB.z>1.){ if(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))<vB.z-1.) discard; } else if(dn<vB.z) discard; }
  if(uLeaf>2.5&&vC.a>.05){ // เงาจากของอื่นเท่านั้น: เลื่อนจุดถามเงาพ้นพุ่มตัวเอง ก้อนสว่างกับก้อนมืดจึงเรียบ ไม่เป็นลายเงาใบ
    vec3 L=uSunD.xyz; float sh=shadow(vP+L*uGrow.y,L)*cloudShade(vP),v=vUV.x-(1.-sh)*.3,d=length(vP-uCam.xyz);
    vec3 c=mix(uPal[0],uPal[1],smoothstep(.41,.45,v)); c=mix(c,uPal[2],smoothstep(.63,.67,v)); c=mix(c,uPal[3],smoothstep(.83,.86,v)*(1.-smoothstep(16.,30.,d)));
    c=pow(c*vT.rgb*mix(uDusk,uAir,sh),vec3(1./2.2)); if(uExp>0.){ c=pow(clamp(c,0.,.985),vec3(2.2)); vec3 a=2.51-2.43*c,b=.03-.59*c,e=-.14*c; c=(-b+sqrt(max(b*b-4.*a*e,0.)))/(2.*a)/uExp; } else c=pow(c,vec3(2.2)); // สีบนจอตรงกับจานสี
    o=vec4(fog(c+c*vT.a,vP),0.); return; }
  vec3 N=normalize(vN); if(!gl_FrontFacing&&!(uLeaf>1.5&&vC.a>.05)) N=-N;
  if(uHas.y>.5){ vec3 px=dFdx(vP),py=dFdy(vP); vec2 ux=dFdx(uv),uy=dFdy(uv); vec3 T=normalize(px*uy.y-py*ux.y+1e-6),B=normalize(cross(N,T)); vec3 n=texture(uNM,uv).xyz*2.-1.; n.xy*=uMat.w; N=normalize(T*n.x+B*n.y+N*n.z); }
  // ผิวดินน้ำมัน: รอยบุบจากนิ้ว ผิวด้านไม่เท่ากัน
  float cl=0.; if(uClay>0.){ vec3 q=vL*.42; vec2 a=q.xy+q.z*vec2(.61,.43),b=q.yz+q.x*vec2(.47,.71)+.31,c=q.zx+q.y*vec2(.69,.52)+.67; vec3 k=vec3(texture(uNoise,a).g,texture(uNoise,b).g,texture(uNoise,c).g)-.5,f=vec3(texture(uNoise,b*3.1).b,texture(uNoise,c*3.1).b,texture(uNoise,a*3.1).b)-.5; N=normalize(N+(k*.42+f*.16)*uClay); cl=(k.x+k.y+k.z)*.33; }
  float metal=uMat.x,rough=uMat.y;
#ifdef TORCH
  float eye=0.; if(uClay<0.){ vec3 q=vL*1.7; vec3 a=texture(uNoise,q.xy+q.z*.37).rgb,b=texture(uNoise,q.zy*2.3+q.x*.51).rgb; float br=smoothstep(.42,.66,a.r*.6+b.g*.4),bl=smoothstep(.56,.68,a.g*.55+b.r*.45),ve=smoothstep(.09,.0,abs(b.b-.5))*smoothstep(.45,.6,a.b); eye=sg<.2?1.:0.; if(eye<.5){ t.rgb=mix(t.rgb,t.rgb*vec3(.36,.30,.36),br*.85); t.rgb=mix(t.rgb,t.rgb*vec3(.45,.42,.55),ve*.5); t.rgb=mix(t.rgb,vec3(.045,.006,.005),bl*.9); rough=mix(rough,.22,bl*.7); } }
#endif
#if defined(SKIN)&&!defined(LITE)
  if(uFab.x>.5) fabric(N,t.rgb,rough,vP,vL,vK,vUV);
#endif
  if(sg>.5){ float k=sg*2.-1.; metal=mix(metal,.62,k); rough=mix(rough,.34,k); } if(uHas.z>.5){ vec4 q=texture(uMR,uv); rough*=q.g; metal*=q.b; } if(vB.x>=0.) metal=vB.x; if(vB.y>=0.) rough=vB.y;
  if(vB.x>1.5){ // ร่างน้ำ (metal = 2): ขอบสว่าง ในลึกเข้ม ริ้วไหลขึ้น สะท้อนฟ้า
    vec3 V=normalize(uCam.xyz-vP); vec2 q=vec2(vP.x+vP.z*.6,vP.y*.4-uCam.w*.9); vec3 a=texture(uNoise,q*.028).rgb,b=texture(uNoise,q*.013+a.xy*.04).rgb; vec3 n=normalize(N+(vec3(a.r,b.r,a.g)-.5)*.8); float ed=clamp(length(fwidth(N))*1.6,0.,1.); n=normalize(mix(n,V,ed*.7)); float f=pow(1.-max(dot(n,V),0.),3.),k=smoothstep(.5,.7,a.r*.6+b.r*.4),sh=shadow(vP,N);
    vec3 c=mix(vec3(.004,.05,.065),vec3(.02,.24,.27),max(dot(n,uSunD.xyz),0.)*.7*sh+.3*max(n.y,0.)); c+=vec3(.08,.5,.54)*k*.45+skyCol(reflect(-V,n))*(.05+.55*f)+vec3(.12,.95,1.)*f*.5+uSunC.rgb*pow(max(dot(reflect(-V,n),uSunD.xyz),0.),24.)*.12*sh*(1.-ed); o=vec4(fog(c*(1.+vT.a),vP),1.); return; }
  if(uTile>0.){ float m=texture(uNoise,uv*.083).r*.6+texture(uNoise,uv*.29).g*.4; t.rgb*=mix(.74,1.16,m); rough=clamp(rough+(m-.5)*.22,.05,1.); }
#ifndef LITE
  { vec3 a=dFdx(N),b=dFdy(N); rough=sqrt(sqrt(min(1.,pow(rough,4.)+min((dot(a,a)+dot(b,b))*.25,.12)))); }
#endif
  if(uClay>0.){ t.rgb*=1.+cl*.22*uClay; rough=clamp(rough+cl*.3*uClay,.3,1.); }
  vec3 al=t.rgb*vT.rgb,V=normalize(uCam.xyz-vP); if(uSunD.w>0.){ float w=uSunD.w*max(N.y*.6+.4,0.); al*=1.-.24*w; rough*=1.-.36*w; } if(uLeaf>1.5?vC.a>.05:uLeaf>0.&&al.g>al.b*1.25&&al.g+al.r*.3>al.r){ gLeaf=1.; rough=max(rough,.74); }
#ifdef TORCH
  vec3 em=uEm+al*vT.a; if(eye>.5){ vec3 tl; float k=cone(vP,tl); em+=vec3(.9,1.,.8)*k*uSunC.g*.10*pow(max(dot(N,V),0.),2.); }
#else
  vec3 em=uEm+al*vT.a+al*max(0.,1.-sg*2.)*2.2;
#endif
  if(uLeaf>1.5&&uLeaf<2.5&&vC.a>.05) em+=al*uSunC.rgb*vec3(.05,.055,.026); if(vB.z>0.&&vB.z<1.) em+=vec3(1.6,.55,.12)*smoothstep(.09,0.,dn-vB.z)*2.5;
#ifdef TORCH
  if(uTer.w>.5){ float hv=max(dot(N,V),0.); o=vec4(vec3((vT.a>0.?vT.a*(.5+.5*hv)*(.82+.3*smoothstep(.95,1.5,vL.y)):.06+.13*dot(al,vec3(.33))+.05*hv)*exp(-length(vP-uCam.xyz)*.03)),1.); return; }
#endif
  float ao=mix(.72,1.,smoothstep(-.1,.9,vL.y*2.+N.y)); o=vec4(fog(shade(vP,N,V,al,metal,clamp(rough,.06,1.),ao,em),vP),1.); }`];
};
export const depth = (skin) => [HEAD + SK(skin) + VMODEL + `
uniform mat4 uLVP; out vec2 vUV; out float vD; out vec3 vW; void main(){ mat4 M=model(); vec4 p=M*vec4(beast(aP,aN),1.); p.xyz=swayed(p.xyz,M[3].xyz); vUV=aUV; vD=iB.z; vW=p.xyz; gl_Position=uLVP*p; }`,
HEAD + `in vec2 vUV; in float vD; in vec3 vW; uniform sampler2D uMap,uNoise; uniform vec2 uCut; out vec4 o; void main(){ if(uCut.x>0.&&texture(uMap,vUV).a<uCut.x) discard; if(vD>0.&&vD<1.&&texture(uNoise,vW.xy*.6+vW.z*.4).b*.75+texture(uNoise,vW.zy*.3).a*.25<vD) discard; o=vec4(1.); }`];

export const VTER = `
uniform sampler2D uH; layout(location=0) in vec2 aG; layout(location=1) in vec2 iO;
vec3 tp(){ ivec2 g=ivec2(aG+iO); return vec3(vec2(g)*uTer.z-uTer.x*.5,texelFetch(uH,g,0).r).xzy; }`;
export const terrain = [HEAD + VTER + `out vec3 vP; void main(){ vP=tp(); gl_Position=uVP*vec4(vP,1.); }`,
HEAD + LIGHT + `
in vec3 vP; out vec4 o; uniform sampler2D uTB,uTP; uniform vec4 uBrush;
vec3 n4(vec2 p,float s){ return texture(uNoise,p*s).rgb; }
// วงน้ำจากเม็ดฝน คืนความเอียงของผิว
vec2 rip(vec2 p){ vec2 s=vec2(0.); for(int k=0;k<2;k++){ vec2 g=floor(p),f=p-g-.5; float h=fract(sin(dot(g,vec2(127.1,311.7))+float(k)*71.)*43758.5453),t=fract(uCam.w*1.4+h); vec2 d=f-(vec2(fract(h*17.),fract(h*57.))-.5)*.4; float l=length(d),w=l-t*.46; s+=d/(l+.02)*sin(w*46.)*smoothstep(.1,0.,abs(w))*(1.-t); p=p*1.63+3.1; } return s; }
// ช่องแผ่นหิน: x = ห่างร่องแค่ไหน y = เลขสุ่มประจำแผ่น z = ห่างกลางแผ่น
vec3 cells(vec2 p){ vec2 g=floor(p),f=p-g; float a=9.,b=9.,id=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y),q=g+o,h=fract(sin(vec2(dot(q,vec2(127.1,311.7)),dot(q,vec2(269.5,183.3))))*43758.5453); vec2 r=o+.5+(h-.5)*.72-f; float d=dot(r,r); if(d<a){ b=a; a=d; id=h.x; } else if(d<b) b=d; } a=sqrt(a); return vec3(sqrt(b)-a,id,a); }
void main(){
  vec2 uv=(vP.xz/uTer.x+.5)*(uTer.y-1.)/uTer.y+.5/uTer.y; vec4 b=texture(uTB,uv),pt=texture(uTP,uv); vec2 nx=b.xy*2.-1.; vec3 N=normalize(vec3(nx.x,sqrt(max(.02,1.-dot(nx,nx))),nx.y));
  float far=length(vP-uCam.xyz); vec3 a=n4(vP.xz,.021),c=n4(vP.xz,.11),d=mix(n4(vP.xz,.47),vec3(.5),smoothstep(10.,40.,far)*.8); float slope=1.-N.y;
  vec3 g=mix(vec3(.105,.205,.035),vec3(.215,.30,.055),smoothstep(.3,.7,a.r*.65+c.g*.35)); g=mix(g,vec3(.30,.31,.085),smoothstep(.58,.78,a.g)*.6); g*=.88+.24*d.b; if(uTer.w>0.) g=mix(g,mix(vec3(.075,.165,.022),vec3(.18,.285,.04),smoothstep(.42,.5,a.r*.7+c.g*.3)),uTer.w); // แปรงกว้าง ขอบชัด ไม่มีเม็ดละเอียด
  vec3 dirt=mix(vec3(.20,.135,.08),vec3(.35,.25,.15),c.g*.75+d.b*.22),sand=mix(vec3(.60,.46,.27),vec3(.76,.61,.38),d.b*.6+a.g*.4);
  vec3 tw=abs(N); float strat=texture(uNoise,vec2((vP.x+vP.z)*.035,vP.y*.16)).g; vec3 rock=mix(vec3(.165,.16,.155),vec3(.36,.335,.30),strat*.8+d.b*.35);
  float e=(c.g-.5)*.9+(d.b-.5)*.7,rk=smoothstep(.2,.36,slope+e*.16),sd=smoothstep(1.5,.75,vP.y+e*1.1),dt=smoothstep(.4,.6,pt.r+e*.5),pr=smoothstep(.35,.65,pt.g+e*.42),pv=0.,ph=0.;
  vec3 al=mix(g,sand,sd); al=mix(al,dirt,dt); al=mix(al,rock,max(rk*(1.-sd*.5),pr)); float wet=smoothstep(.42,.02,vP.y); al*=mix(1.,.5,wet);
  // กรวดบนดินและแผ่นหินปู คิดเฉพาะที่มีจริงและใกล้กล้อง
  float near=1.-smoothstep(26.,44.,far); if(near>0.){
    if(pt.b>.02){ vec3 s=cells(vP.xz*1.45+(c.rg-.5)*.9); float keep=pt.b*1.25+(s.y-.5)*.55+(c.g-.5)*.35,ed=smoothstep(.03,.12+.1*d.b,s.x); pv=smoothstep(.46,.54,keep)*near; ph=ed; vec3 st=mix(vec3(.185,.17,.155),vec3(.315,.285,.245),s.y*.6+d.b*.5)*(.84+.3*c.r); st=mix(st,vec3(.13,.17,.06),smoothstep(.5,.72,c.g*.6+(1.-s.x)*.4)*.55); al=mix(al,mix(al*.62,st,ed),pv); }

#ifndef LITE
    if(dt>.05&&pv<.9){ vec3 s=cells(vP.xz*4.6+(d.rg-.5)*1.1); float on=step(mix(1.02,.55,smoothstep(.45,.68,c.g*.6+a.r*.4)),s.y)*dt*(1.-pv)*near*smoothstep(26.,14.,far),r=.16+.2*fract(s.y*7.3),q=on*smoothstep(r,r-.06,s.z); al=mix(al,al*mix(.8,1.65,fract(s.y*31.7))+.012,q); al*=1.-.28*on*smoothstep(r+.1,r,s.z)*(1.-q); }
#endif
   }
  float bk=.11*mix(.7,2.6,max(rk,pr))*(1.-smoothstep(8.,30.,far)); if(bk>.01){ const float k=.045; float h0=d.b*.5+c.g; vec2 p1=vP.xz+vec2(k,0),p2=vP.xz+vec2(0,k); vec2 gr=vec2(n4(p1,.47).b*.5+n4(p1,.11).g-h0,n4(p2,.47).b*.5+n4(p2,.11).g-h0)/k; N=normalize(N-vec3(gr.x,0.,gr.y)*bk*.35); }
  // พื้นเปียกฝนและแอ่งน้ำ: สีเข้มลง ผิวเรียบ สะท้อนฟ้า
  float rn=uSunD.w,pd=pt.a>.01?smoothstep(.24,.5,pt.a+e*.28):0.,rg=mix(mix(.93,.72,pv*ph),.35,wet); if(rn>0.||pd>0.){ float mud=dt*(1.-pd); al*=mix(1.,mix(.66,.4,dt),rn); rg=mix(rg,mix(.58,.2+.4*d.b,mud),rn); al=mix(al,vec3(.052,.043,.032),pd*.85); rg=mix(rg,.05,pd); vec3 F=vec3(0,1,0); if(pd>.05){ F.xz+=(n4(vP.xz+uCam.w*vec2(.05,.03),.33).rg-.5)*.05; if(rn>0.&&far<30.) F.xz+=rip(vP.xz*2.6)*.16*rn*smoothstep(30.,12.,far); } N=normalize(mix(N,F,pd)); }
  vec3 col=shade(vP,N,normalize(uCam.xyz-vP),al,0.,rg,b.a*mix(1.,mix(.6,1.,ph),pv),vec3(0)); col=fog(col,vP);
  if(uBrush.w>0.){ float q=abs(length(vP.xz-uBrush.xy)-uBrush.z),w=max(fwidth(vP.x)+fwidth(vP.z),.04)*1.3; col=mix(col,vec3(3.,1.9,.3),smoothstep(w,0.,q)); col+=vec3(.16,.1,.02)*step(length(vP.xz-uBrush.xy),uBrush.z)*uBrush.w; }
  o=vec4(col,1.); }`];
export const terrainDepth = [HEAD + VTER + `uniform mat4 uLVP; void main(){ gl_Position=uLVP*vec4(tp(),1.); }`, HEAD + `out vec4 o; void main(){ o=vec4(1.); }`];

export const grass = [HEAD + `
uniform sampler2D uH,uTB,uTP,uNoise; uniform vec4 uGr; out vec3 vP,vN; out vec3 vC; out float vH;
float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float ht(vec2 p){ vec2 u=(p+uTer.x*.5)/uTer.z; ivec2 i=ivec2(floor(u)); vec2 f=u-vec2(i); float b=texelFetch(uH,i+ivec2(1,0),0).r,c=texelFetch(uH,i+ivec2(0,1),0).r; return f.x+f.y<1.?mix(mix(texelFetch(uH,i,0).r,b,f.x),0.,0.)+(c-texelFetch(uH,i,0).r)*f.y:texelFetch(uH,i+1,0).r+(c-texelFetch(uH,i+1,0).r)*(1.-f.x)+(b-texelFetch(uH,i+1,0).r)*(1.-f.y); }
void main(){
  int n=int(uGr.x); float s=uGr.y; vec2 cell=floor(uGr.zw/s)+vec2(gl_InstanceID%n-n/2,gl_InstanceID/n-n/2); float a=h1(cell),b=h1(cell+17.3),c=h1(cell+41.7); vec2 p=(cell+vec2(a,b))*s;
  gl_Position=vec4(2.,2.,2.,1.); vP=vN=vC=vec3(0); vH=0.; if(any(greaterThan(abs(p),vec2(uTer.x*.5-1.)))) return;
  vec2 uv=(p/uTer.x+.5)*(uTer.y-1.)/uTer.y+.5/uTer.y; vec4 bk=textureLod(uTB,uv,0.),pt=textureLod(uTP,uv,0.); vec2 nx=bk.xy*2.-1.; float ny=sqrt(max(0.,1.-dot(nx,nx))),y=ht(p);
  float cl=textureLod(uNoise,p*.045,0.).g,big=textureLod(uNoise,p*.021,0.).r,R=float(n)*s*.5,dc=length(p-uCam.xz),fade=1.-smoothstep(R*.55,R*.95,length(p-uGr.zw));
  float k=smoothstep(1.35,1.9,y+(c-.5)*.5)*smoothstep(.8,.88,ny)*(1.-smoothstep(.2,.5,pt.r+pt.g+pt.b*1.3+(c-.5)*.3))*smoothstep(.3,.52,cl+c*.22)*fade; if(k<.08) return;
  float hh=mix(.2,.52,c)*mix(.65,1.3,cl)*k,fl=step(.988,a)*step(.5,big); hh*=1.+fl*.35; float fv=float(gl_VertexID),t=floor(fv*.5)*.5,sd=fv>3.5?0.:mod(fv,2.)*2.-1.,ang=b*6.283; vec2 dir=vec2(cos(ang),sin(ang));
  float gust=textureLod(uNoise,p*.018-uCam.w*vec2(.05,.03),0.).r; vec2 w=vec2(.8,.5)*(gust-.35)*1.1*uMisc.z+dir*(.22+.25*c)+vec2(sin(uCam.w*2.3+a*6.+p.x),cos(uCam.w*2.+b*6.))*.05*uMisc.z;
  vec2 gd=vec2(uZen.w,uHor.w); float gp=length(gd); if(gp>.1){ gd/=gp; float al=dot(p,gd)-uGlow.w+(big-.5)*9.; w+=gd*min(gp*.09,1.5)*(exp(-al*al*.012)+.4*exp(-(al+26.)*(al+26.)*.03)); } vec2 tp=p-uPl.xz; float pd=length(tp); w+=tp/(pd+.01)*smoothstep(1.,.15,pd)*1.4*step(abs(y-uPl.y),1.2); float wide=.022+.02*c; wide*=1.+dc*.035; if(fl>.5&&t>.4) wide*=2.6;
  vec3 q=vec3(p.x,y-.02,p.y); q.xz+=vec2(-dir.y,dir.x)*sd*wide*(1.-t*.55)+w*t*t*hh; q.y+=t*hh*(1.-.28*dot(w,w)*t); vP=q; vH=t; vN=normalize(mix(vec3(nx.x,ny,nx.y),vec3(dir.x,1.2,dir.y),.35*(1.-uTer.w*.8)));
  vec3 g=mix(vec3(.12,.235,.035),vec3(.29,.39,.07),smoothstep(.3,.7,big*.7+c*.35)); g=mix(g,vec3(.42,.42,.13),step(.86,c)*.55); vC=mix(g*.8,g*1.25,t); if(uTer.w>0.){ vec3 w=mix(vec3(.075,.165,.022),vec3(.20,.31,.045),smoothstep(.42,.5,big*.7+cl*.3)); w=mix(w,vec3(.34,.42,.09),step(.9,c)*.7); vC=mix(vC,w*mix(.82,1.12,t),uTer.w); } if(fl>.5&&t>.4) vC=b<.33?vec3(.95,.68,.1):b<.66?vec3(.9,.86,.82):vec3(.62,.34,.75);
  gl_Position=uVP*vec4(q,1.); }`,
HEAD + LIGHT + `in vec3 vP,vN,vC; in float vH; out vec4 o; void main(){ vec3 N=normalize(vN),V=normalize(uCam.xyz-vP); float sh=shadow(vP,N)*cloudShade(vP); float nl=max(dot(N,uSunD.xyz),0.)*.75+.12,tr=pow(max(dot(-V,uSunD.xyz),0.),3.)*vH; vec3 c=vC*(uSunC.rgb*sh*(nl/3.14159*1.35+tr*.5)+ambient(N)*mix(.8,1.,vH)); for(int i=0;i<${MAXL};i++){ if(i>=int(uMisc.x)) break; vec3 l=uLP[i].xyz-vP; float r=uLP[i].w,d2=dot(l,l); if(d2<r*r){ float w=1.-d2/(r*r); c+=vC*uLC[i].rgb*w*w/(d2+.6)*.25; } } o=vec4(fog(c,vP),1.); }`];

const FSQ = `#version 300 es
precision highp float; out vec2 vUV; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vUV=p*.5+.5; gl_Position=vec4(p,1.,1.); }`;
export const sky = [FSQ, HEAD + SKY + `
#ifdef TORCH
#define uSunC vec4(0.)
#endif
in vec2 vUV; out vec4 o; uniform mat4 uIVP; uniform sampler2D uNoise; uniform float uStars;
float hh(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
void main(){
  vec4 q=uIVP*vec4(vUV*2.-1.,1.,1.); vec3 d=normalize(q.xyz/q.w-uCam.xyz),c=skyCol(d); float s=dot(d,uSunD.xyz);
  if(uStars>0.&&d.y>0.){ vec3 g=floor(d*140.); float r=hh(g); vec3 f=fract(d*140.)-.5; c+=step(.9965,r)*smoothstep(.45,.05,length(f))*uStars*(.5+.5*sin(uCam.w*2.+r*900.))*vec3(.8,.9,1.2)*1.4; }
  vec3 disc=uSunC.rgb*smoothstep(.99935,.9997,s)*(uStars>.3?1.2:7.); 
  if(d.y>.005){ vec2 u=d.xz/(d.y+.16)*.115+uCam.w*.0011; float n=texture(uNoise,u).r*.62+texture(uNoise,u*3.1+.3).g*.27+texture(uNoise,u*9.).b*.11,a=smoothstep(uFog.w,uFog.w+.17,n)*smoothstep(.01,.16,d.y);
    float l=texture(uNoise,u+uSunD.xz*.018).r*.62+texture(uNoise,u*3.1+.3+uSunD.xz*.03).g*.38; float sh=clamp(.62+(n-l)*2.6,.18,1.); vec3 cc=mix(uZen.rgb*.5+uHor.rgb*.42,uSunC.rgb*.24+uHor.rgb*.45,sh)+uGlow.rgb*pow(max(s,0.),10.)*(1.-a)*1.4; c=mix(c,cc,a*.93); disc*=1.-a; }
  o=vec4(c+disc,1.); }`];
export const water = [HEAD + `layout(location=0) in vec2 aP; uniform float uReach; out vec3 vP; void main(){ vec2 s=sign(aP)*pow(abs(aP),vec2(2.2))*uReach; vP=vec3(s.x+floor(uCam.x),0.,s.y+floor(uCam.z)); vP.y=sin(vP.x*.35+uCam.w*.9)*.03+sin(vP.z*.27+uCam.w*.7)*.03; gl_Position=uVP*vec4(vP,1.); }`,
HEAD + LIGHT + `
in vec3 vP; out vec4 o; uniform sampler2D uTB;
float w(vec2 p){ float t=uCam.w; return texture(uNoise,p*.031+t*vec2(.011,.007)).g*.55+texture(uNoise,p*.083-t*vec2(.013,.017)).g*.3+texture(uNoise,p*.21+t*vec2(-.02,.024)).b*.15; }
void main(){
  vec2 uv=(vP.xz/uTer.x+.5)*(uTer.y-1.)/uTer.y+.5/uTer.y; float hh=(texture(uTB,uv).b-.5)*8.; vec2 e=abs(vP.xz)-uTer.x*.5; hh=mix(hh,-4.,smoothstep(-6.,0.,max(e.x,e.y))); float dep=vP.y-hh; if(dep<-.05) discard;
  float far=length(vP-uCam.xyz),k=.16,h0=w(vP.xz); vec3 N=normalize(vec3((h0-w(vP.xz+vec2(k,0)))*2.2,1.*(1.+far*.05),(h0-w(vP.xz+vec2(0,k)))*2.2)),V=normalize(uCam.xyz-vP);
  float fr=.025+.975*pow(1.-max(dot(N,V),0.),5.),sh=shadow(vP,vec3(0,1,0))*cloudShade(vP); vec3 R=reflect(-V,N); R.y=abs(R.y);
  vec3 body=mix(vec3(.010,.105,.16),vec3(.11,.45,.40),exp(-dep*vec3(1.15,.62,.80)*1.05)); vec3 lit=uSunC.rgb*sh*max(uSunD.y,0.)*.34+ambient(vec3(0,1,0))*.85; vec3 c=body*lit; c=mix(c,skyCol(R),fr);
  vec3 H=normalize(V+uSunD.xyz); c+=uSunC.rgb*sh*pow(max(dot(N,H),0.),420.)*3.2; float fo=texture(uNoise,vP.xz*.16+uCam.w*.012).g*.6+texture(uNoise,vP.xz*.45-uCam.w*.02).b*.4,edge=dep+sin(uCam.w*.9+vP.x*.25+vP.z*.2)*.07,foam=smoothstep(.34,.04,edge)*smoothstep(.40,.58,fo+(.2-edge)*.7); c=mix(c,vec3(.88,.95,.93)*lit*1.1,foam*.85);
  o=vec4(fog(c,vP),1.)*clamp(smoothstep(0.,.12,dep)*mix(.42,1.,1.-exp(-dep*1.35))+fr*.5+foam*.6,0.,1.); }`];
// อนุภาค · แบบ 4 = ก้อนเมฆหรือควันนุ่ม คิดแสงเหมือนทรงกลม (สีไม่คูณความทึบมาก่อน)
export const part = [HEAD + `layout(location=0) in vec4 iP; layout(location=1) in vec4 iC; layout(location=2) in vec2 iR; uniform vec3 uR,uU; out vec2 vQ,vL; out vec4 vC; out float vK,vS; out vec3 vP; flat out vec3 vSun; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vQ=q; vC=iC; vK=iR.y; vS=iR.x; float c=cos(iR.x),s=sin(iR.x); q=mat2(c,s,-s,c)*q; vL=q; vec3 p=iP.xyz+(uR*q.x+uU*q.y)*iP.w; vP=p; vSun=vec3(dot(uSunD.xyz,uR),dot(uSunD.xyz,uU),dot(uSunD.xyz,cross(uR,uU))); gl_Position=uVP*vec4(p,1.); }`,
HEAD + LIGHT + `in vec2 vQ,vL; in vec4 vC; in float vK,vS; in vec3 vP; flat in vec3 vSun; out vec4 o; void main(){ float r=length(vQ),a;
  if(vK>3.5){ if(r>1.) discard; float n=texture(uNoise,vQ*.11+vec2(vS*.37,vS*.71)).r*.65+texture(uNoise,vQ*.27+vS).g*.35; a=smoothstep(.0,.62,1.-r+(n-.5)*1.25)*smoothstep(1.,.62,r); if(a*vC.a<.004) discard; vec3 N=normalize(vec3(vL*.95+(n-.5)*.5,sqrt(max(.05,1.-r*r)))); float l=dot(N,vSun)*.5+.5,b=pow(max(dot(normalize(vP-uCam.xyz),uSunD.xyz),0.),5.)*(1.-a*.6); vec3 c=vC.rgb*(uSunC.rgb*(.06+.20*l*l)+mix(uHor.rgb,uZen.rgb,.35+.25*N.y)*(.50+.14*N.y))+uGlow.rgb*b*.7; o=vec4(fog(c,vP),1.)*a*vC.a; return; }
  if(vK<.5) a=pow(max(1.-r,0.),2.2); else if(vK<1.5) a=smoothstep(1.,.2,r+texture(uNoise,vQ*.13+vC.rg).g*.6-.3); else if(vK>2.5) a=smoothstep(1.,.8,abs(vQ.x)*2.6/(1.02-vQ.y*vQ.y)); else a=max(0.,1.-abs(vQ.x)*(1.+abs(vQ.y)*7.))*pow(max(1.-r,0.),.8)+max(0.,1.-abs(vQ.y)*(1.+abs(vQ.x)*7.))*pow(max(1.-r,0.),.8); o=vec4(vC.rgb*a,vC.a*a); }`];
// เส้นฝนรอบกล้อง: ตำแหน่งวนในกล่อง เส้นเอียงตามความเร็วของกล้อง · uV = ความเร็วกล้อง, ความหนา
export const rain = [HEAD + `uniform vec4 uV; out vec2 vQ; out float vA; float h1(float n){ return fract(sin(n*12.9898)*43758.5453); }
void main(){ float i=float(gl_InstanceID)+1.; vec3 r=vec3(h1(i),h1(i+.37),h1(i+.73)),B=vec3(20.,13.,20.),v=vec3(1.1*uMisc.z,-10.-4.*r.y,.7*uMisc.z); vec3 p=(fract(r+(v*uCam.w-uCam.xyz)/B)-.5)*B+uCam.xyz; vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vec3 d=(v-uV.xyz)*.017,e=p-uCam.xyz; float l=length(e); vec3 s=normalize(cross(d,e)+1e-5)*(.0025+l*.0011); vQ=q; vA=smoothstep(.7,2.2,l)*smoothstep(10.,6.5,l)*uV.w; gl_Position=uVP*vec4(p+d*q.y+s*q.x,1.); }`,
HEAD + `in vec2 vQ; in float vA; out vec4 o; void main(){ float a=(1.-vQ.x*vQ.x)*(1.-vQ.y*vQ.y)*vA; o=vec4((uHor.rgb*.75+uZen.rgb*.35)*a,a*.35); }`];
export const trail = [HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec4 aC; out vec4 vC; void main(){ vC=aC; gl_Position=uVP*vec4(aP,1.); }`, HEAD + `in vec4 vC; out vec4 o; void main(){ o=vC.r<0.?vec4(0.,0.,0.,vC.a):vC.a>=2.?vec4(vC.rgb,1.)*(vC.a-2.):vec4(vC.rgb*vC.a,vC.a*.15); }`];
export const mask = [HEAD + VMODEL + `void main(){ mat4 M=model(); gl_Position=uVP*vec4(swayed((M*vec4(aP,1.)).xyz,M[3].xyz),1.); }`, HEAD + `out vec4 o; void main(){ o=vec4(1.); }`];

const F = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; `;
// เงาตามซอกมุมแบบ GTAO: หาเส้นขอบฟ้าสองข้างในแต่ละแนวตัด แล้วคิดแสงที่ลอดเข้ามาได้จริง
// สูตรจาก XeGTAO (Intel) MIT License · Copyright (C) 2016-2021 Intel Corporation · https://github.com/GameTechDev/XeGTAO
export const ssao = [FSQ, F + `uniform sampler2D uD; uniform mat4 uIP; uniform vec4 uS;
vec3 vp(vec2 u){ vec2 z=vec2(textureSize(uD,0)); u=(floor(u*z)+.5)/z; vec3 n=vec3(u,textureLod(uD,u,0.).r)*2.-1.; return vec3(n.x*uIP[0][0],n.y*uIP[1][1],-1.)/(uIP[2][3]*n.z+uIP[3][3]); }
void main(){ float z=textureLod(uD,vUV,0.).r; if(z>.99999){ o=vec4(1.); return; } vec2 t=uS.xy,q0=vUV+t*.25; vec3 P=vp(q0),a=vp(q0+vec2(t.x,0))-P,b=P-vp(q0-vec2(t.x,0)),c=vp(q0+vec2(0,t.y))-P,d=P-vp(q0-vec2(0,t.y)); vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
  float fd=smoothstep(60.,30.,-P.z); if(fd<=0.){ o=vec4(1.); return; }
  const float R=1.,FR=.615*R,PI=3.14159265; P*=.9992; vec3 V=normalize(-P); float pr=min(R*uS.z/-P.z,.16),mn=1.3*t.x/pr,ns=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),nt=fract(ns*7.13+.37),vis=0.;
  for(int s=0;s<2;s++){ float ph=(float(s)+ns)*.5*PI; vec3 D=vec3(cos(ph),sin(ph),0.); vec2 om=vec2(D.x,D.y*uS.w)*pr; vec3 od=D-dot(D,V)*V,ax=normalize(cross(od,V)),pn=N-ax*dot(N,ax); float pl=max(length(pn),1e-4),cn=clamp(dot(pn,V)/pl,0.,1.),n=sign(dot(od,pn))*acos(cn),l0=cos(n+PI*.5),l1=cos(n-PI*.5),h0=l0,h1=l1;
    for(int i=0;i<3;i++){ float u=(float(i)+fract(nt+float(s+i*3)*.618034))/3.; vec2 of=om*(u*u+mn); vec3 A=vp(q0+of)-P,B=vp(q0-of)-P; float la=max(length(A),1e-4),lb=max(length(B),1e-4); h0=max(h0,mix(l0,dot(A/la,V),clamp((R-la)/FR,0.,1.))); h1=max(h1,mix(l1,dot(B/lb,V),clamp((R-lb)/FR,0.,1.))); }
    float a0=-acos(clamp(h1,-1.,1.)),a1=acos(clamp(h0,-1.,1.)); vis+=mix(pl,1.,.05)*((cn+2.*a0*sin(n)-cos(2.*a0-n))+(cn+2.*a1*sin(n)-cos(2.*a1-n)))*.25; }
  o=vec4(mix(1.,pow(clamp(vis*.5,.03,1.),1.6),fd)); }`];
export const blur4 = [FSQ, F + `uniform sampler2D uT,uD; uniform vec2 uS; void main(){ float d=textureLod(uD,vUV,0.).r,s=0.,w=0.; float ld=1./(1.0001-d); for(int x=-2;x<2;x++) for(int y=-2;y<2;y++){ vec2 q=vUV+(vec2(x,y)+.5)*uS; float e=1./(1.0001-textureLod(uD,q,0.).r),k=1./(.05+abs(e-ld)/ld*30.); s+=textureLod(uT,q,0.).r*k; w+=k; } o=vec4(s/w); }`];
// ผสมสีชุด: แผนที่โซน (R = โซนหลัก*8+โซนรอง, G = สัดส่วน) + ผิว + รอยละเอียด · ช่อง A: 0 เรืองแสง, .5 ปกติ, 1 โลหะ
export const suit = [FSQ, F + `uniform sampler2D uMap,uNM,uMR; uniform vec3 uCol[7]; uniform float uOwn; uniform int uK;
vec4 zone(int z,vec3 sk,float d){ if(z>=6) return vec4(uOwn>.5?uCol[6]*pow(d,1.6):sk,.5); return vec4(uCol[z]*(z==4?1.:pow(d,1.4)),z==4?0.:z==2?.85:.5); }
void main(){ vec3 sk=pow(texture(uNM,vUV).rgb,vec3(2.2)); float d=texture(uMR,vUV).r*2.008; vec4 s=vec4(0.); ivec2 b=ivec2(gl_FragCoord.xy)*uK; int n=min(uK,2),st=max(uK/2,1);
  for(int y=0;y<n;y++) for(int x=0;x<n;x++){ vec4 q=texelFetch(uMap,b+ivec2(x,y)*st,0); int v=int(q.r*255.+.5); s+=mix(zone(v&7,sk,d),zone(v>>3,sk,d),q.g); } s/=float(n*n); o=vec4(pow(clamp(s.rgb,0.,1.),vec3(1./2.2)),s.a); }`];
export const down = [FSQ, F + `uniform sampler2D uT; uniform vec3 uS; vec3 tap(vec2 d){ vec4 c=texture(uT,vUV+uS.xy*d); return uS.z>0.?c.rgb*clamp(c.a,0.,1.):c.rgb; } // alpha = ยอมให้ฟุ้งแค่ไหน (ตัวละครอนิเมะ = 0)
void main(){ vec3 c=(tap(vec2(-1,-1))+tap(vec2(1,-1))+tap(vec2(-1,1))+tap(vec2(1,1)))*.25; if(uS.z>0.){ c=min(c,vec3(24.)); float l=max(c.r,max(c.g,c.b)); c*=max(l-uS.z,0.)/(l+.001); } o=vec4(c,1.); }`];
export const up = [FSQ, F + `uniform sampler2D uT; uniform vec3 uS; void main(){ vec2 s=uS.xy; vec3 c=texture(uT,vUV).rgb*4.; c+=(texture(uT,vUV+vec2(s.x,0)).rgb+texture(uT,vUV-vec2(s.x,0)).rgb+texture(uT,vUV+vec2(0,s.y)).rgb+texture(uT,vUV-vec2(0,s.y)).rgb)*2.; c+=texture(uT,vUV+s).rgb+texture(uT,vUV-s).rgb+texture(uT,vUV+vec2(s.x,-s.y)).rgb+texture(uT,vUV+vec2(-s.x,s.y)).rgb; o=vec4(c/16.*uS.z,1.); }`];
export const comp = [FSQ, F + `uniform sampler2D uT,uB,uA,uD,uVol; uniform float uVk; uniform vec4 uP; uniform vec4 uRay,uLens; uniform vec3 uRC;
vec3 aces(vec3 x){ return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.); }
#ifdef BODYCAM
// กล้องติดตัว: ภาพโค้ง ขอบมืด สีเหลื่อม เม็ดรบกวน · uBody = จอความร้อน, บาดเจ็บ, สัญญาณรวน, เร่งแสง
uniform vec4 uBody; vec2 rUV,bUV; float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void lens(){ rUV=vUV; vec2 q=vUV*2.-1.; if(uBody.z>0.){ float l=floor(vUV.y*60.),t=floor(uLens.z*18.); q.x+=(h2(vec2(l,t))-.5)*step(1.-uBody.z*.5,h2(vec2(floor(vUV.y*9.),t+3.)))*uBody.z*.5; } bUV=.5+.5*q*(.82+.11*dot(q*vec2(1.,.8),q*vec2(1.,.8))); }
vec3 heat(float t){ t=clamp(t,0.,1.); return clamp(vec3(smoothstep(.12,.55,t),smoothstep(.42,.92,t),smoothstep(0.,.24,t)*.55-smoothstep(.36,.6,t)*.5+smoothstep(.82,1.,t)*.95),0.,1.); }
#define vUV bUV
#endif
#ifdef DOF
#ifdef SOFT
#define DOFN 16
#else
#define DOFN 8
#endif
// ฉากหลังเบลอ · uDof = ระยะที่ชัด, แรง, near, far
uniform vec4 uDof; float dz(vec2 p){ float d=textureLod(uD,p,0.).r*2.-1.; return 2.*uDof.z*uDof.w/(uDof.w+uDof.z-d*(uDof.w-uDof.z)); }
float coc(float z){ float f=uDof.x; return z>f?clamp((z-f*1.25)/(z+f*1.5),0.,1.):clamp((f*.55-z)/f,0.,1.)*.8; }
vec3 dof(vec3 c,vec2 p){ float z=dz(p),k=coc(z)*uDof.y; if(k<.04) return c; vec2 a=vec2(1./uLens.w,1.)*.016*k; float w=1.,t=6.2832*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); c=min(c,vec3(6.));
  for(int i=0;i<DOFN;i++){ float r=sqrt((float(i)+.5)/float(DOFN)),q=float(i)*2.39996+t*.35; vec2 u=p+vec2(cos(q),sin(q))*a*r; float y=dz(u),m=y<z-.4?smoothstep(r*.5,r,coc(y)*uDof.y/k):1.; vec3 s=min(texture(uT,u).rgb,vec3(6.)); m*=1.+.35*dot(s,vec3(.33)); c+=s*m; w+=m; } return c/w; }
#endif
#ifdef TONE
// โทนสี: สีเงา สีสว่าง (อิ่มสี, คอนทราสต์, ยกดำ)
uniform vec3 uTn0,uTn1,uTn2; vec3 tone(vec3 c){ float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uTn2.x); c*=mix(uTn0,uTn1,smoothstep(.08,.8,l)); c=mix(c,c*c*(3.-2.*c),uTn2.y); return uTn2.z+c*(1.-uTn2.z); }
#endif
#ifdef INK
// คลื่นบิดอากาศ และเฟรมปะทะแบบหมึก · uInk = แบบ, ความหนาแน่น, จุดชนบนจอ · uInkZ = เลขสุ่ม, ระยะจุดชน, near, far
uniform sampler2D uMk; uniform vec4 uInk,uInkZ,uWave[3]; uniform vec3 uWaveZ; float ih(float n){ return fract(sin(n*12.9898+uInkZ.x)*43758.5453); }
float iz(vec2 p){ float d=textureLod(uD,p,0.).r*2.-1.; return 2.*uInkZ.z*uInkZ.w/(uInkZ.w+uInkZ.z-d*(uInkZ.w-uInkZ.z)); }
float im(vec2 p){ return texture(uMk,p).r; }
vec3 ink(vec3 c){
  vec2 px=1./vec2(textureSize(uD,0)),as=vec2(1./uLens.w,1.),d=(vUV-uInk.zw)/as; float r=length(d),a=atan(d.y,d.x)/6.28318+.5,z=iz(vUV),L=dot(c,vec3(.3,.59,.11));
  // uMk = เงาตัวละครจริง · halo = ช่องว่างรอบตัว · rim = เส้นขอบหนา
  float m=step(.5,im(vUV)),halo=0.,rim=0.; for(int i=0;i<12;i++){ float t=float(i)*.5236; vec2 o=vec2(cos(t),sin(t))*as; halo=max(halo,im(vUV+o*.03)); rim=max(rim,abs(im(vUV+o*.0042)-m)); }
  float e=0.; for(int i=0;i<4;i++){ vec2 o=i<2?vec2(float(i)*2.-1.,0.):vec2(0.,float(i)*2.-5.); e=max(e,abs(iz(vUV+o*px*1.3)-z)/z); } e=step(mix(.09,.03,m),e)*max(m,step(abs(z-uInkZ.y),4.)*step(r,.55));
  float g=0.; if(m>.5){ vec3 k=vec3(.3,.59,.11); g=abs(dot(texture(uT,vUV+vec2(px.x*1.5,0.)).rgb-texture(uT,vUV-vec2(px.x*1.5,0.)).rgb,k))+abs(dot(texture(uT,vUV+vec2(0.,px.y*1.5)).rgb-texture(uT,vUV-vec2(0.,px.y*1.5)).rgb,k)); }
  float hat=step(.5,fract((vUV.x*uLens.w+vUV.y)*95.)),k=max(e,m*max(step(.2,g),max(step(L,.2),step(L,.34)*hat)));
  float l=0.; for(int i=0;i<3;i++){ float N=70.+float(i)*53.,q=a*N,f=floor(q),v=ih(f+float(i)*91.),t=mix(1.05,.2,uInk.y)+.5*ih(f*1.7+7.),w2=clamp((r-t*.62)*1.5,0.,.48)*step(1.-uInk.y*.75,v); l=max(l,step(abs(fract(q)-.5),w2)*step(.02,w2)); }
  k=max(k,l*(1.-m)*(1.-step(.5,halo))); k=max(k,step(.5,rim)); float b=(.03+.05*uInk.y*ih(floor(a*26.)))*(1.-m); k*=step(b,r); float v=1.-k; if(uInk.x>1.5) v=m>.5&&rim<.5?v:1.-v; return mix(vec3(.03),vec3(.97),v); }
#endif
void main(){
#ifdef BODYCAM
  lens(); if(uBody.x>.5){ vec2 a=(rUV-.5)*vec2(uLens.w,1.),h=min(vec2(.56,.37),vec2(uLens.w*.46)),e=abs(a)-h; float b=max(e.x,e.y),t=floor(uLens.z*14.); vec3 k=vec3(.004); if(b<0.){ vec2 px=vec2(240.*uLens.w/1.78,135.),g=(floor(rUV*px)+.5)/px; float v=texture(uT,.5+(g-.5)*.9).r; v+=(h2(g*px+t)-.5)*.05; k=heat(v)*(.86+.14*step(.5,fract(rUV.y*px.y)))*(1.-.35*dot(a/h,a/h)*.5); } else if(b<.05) k=vec3(.03,.032,.034)*(1.+.9*smoothstep(.012,.0,b)); k+=(h2(gl_FragCoord.xy+t)-.5)*.02; o=vec4(k,dot(k,vec3(.3,.59,.11))); return; }
#endif
  vec2 U=vUV; float edge=0.;
  // หยดน้ำบนกระจก: หักเหภาพข้างหลัง · uLens = เบลอตามความเร็ว, หยดน้ำ, เวลา, สัดส่วนจอ
  if(uLens.y>0.){ vec2 g=vUV*vec2(uLens.w,1.)*5.; for(int k=0;k<3;k++){ vec2 i=floor(g); vec3 h=fract(sin(vec3(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3)),dot(i,vec2(419.2,371.9)))+float(k)*17.)*43758.5453); float t=fract(h.z*9.+uLens.z*(.1+.16*h.x)),r=(.07+.17*h.x)*(1.-t*.5); vec2 d=fract(g)-.5-(h.xy-.5)*.5; d.y*=.85; float m=smoothstep(r,r*.55,length(d))*step(1.-uLens.y*.42,h.z)*smoothstep(1.,.75,t)*smoothstep(.0,.05,t); U-=d*m*.55/(3.+float(k)*2.); edge=max(edge,m*smoothstep(r*.45,r,length(d))); g=g*1.7+vec2(3.7,9.1); } }
#ifdef INK
  float wv=0.; float zz=iz(vUV); for(int i=0;i<3;i++) if(uWave[i].w>0.&&zz>uWaveZ[i]+.45){ vec2 d=(vUV-uWave[i].xy)*vec2(uLens.w,1.); float l=length(d),t=(l-uWave[i].z)/(.03+uWave[i].z*.16),g=exp(-t*t)*uWave[i].w; vec2 u2=U-d/max(l,.001)*vec2(1./uLens.w,1.)*g*.05; if(iz(u2)>uWaveZ[i]+.45) U=u2; wv+=g*step(0.,-t)*.5+g*.25; }
#endif
  vec3 c=texture(uT,U).rgb;
#ifdef DOF
  c=dof(c,U);
#endif
#ifdef INK
  c+=wv*vec3(.10,.11,.13);
#endif
#ifdef BODYCAM
  { vec2 q=(U-.5)*dot(U-.5,U-.5)*.022*(1.+uBody.z*4.); c=vec3(texture(uT,U+q).r,c.g,texture(uT,U-q).b); }
#endif
  if(uLens.x>0.&&textureLod(uD,vUV,0.).r>.031){ vec2 q=vUV-vec2(.5,.56),d=q*uLens.x*smoothstep(.1,.6,length(q)); float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),w=1.; for(int i=1;i<8;i++){ vec2 p=U-d*(float(i)-j)/7.; float k=step(.031,textureLod(uD,p,0.).r); c+=texture(uT,p).rgb*k; w+=k; } c/=w; } c*=1.-edge*.28;
  c*=mix(1.,texture(uA,vUV).r,uP.x*(1.-.45*smoothstep(.5,2.2,dot(c,vec3(.33))*uP.z))); if(uVk>0.) c+=texture(uVol,vUV).rgb*uVk; c+=texture(uB,vUV).rgb*uP.y;
  if(uRay.z>0.){ vec2 d=(uRay.xy-vUV)/14.; float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),s=0.; vec2 q=vUV+d*j; for(int i=0;i<14;i++){ s+=step(.99999,textureLod(uD,q,0.).r)*(1.-float(i)/18.); q+=d; } float a=length((uRay.xy-vUV)*vec2(uRay.w,1.)); c+=uRC*s/14.*uRay.z*exp(-a*2.6); }
  c*=uP.z; c=aces(c*.92); c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.1); c=mix(c,c*c*(3.-2.*c),.22); vec2 v=vUV-.5; c*=1.-dot(v,v)*uP.w;
#ifdef TONE
  c=clamp(tone(clamp(c,0.,1.)),0.,1.);
#endif
#ifdef BODYCAM
  { vec2 w=rUV-.5; float y=dot(c,vec3(.3,.59,.11)),t=floor(uLens.z*24.); c=mix(vec3(y),c,.8)*vec3(.97,1.02,.98); float n=h2(gl_FragCoord.xy*.5+t*7.3)+h2(floor(gl_FragCoord.xy*.5)+t*3.1)-1.; c+=n*(.016+.05*uBody.w)*(1.-.6*y); c*=smoothstep(.86,.36,length(w*vec2(1.,.92))); c=mix(c,vec3(y*.5+.10,.0,.0),uBody.y*smoothstep(.12,.62,length(w))*.85); c=mix(c,vec3(h2(floor(gl_FragCoord.xy*.5)+t)),clamp(uBody.z*2.-1.4,0.,.6)); }
#endif
#ifdef INK
  if(uInk.x>.5) c=ink(c);
#endif
  o=vec4(c,dot(c,vec3(.3,.59,.11))); }`];
// ภาพพิกเซล: เรนเดอร์ที่ความละเอียดต่ำ แล้วขยายเป็นจำนวนเต็มเท่าพร้อมเส้นขอบ 1 พิกเซลและสีเป็นขั้น
// uS = เท่าที่ขยาย, เลื่อนเศษพิกเซล x y, 1 = ตกแต่ง (0 = ภาพเรียบสำหรับส่งออก) · uZ = ระยะลึกทั้งหมดเป็นเมตร
export const pix = [FSQ, F + `uniform sampler2D uT,uD; uniform vec4 uS; uniform float uZ;
float dz(ivec2 p,ivec2 m){ return texelFetch(uD,clamp(p,ivec2(0),m),0).r*uZ; }
void main(){ ivec2 m=textureSize(uT,0)-1,p=clamp(ivec2(floor((gl_FragCoord.xy+uS.yz)/uS.x)),ivec2(0),m); vec3 c=texelFetch(uT,p,0).rgb; if(uS.w>0.){
  float d=dz(p,m),l=dz(p-ivec2(1,0),m),r=dz(p+ivec2(1,0),m),b=dz(p-ivec2(0,1),m),t=dz(p+ivec2(0,1),m);
  float e=max(max(l-d-abs(d-r),r-d-abs(d-l)),max(b-d-abs(d-t),t-d-abs(d-b)));
  float y=dot(c,vec3(.3,.59,.11)); c=clamp(mix(vec3(y),c,1.14),0.,1.); y=max(dot(c,vec3(.3,.59,.11)),.004);
  float by=(float((p.x&1)*2+(p.y&1)*3-((p.x&1)*(p.y&1))*4)+.5)/4.-.5,q=(floor(y*11.+.5+by*.34)+.12)/11.; c=clamp(c*q/y,0.,1.); c=mix(c,c*vec3(.9,.94,1.14),smoothstep(.4,.05,q)*.7);
  if(e>.3) c=mix(c*.34,vec3(.141,.114,.133),.45); c=floor(c*31.+.5)/31.; }
  o=vec4(c,1.); }`];
export const fxaa = [FSQ, F + `uniform sampler2D uT,uM; uniform vec4 uS; void main(){ vec2 s=uS.xy; vec4 m=texture(uT,vUV); if(uS.z>0.){ float a=textureLod(uT,vUV+vec2(-1,-1)*s,0.).a,b=textureLod(uT,vUV+vec2(1,-1)*s,0.).a,c=textureLod(uT,vUV+vec2(-1,1)*s,0.).a,d=textureLod(uT,vUV+s,0.).a,mn=min(m.a,min(min(a,b),min(c,d))),mx=max(m.a,max(max(a,b),max(c,d))); if(mx-mn>max(.03,mx*.09)){ vec2 r=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); float k=max((a+b+c+d)*.03,.0078); r=clamp(r/(min(abs(r.x),abs(r.y))+k),-8.,8.)*s; vec4 p=.5*(texture(uT,vUV+r*(1./3.-.5))+texture(uT,vUV+r*(2./3.-.5))),q=p*.5+.25*(texture(uT,vUV-r*.5)+texture(uT,vUV+r*.5)); m=(q.a<mn||q.a>mx)?p:q; } }
  vec3 c=m.rgb; if(uS.w>0.){ float i=texture(uM,vUV).r,e=0.; for(int k=0;k<12;k++){ float a=float(k)*.5236; e=max(e,texture(uM,vUV+vec2(cos(a),sin(a))*s*2.2).r); } c=mix(c,vec3(1.,.74,.18),clamp(e-i,0.,1.)); c+=vec3(.05,.035,0.)*i; } c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)/255.; o=vec4(c,1.); }`];

// แสงในอากาศ ครึ่งความละเอียด: ลำแสงดวงอาทิตย์ที่ถูกเงาบังจริง + ละอองแสงรอบโคม (คิดจากสูตรตรง ไม่ต้องเดินเก็บทีละก้าว)
export const vol = [FSQ, HEAD + LIGHT + `in vec2 vUV; out vec4 o; uniform sampler2D uD; uniform mat4 uIVP; uniform vec4 uVp;
void main(){
  vec4 q=uIVP*vec4(vec3(vUV,textureLod(uD,vUV,0.).r)*2.-1.,1.); vec3 r=q.xyz/q.w-uCam.xyz; float far=length(r); r/=far; float L=min(far,45.),n=uVp.y,s=0.,j=ign();
#ifdef TORCH
  L=min(L,16.); float tb=0.; for(int i=0;i<32;i++){ if(float(i)>=n) break; float d=(float(i)+j)/n*L; vec3 P=uCam.xyz+r*d,tl; float k=cone(P,tl); if(k<.001) continue; vec4 h=uShad[0]*vec4(P,1.); vec3 w=h.xyz/h.w*.5+.5; float du=texture(uNoise,P.xz*.21+vec2(P.y*.3,uCam.w*.02)).r; tb+=k*texture(uSM,vec4(w.xy,0.,w.z))*(.35+1.3*du*du); }
  vec3 c=uSunC.rgb*tb/max(n,1.)*L*.0030,g2=vec3(0.);
#else
  for(int i=0;i<32;i++){ if(float(i)>=n) break; float u=(float(i)+j)/n,d=u*u*L; vec3 P=uCam.xyz+r*d; int c=d<uCas.x?0:d<uCas.y?1:2; vec3 k=(uShad[c]*vec4(P,1.)).xyz*.5+.5; s+=texture(uSM,vec4(k.xy,float(c),k.z-.001))*u*2.*exp(-max(P.y,0.)*.09); }
  float m=dot(r,uSunD.xyz),g=.7,ph=(1.-g*g)/(12.566*pow(1.+g*g-2.*g*m,1.5)); s/=max(n,1.); vec3 c=uSunC.rgb*s*s*L*ph*uVp.x,g2=vec3(0.);
#endif
  for(int i=0;i<${MAXL};i++){ if(i>=int(uMisc.x)) break; vec3 l=uLP[i].xyz-uCam.xyz; float b=dot(l,r),R=uLP[i].w,h2=dot(l,l)-b*b,w=1.-h2/(R*R); if(w<=0.) continue; float h=sqrt(h2+.12); g2+=uLC[i].rgb*w*w*w*(atan((far-b)/h)+atan(b/h))/h*uVp.z; } c+=g2/(1.+dot(g2,vec3(.33))*1.6);
  o=vec4(min(c,vec3(8.)),1.); }`];
export const blurc = [FSQ, F + `uniform sampler2D uT,uD; uniform vec2 uS; void main(){ float d=1./(1.0001-textureLod(uD,vUV,0.).r),w=0.; vec3 s=vec3(0.); for(int x=-2;x<2;x++) for(int y=-2;y<2;y++){ vec2 q=vUV+(vec2(x,y)+.5)*uS; float e=1./(1.0001-textureLod(uD,q,0.).r),k=1./(.05+abs(e-d)/d*12.); s+=textureLod(uT,q,0.).rgb*k; w+=k; } o=vec4(s/w,1.); }`];

// ขยายภาพให้คม (FSR 1): EASU ขยายตามแนวขอบ แล้ว RCAS เร่งความคมเท่าที่สีไม่ล้น
// ย้ายจาก FidelityFX-FSR ของ AMD · MIT License · Copyright (c) 2021 Advanced Micro Devices, Inc. · https://github.com/GPUOpen-Effects/FidelityFX-FSR
export const easu = [FSQ, F + `uniform sampler2D uT; uniform vec4 uS;
void tap(inout vec3 aC,inout float aW,vec2 of,vec2 dir,vec2 len,float lob,float clp,vec3 c){ vec2 v=vec2(dot(of,dir),dot(of,vec2(-dir.y,dir.x)))*len; float d2=min(dot(v,v),clp),b=.4*d2-1.,a=lob*d2-1.; b*=b; a*=a; float w=(1.5625*b-.5625)*a; aC+=c*w; aW+=w; }
void grad(inout vec2 dir,inout float len,float w,float A,float B,float C,float D,float E){ float x=D-B,y=E-A,lx=clamp(abs(x)/max(max(abs(D-C),abs(C-B)),1e-5),0.,1.),ly=clamp(abs(y)/max(max(abs(E-C),abs(C-A)),1e-5),0.,1.); dir+=vec2(x,y)*w; len+=(lx*lx+ly*ly)*w; }
void main(){ vec2 pp=gl_FragCoord.xy*uS.xy-.5,fp=floor(pp); pp-=fp; ivec2 f0=ivec2(fp),mx=textureSize(uT,0)-1;
#define T(x,y) texelFetch(uT,clamp(f0+ivec2(x,y),ivec2(0),mx),0).rgb
#define L(c) (c.b*.5+c.r*.5+c.g)
  vec3 f=T(0,0),g=T(1,0),j=T(0,1),k=T(1,1); float fL=L(f),gL=L(g),jL=L(j),kL=L(k);
  // พื้นเรียบไม่มีขอบให้ตาม ใช้ค่าเฉลี่ยธรรมดา ประหยัดการ์ดจอในตัว
  if(max(max(fL,gL),max(jL,kL))-min(min(fL,gL),min(jL,kL))<.07){ o=vec4(mix(mix(f,g,pp.x),mix(j,k,pp.x),pp.y),1.); return; }
  vec3 b=T(0,-1),c=T(1,-1),e=T(-1,0),h=T(2,0),i=T(-1,1),l=T(2,1),n=T(0,2),q=T(1,2); float bL=L(b),cL=L(c),eL=L(e),hL=L(h),iL=L(i),lL=L(l),nL=L(n),qL=L(q);
  vec2 dir=vec2(0.); float len=0.; grad(dir,len,(1.-pp.x)*(1.-pp.y),bL,eL,fL,gL,jL); grad(dir,len,pp.x*(1.-pp.y),cL,fL,gL,hL,kL); grad(dir,len,(1.-pp.x)*pp.y,fL,iL,jL,kL,nL); grad(dir,len,pp.x*pp.y,gL,jL,kL,lL,qL);
  float r=dot(dir,dir); if(r<1./32768.) dir=vec2(1.,0.); else dir*=inversesqrt(r); len=len*.5; len*=len; float st=1./max(abs(dir.x),abs(dir.y)); vec2 l2=vec2(1.+(st-1.)*len,1.-.5*len); float lob=.5-.29*len,clp=1./lob; vec3 lo=min(min(f,g),min(j,k)),hi=max(max(f,g),max(j,k)),aC=vec3(0.); float aW=0.;
#define K(x,y,s) tap(aC,aW,vec2(x,y)-pp,dir,l2,lob,clp,s);
  K(0.,-1.,b) K(1.,-1.,c) K(-1.,1.,i) K(0.,1.,j) K(0.,0.,f) K(-1.,0.,e) K(1.,1.,k) K(2.,1.,l) K(2.,0.,h) K(1.,0.,g) K(1.,2.,q) K(0.,2.,n)
  o=vec4(min(hi,max(lo,aC/aW)),1.); }`];
export const rcas = [FSQ, F + `uniform sampler2D uT; uniform vec4 uS;
void main(){ ivec2 p=ivec2(gl_FragCoord.xy),mx=textureSize(uT,0)-1;
#define T(x,y) texelFetch(uT,clamp(p+ivec2(x,y),ivec2(0),mx),0).rgb
  vec3 b=T(0,-1),d=T(-1,0),e=T(0,0),f=T(1,0),h=T(0,1),mn=min(min(b,d),min(f,h)),ma=max(max(b,d),max(f,h)),hm=min(mn,e)/max(4.*ma,vec3(1e-4)),hx=(1.-max(ma,e))/min(4.*mn-4.,vec3(-1e-4)),lb=max(-hm,hx); float w=max(-.1875,min(max(lb.r,max(lb.g,lb.b)),0.))*uS.x;
  o=vec4(clamp((w*(b+d+f+h)+e)/(4.*w+1.),0.,1.),1.); }`];
