/* Alles Sichtbare: Scheibe, Figur, Porzellan-Rüstung, Messer, Hand, Publikum, Bühne. Masse in Metern. */
const BOARD={x:0,y:1.55,z:0,R:1.3,face:.06};
const J={head:[0,.75],neck:[0,.58],sh:[.17,.5],el:[.45,.6],ha:[.72,.72],hip:[.085,-.06],kn:[.25,-.47],ft:[.4,-.9]};
const mir=(p,s)=>[p[0]*s,p[1]];
// Verletzbare Zonen (2D auf der Scheibe): a, b, Radius
const FLESH=[{a:J.head,b:[0,.79],r:.105},{a:[0,.44],b:[0,.02],r:.135},{a:[-.12,.47],b:[.12,.47],r:.07}];
for(const s of [-1,1]) FLESH.push({a:mir(J.sh,s),b:mir(J.el,s),r:.05},{a:mir(J.el,s),b:mir(J.ha,s),r:.042},{a:mir(J.ha,s),b:mir([.775,.75],s),r:.045},{a:mir(J.hip,s),b:mir(J.kn,s),r:.075},{a:mir(J.kn,s),b:mir(J.ft,s),r:.055},{a:mir(J.ft,s),b:mir([.45,-.97],s),r:.05});
// Porzellanteile: schützen, zerbrechen einzeln
const PLATES=[
  {id:'ruff',a:[-.13,.6],b:[.13,.6],r:.055},{id:'chest',a:[0,.43],b:[0,.22],r:.165},{id:'skirt',a:[-.07,.0],b:[.07,.0],r:.165},
  ...[-1,1].flatMap(s=>[{id:'pad'+s,a:mir([.2,.52],s),b:mir([.25,.53],s),r:.088},{id:'arm'+s,a:mir([.5,.622],s),b:mir([.65,.689],s),r:.062},{id:'thigh'+s,a:mir([.13,-.17],s),b:mir([.215,-.38],s),r:.096},{id:'shin'+s,a:mir([.275,-.54],s),b:mir([.365,-.8],s),r:.076}])
];
const segd=(x,y,q)=>{const dx=q.b[0]-q.a[0],dy=q.b[1]-q.a[1],t=Math.max(0,Math.min(1,((x-q.a[0])*dx+(y-q.a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-q.a[0]-t*dx,y-q.a[1]-t*dy)-q.r;};

function buildScene(R){
  const G={},rnd=(()=>{let s=7;return()=>{s=(s*16807)%2147483647;return s/2147483647;};})(),pick=a=>a[rnd()*a.length|0];
  const F=BOARD.face, WHITE=hex('#D6D4CE'),SUIT=hex('#15131a'),SKIN=hex('#E0AC8C'),HAIR=hex('#E6D2A0'),HAIRD=hex('#7d6238');

  /* Zielscheibe */
  let g=new Geo(); const toZ=M.rx(Math.PI/2);
  g.add(P.lathe([[0,F],[1.0,F],[1.297,F],[1.3,F-.004]].map(p=>[p[0]||.0001,p[1]]).reverse(),72),{m:toZ,k:1});
  g.add(P.lathe([[1.3,-.06],[1.33,-.055],[1.345,0],[1.335,.07],[1.31,.085],[1.29,F]],72),{m:toZ,c:hex('#7d5a22'),r:.28});
  g.add(P.lathe([[.001,-.06],[1.3,-.06]],40),{m:toZ,c:[.05,.03,.02]});
  for(let k=0;k<36;k++){const a=k/36*Math.PI*2;g.add(P.sphere(8),{m:M.t(Math.cos(a)*1.322,Math.sin(a)*1.322,.088),s:[.017,.017,.017],c:[1,.72,.36],e:5,k:6,a:[k/3%1,0]});}
  // Riemen an Hand- und Fussgelenken
  for(const s of [-1,1]) for(const [x,y,a] of [[.685,.705,.42],[.385,-.86,-1.25]]) g.add(P.torus(.055,.014,18,6),{m:M.all(M.t(x*s,y,F+.05),M.rz(a*s),M.ry(Math.PI/2)),c:hex('#3a1d10'),r:.5});
  G.board=R.mesh(g);

  /* Gestell */
  g=new Geo(); const ME=hex('#2a2a2e');
  for(const s of [-1,1]){g.add(P.capsule([s*.95,0,-.55],[s*.12,1.55,-.22],.035),{c:ME,r:.3});g.add(P.capsule([s*.95,.03,-.55],[s*.95,.03,.25],.03),{c:ME,r:.3});}
  g.add(P.capsule([0,1.55,-.25],[0,1.55,-.05],.08),{c:ME,r:.25}); G.stand=R.mesh(g);

  /* Körper im schwarzen Anzug */
  g=new Geo(); const z=(p,r)=>[p[0],p[1],F+r];
  const T={c:SUIT,r:.6},SK={c:SKIN,r:.5,k:4};
  g.add(P.lathe([[.001,-.13],[.1,-.12],[.142,-.05],[.135,.04],[.115,.14],[.13,.27],[.152,.38],[.13,.47],[.07,.53],[.05,.56]],26),{m:M.t(0,0,F+.1),s:[1,1,.72],c:SUIT,r:.3,k:9});g.add(P.lathe([[.001,-.13],[.102,-.125],[.146,-.05],[.139,.03],[.13,.045]],26),{m:M.t(0,0,F+.1),s:[1,1,.74],...T});g.add(P.torus(.137,.009,30,6),{m:M.all(M.t(0,.028,F+.1),M.rx(Math.PI/2)),s:[1,.74,1],c:[.02,.012,.01],r:.4});
  g.add(P.capsule([0,.52,F+.1],[0,.66,F+.1],.045),{c:SKIN,r:.5,k:4});
  for(const s of [-1,1]){
    const m=(p,r)=>z(mir(p,s),r);
    g.add(P.capsule(m(J.sh,.1),m(J.el,.075),.05,.042),SK);g.add(P.capsule(m(J.sh,.1),m([.31,.55],.088),.061,.056),{c:SUIT,r:.3,k:9});g.add(P.capsule(m(J.el,.075),m(J.ha,.06),.043,.03),SK);
    g.add(P.capsule(m(J.hip,.1),m(J.kn,.1),.08,.056),T);g.add(P.capsule(m(J.kn,.1),m([.375,-.835],.075),.058,.05),T);g.add(P.capsule(m(J.kn,.1),m(J.ft,.07),.05,.032),SK);
    g.add(P.capsule(m([.4,-.925],.055),[.45*s,-.985,F+.13],.034,.026),SK);for(let f=0;f<5;f++)g.add(P.sphere(8),{m:M.t(.475*s-f*.0125*s,-.985-f*.007,F+.153),s:f?[.0085,.012,.014]:[.013,.015,.016],...SK});
    // Hand: Teller plus gespreizte Finger
    g.add(P.sphere(12),{m:M.all(M.t(.76*s,.735,F+.05),M.rz(.42*s)),s:[.042,.034,.02],c:SKIN,r:.5,k:4});
    for(let f=0;f<4;f++){const a=.05+f*.27,q=[.785*s,.722+f*.014];g.add(P.capsule([q[0],q[1],F+.05],[q[0]+Math.cos(a)*.055*s,q[1]+Math.sin(a)*.055,F+.055],.0095,.0075,8),{c:SKIN,r:.5,k:4});}
    g.add(P.capsule([.74*s,.76,F+.055],[.735*s,.805,F+.07],.011,.009,8),{c:SKIN,r:.5,k:4});
  }
  G.body=R.mesh(g);

  /* Kopf (Ursprung: Kopfmitte) */
  g=new Geo();
  const sk={c:SKIN,r:.48,k:4};
  g.add(P.lathe([[.001,-.135],[.035,-.13],[.062,-.105],[.082,-.06],[.094,0],[.098,.05],[.088,.1],[.055,.135],[.001,.147]],28),{s:[1,1,1.04],...sk});
  g.add(P.sphere(12),{m:M.t(0,-.012,.105),s:[.015,.019,.02],...sk});g.add(P.capsule([0,.035,.092],[0,-.005,.107],.009,.012,10),sk);
  for(const s of [-1,1]){
    g.add(P.sphere(12),{m:M.t(.097*s,.0,0),s:[.012,.028,.02],...sk});
    g.add(P.sphere(16),{m:M.t(.037*s,.028,.076),s:[.0225,.019,.02],c:[.86,.84,.8],r:.12});
    g.add(P.torus(.023,.0045,16,6,Math.PI),{m:M.all(M.t(.037*s,.029,.085),M.s(1,.82,1)),c:hex('#6d3a35'),r:.6});
    g.add(P.capsule([.018*s,.063,.094],[.058*s,.069,.08],.0058,.004,8),{c:hex('#8d6d3c'),r:.8});
    g.add(P.sphere(12),{m:M.t(.056*s,-.027,.074),s:[.021,.016,.008],c:hex('#DB9580'),r:.6,k:4});
  }
  g.add(P.sphere(24,.5,1),{m:M.all(M.t(0,.03,-.016),M.rx(-.5)),s:[.1035,.122,.116],c:HAIRD,r:.6});
  g.add(P.sphere(24,.62,1),{m:M.all(M.t(0,.038,-.006),M.rx(-.22)),s:[.106,.122,.112],c:HAIR,r:.5});
  for(let k=0;k<95;k++){const t=k*2.39996,q=Math.sqrt((k+.5)/95),x=Math.cos(t)*q,z=Math.sin(t)*q,y=Math.sqrt(Math.max(0,1-q*q*.86)),p=[x*.1,.045+y*.115-(z>0?z*.012:0),-.008+z*.108],d=V.norm([x*.6+Math.sin(k*7.1)*.55,y*.8+.25,z*.6+.35+Math.cos(k*5.3)*.5]),l=.026+.016*Math.abs(Math.sin(k*3.7));if(z>.75&&p[1]<.1)continue;g.add(P.capsule(p,V.add(p,V.mul(d,l)),.0125,.003,6),{c:V.mix(HAIRD,HAIR,.55+.45*Math.abs(Math.sin(k*1.9))),r:.5});}
  for(const s of [-1,1])for(const yy of [0,-.011])g.add(P.torus(.0095,.0018,14,5),{m:M.all(M.t(.1*s,-.034+yy,.004),M.ry(.5)),c:[.8,.8,.82],r:.12,k:8});
  G.head=R.mesh(g);
  G.pupil=R.mesh(new Geo().add(P.sphere(14),{s:[.0115,.0115,.005],c:hex('#2c5fa8'),r:.08}).add(P.sphere(12),{m:M.t(0,0,.0025),s:[.0062,.0062,.004],c:[.004,.004,.004],r:.05}).add(P.sphere(8),{m:M.t(.004,.004,.0062),s:[.0022,.0022,.001],c:[1,1,1],e:1.5}));
  G.lid=R.mesh(new Geo().add(P.sphere(16),{s:[.0245,.021,.0215],c:SKIN,r:.5,k:4}));
  G.mouth=R.mesh(new Geo().add(P.sphere(16),{s:[1,1,.4],c:[.09,.012,.015],r:.3}).add(P.torus(1,.24,20,8),{s:[1,1,.8],c:hex('#B9615A'),r:.4}).add(P.box(1.25,.3,.2),{m:M.t(0,.62,.25),c:[.8,.78,.72],r:.2}));

  /* Porzellan-Rüstung, frei erfunden. Das Dekor kommt aus dem Shader (uPat). */
  const por={c:WHITE,r:.09,k:3},scale=(g,x,y,zz,ax,w,h)=>g.add(P.sphere(12),{m:M.all(M.t(x,y,zz),M.ry(ax),M.rx(-.28)),s:[w,h,.011],...por});
  G.plate={};const mk=(id,f)=>{const q=new Geo();f(q);G.plate[id]=R.mesh(q);};
  mk('ruff',q=>q.add(P.lathe([[.052,.0],[.09,.006],[.135,.012],[.18,.02],[.176,-.008],[.13,-.012],[.052,-.012]],120,(t,u)=>Math.sin(t*20)*.02*Math.min(1,u*2.4)*(u<.95?1:.3)),{m:M.all(M.t(0,.59,F+.11),M.rx(.5)),s:[1,1.3,.8],...por}));
  mk('chest',q=>{for(let r=0;r<7;r++){const y=.47-r*.052,w=.158-Math.abs(r-1.5)*.007,n=7;for(let k=0;k<n;k++){const a=((k+(r%2?.5:0))/(n-.5)-.5)*2.7;scale(q,Math.sin(a)*w,y,F+.1+Math.cos(a)*w*.8,a,.035,.041);}}});
  mk('skirt',q=>{for(let r=0;r<5;r++){const y=.07-r*.05,w=.142+r*.018,n=8;for(let k=0;k<n;k++){const a=((k+(r%2?.5:0))/(n-.5)-.5)*2.9;scale(q,Math.sin(a)*w,y,F+.1+Math.cos(a)*w*.75,a,.036,.042);}}});
  for(const s of [-1,1]){
    mk('pad'+s,q=>{for(let k=0;k<3;k++){const w=.1-k*.017;q.add(P.lathe([[.001,.062],[w*.5,.054],[w*.86,.03],[w,-.004],[w*1.07,-.013],[w,-.017],[w*.8,.02],[.001,.05]],26),{m:M.all(M.t(s*(.235+k*.036),.53-.004*k,F+.105),M.rz(-s*(.75+k*.12)),M.t(0,-.02*k,0)),...por});}});
    const shell=(id,a,b,r1,r2)=>mk(id+s,q=>{const A=z(mir(a,s),.095),B=z(mir(b,s),.085),L=V.len(V.sub(B,A)),m=P.along(A,B),pr=[[r1*.8,0],[r1*1.1,-.004],[r1*1.14,.006],[r1*1.02,.018]];for(let k=1;k<6;k++){const t=k/6;pr.push([(r1+(r2-r1)*t)*(1+.08*Math.sin(t*Math.PI)),.018+(L-.036)*t]);}pr.push([r2*1.02,L-.018],[r2*1.16,L-.006],[r2*1.12,L+.004],[r2*.8,L]);q.add(P.lathe(pr,26),{m,...por});});
    shell('arm',[.49,.617],[.655,.691],.056,.047);shell('thigh',[.13,-.15],[.222,-.4],.094,.075);shell('shin',[.268,-.52],[.372,-.82],.07,.055);
  }

  /* Messer nach Julians Form, Spitze im Ursprung, Griff nach +x */
  g=new Geo();{
    const S=.42/75,st=[[0,0,0],[3,1.9,1.9],[6,3.8,3.6],[10,5.8,5.4],[14,7,6.6],[18,7.2,7],[22,6.6,6.6],[26,5.6,5.6],[30,5,4.8],[33,5.4,4.2],[35.5,8.2,4],[37.5,9.4,3.9],[39.5,8.4,3.9],[42,5.6,4.1],[46,5.2,4.9],[51,6.8,6.6],[56,8.7,8.5],[61,9.9,9.8],[66,10,10],[70,8.8,8.8],[73,5.9,5.9],[74.6,2.5,2.5],[75,0,0]],n=14,p=[],nn=[],ix=[];
    st.forEach(([x,ht,hb],a)=>{const h=Math.min(ht,hb),th=Math.max(.02,Math.min(h*.42,1.5+x/75*2.6));for(let b=0;b<=n;b++){const t=b/n*Math.PI*2,c=Math.cos(t),s=Math.sin(t);p.push(x*S,c*(c>0?ht:hb)*S,s*th*S*(1-.35*Math.abs(c)));nn.push(0,0,0);if(a<st.length-1&&b<n){const q=a*(n+1)+b;ix.push(q,q+n+1,q+1,q+1,q+n+1,q+n+2);}}});
    g.add(P.fixN({p,n:nn,i:ix}),{c:hex('#DAD5CC'),r:.62});for(const s of [-1,1])g.add(P.sphere(8),{m:M.t(37.5*S,.01,s*.0095),s:[.008,.008,.002],c:[.02,.02,.02],r:.9});}
  G.knife=R.mesh(g);

  /* Hand mit schwarzem Handschuh und Porzellan-Manschette (Ursprung: Faust) */
  g=new Geo();{const gl={c:hex('#17151a'),r:.55};
    g.add(P.sphere(16),{m:M.all(M.t(.028,-.008,.0),M.rz(.2)),s:[.045,.054,.034],...gl});
    for(let k=0;k<4;k++){const y=.036-k*.024;g.add(P.capsule([.05,y,-.028],[.004,y+.004,-.042],.0165,.0155,10),gl);g.add(P.capsule([.004,y+.004,-.042],[-.028,y+.002,-.018],.0155,.014,10),gl);g.add(P.capsule([-.028,y+.002,-.018],[-.016,y,.014],.012,.011,10),gl);}
    g.add(P.capsule([.045,.0,.03],[.012,.034,.04],.017,.015,10),gl);g.add(P.capsule([.012,.034,.04],[-.012,.066,.032],.015,.0125,10),gl);
    g.add(P.capsule([.045,-.04,.0],[.12,-.5,.16],.036,.06,18),{c:hex('#0d0c0f'),r:.5});
    g.add(P.lathe([[.034,0],[.056,-.004],[.06,.004],[.054,.016],[.058,.06],[.068,.1],[.078,.108],[.074,.114],[.05,.1]],30),{m:P.along([.056,-.085,.012],[.12,-.5,.16]),c:WHITE,r:.09,k:3});}
  G.hand=R.mesh(g);

  /* Fliegende Untertasse */
  G.saucer=R.mesh(new Geo().add(P.lathe([[.001,-.018],[.05,-.018],[.055,-.01],[.12,.012],[.175,.034],[.18,.04],[.172,.041],[.11,.022],[.05,.003],[.001,.003]],40),{m:M.rx(Math.PI/2),...por}));

  /* Bühne: Laufsteg, Lichtleisten, Vorhang, Traversen */
  g=new Geo();
  G.floor=R.mesh(new Geo().add(P.box(2.0,.001,15),{m:M.t(0,-.0005,4.7),k:2,r:.3}));
  g.add(P.box(2.4,.49,15.4),{m:M.t(0,-.251,4.7),c:[.01,.01,.012],r:.5});
  for(const s of [-1,1]) g.add(P.box(.03,.014,15),{m:M.t(s*1.03,.001,4.7),c:[.3,.3,.32],r:.3});
  g.add(P.box(24,.02,30),{m:M.t(0,-.52,5),c:[.012,.009,.01],r:.8});
  {const p=[],n=[],ix=[],W=170,H=6;for(let y=0;y<=H;y++)for(let x=0;x<=W;x++){const u=x/W*12-6,f=Math.sin(u*7.3)+.45*Math.sin(u*16.1+1)+.3*Math.sin(u*3.1);p.push(u,-.5+y/H*6,-1.75+f*.13*(1.1-y/H*.35));n.push(0,0,1);if(x<W&&y<H){const q=y*(W+1)+x;ix.push(q,q+1,q+W+1,q+1,q+W+2,q+W+1);}}g.add(P.fixN({p,n,i:ix}),{c:hex('#3d080c'),r:.95,k:5});}
  for(const zz of [1.2,4.2,7.2]) for(const yy of [4.7,4.95]) g.add(P.capsule([-5,yy,zz],[5,yy,zz],.025,.025,6),{c:[.03,.03,.034],r:.4});
  for(let k=-2;k<=2;k++) g.add(P.lathe([[.05,.2],[.09,.16],[.1,0],[.085,0]],14),{m:M.all(M.t(k*1.1,4.55,1.2),M.rx(-.5)),c:[.02,.02,.024],r:.4});
  // Podeste fürs Publikum
  for(const s of [-1,1]) for(let r=0;r<3;r++) g.add(P.box(.78,.42+r*.26,13),{m:M.t(s*(1.95+r*.78),-.5+(.42+r*.26)/2,4.6),c:[.016,.013,.015],r:.7});
  G.stage=R.mesh(g);
  // Glühbirnen ums Schild
  g=new Geo();const SW=3.0,SH=.62,SY=3.42,SZ=-1.28;
  g.add(P.box(SW+.2,SH+.2,.08),{m:M.t(0,SY,SZ-.06),c:hex('#1a0809'),r:.85});
  {let k=0;const b=(x,y)=>g.add(P.sphere(8),{m:M.t(x,SY+y,SZ),s:[.022,.022,.022],c:[1,.72,.36],e:5,k:6,a:[(k++%3)/3,0]});const w=SW/2+.05,h=SH/2+.05;for(let x=-w;x<=w+.01;x+=.113){b(x,h);b(x,-h);}for(let y=-h+.12;y<h-.05;y+=.12){b(-w,y);b(w,y);}}
  G.sign=R.mesh(g);
  G.signQ=R.quad([[-SW/2,SY-SH/2,SZ],[SW/2,SY-SH/2,SZ],[SW/2,SY+SH/2,SZ],[-SW/2,SY+SH/2,SZ]]);
  G.hahaQ=R.quad([[-3.3,2.0,-1.3],[-1.6,2.35,-1.3],[-1.75,3.2,-1.3],[-3.45,2.85,-1.3]]);
  G.beams=[[-2.2,-.25],[2.2,.25],[0,0]].map(([x,q])=>R.quad([[q-1.15,.0,.35],[q+1.15,.0,.35],[x+.05,4.5,1.2],[x-.05,4.5,1.2]]));

  /* Publikum: Modeleute, sitzend, manche filmen */
  g=new Geo(); G.phones=[]; const CL=['#141012','#1C1A22','#2F3E63','#E8E2D6','#5B1F23','#3B3632','#0f0e10','#8d8a86','#b7a26a','#20303a'],HA=['#C9C6C0','#E3D3A8','#B5562E','#2A1B14','#5A3A22','#151012','#8E6A3E','#d64f7a'],SKN=['#E9C9A8','#D8AE88','#B98760','#F0D5BC','#8C5E3C','#5d3a25'];
  for(const s of [-1,1]) for(let r=0;r<3;r++) for(let k=0;k<19;k++){
    const x=s*(1.95+r*.78+(rnd()-.5)*.1),zz=-.95+k*.6+(r%2)*.25+(rnd()-.5)*.1,y0=-.08+r*.26,ph=rnd(),A={a:[ph,1]},B={a:[ph,2]};
    const yaw=-s*Math.PI/2+(s*(.35+rnd()*.35))*(zz>0?-1:.2),m=M.all(M.t(x,y0,zz),M.ry(yaw)),c=hex(pick(CL)),h=hex(pick(HA)),sn=hex(pick(SKN)),sz=.94+rnd()*.12;
    const put=(q,o)=>g.add(q,{m,s:[sz,sz,sz],...o});
    put(P.lathe([[.001,-.02],[.15,.0],[.15,.12],[.14,.28],[.165,.42],[.13,.5],[.05,.54]],10),{c,r:.6,...A});
    if(r<2) for(const q of [-1,1]){put(P.capsule([q*.07,.05,.05],[q*.085,.06,.4],.07,.055,6),{c,r:.6,...A});put(P.capsule([q*.085,.06,.4],[q*.08,-.36,.42],.05,.035,6),{c,r:.6,a:[ph,0]});}
    put(P.capsule([0,.5,0],[0,.6,.01],.045,.045,6),{c:sn,k:4,...A});
    g.add(P.sphere(10),{m:M.mul(m,M.t(0,.71*sz,.02)),s:[.088,.115,.1],c:sn,r:.5,k:4,...A});
    for(const q of [-1,1])g.add(P.sphere(6),{m:M.mul(m,M.t(q*.033,.715*sz,.113)),s:[.013,.012,.008],c:[.01,.008,.008],r:.1,...A});g.add(P.sphere(6),{m:M.mul(m,M.t(0,.69*sz,.12)),s:[.012,.016,.014],c:sn,k:4,...A});g.add(P.sphere(6),{m:M.mul(m,M.t(0,.65*sz,.103)),s:[.024,.009+rnd()*.012,.01],c:hex('#8a2f33'),r:.4,...A});const long=rnd()<.5;g.add(P.sphere(10,.5,1),{m:M.all(m,M.t(0,.725*sz,-.012),M.rx(-.42)),s:[.101,.126,.12],c:h,r:.45,...A});
    if(long) g.add(P.sphere(8),{m:M.mul(m,M.t(0,.62*sz,-.055)),s:[.1,.16,.06],c:h,r:.45,...A});
    if(rnd()<.35) g.add(P.box(.165,.042,.03),{m:M.mul(m,M.t(0,.735*sz,.108)),c:[.006,.006,.008],r:.06,...A});
    if(rnd()<.1) g.add(P.lathe([[.19,0],[.1,.012],[.09,.09],[.001,.1]],18),{m:M.mul(m,M.t(0,.8*sz,.0)),c:hex(pick(CL)),r:.5,...A});
    if(rnd()<.34){ // Handy hoch
      for(const q of [-1,1]) put(P.capsule([q*.15,.42,.03],[q*.05,.6,.3],.035,.028,6),{c,r:.6,...A});
      g.add(P.box(.075,.145,.01),{m:M.mul(m,M.t(0,.68*sz,.31)),c:[.01,.01,.012],r:.2,...A});g.add(P.box(.066,.13,.002),{m:M.mul(m,M.t(0,.68*sz,.303)),c:[.45,.6,1],e:.9,k:7,...A});G.phones.push(M.pt(m,[0,.73*sz,.33]).slice(0,3));
    } else for(const q of [-1,1]){put(P.capsule([q*.155,.42,.02],[q*.13,.2,.2],.036,.03,6),{c,r:.6,...B});put(P.sphere(6),{m:M.mul(m,M.t(q*.1,.2,.25)),s:[.035,.035,.035],c:sn,k:4,...B});}
  }
  G.crowd=R.mesh(g);
  G.shards=R.mesh(new Geo(),true);
  G.signT=R.tex(signCanvas());G.hahaT=R.tex(hahaCanvas());
  document.fonts&&Promise.all([document.fonts.load("700 80px 'Archivo Narrow'",'PORCELAIN'),document.fonts.load("150px 'Neonderthaw'",'HAHA')]).then(()=>{R.tex(signCanvas(),G.signT);R.tex(hahaCanvas(),G.hahaT);}).catch(()=>{});
  return G;
}
function signCanvas(){const c=document.createElement('canvas');c.width=1024;c.height=212;const x=c.getContext('2d');let s=150;x.font=`700 ${s}px 'Archivo Narrow','Arial Narrow',Arial,sans-serif`;const w=x.measureText('PORCELAIN CATWALK').width;s*=960/w;x.font=`700 ${Math.min(150,s)}px 'Archivo Narrow','Arial Narrow',Arial,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.shadowColor='#FFAE4A';x.shadowBlur=26;x.fillStyle='#FFE3B0';x.fillText('PORCELAIN CATWALK',512,112);return c;}
function hahaCanvas(){const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');let s=190;x.font=s+"px 'Neonderthaw',cursive";s*=Math.min(1,400/x.measureText('HAHA').width);x.font=s+"px 'Neonderthaw',cursive";x.textAlign='center';x.textBaseline='middle';x.shadowColor='#FF2F92';x.shadowBlur=30;x.fillStyle='#FF7DBB';x.fillText('HAHA',256,128);x.shadowBlur=10;x.fillText('HAHA',256,128);return c;}
