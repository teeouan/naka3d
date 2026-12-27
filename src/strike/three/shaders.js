// ดัดแปลงจาก Nightglass Afterstrike © 2026 Kevin Ngo (MIT) https://github.com/kevintngo/nightglass-afterstrike · สัญญาเต็มใน web/licenses.txt
export default {
'blade.frag': `#include "shade"
varying vec3 worldP,worldN;
varying vec2 tex;
uniform float phase,alpha,ignite;
void main(){
 if(worldP.y<=.0&&uReflecting>.0)discard;
 vec3 N=normalize(worldN);
 vec3 V=normalize(cameraPosition-worldP);
 if(dot(N,V)<0.)N=-N;
 vec3 R=reflect(-V,N);
 float x=phase>1.5&&phase<2.5?tex.x:1.-tex.x;
 float t=tex.y;
 float aa=clamp(fwidth(x)*.526,.0,.14);
 vec4 scratch=grain(vec2(x*1.21,t*.295));
 float f=t*11.54-uTime*2.46+phase*4.14+x*2.172;
 float spectrum=.5+.5*sin(f+.391*sin(2.7*f));
 vec3 lime=vec3(.887,1.661,.209),grape=vec3(.481,.139,1.166);
 vec3 color=mix(grape,lime,smoothstep(.13,.831,spectrum));
 color+=vec3(.079,.381,.471)*fall(spectrum-.53,.162);
 float g=pow(sat(.5+.5*R.y),4.);
 float stripe=smoothstep(.426,.83,scratch.y);
 vec3 body=mix(vec3(.003,.004,.008),vec3(.036,.041,.068),.597*scratch.y+.297*stripe);
 body+=vec3(.091,.124,.157)*g;
 body+=vec3(.234,.283,.348)*fall(R.y-.148,.089)*(.25+.75*scratch.g);
 body+=vec3(.531,.761,.916)*spot(R,uSun,.311)*2.86;
 body+=vec3(.267,.336,.373)*p5(1.-sat(dot(N,V)));
 float outer=fall(x-.093,.041+aa)*(.047/(.041+aa))+.126*fall(x-.102,.131);
 float steel=(fall(x-.18,.012+aa)+.53*fall(x-.91,.017+aa))*.017/(.014+aa);
 float hair=fall(x-.367,.012+aa)+.284*fall(x-.64,.013+aa);
 float streak=pow(sat(.53+.47*cos(51.*x-2.7*t+phase)),13.);
 float hot=.551+1.291*pow(.5+.5*cos(13.11*t-uTime*6.72+phase),4.);
 body*=.292+.217*streak+.391*scratch.x;
 body*=.219+.657*pow(sat(.5+.5*R.x),3.);
 body*=.611+.372*smoothstep(.5,.869,x);
 body+=.087*vec3(.27,.31,.33)*smoothstep(.562,.891,x);
 body+=.031*color*streak*stripe;
 body+=steel*vec3(.673,.752,.782)*(.26+g+stripe)+hair*.099;
 body+=color*uGain*outer*hot*(2.037+ignite*2.593);
 body+=color*ignite*fall(t-.03,.18)*.461;
 put(body,alpha);
}
`,
'brine.frag': `#include "shade"
varying vec3 localP,worldP,worldN;
varying vec2 tex;
varying vec4 meta;
void main(){
 float age=uFrame-mix(meta.x,meta.y,tex.y);
 if(age<-.5)discard;
 vec2 uv=localP.xz;
 vec4 grain0=grain(uv*.281);
 vec4 grain1=grain(uv*1.623);
 float w=2.*tex.x-1.;
 float front=smoothstep(-.5,.02,age);
 float raise=smoothstep(-1.,3.5,uFrame-mix(meta.z,meta.w,tex.y));
 float d=abs(w+(grain0.r-.5)*.311+(grain1.g-.5)*.275);
 float wet=d/(.058+.327*grain0.b+.113*grain1.a+.283*raise+.114*fall(age,2.));
 float edge=1.-smoothstep(.439,1.241,wet);
 float dotty=smoothstep(.529,.762,.611*grain1.x+.223*grain1.a+.166*grain0.g)*(1.-smoothstep(.23,1.,d));
 float mask=sat(edge+.7*dotty+.29*(1.-smoothstep(.07,.9,d)));
 float streak=grain(vec2(w*1.132+grain1.g*.025,tex.y*.21)).g;
 vec3 c=mix(vec3(.002,.006,.068),vec3(.015,.071,.661),.7*grain0.g+.162*streak);
 c+=vec3(.031,.092,.392)*streak*streak;
 c+=vec3(.47,.613,.992)*spp(smoothstep(.56,.86,grain1.b*.6+.4*grain1.w));
 c+=vec3(.21,.48,.96)*fall(1.-wet,.111)*streak;
 c*=.68+.32*shadow(worldP,vec3(0.,1.,0.));
 put(c,mask*front);
}
`,
'dust.frag': `#include "shade"
varying vec2 tex;
varying vec4 paint;
varying vec3 tags;
varying float alt;
void main(){
 float r2=dot(tex,tex);
 if(r2>1.||paint.a<.0001||alt<-.04)discard;
 float t=tags.z,id=tags.y;
 vec3 c=paint.rgb;
 float alpha=paint.a;
 if(tags.x==1.){
  vec2 q=rot(tex,id*17.+t*.51)+vec2(id);
  float a=grain(q*.224+vec2(t*.036,id)).x;
  float n=grain(q*.521+a*.17).b;
  alpha*=smoothstep(.18,.77,a*.61+n*.41)*pow(1.-r2,1.91);
  c*=.67+n*.53;
 }else if(tags.x==2.){
  float glint=fall(length(tex+vec2(.27,-.38)),.36);
  float rim=smoothstep(.23,.87,r2);
  c*=.19+.31*rim+glint*2.63+.46*smoothstep(.12,.52,tex.y);
  alpha*=(.48+rim*.42+glint*.39)*(1.-smoothstep(.62,1.,r2));
 }else{
  c+=vec3(.65,.41,.19)*max(0.,1.-4.*r2);
  alpha*=(1.-r2)*(1.-.39*t)*(.8+.2*sin(id*131.+t*9.));
  c*=uGain;
 }
 put(c,sat(alpha));
}
`,
'dust.vert': `attribute vec4 origin,startV,style,hue;
attribute vec3 dynamics;
varying vec2 tex;
varying vec4 paint;
varying vec3 tags;
varying float alt;
void main(){
 float age=(uFrame-origin.w)/24.;
 float t=age/startV.w;
 if(t<0.||t>=1.){
  gl_Position=vec4(-2.,-2.,-2.,1.);
  return;
 }
 vec3 v=startV.xyz;
 float g=dynamics.x;
 float d=dynamics.y;
 float T=d<.002?age:(1.-exp(-d*age))/d;
 float y=origin.y+v.y*age-g*.5*age*age;
 float speedY=v.y-g*age;
 if(y<.0&&dynamics.z>.0){
  float speed=sqrt(max(.0,v.y*v.y+2.*g*max(origin.y,0.)));
  float dt=max(0.,age-(v.y+speed)/max(.00001,g));
  speed*=dynamics.z;
  y=speed*dt-.5*g*dt*dt;
  speedY=speed-g*dt;
 }
 vec3 p=vec3(origin.x+v.x*T,y,origin.z+v.z*T);
 vec4 world=modelMatrix*vec4(p,1.);
 alt=p.y;
 vec4 center=viewMatrix*world;
 vec3 vel=(modelViewMatrix*vec4(v.x*exp(-age*d),speedY,v.z*exp(-age*d),0.)).xyz;
 vec2 dir=normalize(vel.xy+vec2(.0001));
 float r=style.x;
 float stretch=min(r*11.,length(vel.xy)*style.y);
 float fade=1.-smoothstep(.49,1.,t);
 float mode=style.z;
 if(mode==1.){
  fade=smoothstep(.0,.121,t)*(1.-smoothstep(.11,1.,t));
  dir=vec2(1.,0.);
  r*=.43+t*.93;
 }else if(mode==2.){
  r*=1.-.38*t;
 }else{
  r*=.65+.35*fade;
 }
 if(mode!=1.&&y<0.)fade=0.;
 center.xy+=position.xy.x*dir*(r*uWorldScale+stretch)+position.y*vec2(-dir.y,dir.x)*r*uWorldScale;
 gl_Position=projectionMatrix*center;
 tex=position.xy;
 paint=vec4(hue.rgb,hue.w*fade);
 tags=vec3(mode,style.w,t);
}
`,
'fin.frag': `#include "shade"
varying vec3 localP,worldP,worldN;
varying vec2 tex;
void main(){
 if(worldP.y<0.&&uReflecting>.5)discard;
 vec3 N=normalize(worldN),V=normalize(cameraPosition-worldP);
 if(dot(N,V)<0.)N=-N;
 float d=sat(tex.y);
 vec2 uv=localP.xz+localP.y*vec2(.731,.428);
 vec4 a=grain(vec2(uv.x*.173,uv.y*.814));
 vec4 g=grain(uv*1.049);
 float edge=p5(1.-sat(dot(N,V)));
 float ndl=dot(N,uSun);
 vec3 R=reflect(-V,N);
 float vein=fall(a.y+.192*g.z-.403,.017)*.228;
 float l=.089+.511*sat(d)+.49*sat(ndl)+.164*edge;
 l*=.64+.34*sat((N.y+N.z)*1.36);
 vec3 dark=vec3(.0003,.004,.061);
 vec3 c=mix(dark,vec3(.009,.118,1.539),l*l);
 c*=.416+.87*a.g;
 c+=vec3(.09,.341,1.07)*(.05+.89*d)*pow(sat(R.y),3.8);
 c+=vec3(.14,.207,.26)*fall(dot(N,normalize(vec3(.8,.5,-.5))),.161)*d;
 c+=vec3(.071,.167,.311)*(vein+.43*smoothstep(.671,.85,g.r)*g.a);
 c+=vec3(.318,.609,1.231)*(.085+.432*edge)*d;
 c+=vec3(.233,.427,.841)*sat(R.y)*.382*(1.-d*.42);
 c+=vec3(.44,.516,1.)*.081*smoothstep(.661,.818,g.b+g.a*.18);
 c+=vec3(1.64,2.59,3.41)*spot(R,uSun,.261);
 c+=vec3(.256,.649,1.)*fall(d-.931,.084)*smoothstep(.12,.79,dot(N,V));
 float line=1.-smoothstep(.006,.047,min(1.-tex.x,tex.x));
 c+=line*vec3(.18,.53,1.03)*(.13+.51*d);
 c*=.561+.439*shadow(worldP,N);
 put(c,1.);
}
`,
'flare.frag': `#include "shade"
varying vec2 tex;
varying vec3 worldP;
uniform vec3 tint;
uniform float strength,rays,spin;
void main(){
 if(worldP.y<-.02&&uReflecting>.5)discard;
 vec2 p=rot(tex,spin);
 float d=length(p);
 float line=.12*fall(p.y,.012)*fall(p.x,.484)+.09*fall(p.x,.017)*fall(p.y,.245);
 float flare=(.02/(.019+254.*d*d)+.039*fall(d,.354)+.293*fall(d,.093))*strength;
 flare+=rays*line*strength;
 put(uGain*(tint*flare+max(0.,flare-1.)*vec3(.178,.185,.183))*(1.-smoothstep(.67,1.,d)),1.);
}
`,
'flare.vert': `varying vec2 tex;
varying vec3 worldP;
void main(){
 vec4 pos=modelMatrix*vec4(0.,0.,0.,1.);
 worldP=pos.xyz;
 vec4 p=viewMatrix*pos;
 p.xy+=position.xy*length(modelMatrix[0].xyz);
 gl_Position=projectionMatrix*p;
 tex=position.xy;
}
`,
'jet.frag': `#include "shade"
varying vec3 worldP;
varying vec2 tex;
varying float turbulence;
uniform float rise,phase,radius,peak,burst;
void main(){
 vec3 N=normalize(cross(dFdx(worldP),dFdy(worldP)));
 vec3 V=normalize(cameraPosition-worldP);
 if(dot(V,N)<0.)N=-N;
 vec3 rp=relativePoint(worldP);
 vec2 uv=rp.xz+vec2(.09,.337)*rp.y;
 vec4 a=grain(uv*.681+vec2(.206,-.55)*(uTime+phase));
 vec4 b=grain(uv*1.637+vec2(.058,.218)*uTime+.126*a.gb);
 float g=.34*a.b+.33*b.y+.33*a.r;
 float dissolve=turbulence*.69+g*.31-.383*burst;
 if(dissolve<.106||rp.y<.0)discard;
 N=normalize(N+vec3(a.xy-.5,b.y-.5)*.49);
 float edge=pow(1.-sat(dot(N,V)),2.);
 float caustic=fall(turbulence-.473,.02)*.43+.84*fall(g-.569,.039);
 vec3 R=reflect(-V,N);
 float gap=pow(sat(.47+.46*R.y),3.);
 vec3 sky=mix(vec3(.083,.019,.027),vec3(.471,.167,.207),turbulence);
 vec3 col=sky*(.41+.72*g)+vec3(.152,.091,.144)*gap;
 col+=vec3(.818,.472,.52)*(edge*(.463+1.171*g)+.221*caustic*caustic);
 col+=vec3(1.75,1.21,1.242)*smoothstep(.629,.791,.59*g+.41*b.w);
 col+=vec3(.914,.611,.541)*(1.14*fall(tex.y,.106)+.44*fall(tex.y-.907,.103))*a.b;
 col+=vec3(2.98,2.338,1.661)*spot(R,uSun,.3);
 col+=vec3(.614,.432,.581)*spot(R,normalize(vec3(-.34,.267,.77)),.35);
 col*=uGain*mix(1.,.263,uReflecting);
 float alpha=sat(.064+.668*edge+.482*caustic+.228*turbulence+.211*gap);
 put(col,alpha*smoothstep(.008,.229,rise));
}
`,
'jet.vert': `uniform float rise,phase,radius,peak,burst;
varying vec3 worldP;
varying vec2 tex;
varying float turbulence;
void main(){
 tex=uv;
 float phi=uv.x*TAU;
 float t=uv.y,age=uTime+phase;
 vec2 side=vec2(cos(phi),sin(phi));
 float q=grain(side*.104+vec2(age*.201,t*.517-age*.391)).x;
 float j=grain(side*.233+vec2(age*.164,t*1.216-age*.873)).b;
 float k=grain(side*.071+vec2(age*.236,t*.363-age*.271)).g;
 turbulence=.39*q+.37*j+.24*k;
 float current=sin(17.*t-age*13.+phase);
 float cap=sqrt(max(.0,1.-spp(smoothstep(.894,1.,t))));
 float flux=.579+.53*q+.199*j+.092*current;
 flux+=.593*exp(-t*12.)+.371*fall(t-.877,.123);
 flux+=.178*sin(4.*phi+phase+age*3.51+t*12.31)+burst*.317*sin(6.*phi+phase+t*7.);
 flux+=.209*fall(q-.773,.162)*sin(13.*phi+t*17.+phase);
 float r=radius*flux*cap*(.612+.389*rise);
 vec2 p=side*r;
 p+=vec2(sin(13.*t-3.5*age),cos(11.26*t+age*3.14))*.048*t;
 p+=vec2(sin(phase*2.1-age),.744)*t*t*burst*.61;
 float y=peak*t*rise-.031;
 y+=(.23*(q-.42)+.264*(k-.51)+.081*(j-.5))*sat(t*4.)*rise;
 vec3 pos=vec3(p.x,y,p.y);
 worldP=(modelMatrix*vec4(pos,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);
}
`,
'lake.frag': `#include "shade"
#include "pond"
uniform highp sampler2D mirrorMap;
uniform mat4 mirrorPV;
varying vec3 worldP,localP,waves;
float ring(vec2 p,float n,float speed,float noise){
 float age=max(0.,n)/24.;
 float radius=speed*age;
 float d=length(p)-radius+noise*(.014+.039*age);
 float glint=fall(d,.014+.032*age)+fall(d,.036+.058*age)*.358+fall(d,.157)*.163;
 return glint*band(.0,.031,.337,1.233,age)*max(.04,1.-.467*age);
}
float foam(vec2 p,float age,float size,float n){
 float d=length(p);
 float dt=max(.0,age)/24.;
 float r=size*(.42+1.61*dt);
 float edge=fall(d-r+n*.179,.076+size*.093+.081*dt);
 return edge*band(.0,.041,.11,1.172,dt);
}
void main(){
 vec3 P=worldP,V=normalize(cameraPosition-P);
 vec2 p=localP.xz;
 float t=uTime;
 vec4 a=grain(p*vec2(.059,.227)+t*vec2(.009,.011));
 vec4 b=grain(p*vec2(.26,.631)+vec2(-.032,.041)*t+.031*a.rb);
 vec4 c=grain(p*vec2(.413,1.781)+vec2(.028,-.079)*t);
 float h=.544*a.r+.32*b.b+.136*c.y;
 vec2 w=vec2(a.b-.48,b.r-.5)+.63*(c.gb-.5)+.53*(b.gb-.5);
 vec3 ripple=disturb(p);
 vec3 N=normalize(vec3(.097*w.x-ripple.x*.543,1.,.193*w.y-ripple.y*.426));
 vec3 R=reflect(-V,N);
 float x=sat(dot(V,N));
 float fres=.094+.906*pow(1.-x,4.6);
 float dusk=1.-smoothstep(-15.27,4.36,localP.z+.731*(h-.5));
 float back=sat(.513+p.x*.030);
 vec3 high=mix(vec3(.146,.113,.211),vec3(.313,.211,.248),back);
 vec3 low=mix(vec3(.005,.004,.013),vec3(.012,.007,.018),back);
 vec3 col=mix(low,high,pow(dusk,1.41));
 col*=.634+.561*h+.526*w.y;
 col+=vec3(.039,.028,.058)*fres*(.511+.74*h);
 col+=vec3(.221,.138,.092)*spot(R,normalize(vec3(.661,.384,-.78)),.31)*(.433+.468*w.y);
 col+=vec3(.251,.147,.087)*spot(R,uSun,.22);
 vec4 proj=mirrorPV*vec4(P.x,0.,P.z,1.);
 vec2 uv=proj.xy/max(.001,proj.w)*.5+.5;
 uv+=N.xz*vec2(.159,.088)+.0081*(c.br-.5);
 vec4 refl=texture2D(mirrorMap,uv);
 float border=smoothstep(.0,.023,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
 float mirror=sat(refl.a)*border*uIntegrated;
 col=col*(1.-.954*mirror)+refl.rgb*border*(.293+.964*fres);
 float turbulence=2.*a.r+.75*b.z+.45*c.g-1.52;
 float sonar=ring(p-first,uFrame-13.,6.22,turbulence)+ring(p-second,uFrame-42.,4.73,turbulence);
 float residue=0.,punch=0.;
 for(int i=0;i<7;i++){
  vec2 d=p-pools[i].xy;
  float age=uFrame-pools[i].z;
  float end=uFrame-pools[i].w;
  float pulse=band(.0,2.284,-pools[i].z+pools[i].w,pools[i].w-pools[i].z+7.,age);
  float base=fall(length(d)-.267-.055*turbulence,.158);
  residue+=pulse*(base*.573+.159*fall(length(d)-.517,.081))*smoothstep(.211,.887,h);
  residue+=foam(d,age,.491,turbulence)+foam(d,end,.782,turbulence);
  punch+=pulse*fall(length(d),.641);
 }
 float shock=foam(p-crash,uFrame-96.,1.977,turbulence);
 shock+=.78*foam(p-crash,uFrame-101.,1.483,turbulence);
 shock+=.41*foam(p-crash,uFrame-115.,1.14,turbulence);
 float froth=(residue+.89*shock)*smoothstep(.441,.793,.311*b.x+.141*c.w+.309*a.g+.237*c.b);
 vec3 glint=vec3(1.84,.946,.414)*(2.651*sonar*(.883+.288*turbulence)+.128*fall(abs(ripple.z),.021)*sonar);
 glint+=vec3(1.737,.881,.932)*froth*.779;
 glint+=vec3(.551,.143,.097)*(.123*punch+.076*shock);
 glint+=vec3(1.092,.831,.893)*pow(sat(dot(N,normalize(vec3(.041,.961,.337)))),39.)*min(.24,.439*abs(ripple.y));
 glint+=irradiance(P,N,V,.261,1.66)*.123;
 if(uIntegrated<.5){
  float alpha=sat(length(glint)*2.414+fres*length(ripple)*3.814);
  if(alpha<.011)discard;
  put(glint/max(.018,alpha)*uGain,alpha);
 }else put(mix(col+glint*uGain,uHaze,smoothstep(31.,51.5,length(p))),1.);
}
`,
'lake.vert': `#include "pond"
varying vec3 worldP,localP;
varying vec3 waves;
void main(){
 localP=position;
 waves=disturb(position.xz);
 localP.y=waves.z*uIntegrated+.007;
 worldP=(modelMatrix*vec4(localP,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);
}
`,
'mesh.vert': `varying vec3 localP,worldP,worldN;
varying vec2 tex;
varying vec4 meta;
#ifdef USE_ATTR
attribute vec4 data;
#endif
void main(){
 tex=uv;
 localP=position;
 vec4 p=vec4(position,1.);
 vec3 n=normal;
 meta=vec4(1.);
 #ifdef USE_ATTR
 meta=data;
 #endif
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;
 n=mat3(instanceMatrix)*n;
 #endif
 worldP=(modelMatrix*p).xyz;
 worldN=normalize(vec3(vec4(normalMatrix*n,0.)*viewMatrix));
 gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);
}
`,
'metal.frag': `#include "shade"
varying vec3 localP,worldP,worldN;
varying vec2 tex;
varying vec4 meta;
uniform vec3 albedo,hot;
uniform float rough,metalness,heat,wear,edgeGlow,cut,filigree;
float medal(vec2 st){
 vec2 uv=fract(st)-.5;
 float q=length(uv);
 float a=atan(uv.y,uv.x);
 float petal=.186+.057*cos(6.*a);
 return fall(q-.418,.034)+.64*fall(q-.34,.018)+.92*fall(q-petal,.033)+.75*fall(q,.066);
}
void main(){
 if(uReflecting>.5&&worldP.y<-.014)discard;
 vec3 V=normalize(cameraPosition-worldP);
 vec3 N=normalize(worldN);
 if(dot(N,V)<0.)N=-N;
 vec3 coordP=localP;
 vec2 p=coordP.xy+coordP.z*vec2(.576,-.821);
 vec4 a=grain(p*.319),b=grain(p*1.47+vec2(.031));
 float patina=smoothstep(.53,.82,a.x*.57+b.b*.43)*wear;
 float grainH=dot(a,vec4(.32,.18,.14,.093))+.16*b.w+.11*b.y;
 float dull=clamp(.51+a.g*.51+b.w*.3,0.,1.6);
 vec3 base=albedo*mix(1.,dull-.16*patina,wear);
 base=mix(base,vec3(.044,.123,.101),patina*.58);
 float r=rough;
 float edge=edgeGlow;
 float ember=0.;
 float occlusion=1.;
 if(filigree>.01){
  float phi=atan(localP.x,localP.z);
  float h=localP.y;
  vec4 bronze=grain(vec2(phi*.324,h*.372));
  float age=smoothstep(.523,.776,.63*bronze.x+.37*a.g);
  base=mix(base,vec3(.056,.121,.098),age*.846);
  base*=.673+.52*b.b+.176*bronze.a;
  r+=age*.081;
  float scroll=medal(vec2(phi*42./TAU,(h-1.407)/.169))*band(1.414,1.425,1.57,1.58,h);
  vec2 key=vec2(fract(phi*63./TAU),fract((h-.421)*7.18));
  vec2 cell=abs(key-.5);
  float lines=fall(max(cell.x,cell.y)-.359,.069)+fall(max(cell.x,cell.y)-.167,.071);
  lines*=band(.43,.455,.684,.708,h);
  float ridge=scroll+lines*.62;
  grainH+=ridge*.72;
  base*=.95+ridge*.47;
  occlusion*=1.-.42*max(band(.382,.425,.71,.766,h),band(1.37,1.405,1.58,1.61,h));
  occlusion*=.31+.69*smoothstep(.08,.27,h);
 }
 vec3 dx=dFdx(worldP),dy=dFdy(worldP);
 vec3 a1=cross(dy,N),a2=cross(N,dx);
 float det=dot(dx,a1);
 vec3 grad=sign(det)*(dFdx(grainH)*a1+dFdy(grainH)*a2);
 N=normalize(N-grad*(.00762*wear*uWorldScale/max(abs(det),1e-7)));
 r=clamp(r+wear*((a.g-.45)*.19+patina*.31),.105,.72);
 vec3 R=reflect(-V,N);
 float facing=sat(dot(V,N));
 float sun=shadow(worldP,N);
 vec3 F=mix(vec3(.047),base,metalness);
 float rim=p5(1.-facing);
 F+=rim*(1.-F);
 float ndl=sat(dot(uSun,N));
 vec3 sky=env(R,r);
 sky+=vec3(.214,.174,.144)*(.52+1.4*spot(R,normalize(vec3(.33,.24,1.)),.614));
 sky*=.66+.34*sun;
 vec3 baseLight=mix(uBounce,uSky,.44+.49*N.y)+uKey*ndl*sun;
 if(uStage==0.||uStage==4.){
  float reflectShade=smoothstep(-.355,.692,R.y-.26*R.z);
  sky*=.135+.92*reflectShade;
  sky+=vec3(.682,.695,.695)*spot(R,normalize(vec3(-.716,.516,.238)),.283)*2.65;
  sky+=vec3(.613,.416,.183)*spot(R,normalize(vec3(.891,.263,.758)),.216)*1.248;
  sky+=vec3(.128,.183,.196)*fall(R.y-.293,.085)*(.44+grainH);
 }
 vec3 c=baseLight*base*(1.-metalness*.944)+F*sky*(1.-.57*r);
 if(uStage==0.)c*=.583;
 c+=spec(N,V,uSun,r)*F*ndl*uKey*sun*.25;
 c+=irradiance(worldP,N,V,r,1.8)*(.091+base*.731);
 c*=occlusion;
 #ifdef SPIKE
 float d=sat(-localP.y/2.05);
 float h=smoothstep(.85-heat*.43,1.01-heat*.091,d+a.r*.091-.046);
 ember=heat*(.009+5.86*h*h+.096*rim);
 #endif
 #ifdef LINK
 ember=meta.x*(.832+rim*1.61+grainH);
 #endif
 #ifdef DISC
 float q=length(localP.xy);
 float sheen=spot(R,normalize(vec3(-.31,.84,.7)),.143);
 c=vec3(.001,.001,.005)+vec3(.003,.001,.002)*(grainH+rim)+vec3(.061,.066,.107)*sheen+
     vec3(.17,.135,.071)*fall(q-.746,.021);
 float ring=fall(q-.746,.012)+fall(q-.679,.0027)*.07;
 ember+=ring*(.82+.26*sin(atan(localP.x,localP.y)*72.));
 #endif
 #ifdef NEEDLE
 float shaft=R.y+.3*R.x;
 c*=.18+.82*smoothstep(-.18,.44,shaft);
 c+=vec3(.41,.47,.57)*(.04+1.7*rim)+vec3(.52,.73,.92)*spot(R,normalize(vec3(-.43,.15,.61)),.313);
 c+=vec3(2.28,2.395,2.64)*fall(shaft-.44,.118);
 c+=vec3(.68,.236,.271)*fall(R.x+.64,.127);
 #endif
 ember+=heat*cut+edge*(.68+.52*rim+.37*grainH);
 c+=hot*ember*vec3(1.,.713,.491)*uGain;
 c+=vec3(.86,.479,.13)*spp(max(0.,ember-2.))*.184*uGain;
 #ifdef BELL
  c+=vec3(1.61,.956,.41)*spot(R,normalize(vec3(.746,.151,.691)),.252)*(.691+.32*grainH);
  c+=vec3(.118,.139,.164)*spot(R,normalize(vec3(-.637,.26,.91)),.142);
  c*=vec3(.749,.843,.837)*(.461+.532*smoothstep(.041,1.57,localP.y));
  c*=mix(1.,.136,uReflecting);
  if(relativePoint(worldP).y<-.026)discard;
 #endif
 put(fogged(c,worldP),1.);
}
`,
'pond': `uniform vec4 pools[7];
const vec2 crash=vec2(2.111,-.689);
const vec2 first=vec2(-.381,.147);
const vec2 second=vec2(1.25,-.24);
vec3 wake(vec2 d,float f,float speed,float amplitude,float freq,float damp){
 float r=length(d);
 float t=max(.0,f/24.);
 float x=r-t*speed;
 float width=.47+t*.817;
 float k=smoothstep(.0,.051,t)*exp(-damp*t)*amplitude*fall(x+.36*width,width);
 float wave=cos(x*freq);
 float slope=-sin(x*freq)*freq;
 return k*vec3(d/max(.118,r)*slope,wave);
}
vec3 disturb(vec2 p){
 vec3 a=wake(p-first,uFrame-13.,6.22,.036,11.,1.97);
 a+=wake(p-second,uFrame-42.,4.73,.029,14.,1.814);
 a+=wake(p-crash,uFrame-96.1,3.81,.199,6.41,2.053);
 a+=wake(p-crash,uFrame-106.,2.799,.151,8.73,2.563);
 a+=wake(p-crash,uFrame-121.,1.894,.058,13.446,2.42);
 a+=wake(p-vec2(.42,.718),uFrame+3.,1.793,.016,23.,2.845);
 a+=wake(p-vec2(-.37,.996),uFrame+.72,1.593,.02,26.,3.16);
 for(int i=0;i<7;i++){
  vec2 d=p-pools[i].xy;
  float t=uFrame-pools[i].z;
  float r=uFrame-pools[i].w;
  a+=wake(d,t,1.873,.044,15.217,2.973);
  a+=wake(d,r,2.147,.086,9.13,2.667);
 }
 return a;
}
`,
'ripple.frag': `#include "shade"
varying vec2 tex;
varying vec3 worldP;
uniform float opacity,phase;
void main(){
 float twinkle=.77+.43*sin(14.31*tex.y+uTime*21.414+phase);
 vec3 col=vec3(2.713,1.27,.451)*uGain*(twinkle+.291);
 put(col,opacity*band(0.,.09,.81,1.,tex.y));
}
`,
'scar.frag': `#include "shade"
varying vec2 tex;
varying vec3 worldP;
varying vec4 meta;
uniform vec3 tint;
uniform float intensity;
void main(){
 float front=(uFrame-meta.x)/max(meta.y,.01);
 float t=tex.y,edge=abs(tex.x*2.-1.);
 float extra=meta.z;
 vec2 p=vec2(t*6.,tex.x);
 vec4 ash=grain(relativePoint(worldP).xz*.44+meta.w);
 float w=mix(.12,.98,pow(1.-t,.72))*(.62+ash.x*.83);
 float f=(1.-smoothstep(front-.059,front+.014,t));
 float core=1.-smoothstep(.097,.287,edge/max(.036,w*extra));
 float lip=1.-smoothstep(.256,.521,edge/max(.036,w*extra));
 float thin=fall(edge,.093*extra*w+.006);
 float fringe=(1.-smoothstep(.0,.93,edge))*(.32+.68*ash.y);
 float heat=max(0.,intensity*(.14+1.16*ash.r+.33*ash.a)*(.33+.67*smoothstep(.063,.38,ash.g)));
 float coal=(.09+.91*smoothstep(.256,.71,ash.z))*(.79+.52*ash.a);
 vec3 c=vec3(.006,.004,.005)+uGain*tint*(heat*(core*coal+thin*1.714+.161*fringe));
 c+=max(0.,heat*thin-1.32)*vec3(1.,1.,.714)*uGain;
 float alpha=sat(lip*1.51+fringe*min(1.,heat)*.31)*f;
 put(c,alpha);
}
`,
'seam.frag': `#include "shade"
varying vec2 tex;
varying vec3 worldP;
uniform float power;
void main(){
 float u=tex.x,v=tex.y;
 float edge=1.-abs(2.*u-1.);
 vec2 uv=vec2(v*7.13,u*.42);
 vec4 wet=grain(uv*.481+vec2(.0,uTime*.071));
 vec4 grain0=grain(vec2(uv.x*.651+wet.b*.019,uv.y*.143+uTime*.032));
 float wave=.62*grain0.g+.25*wet.r+.14*wet.a;
 float line=smoothstep(.66,.92,wave);
 float center=smoothstep(.24,.94,edge);
 float lip=fall(edge-.363,.054);
 vec3 col;
 if(uStage==2.){
   col=mix(vec3(.009,.051,.034),vec3(.074,.733,.541),.25+.64*wave);
   col+=vec3(.475,1.547,1.151)*(line*.63+lip*.62+center);
   col*=(.62+.7*grain0.x)*(.45+.66*smoothstep(.0,.78,edge));
 }else{
   vec3 a=vec3(.618,.183,1.46),b=vec3(.751,1.191,.184);
   float l=smoothstep(.28,.73,.47*wet.z+.52*grain0.b+.183*sin(16.*v+uTime*.821));
   col=mix(a,b,l);
   col=mix(col,vec3(.898,.945,1.),.76*fall(l-.47,.173));
   col*=.084+line*.752+lip*.533+wave*.473+center*1.19;
   col+=vec3(.173,.173,.23)*grain0.x;
 }
 if(uIntegrated<.5){
  float split=abs(u-.5+.048*(grain0.r-.5));
  float wall=fall(split-.329,.068)+.315*fall(split-.236,.119);
  float depth=.159+.89*wall+.27*wave+.144*line;
  col*=depth*(uStage==2.?.97:.84);
 }
 float end=smoothstep(0.,.067,min(v,1.-v));
 put(col*power*uGain*end*mix(.211,1.,smoothstep(.0,.34,edge)),1.);
}
`,
'shade': `uniform mat4 uShadowPV;
uniform highp sampler2D uShadowMap;
uniform float uShadow,uShadowPixel;
uniform vec2 uFog;
float shadow(vec3 P,vec3 N){
 if(uShadow<.01)return 1.;
 vec4 clip=uShadowPV*vec4(P+N*.012,1.);
 vec3 s=clip.xyz/clip.w*.5+.5;
 vec2 off=abs(s.xy-.5);
 float edge=1.-smoothstep(.43,.5,max(off.x,off.y));
 if(edge<=0.||s.z<.0||s.z>1.)return 1.;
 float z=s.z-(.00019+.0005*(1.-sat(dot(N,uSun))));
 float acc=0.;
 float a=hash(gl_FragCoord.xy)*6.28;
 vec2 o=vec2(sin(a),cos(a))*uShadowPixel*.48;
 for(int i=0;i<12;i++){
  acc+=step(z,texture2D(uShadowMap,s.xy+o*sqrt(float(i)+.65)).r);
  o=mat2(-.7374,-.6755,.6755,-.7374)*o;
 }
 return 1.-(1.-acc/12.)*edge*uShadow;
}
vec3 fogged(vec3 c,vec3 P){
 if(uIntegrated<.5)return c;
 float v=length(cameraPosition-P);
 float fog=smoothstep(uFog.x,uFog.y,v);
 fog=mix(fog,1.,.87*smoothstep(1.,16.,-P.y));
 return mix(c,uHaze,fog);
}
float spot(vec3 R,vec3 L,float radius){
 vec3 v=R-L;
 return 1./spp(1.+dot(v,v)/spp(radius));
}
vec3 env(vec3 R, float r){
 vec3 sky=mix(uBounce,uSky,smoothstep(-.125,.51,R.y));
 vec3 l=normalize(vec3(uSun.x,.33,uSun.z));
 vec3 rim=normalize(vec3(-1.,.41,-.2));
 sky+=uKey*(.52*spot(R,l,.82+r*.3)+.8*spot(R,uSun,.4+r*.7));
 sky+=uKey*spot(R,uSun,.047+.29*r)*(3.7/(r+.16));
 sky+=uSky*(.16+1.8*spot(R,rim,.56)+.27*fall(R.y-.08,.095+r*.14));
 sky+=vec3(.159,.119,.083)*spot(R,normalize(vec3(.83,.5,.32)),.36+r*.45);
 return sky;
}
float spec(vec3 N,vec3 V,vec3 L,float rough){
 vec3 H=normalize(L+V);
 float NoH=sat(dot(N,H));
 float a2=spp(rough*rough);
 float d=NoH*NoH*(a2-1.)+1.;
 return a2/(d*d+.000006);
}
vec3 irradiance(vec3 P,vec3 N,vec3 V,float rough,float shine){
 vec3 sum=vec3(0);
 for(int i=0;i<12;i++){
  vec4 s=uLights[i];
  if(s.w<=0.)continue;
  vec3 l=s.xyz-P;
  float d2=dot(l,l);
  float size=s.w*s.w;
  vec3 L=l*inversesqrt(d2+.00001);
  float att=size/(size+7.*d2)*sat(1.-d2/(size*5.));
  float light=.22+.78*sat(dot(N,L));
  light+=shine*sat(dot(N,L)+.13)*spec(N,V,L,max(.248,rough))*.21;
  sum+=uEnergy[i]*(att*light);
 }
 return sum*uGain;
}
void put(vec3 col,float alpha){
 gl_FragColor=vec4(max(col,vec3(0.)),alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`,
'shared': `uniform highp sampler2D uGrain;
uniform float uFrame,uTime,uGain,uReflecting,uStage,uWorldScale;
uniform mat4 uInverseRoot;
uniform float uIntegrated;
vec3 relativePoint(vec3 p){return (uInverseRoot*vec4(p,1.)).xyz;}
uniform vec3 uSun,uKey,uSky,uBounce,uHaze;
uniform vec4 uLights[12];
uniform vec3 uEnergy[12];
const float TAU=6.28318530718;
const float PI=3.14159265359;
float sat(float x){return clamp(x,0.,1.);}
float spp(float x){return x*x;}
float p5(float x){float t=x*x;return t*t*x;}
float band(float a,float b,float c,float d,float t){return smoothstep(a,b,t)*(1.-smoothstep(c,d,t));}
float fall(float x,float w){return exp(-spp(x/w));}
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
vec2 rot(vec2 p,float a){
 float s=sin(a),c=cos(a);
 return vec2(c*p.x-s*p.y,s*p.x+c*p.y);
}
vec4 grain(vec2 p){return texture2D(uGrain,p);}
float fb(vec2 p){return grain(p*.097).r;}
float grit(vec2 p){return grain(p*.23).a;}
float noise2(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return texture2D(uGrain,(i+f+.5)/512.).a;
}
float warp(vec2 p){return noise2(p)*.56+noise2(p*2.3+7.)*.29+noise2(p*5.2-9.)*.15;}
`,
'surge.frag': `#include "shade"
varying vec3 worldP;
varying vec2 tex;
varying vec4 tint;
varying vec3 tags;
void main(){
 vec3 N=normalize(cross(dFdx(worldP),dFdy(worldP)));
 vec3 V=normalize(cameraPosition-worldP);
 float t=tags.x;
 vec2 uv=vec2(tex.x,tex.y*.63-.2*t)+tags.y;
 vec3 rp=relativePoint(worldP);
 vec4 g=grain(uv*.29+rp.xz*.059);
 vec4 foam=grain(uv*.711+g.xz*.078);
 float x=abs(tex.x*2.-1.);
 float f=.47*g.r+.18*foam.a+.24*foam.z+.11*g.y;
 float d=f-.181*x*x-.22*tex.y*tex.y-.381*t;
 if(d<.019||rp.y<.003)discard;
 float edge=1.-smoothstep(.024,.129,d);
 float a=(.49+.51*edge)*smoothstep(.016,.081,d)*(1.-smoothstep(.55,.99,t));
 float gloss=p5(1.-abs(dot(V,N)));
 float light=(.23+.55*g.y+.31*foam.r+.19*edge);
 vec3 c=tint.rgb*light;
 c+=vec3(.94,.99,1.37)*(gloss*.09+edge*.22+pow(sat(foam.b),6.)*2.32)*tags.z;
 c+=vec3(2.77,3.11,3.64)*spot(reflect(-V,N),uSun,.29);
 put(c,tint.a*a);
}
`,
'surge.vert': `attribute vec4 spring,jet,shape,liquid;
varying vec3 worldP;
varying vec2 tex;
varying vec4 tint;
varying vec3 tags;
void main(){
 float id=shape.w;
 float t=(uFrame-spring.w)/24.;
 float age=t*shape.x;
 if(age<0.||age>1.){
  gl_Position=vec4(-2.,-2.,-2.,1.);
  return;
 }
 float x=uv.x*2.-1.,y=uv.y;
 float phase=11.28*id+3.*age;
 float flow=noise2(vec2(x*5.4+17.*id,age*2.21+y*.87));
 float crest=y*(.76+.14*sin(phase+x*7.)+.274*flow-.17*x*x);
 float radius=t*(.843+.157*flow)*(.197+.803*crest);
 float elevation=jet.y*4.*age*(1.-age)*crest;
 vec2 dir=normalize(jet.xz+vec2(.0001));
 vec2 side=vec2(-dir.y,dir.x);
 vec2 lon=jet.xz*radius+side*(x*shape.y*(.43+.79*y+.27*age));
 lon+=dir*shape.z*(flow-.46)*(.221+y);
 vec3 p=spring.xyz+vec3(lon.x,elevation-.037,lon.y);
 if(uStage==4.){
  p.y-=spring.y*age*age*2.87;
  p.y+=.187*jet.y*(flow-.47)*y;
  p.xz+=.164*side*flow*sin(y*10.21+phase)*y;
 }
 worldP=(modelMatrix*vec4(p,1.)).xyz;
 tex=uv;
 tint=liquid;
 tags=vec3(age,id,jet.w);
 gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);
}
`,
'thread.frag': `#include "shade"
varying vec3 localP,worldP,worldN;
varying vec2 tex;
uniform float twist,fade,whisker;
void main(){
 if(worldP.y<0.&&uReflecting>.5)discard;
 vec3 V=normalize(cameraPosition-worldP);
 vec3 N=normalize(worldN);
 float x=tex.x,y=tex.y;
 float spin=(x*3.-y*twist-uTime*1.32);
 float thread=.5+.5*cos(TAU*spin);
 float line=pow(.5+.5*cos(TAU*(x*11.-y*twist*3.-uTime*.33)),6.);
 float grain0=grain(vec2(x,spin*.033)).g;
 float sheen=1.-sat(abs(dot(V,N)));
 vec3 c=mix(vec3(.381,.003,.026),vec3(2.69,.081,.237),.35+.65*thread);
 c+=vec3(1.97,.343,.459)*(sheen*.71+line*.262+thread*.19+grain0*.219);
 c+=vec3(1.32,.466,.499)*spp(thread)*grain0;
 c*=1.-.326*whisker;
 put(c*uGain,fade);
}
`
}
