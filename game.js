/* Spielregeln, Eingabe, Kamera, Anzeige */
(()=>{
const $=id=>document.getElementById(id),cv=$('cv'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let R,G;
try{R=new Renderer(cv);G=buildScene(R);}catch(e){console.error(e);$('noGl').hidden=false;$('ov').hidden=true;return;}
const rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};

/* ---------- Looks (Runden) ---------- */
const LEVELS=5,LOOKS=[
  {name:'Bisque',w:.42,D:4.3,need:150,say:'Land your knives inside the chalk line.'},
  {name:'Blue Onion',w:.8,D:5.3,need:220,say:'One step back. The wheel turns faster.'},
  {name:'Crackle',w:0,A:1.7,B:1.2,D:6.4,need:270,say:'Further back. Now it swings both ways.'},
  {name:'Circus Stripe',w:.65,X:.5,D:7.5,need:310,say:'Even further. The whole wheel walks.'},
  {name:'Blackout',w:.7,dark:1,D:8.6,need:340,say:'Lights out. Your aim is the only spotlight.'}
];
const lookOf=n=>{const l=LOOKS[(n-1)%LOOKS.length],c=Math.floor((n-1)/LEVELS);return {...l,pat:(n-1)%LEVELS,w:l.w*(1+.35*c),B:(l.B||0)*(1+.2*c),X:(l.X||0)+.15*c,D:c?Math.min(10.5,8.6+c*.4+(n-1)%LEVELS*.15):l.D,need:l.need+c*90,knives:n<4?7:6};};
const needOf=n=>look.need;let KNIVES=7,FLY=.37,camD=4.3;
const setD=D=>{FLY=D/11.6;};
/* ---------- Zustand ---------- */
let state='title',gt=0,rt=0,ts=1,tsT=1,n=1,look=lookOf(1),t0=0,rot0=0,dir=1,score=0,pts=0,knives=KNIVES,mult=1,reload=0,throwA=0;
let stuck=[],loose=[],flying=null,saucer=null,saucerAt=1e9,plates={},shards=[],dust=[],flashes=[],shardsDirty=true;
let introT=0,zoneF=0,zone=0,cheer=0,shake=0,punch=0,dark=0,zoom=0,zoomAt=[0,1.5,0],fear=0,scream=0,blink=2,wob=0,overT=0,heartAt=0,clinkAt=0,best=0,quake=0;
try{best=+localStorage.getItem('pc-best')||0;}catch(e){}
const aim={x:.0,y:1.55,on:false},ret={x:0,y:1.55};
function freshPlates(missing=0){plates={};PLATES.forEach((p,i)=>plates[p.id]={on:true,pat:look.pat,s:0,at:gt+.5+i*.09,rung:false});[...PLATES].sort(()=>Math.random()-.5).slice(0,missing).forEach(p=>plates[p.id].on=false);}
freshPlates();

/* Drehung ist eine reine Funktion der Spielzeit, so lässt sich der Einschlag schon beim Wurf berechnen */
function wheel(t){const q=t-t0;return {rot:rot0+dir*look.w*q+(look.A||0)*Math.sin((look.B||0)*q),x:(look.X||0)*Math.sin(q*.75)};}
const toLocal=(x,y,w)=>{const dx=x-w.x,dy=y-BOARD.y,c=Math.cos(-w.rot),s=Math.sin(-w.rot);return [dx*c-dy*s,dx*s+dy*c];};
const toWorld=(p,w,z=0)=>{const c=Math.cos(w.rot),s=Math.sin(w.rot);return [w.x+p[0]*c-p[1]*s,BOARD.y+p[0]*s+p[1]*c,z];};
function judge(x,y,w){
  const p=toLocal(x,y,w); if(Math.hypot(...p)>BOARD.R-.015) return {k:'miss',p};
  const cl=stuck.find(s=>Math.hypot(s.p[0]-p[0],s.p[1]-p[1])<.052); if(cl) return {k:'clash',p,cl};
  let pl=null,pd=9;for(const q of PLATES)if(plates[q.id].on){const d=segd(p[0],p[1],q);if(d<pd){pd=d;pl=q;}}
  if(pd<0) return {k:'plate',p,pl,d:pd};
  const fd=Math.min(...FLESH.map(q=>segd(p[0],p[1],q))); if(fd<-.008) return {k:'flesh',p,d:fd};
  return {k:'stick',p,d:Math.max(0,Math.min(fd,pd))};
}
function saucerPos(t){const q=(t-saucer.t0)/saucer.T;return q<0||q>1?null:[saucer.s*(2.5-5*q),1.05+5.2*q*(1-q),1.7];}

/* ---------- Kamera ---------- */
let cam,proj,eye=[0,1.62,5.1],half=[.34,.34],VP;
function camera(){
  const as=R.w/R.h,D=camD,port=as<.85;let hh=Math.min(.78,Math.max(.44,.345/as))*(port?1-.055*clamp(D-4.3,0,5):1);
  const w=wheel(gt);let e=[w.x*.45+Math.sin(rt*.6)*.018,1.62+Math.sin(rt*.9)*.012+(state==='intro'?Math.abs(Math.sin(rt*7))*.025:0),D],at=[w.x*.45,port?1.62-.075*D:1.86-.012*D,0];
  if(state==='title'){const q=rt*.22;e=[Math.sin(q)*(port?.7:1.7),1.35+.25*Math.sin(q*.7),port?5.3:4.5];at=[0,port?.95:1.2,0];hh=port?hh:.48;}
  if(state==='over'||state==='won'){const q=ease(overT/4);e=V.mix(e,[.7,1.5,4.2],q);at=V.mix(at,[0,1.5,0],q);}
  const z=ease(zoom);if(z>0&&!calm){at=V.mix(at,zoomAt,z*.75);hh*=1-.38*z;e=V.mix(e,[e[0],e[1],Math.min(e[2],3.9)],z);}
  if(shake>0&&!calm){e=V.add(e,[rand(-1,1)*shake*.05,rand(-1,1)*shake*.05,0]);}
  eye=e;cam=M.cam(e,at);proj=M.persp(2*Math.atan(hh),as,.08,40);half=[hh*as,hh];VP=M.mul(proj,cam.view);
}
const project=p=>{const q=M.pt(VP,p),r=cv.getBoundingClientRect();return [(q[0]/q[3]*.5+.5)*r.width,(.5-q[1]/q[3]*.5)*r.height];};
function unproject(px,py){const r=cv.getBoundingClientRect(),nx=(px/r.width*2-1)*half[0],ny=(1-py/r.height*2)*half[1],d=M.dir(cam.world,[nx,ny,-1]),t=(.12-eye[2])/d[2];return [eye[0]+d[0]*t,eye[1]+d[1]*t];}

/* ---------- Anzeige ---------- */
function pop(txt,p,cls=''){const [x,y]=project(p),d=document.createElement('div');d.className='pop '+cls;d.textContent=txt;const w=cv.clientWidth;d.style.left=clamp(x,70,w-70)+'px';d.style.top=clamp(y,90,cv.clientHeight-60)+'px';$('fx').appendChild(d);setTimeout(()=>d.remove(),1500);}
function say(txt,ms=1600){const p=toWorld([0,1.0],wheel(gt)),[x,y]=project(p),b=$('bubble');b.textContent=txt;b.style.left=clamp(x+46,90,cv.clientWidth-90)+'px';b.style.top=clamp(y-34,96,cv.clientHeight-120)+'px';b.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>b.classList.remove('on'),ms);}
function hud(){
  $('hLook').textContent=`Level ${n}`;$('hName').textContent=`${look.name}, ${look.D.toFixed(1)} m`;$('hScore').textContent=score;$('hMult').textContent=mult>1?`×${mult%1?mult.toFixed(1):mult}`:'';
  $('pips').innerHTML=Array.from({length:LEVELS},(_,i)=>`<i class="${i+1<n?'done':i+1===n||n>LEVELS&&i===LEVELS-1?'now':''}"></i>`).join('');
  const q=needOf(n),left=Math.max(0,q-pts);$('bar').style.width=clamp(pts/q,0,1)*100+'%';$('meter').setAttribute('aria-valuenow',Math.round(clamp(pts/q,0,1)*100));
  $('goal').textContent=state==='title'?'':left>0?`Applause ${pts} of ${q}, ${knives} ${knives===1?'knife':'knives'} left`:'Level cleared!';$('goal').classList.toggle('hot',left>0&&knives>0&&left/knives>75);
  $('kn').innerHTML=Array.from({length:KNIVES},(_,i)=>`<svg viewBox="0 0 75 21" class="${i<knives?'':'off'}" aria-hidden="true"><path d="M0 11C9 3 20 3 30 6 34 6 35 1 38 1 41 1 41 6 45 6 56 1 73-1 75 11 73 22 56 20 45 15 34 15 32 15 30 16 20 19 9 19 0 11Z"/></svg>`).join('');$('kn').setAttribute('aria-label',`${knives} knives left`);
}
function yawnCrowd(k){Snd.yawn();for(let i=0;i<k;i++)setTimeout(()=>{const p=pick(G.phones);pop(pick(['Yaaawn','Zzz','Boring!','Yaaawn']),[p[0],p[1]+.25,Math.min(p[2],camD-2.4)],'yawn');},i*170);const m=$('meter');m.classList.remove('shake');void m.offsetWidth;m.classList.add('shake');}
function card(a,b,c){$('cdA').textContent=a;$('cdB').textContent=b;$('cdC').textContent=c;const e=$('card');e.classList.remove('on');void e.offsetWidth;e.classList.add('on');}

/* ---------- Partikel ---------- */
function smash(p,cnt,cols,pow=1){for(let i=0;i<cnt;i++)shards.push({p:[p[0]+rand(-.07,.07),p[1]+rand(-.07,.07),p[2]+rand(0,.05)],v:[rand(-1.5,1.5)*pow,rand(-.4,2.4)*pow,rand(.2,2.4)*pow],r:[rand(0,6),rand(0,6)],w:[rand(-12,12),rand(-12,12)],s:rand(.012,.042),c:pick(cols),f:rand(.5,1.5),rest:false});if(shards.length>340)shards.splice(0,shards.length-340);
  for(let i=0;i<cnt*.8;i++)dust.push({p:[...p],v:[rand(-.7,.7),rand(-.3,.9),rand(0,.9)],l:rand(.4,1),s:rand(.04,.16),c:[.9,.85,.78]});}
function puff(p,cnt,c){for(let i=0;i<cnt;i++)dust.push({p:[...p],v:[rand(-1,1),rand(-.6,1.1),rand(.2,1.4)],l:rand(.2,.6),s:rand(.01,.035),c});}
function snap(k){for(let i=0;i<k;i++)flashes.push({p:pick(G.phones),d:rand(0,.9),l:1});}
const COL={0:['#F2F0EA','#F2F0EA','#D9D3C8'],1:['#F2F0EA','#F2F0EA','#23408F'],2:['#A9B8A6','#8FA08C','#1b1a1a'],3:['#F2F0EA','#B01D20'],4:['#c9ccd2','#8f939b','#eef0f4'],9:['#F2F0EA','#E0A63C']};
for(const k in COL)COL[k]=COL[k].map(hex);const GREY=[hex('#CFCAC1'),hex('#A9A39A')];

/* ---------- Wurf ---------- */
function handPos(){const port=half[0]<.33;return {p:[Math.min(.36,half[0]*(port?.6:.62)),-half[1]*(port?.8:.78),-1],s:port?.8:1};}
function throwKnife(){
  if(state!=='play'||flying||reload>0||knives<=0)return;
  const T=[ret.x,ret.y,BOARD.face],h=handPos(),S=M.pt(cam.world,[h.p[0],h.p[1]+.3*h.s,h.p[2]]).slice(0,3),t1=gt+FLY;
  let res=judge(T[0],T[1],wheel(t1)),end=1;
  if(saucer&&!saucer.hit){const u=(S[2]-1.7)/(S[2]-T[2]),q=saucerPos(gt+u*FLY),k=(eye[2]-1.7)/(eye[2]-.12),a=[eye[0]+(T[0]-eye[0])*k,eye[1]+(T[1]-eye[1])*k];if(q&&Math.hypot(q[0]-a[0],q[1]-a[1])<.23){res={k:'saucer',q};T[0]=S[0]+(q[0]-S[0])/u;T[1]=S[1]+(q[1]-S[1])/u;end=u;}}
  knives--;flying={S,T,t:gt,res,end,slow:!calm&&(res.k==='flesh'||(res.k==='stick'&&res.d<.045)||(res.k==='plate'&&res.d>-.05))};throwA=1;Snd.whoosh();hud();
}
function spendDone(){reload=.18;if(pts>=needOf(n))return finish();if(knives<=0&&!flying)end('The crowd fell asleep','You ran out of knives before the applause was full. Knives inside the chalk line wake them up.','bored');}
function gain(base,p,word,cls){const g=Math.round(base*mult);score+=g;pts+=g;pop(word,V.add(p,[0,.2,0]),cls);pop('+'+g,V.add(p,[0,.02,0]),'num');}
function land(){
  const f=flying,r=f.res;flying=null;tsT=1;const w=wheel(gt),pan=clamp(f.T[0]/1.6,-1,1);
  if(r.k==='saucer'){Snd.shatter(pan,1.4);smash(r.q,34,COL[9],1.2);snap(14);cheer=1.6;shake=.6;knives++;saucer=null;gain(80,r.q,'OLÉ!','gold');
    const br=PLATES.filter(p=>!plates[p.id].on);if(br.length){const p=pick(br);plates[p.id]={on:true,pat:9,s:0,at:gt+.1,rung:true};Snd.kintsugi();setTimeout(()=>pop('Kintsugi! Repaired',toWorld(p.a,wheel(gt),.2),'gold'),350);}else Snd.bravo();
    hud();return spendDone();}
  const P0=toWorld(r.p,w,BOARD.face);
  if(r.k==='miss'){mult=1;Snd.laugh();pop('MISSED!',[clamp(f.T[0],-1.4,1.4),f.T[1]-.2,.1],'bad');cheer=.7;loose.push({p:[f.T[0],f.T[1],-1.2],v:[rand(-.5,.5),1,.6],a:0,w:9,l:1.6});say(pick(['Over here, darling!','Haha!','Was that it?']));hud();return spendDone();}
  if(r.k==='clash'){mult=1;stuck.splice(stuck.indexOf(r.cl),1);Snd.shatter(pan,1.3);smash([P0[0],P0[1],.2],44,GREY,1.2);shake=.8;punch=1;cheer=.6;pop('SMASHED!',P0,'bad');say('That was handmade!');hud();return spendDone();}
  if(r.k==='plate'){const id=r.pl.id,pl=plates[id];pl.on=false;mult=1;Snd.shatter(pan,1.6);smash([P0[0],P0[1],.26],46,COL[pl.pat],1.15);shake=1;punch=1.4;fear=1.4;cheer=.5;quake=1;snap(6);loose.push({p:[P0[0],P0[1],.3],v:[rand(-1,1),1.8,1.6],a:0,w:rand(8,14),l:1.6});
    pop('CRACK!',P0,'bad');say(pick(['My porcelain!','That was Meissen!','I liked that one!','Careful, that is vintage!']));hud();return spendDone();}
  stuck.push({p:r.p,z:r.k==='flesh'?BOARD.face+.1:BOARD.face-.035,q:1,ty:rand(-.1,.1),tx:rand(-.12,.05)});
  if(r.k==='flesh'){Snd.thunk(pan);Snd.aua();scream=2.2;shake=1.4;punch=2.2;cheer=1.2;snap(20);Snd.duck(.2);return end('Are you nuts?!','You hit him where the porcelain was already gone. Holy crockery!','aua');}
  Snd.thunk(pan);puff([P0[0],P0[1],.1],12,[1,.55,.25]);shake=.35;punch=.5;
  if(r.d<.045){gain(100,P0,"HAIR'S BREADTH!",'gold');mult=Math.min(4,mult+.5);cheer=1.7;snap(16);Snd.bravo(1);fear=1;say(pick(['Phew!','I felt that!','My eyebrow!','Do that again. No, don’t.']));}
  else if(r.d<.1){gain(60,P0,pick(['CLOSE!','THWACK!','OOH LA LA!']),'hot');mult=Math.min(4,mult+.5);cheer=1.1;snap(7);Snd.bravo(.65);}
  else if(r.d<.2){gain(30,P0,'NICE',''); cheer=.5;snap(2);}
  else{mult=1;zoneF=1;gain(10,P0,'TOO FAR AWAY','bad');yawnCrowd(5);say(pick(['Closer! They are falling asleep.','Closer, coward!','I am over here!']),1900);}
  hud();spendDone();
}
function finish(){
  const bonus=knives*50;score+=bonus;state='between';hud();Snd.fanfare();Snd.bravo(1);cheer=3;snap(40);
  const fin=n===LEVELS;card(fin?'All five levels!':`Level ${n} cleared`,'Standing ovation',bonus?`${knives} knives left: +${bonus}`:'With your very last knife');
  setTimeout(()=>{if(state!=='between')return;const w=wheel(gt);stuck.forEach(k=>loose.push({p:toWorld(k.p,w,.15),v:[rand(-1.2,1.2),rand(1,2.4),rand(1,2)],a:0,w:rand(6,12),l:1.8}));stuck=[];},900);
  setTimeout(()=>{if(state!=='between')return;if(fin)win();else startLook(n+1);},2100);
}
function startLook(k){
  const w=wheel(gt);n=k;look=lookOf(n);rot0=w.rot%(Math.PI*2);t0=gt;if(Math.random()<.5)dir*=-1;if(k===1)dir=1;
  pts=0;KNIVES=knives=look.knives;reload=.2;freshPlates([0,0,1,2,2,3][Math.min(5,n-1)]);saucer=null;saucerAt=n>1?gt+rand(5,8):1e9;state='intro';introT=k===1?2.1:2.4;setD(look.D);
  card(`Level ${n}`,`${look.name}, from ${look.D.toFixed(1)} metres`,look.say);hud();Snd.roll(1.6);
}
function begin(from){Snd.unlock();if(from===1){score=0;mult=1;camD=LOOKS[0].D;}stuck=[];loose=[];if(from===1)shards=[];shardsDirty=true;flying=null;overT=0;scream=0;zoom=0;ts=tsT=1;Snd.duck(1);$('ov').hidden=true;document.body.classList.add('playing');startLook(from);cv.focus({preventScroll:true});}
let nextStart=1;function start(){begin(nextStart);}
function record(){if(score>best){best=score;try{localStorage.setItem('pc-best',best);}catch(e){}return true;}return false;}
function screen(title,text,btn,sc){Snd.duck(.8);$('ovTitle').textContent=title;$('ovText').textContent=text;$('ovScore').hidden=false;$('ovScore').textContent=sc;$('rules').hidden=true;$('startBtn').textContent=btn;
  const cr=$('crawl');cr.hidden=false;cr.querySelectorAll('[data-anim]').forEach(e=>{e.style.animation='none';void e.offsetWidth;e.style.animation='';});document.body.classList.remove('playing');$('card').classList.remove('on');$('ov').classList.add('over');$('ov').hidden=false;$('startBtn').focus({preventScroll:true});}
function win(){state='won';overT=0;const rec=record();nextStart=n+1;cheer=4;snap(50);Snd.fanfare();screen('Sold out!','You survived all five levels. So did he. Now see the real thing.',`Level ${n+1}, if you dare`,`${score} points. `+(rec?'New record!':`Best: ${best}`));}
function end(title,text,kind){
  state='over';overT=0;$('bubble').classList.remove('on');const rec=record();nextStart=1;if(kind==='bored')yawnCrowd(12);hud();
  setTimeout(()=>{if(state!=='over')return;screen(title,text,'Encore!',`${score} points, level ${n}. `+(rec?'New record!':`Best: ${best}`));},kind==='aua'?2100:1900);
}

/* ---------- Eingabe ---------- */
const setAim=e=>{const r=cv.getBoundingClientRect(),lift=e.pointerType==='touch'?84:0;const [x,y]=unproject(e.clientX-r.left,e.clientY-r.top-lift);aim.x=clamp(x,-2.6,2.6);aim.y=clamp(y,.1,3.6);aim.on=true;};
let down=null;
cv.addEventListener('pointermove',e=>{if(state==='play'||state==='between'||state==='intro')setAim(e);});
cv.addEventListener('pointerdown',e=>{if(state!=='play')return;e.preventDefault();setAim(e);if(e.pointerType==='touch'){down=e.pointerId;ret.x=aim.x;ret.y=aim.y;try{cv.setPointerCapture(e.pointerId);}catch(x){}}else throwKnife();});
cv.addEventListener('pointerup',e=>{if(down===e.pointerId){down=null;setAim(e);throwKnife();}});
cv.addEventListener('pointercancel',()=>down=null);
const keys={};
addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('button'))return;if(e.key.startsWith('Arrow')&&(state==='play'||state==='intro')){keys[e.key]=1;aim.on=true;e.preventDefault();}
  if(e.code==='Space'&&!e.repeat){e.preventDefault();if(state==='play')throwKnife();else if(!$('ov').hidden)start();}if(e.key==='m'||e.key==='M')mute();});
addEventListener('keyup',e=>delete keys[e.key]);addEventListener('blur',()=>{for(const k in keys)delete keys[k];});
const showMute=()=>{$('mute').setAttribute('aria-pressed',Snd.muted);$('mute').textContent=Snd.muted?'Sound off':'Sound on';};
function mute(){Snd.unlock();setTimeout(()=>{Snd.toggle();showMute();},0);}
$('mute').addEventListener('click',mute);showMute();$('startBtn').addEventListener('click',start);
const icard=$('infoCard'),iop=$('infoOpen');$('infoClose').addEventListener('click',()=>{icard.hidden=true;iop.hidden=false;iop.focus();});iop.addEventListener('click',()=>{icard.hidden=false;iop.hidden=true;});
if(best)$('bestT').textContent=`Your record: ${best}`;

/* ---------- Simulation ---------- */
function step(dt){
  rt+=dt;ts+=(tsT-ts)*Math.min(1,dt*(tsT<ts?16:9));const d=dt*ts;gt+=d;
  if(state==='over'||state==='won')overT+=dt;if(state==='intro'){introT-=dt;if(introT<=0){state='play';hud();}}camD+=(look.D-camD)*Math.min(1,dt*1.9);zoneF=Math.max(0,zoneF-dt*.45);zone+=((state==='play'||state==='intro'?Math.max([1,.8,.6,.45,.35][n-1]||.25,zoneF):0)-zone)*Math.min(1,dt*5);
  if(reload>0)reload-=dt;throwA=Math.max(0,throwA-dt*3.4);shake=Math.max(0,shake-dt*3.2);punch=Math.max(0,punch-dt*4);cheer=Math.max(state==='between'||state==='won'?1:0,cheer-dt*.9);fear=Math.max(0,fear-dt*.9);scream=Math.max(0,scream-dt);quake=Math.max(0,quake-dt*2);
  dark+=((look.dark&&(state==='play'||state==='intro'&&introT<.8)?1:0)-dark)*Math.min(1,dt*2.2);
  const sp=1.1*(1+(look.D-4.3)*.05);if(keys.ArrowLeft)aim.x-=sp*dt;if(keys.ArrowRight)aim.x+=sp*dt;if(keys.ArrowUp)aim.y+=sp*dt;if(keys.ArrowDown)aim.y-=sp*dt;aim.x=clamp(aim.x,-2.6,2.6);aim.y=clamp(aim.y,.1,3.6);
  const sw=calm?0:Math.min(.05,.008+.006*n);ret.x+=(aim.x+Math.sin(rt*1.7)*sw+Math.sin(rt*3.1)*sw*.4-ret.x)*Math.min(1,dt*22);ret.y+=(aim.y+Math.cos(rt*1.3)*sw+Math.sin(rt*2.7)*sw*.4-ret.y)*Math.min(1,dt*22);
  if(flying){const u=(gt-flying.t)/FLY;if(flying.slow&&u>.45&&tsT===1){tsT=.13;Snd.slow();Snd.duck(.25);zoomAt=[flying.T[0],flying.T[1],.1];}
    if(u>=flying.end){const s=flying.slow;land();if(s&&state!=='over')Snd.duck(1);}}
  zoom+=((flying&&flying.slow&&tsT<1?1:0)-zoom)*Math.min(1,dt*(tsT<1?5:4));
  if(state==='play'){
    if(gt>saucerAt&&!saucer&&!flying){saucer={t0:gt,T:2.5,s:Math.random()<.5?-1:1};saucerAt=gt+rand(9,15);Snd.ping(1900,.07,.4);}
    if(knives<=2&&rt>heartAt&&!flying){heartAt=rt+.95;Snd.heart();}
    if(rt>clinkAt){clinkAt=rt+rand(.5,1.6);Snd.ping(rand(2200,4200),.012,.25,rand(-.5,.5));}
    if(Math.random()<dt*.05)say(pick(['Bet you won’t!','Is that all?','I can hear you sweating.']));
  }
  if(saucer&&!saucerPos(gt))saucer=null;
  for(const id in plates){const p=plates[id];if(p.on&&gt>p.at&&p.s<1){p.s=Math.min(1,p.s+d*4.5);if(!p.rung){p.rung=true;if(state!=='title')Snd.ping(1300+Math.random()*1500,.04,.3);}}}
  stuck.forEach(k=>k.q=Math.max(0,k.q-d*2.2));
  loose=loose.filter(k=>{k.v[1]-=9.8*d;k.p=V.add(k.p,V.mul(k.v,d));k.a+=k.w*d;k.l-=d;if(k.p[1]<.02&&k.p[2]>-1&&Math.abs(k.p[0])<1.2){Snd.shatter(k.p[0]/2,.5);smash([k.p[0],.04,k.p[2]],14,GREY,.6);return false;}return k.l>0;});
  let mv=false;for(const s of shards)if(!s.rest){mv=true;s.v[1]-=9.8*d;s.p=V.add(s.p,V.mul(s.v,d));s.r[0]+=s.w[0]*d;s.r[1]+=s.w[1]*d;const fl=Math.abs(s.p[0])<1.2&&s.p[2]>-2?.008:-.49;if(s.p[1]<fl){if(s.p[1]<fl-.2&&fl>0){s.v[0]*=.9;}else{s.p[1]=fl;s.v[1]*=-.36;s.v[0]*=.6;s.v[2]*=.6;s.w[0]*=.5;s.w[1]*=.5;if(Math.abs(s.v[1])<.35){s.rest=true;s.r[0]=Math.PI/2+rand(-.12,.12);}}}}
  if(mv)shardsDirty=true;
  dust=dust.filter(q=>{q.l-=d;q.v=V.mul(q.v,1-d*1.8);q.p=V.add(q.p,V.mul(q.v,d));return q.l>0;});
  flashes=flashes.filter(f=>{if(f.d>0){f.d-=dt;return true;}f.l-=dt*7;return f.l>0;});if(Math.random()<dt*(state==='title'?1.6:.9))snap(1);
  blink-=dt;if(blink<-.13)blink=rand(1.4,4);
}
/* Scherben als kleine Tetraeder in einem Puffer */
function buildShards(){const N=shards.length,v=new Float32Array(N*12*14),ix=new Uint32Array(N*12);let o=0;
  const B=[[-1,-.6,0],[1,-.5,0],[.1,.9,0],[0,-.1,.35]],Fc=[[0,1,2],[0,1,3],[1,2,3],[2,0,3]];
  shards.forEach(s=>{const m=M.mul(M.ry(s.r[1]),M.rx(s.r[0])),q=B.map(b=>V.add(s.p,M.dir(m,[b[0]*s.s*s.f,b[1]*s.s,b[2]*s.s])));for(const f of Fc){const nn=V.norm(V.cross(V.sub(q[f[1]],q[f[0]]),V.sub(q[f[2]],q[f[0]])));for(const k of f){ix[o]=o;v.set([...q[k],...nn,...s.c,.12,0,0,0,0],o*14);o++;}}});
  R.update(G.shards,v,ix);shardsDirty=false;}

/* ---------- Bild ---------- */
const KEY=[-1.7,4.9,4.4],shVP=M.mul(M.persp(.9,1,1.5,12),M.cam(KEY,[0,1.35,0]).view),I=M.id(),capR=new Float32Array(FLESH.map(f=>f.r+.02)),caps=new Float32Array(FLESH.flatMap(f=>[...f.a,...f.b]));
const KN=M.ry(-Math.PI/2);
function draw(){
  camera();if(shardsDirty)buildShards();
  const w=wheel(gt),W=M.all(M.t(w.x,BOARD.y,0),M.rz(w.rot)),L=[],add=(o,m,x={})=>L.push({o,m,...x});
  add(G.floor,I,{noRefl:true});add(G.stage,I,{cast:true});add(G.sign,I);add(G.crowd,I,{noRefl:true});add(G.stand,M.t(w.x,0,0),{cast:true});add(G.board,W,{cast:true});
  const tr=(fear*.006+(scream>0?.012:0)+quake*.01),j=()=>tr?rand(-tr,tr):0,B=M.mul(W,M.t(j(),j(),0));add(G.body,B,{cast:true});
  // Kopf: schaut dem Messer nach
  const hw=M.pt(W,[0,.75,.2]),tg=flying?V.mix(flying.S,flying.T,clamp((gt-flying.t)/FLY,0,1)):[ret.x,ret.y,1.2],l=V.norm(M.dir(M.rz(-w.rot),V.sub(tg,hw))),lx=clamp(l[0],-.9,.9),ly=clamp(l[1],-.9,.9);
  const near=state==='play'?clamp(1-Math.hypot(ret.x-hw[0],ret.y-hw[1])/.5,0,1):0,fr=clamp(Math.max(fear,near*.8,flying?.7:0),0,1);
  const H=M.all(B,M.t(0,.745,BOARD.face+.125),M.ry(lx*.3),M.rx(-ly*.22),M.rz(Math.sin(rt*1.1)*.04+(scream>0?Math.sin(rt*40)*.05:0)));add(G.head,H,{cast:true});
  const eyeS=1+fr*.12;for(const s of [-1,1]){if(blink<0&&!scream)add(G.lid,M.mul(H,M.t(.037*s,.028,.0775)));else add(G.pupil,M.all(H,M.t(.037*s+lx*.0085,.028+ly*.007,.0945),M.s((scream>0?.7:1)*eyeS)));}
  const mo=scream>0?[.03,.034+.006*Math.sin(rt*30)]:[lerp(.021,.015,fr),lerp(.0065,.017,fr)];add(G.mouth,M.all(H,M.t(0,-.066,.087),M.s(mo[0],mo[1],.013)));
  for(const p of PLATES){const q=plates[p.id];if(q&&q.on&&q.s>0){const e=q.s<1?1+2.7*Math.pow(q.s-1,3)+1.7*Math.pow(q.s-1,2):1,c=[(p.a[0]+p.b[0])/2,(p.a[1]+p.b[1])/2,.15],fl=(1-q.s);add(G.plate[p.id],M.all(B,M.t(c[0],c[1],c[2]+fl*1.2),M.s(Math.max(.01,e)),M.t(-c[0],-c[1],-c[2])),{cast:true,pat:q.pat,glow:q.pat===9?fl*1.5:0});}}
  for(const k of stuck){const v=k.q>0?Math.sin(k.q*60)*k.q*k.q*.16:0;add(G.knife,M.all(W,M.t(k.p[0],k.p[1],k.z),M.rz(-w.rot*0),M.rx(k.tx+v),M.ry(k.ty),KN),{cast:true});}
  for(const k of loose)add(G.knife,M.all(M.t(...k.p),M.rx(k.a),M.ry(k.a*.4),KN,M.t(-.2,0,0)),{cast:true});
  if(flying){const u=clamp((gt-flying.t)/FLY,0,1),p=V.mix(flying.S,flying.T,u);p[1]+=Math.sin(u*Math.PI)*.12;add(G.knife,M.all(M.t(...p),M.rx((1-u)*-Math.PI*3),KN),{cast:true});}
  if(saucer){const p=saucerPos(gt);if(p)add(G.saucer,M.all(M.t(...p),M.rz(gt*7),M.rx(.35)),{cast:true,pat:9,glow:.12});}
  if(shards.length)add(G.shards,I,{cast:true});
  if(state!=='title'&&state!=='over'&&state!=='won'){const h=handPos(),q=throwA>0?1-throwA:0,back=throwA>0?Math.sin(Math.min(1,q*1.5)*Math.PI):0,rd=clamp(1-reload/.18,0,1),have=!flying&&knives>0&&throwA<.35;
    const HM=M.all(cam.world,M.t(h.p[0]-back*.1,h.p[1]+back*.16+Math.sin(rt*1.7)*.004,h.p[2]-back*.28),M.ry(.12+clamp(ret.x*.08,-.2,.2)),M.rx(-.2-back*.9),M.rz(.1),M.s(h.s));
    add(G.hand,HM,{noSh:true,noRefl:true});if(have)add(G.knife,M.all(HM,M.t(-.004,.335-.1*(1-rd),-.012),M.rx(0),M.rz(-Math.PI/2),M.rx(.5)),{noSh:true,noRefl:true});}
  const bk=1-dark*.93,Q=[{v:G.signQ,t:G.signT,k:2.3*(1-dark*.8)},{v:G.hahaQ,t:G.hahaT,k:(2.6*(Math.sin(rt*37)*Math.sin(rt*5.3)>.93?.35:1))*(1-dark*.8)}];G.beams.forEach((b,i)=>Q.push({v:b,k:(.032+.014*Math.min(1.5,cheer))*bk*(i===2?1.2:1)}));
  const pp=[];for(const f of flashes)if(f.d<=0){pp.push(...f.p,.55,1,.95,.9,.7*f.l,...f.p,.13,1,1,1,6*f.l);}for(const q of dust)pp.push(...q.p,q.s,...q.c,Math.min(1,q.l*2)*(q.s>.036?.1:1.6));
  R.render({cam,proj,eye,shVP,key:KEY,aim:[ret.x,ret.y,dark,w.x],t:rt%1000,cheer:calm?Math.min(.3,cheer):cheer,caps,capR,zone,list:L,quads:Q,pts:pp,punch:calm?0:punch*.7+zoom*.15,fade:0});
  const rc=$('ret');if((state==='play'||state==='intro')&&(aim.on)&&!(flying&&flying.slow)){const [x,y]=project([ret.x,ret.y,.12]);rc.style.transform=`translate(${x}px,${y}px)`;rc.classList.add('on');rc.classList.toggle('wait',!!flying||reload>0);}else rc.classList.remove('on');
}
let q=1,slow=0,last=performance.now(),seen=0;
function fit(){const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.75)*q;R.resize(r.width*d,r.height*d);}
function frame(now){const raw=(now-last)/1000;last=now;if(!window.__pc_stop){if(raw<.25&&++seen>20){slow=slow*.93+raw*.07;if(slow>.026&&q>.5){q=Math.max(.5,q*.86);slow=.016;seen=0;}}fit();step(Math.min(.05,raw));draw();}requestAnimationFrame(frame);}
if(location.hostname==="localhost")window.__pc={step,draw,fit,start,aim,ret,throwKnife,get s(){return {state,n,score,pts,knives,mult,gt,ts,plates,stuck,saucer,flying,shards:shards.length};},wheel,judge,startLook,begin,win,close(v){zoomAt=v;zoom=1;},get FLY(){return FLY},get D(){return look.D},set:(o)=>{if(o.saucer)saucerAt=gt;if(o.end)end(...o.end);},snap,setQ:v=>q=v};
hud();requestAnimationFrame(frame);
})();
