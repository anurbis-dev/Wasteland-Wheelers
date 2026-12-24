/* ================= sound: CC0 recordings (audio/CREDITS.txt), pitched and mixed live ================= */
const LOOPS={'engine-low':6.5,'engine-high':3.3,gravel:5,sand:5,water:5,skid:2.9,wind:9,crickets:8,birds:12,falls:5}, MUSIC=['music-drive','music-mood'], MLEN=53.333333, AMB=new Set(['wind','crickets','birds','falls']), SHOTS=['rock1','rock2','rock3','crash','land','pebble1','pebble2','pebble3','splash','nitro','trick','crowd'];
const raw={}, get=n=>raw[n]??=fetch(`audio/${n=='falls'?'water':n}.mp3`).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null); for(const n of[...Object.keys(LOOPS),...SHOTS]) get(n);
let au=null, muted=false; const coolS={};
function soundIcon(){const on=!!au?.on;$('bSnd').setAttribute('aria-pressed',on);$('bSnd').innerHTML=`<svg class="i" viewBox="0 0 24 24"><path class="f" d="M3 9v6h4l6 5V4L7 9z"/>${on?'<path d="M16.500 8.500a5 5 0 0 1 0 7M19 5.500a9 9 0 0 1 0 13"/>':'<path d="M17 9.500l5 5M22 9.500l-5 5"/>'}</svg>`}
function setSound(on){
  if(on&&!au){ const A=new(window.AudioContext||window.webkitAudioContext)(),g=(v,to)=>{const n=A.createGain();n.gain.value=v;n.connect(to);return n},flt=(type,f,Q,to)=>{const n=A.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=Q;n.connect(to);return n};
    const comp=A.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;const lim=A.createDynamicsCompressor();lim.threshold.value=-5;lim.knee.value=4;lim.ratio.value=14;lim.attack.value=.002;lim.release.value=.12;lim.connect(A.destination);
    const master=g(0,lim),sfx=g(0,master),amb=g(0,master),mus=g(0,master);comp.connect(sfx);
    const out=g(.72,comp), body=flt('peaking',190,1.1,out);body.gain.value=5; const bark=flt('peaking',1150,.9,body);bark.gain.value=3; const lp=flt('lowpass',900,.7,bark), sh=A.createWaveShaper(),cv=new Float32Array(513);for(let i=0;i<513;i++)cv[i]=Math.tanh((i/256-1)*2.1);sh.curve=cv;sh.connect(lp);
    // slap echo used inside tunnels
    const dl=A.createDelay(.5);dl.delayTime.value=.085;const fb=g(.48,dl),wet=g(0,out),df=flt('lowpass',2400,.5,dl);dl.connect(fb);dl.connect(wet);bark.connect(df);
    au={A,out,master,sfx,amb,mus,lp,sh,wet,df,on:false,L:{},B:{},M:null}; volumes();
    Promise.all(MUSIC.map(n=>get(n).then(b=>b&&A.decodeAudioData(b)))).then(bs=>{ if(!bs[0]||!bs[1]) return; const t=A.currentTime+.1; au.M=bs.map(b=>{const s=A.createBufferSource(),q=g(0,mus);s.buffer=b;s.loop=true;s.loopStart=.15;s.loopEnd=.15+MLEN;s.connect(q);s.start(t,.15);return q}); }).catch(()=>{});
    for(const n in LOOPS) raw[n].then(b=>b&&A.decodeAudioData(b)).then(b=>{ if(!b) return; const s=A.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.15;s.loopEnd=.15+LOOPS[n]; const f=n.startsWith('engine')?null:flt('lowpass',6000,.5,AMB.has(n)?amb:out), G=g(0,f||sh); s.connect(G); s.start(0,.15+Math.random()*2); au.L[n]={s,g:G,f}; }).catch(()=>{});
    for(const n of SHOTS) raw[n].then(b=>b&&A.decodeAudioData(b)).then(b=>{if(b)au.B[n]=b}).catch(()=>{}); }
  if(!au) return; au.on=on; if(on) au.A.resume(); au.master.gain.setTargetAtTime(on?1:0,au.A.currentTime,.08); soundIcon(); }
function volumes(){ if(!au) return; const t=au.A.currentTime; au.sfx.gain.setTargetAtTime(OPT.sfx**2*1.25,t,.05);au.amb.gain.setTargetAtTime(OPT.amb**2*1.7,t,.05);au.mus.gain.setTargetAtTime(OPT.mus**2*2.3,t,.05); }
function play(n,vol=1,rate=1,pan=0,cool=.05){ if(!au?.on||!au.B[n]) return; const t=au.A.currentTime; if(t<(coolS[n]||0)) return; coolS[n]=t+cool;
  const s=au.A.createBufferSource(),g=au.A.createGain();s.buffer=au.B[n];s.playbackRate.value=rate;g.gain.value=vol;s.connect(g); if(au.A.createStereoPanner){const p=au.A.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p);p.connect(au.out)}else g.connect(au.out); g.connect(au.df); s.start(); }
let gear=0,rpm=.2,shiftT=0,wasBoost=false;
function sound(dt){
  const om=Math.abs(car.wheels[2].om+car.wheels[3].om)*.5*car.wheels[2].r/.56, UPS=[15,28,42,99],DN_=[0,11,22,35],TOP=[17,31,46,66];
  shiftT-=dt; if(shiftT<=0){ if(gear<3&&om>UPS[gear]){gear++;shiftT=.28}else if(gear&&om<DN_[gear]){gear--;shiftT=.2} }
  const want=clamp(om/TOP[gear],.17,1.12)+(shiftT>0&&gear?-.06:0)+(car.air>.15?car.thr*.22:0); rpm=damp(rpm,Math.max(want,.17+car.thr*.18),11,dt);
  if(!au?.on) return; const t=au.A.currentTime,set=(p,v,k=.05)=>p.setTargetAtTime(v,t,k),L=au.L, load=car.thr*(shiftT>0?.35:1), F=(21+rpm*92)*spec.pitch;
  const hi=sstep(.30,.72,rpm), vol=.42+.42*load+(car.boost?.15:0);
  if(L['engine-low']){set(L['engine-low'].s.playbackRate,F/28.3,.03);set(L['engine-low'].g.gain,vol*Math.cos(hi*1.35))} if(L['engine-high']){set(L['engine-high'].s.playbackRate,F/53.8,.03);set(L['engine-high'].g.gain,vol*Math.sin(hi*1.571)*.9)}
  set(au.lp.frequency,320+rpm*1500+load*3300*(.35+rpm)); set(au.wet.gain,inTun*.55,.15);
  let slip=0,con=0,wet=0,rough=0; for(const w of car.wheels){if(w.con){con++;slip+=Math.min(w.slip,2);wet=Math.max(wet,w.wet||0);rough+=Math.abs(w.sv)}} slip/=NW;con/=NW;rough/=NW;
  const sp=Math.hypot(car.v.x,car.v.z),v=clamp(sp/28,0,1.2),s=at(car.p.z),ad=Math.abs(car.p.x-s.c),stony=clamp(.16+s.rk*.75+s.tn*.4+sstep(8,16,ad)*(1-s.pl*.8)*.5-s.sm*.1,0,1)*(wet>.05?.2:1);
  const lay=(n,g,r,f)=>{const l=L[n];if(!l)return;set(l.g.gain,g,.06);set(l.s.playbackRate,r,.08);if(f)set(l.f.frequency,f,.08)};
  lay('sand',con*(v*.55+slip*.30)*(1-stony*.5)*(wet>.05?.3:1),.62+v*.62,900+v*4200);
  lay('gravel',con*stony*(Math.pow(v,.8)*.75+slip*.4+Math.min(.3,rough*.10)),.65+v*.55,1800+v*7000);
  lay('skid',con*clamp(slip-.55,0,1.2)*.22*(1-stony*.5),.62+v*.25,2600);
  let falls=0; for(const h of fallsNear(car.p.z)) falls=Math.max(falls,h.pw*clamp(1.15-Math.hypot(cam.position.x-h.x,cam.position.z-h.z)/70,0,1)**2); lay('water',con*Math.min(1,wet*4)*v,.95+v*.3,7000); ambience(falls,v);
  // one-shots: wheels over stones, stones flung at the floor, body hits, landings
  car.wheels.forEach((w,i)=>{ const pan=(w.x>0?-1:1)*.4; if(w.rock&&!w.rk0&&sp>2) play('pebble'+(1+i%3),clamp(.25+sp*.03,0,1)*clamp(w.rock*4,.35,1.1),.65+Math.random()*.5,pan,.03); w.rk0=w.rock;
    if(w.con&&Math.random()<dt*(slip*5+stony*v*9)) play('pebble'+(1+(Math.random()*3|0)),.10+Math.random()*.28,1+Math.random()*1.1,pan,.04);
    if(w.wet>.05&&!w.wt0&&sp>4) play('splash',clamp(sp/20,.2,.9),.8+Math.random()*.4,pan,.12); w.wt0=w.wet>.05; });
  if(car.hitRock>.12){play('rock'+(1+(Math.random()*3|0)),clamp(car.hitRock*1.6,.25,1.1),.85+Math.random()*.3,car.hitPan||0,.14); if(car.hitRock>.5)play('crash',clamp(car.hitRock,.4,1),.9+Math.random()*.2,0,.5)}
  if(car.landed>.3){play('land',clamp(car.landed*.75,.25,1.1),1.08-Math.min(.3,car.landed*.12),0,.25)}
  if(car.boost&&!wasBoost) play('nitro',.8,1,0,.4); wasBoost=car.boost; }
// surroundings and score: wind, crickets at night, birds and falls in oases; drums rise with speed
function ambience(falls,v){ const t=au.A.currentTime,s=at(car.p.z),op=1-inTun, lay=(n,g,r,f)=>{const l=au.L[n];if(!l)return;l.g.gain.setTargetAtTime(g,t,.35);l.s.playbackRate.setTargetAtTime(r,t,.3);l.f.frequency.setTargetAtTime(f,t,.3)};
  lay('falls',falls*.95,.75,5200); lay('wind',(.30+.35*s.pl+.30*v)*(.25+.75*op),.8+v*.45,900+v*2600); lay('crickets',dark*op*(.22+.40*Math.max(s.o,s.f)),1,9000); lay('birds',(1-dark)*op*Math.max(s.o,s.f)*.75,1,9000);
  if(au.M){ const go=demo||paused?0:clamp(.35+v*.8+(car.boost?.2:0),0,1); au.M[0].gain.setTargetAtTime(go,t,go?.7:1.4); au.M[1].gain.setTargetAtTime(1-.35*go,t,1); } }

