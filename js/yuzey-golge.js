// Ay ve Mars yüzeyinin gölgelendiricileri. Işık hesabı cismin kendi eksenlerinde (uGun: Güneş'in yönü), uzunluklar metre.
import { KUM } from './netlik.js';
import { EGIM_OLCEK, DONEM } from './zemin.js';
/** Ortak bölüm: yüzey yansıması, gölge haritası, Mars'ın tozu.
 *  uAy 1: havasız cisim. Işık tek yönden gelir, gölge neredeyse kapkara; Güneş tam arkandaysa zemin parlar (Apollo fotoğraflarında gölgelerin başı çevresindeki ışıma). */
export const ISIK = `uniform vec3 uGun,uPus,uGokI,uGunR; uniform float uAy,uSisK,uOlcek,uGolgeVar; uniform mat4 uGolgeM; uniform highp sampler2D uGolge;
float yans(vec3 n,vec3 V){ float m0=max(dot(n,uGun),0.); if(uAy<.5) return m0; float m=max(dot(n,V),.04); return 2.*m0/(m0+m)*.62+m0*.38; }
float karsi(vec3 V){ float g=acos(clamp(dot(uGun,V),-1.,1.)); return uAy>.5?1.+.34*exp(-g/.09)+.16*exp(-g/.4):1.+.10*exp(-g/.12)+.08*exp(-g/.5); }
float golge(vec3 p,float ku){ if(uGolgeVar<.5) return 1.; vec3 s=(uGolgeM*vec4(p,1.)).xyz*.5+.5; vec2 k=abs(s.xy-.5); float ke=max(k.x,k.y); if(ke>.495||s.z>1.) return 1.; vec2 t=1./vec2(textureSize(uGolge,0)); float a=0.,z=s.z-ku;
  vec2 q=s.xy/t-.5, f=fract(q); vec2 b=(floor(q)+.5)*t; vec4 d=vec4(texture2D(uGolge,b).r,texture2D(uGolge,b+vec2(t.x,0.)).r,texture2D(uGolge,b+vec2(0.,t.y)).r,texture2D(uGolge,b+t).r); vec4 v=step(z,d); a=mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y);
  return mix(a,1.,smoothstep(.42,.495,ke)); }
vec3 pusla(vec3 c,float u,vec3 y){ if(uSisK<=0.) return c; float t=(1.-exp(-u*uSisK))*.93, s=max(dot(y,uGun),0.); return mix(c,uPus*(1.+.35*pow(s,8.)),t); }`;
const VS = `uniform vec3 uMerkez,uYer; attribute vec4 egim; varying vec2 vUv; varying vec3 vD,vG,vN; varying float vU; void main(){ vUv=uv; vN=egim.xyz; vG=position+uYer; vD=position+uMerkez; vec4 p=modelViewMatrix*vec4(position,1.); vU=length(p.xyz); gl_Position=projectionMatrix*p; }`;
export const KARO_VS = VS;
export const KARO_FS = `${ISIK} uniform sampler2D uMap,uZemin; uniform vec4 uZem,uGuc; uniform vec3 uUV,uDogu,uKuzey; uniform vec2 uKat; uniform float uKald; uniform vec4 uIzP; uniform sampler2D uIz; varying vec2 vUv; varying vec3 vD,vG,vN; varying float vU;
vec3 kubik(vec2 uv){ vec2 s=uv*512., p=floor(s-.5)+.5, f=s-p, w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w=w1+w2, o=(p+w2/w)/512., a=(p-1.)/512., c=(p+2.)/512.;
  float k0=w.x*w0.y,k1=w0.x*w.y,k2=w.x*w.y,k3=w3.x*w.y,k4=w.x*w3.y; return clamp((textureLod(uMap,vec2(o.x,a.y),0.).rgb*k0+textureLod(uMap,vec2(a.x,o.y),0.).rgb*k1+textureLod(uMap,o,0.).rgb*k2+textureLod(uMap,vec2(c.x,o.y),0.).rgb*k3+textureLod(uMap,vec2(o.x,c.y),0.).rgb*k4)/(k0+k1+k2+k3+k4),0.,1.); }
void main(){ vec2 h=uUV.xy+vUv*uUV.z, px=dFdx(h)*512., py=dFdy(h)*512.; float bu=max(dot(px,px),dot(py,py)); vec3 c=texture2D(uMap,h,-.3).rgb; if(bu<1.) c=mix(kubik(h),c,smoothstep(.36,1.,bu));
  vec3 d=normalize(vD), V=-normalize(vG), n=normalize(vN); float uz=vU*uOlcek;
  c*=1.+uKald*(1.-smoothstep(.13,.46,dot(c,vec3(.3,.59,.11))))*(1.-smoothstep(3000.,30000.,uz));   // Mars'ta tozlu gök gölgedeki yamaçları da aydınlatır; göz karanlığa alışır
  vec3 duz=normalize(mix(d,n,uKat.y)); n=duz; float tn=0.;
  // haritanın göstermediği küçük kraterler, dalgalar: dört boyda eğim. Uzakta mip kademeleri kendiliğinden düzler.
  if(uz<10000.){ vec4 gu=uGuc*(1.-smoothstep(vec4(3000.,450.,90.,16.),vec4(10000.,2200.,420.,80.),vec4(uz)));   /* her boy, tekrarı göze batacak kadar uzakta söner */ vec2 m=uZem.xy+vUv*uZem.zw; vec4 a=texture2D(uZemin,m/${DONEM.toFixed(1)}), b=texture2D(uZemin,m/96.), e=texture2D(uZemin,vec2(.6*m.x-.8*m.y,.8*m.x+.6*m.y)*${(7 / 96).toFixed(8)}), f=texture2D(uZemin,m.yx/2.4);
    vec2 E=(a.rg-.5)*gu.x+(b.rg-.5)*gu.y+vec2(.6*(e.r-.5)+.8*(e.g-.5),-.8*(e.r-.5)+.6*(e.g-.5))*gu.z+(f.gr-.5)*gu.w; E*=${EGIM_OLCEK.toFixed(2)}; vec3 eg=uDogu*E.x+uKuzey*E.y; n=normalize(duz-eg+d*dot(eg,d));
    tn=(a.a-.5)*gu.x*.5+(b.a-.5)*gu.y*.55+(e.a-.5)*.5*gu.z+(f.a-.5)*.55*gu.w;
    if(uIzP.w>0.&&uz<90.){ vec3 z=vG-uIzP.xyz; vec4 i=texture2D(uIz,vec2(dot(z,uDogu),dot(z,uKuzey))/uIzP.w+.5); vec2 q=(i.rg-.5)*2.4; vec3 ie=uDogu*q.x+uKuzey*q.y; n=normalize(n-ie+d*dot(ie,d)); tn=mix(tn,tn*.4,(.5-i.b)*2.)-(.5-i.b)*.62; } }   // ayak ve tekerlek izleri
  float m0=dot(d,uGun), r0=max(yans(d,V),.05), r=yans(n,V)/r0; r=pow(r,.74); r=r/(1.+max(r-1.5,0.)*.4);
  float gun=smoothstep(-.012,.03,m0), g=golge(vG,.0001), alc=mix(1.,smoothstep(-.02,.30,m0)*.5+.5,uKat.x);
  vec3 is=uGunR*(r*g*gun*alc*karsi(V)+gun*uAy*.03)+uGokI*(.75+.25*dot(n,d));
  c=c*(1.+tn)*is; float en=max(c.r,max(c.g,c.b)); if(en>.7) c*=(.7+.28*(1.-exp((.7-en)/.28)))/en;   /* güneşe dönük parlak yamaçlar beyaza yapışmasın */ vec3 y=-V; gl_FragColor=vec4(pusla(c,uz,y)+${KUM},1.); }`;
/** Taş: birim küreden bozma şekil, her biri kendi yönünde ve boyunda; yarıya yakını toprağa gömülü */
const TAS_KONUM = `attribute vec3 aYer,aEk; attribute vec4 aBoy; uniform vec3 uKay,uUst2; uniform float uMenzil;
  float pay_(float a,float b,float s){ return 1.-smoothstep(a,b,s); }
  vec3 tasYer(out vec3 nn){ vec3 u=uUst2, e=normalize(cross(vec3(0.,1.,0.),u)), n=cross(e,u); float ca=cos(aBoy.y), sa=sin(aBoy.y), b=aBoy.x*.5*(1.-smoothstep(uMenzil*.8,uMenzil,length(aYer+uKay)));
    vec3 q=position*vec3(1.,aBoy.z,.72+.5*aBoy.w), w=normal/vec3(1.,aBoy.z,.72+.5*aBoy.w); q=vec3(q.x*ca-q.z*sa,q.y,q.x*sa+q.z*ca); w=vec3(w.x*ca-w.z*sa,w.y,w.x*sa+w.z*ca); nn=normalize(e*w.x+u*w.y+n*w.z); 
    // zemin ağı uzakta seyrekleşip küçük kabartıları atlar: taş da onunla birlikte alçalıp yükselir
    float sp=length(aYer+uKay)/25.; return aYer+u*dot(aEk,vec3(pay_(12.,60.,sp),pay_(.9,5.,sp),pay_(.12,.6,sp)))+(e*q.x+u*(q.y+aBoy.z*.18)+n*q.z)*b; }`;
export const TAS_VS = `${TAS_KONUM} varying vec3 vN,vG,vP; varying float vU,vT; void main(){ vec3 n; vec3 p=tasYer(n); vN=n; vG=p+uKay; vP=position*1.7+aBoy.w*9.; vT=aBoy.w; vec4 g=modelViewMatrix*vec4(p,1.); vU=length(g.xyz); gl_Position=projectionMatrix*g; }`;
export const TAS_FS = `${ISIK} uniform sampler2D uZemin; uniform vec3 uTasR,uUst2; varying vec3 vN,vG,vP; varying float vU,vT;
  void main(){ vec3 d=uUst2, V=-normalize(vG), n=normalize(vN); vec4 a=texture2D(uZemin,vP.xy*.23+vP.z*.11), b=texture2D(uZemin,vP.zy*.61+vP.x*.17); n=normalize(n+vec3(a.r-.5,b.g-.5,a.g-.5)*1.5+vec3(b.r-.5)*.4);
    float r=yans(n,V)/max(yans(d,V),.05), g=golge(vG+normalize(vN)*.015,.0002), gun=smoothstep(-.012,.03,dot(d,uGun)); r=pow(r,.74); r=r/(1.+max(r-1.4,0.)*.5);
    vec3 c=uTasR*(.82+.36*vT+(a.a-.5)*.7+(b.a-.5)*.5)*(uGunR*(r*g*gun*karsi(V)+gun*(.13-.09*dot(n,d)))+uGokI*(.55+.45*dot(n,d))); gl_FragColor=vec4(pusla(c,vU*uOlcek,-V)+${KUM},1.); }`;
export const GOLGE_TAS_VS = `${TAS_KONUM} void main(){ vec3 n; gl_Position=projectionMatrix*viewMatrix*vec4(tasYer(n)+uKay,1.); }`;
/** Mars göğü: tozlu, soluk turuncu; Güneş'in çevresi mavimsi (ince toz mavi ışığı ileri doğru saçar), batarken belirginleşir */
export const GOK_VS = 'varying vec3 vP; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }';
export const GOK_FS = `uniform vec3 uUst,uGunOda; uniform float uCukur,uYogun; varying vec3 vP;
  void main(){ vec3 d=normalize(vP-cameraPosition); float e=asin(clamp(dot(d,uUst),-1.,1.))+uCukur, gs=dot(uUst,uGunOda), s=clamp(dot(d,uGunOda),-1.,1.), a=acos(s);
    float gun=smoothstep(-.20,.22,gs), al=1.-smoothstep(.02,.42,gs); vec3 ufuk=mix(vec3(.80,.62,.46),vec3(.55,.44,.38),al), tepe=mix(vec3(.53,.38,.27),vec3(.24,.19,.18),al);
    vec3 c=mix(ufuk,tepe,smoothstep(0.,1.05,max(e,0.))); c=mix(c,vec3(.93,.80,.66),.55*exp(-a*a*5.)*(1.-al));
    vec3 mavi=vec3(.46,.62,.80); c=mix(c,mavi,al*(.80*exp(-a*a*9.)+.25*exp(-a*2.2))*smoothstep(-.25,.02,gs)); c*=mix(.018,1.,gun);
    float hale=e<0.?1.:exp(-e/.05); float ort=max(uYogun,hale*.85*smoothstep(-.1,.2,uYogun+.35)); 
    c+=vec3(1.,.95,.88)*(.55*exp(-a*a*900.)+.22*exp(-a*14.))*mix(1.,.55,al)*smoothstep(-.03,.01,e); gl_FragColor=vec4(c+${KUM},clamp(ort*mix(.35,1.,gun),0.,1.)); }`;
/** Gökteki yakın cisim (Ay'dan Dünya, Mars'tan Phobos): gerçek yönü, gerçek boyu, o anki evresi */
export const CISIM_VS = 'varying vec3 vN,vV; varying vec2 vU; void main(){ vU=uv; vN=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); vV=normalize(cameraPosition-p.xyz); gl_Position=projectionMatrix*viewMatrix*p; }';
export const DUNYA_FS = `uniform sampler2D uDoku,uBulut; uniform vec3 uGunOda; varying vec3 vN,vV; varying vec2 vU;
  void main(){ vec3 n=normalize(vN); float l=dot(n,uGunOda), v=max(dot(n,vV),0.), g=pow(clamp((l+.05)/1.05,0.,1.),.7); vec3 c=pow(texture2D(uDoku,vU).rgb,vec3(.92))*1.05; float b=texture2D(uBulut,vU).r; c=mix(c,vec3(1.),b*.9);
    c+=vec3(1.,.95,.85)*pow(max(dot(reflect(-uGunOda,n),vV),0.),40.)*.35*(1.-b); c*=g*1.15; c=mix(c,vec3(.45,.68,1.)*smoothstep(-.12,.5,l),.75*pow(1.-v,2.6)); gl_FragColor=vec4(c+vec3(.006,.008,.014),1.); }`;
/** Güneş: hava yok, bu yüzden küçük, bembeyaz ve göz alıcı; ışıması gözün ve merceğin eseri */
export const GUNES_FS = `varying vec2 vU; uniform float uKis; void main(){ vec2 p=vU*2.-1.; float r=length(p), k=atan(p.y,p.x), is=.5+.5*sin(k*8.+sin(k*3.)*1.5)*sin(k*5.+.7); float a=1.-smoothstep(.030,.036,r); a+=exp(-r*26.)*.85+exp(-r*7.)*(.16+.12*is)*(1.-smoothstep(.75,1.,r)); gl_FragColor=vec4(mix(vec3(1.,.93,.82),vec3(1.),exp(-r*9.)),min(a,1.)*uKis); }`;
export const DUZ_VS = 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
