/* ================= vehicle physics ================= */
const G=9.81,KT=170000,CT=1300; let M=1300,IN=V(1900,2200,900),MW=46,kM=1,NW=4,spec=SPECS[0],BP=[];
const SAG=.235, KS=12000, K3=28350, CB=1750, CR=2500, KROLL=9500, BUMP=.32, DROOP=.28; // per 3188 N of static wheel load
const car={p:V(),v:V(),q:new THREE.Quaternion(),w:V(),steer:0,air:0,nitro:1,thr:0,brk:0,hit:0,g:0,wheels:[]};
function fitCar(sp){ // turn a spec into wheels, loads and spring rates
  spec=sp; M=sp.M; kM=M/1300; IN=V(...sp.I); NW=sp.wheels.length*2; MW=46*Math.sqrt(kM); const old=COMY; COMY=sp.com; car.p.y+=COMY-old;
  BP=sp.bp.flatMap(([x,y,z])=>[V(x,y-COMY,z),V(-x,y-COMY,z)]);
  // static load: front axle against the rear group, balanced about the centre of mass
  const zf=sp.wheels[0][1], rear=sp.wheels.slice(1), zr=-rear.reduce((a,w)=>a+w[1],0)/rear.length, Lf=M*G*zr/(zf+zr)/2, Lr=M*G*zf/(zf+zr)/2/rear.length;
  car.wheels.length=0; sp.wheels.forEach(([x,z,r],a)=>{for(const s of[1,-1]){const s0=r-COMY,q=(a?Lr:Lf)/3188;car.wheels.push({x:x*s,z,r,s0,q,front:!a,s:s0,sv:0,om:0,rot:0,fn:0,slip:0,con:false,pv:0,n:V(0,1,0),cp:V(),an:V(),hold:false,a:0,rs:z/sp.wheels.at(-1)[1]})}}); // rs: axles nearer to the middle turn less, as the geometry wants
  for(const w of car.wheels) w.om=car.v.length()/w.r; }
const f=V(),T=V(),up=V(),fw=V(),lf=V(),rel=V(),hub=V(),pv=V(),wf=V(),tf=V(),ts=V(),Fc=V(),t1=V(),t2=V(),iq=new THREE.Quaternion();
const addF=(F,r)=>{f.add(F);T.add(t2.crossVectors(r,F))};
/* The hardest blow of the frame for the sound: v is the speed into the obstacle in m/s, kind: 0 ground, 2 stone or cliff, 3 tree.
   A blow starts a sound only on a new contact: a car that leans on something or slides along it stays quiet until it is hit harder. */
const blow={v:0,kind:0,pan:0}, touchT={g:-9,l:-9,r:-9}; let physT=0;
function knock(v,kind,o,k,pan){ const fresh=physT-(o[k]??-9)>.22; o[k]=physT; if(v>(fresh?.5:3)&&v>blow.v){blow.v=v;blow.kind=kind;blow.pan=pan} }
const input={steer:0,gas:0,brake:0,hand:0,nitro:0};
function normalAt(x,z,o){const e=.35;return o.set(groundAt(x-e,z)-groundAt(x+e,z),2*e,groundAt(x,z-e)-groundAt(x,z+e)).normalize()}
function reset(z){ const s={...at(z)},s1=at(z+4).c; car.p.set(s.c,0,z); car.q.setFromAxisAngle(UP,Math.atan2(s1-s.c,4)); 
  let y=-1e9;for(let a=-2;a<=2;a+=.5)for(let b=-1.2;b<1.3;b+=.6)y=Math.max(y,groundAt(s.c+b,z+a)); car.p.y=y+COMY+.12; car.v.set(0,0,0);car.w.set(0,0,0);car.flip=0; winchOff(true);
  for(const w of car.wheels){w.s=w.s0-.05;w.sv=0;w.om=0;w.pv=0;w.sq=0;w.hold=false} }
function step(h){ physT+=h;
  f.set(0,-M*G,0);T.set(0,0,0);
  up.set(0,1,0).applyQuaternion(car.q);fw.set(0,0,1).applyQuaternion(car.q);lf.set(1,0,0).applyQuaternion(car.q);
  const vf=car.v.dot(fw), sp=car.v.length(), boost=input.nitro&&car.nitro>0&&input.gas>.1;
  car.thr=damp(car.thr,input.gas,9,h);
  const wantRev=eng.run&&input.brake>.1&&vf<1.5&&input.gas<.1; // with the engine off the pedal only brakes
  car.rev=wantRev?input.brake:0;
  let drive=car.thr*Math.min(spec.F,(boost?1.8:1)*spec.P/Math.max(4,Math.abs(vf)))*(boost?1.35:1); if(wantRev) drive=-input.brake*6000*kM*(1+.9*clamp(WIN.T/2500,0,1))*clamp(1+vf/9,0,1);
  // Off the gas the drivetrain holds the car back: it takes up the pull of the slope and a little more, so a car never gains speed downhill by itself
  // and stops in the end. Only where the ground is too steep to hold a car it keeps slipping down at walking pace.
  let coast=0; if(!wantRev&&!(WIN.fix&&WIN.reel)&&input.gas<.05){ const dn=clamp(Math.abs(vf)<.3?Math.abs(fw.y):-fw.y*Math.sign(vf),0,.9),vc=dn>.42?.7+2*(dn-.42):0; coast=Math.max(900*sstep(2.5,1,sp),406*(.6+G*dn))*(vc?lerp(.5,1,Math.min(1,sp/vc)):1); }
  const pedal=Math.max(wantRev?0:input.brake*3000,WIN.hold?5200:WIN.side*5200*(1-.9*sstep(9500,14000,WIN.T))),brake=Math.max(pedal,coast)*kM*4/NW; car.brk=Math.max(pedal,sp<1.5?coast:0)*kM*4/NW; // the tail lights follow the pedal
  const maxA=lerp(.60,.15,clamp((sp-4)/30,0,1)); car.steer=damp(car.steer,input.steer*maxA,8,h);
  let ground=0,scrape=false;
  for(let i=0;i<NW;i++){ const w=car.wheels[i],front=w.front,o=car.wheels[i^1],WR0=w.r,SREST=w.s0,SMAX=SREST+BUMP,SMIN=SREST-DROOP;
    // Ackermann-like steering
    w.a=front?car.steer*(1+(w.x>0?1:-1)*car.steer*.22):-car.steer*(spec.rearSteer||0)*w.rs*sstep(16,6,sp); // optional per car: rear wheels turn against the front ones at low speed
    rel.copy(lf).multiplyScalar(w.x).addScaledVector(up,w.s).addScaledVector(fw,w.z); hub.copy(car.p).add(rel);
    pv.crossVectors(car.w,rel).add(car.v); const mountUp=pv.dot(up), acc=clamp((mountUp-w.pv)/h,-160,160); w.pv=mountUp;
    pv.addScaledVector(up,w.sv);
    wf.copy(fw).multiplyScalar(Math.cos(w.a)).addScaledVector(lf,Math.sin(w.a));
    const fh=Math.hypot(wf.x,wf.z)||1,ux=wf.x/fh,uz=wf.z/fh; let hc=-1e9;onRock=0;
    for(let k=-3;k<=3;k++){const a=k*.155; hc=Math.max(hc,surf(hub.x+ux*a,hub.z+uz*a)+Math.sqrt(WR0*WR0-a*a))}
    if(!onRock) hc-=w.sink||0; w.rock=onRock; const wl=waterLevel(hub.z); w.wet=wl>-1e8?clamp(wl-(hub.y-WR0),0,1.5):0;
    if(w.wet>.02){ t1.copy(car.v).multiplyScalar(-w.wet*(260+34*sp)); t1.y+=w.wet*2600; addF(t1.clampLength(0,9000),rel);
      const row=clamp((w.om*WR0-pv.dot(wf))/8,-1,1)*w.wet*520; addF(t1.set(ux*row,0,uz*row),rel); } // the treads row: a car that floats off the bed still crawls where the wheels turn it
    normalAt(hub.x,hub.z,w.n); const pen=(hc-hub.y)*w.n.y; let Fn=0,upF=0; w.con=pen>0; w.pen=Math.max(0,pen); w.slip*=1-h*8;
    if(pen>0&&up.y>-.2){ ground++;
      Fn=clamp(KT*Math.max(1,w.q)*pen-CT*pv.dot(w.n),0,42000*Math.max(1,w.q));
      tf.copy(wf).addScaledVector(w.n,-wf.dot(w.n)).normalize(); ts.crossVectors(w.n,tf);
      const vl=pv.dot(tf),vs=pv.dot(ts),ref=Math.max(Math.abs(vl),3.2),mu=(front?1.08*(1-.5*WIN.side):input.hand?.85:1.22)*spec.mu;
      const sx=(w.om*WR0-vl)/ref/.15, sy=-vs/ref/.17, r=Math.max(1e-4,Math.hypot(sx,sy)), cv=(r<1?r*(2-r):Math.max(.80,1-.09*(r-1)))/r;
      const Gx=mu*Fn*cv/(ref*.15), I=7;
      let om=(w.om+h/I*(drive/NW*WR0+WR0*Gx*vl))/(1+h/I*WR0*WR0*Gx);
      const bt=brake*(front?.6:.4)*WR0*1.6+(!front&&input.hand?5200:0)+Fn*.012, db=h/I*bt/(1+h/I*WR0*WR0*Gx); om=Math.abs(om)<db?0:om-Math.sign(om)*db; w.om=om;
      let Fx=clamp(Gx*(om*WR0-vl),-mu*Fn,mu*Fn), Fy=mu*Fn*cv*sy;
      // a locked wheel that hardly moves grips the spot it stands on: slip friction alone gives no force at rest, so a parked car would creep downhill for ever
      if(om===0&&Math.hypot(vl,vs)<.4){ if(!w.hold){w.hold=true;w.an.copy(hub)} const k=40000*w.q,b=bt/WR0/k,m=mu*Fn/k; t1.copy(hub).sub(w.an); const dl=clamp(t1.dot(tf),-b,b),ds=clamp(t1.dot(ts),-m,m);
        w.an.copy(hub).addScaledVector(tf,-dl).addScaledVector(ts,-ds); Fx-=k*dl; Fy-=k*ds; const l=Math.hypot(Fx,Fy),c=l>mu*Fn?mu*Fn/l:1; Fx*=c; Fy*=c; } else w.hold=false;
      w.slip=Math.max(w.slip,Math.min(3,Math.hypot((om*WR0-vl),vs)*.35));
      Fc.copy(w.n).multiplyScalar(Fn).addScaledVector(tf,Fx).addScaledVector(ts,Fy);
      upF=Fc.dot(up); Fc.addScaledVector(up,-upF);
      w.cp.copy(hub).addScaledVector(w.n,-WR0+Math.max(0,pen));
      t1.copy(rel).addScaledVector(up,-WR0*.25); addF(Fc,t1);
    } else { w.hold=false; w.om+=h/7*(drive/NW*WR0*.5); w.om*=1-h*(.05+1.8*Math.min(1,w.wet/.4)+(car.brk?12:0)+(!front&&input.hand?15:0)); w.om=clamp(w.om,-110,110) }
    w.fn=Fn;
    // quarter-car: progressive spring, asymmetric damper, anti-roll bar, bump stops
    const x=w.s-(SREST-SAG); let Fs=w.q*(KS*x+K3*x*x*x+(w.sv>0?CB:CR)*w.sv+KROLL*(w.s-o.s));
    if(w.s>SMAX-.11) Fs+=95000*Math.max(1,w.q)*(w.s-SMAX+.11); if(w.s<SMIN+.05) Fs+=90000*(w.s-SMIN-.05);
    t1.copy(up).multiplyScalar(Fs); rel.addScaledVector(up,-w.s); addF(t1,rel);
    w.sv+=h*((upF-Fs)/MW-G*up.y-acc); w.s+=w.sv*h;
    if(w.s>SMAX){w.s=SMAX; if(w.sv>0){car.hit=Math.max(car.hit,w.sv*.12);w.sv=0}} if(w.s<SMIN){w.s=SMIN;w.sv=Math.max(0,w.sv)}
    w.rot+=w.om*h;
  }
  // chassis contact with ground and canyon walls
  const s=at(car.p.z),dc=(sectI(Math.floor(car.p.z)+2).c-sectI(Math.floor(car.p.z)-2).c)/4;
  for(const b of BP){ rel.copy(b).applyQuaternion(car.q); hub.copy(car.p).add(rel); pv.crossVectors(car.w,rel).add(car.v);
    const y=groundAt(hub.x,hub.z)-hub.y;
    if(y>0){ scrape=true; normalAt(hub.x,hub.z,t1); const vn=pv.dot(t1),N=clamp(55000*y*t1.y-3500*vn,0,45000)*kM; wf.copy(pv).addScaledVector(t1,-vn); const l=wf.length(); 
      Fc.copy(t1).multiplyScalar(N).addScaledVector(wf,-Math.min(.35*N,l*900)/(l+.01)); addF(Fc,rel); car.hit=Math.max(car.hit,N/kM*6e-6); knock(-vn*.6,0,touchT,'g',0); }
    const q=at(hub.z),d=hub.x-q.c,sd=d>0?1:-1,lim=(d>0?q.l:q.r)+q.tw-1.2,e=Math.abs(d)-lim;
    if(e>0){ t1.set(-sd,0,sd*dc).normalize(); const vn=pv.dot(t1),N=clamp(38000*e-3000*vn,0,40000)*kM; Fc.copy(t1).multiplyScalar(N); addF(Fc,rel); car.hit=Math.max(car.hit,N/kM*8e-6); knock(-vn,2,touchT,sd>0?'l':'r',(b.x>0?-1:1)*.4); } }
  for(const o of near) if(o.kind>=2) for(const z of spec.sph){ rel.copy(fw).multiplyScalar(z); hub.copy(car.p).add(rel); t1.set(hub.x-o.x,hub.y-o.y-o.h*.25,hub.z-o.z); if(o.kind>=3) t1.y=0; const l=t1.length(),e=o.r*.9+.95-l;
    if(e>0&&l>.01){t1.divideScalar(l);pv.crossVectors(car.w,rel).add(car.v);const N=clamp(70000*e-4000*pv.dot(t1),0,70000)*kM;Fc.copy(t1).multiplyScalar(N);addF(Fc,rel);car.hit=Math.max(car.hit,N/kM*7e-6);scrape=true;knock(-pv.dot(t1),o.kind==3?3:2,o,'ct',t1.dot(lf)*.5);o.touched=1} }
  // water rocks the car: slow uneven roll, pitch and heave, weaker at speed, stronger while the wheels churn. hullWaves() keeps time with it
  { let d=0,c=0; for(const w of car.wheels){ d+=Math.min(1,w.wet/.30)/NW; if(w.wet>.02) c+=Math.min(1,Math.abs(w.om*w.r-vf)/9)/NW; } car.afloat=damp(car.afloat||0,d,2.5,h); car.churn=damp(car.churn||0,c,4,h); car.bob=((car.bob||0)+h)%628.3185;
    const lift=1-ground/NW,k=car.afloat*(1-.7*clamp(sp/14,0,1))*(1+.5*car.churn)*(1-.75*lift)*kM,b=car.bob; if(lift>0&&car.afloat>.05){ t1.copy(car.w).addScaledVector(up,-car.w.dot(up)); T.addScaledVector(t1,-3200*kM*lift*car.afloat).addScaledVector(t1.crossVectors(up,UP),5000*kM*lift*car.afloat); } // off the bed only the water holds it level
    if(k>.01&&up.y>.5){ T.addScaledVector(fw,k*1350*(Math.sin(b*3.1)+.45*Math.sin(b*4.7+1.3))).addScaledVector(lf,k*2000*(Math.sin(b*2.5+1)+.45*Math.sin(b*3.9))); f.y+=k*1100*Math.sin(b*4.3); } }
  winchPhys(h);
  // drag and light driver assists
  if(ground&&up.y<.90){ t1.crossVectors(up,UP); T.addScaledVector(t1,15000*kM).addScaledVector(fw,-1800*kM*car.w.dot(fw)); }
  f.addScaledVector(car.v,-(45+1.5*sp)*spec.drag); { // stability assist: turn the nose back towards the direction of travel (off with the handbrake)
    const b=sp>5&&vf>0?Math.atan2(car.v.dot(lf),vf):0,db=Math.sign(b)*Math.max(0,Math.abs(b)-.10);
    if(!input.hand) T.addScaledVector(up,clamp(db,-.7,.7)*(ground?13000:3500)*IN.y/2200); }
  if(ground) T.addScaledVector(up,-(input.hand?1200:2300)*IN.y/2200*car.w.dot(up));
  else { t1.crossVectors(up,UP); T.addScaledVector(t1,(scrape?9000:5200)*IN.x/1900).addScaledVector(car.w,-2600*IN.x/1900); T.addScaledVector(lf,(input.brake-input.gas*.25)*-500); }
  car.air=ground||scrape?0:car.air+h;
  if(boost&&ground) car.nitro=Math.max(0,car.nitro-h*.3); else if(!input.nitro) car.nitro=Math.min(1,car.nitro+h*.14); car.boost=boost;
  // integrate
  car.v.addScaledVector(f,h/M); iq.copy(car.q).conjugate(); T.applyQuaternion(iq); t1.copy(car.w).applyQuaternion(iq); t2.copy(t1).multiply(IN); T.sub(t2.crossVectors(t1,t2.clone()));
  t1.addScaledVector(T.divide(IN),h).applyQuaternion(car.q); car.w.copy(t1).clampLength(0,9);
  car.p.addScaledVector(car.v,h); const w=car.w; _q.set(w.x*h/2,w.y*h/2,w.z*h/2,0).multiply(car.q); car.q.set(car.q.x+_q.x,car.q.y+_q.y,car.q.z+_q.z,car.q.w+_q.w).normalize();
}

