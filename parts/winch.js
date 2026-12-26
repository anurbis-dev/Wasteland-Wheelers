/* ================= winch and the things it moves =================
   Loads are rigid bodies: stuck buggies, logs and pipes from findsAt() in world.js, and boulders, which leave the scenery when the hook takes them.
   A load rests on a few balls (pts) that touch the ground; it sleeps, and costs nothing, until the rope or a car moves it.
   WIN: the rope. b: the load, fix: a point of something that never moves (a tree, a cliff, a big stone), L: rope that is out, T: its pull in newtons. */
const WLEN=26, WREACH=21, WPULL=15000, WK=70000, WIN={b:null,fix:null,at:V(),name:'',L:0,T:0,d:0,fly:0,bow:0,sag:0,mid:0,fx:0,wet:0,back:0,reel:0,side:0,hold:false,spin:0,end:V(),a:V()}, loads=new Map(), loadG=new THREE.Group(); scene.add(loadG);
const hooked=()=>!!(WIN.b||WIN.fix), wA=V(),wB=V(),wC=V(),wD=V(),wE=V(),wF=V(),wTq=V(),wN=V(),wQ=new THREE.Quaternion(),wM=new THREE.Matrix4();
/* material of a load: vertex colours, light of the place it is in; lit: how much sun gets there */
function loadMat(o){ const lit={value:1},m=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,side:THREE.DoubleSide,roughness:.8,metalness:.12,...o}); m.lit=lit; m.customProgramCacheKey=()=>'load';
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,U,{uLit:lit}); s.vertexShader=giVert+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ngiAt((modelMatrix*vec4(transformed,1.)).xyz);');
    s.fragmentShader='uniform float uLit;\n'+giFrag+s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse*=uLit;reflectedLight.directSpecular*=uLit;{float k=mix(.4,.95,vG1.a);reflectedLight.indirectDiffuse*=k;reflectedLight.indirectSpecular*=k;}reflectedLight.indirectDiffuse+=material.diffuseColor*bounce(normal);'); }; return m; }
/* --- shapes --- */
const RX90=new THREE.Matrix4().makeRotationX(Math.PI/2), LOGL=8.6, PIPEL=8.4, loadGeo={};
function tint(g,f){ const c=g.c,p=g.p; for(let i=0;i<p.length;i+=9){ const x=(p[i]+p[i+3]+p[i+6])/3,y=(p[i+1]+p[i+4]+p[i+7])/3,z=(p[i+2]+p[i+5]+p[i+8])/3; for(let k=0;k<9;k+=3) f(c,i+k,x,y,z,h2(i,71)) } return g }
function shapeOf(k){ if(loadGeo[k]) return loadGeo[k]; const g=new Geo,mv=(x,y,z,m)=>new THREE.Matrix4().makeTranslation(x,y,z).multiply(m||RX90);
  if(k=='log'){ const n=9,q=11,R=[]; for(let i=0;i<=n;i++){ const t=i/n,r=.39-.10*t+.05*Math.exp(-t*9); R.push(Array.from({length:q},(_,j)=>{const a=j/q*6.2832,e=r*(1+.12*(h2(i*3+j,17)-.5));return[Math.cos(a)*e,Math.sin(a)*e,(t-.5)*LOGL]})) }
    for(let i=0;i<n;i++)for(let j=0;j<q;j++){const m=(j+1)%q;g.poly([0x5a4330,0x6b5039,0x4a3626][h2(i,j*5)*3|0],[R[i][j],R[i][m],R[i+1][m],R[i+1][j]],false)}
    for(const i of[0,n]){ const c=[0,0,R[i][0][2]],s=i?.004:-.004; for(let j=0;j<q;j++){const a=R[i][j],b=R[i][(j+1)%q],l=(p,f)=>[p[0]*f,p[1]*f,p[2]+s*(1-f)];g.tri(l(a,.86),l(b,.86),c,j%2?0xc39a66:0xb58a57);g.poly(0x8a6742,[a,b,l(b,.86),l(a,.86)],false)} }
    for(const[z,a,l]of[[1.1,.6,.55],[2.3,2.5,.7],[-.6,4.3,.4],[3.2,5.4,.6]]) g.bar(0x54402e,[Math.cos(a)*.25,Math.sin(a)*.25,z],[Math.cos(a)*(.3+l),Math.sin(a)*(.3+l),z+l*.5],.055,false,6); }
  else if(k=='pipe'){ const ring=(r0,r1,z,c)=>g.add(new THREE.RingGeometry(r0,r1,18),c,new THREE.Matrix4().makeTranslation(0,0,z)); g.add(new THREE.CylinderGeometry(.36,.36,PIPEL,18,12,true),0x7d8a8c,RX90).add(new THREE.CylinderGeometry(.325,.325,PIPEL,18,1,true),0x4a3a30,RX90);
    for(const s of[-1,1]){ const z=s*PIPEL/2; ring(.325,.44,z,0x8d9698);ring(.36,.44,z-s*.07,0x6c7678); g.add(new THREE.CylinderGeometry(.44,.44,.07,18,1,true),0x9aa3a5,mv(0,0,z-s*.035)); for(let i=0;i<9;i++){const a=i/9*6.2832;g.add(new THREE.CylinderGeometry(.018,.018,.13,6),0x3a3f42,mv(Math.cos(a)*.40,Math.sin(a)*.40,z-s*.035))} }
    g.add(new THREE.CylinderGeometry(.364,.364,.5,18,1,true),0xc7a13a,mv(0,0,0));
    tint(g,(c,i,x,y,z,r)=>{const q=sstep(.05,.5,n2(z*1.1+x*2,y*3+40)+r*.3);c[i]=lerp(c[i],.24,q*.8);c[i+1]=lerp(c[i+1],.085,q*.8);c[i+2]=lerp(c[i+2],.035,q*.8)}); }
  else { const sp=SPECS[+k.slice(1)],B={gp:new Geo,gd:new Geo,gc:new Geo,gg:new Geo,gl:new Geo,gr:new Geo}; sp.build(B); for(const n in B){ const o=B[n],K={gg:[.012,.018,.02],gl:[.35,.36,.34],gr:[.16,.01,.008]}[n]; for(let i=0;i<o.p.length;i+=3){ g.p.push(o.p[i],o.p[i+1],o.p[i+2]); g.c.push(...(K||[o.c[i],o.c[i+1],o.c[i+2]])) } }
    const rim=rimOf(...sp.rim),RP=rim.attributes.position.array,RC=rim.attributes.color.array; for(const[x,z,r,w]of sp.wheels) for(const s of[1,-1]){ const k=r/.56; g.add(new THREE.TorusGeometry(r*.76,r*.27,9,20),0x1a1817,new THREE.Matrix4().makeScale(1.25*w,1,1).multiply(new THREE.Matrix4().makeRotationY(Math.PI/2)).setPosition(s*x,r,z)); for(let i=0;i<RP.length;i+=3){g.p.push(s*(x+RP[i]*w),r+RP[i+1]*k,z+RP[i+2]*k);g.c.push(RC[i],RC[i+1],RC[i+2])} }
    // it has stood here for long: faded paint, dust on top, mud on the sills
    tint(g,(c,i,x,y,z,r)=>{ const m=(c[i]+c[i+1]+c[i+2])/3,q=clamp(.26+.4*n2(x*1.7+z*1.3,y*2+9)+.25*r+.75*sstep(1.05,.45,y),0,.93),D=[.30,.155,.085]; for(let j=0;j<3;j++) c[i+j]=lerp(lerp(c[i+j],m,.3),D[j]*(.6+.6*r),q) }); for(let i=1;i<g.p.length;i+=3) g.p[i]-=sp.com; }
  return loadGeo[k]=g.geo(); }
/* --- bodies --- */
const LOADN={log:'Бревно',pipe:'Труба',wreck:'Багги',rock:'Валун'};
function newLoad(o){ return Object.assign({p:V(),v:V(),q:new THREE.Quaternion(),w:V(),home:V(),pts:[],hooks:[],mu:.55,sink:0,fade:1.5,grip:0,buoy:.3,awake:false,still:0,nr:[],nt:0,done:false,seg:0},o); }
const pt=(x,y,z,r)=>({c:V(x,y,z),r,n:V(0,1,0)});
function rodLoad(k,M,L,r,buoy){ const h=L/2; return newLoad({k,M,I:V(M*L*L/12,M*L*L/12,M*r*r*.8),pts:[-1,-.5,0,.5,1].map(t=>pt(0,0,t*(h-r*.5),r)),hooks:[V(0,0,h*.88),V(0,0,-h*.88)],half:h-r*.4,col:[[0,0,0,r]],R:h,buoy}); }
function wreckLoad(v){ const s=SPECS[v],M=[900,720][v],H=s.half; return newLoad({k:'wreck',kind:v,M,I:V(M*1.5,M*1.7,M*.75),mu:.42,buoy:.34,R:2.4,col:[[0,.05,1.35,.95],[0,.05,-1.35,.95]],hooks:[V(0,.62-s.com,H[1]),V(0,.72-s.com,-H[1])],
  pts:[...s.wheels.flatMap(([x,z,r])=>[1,-1].map(q=>pt(q*x,r-s.com,z,r))),...s.bp.filter(b=>b[1]>.9||b[1]<.6).slice(0,4).flatMap(([x,y,z])=>[1,-1].map(q=>pt(q*x,y-s.com,z,.05)))]}); }
// every place on the road has its loads; they are remembered where they were left
function placeLoad(o,i,n){ const b=o.k=='wreck'?wreckLoad(o.v):o.k=='log'?rodLoad('log',850,LOGL,.34,1.5):rodLoad('pipe',620,PIPEL,.40,.25); b.seg=i;b.at=o.at;b.grp=o.k=='wreck'?-1:i; let x=o.x,z=o.z;
  if(o.at=='lake'){ const L=lakeAt(i),c=at(z).c; b.lk=L; let d=7; for(;d<20;d+=.4) if(groundAt(c+L.sd*d,z)<L.lvl-.8) break; x=c+L.sd*d; b.grip=.55;b.fade=2.5;b.sink=.12 } if(o.at=='mud'){ b.sink=.42;b.fade=3;b.grip=.8 }
  b.q.setFromAxisAngle(UP,o.a); let y=-1e9; for(const p of b.pts){ wA.copy(p.c).applyQuaternion(b.q); y=Math.max(y,groundAt(x+wA.x,z+wA.z)-wA.y+p.r) } b.p.set(x,y+.05,z); b.home.set(x,0,z); settle(b); b.home.y=b.p.y; b.key=i+':'+n; return b; }
function settle(b){ b.awake=true; const g=b.grip; for(let i=0;i<600;i++){ if(i%8==0) loadNormals(b); wF.set(0,0,0);wTq.set(0,0,0); loadStep(b,1/240); b.v.multiplyScalar(.985);b.w.multiplyScalar(.985); } b.grip=g; sleep(b); }
function sleep(b){ b.awake=false;b.still=0;b.v.set(0,0,0);b.w.set(0,0,0) }
const stir=b=>{ if(!b.awake){b.awake=true;b.still=0;b.nt=0;loadNormals(b)} };
const near2=(b,o,r)=>Math.abs(b.p.x-o.x)<r&&Math.abs(b.p.z-o.z)<r;
function loadNormals(b){ for(const p of b.pts){ wA.copy(p.c).applyQuaternion(b.q).add(b.p); normalAt(wA.x,wA.z,p.n) }
  b.nr.length=0; for(let c=Math.floor(b.p.z/CH),i=c-1;i<=c+1;i++) for(const o of chunks.get(i)?.rocks||[]) if(o.kind>=2&&near2(b,o,b.R+o.r+1)) b.nr.push(o); }
/* one step of a load; wF, wTq: force and torque it already got from the rope and the car */
const lF=V(),lT=V(),lr=V(),lv=V(),lc=V(),lnw_=V(),lq=new THREE.Quaternion();
function loadStep(b,h){ const n=b.pts.length,M=b.M,s=at(b.p.z),off=Math.hypot(b.p.x-b.home.x,b.p.z-b.home.z),stay=1-sstep(0,b.fade,off),sink=b.sink*stay,mu=b.mu+b.grip*stay; lF.copy(wF);lF.y-=M*G;lT.copy(wTq); b.con=0;b.wet=0;
  for(const p of b.pts){ lr.copy(p.c).applyQuaternion(b.q); lc.copy(b.p).add(lr); const wl=waterLevel(lc.z),g=groundAt(lc.x,lc.z)-sink; 
    if(wl>g){ const u=clamp((wl-lc.y+p.r)/(2*p.r+.3),0,1); if(u>0){ b.wet+=u/n; lv.crossVectors(b.w,lr).add(b.v); lnw_.copy(lv).multiplyScalar(-u*M/n*(.5+.5*lv.length())); lnw_.y+=u*M*G*b.buoy/n; lF.add(lnw_); lT.add(lv.crossVectors(lr,lnw_)); } }
    const pen=(g-lc.y)*p.n.y+p.r; if(pen>0){ b.con++; lr.addScaledVector(p.n,-p.r); lv.crossVectors(b.w,lr).add(b.v); const vn=lv.dot(p.n),N=clamp(M*(520*pen-28*vn)/n,0,M*60); lv.addScaledVector(p.n,-vn); const l=lv.length(); lnw_.copy(p.n).multiplyScalar(N).addScaledVector(lv,-Math.min(mu*N/(l+1e-4),M*85/n)); lF.add(lnw_); lT.add(lv.crossVectors(lr,lnw_)); }
    { const q=at(lc.z),d=lc.x-q.c,e=Math.abs(d)-((d>0?q.l:q.r)+q.tw-.7); if(e>0){ lr.copy(lc).sub(b.p); lv.crossVectors(b.w,lr).add(b.v); lnw_.set(-Math.sign(d)*clamp(M*(300*e+18*lv.x*Math.sign(d))/n,0,M*50),0,0); lF.add(lnw_); lT.add(lv.crossVectors(lr,lnw_)); } }
    for(const o of b.nr){ if(o===b.rock) continue; const dx=lc.x-o.x,dz=lc.z-o.z,l=Math.hypot(dx,dz),e=o.r*.9+p.r-l; if(e<=0||l<.01||lc.y>o.y+o.h*1.1+p.r) continue; lr.copy(lc).sub(b.p); lv.crossVectors(b.w,lr).add(b.v); lnw_.set(dx/l,0,dz/l); lnw_.multiplyScalar(clamp(M*(260*e-16*lv.dot(lnw_))/n,0,M*40)); lF.add(lnw_); lT.add(lv.crossVectors(lr,lnw_)); } }
  b.v.addScaledVector(lF,h/M); lq.copy(b.q).conjugate(); lT.applyQuaternion(lq).divide(b.I); b.w.addScaledVector(lT.applyQuaternion(b.q),h).multiplyScalar(1-h*(b.con?1.4:.2)).clampLength(0,7); b.v.clampLength(0,30);
  if(b.half&&b.con){ lr.set(0,0,1).applyQuaternion(b.q); const w=b.w.dot(lr); b.w.addScaledVector(lr,-Math.sign(w)*Math.min(Math.abs(w),h*5.5/b.pts[0].r)) } // branches and flanges: a log rolls by itself only where it is steeper than 25 degrees
  b.p.addScaledVector(b.v,h); const w=b.w; lq.set(w.x*h/2,w.y*h/2,w.z*h/2,0).multiply(b.q); b.q.set(b.q.x+lq.x,b.q.y+lq.y,b.q.z+lq.z,b.q.w+lq.w).normalize(); }
/* --- called from step(): the rope and the bumper push the car and the loads at the same moment --- */
const mountOf=()=>WMOUNT[carId], anchor=o=>{const m=mountOf();return loc(o,0,m[0]-COMY,m[1]+.20)};
function winchPhys(h){ for(const b of loads.values()){ if(!b.on) continue; wF.set(0,0,0);wTq.set(0,0,0);
    if(near2(b,car.p,b.R+4)&&Math.abs(b.p.y-car.p.y)<2.6) bump(b,h); if(WIN.b===b&&WIN.fly>=1) rope_(h,b); if(b.awake) loadStep(b,h); }
  if(WIN.fix&&WIN.fly>=1) rope_(h,null); }
function bump(b){ for(const z of spec.sph) for(const[cx,cy,cz,r]of b.col){ rel.copy(fw).multiplyScalar(z); hub.copy(car.p).add(rel); wC.set(cx,cy,cz).applyQuaternion(b.q); if(b.half){ wD.set(0,0,1).applyQuaternion(b.q); wC.addScaledVector(wD,clamp(wE.copy(hub).sub(b.p).dot(wD),-b.half,b.half)) }
    t1.copy(hub).sub(b.p).sub(wC); if(t1.y>r+.75) continue; t1.y*=.25; const l=t1.length(),e=r+.95-l; if(e<=0||l<.01) continue; t1.divideScalar(l); stir(b);
    pv.crossVectors(car.w,rel).add(car.v).sub(wE.crossVectors(b.w,wC).add(b.v)); const vn=pv.dot(t1),N=clamp(60000*e-3200*vn,0,60000)*Math.min(1,b.M/700)*Math.min(1,kM); Fc.copy(t1).multiplyScalar(N); addF(Fc,rel); wF.sub(Fc); wTq.sub(wE.crossVectors(wC,Fc));
    car.hit=Math.max(car.hit,N/kM*5e-6); knock(-vn,b.k=='log'?3:2,b,'ct',t1.dot(lf)*.5); } }
function rope_(h,b){ anchor(wA); rel.copy(wA).sub(car.p); if(b){ wC.copy(WIN.at).applyQuaternion(b.q); wB.copy(b.p).add(wC) } else wB.copy(WIN.fix);
  wD.copy(wB).sub(wA); const d=wD.length()||.01; wD.divideScalar(d); wE.crossVectors(car.w,rel).add(car.v).negate(); if(b) wE.add(wN.crossVectors(b.w,wC)).add(b.v); const dv=wE.dot(wD);
  if(WIN.reel&&WIN.T<WPULL*.97&&WIN.L>1.5&&d>1.3){ const v=(d<WIN.L-.06?2.6:1.15*(1-.62*WIN.T/WPULL)); WIN.L-=v*h; WIN.spin+=v*h*14; }
  let T=WK*(d-WIN.L)+(d>WIN.L?2400*dv:0); if(T>WPULL){T=WPULL;WIN.L=Math.max(WIN.L,d-WPULL/WK)} T=Math.max(0,T); // too much for the drum: its clutch slips and pays the rope out
  WIN.T=T; WIN.d=d; if(T<=0) return; Fc.copy(wD).multiplyScalar(T); addF(Fc,rel); if(b){ if(T>150) stir(b); wF.sub(Fc); wTq.sub(wE.crossVectors(wC,Fc)); } }
/* --- what can be hooked --- */
let aimT=0, aim=null, standT=0; // the hook is offered only to a car that stands; trees, cliffs and boulders after a moment more
const TAKE=2300, rockM=o=>1650*4.19*o.r*o.h*o.r*(.75+o.b[2]*.4);
const say=b=>LOADN[b.k]||b.k;
const moving=()=>car.v.length()>(aim?1.4:1);
function findAim(){ anchor(wA); if(camMode==0||camMode==4) cam.getWorldDirection(wB); else wB.copy(fw); wB.y=0; wB.normalize(); let best=null,bs=1e9;
  const test=(x,y,z,add,lim,o)=>{ const dx=x-wA.x,dz=z-wA.z,l=Math.hypot(dx,dz); if(l<.6||l>WREACH||Math.abs(y-wA.y)>7) return; if((dx*fw.x+dz*fw.z)/l<-.15) return; const a=Math.acos(clamp((dx*wB.x+dz*wB.z)/l,-1,1)); if(a>lim) return; const s=l+a*8+add; if(s<bs){bs=s;best={...o,x,y,z}} };
  for(const b of loads.values()) if(b.on) b.hooks.forEach((q,i)=>{ wC.copy(q).applyQuaternion(b.q).add(b.p); test(wC.x,wC.y,wC.z,0,1.25,{b,i}) });
  standT+=.12; if(standT>1.2) for(let c=Math.floor(car.p.z/CH),i=c-1;i<=c+1;i++) for(const o of chunks.get(i)?.rocks||[]){ if(o.kind<2||!near2(car,o,WREACH+3)) continue; const dx=wA.x-o.x,dz=wA.z-o.z,l=Math.hypot(dx,dz)||1,st=o.kind==2; if(st&&o.r<.4||!st&&o.r<.14) continue;
      if(st&&rockM(o)<=TAKE) test(o.x,o.y+o.h*.4,o.z,7,.8,{o,ci:i}); else test(o.x+dx/l*o.r*.9,st?o.y+o.h*.5:groundAt(o.x,o.z)+.9,o.z+dz/l*o.r*.9,14,.7,{fix:st?'Скала':o.kind==3?'Дерево':'Скала'}) }
  return best; }
const aimName=a=>a.b?say(a.b):a.o?LOADN.rock:a.fix;
// a boulder of the scenery becomes a load: it keeps its place in the mesh of the chunk, only its matrix moves
function freeRock(o,ci){ const M=rockM(o),e=new THREE.Euler(o.b[0]*.6,o.a,o.b[1]*.6),S=V(o.r,o.h,o.r*(.75+o.b[2]*.4)),b=newLoad({k:'rock',rock:o,ci,c:chunks.get(ci),S,M,I:V(S.y**2+S.z**2,S.x**2+S.z**2,S.x**2+S.y**2).multiplyScalar(M*.22),mu:.6,buoy:.3,R:o.r,col:[[0,0,0,(o.r+o.h)*.46]],hooks:[V()],on:true,key:'r'+ci+':'+o.ii,done:true,grp:-1});
  for(const[x,y,z]of[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[1,1,1],[1,1,-1],[1,-1,1],[1,-1,-1],[-1,1,1],[-1,1,-1],[-1,-1,1],[-1,-1,-1]]){ const l=.93/Math.hypot(x,y,z); b.pts.push(pt(x*l*S.x,y*l*S.y,z*l*S.z,.05)) }
  b.q.setFromEuler(e); b.p.set(o.x,o.y+o.h*.25,o.z); b.home.copy(b.p); for(const p of b.pts){ wC.copy(p.c).applyQuaternion(b.q).add(b.p); b.sink=Math.max(b.sink,groundAt(wC.x,wC.z)-wC.y+p.r-.01) } b.fade=o.r*1.6; o.kind=-1; o.im.frustumCulled=false; loads.set(b.key,b); return b; }
function winchHook(a){ if(!a) return; WIN.b=WIN.fix=null; if(a.b){WIN.b=a.b;WIN.at.copy(a.b.hooks[a.i])} else if(a.o){WIN.b=freeRock(a.o,a.ci);WIN.at.set(0,0,0)} else WIN.fix=V(a.x,a.y,a.z);
  WIN.name=aimName(a); WIN.fly=0;WIN.bow=1;WIN.sag=0;ropeHit.fill(0);WIN.back=0;WIN.T=0;WIN.reel=0; anchor(wA); WIN.d=WIN.L=wA.distanceTo(wC.set(a.x,a.y,a.z)); play('metal2',.35,1.5,0,.1); }
function winchOff(quiet){ if(!hooked()) return; WIN.b=WIN.fix=null; WIN.T=WIN.reel=WIN.side=0; WIN.hold=false; WIN.back=quiet?0:1; if(!quiet) play('metal1',.3,1.6,0,.1); }
// one button for all: a press hooks, holding it reels, a short press lets a hooked load go
const WTAP=.25; let wTap=false,wHeld=0;
addEventListener('action',()=>{ wTap=false;wHeld=0; if(demo||!OPT.winch||auto) return; if(hooked()) wTap=true; else winchHook(aim); });
/* --- the winch on the bumper: height and nose of every car, width --- */
const WMOUNT=[[.76,2.47,.62],[.58,2.55,.44],[.74,3.25,.66]], winchG=[], OR=0xf0641c;
const hookM=new THREE.Mesh(new Geo().add(new THREE.TorusGeometry(.050,.014,6,14,4.6),0xc8ccd0,new THREE.Matrix4().makeRotationZ(-2.2)).box(0xd03a1a,0,.075,0,.045,.06,.04).geo(),loadMat({metalness:.6,roughness:.4}));
function winchOf(i){ if(winchG[i]) return winchG[i]; const[y,z,w]=WMOUNT[i],g=new THREE.Group(),a=new Geo,c=new Geo,d=new Geo,X=new THREE.Matrix4().makeRotationZ(Math.PI/2),e=w/2;
  a.box(BLK,0,-.115,-.02,w+.08,.03,.30).box(BLK,0,-.02,.155,w*.92,.20,.02); a.box(0x101113,0,-.02,.168,w*.62,.10,.02); // tray and plate of the fairlead, its slot
  for(const s of[-1,1]) a.box(GRA,s*(e-.05),-.105,-.17,.06,.05,.14).bar(GRA,[s*(e+.01),-.10,.12],[s*(e+.01),.02,.12],.016,false);
  a.add(new THREE.CylinderGeometry(.078,.078,w*.30,12),GRA,X.clone().setPosition(e-w*.15,0,0)).add(new THREE.CylinderGeometry(.086,.086,w*.20,12),BLK,X.clone().setPosition(-e+w*.10,0,0)).box(BLK,0,.085,-.03,w*.5,.05,.13,false,.02);
  c.add(new THREE.CylinderGeometry(.018,.018,w*.6,8),SIL,X.clone().setPosition(0,.030,.185)).add(new THREE.CylinderGeometry(.018,.018,w*.6,8),SIL,X.clone().setPosition(0,-.070,.185)); for(const s of[-1,1]){ c.add(new THREE.CylinderGeometry(.018,.018,.14,8),SIL,new THREE.Matrix4().makeTranslation(s*w*.27,-.02,.187)); c.add(new THREE.TorusGeometry(.034,.011,6,12),CPR,new THREE.Matrix4().makeTranslation(s*(e-.02),-.125,.17)) }
  for(let k=0;k<9;k++) d.add(new THREE.TorusGeometry(.046,.012,5,10),k%2?OR:0xc94d12,new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition((k/8-.5)*w*.42,0,0)); d.add(new THREE.CylinderGeometry(.044,.044,w*.46,8),0x8f3a10,X);
  for(const[G_,m]of[[a,mats.dark],[c,mats.copper]]){ const q=new THREE.Mesh(shiftGeo(G_,y,z),m); q.castShadow=q.receiveShadow=true; g.add(q) } g.drum=new THREE.Mesh(d.geo(),mats.dark); g.drum.position.set(0,y,z); g.add(g.drum); bodyOf(i).o.add(g); return winchG[i]=g; }
function shiftGeo(g,y,z){ for(let i=0;i<g.p.length;i+=3){g.p[i+1]+=y;g.p[i+2]+=z} return g.geo() } // the dirt of the body is laid by the place on the car
function winchFit(){ if(OPT.winch) winchOf(carId); if(winchG[carId]) winchG[carId].visible=!!OPT.winch; if(!OPT.winch) winchOff(true); }
/* --- rope: a thin tube, sagging while it is slack, never under the ground --- */
const RN=26,RS_=5,ropeG=new THREE.BufferGeometry(),ropeP=new Float32Array((RN+1)*RS_*3),ropeL=Array.from({length:RN+1},()=>V()); { const c=new Float32Array(ropeP.length),I=[],k=new THREE.Color(); for(let i=0;i<=RN;i++)for(let j=0;j<RS_;j++){ k.set(j%2?OR:0xc94d12).toArray(c,(i*RS_+j)*3); if(i<RN){const a=i*RS_+j,b=i*RS_+(j+1)%RS_;I.push(a,b,a+RS_,b,b+RS_,a+RS_)} } ropeG.setAttribute('position',BA(ropeP,3).setUsage(THREE.DynamicDrawUsage));ropeG.setAttribute('color',BA(c,3));ropeG.setIndex(I);ropeG.setDrawRange(0,0) }
const ropeM=new THREE.Mesh(ropeG,loadMat({roughness:.7})); ropeM.frustumCulled=false; ropeM.castShadow=true; scene.add(ropeM); loadG.add(hookM);
/* Eight points of the rope watch the ground: one that lies down, jerks free or is dragged raises what is there, by the kind of the ground */
const ropeHit=new Float32Array(RN+1); // >0: lies on the ground, <0: hangs; the size is the time since the last burst
function ropeTouch(i,q,on,dt){ const h=ropeHit[i],was=h>0,t=Math.abs(h)+dt; if(on!==was&&(h==0||t>.3)){ ropeHit[i]=on?.001:-.001; if(on||h) ropeFx(q.x,q.z,on?1:.7); return } ropeHit[i]=was?t:-t;
  const v=WIN.reel?1:Math.min(1,car.v.length()/4); if(was&&on&&v>.2&&Math.random()<dt*v*3) ropeFx(q.x,q.z,.35); }
function ropeFx(x,z,e){ const r=Math.random,wl=waterLevel(z),g=groundAt(x,z),K=e*Math.min(2,GV.dust)*(mobile?.7:1),j=k=>(r()-.5)*k; WIN.fx++;
  if(g<wl-.04){ groundInfo(x,z,wl); for(let i=0;i<3;i++) PC[i]=GC[i]; puffLit=litAt(x,wl+.3,z); WIN.wet++; for(let n=(mobile?5:9)*e;n>0;n--) puff(x+j(.5),wl+.03,z+j(.5),j(1.5),.9+r()*1.5*e,j(1.5),.16+r()*.24,.9,.4+r()*.35,r()<.35?7:6); stamp(x,z,.8,-.07*e,.12); return }
  const s=at(z),gr=dustTone(x,z,g),soft=1-.35*Math.max(s.f,Math.min(1,gr)); puffLit=litAt(x,g+.3,z); let mud=g<wl+.12; for(const b of loads.values()) if(b.at=='mud'&&Math.hypot(b.home.x-x,b.home.z-z)<2.3) mud=true;
  if(mud){ for(let n=6*K;n>0;n--) puff(x+j(.4),g+.05,z+j(.4),j(1.6),.8+r()*1.4*e,j(1.6),.10+r()*.16,1,.5+r()*.4,9); return }
  for(let n=8*K*soft;n>0;n--) puff(x+j(.9),g+.06,z+j(.9),j(1.1),.15+r()*.4,j(1.1),.28+r()*.4,.6*soft+.1,.9+r()*.9,0); // a low cloud of dust
  for(let n=4*K;n>0;n--) puff(x+j(.5),g+.05,z+j(.5),j(1.4),.7+r()*1.2*e,j(1.4),.14+r()*.18,.9,.4+r()*.3,r()<Math.max(s.f*.85,Math.min(.6,gr))?(r()<.4?8:4):3); } // grains on sand, clods and leaves on living ground
function ropeDraw(dt){ const on=OPT.winch&&(hooked()||WIN.back>0); hookM.visible=!!OPT.winch&&!demo||on; WIN.back=Math.max(0,WIN.back-dt/.45); if(hookM.visible) anchor(WIN.a);
  if(!on){ ropeG.setDrawRange(0,0); if(hookM.visible){hookM.position.copy(WIN.a).addScaledVector(up,-.045).addScaledVector(fw,.012);hookM.quaternion.copy(car.q)} return }
  const A=WIN.a,E=WIN.end; if(hooked()){ if(WIN.b) E.copy(WIN.at).applyQuaternion(WIN.b.q).add(WIN.b.p); else E.copy(WIN.fix) } const t=hooked()?WIN.fly:WIN.back; wB.copy(A).lerp(E,t); const air=hooked()&&WIN.fly<1; const high=clamp(.4+A.distanceTo(E)*.09,.6,2.2); if(!air) WIN.bow=Math.max(0,WIN.bow-dt/(.36+.36*Math.sqrt(high))); const up_=sstep(0,1,WIN.bow),arc=hooked()?high*4*up_:0; wB.y+=arc*t*(1-t); // the hook is thrown along an arc, the rope trails behind it and then falls: slowly at first, softly at the end
  const d=A.distanceTo(wB),rest=air?0:hooked()?Math.min(1.6,Math.sqrt(Math.max(0,WIN.L-d)*d*.375)+.004*d*sstep(3000,0,WIN.T)):.036*d,sag=WIN.sag=damp(WIN.sag,rest*(1-up_),14,dt); hookM.position.copy(wB);
  for(let i=0;i<=RN;i++){ const u=i/RN,q=ropeL[i].copy(A).lerp(wB,u); q.y+=arc*u*t*(t*(1-u)); q.y-=4*sag*u*(1-u); if(i&&i<RN){ const wl=waterLevel(q.z),y=Math.max(groundAt(q.x,q.z),wl)+.025; if(i%3==1&&hooked()&&!air) ropeTouch(i,q,q.y<y+.02,dt); q.y=Math.max(q.y,Math.min(y,q.y+2.5)) } }
  for(let k=0;k<3;k++) for(let i=1;i<RN;i++){ const q=ropeL[i],y=(ropeL[i-1].y+ropeL[i+1].y)/2; if(y>q.y) q.y=(q.y+y)/2 } // no sharp bend where it leaves the ground
  WIN.mid=ropeL[RN/2].y;
  wD.copy(wB).sub(A).normalize(); wC.crossVectors(wD,UP).normalize(); wE.crossVectors(wC,wD); const r=.0145; ropeM.position.copy(A); for(let i=0;i<=RN;i++){ const q=ropeL[i]; for(let j=0;j<RS_;j++){ const a=j/RS_*6.2832,c=Math.cos(a)*r,s=Math.sin(a)*r,o=(i*RS_+j)*3; ropeP[o]=q.x-A.x+wC.x*c+wE.x*s;ropeP[o+1]=q.y-A.y+wC.y*c+wE.y*s;ropeP[o+2]=q.z-A.z+wC.z*c+wE.z*s } }
  ropeG.attributes.position.needsUpdate=true; ropeG.setDrawRange(0,RN*RS_*6); hookM.quaternion.setFromUnitVectors(wN.set(0,1,0),wD.copy(ropeL[RN-1]).sub(wB).normalize()); hookM.material.lit.value=ropeM.material.lit.value=U.uCar.value; }
/* --- every frame --- */
function loadMesh(b){ if(b.mesh||b.k=='rock') return; b.mesh=new THREE.Mesh(shapeOf(b.k=='wreck'?'w'+b.kind:b.k),loadMat(b.k=='pipe'?{metalness:.35,roughness:.6}:{})); b.mesh.castShadow=b.mesh.receiveShadow=true; loadG.add(b.mesh); if(b.k=='wreck'){ const s=SPECS[b.kind]; b.lamp=glow(b.mesh,0,s.ws[1][0]-s.com+.16,s.ws[1][1]-.35,.5,0xff8a1c) } b.lit=0; }
function dropLoad(b){ b.on=false; if(WIN.b===b) winchOff(true); if(b.mesh){ loadG.remove(b.mesh); b.mesh.material.dispose(); b.lamp?.material.dispose(); b.mesh=b.lamp=null } if(b.k=='rock') loads.delete(b.key); }
let loadT=0, tipT=0;
function loadsStream(){ const c=Math.floor(car.p.z/SEG),block=!!OPT.winch&&!demo; for(let i=c-1;i<=c+1;i++) findsAt(i).forEach((o,n)=>{ const k=i+':'+n,d=Math.abs((loads.get(k)?.p.z??o.z)-car.p.z),b=loads.get(k); if(b?.on||d>300||o.block&&!block||o.block&&!b&&d<24) return; const B=b||placeLoad(o,i,n); loads.set(k,B); B.block=o.block; B.on=true; loadMesh(B); });
  for(const b of loads.values()) if(b.on&&(b.k=='rock'?chunks.get(b.ci)!==b.c:Math.abs(b.p.z-car.p.z)>360||b.block&&!block)) dropLoad(b); if(loads.size>300) for(const[k,b]of loads) if(!b.on&&Math.abs(b.p.z-car.p.z)>3000) loads.delete(k); }
function loadDone(b){ if(b.k=='wreck'){ const wl=waterLevel(b.p.z); if(Math.hypot(b.p.x-b.home.x,b.p.z-b.home.z)>(b.at=='pit'?6:3)&&groundAt(b.p.x,b.p.z)>wl-.12&&!b.done){ b.done=true; padSay('Багги на свободе') } }
  else if(b.grp>=0&&!b.done){ const G_=[...loads.values()].filter(q=>q.grp===b.grp&&q.on); if(G_.every(q=>q.pts.every(p=>{wC.copy(p.c).applyQuaternion(q.q).add(q.p);return Math.abs(wC.x-at(wC.z).c)>3}))){ G_.forEach(q=>q.done=true); padSay('Дорога свободна') } } }
function winchStep(dt){ if((loadT-=dt)<=0){ loadT=.3; loadsStream(); for(const b of loads.values()) if(b.on&&b.awake) loadDone(b) }
  for(const b of loads.values()) if(b.on&&b.awake){ if((b.nt=(b.nt+1)%3)==0) loadNormals(b); const pull=WIN.b===b&&WIN.T>150; b.still=!pull&&b.v.lengthSq()<.006&&b.w.lengthSq()<.012?b.still+dt:0; if(b.still>.6) sleep(b); if(b.p.y<at(b.p.z).b-20||!isFinite(b.p.x)){ sleep(b); b.p.copy(b.home); b.q.identity() } }
  if(!OPT.winch||demo||auto){ winchOff(); aim=null; if(!demo&&!auto&&!OPT.winch&&(tipT-=dt)<=0){ tipT=1; const b=[...loads.values()].find(b=>b.on&&!b.done&&!b.tip&&near2(b,car.p,13)); if(b&&car.v.length()<7){ b.tip=true;tipT=20;padSay('Поможет лебёдка: меню, «Гараж»') } } winchHud(); return }
  if(keys.q||touch.reel||pad.reel) wHeld+=dt; else { if(wTap&&wHeld<WTAP) winchOff(); wTap=false;wHeld=0 }
  WIN.reel=hooked()&&WIN.fly>=1&&wHeld>=WTAP?1:0;
  if(hooked()){ if(WIN.fly<1){ WIN.fly=Math.min(1,WIN.fly+dt/(.3+WIN.d*.016)); if(WIN.fly>=1){ anchor(wA); if(WIN.b) wB.copy(WIN.at).applyQuaternion(WIN.b.q).add(WIN.b.p); else wB.copy(WIN.fix); WIN.L=wA.distanceTo(wB)+.25; play('metal1',.55,1.15,0,.1) } }
    else if(WIN.L>WLEN||WIN.d>WLEN+1){ winchOff(); padSay('Трос кончился') } if(WIN.fix&&WIN.reel) parked=false; aim=null }
  else if(moving()){ aim=null;standT=aimT=0 } else if((aimT-=dt)<=0){ aimT=.12; aim=findAim() }
  // with a load on the rope and no foot on the pedals the car stands on its brakes, otherwise the winch would only pull the car
  WIN.hold=!!WIN.b&&input.gas<.05&&input.brake<.05&&car.v.length()<1.6&&(WIN.reel||WIN.T>200);
  // pulled from the side the car would roll past the point on its free wheels: the brakes hold it and the front tyres give way, so the nose swings to the rope first; in line with the rope, or too heavy for the winch, it rolls
  let q=0; if(WIN.reel&&WIN.fly>=1&&input.gas<.05&&input.brake<.05&&car.v.length()<4){ anchor(wA); if(WIN.b) wB.copy(WIN.at).applyQuaternion(WIN.b.q).add(WIN.b.p); else wB.copy(WIN.fix); wB.sub(wA); const l=Math.hypot(wB.x,wB.z)||1,c=(wB.x*fw.x+wB.z*fw.z)/l/(Math.hypot(fw.x,fw.z)||1); q=l<1.2?0:sstep(.99,.95,c) } WIN.side=damp(WIN.side,q,9,dt); winchHud(); }
function loadsDraw(dt){ for(const b of loads.values()){ if(!b.on) continue; if(b.k=='rock'){ const o=b.rock; if(!b.awake&&b.drawn) continue; b.drawn=!b.awake; const g=b.c.grp,u=g.userData; o.im.setMatrixAt(o.ii,wM.compose(wA.copy(b.p).sub(g.position),b.q,b.S)); o.im.instanceMatrix.needsUpdate=true; o.x=b.p.x;o.z=b.p.z;o.y=b.p.y-o.h*.25; if(o.cs>=0){u.cast[o.cs]=o.x;u.cast[o.cs+1]=o.z} if(o.sk>=0){u.sink[o.sk]=o.x;u.sink[o.sk+1]=o.z;u.sink[o.sk+5]=b.p.y-groundAt(o.x,o.z)} continue }
    b.mesh.position.copy(b.p); b.mesh.quaternion.copy(b.q); if((b.lit-=dt)<=0){ b.lit=.25; b.mesh.material.lit.value=litAt(b.p.x,b.p.y+.5,b.p.z) } if(b.lamp){ b.lamp.visible=!b.done; b.lamp.material.opacity=.9*sstep(.35,.95,Math.sin(clock*4.2+b.seg)) }
    if(b.awake&&b.con){ const v=Math.hypot(b.v.x,b.v.z); if(v>.35&&Math.random()<dt*v*14&&b.wet<.1){ const p=b.pts[Math.random()*b.pts.length|0]; wA.copy(p.c).applyQuaternion(b.q).add(b.p); const y=groundAt(wA.x,wA.z); if(wA.y-y<p.r+.25){ dustTone(wA.x,wA.z,y); puffLit=litAt(wA.x,y+.3,wA.z); puff(wA.x,y+.1,wA.z,b.v.x*.3+(Math.random()-.5)*.5,.35+Math.random()*.4,b.v.z*.3+(Math.random()-.5)*.5,.35+Math.random()*.4,.35,.9+Math.random()*.7,0) } } } }
  const d=winchG[carId]?.drum; if(d) d.rotation.x=WIN.spin; ropeDraw(dt); winchMark(); }
// soft shade under the loads, out of reach of the shadow map: see shBegin
function loadShade(L,x,z){ const C_=[]; for(const b of loads.values()){ if(!b.on||b.k=='rock') continue; for(const p of b.half?b.pts:[{c:wN.set(0,0,1.1)},{c:wTq.set(0,0,-1.1)}]){ wC.copy(p.c).applyQuaternion(b.q).add(b.p); const r=b.half?.62:1.25; C_.push(wC.x,wC.z,b.half?.4:.7,r,.75); const g=groundAt(wC.x,wC.z); shSink([wC.x,wC.z,r*.55,r*.55,b.half?.4:.6,b.p.y-g,0,0],0,x,z) } if(b.at=='mud') shSink([b.home.x,b.home.z,2.1,2.4,1e6,0,0,0],0,x,z) } L.push(C_); }
/* --- buttons --- */
let hudK='',nameW=0; const mkP=V();
function winchHud(){ const h=hooked(),a=h?null:aim,on=!!(h||a)&&!demo,e=$('winch'),m=$('wMark'); if(e.hidden!==!on){ e.hidden=!on; if(!on) touch.reel=0 } if(!on){hudK='';return}
  const t=h?WIN.name+' · '+Math.round(WIN.d)+' м':aimName(a),w=$('wHook'); if(t+h!==hudK){ hudK=t+h; $('wName').textContent=t; nameW=$('wName').offsetWidth/2+8; w.classList.toggle('hooked',h); w.setAttribute('aria-label',h?'Нажать: отцепить, держать: тянуть':'Зацепить') }
  $('wPull').style.transform=`scaleX(${h?clamp(WIN.T/WPULL,0,1):0})`; w.classList.toggle('on',!!WIN.reel); }
// the mark and the name stand at the hook point, the name above it; a point off the side of the screen keeps its name at the edge
function winchMark(){ const h=hooked(),m=$('wMark'),n=$('wName'); if($('winch').hidden||!h&&!aim){ m.hidden=true; return } if(!h) mkP.copy(aim); else if(WIN.b) mkP.copy(WIN.at).applyQuaternion(WIN.b.q).add(WIN.b.p); else mkP.copy(WIN.fix);
  cam.updateMatrixWorld(); mkP.project(cam); const back=mkP.z>1,x=(mkP.x*.5+.5)*innerWidth,y=(.5-mkP.y*.5)*innerHeight; m.hidden=h||back||Math.abs(mkP.x)>1.05||Math.abs(mkP.y)>1.05; m.style.transform=`translate(${x}px,${y}px)`;
  n.style.visibility=back?'hidden':''; n.style.transform=`translate(${clamp(x,nameW,innerWidth-nameW).toFixed(1)}px,${clamp(y-(h?16:28),40,innerHeight-12).toFixed(1)}px) translate(-50%,-100%)`; }
{ const b=$('wHook'),off=()=>{touch.reel=0}; b.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}touch.reel=1;action()}); for(const t of['pointerup','pointercancel','lostpointercapture']) b.addEventListener(t,off); addEventListener('blur',off);
  b.addEventListener('click',e=>{if(!e.detail)action()}); b.addEventListener('contextmenu',e=>e.preventDefault()); } // a click without a pointer comes from the keyboard or a screen reader
