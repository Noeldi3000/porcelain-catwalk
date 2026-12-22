/* Kleine WebGL2-Engine: Mathe, Geometrie, Shader, Schatten, Spiegelboden, Bloom. Keine Bibliotheken. */
const V={
  sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
  dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  len:a=>Math.hypot(a[0],a[1],a[2]), norm(a){const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];},
  mix:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
};
// Matrizen spaltenweise, mul(a,b)=a*b
const M={
  id:()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],
  mul(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;},
  all(...m){return m.reduce((a,b)=>M.mul(a,b));},
  t:(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1],
  s:(x,y=x,z=x)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1],
  rx(a){const c=Math.cos(a),s=Math.sin(a);return [1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1];},
  ry(a){const c=Math.cos(a),s=Math.sin(a);return [c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1];},
  rz(a){const c=Math.cos(a),s=Math.sin(a);return [c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1];},
  persp(f,as,n,fa){const t=1/Math.tan(f/2);return [t/as,0,0,0,0,t,0,0,0,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0];},
  cam(eye,at,up=[0,1,0]){const z=V.norm(V.sub(eye,at)),x=V.norm(V.cross(up,z)),y=V.cross(z,x);
    return {world:[...x,0,...y,0,...z,0,...eye,1],view:[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,eye),-V.dot(y,eye),-V.dot(z,eye),1]};},
  pt(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14],m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]];},
  dir(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2],m[1]*p[0]+m[5]*p[1]+m[9]*p[2],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]];}
};
const hex=h=>[1,3,5].map(i=>Math.pow(parseInt(h.substr(i,2),16)/255,2.2));

/* ---------- Grundformen: {p,n,i} ---------- */
const P={
  lathe(prof,seg=24,wave=null){ // prof: [[radius,y],...]
    const p=[],n=[],i=[],k=prof.length;
    for(let a=0;a<k;a++){
      const A=prof[Math.max(0,a-1)],B=prof[Math.min(k-1,a+1)]; let nr=B[1]-A[1],ny=-(B[0]-A[0]); const l=Math.hypot(nr,ny)||1; nr/=l;ny/=l;
      for(let b=0;b<=seg;b++){const t=b/seg*Math.PI*2,c=Math.cos(t),s=Math.sin(t),dy=wave?wave(t,a/(k-1)):0;p.push(prof[a][0]*c,prof[a][1]+dy,prof[a][0]*s);n.push(nr*c,ny,nr*s);}
    }
    for(let a=0;a<k-1;a++)for(let b=0;b<seg;b++){const q=a*(seg+1)+b;i.push(q,q+seg+1,q+1,q+1,q+seg+1,q+seg+2);}
    if(wave) P.fixN({p,n,i});
    return {p,n,i};
  },
  fixN(g){const {p,n,i}=g;n.fill(0);for(let a=0;a<i.length;a+=3){const q=[i[a]*3,i[a+1]*3,i[a+2]*3],v=q.map(o=>[p[o],p[o+1],p[o+2]]),c=V.cross(V.sub(v[1],v[0]),V.sub(v[2],v[0]));q.forEach(o=>{n[o]+=c[0];n[o+1]+=c[1];n[o+2]+=c[2];});}
    for(let a=0;a<n.length;a+=3){const l=Math.hypot(n[a],n[a+1],n[a+2])||1;n[a]/=l;n[a+1]/=l;n[a+2]/=l;}return g;},
  sphere(seg=16,from=0,to=1){const pr=[],k=Math.max(4,seg/2|0);for(let a=0;a<=k;a++){const t=(from+(to-from)*a/k)*Math.PI;pr.push([Math.sin(t),-Math.cos(t)]);}
    const g=P.lathe(pr,seg);g.n=g.p.slice();return g;},
  box(w,h,d){const p=[],n=[],i=[],f=[[0,0,1],[0,0,-1],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]];
    f.forEach(N=>{const u=N[1]?[1,0,0]:[0,1,0],v=V.cross(N,u),o=p.length/3;[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b])=>{const q=V.add(N,V.add(V.mul(u,a),V.mul(v,b)));p.push(q[0]*w/2,q[1]*h/2,q[2]*d/2);n.push(...N);});i.push(o,o+1,o+2,o,o+2,o+3);});return {p,n,i};},
  torus(R,r,sa=20,sb=8,arc=Math.PI*2){const p=[],n=[],i=[];for(let a=0;a<=sa;a++)for(let b=0;b<=sb;b++){const t=a/sa*arc,u=b/sb*Math.PI*2,c=Math.cos(t),s=Math.sin(t);p.push((R+r*Math.cos(u))*c,(R+r*Math.cos(u))*s,r*Math.sin(u));n.push(Math.cos(u)*c,Math.cos(u)*s,Math.sin(u));}
    for(let a=0;a<sa;a++)for(let b=0;b<sb;b++){const q=a*(sb+1)+b;i.push(q,q+sb+1,q+1,q+1,q+sb+1,q+sb+2);}return {p,n,i};},
  // flache Scheibe mit runder Kante, sparsam
  disc(seg=14){const g=P.lathe([[.001,1],[.72,.7],[1,0],[.72,-.7]].reverse(),seg);return P.xf(g,M.rx(Math.PI/2));},
  // Kegelkapsel zwischen zwei Punkten
  capsule(a,b,ra,rb=ra,seg=14){const L=V.len(V.sub(b,a)),pr=[],R=seg>10?5:seg>6?3:2;for(let k=0;k<=R;k++){const t=k/R*Math.PI/2;pr.push([Math.sin(t)*ra,-Math.cos(t)*ra]);}for(let k=0;k<=R;k++){const t=k/R*Math.PI/2;pr.push([Math.cos(t)*rb,L+Math.sin(t)*rb]);}
    return P.xf(P.lathe(pr,seg),P.along(a,b));},
  tube(a,b,prof,seg=20){return P.xf(P.lathe(prof,seg),P.along(a,b));},
  along(a,b){const y=V.norm(V.sub(b,a)),h=Math.abs(y[2])>.9?[1,0,0]:[0,0,1],x=V.norm(V.cross(y,h)),z=V.cross(x,y);return [...x,0,...y,0,...z,0,...a,1];},
  xf(g,m,s=null){const p=[],n=[];for(let a=0;a<g.p.length;a+=3){let q=[g.p[a],g.p[a+1],g.p[a+2]],w=[g.n[a],g.n[a+1],g.n[a+2]];if(s){q=[q[0]*s[0],q[1]*s[1],q[2]*s[2]];w=V.norm([w[0]/s[0],w[1]/s[1],w[2]/s[2]]);}p.push(...M.pt(m,q).slice(0,3));n.push(...V.norm(M.dir(m,w)));}return {p,n,i:g.i};}
};
/* Sammelt Formen zu einem Netz. Material: c Farbe, r Rauheit, e Leuchten, k Sorte, a [Phase, Bewegungsart] */
class Geo{
  constructor(){this.v=[];this.i=[];}
  add(g,{m=M.id(),s=null,c=[1,1,1],r=.6,e=0,k=0,a=[0,0]}={}){
    const q=(m||s)?P.xf(g,m,s):g,o=this.v.length/14;
    for(let j=0;j<q.p.length;j+=3)this.v.push(q.p[j],q.p[j+1],q.p[j+2],q.n[j],q.n[j+1],q.n[j+2],c[0],c[1],c[2],r,e,k,a[0],a[1]);
    for(const x of q.i)this.i.push(x+o); return this;}
}
/* Sorten: 0 normal, 1 Zielscheibe, 2 Laufsteg, 3 Porzellan, 4 Haut, 5 Samt, 6 Glühbirne, 7 Handy */

const COMMON=`#version 300 es
precision highp float; precision highp sampler2D; precision highp sampler2DShadow;`;
const VS=COMMON+`
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in vec3 aM; layout(location=4) in vec2 aA;
uniform mat4 uVP,uModel,uSh; uniform float uT,uCheer;
out vec3 vW,vN,vC,vL,vM; out vec4 vS; out float vPh;
void main(){ vec3 p=aP;
  if(aA.y>.5){ float j=abs(sin(uT*7.+aA.x*6.28))*uCheer; p.y+=j*.07; p.x+=sin(uT*.8+aA.x*40.)*.008; if(aA.y>1.5) p.y+=min(1.,uCheer)*(.16+.08*sin(uT*9.+aA.x*17.)); }
  vec4 w=uModel*vec4(p,1.); vW=w.xyz; vN=mat3(uModel)*aN; vC=aC; vM=aM; vL=aP; vPh=aA.x; vS=uSh*vec4(w.xyz+normalize(vN)*.012,1.); gl_Position=uVP*w; }`;
const FS=COMMON+`
in vec3 vW,vN,vC,vL,vM; in vec4 vS; in float vPh; out vec4 o;
uniform vec3 uEye,uKey,uTint; uniform vec4 uAim; uniform sampler2DShadow uShadow; uniform sampler2D uRefl; uniform vec2 uRes;
uniform float uT,uPat,uMirror,uNoSh,uGlow; uniform vec4 uCaps[16]; uniform float uCapR[16]; uniform int uCapN; uniform float uZone;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h2(vec2 p){ return vec2(h1(p),h1(p+17.3)); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return ns(p)*.5+ns(p*2.1)*.27+ns(p*4.3)*.15+ns(p*8.7)*.08; }
vec3 vor(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; vec2 id; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),q=g+h2(i+g)-f; float d=length(q); if(d<a){b=a;a=d;id=i+g;} else if(d<b)b=d; } return vec3(a,b-a,h1(id)); }
float soft(vec3 d,vec3 n,vec3 u,vec2 sz,float b){ float k=dot(d,n); if(k<=0.) return 0.; vec3 r=cross(u,n); vec2 q=abs(vec2(dot(d,r),dot(d,u))/k); return smoothstep(sz.x+b,sz.x-b,q.x)*smoothstep(sz.y+b,sz.y-b,q.y); }
vec3 env(vec3 d,float r){ float b=mix(.03,.6,r),q=mix(1.,.3,r);
  vec3 c=mix(vec3(.02,.012,.014),vec3(.07,.055,.06),d.y*.5+.5);
  vec3 n1=normalize(vec3(-.35,.62,.7)); c+=vec3(4.2,3.9,3.4)*q*soft(d,n1,normalize(cross(n1,vec3(1,0,0))),vec2(.32,.2),b);
  c+=vec3(1.5,2.1,3.)*q*soft(d,normalize(vec3(-1,.12,.35)),vec3(0,1,0),vec2(.1,.8),b);
  c+=vec3(3.,1.2,1.7)*q*soft(d,normalize(vec3(1,.12,.25)),vec3(0,1,0),vec2(.1,.8),b);
  return c; }
float shadow(){ if(uNoSh>.5) return 1.; vec3 p=vS.xyz/vS.w*.5+.5; if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.) return 1.; float s=0.,t=1./1536.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) s+=texture(uShadow,vec3(p.xy+vec2(x,y)*t*1.4,p.z-.0009)); return s/9.; }
float spec(vec3 n,vec3 v,vec3 l,float r){ vec3 h=normalize(v+l); float a=r*r+.002,d=max(dot(n,h),0.),k=d*d*(a*a-1.)+1.; return a*a/(3.14*k*k)*.25; }
void main(){
  if(uMirror>.5&&vW.y<0.) discard;
  vec3 n=normalize(vN),v=normalize(uEye-vW); if(dot(n,v)<0.) n=-n;
  vec3 c=vC*uTint; float r=vM.x,e=vM.y,k=vM.z,f0=.04,ao=1.,metal=0.; vec3 zg=vec3(0.);
  if(k>.5&&k<1.5){ // Zielscheibe: bemaltes, abgenutztes Holz
    float d=length(vL.xy); vec2 q=vL.xy; float pl=floor(q.x*6.5); float gr=fbm(vec2(q.x*26.+h1(vec2(pl,3.))*9.,q.y*2.2+pl*7.));
    vec3 wood=mix(vec3(.2,.1,.05),vec3(.5,.31,.19),gr)*(.82+.3*h1(vec2(pl,1.)));
    float st=smoothstep(.42,.72,fbm(vec2(q.x*3.2+4.,q.y*1.1))*.75+fbm(q*9.)*.3); wood=mix(wood,vec3(.13,.045,.02),st*.75);
    float wear=smoothstep(.62,.82,fbm(q*7.+3.)+gr*.2-.03); float rg=abs(fract(d/.42+.5)-.5)*.42; float pr=d<.1?1.:smoothstep(.024,.019,rg); if(d>1.24) pr=1.; c=mix(wood,vec3(.45,.015,.015)*(.7+.5*gr),pr*(1.-wear*.8)); wear=max(wear,1.-pr);
    float ct=vor(vec2(q.x*9.,q.y*4.)).x; c*=mix(.35,1.,smoothstep(.025,.04,ct));
    float gap=smoothstep(.0,.045,abs(fract(q.x*6.5)-.5)*-1.+.5); c*=mix(.25,1.,gap); r=mix(.5,.8,wear);
    float m=9.; for(int i=0;i<uCapN;i++){ vec2 a=uCaps[i].xy,b=uCaps[i].zw-a; float t=clamp(dot(q-a,b)/max(dot(b,b),1e-5),0.,1.); m=min(m,length(q-a-t*b)-uCapR[i]); }
    ao=mix(.28,1.,smoothstep(-.02,.13,m)); if(uZone>.001&&d<1.24){ float wob=(ns(q*9.)-.5)*.012,ln2=smoothstep(.0085,.0035,abs(m-.095+wob)); float gr2=smoothstep(.25,.6,ns(q*85.)*.6+ns(q*22.)*.5); c=mix(c,vec3(.86,.84,.78),ln2*gr2*uZone); r=mix(r,.9,ln2); } }
  else if(k>1.5&&k<2.5){ // Laufsteg: weisser Tanzboden mit Kratzern
    float sc=smoothstep(.55,.8,ns(vec2(vW.x*2.+vW.z*3.,vW.z*.7)))*smoothstep(.93,1.,ns(vec2(vW.x*70.+vW.z*20.,vW.z*6.))); c=vec3(.72,.7,.66)*(.94+.08*fbm(vW.xz*3.))-sc*.3; r=.3; }
  else if(k>2.5&&k<3.5){ // Porzellan mit Dekor
    vec2 q=vL.xy*9.+vL.z*4.; if(r>.3) f0=.03;
    if(uPat>.5&&uPat<1.5){ vec2 g=q*1.25; g.x+=.5*floor(mod(g.y,2.)); vec2 f=fract(g)-.5; float an=atan(f.y,f.x),l=length(f); float pet=smoothstep(.03,-.02,l-.25-.11*cos(an*5.+h1(floor(g))*6.))*smoothstep(.09,.12,l)+smoothstep(.07,.04,l); float vine=smoothstep(.07,.03,abs(sin(q.x*2.1+sin(q.y*1.7)*1.4))*.5); c=mix(c,vec3(.012,.04,.34),clamp(pet*.95+vine*.7*(1.-pet),0.,1.)); }
    else if(uPat>1.5&&uPat<2.5){ vec3 w=vor(q*1.5+fbm(q)*1.1); c=mix(vec3(.5,.62,.52),vec3(.01),smoothstep(.09,.03,w.y)*.92); r=.14; }
    else if(uPat>2.5&&uPat<3.5){ c=mix(c,vec3(.55,.02,.03),smoothstep(-.05,.05,sin(q.y*3.2))); }
    else if(uPat>3.5&&uPat<4.5){ c=vec3(.72,.74,.78); metal=.75; r=.16; }
    else if(uPat>8.5){ vec3 w=vor(q*.75+.4*fbm(q)); float s=smoothstep(.075,.045,w.y); c=mix(c,vec3(1.,.6,.14),s); r=mix(r,.25,s); metal=s; }
    if(r<.3) f0=.09; }
  else if(k>7.5&&k<8.5){ metal=1.; r=.13; vec2 q=vL.xy*13.; n=normalize(n+.55*vec3(fbm(q)-.5,fbm(q+7.)-.5,0.)+.25*vec3(ns(q*3.)-.5,ns(q*3.+5.)-.5,0.)); }
  else if(k>8.5){ vec3 w=vor(vL.xy*62.); vec3 j=vec3(h1(vec2(w.z,1.))-.5,h1(vec2(w.z,2.))-.5,0.); n=normalize(n+j*1.1); r=.16; f0=.35; c=vec3(.012); }
  if(k>5.5&&k<6.5){ float b=fract(vPh-uT*.75); o=vec4(c*e*(b<.45?1.:.16),1.); return; }
  if(k>6.5&&k<7.5){ o=vec4(c*e,1.); return; }
  vec3 L=normalize(uKey-vW); float nl=max(dot(n,L),0.),sh=shadow();
  if(k>3.5&&k<4.5) nl=nl*.75+.25*smoothstep(-.4,.6,dot(n,L));
  float cone=smoothstep(3.6,1.4,length(vW.xy-vec2(uAim.w,1.5))+max(0.,abs(vW.z)-1.6)*(k>1.5&&k<2.5?.22:.55))*.93+.07;
  float foc=mix(1.,smoothstep(.62,.28,length(vW.xy-uAim.xy))*1.25+.015,uAim.z);
  vec3 key=vec3(1.,.93,.82)*1.05*cone*foc*(uNoSh>.5?.55:1.);
  vec3 l2=normalize(vec3(-3.4,2.6,-1.2)-vW),l3=normalize(vec3(3.4,2.4,-1.)-vW); vec3 cA=vec3(.35,.6,1.)*.55*(1.-.9*uAim.z),cB=vec3(1.,.28,.42)*.55*(1.-.9*uAim.z);
  vec3 amb=mix(vec3(.028,.02,.022),vec3(.075,.065,.07),n.y*.5+.5)*mix(1.,.25,uAim.z)*ao;
  vec3 dif=c*(1.-metal)*(key*nl*sh+cA*max(dot(n,l2),0.)+cB*max(dot(n,l3),0.)+amb*2.2)*mix(.6,1.,ao);
  float nv=max(dot(n,v),0.),fr=f0+(1.-f0)*pow(1.-nv,5.)*(1.-r*.8); vec3 F=mix(vec3(fr),c,metal); if(k>8.5) F=vec3(1.,.72,.34)*fr*1.6;
  vec3 sp=F*env(reflect(-v,n),r)*mix(1.,.12+.88*foc*.6,uAim.z)*mix(.35,1.,ao)*(k<2.5||k>3.5?mix(1.,.12,r):1.);
  sp+=F*(key*spec(n,v,L,max(r,.08))*nl*sh*3.+cA*spec(n,v,l2,max(r,.15))*4.+cB*spec(n,v,l3,max(r,.15))*4.);
  if(k>7.5&&k<8.5) dif+=c*(key*nl*sh*.55+amb*2.); if(k>4.5&&k<5.5){ dif+=c*pow(1.-nv,3.)*.25*cone; sp*=.1; }
  vec3 col=dif+sp+c*(k>.5&&k<1.5?0.:e)+zg+uGlow*vec3(1.,.75,.4);
  if(k>1.5&&k<2.5){ vec2 u=gl_FragCoord.xy/uRes; vec2 w=vec2(ns(vW.xz*30.)-.5,ns(vW.xz*24.+9.)-.5)*.006; vec3 R=(texture(uRefl,u+w).rgb*2.+texture(uRefl,u+w+vec2(.004,.002)).rgb+texture(uRefl,u+w-vec2(.004,.003)).rgb)*.25; col=dif+R*(.05+.35*pow(1.-nv,4.)); }
  col=mix(col,vec3(.03,.012,.014)*(1.-.8*uAim.z),clamp((length(vW-uEye)-10.)*.03,0.,.35));
  o=vec4(col,1.); }`;
const VS_SH=COMMON+`layout(location=0) in vec3 aP; uniform mat4 uVP,uModel; void main(){ gl_Position=uVP*uModel*vec4(aP,1.); }`;
const FS_SH=COMMON+`void main(){}`;
const VS_Q=COMMON+`out vec2 u; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); u=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
const FS_BR=COMMON+`in vec2 u; out vec4 o; uniform sampler2D uA; void main(){ vec3 c=min(texture(uA,u).rgb,vec3(12.)); float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(.75,1.8,l),1.); }`;
const FS_BL=COMMON+`in vec2 u; out vec4 o; uniform sampler2D uA; uniform vec2 uD; void main(){ vec3 c=texture(uA,u).rgb*.227; c+=(texture(uA,u+uD*1.385).rgb+texture(uA,u-uD*1.385).rgb)*.316; c+=(texture(uA,u+uD*3.23).rgb+texture(uA,u-uD*3.23).rgb)*.07; o=vec4(c,1.); }`;
const FS_OUT=COMMON+`in vec2 u; out vec4 o; uniform sampler2D uA,uB,uC; uniform float uT,uPunch,uFade,uAsp;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
void main(){ vec2 d=u-.5; float a=uPunch*.012; vec3 c=vec3(texture(uA,u+d*a).r,texture(uA,u).g,texture(uA,u-d*a).b); c+=texture(uB,u).rgb*.38+texture(uC,u).rgb*.3;
 c*=1.15; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); vec2 q=d*vec2(min(1.,uAsp),1.); c*=1.-dot(q,q)*.85; c+=(h(u*913.+fract(uT))-.5)*.035; o=vec4(mix(c,vec3(.03,.02,.02),uFade),1.); }`;
const VS_PT=COMMON+`layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; uniform mat4 uVP; uniform float uH; out vec4 vC; void main(){ gl_Position=uVP*vec4(aP.xyz,1.); gl_PointSize=min(aP.w*uH/gl_Position.w,900.); vC=aC; }`;
const FS_PT=COMMON+`in vec4 vC; out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(0.,1.-d),2.); o=vec4(vC.rgb*a*vC.a,1.); }`;
const VS_TX=COMMON+`layout(location=0) in vec3 aP; layout(location=1) in vec2 aU; uniform mat4 uVP,uModel; out vec2 u; out vec3 w; void main(){ u=aU; vec4 q=uModel*vec4(aP,1.); w=q.xyz; gl_Position=uVP*q; }`;
const FS_TX=COMMON+`in vec2 u; in vec3 w; out vec4 o; uniform sampler2D uA; uniform float uK,uMode,uMirror; void main(){ if(uMirror>.5&&w.y<0.) discard; if(uMode<.5){ vec4 c=texture(uA,u); o=vec4(pow(c.rgb,vec3(2.2))*c.a*uK,0.); } else { float x=1.-abs(u.x*2.-1.); o=vec4(vec3(1.,.9,.75)*x*x*(1.-u.y)*(1.-u.y)*uK,0.); } }`;

class Renderer{
  constructor(cv){
    const gl=this.gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'}); if(!gl) throw new Error('webgl2');
    this.cv=cv; this.hdr=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
    const pr=(v,f)=>{const p=gl.createProgram();[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(([t,s])=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));gl.attachShader(p,x);});gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
      const u={};for(let k=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)-1;k>=0;k--){const n=gl.getActiveUniform(p,k).name;u[n.replace('[0]','')]=gl.getUniformLocation(p,n);}return {p,u};};
    this.main=pr(VS,FS);this.sh=pr(VS_SH,FS_SH);this.br=pr(VS_Q,FS_BR);this.bl=pr(VS_Q,FS_BL);this.fin=pr(VS_Q,FS_OUT);this.pt=pr(VS_PT,FS_PT);this.tx=pr(VS_TX,FS_TX);
    this.empty=gl.createVertexArray();
    // Schattenkarte
    const S=this.SS=1536;this.shT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.shT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,S,S);
    [[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(([a,b])=>gl.texParameteri(gl.TEXTURE_2D,a,b));
    this.shF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.shT,0);gl.drawBuffers([gl.NONE]);
    this.ptV=gl.createVertexArray();this.ptB=gl.createBuffer();gl.bindVertexArray(this.ptV);gl.bindBuffer(gl.ARRAY_BUFFER,this.ptB);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16);gl.bindVertexArray(null);
    this.w=this.h=0;
  }
  mesh(geo,dyn=false){const gl=this.gl,o={vao:gl.createVertexArray(),vb:gl.createBuffer(),ib:gl.createBuffer(),n:geo.i.length};
    gl.bindVertexArray(o.vao);gl.bindBuffer(gl.ARRAY_BUFFER,o.vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(geo.v),dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
    [[3,0],[3,12],[3,24],[3,36],[2,48]].forEach(([s,f],k)=>{gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,s,gl.FLOAT,false,56,f);});
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(geo.i),dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);gl.bindVertexArray(null);return o;}
  update(o,v,i){const gl=this.gl;gl.bindVertexArray(o.vao);gl.bindBuffer(gl.ARRAY_BUFFER,o.vb);gl.bufferData(gl.ARRAY_BUFFER,v,gl.DYNAMIC_DRAW);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,i,gl.DYNAMIC_DRAW);o.n=i.length;gl.bindVertexArray(null);}
  // Fläche mit Textur (Schild) oder Lichtkegel; pts: 4 Ecken links-unten gegen Uhrzeiger
  quad(pts){const gl=this.gl,v=gl.createVertexArray(),b=gl.createBuffer(),u=[[0,1],[1,1],[1,0],[0,0]],d=[];[0,1,2,0,2,3].forEach(k=>d.push(...pts[k],...u[k]));gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12);gl.bindVertexArray(null);return v;}
  tex(canvas,t=null){const gl=this.gl;t=t||gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return t;}
  target(w,h,depth){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,this.hdr?gl.RGBA16F:gl.RGBA8,w,h);[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(([a,b])=>gl.texParameteri(gl.TEXTURE_2D,a,b));
    const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);let d=null;if(depth){d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);}return {t,f,w,h,d};}
  resize(w,h){const gl=this.gl;w=Math.max(2,w|0);h=Math.max(2,h|0);if(w===this.w&&h===this.h)return;
    if(this.w){[this.res,this.rf,...this.bm].forEach(x=>{gl.deleteTexture(x.t);gl.deleteFramebuffer(x.f);if(x.d)gl.deleteRenderbuffer(x.d);});gl.deleteFramebuffer(this.ms);gl.deleteRenderbuffer(this.mc);gl.deleteRenderbuffer(this.md);}
    this.w=this.cv.width=w;this.h=this.cv.height=h;const fm=this.hdr?gl.RGBA16F:gl.RGBA8;
    const mx=Math.min(4,(gl.getInternalformatParameter(gl.RENDERBUFFER,fm,gl.SAMPLES)||[0])[0]||0);
    this.ms=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.ms);this.mc=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,this.mc);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,mx,fm,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,this.mc);
    this.md=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,this.md);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,mx,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,this.md);
    this.res=this.target(w,h);this.rf=this.target(Math.max(2,w>>1),Math.max(2,h>>1),true);const a=Math.max(2,w>>2),b=Math.max(2,h>>2),c=Math.max(2,w>>4),d=Math.max(2,h>>4);this.bm=[this.target(a,b),this.target(a,b),this.target(c,d),this.target(c,d)];}
  /* f: {cam,proj,eye,shVP,key,aim,t,cheer,caps,capR,list,quads,pts,punch,fade}
     list: {o,m,tint,pat,glow,cast,noSh,refl,noRefl} */
  render(f){const gl=this.gl,m=this.main;
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.shF);gl.viewport(0,0,this.SS,this.SS);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(this.sh.p);gl.uniformMatrix4fv(this.sh.u.uVP,false,f.shVP);
    for(const d of f.list)if(d.cast&&d.o.n){gl.uniformMatrix4fv(this.sh.u.uModel,false,d.m);gl.bindVertexArray(d.o.vao);gl.drawElements(gl.TRIANGLES,d.o.n,gl.UNSIGNED_INT,0);}
    const VP=M.mul(f.proj,f.cam.view),MV=M.all(f.proj,f.cam.view,M.s(1,-1,1));
    const scene=(vp,mirror,w,h)=>{
      gl.viewport(0,0,w,h);gl.clearColor(.008,.005,.006,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(m.p);const u=m.u;
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.shT);gl.uniform1i(u.uShadow,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,mirror?null:this.rf.t);gl.uniform1i(u.uRefl,1);
      gl.uniformMatrix4fv(u.uVP,false,vp);gl.uniformMatrix4fv(u.uSh,false,f.shVP);gl.uniform3fv(u.uEye,mirror?[f.eye[0],-f.eye[1],f.eye[2]]:f.eye);gl.uniform3fv(u.uKey,f.key);gl.uniform4fv(u.uAim,f.aim);gl.uniform1f(u.uT,f.t);gl.uniform1f(u.uCheer,f.cheer);gl.uniform2f(u.uRes,w,h);gl.uniform1f(u.uMirror,mirror?1:0);
      gl.uniform4fv(u.uCaps,f.caps);gl.uniform1fv(u.uCapR,f.capR);gl.uniform1i(u.uCapN,f.capR.length);gl.uniform1f(u.uZone,f.zone||0);
      for(const d of f.list){if(!d.o.n||(mirror&&d.noRefl))continue;gl.uniformMatrix4fv(u.uModel,false,d.m);gl.uniform3fv(u.uTint,d.tint||[1,1,1]);gl.uniform1f(u.uPat,d.pat||0);gl.uniform1f(u.uGlow,d.glow||0);gl.uniform1f(u.uNoSh,d.noSh?1:0);gl.bindVertexArray(d.o.vao);gl.drawElements(gl.TRIANGLES,d.o.n,gl.UNSIGNED_INT,0);}
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.useProgram(this.tx.p);gl.uniformMatrix4fv(this.tx.u.uVP,false,vp);gl.uniform1i(this.tx.u.uA,0);gl.uniform1f(this.tx.u.uMirror,mirror?1:0);gl.activeTexture(gl.TEXTURE0);
      for(const q of f.quads){gl.uniformMatrix4fv(this.tx.u.uModel,false,q.m||M.id());gl.uniform1f(this.tx.u.uK,q.k);gl.uniform1f(this.tx.u.uMode,q.t?0:1);gl.bindTexture(gl.TEXTURE_2D,q.t||null);gl.bindVertexArray(q.v);gl.drawArrays(gl.TRIANGLES,0,6);}
      if(!mirror&&f.pts.length){gl.useProgram(this.pt.p);gl.uniformMatrix4fv(this.pt.u.uVP,false,vp);gl.uniform1f(this.pt.u.uH,h*f.proj[5]*.5);gl.bindBuffer(gl.ARRAY_BUFFER,this.ptB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(f.pts),gl.DYNAMIC_DRAW);gl.bindVertexArray(this.ptV);gl.drawArrays(gl.POINTS,0,f.pts.length/8);}
      gl.disable(gl.BLEND);gl.depthMask(true);
    };
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.rf.f);scene(MV,true,this.rf.w,this.rf.h);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.ms);scene(VP,false,this.w,this.h);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.res.f);gl.blitFramebuffer(0,0,this.w,this.h,0,0,this.w,this.h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(this.empty);gl.activeTexture(gl.TEXTURE0);
    const pass=(p,src,dst,set)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,dst?dst.f:null);gl.viewport(0,0,dst?dst.w:this.w,dst?dst.h:this.h);gl.useProgram(p.p);gl.bindTexture(gl.TEXTURE_2D,src.t);gl.uniform1i(p.u.uA,0);if(set)set(p.u);gl.drawArrays(gl.TRIANGLES,0,3);};
    const [a,b,c,d]=this.bm;pass(this.br,this.res,a);
    pass(this.bl,a,b,u=>gl.uniform2f(u.uD,1/a.w,0));pass(this.bl,b,a,u=>gl.uniform2f(u.uD,0,1/a.h));
    pass(this.bl,a,c,u=>gl.uniform2f(u.uD,1/a.w,0));for(let k=0;k<2;k++){pass(this.bl,c,d,u=>gl.uniform2f(u.uD,1/c.w,0));pass(this.bl,d,c,u=>gl.uniform2f(u.uD,0,1/c.h));}
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,a.t);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,c.t);gl.activeTexture(gl.TEXTURE0);
    pass(this.fin,this.res,null,u=>{gl.uniform1i(u.uB,1);gl.uniform1i(u.uC,2);gl.uniform1f(u.uT,f.t);gl.uniform1f(u.uPunch,f.punch);gl.uniform1f(u.uFade,f.fade);gl.uniform1f(u.uAsp,this.w/this.h);});
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);
  }
}
