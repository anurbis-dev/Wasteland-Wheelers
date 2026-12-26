/* ================= sound: CC0 recordings (audio/CREDITS.txt), pitched and mixed live ================= */
const LOOPS={'engine-low':6.5,'engine-high':3.3,gravel:5,sand:5,'roll-sand':5,'roll-dirt':5,'roll-grass':5,'roll-gravel':5,wade:5,skid:2.9,wind:9,crickets:8,birds:12,falls:5,scrub:4,brush:5,reverse:4}, MUSIC=['music-drive','music-mood'], MLEN=53.333333, AMB=new Set(['wind','crickets','birds','falls']), SHOTS=['rock1','rock2','rock3','stone1','stone2','stone3','tree1','tree2','tree3','twig1','twig2','twig3','twig4','metal1','metal2','susp1','susp2','susp3','rattle1','rattle2','rattle3','crash','start','stop','land','pebble1','pebble2','pebble3','splash1','splash2','splash3','plunge1','plunge2','nitro','trick','crowd'];
const raw={}, get=n=>raw[n]??=fetch(`audio/${n=='falls'?'water':n}.mp3`).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null); for(const n of[...Object.keys(LOOPS),...SHOTS]) get(n);
let au=null; const coolS={};
function soundIcon(){const on=au?.on&&OPT.vol>0;$('bSnd').innerHTML=`<svg class="i" viewBox="0 0 24 24"><path class="f" d="M3 9v6h4l6 5V4L7 9z"/>${on?'<path d="M16.500 8.500a5 5 0 0 1 0 7'+(OPT.vol<.5?'':'M19 5.500a9 9 0 0 1 0 13')+'"/>':'<path d="M17 9.500l5 5M22 9.500l-5 5"/>'}</svg>`}
function setSound(on){
  if(on&&!au){ const A=new(window.AudioContext||window.webkitAudioContext)(),g=(v,to)=>{const n=A.createGain();n.gain.value=v;n.connect(to);return n},flt=(type,f,Q,to)=>{const n=A.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=Q;n.connect(to);return n};
    const comp=A.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;const lim=A.createDynamicsCompressor();lim.threshold.value=-5;lim.knee.value=4;lim.ratio.value=14;lim.attack.value=.002;lim.release.value=.12;
    const main=g(OPT.vol**2,A.destination);lim.connect(main); // overall volume, after the limiter so that it scales everything evenly
    const master=g(0,lim),sfx=g(0,master),amb=g(0,master),mus=g(0,master);comp.connect(sfx);
    const out=g(.72,comp), body=flt('peaking',190,1.1,out);body.gain.value=5; const bark=flt('peaking',1150,.9,body);bark.gain.value=3; const lp=flt('lowpass',900,.7,bark), cv=new Float32Array(513);for(let i=0;i<513;i++)cv[i]=Math.tanh((i/256-1)*2.1);
    // slap echo used inside tunnels
    const dl=A.createDelay(.5);dl.delayTime.value=.085;const fb=g(.48,dl),wet=g(0,out),df=flt('lowpass',2400,.5,dl);dl.connect(fb);dl.connect(wet);bark.connect(df);
    au={A,out,main,master,sfx,amb,mus,lp,wet,df,on:false,H:{},L:{},B:{},M:null,t0:A.currentTime}; volumes();
    // every loop: recording -> its live gain (g) -> filter -> its level in the mixer (m)
    for(const n of[...MUSIC,...Object.keys(LOOPS)]){ const eng=n.startsWith('engine'),mu=MUSIC.includes(n),m=g(vol(n),eng?lp:mu?mus:AMB.has(n)?amb:out); let f=null,to=m; if(eng){const w=A.createWaveShaper();w.curve=cv;w.connect(m);to=w} else if(!mu) to=f=flt('lowpass',6000,.5,m); au.H[n]={g:g(0,to),f,m,s:null}; spin(n); }
    for(const n of SHOTS) loadShot(n); }
  if(!au) return; au.on=on; if(on) au.A.resume(); au.master.gain.setTargetAtTime(on?1:0,au.A.currentTime,.08); soundIcon(); }
function volumes(){ if(!au) return; const t=au.A.currentTime; au.main.gain.setTargetAtTime(OPT.vol**2,t,.05);au.sfx.gain.setTargetAtTime(OPT.sfx**2*1.25,t,.05);au.amb.gain.setTargetAtTime(OPT.amb**2*1.7,t,.05);au.mus.gain.setTargetAtTime(OPT.mus**2*2.3,t,.05); }
const held={}, hush=n=>{const h=held[n];if(h&&au){h.gain.setTargetAtTime(0,au.A.currentTime,.03);held[n]=null}}; // a one-shot started with a key can be cut short
function play(n,vol_=1,rate=1,pan=0,cool=.05,key=''){ if(!au?.on||!au.B[n]) return; const t=au.A.currentTime; if(t<(coolS[n]||0)) return; coolS[n]=t+cool;
  const s=au.A.createBufferSource(),g=au.A.createGain();s.buffer=au.B[n];s.playbackRate.value=rate;g.gain.value=vol_*vol(n);s.connect(g); if(au.A.createStereoPanner){const p=au.A.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p);p.connect(au.out)}else g.connect(au.out); g.connect(au.df); if(key) held[key]=g; s.start(); }
/* Impacts. k is the strength 0..1 from the speed of the blow: harder is louder and lower, and every blow gets a slightly different pitch.
   One of several recordings is taken, never the same twice in a row. The last blows are kept in snd for the tests. */
const snd={n:0,log:[],last:'',vol:0,rate:0,scrub:0,brush:0,wade:0,slide:0,slideMix:[0,0,0,0],roll:0,rollMix:[0,0,0,0]}, setT={}, setN={};
function strike(set,k,pan=0,cool=.13,gain=1){ const t=physT; if(t<(setT[set[0]]??-9)+cool&&k<(setN[set[0]]?.k||0)+.25) return; let i=Math.random()*set.length|0; if(set.length>1&&i==setN[set[0]]?.i) i=(i+1)%set.length; setT[set[0]]=t;setN[set[0]]={i,k};
  snd.n++;snd.last=set[i];snd.vol=gain*(.14+1.4*k**1.15);snd.rate=(1.22-.34*k)*(.93+Math.random()*.14)*Math.pow(kM,-.12); snd.log.push([set[i],snd.vol,snd.rate,snd.n]); if(snd.log.length>12) snd.log.shift(); play(set[i],snd.vol,snd.rate,pan,0); }
const ROCKL=['rock1','rock2','rock3'],ROCKH=['stone1','stone2','stone3'],TREES=['tree1','tree2','tree3'],TWIGS=['twig1','twig2','twig3','twig4'],METAL=['metal1','metal2','crash'],SUSP=['susp1','susp2','susp3'],RATTLE=['rattle1','rattle2','rattle3'],SPLASH=['splash1','splash2','splash3'],PLUNGE=['plunge1','plunge2'];
/* Wheels coming down after a jump. Every axle works by itself, so a car that lands nose first is heard twice. The strength is the speed
   at which the car over that axle closed in on the ground a moment before; hard landings also shake the loose bodywork. */
function landing(dt){ for(let i=0;i<NW;i+=2){ const a=car.wheels[i],b=car.wheels[i+1]; if(!a.con&&!b.con){ a.fly=(a.fly||0)+dt; a.vy=(a.pv+b.pv)/2; continue }
    const n=(a.con?a:b).n,v=-(a.vy||0)*n.y-car.v.x*n.x-car.v.z*n.z,k=clamp((v-.8)/7,0,1); if((a.fly||0)>.15&&k>.04){ strike(SUSP,k,0,.09,1.1); if(k>.22) strike(RATTLE,(k-.22)/.78,(Math.random()-.5)*.5,.25,.55) } a.fly=0; } }
/* Water. Every axle that drives into it splashes by the speed of the entry (plop, set in fx.js), a fast nose or a car that drops in from a jump adds
   a heavy plunge. After that the wheels plough: the loop follows how deep they stand and how fast they roll or spin, on the bed or afloat. */
let wadeK=0;
function splashing(dt,sp){ let q=0; for(const w of car.wheels){ if(w.plop){ const E=w.plop,k=clamp(.36+.28*E,0,.75)*(w.front?1:.85); w.plop=0; strike(SPLASH,k,(w.x>0?-1:1)*.3,.09,2.1); if(w.front&&E>.7) strike(PLUNGE,clamp(E*.42,0,.6),0,.5,1.5) }
    if(w.wet>.02) q+=Math.sqrt(Math.min(1,w.wet/.22))*Math.pow(clamp((Math.max(sp,Math.abs(w.om)*w.r*.8)-.2)/9,0,1),.45)/NW; }
  if(car.plunge){ strike(PLUNGE,clamp(.25+.4*car.plunge,0,.85),0,.4,1.7); car.plunge=0 }
  wadeK=damp(wadeK,q,q>wadeK?14:5,dt); snd.wade=wadeK; if(Math.random()<dt*wadeK*3.5) strike(SPLASH,wadeK*(.05+.3*Math.random()),Math.random()-.5,.16,1.7); }
// driving through bushes: which of them the body has just reached, and how much foliage it drags along
let brushK=0,crackT=0;
function brushing(dt,sp){ let sum=0; const H=spec.half; for(const o of nearB){ const x=o.x-car.p.x,z=o.z-car.p.z,a=Math.abs(x*lf.x+z*lf.z)-H[0],b=Math.abs(x*fw.x+z*fw.z)-H[1],d=Math.hypot(Math.max(0,a),Math.max(0,b)),q=clamp(1.15-d/Math.max(.2,o.r),0,1),was=o.in; o.in=q>.3&&car.air<.3;
    if(!o.in) continue; sum+=q*(.35+.65*o.w); if(!was&&sp>1.5) strike(TWIGS,clamp(sp/20,0,1)*(.45+.55*o.w),(x*lf.x+z*lf.z>0?-1:1)*.35,.10,1.2); }
  brushK=damp(brushK,Math.min(1,sum),sum>brushK?18:6,dt); if((crackT-=dt)<=0&&brushK>.25&&sp>2){ crackT=.12+Math.random()*.5; if(Math.random()<.35+sp*.03) strike(TWIGS,clamp(sp/26,.02,.8)*brushK,Math.random()-.5,.08,.85) } }
/* The car slips down a slope with nobody on the pedals: the ground under the wheels rustles. Every wheel gives its own share, by how fast its
   tyre drags over the ground or creeps downhill; loose ground, stones, plants and water each have their own sound (slideMix, in this order). */
let slideK=0;
function sliding(dt,sp){ const X=snd.slideMix; let q=0,a=0,b=0,c=0,d=0,n=0; if(car.thr<.1&&!car.rev&&sp>.02) for(const w of car.wheels){ if(!w.con) continue;
    const down=(car.v.x*w.n.x+car.v.z*w.n.z)/(sp*Math.max(.3,w.n.y)), drag=Math.abs(w.om)*w.r<sp*.5?sstep(.02,.12,down):0, roll=sstep(.06,.20,down)*(1-sstep(2,5,sp))*.7;
    q+=Math.max(drag,roll)/NW; const x=w.cp.x,z=w.cp.z,f=at(z).f,wet=Math.min(1,w.wet*5),so=w.rock?0:softAt(x,z); a+=(.25+.75*so)*(1-wet*.6); b+=(1-so)*(1-f*.7)*(1-wet*.6); c+=f*(1-wet); d+=wet; n++; }
  q*=Math.pow(clamp(sp/2.5,0,1),.6); if(n){ const k=1-Math.exp(-8*dt); [a,b,c,d].forEach((v,i)=>X[i]+=(v/n-X[i])*k) } slideK=damp(slideK,q,q>slideK?14:6,dt); snd.slide=slideK; }
/* Tyres rolling. Sand, earth, grass and gravel each have a loop; rollMix holds their shares, taken from the ground under every wheel (grass where
   it is drawn green, sand where it is loose, gravel among rocks and near the cliffs, packed earth elsewhere). One wheel is looked up per frame. */
const ROLLV=[1.9,2.4,2.0,2.0]; let rollK=0,rollW=0;
function rolling(dt,sp){ const X=snd.rollMix, w=car.wheels[rollW=(rollW+1)%NW];
  if(w.con){ const x=w.cp.x,z=w.cp.z,s=at(z),ad=Math.abs(x-s.c),E=w.ear||(w.ear=[0,1,0,0]), st=w.rock?1:clamp(s.rk*.85+s.tn*.35+sstep(8,16,ad)*(1-s.pl*.8)*.6-s.sm*.2,0,1)*(1-s.f*.8);
    groundInfo(x,z,groundAt(x,z)); const g=w.rock?0:clamp(GC[3]*1.2,0,1),so=sstep(.22,.62,softAt(x,z)); E[2]=g;E[3]=(1-g)*st;E[0]=(1-g)*(1-st)*so;E[1]=(1-g)*(1-st)*(1-so); }
  let q=0,n=0; const M=[0,0,0,0]; for(const w of car.wheels) if(w.con&&w.ear){ const k=1-Math.min(1,w.wet*6)*.9; q+=k*Math.pow(clamp((Math.min(sp,Math.abs(w.om)*w.r+sp*.5)-.15)/16,0,1.5),.75)/NW; for(let i=0;i<4;i++) M[i]+=w.ear[i]; n++ }
  if(n){ const k=1-Math.exp(-9*dt); for(let i=0;i<4;i++) X[i]+=(M[i]/n-X[i])*k } rollK=damp(rollK,q,q>rollK?12:9,dt); snd.roll=rollK; }
let reelK=0,dragK=0,revK=0,revR=1,steerWas=0,scrubK=0,scrubR=1;
let gear=0,rpm=.2,shiftT=0,wasBoost=false;
function sound(dt){
  const om=Math.abs(car.wheels[2].om+car.wheels[3].om)*.5*car.wheels[2].r/.56, UPS=[15,28,42,99],DN_=[0,11,22,35],TOP=[17,31,46,66];
  shiftT-=dt; if(shiftT<=0){ if(gear<3&&om>UPS[gear]){gear++;shiftT=.28}else if(gear&&om<DN_[gear]){gear--;shiftT=.2} }
  const want=!eng.run?0:clamp(om/TOP[gear],.17,1.12)+(shiftT>0&&gear?-.06:0)+(car.air>.15?car.thr*.22:0); rpm=eng.run?damp(rpm,Math.max(want,.17+car.thr*.18),rpm>want+.2&&eng.spin<.999?4:11,dt):damp(rpm,0,3.5,dt);
  const sp=Math.hypot(car.v.x,car.v.z); brushing(dt,sp); landing(dt); sliding(dt,sp); rolling(dt,sp); splashing(dt,sp);
  if(!au?.on) return; const t=au.A.currentTime,set=(p,v,k=.05)=>p.setTargetAtTime(v,t,k),L=au.L, load=Math.max(car.thr*(shiftT>0?.35:1),(car.rev||0)*.6), F=(21+rpm*92)*spec.pitch*(.35+.65*eng.spin);
  const hi=sstep(.30,.72,rpm), vol=(.42+.42*load+(car.boost?.15:0))*sstep(0,.55,eng.spin)*(1-.45*wadeK); // water damps the engine a little, so the splashes stand out
  if(L['engine-low']){set(L['engine-low'].s.playbackRate,F/28.3,.03);set(L['engine-low'].g.gain,vol*Math.cos(hi*1.35))} if(L['engine-high']){set(L['engine-high'].s.playbackRate,F/53.8,.03);set(L['engine-high'].g.gain,vol*Math.sin(hi*1.571)*.9)}
  set(au.lp.frequency,320+rpm*1500+load*3300*(.35+rpm)); set(au.wet.gain,inTun*.55,.15);
  let slip=0,con=0,wet=0,rough=0; for(const w of car.wheels){if(w.con){con++;slip+=Math.min(w.slip,2);wet=Math.max(wet,w.wet||0);rough+=Math.abs(w.sv)}} slip/=NW;con/=NW;rough/=NW;
  const v=clamp(sp/28,0,1.2),s=at(car.p.z),ad=Math.abs(car.p.x-s.c),stony=clamp(.16+s.rk*.75+s.tn*.4+sstep(8,16,ad)*(1-s.pl*.8)*.5-s.sm*.1,0,1)*(wet>.05?.2:1);
  const lay=(n,g,r,f)=>{const l=L[n];if(!l)return;set(l.g.gain,g,.06);set(l.s.playbackRate,r,.08);if(f)set(l.f.frequency,f,.08)};
  const X=snd.slideMix,sl=n=>slideK*X[n],sv=Math.min(1,sp/3); // sliding downhill opens the same loops, never quieter than they already are
  { let q=0; for(const b of loads.values()) if(b.on&&b.awake&&b.con) q=Math.max(q,clamp(Math.hypot(b.v.x,b.v.z)/2.5,0,1)*clamp(1.2-Math.hypot(b.p.x-car.p.x,b.p.z-car.p.z)/40,0,1)*(1-b.wet)); dragK=damp(dragK,q,9,dt); snd.drag=dragK }
  lay('sand',Math.max(dragK*.5,con*(v*.25+slip*.45)*(1-stony*.5)*(wet>.05?.3:1),sl(0)*.6),.62+v*.62+sl(0)*.12,900+v*4200+sl(0)*(700+1300*sv));
  lay('gravel',Math.max(dragK*.4,con*stony*(Math.pow(v,.8)*.35+slip*.5+Math.min(.3,rough*.10)),sl(1)*.55),.65+v*.55,1800+v*7000+sl(1)*1500*(1+sv));
  // every ground at its own level, so that they are equally clear over the engine; faster is brighter and higher
  ['sand','dirt','grass','gravel'].forEach((n,i)=>lay('roll-'+n,rollK*Math.sqrt(snd.rollMix[i])*ROLLV[i],.68+v*.50,2200+v*11000));
  lay('skid',con*clamp(slip-.55,0,1.2)*.22*(1-stony*.5),.62+v*.25,2600);
  // reverse gear whines with the speed, louder under power; with the engine off nothing drives the gearbox
  { const back=-car.v.dot(fw),q=eng.run&&car.thr<.2&&back>.15&&up.y>.3?sstep(.1,1.8,back)*(.45+.55*(car.rev||0)):0; if(revK<.02&&q>.02) revR=(.96+Math.random()*.08)*Math.pow(kM,-.3);
    revK=damp(revK,q,q>revK?9:7,dt); snd.rev=revK; snd.revR=revR*clamp(.22+back*.17,.22,2.2); const rl=WIN.reel&&WIN.L>1.6?1:0,ld=WIN.T/WPULL; reelK=damp(reelK,rl,rl?14:18,dt); snd.reel=reelK; // the winch is the same kind of gear whine, higher and labouring under load
    lay('reverse',Math.max(revK*.5,reelK*(.34+.22*ld)),reelK>revK?1.75-.65*ld:snd.revR,reelK>revK?3200:1500+back*420+(car.rev||0)*1400); }
  // tyres turned on the spot; once the car rolls the other sounds cover it
  { const rate=Math.abs(car.steer-steerWas)/Math.max(dt,.001),q=con*Math.pow(clamp(rate/1.6,0,1),.7)*(1-sstep(.4,2,sp))*(wet>.05?.35:1); steerWas=car.steer; if(scrubK<.02&&q>.02) scrubR=(.88+Math.random()*.24)*Math.pow(kM,-.15);
    scrubK=damp(scrubK,q,q>scrubK?25:9,dt); snd.scrub=scrubK; lay('scrub',scrubK*1.05,scrubR*(.85+.25*scrubK),1600+stony*3200+scrubK*1500); }
  snd.brush=brushK*sstep(.3,9,sp); lay('brush',Math.max(snd.brush*.8,sl(2)*.4),.80+v*.45,2600+v*7000);
  let falls=0; for(const h of fallsNear(car.p.z)) falls=Math.max(falls,h.pw*clamp(1.15-Math.hypot(cam.position.x-h.x,cam.position.z-h.z)/70,0,1)**2); lay('wade',Math.max(wadeK*2.5,sl(3)*.35),.82+v*.35,2600+v*5500+wadeK*1500); ambience(falls,v);
  // one-shots: wheels over stones, stones flung at the floor, body hits, landings
  car.wheels.forEach((w,i)=>{ const pan=(w.x>0?-1:1)*.4; if(w.rock&&!w.rk0&&sp>2) play('pebble'+(1+i%3),clamp(.25+sp*.03,0,1)*clamp(w.rock*4,.35,1.1),.65+Math.random()*.5,pan,.03); if(w.rock>.14&&!w.rk0&&sp>3) strike(ROCKL,clamp(sp*w.rock/9,0,.7),pan,.12,.8); w.rk0=w.rock;
    if(w.con&&Math.random()<dt*(slip*5+stony*v*9)) play('pebble'+(1+(Math.random()*3|0)),.10+Math.random()*.28,1+Math.random()*1.1,pan,.04); });
  if(blow.v>0){ const k=clamp((blow.v-.4)/12,0,1),p=blow.pan; if(blow.kind==3) strike(TREES,k,p); else strike(k<.28||!blow.kind?ROCKL:ROCKH,blow.kind?k:k*.8,p); if(k>.38) strike(METAL,(k-.38)/.62,p*.5,.4,.8); }
  if(car.landed>.3){play('land',clamp(car.landed*.75,.25,1.1),(1.08-Math.min(.3,car.landed*.12))*(.95+Math.random()*.1),0,.25)}
  if(car.boost&&!wasBoost) play('nitro',.8,1,0,.4); wasBoost=car.boost; }
// surroundings and score: wind, crickets at night, birds and falls in oases; drums rise with speed
function ambience(falls,v){ const t=au.A.currentTime,s=at(car.p.z),op=1-inTun, lay=(n,g,r,f)=>{const l=au.L[n];if(!l)return;l.g.gain.setTargetAtTime(g,t,.35);l.s.playbackRate.setTargetAtTime(r,t,.3);l.f.frequency.setTargetAtTime(f,t,.3)};
  lay('falls',falls*.95,.75,5200); lay('wind',(.30+.35*s.pl+.30*v)*(.25+.75*op),.8+v*.45,900+v*2600); lay('crickets',dark*op*(.22+.40*Math.max(s.o,s.f)),1,9000); lay('birds',(1-dark)*op*Math.max(s.o,s.f)*.75,1,9000);
  if(au.M){ const go=demo||paused?0:clamp(.35+v*.8+(car.boost?.2:0),0,1); au.M[0].gain.setTargetAtTime(go,t,go?.7:1.4); au.M[1].gain.setTargetAtTime(1-.35*go,t,1); } }

