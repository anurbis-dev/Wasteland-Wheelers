/* ================= waves =================
   A small wave simulation in a window that travels with the car: a wrapping grid tied to the world. Wheels push the water
   down and aside, falling drops make rings, shallow shores swallow the waves. The water shader reads height and foam. */
const WCL=.25, wv={h:new Float32Array(WN*WN),v:new Float32Array(WN*WN),f:new Float32Array(WN*WN),m:new Float32Array(WN*WN),x:1e9,z:1e9,acc:0,e:0,on:false};
const wW=k=>((k%WN)+WN)%WN, wL=new Int32Array(WN).map((_,i)=>wW(i-1)), wR=new Int32Array(WN).map((_,i)=>wW(i+1));
function wCell(i,j,wl){ const k=wW(j)*WN+wW(i),x=i*WCL,z=j*WCL; wv.h[k]=wv.v[k]=wv.f[k]=0; if(wl===undefined) wl=waterLevel(z); wv.m[k]=wl<-1e8?-1:wl-groundNear(x,z); }
// push the surface: radius, height change (negative presses it down), foam
function stamp(x,z,R,a,fo=0){ if(!wv.on) return; const H=WN/2-2,i0=Math.max(Math.ceil((x-R)/WCL),wv.x-H),i1=Math.min(Math.floor((x+R)/WCL),wv.x+H),j0=Math.max(Math.ceil((z-R)/WCL),wv.z-H),j1=Math.min(Math.floor((z+R)/WCL),wv.z+H);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){ const u=((i*WCL-x)**2+(j*WCL-z)**2)/(R*R); if(u>=1) continue; const k=wW(j)*WN+wW(i),q=(1-u)**2; if(wv.m[k]<=0) continue; wv.h[k]+=a*q; if(fo) wv.f[k]=Math.min(1.2,wv.f[k]+fo*q); } if(i1>=i0&&j1>=j0) wv.e=1; }
function waveSim(){ const{h,v,f,m}=wv; let e=0;
  for(let j=0;j<WN;j++){ const o=j*WN,a=wL[j]*WN,b=wR[j]*WN; for(let i=0;i<WN;i++){ const k=o+i,l=o+wL[i],r=o+wR[i],d=m[k]; if(d<=-.12){v[k]=0;continue}
      v[k]=(v[k]+(h[l]+h[r]+h[a+i]+h[b+i]-4*h[k])*(d>.9?.05:.022+.031*Math.max(0,d)))*(d>.10?.992:.93); f[k]=f[k]*.982+(f[l]+f[r]+f[a+i]+f[b+i])*.0028; } }
  const H=WN/2; for(let j=0;j<WN;j++){ const dj=Math.abs(wW(j-wv.z+H)-H); for(let i=0;i<WN;i++){ const k=j*WN+i; let q=h[k]+v[k]; if(m[k]<=-.12) q=0; else{ q*=m[k]>.06?.9985:.94; if(H-Math.max(dj,Math.abs(wW(i-wv.x+H)-H))<7){q*=.86;v[k]*=.86} } h[k]=q=q>.45?.45:q<-.45?-.45:q; q=Math.abs(q)+f[k]*.2; if(q>e)e=q; } }
  wv.e=e; }
function waveStep(dt){ const cz=Math.round(car.p.z/WCL),cx=Math.round(car.p.x/WCL),H=WN/2, near=waterLevel(car.p.z)>-1e8||waterLevel(car.p.z+WN*WCL*.45)>-1e8||waterLevel(car.p.z-WN*WCL*.45)>-1e8;
  if(!near){ wv.on=false; wv.x=1e9; wU.w=0; for(const w of car.wheels) w.wp=null; return }
  if(Math.abs(cx-wv.x)>H||Math.abs(cz-wv.z)>H||!wv.on){ wv.x=cx;wv.z=cz;wv.on=true;wv.e=0; for(let j=-H;j<H;j++){const wl=waterLevel((cz+j)*WCL);for(let i=-H;i<H;i++)wCell(cx+i,cz+j,wl)} for(const w of car.wheels) w.wp=null; hWT.needsUpdate=true; hWD.fill(0); }
  const row=j=>{const wl=waterLevel(j*WCL);for(let i=-H;i<H;i++)wCell(wv.x+i,j,wl)}, col=i=>{for(let j=-H;j<H;j++)wCell(i,wv.z+j)};
  while(wv.z<cz){wv.z++;row(wv.z+H-1)} while(wv.z>cz){wv.z--;row(wv.z-H)} while(wv.x<cx){wv.x++;col(wv.x+H-1)} while(wv.x>cx){wv.x--;col(wv.x-H)}
  // each wheel carries a hollow: filling the old one and pressing the new one leaves the wake behind
  const sp=Math.hypot(car.v.x,car.v.z); for(const w of car.wheels){ const q=w.wp,x=car.p.x+lf.x*w.x+fw.x*w.z,z=car.p.z+lf.z*w.x+fw.z*w.z,a=w.wet>.02?Math.min(.27,w.wet*.55)*(.35+.65*Math.min(1,sp/12)):0,R=.42+w.r*.5;
    if(q) stamp(q.x,q.z,R,q.a); if(a){ stamp(x,z,R,-a,dt*(sp*.42+Math.min(2,w.slip)*5)); const s=Math.sign(w.x)*(w.r+.35); stamp(x+lf.x*s,z+lf.z*s,.6,a*dt*sp*.55); w.wp={x,z,a} } else w.wp=null; }
  wv.acc=Math.min(wv.acc+dt,.05); let ran=false; while(wv.acc>=1/60){ wv.acc-=1/60; if(wv.e>.002){waveSim();ran=true} }
  if(ran){ const T=THREE.DataUtils.toHalfFloat; for(let k=0;k<WN*WN;k++){hWD[k*2]=T(wv.h[k]);hWD[k*2+1]=T(wv.f[k])} hWT.needsUpdate=true; }
  wU.set(wv.x*WCL,wv.z*WCL,1/(WN*WCL),wv.e>.002?1:0); }
/* ================= splashes =================
   particle kinds: 6 drops, 7 torn sheets of water, 2 mist, 8 twigs, chips and leaves, 9 lumps of mud */
const wetK=mobile?.55:1;
function spout(x,y,z,vx,vy,vz,e,n){ const r=Math.random; // one throw of water: mostly sheets low down, drops above them, a little mist
  for(;n>0&&r()<n;n--){ const q=r(),c=.55+.75*r(),j=()=>(r()-.5)*(1+1.6*e); if(q<.42) puff(x,y,z,vx*c+j(),vy*c*.85,vz*c+j(),.45+r()*.55+.25*e,.9,.55+r()*.45+.15*e,7); else if(q<.86) puff(x,y,z,vx*c*1.15+j(),vy*c*1.12+r()*.8,vz*c*1.15+j(),.40+r()*.55+.2*e,1,.8+r()*.6+.2*e,6); else puff(x,y+.1,z,vx*c*.7+j(),vy*c*.6,vz*c*.7+j(),.7+r()*.8+.5*e,.24,.9+r()*.8,2); } }
function splashRing(x,y,z,R,e,fwd=.35){ // a ring of water thrown out by something heavy
  const r=Math.random,n=Math.round((8+12*e)*wetK); for(let i=0;i<n;i++){ const a=(i+r())/n*6.283,c=Math.cos(a),s=Math.sin(a),o=(1.6+2.6*e)*(.6+.6*r()); spout(x+c*R,y,z+s*R,car.v.x*fwd+c*o,(2.0+3.6*e)*(.6+.55*r()),car.v.z*fwd+s*o,e,1.6); }
  stamp(x,z,R+.7,-.24*Math.min(1.3,e),.9); }
function wheelWater(w,dt,sp){ const r=Math.random,X=w.cp.x,Z=w.cp.z,wl=waterLevel(Z); if(wl<-1e8) return; const x=car.p.x+lf.x*w.x+fw.x*w.z,z=car.p.z+lf.z*w.x+fw.z*w.z,y=wl+.03,sd=Math.sign(w.x),vf=car.v.dot(fw),spin=Math.max(0,Math.abs(w.om)*w.r-Math.abs(vf)),q=Math.sqrt(Math.min(1,w.wet/.28)),e=clamp(sp/17,0,1.45)*q;
  groundInfo(x,z,wl); PC[0]=GC[0];PC[1]=GC[1];PC[2]=GC[2]; puffLit=litAt(x,wl+.3,z);
  if(sp>1.5){ // wings to both sides, wider and higher with speed
    const o=sd*(r()<.76?1:-.8),k=1.2+5.6*e; spout(x+lf.x*o*w.r*.5+fw.x*.2,y,z+lf.z*o*w.r*.5+fw.z*.2,car.v.x*.42+lf.x*o*k,(.9+4.2*e)*(.6+.6*r()),car.v.z*.42+lf.z*o*k,e,(.2+1.9*e)*wetK*(w.front?1.15:.85)); }
  if(locked(w,sp)){ const d=car.v.x/sp,g=car.v.z/sp; spout(x+d*w.r,y,z+g*w.r,car.v.x*(.85+.35*r())-g*(r()-.5)*4,(1.2+3.6*e)*(.6+.6*r()),car.v.z*(.85+.35*r())+d*(r()-.5)*4,e,(.3+1.6*e)*wetK) }
  const S=clamp(spin*.11,0,1.4)*q+(car.boost?.25*q:0); if(S>.12&&!w.front||S>.5){ // a spinning wheel throws a fountain up and back, with the mud of the bed
    const g=Math.sign(w.om)||1,b=1.5+4*S; spout(x-fw.x*g*w.r*.6,y+.05,z-fw.z*g*w.r*.6,car.v.x*.45-fw.x*g*b,2.4+4.4*S,car.v.z*.45-fw.z*g*b,S,1.9*S*wetK);
    if(r()<S*.8*wetK) puff(x-fw.x*g*.3,y,z-fw.z*g*.3,car.v.x*.4-fw.x*g*b*r()+(r()-.5)*2,2+4*S*r(),car.v.z*.4-fw.z*g*b*r()+(r()-.5)*2,.16+r()*.3,1,1.6,9); if(r()<S*.16) puff(x,y,z,car.v.x*.4-fw.x*g*b+(r()-.5)*2,2.5+3*r(),car.v.z*.4-fw.z*g*b+(r()-.5)*2,.3+r()*.4,1,2.4,8); } }
// a wheel that slides without turning (handbrake or locked by the brake) ploughs: everything flies ahead of it, not behind
const locked=(w,sp)=>sp>2.5&&((input.hand>0&&!w.front)||Math.abs(w.om)*w.r<sp*.35);
// wheels tearing up dry ground: sand and small stones everywhere, clods, twigs, chips and leaves only where something grows. gr: green cover here
function wheelDirt(w,k,sp,sg,K,gr){ const r=Math.random,s=at(w.cp.z),f=s.f,o=s.o,lk=locked(w,sp),dx=car.v.x/(sp||1),dz=car.v.z/(sp||1),live=clamp(Math.max(f,Math.min(1,gr*1.6)*Math.max(o,f)),0,1), A=clamp((w.slip-.22)*.85,0,1.25)+(car.boost&&!w.front?.42:0)+(lk?.25*Math.min(1,sp/10):0); if(A<.1) return; const X=w.cp.x,Y=w.cp.y+.12,Z=w.cp.z,wd=S_wet(w);
  for(let n=A*(w.front?.4:1.5)*K;n>0&&r()<n;n--){ const q=r(),b=(1.4+4.2*r())*(.6+A*.6),h=1.8+r()*(2.2+3.2*Math.min(1.2,A)),c=(r()-.5)*2.6,e=(r()-.5)*2.6,F=lk?.80+.45*r():0,
      vx=lk?car.v.x*F-dz*c*1.5:car.v.x*.42-fw.x*sg*b+c,vz=lk?car.v.z*F+dx*c*1.5:car.v.z*.42-fw.z*sg*b+e,ah=lk?w.r*(.75+.4*r()):0,x=X+(r()-.5)*.35+dx*ah,z=Z+(r()-.5)*.35+dz*ah;
    const tw=live>.12?.32*live:0,mu=w.rock?0:.46*Math.max(live,wd); if(q<tw) puff(x,Y,z,vx,h*1.05,vz,(r()<.22?.55:.22)+r()*.30,1,2+r()*1.6,8); else if(q<tw+mu) puff(x,Y,z,vx,h,vz,.10+r()*r()*.34,1,1.6+r()*1.2,9); else if(q<tw+mu+.18||w.rock) puff(x,Y,z,vx,h*.95,vz,.035+r()*r()*.08,1,1.1,1); else puff(x,Y,z,vx*.9,h*.8,vz*.9,.35+r()*.45,1,.7+r()*.5,r()<live*.85?4:3); } }
