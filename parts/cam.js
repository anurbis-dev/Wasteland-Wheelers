/* ================= camera =================
   Each mode yields a goal pose (gp, gl, base fov, stiffness); the camera eases to it in the
   car's moving frame, so lag comes only from turns, jumps and speed changes. */
const CAMS=['погоня','у колеса','дрон','кино','из кабины'], NEXT=[4,2,3,0,1], nextCam=()=>setCam(NEXT[camMode]);
const CAMI=[
 '<path d="M5 15l1.500-5A2 2 0 0 1 8.400 8.500h7.200A2 2 0 0 1 17.500 10l1.500 5v3H5zM7.500 15h.01M16.500 15h.01M6 18v2.500M18 18v2.500"/><path d="M2 8V3h5M22 8V3h-5"/>',
 '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.500"/><circle class="f" cx="12" cy="12" r="1.500"/><path d="M12 3v4.500M12 16.500V21M3 12h4.500M16.500 12H21"/>',
 '<circle cx="5" cy="6" r="3"/><circle cx="19" cy="6" r="3"/><circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="M7 8l3 2.500M17 8l-3 2.500M7 16l3-2.500M17 16l-3-2.500"/><rect x="9.500" y="9.500" width="5" height="5" rx="1.500"/>',
 '<path d="M3 10h18v10H3zM3 10L2.300 6.200 19.900 3l.7 3.800zM7.500 5.300l2.700 3.500M12.800 4.400l2.700 3.400"/>',
 '<circle cx="12" cy="12" r="9"/><circle class="f" cx="12" cy="12.500" r="2.200"/><path d="M3.300 10.500h17.400M12 14.500V21"/>'];
let camMode=saved.cam??3,shot=1,shotT=7,yaw=0,shake=0,fov=62,orbit=0,orbitP=0,orbitHold=false,snap=true,clock=0,roll=0;
let lift=.19; const cp=V(),ct=V(),gP=V(),gL=V(),fix=V(),pv0=V(),wob=V(),cE=V(),cOff=V();
const loc=(o,x,y,z)=>o.set(x,y,z).applyQuaternion(car.q).add(car.p);
const inYaw=(o,x,y,z)=>o.set(car.p.x+Math.cos(yaw)*x+Math.sin(yaw)*z,car.p.y+y,car.p.z-Math.sin(yaw)*x+Math.cos(yaw)*z);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const NOORB={o:0,p:0,d:1};
const viewOpt=()=>camMode==0?OPT.chase:camMode==4?OPT.cab:null; // views that remember where the player looks
// the player looks around: every device comes through here, so the inversion from the settings works for all of them
function orbitBy(x,y){ const I=camMode==4; orbit-=OPT.invX?-x:x; if(I)orbit=clamp(orbit,-2.3,2.3); orbitP=clamp(orbitP+(OPT.invY?-y:y),I?-.8:-.35,I?.9:1.2) }
function setCam(m){camMode=m;const H=viewOpt();if(H){orbit=H.o;orbitP=H.p}else if(orbitP>1.2||orbitP<-.35)orbitP=0;snap=true;shot=1;shotT=7;$('ui').classList.toggle('cab',m==4);$('bCam').innerHTML=`<svg class="i" viewBox="0 0 24 24">${CAMI[m]}</svg>`;$('bCam').setAttribute('aria-label','Камера: '+CAMS[m]);$('bCam').title='Камера: '+CAMS[m]}
/* The chase camera follows the road, not the horizon: behind a car that climbs it sits a little lower and looks up, on a descent higher and
   looks down over the roof. Before a crest it also rises until the road behind the crest shows.
   roadG is the mean slope ahead (or behind, when the player looks back), crest the extra height, both eased. */
let roadG=0, crest=0; const prof=new Float32Array(13);
const slopeY=(g,D)=>-g*D*(g>0?.3:1); // lowered only a little on a climb, or the car would hide the road above it
function roadAhead(a,D,h,sp,dt){ // D, h: distance to the car and height above its centre the camera would have on flat ground
  const c=Math.cos(a),far=clamp(15+sp*.6,15,30),n=prof.length,x0=clamp(car.p.x-at(car.p.z).c,-8,8); let g0=0,g1=0;
  for(let i=0;i<n;i++){ const d=far*i/(n-1),z=car.p.z+c*d; prof[i]=groundAt(at(z).c+x0*(1-.7*i/(n-1)),z); }
  for(let i=0;i<4;i++){ g0+=prof[i]/4; g1+=prof[n-1-i]/4 }
  const g=clamp((g1-g0)/(far*(n-4)/(n-1)),-.4,.4),eye=car.p.y+h+slopeY(g,D); let up=0;
  for(let j=n-3;j<n;j+=2) for(let i=1;i<j;i++) up=Math.max(up,prof[j]+(prof[i]+.35-prof[j])*(far*j/(n-1)+D)/(far*(j-i)/(n-1))-eye);
  up=Math.min(up,1.5*camS)*Math.abs(c);
  if(snap){roadG=g;crest=up} else{ roadG=damp(roadG,g,2.6,dt);crest=damp(crest,up,up>crest?3.2:1.6,dt) }
  return far; }
let camS=1; // the size of the car in the frame; eased when the car is changed
function camera(dt){
  camS=snap?spec.cam:damp(camS,spec.cam,2.5,dt);
  const sp=Math.hypot(car.v.x,car.v.z),port=clamp(1.25-cam.aspect,0,.8); clock+=dt;
  const hd=Math.atan2(fw.x,fw.z),vd=sp>3&&car.v.dot(fw)>0?Math.atan2(car.v.x,car.v.z):hd;
  const dy=wrap(hd+clamp(wrap(vd-hd),-.7,.7)*.55-yaw); yaw+=snap?dy:dy*(1-Math.exp(-(2.4+sp*.09)*dt));
  if(!orbitHold){ const H=viewOpt()||NOORB; orbit+=wrap(H.o-orbit)*(1-Math.exp(-1.8*dt));orbitP=damp(orbitP,H.p,1.8,dt)}
  if(camMode==4){ const b=60+port*16+sp*.12+(car.boost?6:0); fov=snap?b:damp(fov,b,4,dt); shake=Math.min(1,Math.max(shake*Math.exp(-5*dt),car.hit)); car.hit=0; pv0.copy(car.v); eyeStep(dt,snap); snap=false; if(cam.near!=.06){cam.near=.06} cam.fov=fov; if(cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); return }
  if(cam.near!=.15) cam.near=.15;
  let m=camMode,base=60,kp=8;
  if(m==3){ shotT-=dt; if(shotT<=0){ shot=(shot+1)%5;shotT=[7,7,5,5,6][shot];snap=true;
      if(shot==3){const z=car.p.z+Math.max(14,sp*2),s=at(z);fix.set(s.c+(Math.random()<.5?1:-1)*(5.5+Math.random()*2-s.f*1.6),0,z);fix.y=groundAt(fix.x,z)+.8} }
    m=[0,10,1,11,2][shot]; }
  if(m==0){ const CS=camS,D=(5.6+port*2.4)*CS*OPT.chase.d+sp*.04+Math.min(1.4,car.air*1.6),a=yaw+orbit+swap.side*1.35;
    gP.set(car.p.x-Math.sin(a)*D,car.p.y+(1.75+port*.9)*CS*(.4+.6*OPT.chase.d)+orbitP*3+Math.min(.8,car.air*.7),car.p.z-Math.cos(a)*D);
    inYaw(gL,0,.6+port*.2,3.5*(1-Math.min(1,Math.abs(orbit)))); base=58+port*8+sp*.62+(car.boost?9:0); kp=7+sp*.2;
    const h=gP.y-car.p.y,far=roadAhead(a,D,h-Math.min(0,orbitP*3),sp,dt),L=D+3.5*(1-Math.min(1,Math.abs(orbit))),dy=crest+slopeY(roadG,D); gP.y+=dy; const tilt=(roadG*far-dy)/(D+far); gL.y+=dy+tilt*(tilt>0?.65:1)*L; }
  else if(m==1){ {const CS=camS;loc(gP,(2.5+port*.9)*CS,.02,(-3.5-port*1.1)*CS); loc(gL,.6,-.05,.6);} base=56+port*12; kp=24; }
  else if(m==2){ const a=yaw+orbit+Math.sin(clock*.23)*.7; gP.set(car.p.x-Math.sin(a)*14,car.p.y+10+orbitP*6,car.p.z-Math.cos(a)*14); inYaw(gL,0,0,4); base=50+port*16; kp=4; }
  else if(m==10){ const q=Math.sin(clock*.25)*.6; {const CS=camS,x=(3.5+q+port*2.6)*CS,z=(5.0+q+port*4.2)*CS,c=Math.cos(swap.side*1.05),s=Math.sin(swap.side*1.05);inYaw(gP,x*c+z*s,(.42+port*.5)*CS,z*c-x*s)}; inYaw(gL,0,0,.1); base=44+port*16; kp=10; }
  else { gP.copy(fix); gL.copy(car.p); base=clamp(1100/(8+gP.distanceTo(car.p)*1.5),18,58)+port*10; kp=60; }
  const want=m==0?gP.distanceTo(car.p):0; { const s=at(gP.z); const q=tunnelIn(gP.z),nw=q>-3?.72:1,cap=Math.min(s.b+6.6+Math.max(0,-q-1)*.8,s.f>.02?s.b+lerp(26,5.6,sstep(0,.6,s.f)):1e9); gP.x=s.c+clamp(gP.x-s.c,-(s.r+s.tw-2.5)*nw,(s.l+s.tw-2.5)*nw); gP.y=Math.min(gP.y,cap,archCap(gP.z)); gP.y=Math.max(gP.y,groundAt(gP.x,gP.z)+.45); }
  const cut=snap; if(snap){cp.copy(gP);ct.copy(gL);fov=base;snap=false;shake=0}
  else{ if(m!=11){cp.x+=car.v.x*dt;cp.z+=car.v.z*dt;cp.y+=car.v.y*dt*(m==0?.55:.9); if(m==0) cp.addScaledVector(pv0.sub(car.v),.16)}
    ct.addScaledVector(car.v,dt);
    const e=1-Math.exp(-kp*dt); cp.lerp(gP,e); cp.y=lerp(cp.y,gP.y,1-Math.exp(-kp*.6*dt)); ct.lerp(gL,1-Math.exp(-14*dt)); fov=damp(fov,base,4,dt); }
  pv0.copy(car.v);
  cp.y=Math.max(cp.y,groundAt(cp.x,cp.z)+.38,waterLevel(cp.z)+.35); {const q=tunnelIn(cp.z),s=at(cp.z);if(q>-12){cp.y=Math.min(cp.y,s.b+7.2+Math.max(0,-q)*1.2);const w=1+Math.max(0,-q)*.35,m=(s.l+s.tw)*w*Math.sqrt(1-Math.min(.95,((cp.y-s.b)/(TH*.86*w))**2))-1;cp.x=s.c+clamp(cp.x-s.c,-m,m)}}
  cE.copy(cp); camFree(cE,dt,cut,m==11,want); { // the correction itself never moves faster than 14 m/s, so nothing snaps
    cE.sub(cp); if(cut) cOff.copy(cE); else{ cE.sub(cOff); cE.clampLength(0,14*dt); cOff.add(cE) } cE.copy(cp).add(cOff); cE.y=Math.max(cE.y,groundAt(cE.x,cE.z)+.38); } if(m==11&&hidden>.5) shotT=0;
  shake=Math.min(1,Math.max(shake*Math.exp(-5*dt),car.hit)); car.hit=0;
  const k=calm?0:(shake*.16+sp*sp*8e-6+(car.boost?.012:0))*(m==11||m==2?.25:1),t=clock*1;
  wob.set(Math.sin(t*41)+Math.sin(t*27.3),Math.sin(t*37)+Math.sin(t*23.1),0).multiplyScalar(k*.5);
  cam.position.copy(cE); cam.up.copy(UP); cam.lookAt(ct); cam.translateX(wob.x);cam.translateY(wob.y);
  roll=damp(roll,m==0?clamp(car.w.y*sp*.0022,-.07,.07):0,4,dt); cam.rotateZ(roll+wob.x*.15);
  cam.fov=clamp(fov,16,98); lift=damp(lift,demo?.19:0,3,dt); if(lift>.001){const w=cam.aspect>1.25;cam.setViewOffset(innerWidth,innerHeight,w?-innerWidth*lift*1.15:0,w?0:innerHeight*lift,innerWidth,innerHeight)} else if(cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix();
}
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

