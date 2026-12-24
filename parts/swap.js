/* ================= changing the car on the title screen =================
   The car brakes to a stop while the camera flies on along the road, to the side of an imaginary car that keeps the old speed (ghost).
   As soon as the old car is out of the picture it is switched off and the new one is dropped from above the frame into the ghost's place.
   Only one car is ever simulated and drawn, so a change costs nothing extra. */
const swap={to:-1,on:0,t:0,up:0,side:0,p:V(),v:V(),q:new THREE.Quaternion(),yaw:0,sp:0}; // on: 1 the old car brakes, 2 the new one falls
const swQ=new THREE.Quaternion(), swP=V(), swV=V(), swF=V(), swC=V();
const shownCar=()=>swap.to<0?carId:swap.to;
function swapTo(i){ swap.to=(i+SPECS.length)%SPECS.length; if(swap.on==1) return; if(!swap.on&&swap.to==carId){swap.to=-1;return}
  if(camMode==3&&shot>2){shot=1;snap=true} // the camera standing by the road cannot fly along, and from high above there is no sky to drop a car from
  swap.on=1;swap.t=0; swap.p.copy(car.p);swap.p.y-=swap.up;swap.up=0; swap.q.copy(car.q); swap.sp=Math.hypot(car.v.x,car.v.z); swap.yaw=swap.sp>3?Math.atan2(car.v.x,car.v.z):Math.atan2(fw.x,fw.z); swap.v.set(car.v.x,0,car.v.z); }
function swapNow(){ setCar(swap.to); swap.to=-1; OPT.car=carId; saveOpt(); showCar(); lampK=1; }
function swapEnd(){ if(swap.to>=0) swapNow(); swap.on=swap.up=swap.side=0; lampK=1; } // the game starts: no half measures
function swapStep(dt){
  swap.side=damp(swap.side,swap.on==1?1:0,swap.on==1?3.2:1.1,dt); if(!swap.on) return;
  shotT=Math.max(shotT,2.5); swap.t+=dt; // no change of view meanwhile
  if(swap.on==2) return; lampK=damp(lampK,0,4,dt);
  { const sp=Math.hypot(car.v.x,car.v.z); if(sp>.3&&car.wheels.some(w=>w.con)){ const k=Math.max(0,1-sstep(0,.35,swap.t)*13*dt/sp); car.v.x*=k;car.v.z*=k; for(const w of car.wheels) w.om*=k } } // brakes harder than its tyres could: it stays about where the button was pressed
  // the ghost follows the road as the autopilot would
  const g=swap.p,L=8+swap.sp*.6,s=at(g.z+L),a=wrap(Math.atan2(s.c+2.5*Math.sin(g.z/43)*(1-s.sm)+dodge(dt,g.z)-g.x,L)-swap.yaw);
  swap.yaw+=a*(1-Math.exp(-2.5*dt)); if(swap.sp<9) swap.sp=damp(swap.sp,9,1.5,dt); const sx=Math.sin(swap.yaw),sz=Math.cos(swap.yaw),y0=g.y; g.x+=sx*swap.sp*dt;g.z+=sz*swap.sp*dt;
  const gA=groundAt(g.x+sx*1.4,g.z+sz*1.4),gB=groundAt(g.x-sx*1.4,g.z-sz*1.4); g.y=damp(g.y,Math.max((gA+gB)/2,groundAt(g.x,g.z))+COMY,9,dt); swap.v.set(sx*swap.sp,(g.y-y0)/Math.max(dt,.001),sz*swap.sp);
  swQ.setFromAxisAngle(UP,swap.yaw).multiply(_q.setFromAxisAngle(AX,-Math.atan2(gA-gB,2.8))); swap.q.slerp(swQ,1-Math.exp(-5*dt)); }
// is the car, with its shadow, out of the picture?
function swapGone(){ const h=spec.half; let l=1,r=1,b=1,t=1; for(let i=0;i<12;i++){ loc(swC,(i&1?1:-1)*(h[0]+.25),i<8&&i&4?1.1:-.8,(i&2?1:-1)*(h[1]+.35)); if(i>7){ const k=Math.min(8,2/Math.max(.1,Math.abs(sunV.y))); swC.x-=sunV.x*k;swC.z-=sunV.z*k }
    swC.applyMatrix4(cam.matrixWorldInverse); const w=Math.max(.001,-swC.z),e=cam.projectionMatrix.elements,bh=swC.z>-.1,X=(e[0]*swC.x+e[8]*swC.z)/w,Y=(e[5]*swC.y+e[9]*swC.z)/w; if(bh) continue; if(X>-1.02)l=0; if(X<1.02)r=0; if(Y>-1.02)b=0; if(Y<1.02)t=0 } return l||r||b||t }
// height above the ghost from which the car comes into the frame
function swapTop(){ let h=1.5; for(;h<6.5;h+=.25){ swC.copy(swap.p); swC.y+=h-COMY-.2; swC.project(cam); if(swC.y>1.05||swC.z>1) break } return h }
function swapDrop(){ const h=swapTop(); swapNow(); car.p.copy(swap.p); car.q.copy(swap.q); car.v.copy(swap.v); car.w.set(0,0,0); car.steer=0; car.hit=0; car.air=.1;
  let y=-1e9; for(const w of car.wheels){ w.s=w.s0-.05;w.sv=w.pv=w.sq=0;w.om=swap.sp/w.r;w.con=0; loc(_a,w.x,0,w.z); y=Math.max(y,groundAt(_a.x,_a.z)) } y+=COMY;
  car.p.y=y+h; swap.up=h; const T=.42; car.v.y=(groundAt(car.p.x+car.v.x*T,car.p.z+car.v.z*T)-groundAt(car.p.x,car.p.z))/T-2.5; swap.on=2; swap.t=0; fw.set(0,0,1).applyQuaternion(car.q);up.copy(UP).applyQuaternion(car.q); }
// the camera looks at the ghost, then at the place where the car will land, not at the falling car
function camStep(dt){
  if(swap.on==1){ const w=car.w.y,air=car.air; swP.copy(car.p);swV.copy(car.v);swQ.copy(car.q);swF.copy(fw); car.p.copy(swap.p);car.v.copy(swap.v);car.q.copy(swap.q);fw.set(0,0,1).applyQuaternion(car.q);car.w.y=0;car.air=0; camera(dt);
    car.p.copy(swP);car.v.copy(swV);car.q.copy(swQ);fw.copy(swF);car.w.y=w;car.air=air; cam.updateMatrixWorld(); if(swap.t>.4&&(swapGone()||swap.t>4)) swapDrop(); return }
  if(!swap.on) return camera(dt);
  const y=car.p.y,v=car.v.y,air=car.air; swap.up=air>0?Math.min(swap.up,Math.max(0,y-COMY-groundAt(car.p.x,car.p.z))):damp(swap.up,0,8,dt); if(swap.up<.01&&swap.t>.3){swap.up=0;swap.on=0} car.p.y-=swap.up; car.v.y=0;car.air=0; camera(dt); car.p.y=y;car.v.y=v;car.air=air; }

