/* ================= sand pushed up by the wheels =================
   In loose sand a rolling wheel always digs in: it sinks, ploughs a heap ahead of itself (whichever way it rolls) and throws
   up a ridge on each side; braking makes all of it much bigger. These are real
   bumps with the ground's own material. Ridges are laid section by section, the heap travels with the wheel and stays
   where the wheel stopped or turned back; a wheel that rolls over a heap flattens the middle of it. Once left behind it never moves again:
   the shader lets it sink into the ground only when the car is far away. */
const HN=mobile?220:380, HX=6, PN=36, PA=11, PL=8, HF=12, hpV=6*HN*4*HX, hpT=hpV+PN*PA*PL; // sections, points across a ridge, heaps, heap grid, floats
const heap={b:new Float32Array(hpT*HF),i:[0,0,0,0,0,0],l:Array(6).fill(null),p:Array.from({length:PN},()=>null),cur:Array(6).fill(-1),full:true};
const hib=new THREE.InterleavedBuffer(heap.b,HF).setUsage(THREE.DynamicDrawUsage), hg=new THREE.BufferGeometry();
[['position',3,0],['normal',3,3],['aux',4,6],['fr',1,10],['bt',1,11]].forEach(([n,c,o])=>hg.setAttribute(n,new THREE.InterleavedBufferAttribute(hib,c,o)));
{ const I=[]; for(let q=0;q<6*HN;q++)for(let s=0;s<2;s++)for(let i=0;i<HX-1;i++){const a=q*4*HX+s*2*HX+i,b=a+HX; I.push(a,a+1,b,a+1,b+1,b)}
  for(let p=0;p<PN;p++)for(let j=0;j<PL-1;j++)for(let i=0;i<PA-1;i++){const a=hpV+p*PA*PL+j*PA+i,b=a+PA; I.push(a,a+1,b,a+1,b+1,b)} hg.setIndex(I); }
// ridges sink gradually over the oldest part of their row, long before it is laid anew
U.uHr={value:[0,0,0,0,0,0]};
const heapRise=`{float hk=1.-smoothstep(42.,68.,distance((modelMatrix*vec4(position,1.)).xz,uKp.xz));float bg=uT-abs(bt),bs=bt<0.?.35:.20;hk*=bg<-1.?step(0.,bt):bt<0.?1.-smoothstep(0.,bs,bg):smoothstep(0.,bs,bg);if(gl_VertexID<HPV){int q=gl_VertexID/SEC,w=q/HNN;hk*=smoothstep(0.,.42,mod(float(q-w*HNN)-uHr[w]-1.,float(HNN))/float(HNN));}vFr=clamp(fr*14.,0.,1.);transformed.y-=(max(fr,0.)+.07)*(1.-hk);}`.replace(/HNN/g,HN).replace(/HPV/g,hpV).replace(/SEC/g,4*HX);
// everything rises out of flat ground and sinks back when its place is needed: bt is the moment it was raised, or minus the moment it goes
// (time starts over once an hour, a moment later than now means the change is long done)
const heapMat=terrainMat({sink:true,bk:'bakedSh(vWP,vOc)',extra:{side:THREE.DoubleSide},vpars:'attribute float fr,bt;uniform vec3 uKp;uniform float uHr[6];varying float vFr;\n',vertex:heapRise,pars:'varying float vFr;\n',
  color:'\nvec2 P=vWP.xz;const float FLAT=0.;'+sandCol+'\n  float lp=texture2D(uN,P*1.7+vWP.y*2.1).b*.6+texture2D(uN,P*.62).r*.4; diffuseColor.rgb*=mix(1.,.80+.42*smoothstep(.34,.66,lp),vFr);',
  normal:'\nnormal=normalize(vNormal);'+sandNor+`\n  { float e=.012; vec2 Q=P*1.9+vWP.y*1.3; float b0=texture2D(uN,Q).b; vec3 g=vec3(b0-texture2D(uN,Q+vec2(e,0.)).b,0.,b0-texture2D(uN,Q+vec2(0.,e)).b)*1.5*vFr; normal=normalize(normal+(viewMatrix*vec4(g,0.)).xyz); }`});
const heapM=new THREE.Mesh(hg,heapMat); // the shadow follows the same rise and sink
{ const m=heapM.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}); m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader='attribute float fr,bt;uniform vec3 uKp;uniform float uT,uHr[6];float vFr;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+heapRise)}; }
 heapM.receiveShadow=true;heapM.castShadow=!mobile;heapM.frustumCulled=false;scene.add(heapM); heapM.onAfterRender=()=>{heap.full=false};
function heapDirty(a,n){ hib.needsUpdate=true; if(!heap.full) hib.addUpdateRange(a*HF,n*HF); }
let hBt=0; // birth time given to the points being written
function heapSink(o,n){ for(let i=0;i<n;i++) if(heap.b[(o+i)*HF+11]>=0) heap.b[(o+i)*HF+11]=-U.uT.value; heapDirty(o,n); }
function nextSec(k){ U.uHr.value[k]=heap.i[k]=(heap.i[k]+1)%HN; }
// one point of a ridge or heap: h above the drawn floor, gx/gz slope of the bump in world axes
function heapPut(o,x,z,h,gx,gz){ const F=floorPoint(x,z); if(!F){heap.b.fill(0,o*HF,o*HF+HF);return false} const iy=1/Math.max(.2,F[2]);
  let nx=F[1]*iy-gx,nz=F[3]*iy-gz; const l=1/Math.hypot(nx,1,nz); heap.b.set([x-org.x,F[0]+h-org.y,z-org.z,nx*l,l,nz*l,F[4],F[5],F[6],F[7],h,hBt],o*HF); return true; }
const RP=[[-.06,-.05],[.05,.62],[.15,1],[.26,.66],[.38,.22],[.50,-.05]]; // ridge profile: metres from the tyre edge, height
// crumbled tops: lumps and gaps tied to the ground, with their slope
const lump=(x,z)=>1+.62*n2(x*3.1+7,z*3.1)+.48*n2(x*8.3,z*8.3+5)+.22*n2(x*19,z*19);
function ridge(o,n,sd){ hBt=n.t; const W=n.k; for(let i=0;i<HX;i++){ const [a,h]=RP[i],wb=.055*n2(n.x*5.3+sd*9,n.z*5.3)*W*(i>0?1:0),r=(n.hw+a*W+wb)*sd,X=n.x+n.sx*r,Z=n.z+n.sz*r,u=Math.max(.12,lump(X,Z)),A=h>0?h*n.H:0, a0=RP[Math.max(0,i-1)],a1=RP[Math.min(HX-1,i+1)], j=n.H*(sd>0?n.jr:n.jl)*u, s=(a1[1]-a0[1])*j/((a1[0]-a0[0])*W)*sd;
    heapPut(o+i,X,Z,h>0?h*j-.012:-.05,s*n.sx+A*(lump(X+.04,Z)-u)*18,s*n.sz+A*(lump(X,Z+.04)-u)*18); } }
const heapH=(p,s,t)=>{ // s across -1..1, t ahead 0..1: a crescent wrapped around the tyre
  const c=1-s*s,u=t+.42*s*s-.06, a=u<.34?sstep(-.10,.34,u):1-sstep(.34,1.,u); let h=a*Math.pow(Math.max(0,c),.6)*(1+.34*n2(p.sd+s*2.3,t*2.6)+.16*n2(p.sd+s*6,t*6)); h*=1-s*s*(1-sstep(0,.42,t)); h*=1-p.sq*Math.exp(-Math.pow(s*p.R/p.hw,4)*.5); return p.H*h; };
function heapDraw(i){ const p=heap.p[i]; hBt=p.bt; const o=hpV+i*PA*PL; for(let j=0;j<PL;j++)for(let k=0;k<PA;k++){ const s=k/(PA-1)*2-1,t=j/(PL-1),r=s*p.R,l=p.r*.30+t*p.L, edge=j==0||j==PL-1||k==0||k==PA-1, h=heapH(p,s,t), e=.04,
      ds=(heapH(p,s+e,t)-heapH(p,s-e,t))/(2*e*p.R),dt=(heapH(p,s,t+e)-heapH(p,s,t-e))/(2*e*p.L);
    heapPut(o+j*PA+k,p.x+p.dz*r+p.dx*l,p.z-p.dx*r+p.dz*l,edge?-.05:h-.014,ds*p.dz+dt*p.dx,-ds*p.dx+dt*p.dz); } heapDirty(o,PA*PL); }
function heapStep(dt){ const sp=Math.hypot(car.v.x,car.v.z);
  for(let k=0;k<6;k++){ const w=car.wheels[k]; if(k>=NW||!w){heap.l[k]=null;heap.cur[k]=-1;continue}
    const x=w.cp.x,z=w.cp.z,ok=w.con&&!w.rock&&w.wet<.03,b=ok&&car.brk>0&&input.brake>.05?input.brake*(sp>1.2?1:0):0,hb=ok&&!w.front&&input.hand&&sp>2?1:0,so=ok?sstep(.06,.52,softAt(x,z))*(1-.45*at(z).f):0;
    const go=Math.max(b,hb,ok&&sp>.3?.52:0)*so, mv=sp*dt; w.dig=w.dig||0; w.dig+=(go*GV.rut-w.dig)*(1-Math.exp(-mv/(go>.05?1.5:.8))); if(!ok) w.dig=0;
    const D=Math.min(1.2,w.dig),R=w.r/.56,hw=.21*spec.wheels[k>>1][3]; let dx=car.v.x/(sp||1),dz=car.v.z/(sp||1);
    // ridges
    let L=heap.l[k]; const back=L&&sp>.4&&L.sx*-dz+L.sz*dx<.3; // rolling the other way: what is piled up stays as it is
    if(L&&(back||D<.06||!ok)){ if(L.q!==undefined) nextSec(k); L=heap.l[k]=null }
    if(D<.06||sp<.4||back||!L&&go<=.05); // nothing new to lay
    else{ const n={t:U.uT.value,x,z,sx:-dz,sz:dx,hw:hw+.02+.10*Math.abs(dx*fw.z-dz*fw.x),k:R*(.75+.4*D),H:.17*R*Math.min(D*1.75,.62+.38*D),jl:1+.6*n2(z*.9+k*9,x*.8),jr:1+.6*n2(z*.9+k*9+40,x*.8)};
      if(!L||Math.hypot(x-L.x,z-L.z)>2.5) heap.l[k]={...n,H:0}; else{ const d=Math.hypot(x-L.x,z-L.z); if(d>.03){ const q=k*HN+heap.i[k],o=q*4*HX; const e=d>=.16?n:{...n,x:x+dx*.22,z:z+dz*.22,H:0}; /* the live end slopes down to the ground, so it is never open */ ridge(o,L,1);ridge(o+HX,e,1);ridge(o+2*HX,L,-1);ridge(o+3*HX,e,-1);heapDirty(o,4*HX); L.q=q; if(d>=.16){nextSec(k);n.q=undefined;heap.l[k]=n} } } }
    // the heap in front
    let c=heap.cur[k]; const o=c>=0?heap.p[c]:null; if(o){ o.idle=go>.05?0:o.idle+dt; if(sp<.35||D<.17||o.idle>.12||sp>.4&&o.dx*dx+o.dz*dz<.3){ heapDraw(c); c=heap.cur[k]=-1 } }
    if(D>(c<0?.21:.17)&&go>.05&&sp>.35){ if(c<0){ c=0; let far=-1; for(let j=0;j<PN;j++){ if(heap.cur.includes(j)) continue; const q=heap.p[j],e=q?Math.hypot(q.x-x,q.z-z)+(q.gone?1e5:0):1e9; if(e>far){far=e;c=j} } heap.cur[k]=c; heap.p[c]={sd:Math.random()*90,idle:0,bt:U.uT.value} } // the farthest heap gives up its place
      const p=heap.p[c],sl=Math.abs(dx*fw.z-dz*fw.x); Object.assign(p,{x,z,dx,dz,r:w.r,hw,R:(hw+.40+.30*sl)*R,L:(.74+.31*D)*R,H:.30*R*D*Math.max(D*.9,1.12-.22*D),sq:0}); p.sd+=mv*.5; if(!mobile||(du.f+k)%2) heapDraw(c); }
    // spray over the heap while it is being ploughed
    if(D>.25&&go>.6*so&&sp>3&&Math.random()<dt*60*D*.55*Math.min(2,GV.dust)){ dustTone(x,z,groundAt(x,z)); const r=Math.random,s=r()<.5?1:-1,v=Math.min(1,sp/14); puff(x+dx*w.r*.9-dz*s*hw*r(),w.cp.y+.18,z+dz*w.r*.9+dx*s*hw*r(),car.v.x*.75-dz*s*(1+r()*2.4)*v,.9+r()*2.2*v,car.v.z*.75+dx*s*(1+r()*2.4)*v,.35+r()*.4,.95,.5+r()*.5,3);
      if(r()<.6) puff(x-dz*s*(hw+.2),w.cp.y+.2,z+dx*s*(hw+.2),car.v.x*.5-dz*s*2*v,.5+r()*1.2,car.v.z*.5+dx*s*2*v,.5+r()*.5,.8,1.1+r()*1.4); } }
  // a wheel that crosses ridges laid earlier presses them flat under the tyre, so the last pass always wins
  if(sp>.3){ const b=heap.b,B=4*HX,N=6*HN; for(let k=0;k<NW;k++){ const w=car.wheels[k]; if(!w.con) continue; const x=w.cp.x-org.x,z=w.cp.z-org.z,dx=car.v.x/sp,dz=car.v.z/sp,hw=.21*spec.wheels[k>>1][3],m=w.r*.5+sp*dt;
    for(let q=0;q<N;q++){ const o=q*B*HF,X=b[o]-x,Z=b[o+2]-z; if(X*X+Z*Z>2.6||b[o+1]===0) continue; let hit=false; for(let i=0;i<B;i++){ const v=o+i*HF,h=b[v+10]; if(h<=-.04) continue; const a=b[v]-x,c=b[v+2]-z,s=Math.abs(a*dz-c*dx),l=a*dx+c*dz; if(s>hw+.07||l>w.r*.35||l<-m) continue; const n=lerp(-.05,h,sstep(hw-.03,hw+.07,s)); if(n<h-.002){b[v+1]-=h-n;b[v+10]=n;hit=true} } if(hit) heapDirty(q*B,B); } } }
  // keep a few places free: the farthest old heaps sink into the ground in advance
  { let free=0,far=-1,f=-1; for(let i=0;i<PN;i++){ const p=heap.p[i]; if(!p||p.gone){free++;continue} if(heap.cur.includes(i)) continue; const e=Math.hypot(p.x-car.p.x,p.z-car.p.z); if(e>far){far=e;f=i} } if(free<8&&f>=0){ heap.p[f].gone=1; heapSink(hpV+f*PA*PL,PA*PL); } }
  // wheels press down old heaps
  for(let i=0;i<PN;i++){ const p=heap.p[i]; if(!p||p.gone||heap.cur.includes(i)||p.sq>.8) continue; for(let k=0;k<NW;k++){ const w=car.wheels[k]; if(!w.con) continue; const u=(w.cp.x-p.x)*p.dx+(w.cp.z-p.z)*p.dz,s=(w.cp.x-p.x)*p.dz-(w.cp.z-p.z)*p.dx; if(Math.abs(s)<p.R&&u>p.r*.45&&u<p.r*.3+p.L+.3){ const q=Math.min(.85,Math.min(u-p.r*.45,p.r*.3+p.L+.3-u)/(p.L*.45)); if(q>p.sq+.04){p.sq=q;heapDraw(i)} } } } }
