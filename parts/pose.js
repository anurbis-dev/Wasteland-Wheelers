/* ================= pose the visible car ================= */
const AZ=V(0,0,1), CASTER=.24, KPIN=V(0,Math.cos(CASTER),-Math.sin(CASTER)), FLIP=new THREE.Quaternion(0,1,0,0), _st=new THREE.Quaternion(), _u=new THREE.Quaternion(), _u2=new THREE.Quaternion(), _w=V(), _r=V(), _dn=V(); // front wheels steer about an axis leaning back, so they tip into the turn
 let inTun=0, lampOn=0, lampK=1; // lampK: the lamps of a car being replaced go out
/* The body squats under power and dives under braking on its own soft spring, on top of the simulated suspension.
   Wheels are shifted back by the same angle, so they stay where physics puts them and handling is unchanged. */
const lean={a:0,v:0,f:0,pv:0,b:0,u:0,g:0}; // a: pitch, b: roll in corners
function leanStep(dt){ if(!(dt>.002)) return; const vf=car.v.dot(fw), a=clamp((vf-lean.pv)/dt,-16,16), on=car.air>.05?0:1; lean.pv=vf; lean.f=damp(lean.f,Math.abs(a)>15.9?0:a*on,11,dt);
  const to=clamp(-lean.f*.0064*spec.dive,-.085,.085), h=Math.min(dt,.034)/2; for(let i=0;i<2;i++){ lean.v+=(62*(to-lean.a)-6.6*lean.v)*h; lean.a+=lean.v*h; }
  const sd=clamp(car.w.dot(up)*vf,-14,14)*on; lean.g=damp(lean.g,sd,9,dt); const tb=clamp(lean.g*.0088*spec.dive,-.10,.10); for(let i=0;i<2;i++){ lean.u+=(58*(tb-lean.b)-6.8*lean.u)*h; lean.b+=lean.u*h; } }
function pose(dt){
  leanStep(dt); carG.position.copy(car.p); carG.quaternion.copy(car.q).multiply(_q.setFromAxisAngle(AX,lean.a)).multiply(_q.setFromAxisAngle(AZ,lean.b)); U.uCm.value.setFromMatrix4(_m.makeRotationFromQuaternion(carG.quaternion)); cabinStep(dt);
  car.wheels.forEach((w,i)=>{ // squash of the tyre: from the load, a little springy; the hub comes down by as much, less what the physics already let it sink
    const sT=w.con?clamp(Math.max(w.pen,w.r*.052*(1-.25*sstep(6,26,Math.abs(w.om)*w.r))*Math.pow(w.fn/(3188*w.q),.7)),0,w.r*.16):0; if(!(w.sq>=0)) w.sq=0; w.sq+=(sT-w.sq)*(1-Math.exp(-dt*(w.con?20:14)));
    const sd=Math.sign(w.x),f=w.front,y=w.s-Math.max(0,w.sq-(w.con?w.pen:0))+w.z*lean.a-w.x*lean.b,z=w.z,yo=w.s0+.18,wx=Math.abs(w.x),ws=spec.wheels[i>>1][3],k=w.r/.56,b=i*LINKS;
    // the upright turns about its two ball joints and carries the wheel with it, so the joints always stay on the arms
    if(f) _st.setFromAxisAngle(KPIN,w.a); else _st.setFromAxisAngle(UP,w.a); const kx=sd*(wx-KO),ix=sd*spec.ix,kc=f?.15*Math.tan(CASTER):0;
    const W=_w.set(sd*KO,0,0).applyQuaternion(_st); W.x+=kx;W.y+=y;W.z+=z;
    _q.copy(_st); if(sd<0) _q.multiply(FLIP); _u.copy(_q); if(f) _u.multiply(_q2.setFromAxisAngle(AX,-CASTER*sd)); uprI.setMatrixAt(i,_m.compose(_a.set(kx,y,z),_u,_s.set(1,1,1)));
    const R=_r.set(-.012,-.080,-.130*sd).applyQuaternion(_u); R.x+=kx;R.y+=y;R.z+=z; // steering rod end
    _q.multiply(_q2.setFromAxisAngle(AX,sd*w.rot)); _m.compose(W,_q,_s.set(ws,k,k)); { const h=_a.copy(W).applyQuaternion(carG.quaternion).add(car.p); U.uWh.value[i].set(h.x,h.y,h.z,w.r); } { const n=w.con?w.n:up,_r=_dn; _r.copy(n).negate().applyQuaternion(_u2.copy(carG.quaternion).conjugate()).applyQuaternion(_u2.copy(_q).conjugate()); tyA.setXYZW(i,_r.x*ws/k,_r.y,_r.z,w.sq/k); }
    tireI.setMatrixAt(i,_m); rimI.setMatrixAt(i,_m); discI.setMatrixAt(i,_m);
    // the caliper steers with the wheel but does not turn: behind the front axle, ahead of the rear ones, a little above
    _q.multiply(_q2.setFromAxisAngle(AX,-sd*w.rot+Math.atan2(-.42,(f?-.9:.9)*sd))); calI.setMatrixAt(i,_m.compose(W,_q,_s));
    link(linkI,b,  ix,yo-.24,z+.30, kx,y-.15,z+kc,.030); link(linkI,b+1,ix,yo-.24,z-.30, kx,y-.15,z+kc,.030);
    link(linkI,b+2,ix+sd*.05,yo+.10,z+.03, kx,y+.15,z-kc,.022); link(linkI,b+3,ix+sd*.05,yo+.10,z-.26, kx,y+.15,z-kc,.022);
    // half shaft: bellows at the gearbox and deep inside the wheel, a stub axle goes on into the hub
    const xe=wx-KO-.055, at_=q=>{const t=(q-.2)/(xe-.2);return[sd*q,lerp(yo-.14,y,t),z]}, o=xe-.045; link(linkI,b+4,sd*.2,yo-.14,z,sd*xe,y,z,.028); link(linkI,b+6,sd*(xe-.01),y,z,lerp(kx,W.x,.6),lerp(y,W.y,.6),lerp(z,W.z,.6),.032);
    link(bootI,i*2,...at_(o-.175),...at_(o),1); link(bootI,i*2+1,...at_(spec.ix+.20),...at_(spec.ix+.04),1);
    // damper: stands on the front leg of the lower arm, clear of the shaft
    const q0=.58,tx=sd*spec.tower[f?0:1],ty=yo+(f?.40:.52),tz=z+.12, bx=lerp(ix,kx,q0),by=lerp(yo-.24,y-.15,q0)+.04,bz=lerp(z+.30,z+kc,q0);
    link(linkI,b+5,bx,by,bz,tx,ty,tz,.032); link(linkI,b+7,sd*.25,yo-.12,z-.14,R.x,R.y,R.z,.016);
    { const L=Math.hypot(tx-bx,ty-by,tz-bz),D=q=>{const t=q/L;return[lerp(bx,tx,t),lerp(by,ty,t),lerp(bz,tz,t)]}; link(coilI,i,...D(.115),...D(L-.045),1); link(cupI,i,...D(L-.155),...D(L+.03),1); link(perI,i,...D(.05),...D(.13),1); }
  });
  for(let i=NW;i<6;i++) U.uWh.value[i].w=0;
  tyA.needsUpdate=true; for(const I of[cupI,perI,tireI,rimI,discI,calI,uprI,linkI,coilI,bootI]) I.instanceMatrix.needsUpdate=true;
  // antenna: damped 2D spring driven by chassis acceleration
  iq.copy(car.q).conjugate(); t1.copy(car.v).sub(ant.pv||(ant.pv=V())).divideScalar(Math.max(dt,.004)).clampLength(0,60); ant.pv.copy(car.v); t1.addScaledVector(car.v,1.1).applyQuaternion(iq);
  for(const[k,a]of[['x',t1.x],['z',t1.z]]){ const v='v'+k; ant[v]+=(-ant[k]*120-ant[v]*3.2-a*1.6)*Math.min(dt,.03); ant[k]=clamp(ant[k]+ant[v]*Math.min(dt,.03),-.75,.75) }
  const P=ant.g.attributes.position; for(let i=0;i<8;i++){const q=i/7;P.setXYZ(i,spec.ant[0]+ant.x*q*q,spec.ant[1]-COMY+1.35*q-(ant.x**2+ant.z**2)*q*.35,spec.ant[2]+ant.z*q*q)} P.needsUpdate=true;
  flag.position.set(P.getX(7),P.getY(7)-.08,P.getZ(7)); flag.rotation.set(0,Math.PI/2+Math.sin(clock*9)*.25+Math.PI,0); flag.rotation.y=-Math.PI/2+Math.sin(clock*13)*.3;
  { arc(U.uTh.value,D9[0].d); const q=tunnelIn(car.p.z); inTun=sstep(-1,9,q); woods=damp(woods,at(cam.position.z).f,2.5,dt); U.uCar.value=damp(U.uCar.value,q>0?0:sstep(-.05,.45,clearance(car.p.x,car.p.y+.6,car.p.z,D9[0].d,1.45)+.05),10,dt); U.uCamb.value=1-.45*inTun-.10*woods; }
  // headlights fade in at dusk and inside tunnels
  { const on=Math.max(dark,inTun,woods*sstep(.50,.25,U.uSd.value.y))*lampK; lampOn=on; beamStep(on); U.uHi.value=damp(U.uHi.value,on*3.4*GV.head,5,dt); cam.updateMatrixWorld(); U.uHp.value.copy(loc(_a,0,spec.heads[0][1]-COMY+.12,spec.heads[0][2]-HBK)).applyMatrix4(cam.matrixWorldInverse); U.uHx.value.set(spec.heads[0][0],0,0).applyQuaternion(carG.quaternion).transformDirection(cam.matrixWorldInverse).multiplyScalar(spec.heads[0][0]); U.uHd.value.copy(fw).addScaledVector(up,-.09).normalize().transformDirection(cam.matrixWorldInverse); vis.glows.forEach(s=>{s.material.opacity=1;s.scale.setScalar((.45+on*.9)*s.userData.k)}); lampF.color.setRGB(2.5+on*4,3.2+on*4.5,4+on*5); }
  const br=car.brk>100||input.hand; tailK=damp(tailK,br?1:0,br?22:9,dt); lampR.color.setRGB(lerp(.36+.14*dark,1,tailK),lerp(.006,.022,tailK),lerp(.003,.008,tailK)); vis.tails.forEach(s=>{s.material.opacity=lerp(.22+.25*dark,1,tailK);s.scale.setScalar(lerp(.42,1.05,tailK)*s.userData.k)});
  U.uTk.value=(tailK*lerp(2.1,1.7,dark)+dark*.16)*GV.tail; U.uKp.value.copy(car.p);U.uKf.value.copy(fw);U.uKu.value.copy(up); U.uTp.value.copy(loc(_a,0,spec.tails[0][1]-COMY-.05,spec.tails[0][2]-.12)).applyMatrix4(cam.matrixWorldInverse); sunkStep(lampOn); flares(dt,lampOn,br);
  vis.flames.forEach(s=>{s.scale.setScalar(car.boost?.55+Math.random()*.35:.001);s.material.color.setHex(Math.random()<.5?0x7fb0ff:0xffa050)});
  sunL.target.position.copy(car.p); if(swap.on==1) sunL.target.position.add(_a.copy(swap.p).sub(car.p).clampLength(0,6)); sunL.position.copy(sunL.target.position).addScaledVector(sunV,35);
}

