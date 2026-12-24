/* ================= waves =================
   A small wave simulation in a window that travels with the car: a wrapping grid tied to the world. Wheels push the water
   down and aside, falling drops make rings, shallow shores swallow the waves. The water shader reads height and foam. */
const WCL=.25, wv={h:new Float32Array(WN*WN),v:new Float32Array(WN*WN),f:new Float32Array(WN*WN),m:new Float32Array(WN*WN),gx:new Float32Array(WN*WN),gz:new Float32Array(WN*WN),f2:new Float32Array(WN*WN),ge:0,x:1e9,z:1e9,acc:0,e:0,on:false};
const wW=k=>((k%WN)+WN)%WN, wL=new Int32Array(WN).map((_,i)=>wW(i-1)), wR=new Int32Array(WN).map((_,i)=>wW(i+1));
function wCell(i,j,wl){ const k=wW(j)*WN+wW(i),x=i*WCL,z=j*WCL; wv.h[k]=wv.v[k]=wv.f[k]=wv.gx[k]=wv.gz[k]=0; if(wl===undefined) wl=waterLevel(z); wv.m[k]=wl<-1e8?-1:wl-groundNear(x,z); }
// push the surface: radius, height change (negative presses it down), foam
function stamp(x,z,R,a,fo=0){ if(!wv.on) return; const H=WN/2-2,i0=Math.max(Math.ceil((x-R)/WCL),wv.x-H),i1=Math.min(Math.floor((x+R)/WCL),wv.x+H),j0=Math.max(Math.ceil((z-R)/WCL),wv.z-H),j1=Math.min(Math.floor((z+R)/WCL),wv.z+H);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){ const u=((i*WCL-x)**2+(j*WCL-z)**2)/(R*R); if(u>=1) continue; const k=wW(j)*WN+wW(i),q=(1-u)**2; if(wv.m[k]<=0) continue; wv.h[k]+=a*q; if(fo) wv.f[k]=Math.min(1.2,wv.f[k]+fo*q); } if(i1>=i0&&j1>=j0) wv.e=1; }
// a current on the surface, m/s: away from the point at speed a, plus a stream (sx,sz). It only carries foam
function current(x,z,R,a,sx,sz,q){ if(!wv.on) return; const H=WN/2-2,n=Math.ceil(R/WCL),ci=Math.round(x/WCL),cj=Math.round(z/WCL);
  for(let j=Math.max(cj-n,wv.z-H);j<=Math.min(cj+n,wv.z+H);j++)for(let i=Math.max(ci-n,wv.x-H);i<=Math.min(ci+n,wv.x+H);i++){ const dx=i*WCL-x,dz=j*WCL-z,r=Math.hypot(dx,dz)/R; if(r>=1) continue; const k=wW(j)*WN+wW(i); if(wv.m[k]<=0) continue;
    const w=q*(1-r*r),e=a*Math.min(1,r*3)/(r*R+.01); wv.gx[k]+=(dx*e+sx-wv.gx[k])*w; wv.gz[k]+=(dz*e+sz-wv.gz[k])*w; } wv.ge=1; }
function foamFlow(){ const{f,f2,gx,gz,m}=wv,K=1/60/WCL; let e=0; // foam moves with the current, so it spreads out and thins instead of lying where it was made
  for(let j=0;j<WN;j++){ const o=j*WN,a=wL[j]*WN,b=wR[j]*WN; for(let i=0;i<WN;i++){ const k=o+i,l=o+wL[i],r=o+wR[i];
    const u=gx[k]=gx[k]*.955+(gx[l]+gx[r]+gx[a+i]+gx[b+i])*.0085,w=gz[k]=gz[k]*.955+(gz[l]+gz[r]+gz[a+i]+gz[b+i])*.0085,q=Math.abs(u)+Math.abs(w); if(q>e)e=q;
    if(q<.02||m[k]<=0){ f2[k]=f[k]; continue } const x=i-u*K,z=j-w*K,x0=Math.floor(x),z0=Math.floor(z),s=x-x0,t=z-z0,A=wW(z0)*WN,B=wW(z0+1)*WN,X=wW(x0),Y=wW(x0+1);
    f2[k]=((f[A+X]*(1-s)+f[A+Y]*s)*(1-t)+(f[B+X]*(1-s)+f[B+Y]*s)*t)*(.994-Math.max(0,gx[r]-gx[l]+gz[b+i]-gz[a+i])*K*.28); } }
  wv.f=f2; wv.f2=f; wv.ge=e; }
/* A car standing in the water is never quite still: it rocks (step() pushes it with the same phase) and sends out one ring after another */
function hullWaves(dt){ const k=car.afloat||0; if(k<.03) return; const t=car.bob,L=spec.half[1],hw=spec.half[0],A=dt*k*2.7*(1+.5*(car.churn||0));
  for(const u of[-1,1]) for(const q of[-.75,0,.75]){ const x=car.p.x+lf.x*u*hw+fw.x*q*L,z=car.p.z+lf.z*u*hw+fw.z*q*L; stamp(x,z,.95,A*(.40*Math.cos(t*4.3)+.20*Math.cos(t*6.7+q)+u*.22*Math.cos(t*3.1)-q*.22*Math.cos(t*2.5+1)),A*.05); } }
function waveSim(){ if(wv.ge>.02) foamFlow(); const{h,v,f,m}=wv; let e=0;
  for(let j=0;j<WN;j++){ const o=j*WN,a=wL[j]*WN,b=wR[j]*WN; for(let i=0;i<WN;i++){ const k=o+i,l=o+wL[i],r=o+wR[i],d=m[k]; if(d<=-.12){v[k]=0;continue}
      v[k]=(v[k]+(h[l]+h[r]+h[a+i]+h[b+i]-4*h[k])*(d>.9?.05:.022+.031*Math.max(0,d)))*(d>.10?.992:.93); f[k]=f[k]*.982+(f[l]+f[r]+f[a+i]+f[b+i])*.0028; } }
  const H=WN/2; for(let j=0;j<WN;j++){ const dj=Math.abs(wW(j-wv.z+H)-H); for(let i=0;i<WN;i++){ const k=j*WN+i; let q=h[k]+v[k]; if(m[k]<=-.12) q=0; else{ q*=m[k]>.06?.9985:.94; if(H-Math.max(dj,Math.abs(wW(i-wv.x+H)-H))<7){q*=.86;v[k]*=.86} } h[k]=q=q>.45?.45:q<-.45?-.45:q; q=Math.abs(q)+f[k]*.2; if(q>e)e=q; } }
  wv.e=e; }
/* White contact outlines. Where the body and the wheels stand in the water, their outline comes off at uneven moments as a thin white line. From then on it
   belongs to the water: the car drives on, the line stays, spreads and breaks up (outlines() in the water shader). */
const RLIFE=3.2, hullR={rt:0}; let ripN=0;
function ripStep(dt){ const T=U.uT.value,A=U.uRp.value,B=U.uRq.value,r=Math.random,sp=Math.hypot(car.v.x,car.v.z),wl=waterLevel(car.p.z);
  const off=(o,x,z,c,r0,k)=>{ if((o.rt=(o.rt??0)-dt)>0) return; o.rt=(.25+2.3*r()**1.7)/(1+Math.min(1.5,sp*.25)); // uneven pauses, shorter on the move
    const i=ripN++%RPN; A[i].set(x-fw.x*c,z-fw.z*c,x+fw.x*c,z+fw.z*c); B[i].set(T,(.45+1.1*r())*k,r0,.55+.45*r()); };
  if(wl>-1e8&&car.p.y-spec.com+spec.dirt[0]<wl&&wl>groundAt(car.p.x,car.p.z)) off(hullR,car.p.x,car.p.z,spec.half[1]*.96-spec.half[0]*.9,spec.half[0]*.95,1);
  for(const w of car.wheels){ const h=w.wet-w.r,c=w.r*w.r-h*h; if(w.wet<.03||c<=0) continue; off(w,car.p.x+lf.x*w.x+fw.x*w.z,car.p.z+lf.z*w.x+fw.z*w.z,Math.max(.02,Math.sqrt(c)-.12),w.r*.34+.03,.8); }
  let a=1e9,b=-1e9,c=1e9,d=-1e9; for(let k=0;k<RPN;k++){ const q=B[k]; if(q.w<=0) continue; if(T-q.x>RLIFE||T<q.x){ q.w=0; continue } const p=A[k]; a=Math.min(a,p.x,p.z);b=Math.max(b,p.x,p.z);c=Math.min(c,p.y,p.w);d=Math.max(d,p.y,p.w); }
  if(b<a) U.uRn.value.w=0; else U.uRn.value.set((a+b)/2,(c+d)/2,Math.hypot(b-a,d-c)/2+4,1); }
function waveStep(dt){ const cz=Math.round(car.p.z/WCL),cx=Math.round(car.p.x/WCL),H=WN/2, near=waterLevel(car.p.z)>-1e8||waterLevel(car.p.z+WN*WCL*.45)>-1e8||waterLevel(car.p.z-WN*WCL*.45)>-1e8;
  if(!near){ wv.on=false; wv.x=1e9; wU.w=0; ripStep(dt); /* the lines left behind live on */ for(const w of car.wheels) w.wp=null; return }
  if(Math.abs(cx-wv.x)>H||Math.abs(cz-wv.z)>H||!wv.on){ wv.x=cx;wv.z=cz;wv.on=true;wv.e=0; for(let j=-H;j<H;j++){const wl=waterLevel((cz+j)*WCL);for(let i=-H;i<H;i++)wCell(cx+i,cz+j,wl)} for(const w of car.wheels) w.wp=null; hWT.needsUpdate=true; hWD.fill(0); }
  const row=j=>{const wl=waterLevel(j*WCL);for(let i=-H;i<H;i++)wCell(wv.x+i,j,wl)}, col=i=>{for(let j=-H;j<H;j++)wCell(i,wv.z+j)};
  while(wv.z<cz){wv.z++;row(wv.z+H-1)} while(wv.z>cz){wv.z--;row(wv.z-H)} while(wv.x<cx){wv.x++;col(wv.x+H-1)} while(wv.x>cx){wv.x--;col(wv.x-H)}
  // each wheel carries a hollow: filling the old one and pressing the new one leaves the wake behind
  const sp=Math.hypot(car.v.x,car.v.z); for(const w of car.wheels){ const q=w.wp,x=car.p.x+lf.x*w.x+fw.x*w.z,z=car.p.z+lf.z*w.x+fw.z*w.z,a=w.wet>.02?Math.min(.36,w.wet*.72)*(.35+.65*Math.min(1,sp/12)):0,R=.42+w.r*.5;
    if(q) stamp(q.x,q.z,R,q.a); if(a){ stamp(x,z,R,-a,dt*(sp*.42+Math.min(2,w.slip)*3)); const sv=w.om*w.r-car.v.dot(fw),P=Math.min(1.3,Math.abs(sv)/9)*Math.min(1,w.wet/.2); if(P>.04){ const j=(Math.random()-.5)*2.4*P,b=-Math.sign(sv)*2.6*P; current(x,z,1.5+1.5*P,.6+2.6*P,fw.x*b+lf.x*j,fw.z*b+lf.z*j,Math.min(1,dt*9)); stamp(x+(Math.random()-.5)*1.6,z+(Math.random()-.5)*1.6,.7,(Math.random()-.5)*dt*4*P,dt*2.2*P); } const s=Math.sign(w.x)*(w.r+.35); stamp(x+lf.x*s,z+lf.z*s,.6,a*dt*sp*.55); w.wp={x,z,a} } else w.wp=null; }
  ripStep(dt); hullWaves(dt); wv.acc=Math.min(wv.acc+dt,.05); let ran=false; while(wv.acc>=1/60){ wv.acc-=1/60; if(wv.e>.002){waveSim();ran=true} }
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
/* The bow wave: a wall of water pushed up ahead of the car. It bursts when the car runs into the water and stays lower while it ploughs on */
const bow={t:0,e:0,n:0,dry:9}, BOWT=.6;
function bowHit(E){ if(E>=bow.e*bow.t/BOWT){bow.e=E;bow.t=BOWT} }
function bowStep(dt,emit){ bow.t=Math.max(0,bow.t-dt); const vf=car.v.dot(fw),sg=vf<0?-1:1,L=spec.half[1],hw=spec.half[0],X=car.p.x+fw.x*sg*L,Z=car.p.z+fw.z*sg*L,wl=waterLevel(Z),dp=wl<-1e8?0:wl-groundAt(X,Z); bow.dry+=dt; if(dp<.04||car.p.y+fw.y*sg*L-COMY>wl+.35) return;
  if(bow.dry>.25) bowHit(clamp((Math.abs(vf)+1.6*Math.max(0,-car.v.y))/15,0,1.4)); bow.dry=0; // the nose has just reached the water
  const A=Math.min(1.4,Math.max(clamp((Math.abs(vf)-5)/17,0,1)*.45*Math.sqrt(Math.min(1,dp/.35)),bow.e*bow.t/BOWT)); if(A<.03) return;
  for(const u of[-.6,0,.6]) stamp(X+fw.x*sg*.6+lf.x*u*hw,Z+fw.z*sg*.6+lf.z*u*hw,1.1,dt*A*1.7,dt*A*5);
  if(!emit) return; const r=Math.random; groundInfo(X,Z,wl); for(let i=0;i<3;i++)PC[i]=GC[i]; puffLit=litAt(X,wl+.3,Z);
  for(let n=A*12*wetK;n>0&&r()<n;n--){ const u=r()*2-1,a=sg*(.30-.45*u*u+r()*.3),b=u*hw*1.05,o=u*(1.2+3.4*A),f=.94+.18*r(),h=sg*(.6+1.6*A)*r(); bow.n++;
    spout(X+fw.x*a+lf.x*b,wl+.04,Z+fw.z*a+lf.z*b,car.v.x*f+fw.x*h+lf.x*o,(1.7+5.4*A)*(1-.3*u*u)*(.6+.6*r()),car.v.z*f+fw.z*h+lf.z*o,Math.min(1,A),1); } }
/* Water, mud and chips cannot pass through the fenders and the body. spec.pan lists panels as [x from, x to, outline of [z,y]] for both sides, measured like the model.
   A particle that crossed a panel during this step returns to its side and slides along it; next to a panel its picture is kept small enough not to stick out */
const pnA=V(),pnB=V();
function panels(i,dt){ const P=du.p,W=du.v,Q=du.q,p=i*3,q=i*4; pnA.set(P[p]+org.x-car.p.x,P[p+1]+org.y-car.p.y,P[p+2]+org.z-car.p.z); if(pnA.lengthSq()>spec.half[1]**2+4) return;
  pnB.crossVectors(car.w,pnA); const a=W[p]-car.v.x-pnB.x,b=W[p+1]-car.v.y-pnB.y,c=W[p+2]-car.v.z-pnB.z, x1=pnA.dot(lf),y1=pnA.dot(up)+COMY,z1=pnA.dot(fw), vy=a*up.x+b*up.y+c*up.z,vz=a*fw.x+b*fw.y+c*fw.z,x0=x1-(a*lf.x+b*lf.y+c*lf.z)*dt,y0=y1-vy*dt,z0=z1-vz*dt;
  { const[B,C]=spec.cab,k=clamp((y1-B[2])/(B[3]-B[2]),0,1); if(y1>B[1]&&y1<B[3]&&z1>B[0]&&z1<lerp(C[2],C[3],k)&&Math.abs(x1)<lerp(C[0],C[1],k)){ du.life[i]=Math.min(du.life[i],.001); return } } // nothing flies about inside the cabin
  let cap=9; for(const[xa,xb,L]of spec.pan){ const ax=Math.abs(x1); if(ax<xa-.05||ax>xb+.05) continue;
    for(let j=0;j<L.length-1;j++){ const[az,ay]=L[j],dz=L[j+1][0]-az,dy=L[j+1][1]-ay,l=Math.hypot(dz,dy),nz=-dy/l,ny=dz/l, d0=(z0-az)*nz+(y0-ay)*ny,d1=(z1-az)*nz+(y1-ay)*ny,on=t=>t>-.04&&t<l+.04;
      if(d0*d1<=0&&d0!=d1){ const t=d0/(d0-d1),zc=lerp(z0,z1,t),yc=lerp(y0,y1,t); if(on(((zc-az)*dz+(yc-ay)*dy)/l)){ // back to the side it came from
          const s=d0>=0?1:-1,vn=vz*nz+vy*ny,mv=s*.05-d1,k=-1.12*vn; for(const[e,o]of[[0,'x'],[1,'y'],[2,'z']]){ const n=fw[o]*nz+up[o]*ny; P[p+e]+=n*mv; W[p+e]+=n*k; } cap=.12; pan.hits++; break } }
      const u=((z1-az)*dz+(y1-ay)*dy)/l; if(on(u)) cap=Math.min(cap,Math.abs(d1)*2.1); } }
  if(cap<Q[q]) Q[q]=Math.max(Math.min(Q[q],.13),cap); }
const pan={hits:0};
function wheelWater(w,dt,sp){ const r=Math.random,x=car.p.x+lf.x*w.x+fw.x*w.z,z=car.p.z+lf.z*w.x+fw.z*w.z,wl=waterLevel(z); if(wl<-1e8) return; const y=wl+.03,sd=Math.sign(w.x),vf=car.v.dot(fw),spin=Math.max(0,Math.abs(w.om)*w.r-Math.abs(vf)),q=Math.sqrt(Math.min(1,w.wet/.28)),e=clamp(sp/17,0,1.45)*q;
  groundInfo(x,z,wl); PC[0]=GC[0];PC[1]=GC[1];PC[2]=GC[2]; puffLit=litAt(x,wl+.3,z);
  if(sp>1.5){ // wings to both sides, wider and higher with speed
    const o=sd*(r()<.76?1:-.8),k=1.2+5.6*e; spout(x+lf.x*o*w.r*.5+fw.x*.2,y,z+lf.z*o*w.r*.5+fw.z*.2,car.v.x*.42+lf.x*o*k,(.9+4.2*e)*(.6+.6*r()),car.v.z*.42+lf.z*o*k,e,(.2+1.9*e)*wetK*(w.front?1.15:.85)); }
  if(locked(w,sp)){ const d=car.v.x/sp,g=car.v.z/sp; spout(x+d*w.r,y,z+g*w.r,car.v.x*(.85+.35*r())-g*(r()-.5)*4,(1.2+3.6*e)*(.6+.6*r()),car.v.z*(.85+.35*r())+d*(r()-.5)*4,e,(.3+1.6*e)*wetK) }
  const S=(clamp(spin*.11+.42*(w.om>=0?car.thr:input.brake)*Math.min(1,Math.abs(w.om)*w.r/4),0,1.4)+(car.boost?.25:0))*q; w.jet=S; if(S>.06){ // every driven wheel throws a fountain up and back under power, a spinning one much more, with the mud of the bed
    const g=Math.sign(w.om)||1,b=1.5+4*S; spout(x-fw.x*g*w.r*.6,y+.05,z-fw.z*g*w.r*.6,car.v.x*.45-fw.x*g*b,2.4+4.4*S,car.v.z*.45-fw.z*g*b,S,1.9*S*wetK*(NW>4?.8:1));
    for(let n=S*2.2*wetK;n>0&&r()<n;n--){ const a=r()*6.283,d=w.r*.6+r()*(1+1.8*S),c=Math.cos(a),s=Math.sin(a),X=x+c*d,Z=z+s*d; if(groundAt(X,Z)>wl-.04) continue; // the surface around boils: short drops jump up and leave rings
      puff(X,y,Z,car.v.x*.3+c*(.5+r()*1.6),.9+r()*(1.2+1.6*S),car.v.z*.3+s*(.5+r()*1.6),.16+r()*.30,1,.45+r()*.4,r()<.8?6:7); if(r()<.4) stamp(X,Z,.45,-.07*Math.min(1,S+.3),.22); }
    if(r()<S*.8*wetK) puff(x-fw.x*g*.3,y,z-fw.z*g*.3,car.v.x*.4-fw.x*g*b*r()+(r()-.5)*2,2+4*S*r(),car.v.z*.4-fw.z*g*b*r()+(r()-.5)*2,.16+r()*.3,1,1.6,9); if(r()<S*.16) puff(x,y,z,car.v.x*.4-fw.x*g*b+(r()-.5)*2,2.5+3*r(),car.v.z*.4-fw.z*g*b+(r()-.5)*2,.3+r()*.4,1,2.4,8); } }
// a wheel that slides without turning (handbrake or locked by the brake) ploughs: everything flies ahead of it, not behind
const locked=(w,sp)=>sp>2.5&&((input.hand>0&&!w.front)||Math.abs(w.om)*w.r<sp*.35);
// wheels tearing up dry ground: sand and small stones everywhere, clods, twigs, chips and leaves only where something grows. gr: green cover here
function wheelDirt(w,k,sp,sg,K,gr){ const r=Math.random,s=at(w.cp.z),f=s.f,o=s.o,lk=locked(w,sp),dx=car.v.x/(sp||1),dz=car.v.z/(sp||1),live=clamp(Math.max(f,Math.min(1,gr*1.6)*Math.max(o,f)),0,1), A=clamp((w.slip-.22)*.85,0,1.25)+(car.boost&&!w.front?.42:0)+(lk?.25*Math.min(1,sp/10):0); if(A<.1) return; const X=w.cp.x,Y=w.cp.y+.12,Z=w.cp.z,wd=sstep(.2,.6,S_wet(w)); // a tyre that is nearly dry throws sand, not mud
  for(let n=A*(w.front?.4:1.5)*K;n>0&&r()<n;n--){ const q=r(),b=(1.4+4.2*r())*(.6+A*.6),h=1.8+r()*(2.2+3.2*Math.min(1.2,A)),c=(r()-.5)*2.6,e=(r()-.5)*2.6,F=lk?.80+.45*r():0,
      vx=lk?car.v.x*F-dz*c*1.5:car.v.x*.42-fw.x*sg*b+c,vz=lk?car.v.z*F+dx*c*1.5:car.v.z*.42-fw.z*sg*b+e,ah=lk?w.r*(.75+.4*r()):0,x=X+(r()-.5)*.35+dx*ah,z=Z+(r()-.5)*.35+dz*ah;
    const tw=live>.12?.32*live:0,mu=w.rock?0:.46*Math.max(live,wd); if(q<tw) puff(x,Y,z,vx,h*1.05,vz,(r()<.22?.55:.22)+r()*.30,1,2+r()*1.6,8); else if(q<tw+mu) puff(x,Y,z,vx,h,vz,.10+r()*r()*.34,1,1.6+r()*1.2,9); else if(q<tw+mu+.18||w.rock) puff(x,Y,z,vx,h*.95,vz,.035+r()*r()*.08,1,1.1,1); else puff(x,Y,z,vx*.9,h*.8,vz*.9,.35+r()*.45,1,.7+r()*.5,r()<live*.85?4:3); } }
