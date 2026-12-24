/* ================= room around the camera =================
   room() is the free distance from a point to the nearest rock: canyon walls, tunnel bore, arches with their feet and pillars,
   boulders. It repeats the formulas the meshes are built from, so no triangles are searched. Trees are left to the leaf mask. */
const archLine=o=>o.pl||(o.pl=Array.from({length:25},(_,i)=>{const cu=Math.cos(i/24*Math.PI),u=Math.sign(cu)*Math.pow(Math.abs(cu),2/o.p*.95),y=archY(o,u),foot=o.legs==1||o.legs==Math.sign(u)?1+.6*Math.pow(1-clamp((y-o.y0-o.e*u)/o.H,0,1),2.2):1;return[o.x0+u*o.w,y,o.z+o.k*u,Math.max(.02,archT(o,u)*foot)*1.12]}));
function room(x,y,z,walls){ let v=8; const s=at(z),c=s.c,d=x-c,sd=d>0?1:-1,ft=(d>0?s.l:s.r)+s.tw,b=s.b,q=tunnelIn(z);
  if(q>-4.5){ const g=1+.3*Math.max(0,-q)/4.5,R=ft+.7,e=Math.hypot(d/R,Math.max(0,y-b)/TH); v=Math.min(v,(.90*g-e)*Math.min(R,TH)); }
  if(q<0&&ft-Math.abs(d)<24){ const zz=z+phase,h=y-groundAt(c+sd*ft,z); if(h>-3){ const nx=1.7*n2(zz/6.5,h/5+sd*40)+.8*n2(zz/2.7,h/2.4+sd*80),cl=gapAt(z,sd)*sstep(17,4,h); v=Math.min(v,(ft+Math.max(setback(z,sd,h)+Math.min(nx,.4),-1.6-leanOf(z,sd,at(z).f)*leanK(h))+cl*10-Math.abs(d))*.85); } }
  if(walls) return v; const k=Math.floor(z/CH); for(let i=k-1;i<=k+1;i++){
    for(const o of archesOf(i)){ if(Math.abs(z-o.z)>Math.abs(o.k)+o.th*o.az*2.6+8) continue; const L=archLine(o); for(let j=0;j<24;j++){ const A=L[j],B=L[j+1],ex=B[0]-A[0],ey=B[1]-A[1],t=clamp(((x-A[0])*ex+(y-A[1])*ey)/(ex*ex+ey*ey+1e-6),0,1),p=Math.hypot(x-A[0]-ex*t,y-A[1]-ey*t),w=z-lerp(A[2],B[2],t),T=lerp(A[3],B[3],t),l=Math.hypot(p,w),e=Math.hypot(p/(T*o.ay),w/(T*o.az)); v=Math.min(v,e>1e-3?l-l/e:-T); }
      if(o.col){ const h=(y-o.col.y)/(o.col.t-o.col.y); if(h<1) v=Math.min(v,Math.hypot(x-o.col.x,z-o.col.z)-o.col.r*1.12*(.8+1.1*Math.pow(Math.abs(h*2-1.1),2.2))); } }
    const C=chunks.get(i); if(C?.solid) for(const o of C.solid){ const dx=x-o.x,dz=z-o.z; if(Math.abs(dx)>o.r+3||Math.abs(dz)>o.r+3) continue; const dy=y-o.y-o.h*.25,l=Math.hypot(dx,dy,dz),e=Math.hypot(dx/o.r,dy/o.h,dz/o.r); v=Math.min(v,e>1e-3?l-l/e:-o.r); } }
  return v; }
const CLR=.75, push=V(), pushT=V(), cGrd=V(), cOrg=V(), cDir=V(); let pull=1, rise=0, hidden=0;
/* cp is where the camera would like to be. First it slides out of the rock sideways, keeping its distance to the car; if a wall
   still stands between them it comes closer along the line of sight, quickly in and slowly back.
   Arches and boulders do not pull it closer: those in the way get a torn opening (nearCut). */
function camFree(out,dt,cut,fixed,want=0){
  pushT.set(0,0,0); for(let i=0;i<4;i++){ const x=out.x+pushT.x,y=out.y+pushT.y,z=out.z+pushT.z,d=room(x,y,z); if(d>=CLR) break; const e=.25; cGrd.set(room(x+e,y,z)-d,(room(x,y+e,z)-d)*.6,room(x,y,z+e)-d); const l=cGrd.length(); if(l<1e-4) cGrd.set(at(z).c-x,0,0).normalize(); else cGrd.divideScalar(l); pushT.addScaledVector(cGrd,Math.min(2.5,CLR-d+.02)); }
  if(cut) push.copy(pushT); else push.lerp(pushT,1-Math.exp(-(pushT.lengthSq()>push.lengthSq()?7:3)*dt)); out.add(push);
  out.y=Math.max(out.y,groundAt(out.x,out.z)+.38);
  cOrg.copy(car.p).addScaledVector(UP,.9); cDir.subVectors(out,cOrg); const L=cDir.length()||1; cDir.divideScalar(L); let d=sight(L); hidden=d<L?hidden+dt:0; if(fixed){ pull=1;rise=0; return }
  // squeezed against a cliff: look from higher up instead of sitting on the roof
  const h=Math.hypot(cDir.x,cDir.z)||1e-3,e0=Math.atan2(cDir.y,h),hx=cDir.x/h,hz=cDir.z/h; const Lw=Math.max(L,Math.min(want,6.5)); let to=0; if(d<Math.min(Lw,5.5)-.2){ let best=d; for(let k=1;k<5;k++){ const e=Math.min(1.35,e0+k*.27); cDir.set(hx*Math.cos(e),Math.sin(e),hz*Math.cos(e)); const v=sight(Lw)-k*.55; if(v>best+.2){best=v;to=e-e0} } }
  rise=cut?to:damp(rise,to,to>rise?3:1.6,dt); { const e=Math.min(1.35,e0+rise); cDir.set(hx*Math.cos(e),Math.sin(e),hz*Math.cos(e)); if(rise>.01) d=sight(Lw); }
  const Lr=lerp(L,Lw,sstep(0,.5,rise)),f=Math.min(1,d/Lr); if(cut) pull=f; else pull=damp(pull,f,f<pull?5:1.6,dt);
  if(pull<.999||rise>.01){ out.copy(cOrg).addScaledVector(cDir,Lr*pull); out.y=Math.max(out.y,groundAt(out.x,out.z)+.38); } }
// clear distance from the car along cDir, walls and ground only
function sight(L){ let t=Math.min(1.3,L); while(t<L){ const x=cOrg.x+cDir.x*t,y=cOrg.y+cDir.y*t,z=cOrg.z+cDir.z*t,a=room(x,y,z,1),g=y-groundAt(x,z),m=Math.min(CLR*.8,.15+t*.12); if(a<m||g<.1) return Math.max(1.6,t-.25); t+=Math.max(.3,Math.min(a-m*.5,g*1.2+.2)); } return L }
