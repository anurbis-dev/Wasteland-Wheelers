/* ================= global illumination =================
   A probe volume follows the canyon: every 10 m there are 5 probes across and 3 in height. Each probe casts
   fixed rays once, when its chunk is built, and remembers what they hit. Those hits are relit a few slices per
   frame with the current sun, sky and the light bounced on the previous pass, so colour bleeding, dark corners
   and tunnel mouths follow the time of day. Shaders read the result per vertex from two small 3D textures. */
const giR=Array.from({length:24},(_,i)=>{const y=1-2*(i+.5)/24,q=Math.sqrt(1-y*y),a=i*2.39996;return[Math.cos(a)*q,y,Math.sin(a)*q]}), giS=new Map(), giSun=new Map();
const giUp=giR.reduce((s,d)=>s+Math.max(0,d[1]),0), hf=THREE.DataUtils.toHalfFloat, giSlot=k=>((k%GIN)+GIN)%GIN;
// solid test: 0 air, 1 floor, 2 cliff, 3 tunnel rock
function giHit(x,y,z){ const s=at(z),b=s.b,dd=x-s.c,sd=dd>0?1:-1,ft=(dd>0?s.l:s.r)+s.tw,H=dd>0?s.hl:s.hr,k=dd>0?s.kl:s.kr,tw=s.tw,f=s.f,tn=s.tn;
  if(tn>.9&&tunnelIn(z)>0) return Math.abs(dd)>ft-.5?3:y<b?1:Math.hypot(dd/(ft+.7),(y-b)/TH)>1?3:0;
  let a=Math.abs(dd)-ft; if(f>0&&y>b+8) a+=leanOf(z,sd,f)*leanK(y-b-6);
  if(a<0) return y<b+12&&y<groundAt(x,z)?1:0; return y<b+k+6*tw/9+Math.min(H,a*4.2+3)?2:0; }
function giSlice(k){ const z=k*10,s={...at(z)},b=s.b+s.d,cx=s.c+(s.l-s.r)/2,hw=(s.l+s.r)/2+s.tw-1.2,o=giSlot(k)*4,hits=[];
  giL.image.data.set([hf(cx),hf(hw),hf(b),0],o);
  for(let j=0;j<3;j++)for(let i=0;i<5;i++){ let px=cx+(i/2-1)*hw,py=b+Math.max(.8,24*(j/2)**2); if(tunnelIn(z)>0) py=Math.min(py,b+TH*.6); py=Math.max(py,groundAt(px,z)+.8); for(let q=0;q<6&&giHit(px,py,z);q++) px=lerp(px,cx,.3);
    const L=[]; let sky=0;
    giR.forEach(([dx,dy,dz],n)=>{ let t=.9,h=0,x,y,zz; const leaf=dy>.15&&s.f>.2&&h2(k*15+j*5+i,n+900)<.66*s.f; 
      for(;t<95;t*=1.38){ x=px+dx*t;y=py+dy*t;zz=z+dz*t; if(leaf&&y>b+8){h=4;break} if(h=giHit(x,y,zz)) break; if(y>b+75) break; }
      if(!h){ sky+=Math.max(0,dy); return }
      const q=at(zz),sd=x>q.c?1:-1,gr=q.o,fo=q.f,st=q.c; let nx=0,ny=1,nz=0,A;
      if(h==1) A=[lerp(lerp(.62,.26,gr*.7),.12,fo),lerp(lerp(.25,.22,gr*.7),.11,fo),lerp(lerp(.13,.07,gr*.7),.035,fo)];
      else if(h==4) A=[.20,.36,.06]; else { const dc=(at(zz+2).c-st)/2,l=Math.hypot(1,.35,dc); nx=-sd/l;ny=.35/l;nz=sd*dc/l; A=[lerp(.54,.13,fo),lerp(.18,.15,fo),lerp(.09,.045,fo)]; }
      let e; if(h==3) e=[2,-1]; else if(h==4) e=[-.1,1.1]; else { const key=Math.round(zz/7)*64+(h==1?clamp(Math.round((x-st)/hw*3),-4,4)+4:16+(sd>0?8:0)+Math.min(7,(y-b)/7|0)); e=giSun.get(key); if(!e){bakeSun(x+nx*1.6,y+.8,zz,D4,1.8);giSun.set(key,e=[BE[0],BE[1]])} }
      L.push(dx,dy,dz,A[0],A[1],A[2],nx,ny,nz,e[0],e[1],h); });
    hits.push({L:new Float32Array(L),sky:sky/giUp,E:[0,0,0]}); }
  if(giSun.size>3000) giSun.clear(); giS.set(giSlot(k),hits); giL.needsUpdate=true; }
const giSm=(e,v)=>{const q=clamp((v-e+.05)/.1,0,1);return q*q*(3-2*q)};
function giLight(slot){ const P=giS.get(slot); if(!P) return; const S=sunL.color,H=hemi.color,HI=hemi.intensity,t=lightT;
  P.forEach((p,n)=>{ const L=p.L,E=p.E,k=(.12+.6*p.sky)*HI,ar=H.r*k+E[0]*.6,ag=H.g*k+E[1]*.6,ab=H.b*k+E[2]*.6; let r=0,g=0,b=0,x=0,y=0,z=0;
    for(let i=0;i<L.length;i+=12){ const h=L[i+11],vis=giSm(L[i+9],t)*(1-giSm(L[i+10],t)), d=h==4?.30*sunV.y+.06:Math.max(0,L[i+6]*sunV.x+L[i+7]*sunV.y+L[i+8]*sunV.z)*(1-.7*woodsAt(h)),q=d*vis;
      let cr=L[i+3]*(S.r*q+ar),cg=L[i+4]*(S.g*q+ag),cb=L[i+5]*(S.b*q+ab); if(h==3){cr+=.02;cg+=.13;cb+=.11}
      const l=cr*.3+cg*.5+cb*.2; r+=cr;g+=cg;b+=cb;x+=L[i]*l;y+=L[i+1]*l;z+=L[i+2]*l; }
    const m=1/giR.length,l=(r*.3+g*.5+b*.2)||1; E[0]=r*m;E[1]=g*m;E[2]=b*m; const o=(slot*15+n)*4,A=gi1.image.data,B=gi2.image.data;
    A[o]=hf(E[0]);A[o+1]=hf(E[1]);A[o+2]=hf(E[2]);A[o+3]=hf(p.sky);B[o]=hf(x/l);B[o+1]=hf(y/l);B[o+2]=hf(z/l); });
  gi1.needsUpdate=gi2.needsUpdate=true; }
const woodsAt=h=>h==4?1:0;
let giI=0; function giStep(){ for(let i=0;i<2;i++) giLight(giI=(giI+1)%GIN); }
function giAll(){ for(let q=0;q<3;q++) for(let i=0;i<GIN;i++) giLight(i); }

/* ================= anamorphic streaks =================
   Bright lamps smear sideways, as in a squeezed cine lens. */
const FLN=18, flP=new Float32Array(FLN*12), flC=new Float32Array(FLN*12), flW=new Float32Array(FLN*8), flG=new THREE.BufferGeometry();
flG.setAttribute('position',BA(flP,3).setUsage(THREE.DynamicDrawUsage));flG.setAttribute('cl',BA(flC,3).setUsage(THREE.DynamicDrawUsage));flG.setAttribute('sz',BA(flW,2).setUsage(THREE.DynamicDrawUsage));
{const c=[],I=[];for(let i=0;i<FLN;i++){c.push(-1,-1,1,-1,-1,1,1,1);const b=i*4;I.push(b,b+1,b+2,b+2,b+1,b+3)}flG.setAttribute('q',FB(c,2));flG.setIndex(I)}
const flM=new THREE.Mesh(flG,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
  vertexShader:`attribute vec3 cl;attribute vec2 sz,q;varying vec2 v;varying vec3 k;void main(){v=q;k=cl;vec4 p=projectionMatrix*vec4(position,1.);p.xy+=q*sz*p.w;gl_Position=sz.x>0.?p:vec4(2.,2.,2.,1.);}`,
  fragmentShader:`varying vec2 v;varying vec3 k;void main(){float x=abs(v.x),y=v.y*v.y,t=1.-x;float a=t*t*t*exp(-y*(30.+90.*x))*.55+t*t*exp(-y*900.)*.8+exp(-(v.x*v.x*420.+y*9.))*.30;gl_FragColor=vec4(k*a,1.);}`}));
flM.frustumCulled=false;flM.renderOrder=9;scene.add(flM);
function flares(dt,on,br){ let n=0,li=0; const asp=cam.aspect, put=(w,r,g,b,k)=>{ // w: view-space position
    const D=Math.max(1,-w.z),ok=w.z<-.2&&k>.01, W=ok?.62*GV.flW*Math.sqrt(k)*clamp(6.5/D,.28,1.25)/Math.max(asp,.62):0, H=ok?.075*Math.sqrt(k)*clamp(7/D,.35,1.3):0, q=1-.25/D;
    for(let i=0;i<4;i++){flP.set([w.x*q,w.y*q,w.z*q],(n*4+i)*3);flC.set([r*k,g*k,b*k],(n*4+i)*3);flW.set([W,H],(n*4+i)*2)} n++; };
  const lamp=(p,dir,r,g,b,k)=>{ for(const s of[1,-1]){ const dry=1-sunk[li++]; _a.set(p[0]*s,p[1]-COMY,p[2]).applyQuaternion(carG.quaternion).add(car.p); _b.subVectors(cam.position,_a).normalize(); const c=_b.dot(fw)*dir; put(_a.applyMatrix4(cam.matrixWorldInverse),r,g,b,k*(p[3]??1)*sstep(.05,.60,c)*dry); if(!p[0]) break; } };
  for(const p of spec.tails) lamp(p,-1,1,.055,.02,(tailK*lerp(1.5,.9,dark)+dark*.32+.08)*GV.fl); for(const p of spec.heads) lamp(p,1,.55,.75,1,Math.max(.26,on*.8)*GV.fl);
  for(;n<FLN;) put(_a,0,0,0,0);
  for(const a of['position','cl','sz']) flG.attributes[a].needsUpdate=true; }
/* Lamps under water: their halo, streaks and beam in the air go out, the water shader draws them instead, bent and blurred by the surface.
   sunk: how deep each lamp is, 0 dry, 1 under water; tail lamps first, in the same order as flares() */
const sunk=new Float32Array(FLN);
function sunkStep(on){ let n=0,i=0; const S=U.uLs.value;
  for(const[L,glows,e]of[[spec.tails,vis.tails,-(.10+.25*dark+1.1*tailK)*GV.tail],[spec.heads,vis.glows,(.35+1.5*on)*GV.head]]){ let j=0; for(const p of L) for(const s of p[0]?[1,-1]:[1]){
    _a.set(p[0]*s,p[1]-COMY,p[2]).applyQuaternion(carG.quaternion).add(car.p); const wl=waterLevel(_a.z), h=wl<-1e8?0:wv.on?wv.h[wW(Math.round(_a.z/WCL))*WN+wW(Math.round(_a.x/WCL))]:0, k=wl<-1e8?0:sstep(-.05,.10,wl+h-_a.y);
    sunk[i++]=k; glows[j++].material.opacity*=1-k; if(k>.01&&n<S.length) S[n++].set(_a.x,_a.y,_a.z,e*k*(p[3]??1)); } }
  U.uLd.value.set(fw.x,fw.y,fw.z,n); }
let tailK=0;
