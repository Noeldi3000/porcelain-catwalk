/* Ton: echte Samples aus sounds/, alles andere synthetisch */
const Snd=(()=>{
  let ac=null,out=null,muted=false,loaded=false,theme=null,themeG=null,silent=null;const S={},voices={};
  try{muted=localStorage.getItem('pc-muted')==='1';}catch(e){}
  function init(){if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return null;}const c=ac.createDynamicsCompressor();out=ac.createGain();out.gain.value=muted?0:1;out.connect(c).connect(ac.destination);}return ac;}
  function wav(){const n=4000,b=new DataView(new ArrayBuffer(44+n));const w=(o,s)=>[...s].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');b.setUint32(4,36+n,true);w(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,8000,true);b.setUint32(28,8000,true);b.setUint16(32,1,true);b.setUint16(34,8,true);w(36,'data');b.setUint32(40,n,true);for(let i=0;i<n;i++)b.setUint8(44+i,128);return URL.createObjectURL(new Blob([b],{type:'audio/wav'}));}
  // iPhone: ohne stilles <audio> bleibt Web Audio bei Lautlos-Schalter stumm
  function unlock(){try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch(e){}if(!init())return;if(!silent){silent=new Audio(wav());silent.loop=true;silent.setAttribute('playsinline','');silent.volume=.01;}silent.play().catch(()=>{});ac.resume().then(load).catch(()=>{});}
  ['pointerup','touchend','click','keydown'].forEach(e=>addEventListener(e,()=>{if(!ac||ac.state!=='running')unlock();},{capture:true,passive:true}));
  document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden)ac.suspend().catch(()=>{});else ac.resume().catch(()=>{});});
  async function load(){if(loaded||!ac)return;loaded=true;const F={theme:['theme'],bravo:['bravo'],scream:['scream'],laugh:['laugh1','laugh2','laugh3']};
    await Promise.all(Object.entries(F).map(async([k,l])=>{S[k]=[];for(const f of l)for(const u of ['sounds/'+f+'.mp3',f+'.mp3'])try{const r=await fetch(u);if(!r.ok)continue;S[k].push(await ac.decodeAudioData(await r.arrayBuffer()));break;}catch(e){}}));
    if(S.theme.length){theme=ac.createBufferSource();theme.buffer=S.theme[0];theme.loop=true;themeG=ac.createGain();themeG.gain.value=.26;theme.connect(themeG).connect(out);theme.start();}}
  const ok=()=>ac&&ac.state==='running';
  const noise=d=>{const b=ac.createBuffer(1,ac.sampleRate*d,ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;const s=ac.createBufferSource();s.buffer=b;return s;};
  function env(t,a,p,r,pan=0){const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+r);if(ac.createStereoPanner){const q=ac.createStereoPanner();q.pan.value=Math.max(-1,Math.min(1,pan));g.connect(q).connect(out);}else g.connect(out);return g;}
  function nz(t,d,type,f,q,p,pan){const n=noise(d+.02),b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;n.connect(b).connect(env(t,.002,p,d,pan));n.start(t);return b;}
  function tone(t,type,f1,f2,d,p,pan){const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);o.connect(env(t,.002,p,d,pan));o.start(t);o.stop(t+d+.1);}
  function play(k,{vol=1,dur=0,off=0}={}){const l=S[k];if(!ok()||!l||!l.length)return false;const b=l[Math.random()*l.length|0],t=ac.currentTime;if(voices[k]){try{voices[k].g.gain.setTargetAtTime(0,t,.05);voices[k].s.stop(t+.3);}catch(e){}}
    const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=vol;s.connect(g).connect(out);const o=Math.min(off,Math.max(0,b.duration-.5));if(dur){g.gain.setValueAtTime(vol,t+Math.max(0,dur-.6));g.gain.linearRampToValueAtTime(0,t+dur);s.start(t,o);s.stop(t+dur+.05);}else s.start(t,o);voices[k]={s,g};return true;}
  // Porzellan klingt: unharmonische Obertöne
  function ping(f,p=.1,d=.5,pan=0,t=null){if(!ok())return;t=t??ac.currentTime;[1,2.76,5.4].forEach((m,i)=>f*m<17000&&tone(t,'sine',f*m,f*m*.998,d/(1+i),p/(1+i*1.4),pan));}
  return {
    get muted(){return muted;}, unlock, ping, play,
    toggle(){muted=!muted;if(out)out.gain.setTargetAtTime(muted?0:1,ac.currentTime,.03);try{localStorage.setItem('pc-muted',muted?'1':'0');}catch(e){}return muted;},
    whoosh(){if(!ok())return;const t=ac.currentTime,b=nz(t,.34,'bandpass',500,1.4,.4);b.frequency.exponentialRampToValueAtTime(2600,t+.22);},
    thunk(pan){if(!ok())return;const t=ac.currentTime;tone(t,'triangle',210,70,.12,.9,pan);nz(t,.06,'bandpass',1500,2,.8,pan);nz(t,.012,'highpass',5000,1,.5,pan);tone(t+.01,'sine',1240,1200,.28,.07,pan);},
    shatter(pan,big=1){if(!ok())return;const t=ac.currentTime;nz(t,.18,'highpass',3200,.7,.7*big,pan);nz(t,.03,'bandpass',900,1,.8*big,pan);for(let i=0;i<11*big;i++){const d=Math.pow(Math.random(),1.6)*.75;ping(1400+Math.random()*3600,.06,.16+Math.random()*.3,pan+(Math.random()-.5)*.6,t+d);}},
    heart(){if(!ok())return;const t=ac.currentTime;tone(t,'sine',78,42,.14,.7);tone(t+.17,'sine',66,38,.14,.5);},
    slow(){if(!ok())return;const t=ac.currentTime;tone(t,'sine',160,46,.7,.35);},
    kintsugi(){if(!ok())return;const t=ac.currentTime;[784,988,1175,1568,1976].forEach((f,i)=>ping(f,.12,.7,0,t+i*.07));},
    fanfare(){if(!ok())return;const t=ac.currentTime;[[392,494,587],[523,659,784,1046]].forEach((c,i)=>c.forEach(f=>{const o=ac.createOscillator(),b=ac.createBiquadFilter();o.type='sawtooth';o.frequency.value=f;b.type='lowpass';b.frequency.value=2600;o.connect(b).connect(env(t+i*.16,.012,.1,i?.7:.14));o.start(t+i*.16);o.stop(t+1.2);}));},
    roll(d){if(!ok())return;const t=ac.currentTime;for(let x=0;x<d;x+=.052){const v=.05+.16*x/d;nz(t+x,.05,'highpass',1300,.7,v);}},
    yawn(){if(!ok())return;const t0=ac.currentTime;[[210,0,-.5],[165,.25,.5],[250,.5,.1]].forEach(([f,d,pan])=>{const t=t0+d,o=ac.createOscillator(),b=ac.createBiquadFilter(),g=ac.createGain(),q=ac.createStereoPanner?ac.createStereoPanner():null;o.type='sawtooth';o.frequency.setValueAtTime(f*.8,t);o.frequency.linearRampToValueAtTime(f*1.25,t+.35);o.frequency.exponentialRampToValueAtTime(f*.5,t+1.2);b.type='bandpass';b.Q.value=2.2;b.frequency.setValueAtTime(420,t);b.frequency.linearRampToValueAtTime(900,t+.4);b.frequency.linearRampToValueAtTime(330,t+1.2);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.34,t+.3);g.gain.linearRampToValueAtTime(.0001,t+1.25);o.connect(b).connect(g);if(q){q.pan.value=pan;g.connect(q).connect(out);}else g.connect(out);o.start(t);o.stop(t+1.3);});},
    aua(){if(this.play('scream',{vol:1}))return;if(ok())tone(ac.currentTime,'sawtooth',620,220,1,.3);},
    bravo(v=.8){this.play('bravo',{vol:v,dur:2.4,off:Math.random()*3.5});},
    laugh(){this.play('laugh',{vol:.9,dur:3,off:Math.random()*.8});},
    duck(v){if(themeG)themeG.gain.setTargetAtTime(.26*v,ac.currentTime,.05);if(theme)theme.playbackRate.setTargetAtTime(.55+.45*v,ac.currentTime,.06);}
  };
})();
