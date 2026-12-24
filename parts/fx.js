/* ================= tyre ruts =================
   A ribbon laid exactly on the terrain mesh and shaded with the same sand. The fragment shader marches the
   view ray through a rut profile (floor, tread lugs, walls, pushed-up berms), so the ground looks pressed in. */
const TN=220, TS=17, RIM=.24; // segments per wheel, floats per vertex, berm margin beside the tyre
const trk={b:new Float32Array(6*TN*4*TS),i:0,l:Array(6).fill(null),full:true}, TQ=6*TN; U.uTr={value:0}; // one ring of quads in order of time for all wheels
const tib=new THREE.InterleavedBuffer(trk.b,TS).setUsage(THREE.DynamicDrawUsage), tg=new THREE.BufferGeometry();
[['position',3,0],['normal',3,3],['aux',4,6],['ta',3,10],['tb',4,13]].forEach(([n,c,o])=>tg.setAttribute(n,new THREE.InterleavedBufferAttribute(tib,c,o)));
{const I=[];for(let k=0;k<2;k++)for(let q=0;q<TQ;q++){const b=q*4;I.push(b,b+2,b+1,b+1,b+2,b+3)}tg.setIndex(I);tg.setDrawRange(0,TQ*6)} // listed twice: drawing starts at the oldest quad, so later passes cover earlier ones
const org=V();               // ruts and dust are stored relative to a moving origin
const rutMat=terrainMat({sink:true,bk:'bakedSh(vWP,vOc)',extra:{transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4},
  vpars:'attribute vec3 ta;attribute vec4 tb;varying vec3 vT;varying vec4 vB;varying vec3 vN0;varying float vLf;uniform float uTr;\n',
  // the oldest third of all tracks fades out little by little before its place is reused
  vertex:`vT=ta;vB=tb;vN0=normal;vLf=smoothstep(0.,.36,mod(float(gl_VertexID/4)-uTr,${TQ}.)/${TQ}.);`,
  // ta: metres across, metres along, tyre half width; tb: side direction xz, depth, tread sharpness
  pars:`varying vec3 vT;varying vec4 vB;varying vec3 vN0;varying float vLf;float rW,rD,rB,rL,rA;
  float lugs(vec2 p){float x=p.x*.21/vT.z,a=abs(x),q=p.y/.176+(x>0.?0.:.5)+a*2.4;q=abs(fract(q)-.5);
    return (1.-smoothstep(.15,.23,q))*smoothstep(.012,.026,a)*(1.-smoothstep(.215,.235,a));}
  float rut(vec2 p){float a=abs(p.x),t=1.-smoothstep(rW-.035,rW+.035+rD*.35,a),b=a-rW-.095-rA*sign(p.x);
    return -rD*t+rB*exp(-b*b*150.)*(1.-smoothstep(rW+.16,rW+.225,a))+rL*t*(.5-lugs(p));}\n`,
  color:`
  float dV=length(vViewPosition), rk=1.-smoothstep(26.,60.,dV);
  float nR=texture2D(uN,vWP.xz*.55).r, nF=texture2D(uN,vWP.xz*2.3).b;
  vec3 rNo=normalize(vN0), rS=vec3(vB.x,0.,vB.y), rT=vec3(vB.y,0.,-vB.x); rS=normalize(rS-rNo*dot(rS,rNo)); rT=normalize(rT-rNo*dot(rT,rNo));
  float px=max(fwidth(vT.x),fwidth(vT.y));
  // uneven ground: the print deepens, fades, crumbles at the edges and loses its tread in patches
  float n1=texture2D(uN,vWP.xz*.075+.31).r, n2_=texture2D(uN,vWP.zx*.21+.17).r, n3=texture2D(uN,vWP.xz*.9+.6).r;
  float deep=mix(.42,1.22,smoothstep(.34,.64,n1*.6+n2_*.4)), keep=smoothstep(.40,.56,n2_*.65+n3*.35), sl0=smoothstep(.01,.05,vB.z); rA=(n3-.5)*.09*sl0;
  rW=vT.z+((nR-.5)*.13+(nF-.5)*.035)*sl0; rD=vB.z*deep*uGK.w; rB=rD*(.04+1.0*smoothstep(.32,.70,nR*.55+n3*.45))*(.25+1.5*smoothstep(.30,.68,nF*.55+texture2D(uN,vWP.xz*4.7+.4).r*.45)); rA+=(nF-.5)*.07*sl0; // lumpy, broken tops
  rL=min(.022,.005+rD*.30)*vB.w*(1.-smoothstep(.03,.10,px))*step(.0005,rD)*mix(.10,1.15,keep);
  vec3 vv=normalize(cameraPosition-vWP), tv=vec3(dot(vv,rS),dot(vv,rT),max(dot(vv,rNo),.14)); vec2 vt=vT.xy+vec2((n2_-.5)*.07,(nR-.5)*.05)*sl0, rp=vt, dr=tv.xy/tv.z; float rh=rut(rp);
  if(dV<26.&&rD>.004){ float top=rB+.004, bot=-rD-rL*.6, st=(top-bot)/10., h=top, pd=0.; vec2 p0=vt; 
    for(int i=0;i<11;i++){ float d=h-rut(p0+dr*h); if(d<=0.){h+=st*d/(d-pd-1e-5);break;} pd=d; h-=st; }
    h=clamp(h,bot,top); rp=p0+dr*h; rh=rut(rp); }
  float e=max(.006,px*.6); vec2 rg=vec2(rut(rp+vec2(e,0.))-rut(rp-vec2(e,0.)),rut(rp+vec2(0.,e))-rut(rp-vec2(0.,e)))/(2.*e);
  // the sun grazes the rut walls: a short march towards it gives the inner shadow
  vec3 sl=uSd.y>0.?uSd:-uSd; vec3 ls=vec3(dot(sl,rS),dot(sl,rT),max(dot(sl,rNo),.12)); float rsh=1.;
  if(dV<26.) for(int i=1;i<=5;i++){ float s=float(i)*(rB-rh+.012)/5.; rsh=min(rsh,1.-smoothstep(.0,.010,rut(rp+ls.xy/ls.z*s)-rh-s)); }
  float fl=1.-smoothstep(rW-.03,rW+.05,abs(rp.x)), press=fl*smoothstep(.0,.012,rD);
  vec2 P=vWP.xz+rS.xz*(rp.x-vt.x)+rT.xz*(rp.y-vt.y); float FLAT=1.-press;
  `+sandCol+`
  float ao=clamp(1.-smoothstep(.0,.09,-rh)*.42-lugs(rp)*fl*rL*11.,.35,1.);
  float loose=(1.-fl)*smoothstep(.01,.04,rD), crumb=fl*smoothstep(.52,.72,texture2D(uN,P*3.1+.2).b*.6+n3*.4)*smoothstep(.006,.03,rD);
  diffuseColor.rgb*=mix(1.,.86,press*(.35+.65*smoothstep(.0,.05,rD)))*mix(1.,1.18,crumb)*ao*(1.+loose*(nF-.42)*.9);
  diffuseColor.a=(1.-smoothstep(vT.z+.15,vT.z+${RIM},abs(vT.x)))*(1.-smoothstep(45.,80.,dV))*smoothstep(.0,.006,rD)*mix(mix(.18,1.,smoothstep(.36,.54,n2_*.5+n3*.5)),1.,smoothstep(.018,.045,rD));
  // blend with older tracks below: the pressed floor hides them, a berm hides them only where it really stands up
  { float old=diffuseColor.a; diffuseColor.a=mix(old*mix(.40,1.,smoothstep(.0,.35,rh/max(rD,.004))),max(old,smoothstep(.006,.016,rD)*(1.-smoothstep(45.,80.,dV))),fl)*vLf; }`,
  normal:sandNor+`
  { rg+=(vec2(texture2D(uN,P*2.7+.013).b,texture2D(uN,P*2.7+vec2(.5,.013)).b)-.5)*.55*(crumb+loose*.8)*rk; vec3 gw=rS*rg.x+rT*rg.y; gw*=mix(.8,1.,rk); normal=normalize(normal-(viewMatrix*vec4(gw,0.)).xyz); }`,
  light:`reflectedLight.directDiffuse*=mix(1.,rsh,.85);`});
const trackM=new THREE.Mesh(tg,rutMat); trackM.receiveShadow=true;trackM.frustumCulled=false;trackM.renderOrder=-1;scene.add(trackM);
trackM.onAfterRender=()=>{trk.full=false};
/* point on the drawn floor mesh: height, normal and baked light, so the ribbon matches the terrain under it */
const FP=new Float32Array(8), fpK=[0,0,0,0];
function floorPoint(x,z){ const ci=Math.floor(z/CH),k=chunks.get(ci); if(!k) return null; const m=k.grp.children[0],g=m.geometry.attributes,p=g.position.array,n=g.normal.array,a=g.aux.array,W=FC+1;
  const X=x-m.parent.position.x, fz=clamp((z-ci*CH)*ROWS/CH,0,ROWS-1e-4),j=fz|0,v=fz-j,o=j*W, ex=i=>lerp(p[(o+i)*3],p[(o+W+i)*3],v);
  let lo=0,hi=FC; if(X<ex(0)||X>ex(FC)) return null; while(hi-lo>1){const q=(lo+hi)>>1;if(ex(q)<=X)lo=q;else hi=q} const x0=ex(lo),u=(X-x0)/(ex(lo+1)-x0||1);
  // the quad is split along b–a+1, exactly as in the index buffer
  const A=o+lo,B=A+W; let i0,i1,i2,w0,w1,w2; if(u+v<=1){i0=A;i1=A+1;i2=B;w0=1-u-v;w1=u;w2=v}else{i0=B+1;i1=B;i2=A+1;w0=u+v-1;w1=1-u;w2=1-v}
  FP[0]=m.parent.position.y+p[i0*3+1]*w0+p[i1*3+1]*w1+p[i2*3+1]*w2; for(let c=0;c<3;c++)FP[1+c]=n[i0*3+c]*w0+n[i1*3+c]*w1+n[i2*3+c]*w2; for(let c=0;c<4;c++)FP[4+c]=a[i0*4+c]*w0+a[i1*4+c]*w1+a[i2*4+c]*w2;
  return FP; }
/* how loose the ground is: 0 packed clay or rock, 1 deep sand; follows the look of the terrain */
function softAt(x,z){ const s=at(z),d=x-s.c,ad=Math.abs(d),o=s.o,wall=Math.max(0,ad-(d>0?s.l:s.r))/9;
  let q=.50+.55*n2(x/12+40,z/19)+.30*s.pl+.22*Math.min(1.5,s.d)-.85*s.sm*sstep(5.2,3.2,ad)-.9*s.tn-.38*s.rk-1.1*wall;
  const F=s.f; if(F>0) q=lerp(q,.42+.40*n2(x/7,z/9),F);
  if(o>.3||F>.3){ const wl=waterLevel(z); if(o>.3) q=lerp(q,.45,o); if(wl>-1e8) q=Math.max(q,sstep(1.1,.15,groundAt(x,z)-wl)); } // wet shore is mud
  return clamp(q,0,1); }
function tracks(dt){
  for(let k=0;k<6;k++){ const w=car.wheels[k]; if(k>=NW||!w){trk.l[k]=null;continue}
    const x=w.cp.x,z=w.cp.z,wl=waterLevel(z),dry=wl<-1e8?1:sstep(.0,.10,groundAt(x,z)-wl), on=w.con&&!w.rock&&dry>0;
    const soft=on?softAt(x,z):0, dep=on?Math.min(.11,(.006+.078*Math.pow(soft,1.35))*dry*clamp(.55+.45*w.fn/(w.q*3188),.6,1.45)*(1+Math.min(1,w.slip)*.35))+.125*Math.min(.55,w.dig||0)*w.r/.56+.035*clamp((w.dig||0)-.55,0,.55)*w.r/.56:0;
    w.sink=damp(w.sink||0,dep*.8,on?14:30,dt); w.dep=dep;
    const L=trk.l[k]; if(!on){ if(L?.q!==undefined&&L.ok) taper(L.q); trk.l[k]=null; continue; }
    const hw=.21*spec.wheels[k>>1][3], e={x,z,hw,dep,tr:clamp(1.15-w.slip*.8,0,1)*lerp(.75,1,soft)};
    if(!L||Math.hypot(x-L.x,z-L.z)>3){ trk.l[k]={...e,dep:0,l:0}; continue; }
    const dx=x-L.x,dz=z-L.z,D=Math.hypot(dx,dz); if(D<.03) continue; e.sx=-dz/D;e.sz=dx/D;e.l=L.l+D;e.dep=clamp(dep,L.dep-D*.05,L.dep+D*.05); if(L.sx===undefined||L.sx*e.sx+L.sz*e.sz<.2){L.sx=e.sx;L.sz=e.sz}
    // the newest quad is stretched to the wheel every frame and committed once it is long enough
    if(L.nq===undefined){ L.nq=trk.i; U.uTr.value=trk.i=(trk.i+1)%TQ; tg.setDrawRange(trk.i*6,TQ*6); }
    const q=L.nq; let j=q*4*TS,ok=true; const r=hw+RIM;
    for(const n of[L,e])for(const s of[1,-1]){ const X=n.x+n.sx*r*s,Z=n.z+n.sz*r*s,F=floorPoint(X,Z); if(!F){ok=false;break}
      const wv=waterLevel(Z), dk=wv<-1e8?1:sstep(.0,.06,F[0]-wv);
      trk.b.set([X-org.x,F[0]+.010-org.y,Z-org.z,F[1],F[2],F[3],F[4],F[5],F[6],F[7],r*s,n.l,n.hw,n.sx,n.sz,n.dep*dk,n.tr],j); j+=TS; }
    if(!ok){trk.b.fill(0,q*4*TS,q*4*TS+4*TS);dirty(q);trk.l[k]=null;continue}
    dirty(q); L.q=q; L.ok=true; if(D>=.4){ e.q=q; e.ok=true; trk.l[k]=e; } } }
/* what sticks to the tyres: dry ground dusts them, wet or forest ground cakes them with mud, water rinses them */
function soilStep(dt){ const a=soilA.array;
  for(let k=0;k<NW;k++){ const w=car.wheels[k],S=w.soil||(w.soil=[.18,0,0,0]); 
    if(w.con){ const x=w.cp.x,z=w.cp.z,s=at(z),f=s.f,o=s.o,tn=s.tn,m=Math.min(2,Math.abs(w.om)*w.r*dt+w.slip*dt*2); // metres rolled
      if(w.wet>.03){ const q=1-Math.exp(-m*.30*Math.min(1,w.wet*6)); S[0]*=1-q;S[1]*=1-q;S[2]+=(1-S[2])*Math.min(1,q*2.5); }
      else{ const soft=w.rock?.1:softAt(x,z),wl=waterLevel(z),damp_=Math.max(f*.85,wl>-1e8?sstep(.9,.1,groundAt(x,z)-wl):0,S[2]*.9*(1-.6*tn)),mud=damp_*(.45+.6*soft),e=(n,to,L)=>{S[n]+=(to-S[n])*(1-Math.exp(-m/L))};
        e(0,clamp((.55+.5*soft)*(1-damp_*.75)*(1-.5*tn),0,1),S[2]>.3?160:55); e(1,clamp(mud,0,.95),mud>S[1]?26:150); e(3,Math.max(f,o*.45),45); S[2]*=Math.exp(-dt*.16-m*.012); } }
    // the rim gets dirty after the tyre, with some delay and a little less; water rinses both
    const C=w.rim||(w.rim=[.15,0,0,0]),m2=w.con?Math.min(2,Math.abs(w.om)*w.r*dt+w.slip*dt*2):0,g=(n,to,up,dn)=>{C[n]+=(to-C[n])*(1-Math.exp(-m2/(to>C[n]?up:dn)))};
    g(0,S[0]*.88,20,w.wet>.03?2.5:90); g(1,S[1]*.88,12,w.wet>.03?2:130); C[2]=S[2]*.8; C[3]=S[3]; a.set(S,k*4); rimA.array.set(C,k*4); calA.array.set([C[0]*.42,C[1]*.55,C[2],C[3]],k*4); } soilA.needsUpdate=rimA.needsUpdate=calA.needsUpdate=true; }
function dirty(q){ tib.needsUpdate=true; if(!trk.full) tib.addUpdateRange(q*4*TS,4*TS); }
function taper(q){ for(const v of[2,3]) trk.b[(q*4+v)*TS+15]=0; dirty(q); } // the rut fades out where the wheel lifts off
/* body dirt: mud thrown up by the wheels, dust settling everywhere, water washing both away */
const bodyD={m:.10,d:.22,w:0,t:0,wet:0,g:.15,c:0};
/* wiper: starts by itself when the glass is dirty. The stroke there takes the dirt off but leaves streaks, the stroke back takes the streaks off */
const wipe={on:false,t:0,k:0};
function wipeStep(dt){ const B=bodyD,w=wipe,W=vis.wip; if(!w.on){ if(B.g*(1-B.c)*GV.dirt>.46&&B.wet<.3){w.on=true;w.t=w.k=0} }
  else if((w.t+=dt/.8)>=1){ w.t-=1; B.c=1; if(++w.k>1){w.on=false;w.t=w.k=0} }
  const back=w.k&1,q=w.on?.5-.5*Math.cos(Math.PI*w.t):0,a=lerp(W.park,Math.PI-W.park,back?1-q:q),f=W.fold*Math.abs(Math.cos(a)); W.arm.rotation.set(0,Math.atan(f),a); W.tip.position.x=W.reach(a)*Math.hypot(1,f);
  U.uWa.value.set(a,B.c,w.on?w.k+1:0,back?-1:1); U.uWg.value=Math.min(1,B.g*GV.dirt); }
function dirtStep(dt){ const B=bodyD,s=at(car.p.z),f=s.f,o=s.o,sp=Math.hypot(car.v.x,car.v.z); let roll=0,mud=0,wet=0,deep=0,slip=0;
  for(const w of car.wheels){ if(!w.con) continue; const S=w.soil; if(S) mud+=S[1]/NW; wet+=Math.min(1,w.wet*7)/NW; deep=Math.max(deep,w.wet); slip=Math.max(slip,Math.min(1,w.slip)); roll+=1/NW; }
  const L=sp*dt*roll*(1+slip); // metres driven, more when the wheels spin
  if(wet>.05&&sp>1){ B.w=Math.min(1,B.w+dt*(.20+sp*.055)*wet*(.7+deep)); B.wet=Math.min(1,B.wet+dt*2.5*wet); B.g*=Math.exp(-dt*1.6*wet*(.5+deep)); if(B.w>=1){B.m=0;B.d=0} }
  else{ const dirt=clamp(mud*1.05+.46*(1-f)*(1-s.sm*.35)*(1-s.tn*.6),0,1), k=(v,to,n)=>v+(to-v)*(1-Math.exp(-L/n));
    if(dirt>B.m) B.m=k(B.m,dirt,260); B.d=k(B.d,(1-s.tn*.5)*(1-.45*f)*(1-.5*o)*.95,B.wet>.3?600:330); B.t=k(B.t,Math.max(f,o*.5),160); B.w=B.m+B.d<.03?0:k(B.w,0,300); B.wet*=Math.exp(-dt*.12); const g=clamp(.72*(1-.35*f)*(1-.45*o)*(1-s.tn*.6)+mud*.35,0,1); if(g>B.g) B.g=k(B.g,g,300); if(!wipe.on) B.c*=Math.exp(-L/240); }
  wipeStep(dt);
  U.uDr.value.set(Math.min(1.1,B.m*GV.dirt),Math.min(1.1,B.d*GV.dirt),B.w,B.t); U.uDw.value=B.wet; }
/* ================= particles =================
   kinds: 0 dust, 1 pebble, 2 spray, 3 sand grains, 4 forest soil and grass, 5 sand carried by the wind.
   6 drops, 7 torn sheets of water, 8 twigs, chips and leaves, 9 lumps of mud (thrown in water.js).
   The 4x8 atlas is painted once: torn clouds, grain bursts, pebbles, clods and blades of grass. */
const atlas=(()=>{const T=128,c=document.createElement('canvas');c.width=T*4;c.height=T*8;const x=c.getContext('2d',{willReadFrequently:true}),r=rng(77);
  const cell=(i,j,fn)=>{x.save();x.beginPath();x.rect(i*T,j*T,T,T);x.clip();x.translate((i+.5)*T,(j+.5)*T);fn();x.restore()};
  for(let i=0;i<4;i++){
    cell(i,0,()=>{ for(let k=0;k<46;k++){const a=r()*6.28,q=Math.pow(r(),.7)*36,R=8+r()*17*(1-q/60),X=Math.cos(a)*q,Y=Math.sin(a)*q,l=150+r()*105|0,g=x.createRadialGradient(X,Y,0,X,Y,R);g.addColorStop(0,`rgba(${l},${l},${l},${.16+r()*.22})`);g.addColorStop(1,`rgba(${l},${l},${l},0)`);x.fillStyle=g;x.fillRect(X-R,Y-R,R*2,R*2)} });
    cell(i,1,()=>{ for(let k=0;k<230;k++){const a=r()*6.28,q=Math.pow(r(),.75)*58,l=105+r()*150|0,R=.45+Math.pow(r(),7)*2.6;x.fillStyle=`rgba(${l},${l},${l},${.55+.45*r()})`;x.beginPath();const X=Math.cos(a)*q,Y=Math.sin(a)*q,b=r()*3;for(let m=0;m<5;m++){const e=R*(.7+.6*r());x.lineTo(X+Math.cos(b+m*1.257)*e,Y+Math.sin(b+m*1.257)*e)}x.fill()} });
    cell(i,2,()=>{ const n=6+(r()*3|0),P=[];for(let k=0;k<n;k++){const a=k/n*6.283,q=38+r()*17;P.push([Math.cos(a)*q,Math.sin(a)*q*.85])} const cx=(r()-.5)*18,cy=(r()-.5)*18; P.forEach((p,k)=>{const q=P[(k+1)%n],l=105+150*clamp(.5-(p[1]+q[1])/150+(r()-.5)*.3,0,1)|0;x.fillStyle=x.strokeStyle=`rgb(${l},${l},${l})`;x.beginPath();x.moveTo(cx,cy);x.lineTo(...p);x.lineTo(...q);x.closePath();x.fill();x.stroke()}) });
    cell(i,3,()=>{ const grass=i>1; for(let k=0;k<(grass?9:26);k++){const a=r()*6.28,q=Math.pow(r(),.7)*46;x.save();x.translate(Math.cos(a)*q,Math.sin(a)*q);x.rotate(r()*6.28); if(grass&&k%3){const L=20+r()*26,w=1.8+r()*2,g=x.createLinearGradient(0,0,L,0);g.addColorStop(0,'#3c4a18');g.addColorStop(1,r()<.4?'#c0b25a':'#8fb345');x.fillStyle=g;x.beginPath();x.moveTo(0,-w);x.quadraticCurveTo(L*.5,-w-5,L,0);x.quadraticCurveTo(L*.5,w-5,0,w);x.fill()} else{const R=2+Math.pow(r(),2.5)*10,l=.7+r()*.9;x.fillStyle=`rgb(${92*l|0},${58*l|0},${34*l|0})`;x.beginPath();for(let m=0;m<7;m++){const b=m/7*6.283,e=R*(.65+.5*r());x.lineTo(Math.cos(b)*e,Math.sin(b)*e*.8)}x.closePath();x.fill()} x.restore()} });
    cell(i,4,()=>{ for(let k=0;k<44;k++){const a=r()*6.28,q=Math.pow(r(),.8)*54,R=.7+Math.pow(r(),3.5)*3.6,l=205+r()*50|0,X=Math.cos(a)*q,Y=Math.sin(a)*q; x.fillStyle=`rgba(${l},${l},${l},${.6+.4*r()})`;x.beginPath();x.ellipse(X,Y,R*(1+r()*1.6),R,r()*.8-.4,0,6.3);x.fill(); if(R>1.9){x.fillStyle='rgba(120,120,120,.55)';x.beginPath();x.ellipse(X+R*.15,Y+R*.2,R*.75,R*.5,0,0,6.3);x.fill()}} });
    cell(i,6,()=>{ const bark=l=>`rgb(${112*l|0},${80*l|0},${52*l|0})`, stick=(X,Y,a,L,w,d)=>{ const n=5;let px=X,py=Y; for(let m=0;m<n;m++){ a+=(r()-.5)*.35; const e=L/n,qx=px+Math.cos(a)*e,qy=py+Math.sin(a)*e; x.lineCap='round';x.lineWidth=w*(1-m/n*.6);x.strokeStyle=bark(.55);x.beginPath();x.moveTo(px,py+w*.18);x.lineTo(qx,qy+w*.18);x.stroke();x.lineWidth*=.55;x.strokeStyle=bark(1+r()*.5);x.beginPath();x.moveTo(px,py-w*.12);x.lineTo(qx,qy-w*.12);x.stroke(); if(d&&m>0&&r()<.8) stick(qx,qy,a+(r()<.5?-1:1)*(.5+r()*.5),L*(.25+r()*.2),w*.5,0); px=qx;py=qy } return[px,py]};
      const leaf=(X,Y,a,L)=>{x.save();x.translate(X,Y);x.rotate(a);const g=x.createLinearGradient(0,0,L,0),d=r()<.5;g.addColorStop(0,d?'#6b4a22':'#4d6424');g.addColorStop(1,d?'#a9743a':'#83a043');x.fillStyle=g;x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(L*.45,-L*.36,L,0);x.quadraticCurveTo(L*.45,L*.36,0,0);x.fill();x.strokeStyle='rgba(40,30,10,.6)';x.lineWidth=1;x.beginPath();x.moveTo(0,0);x.lineTo(L*.9,0);x.stroke();x.restore()};
      if(i==0) stick(-52,6,-.08,104,8,1); else if(i==1){ // split chips
        for(let k=0;k<5;k++){x.save();x.translate((r()-.5)*66,(k-2)*20);x.rotate((r()-.5)*2.4);const L=7+r()*r()*26,w=2+r()*4.5;x.fillStyle='#5a3d24';x.beginPath();x.moveTo(-L,-w*.4);x.lineTo(-L*.7,-w);x.lineTo(L*.6,-w*.8);x.lineTo(L,0);x.lineTo(L*.7,w*.3);x.lineTo(L*.8,w);x.lineTo(-L*.8,w*.8);x.closePath();x.fill();for(let m=0;m<4;m++){x.fillStyle=['#a9814f','#7d5a35','#916b40','#6b4b2c'][m];const e=L*(.3+.4*r());x.fillRect(-e,-w*.7+m*w*.34,e+L*.55*r(),w*.26)}x.restore()} }
      else if(i==2){ stick(-50,14,-.25,96,6,1); for(let k=0;k<7;k++) leaf(-22+k*10,8-k*4,(k&1?1:-1)*(.6+r()*.5)-.2,20+r()*10) } else for(let k=0;k<4;k++) leaf((r()-.5)*56,(r()-.5)*56,r()*6.28,26+r()*14); });
    cell(i,7,()=>{ const n=i<3?3+i*2:22; for(let k=0;k<n;k++){const a=r()*6.28,q=i<3?r()*22:Math.pow(r(),.7)*48,R=i<3?13+r()*17:2+Math.pow(r(),2)*9,X=Math.cos(a)*q,Y=Math.sin(a)*q; for(const[l,e]of[[95,1],[150,.8],[205,.42]]){x.fillStyle=`rgb(${l},${l},${l})`;x.beginPath();for(let m=0;m<9;m++){const b=m/9*6.283,E=R*e*(.8+.35*r());x.lineTo(X-R*(1-e)*.35+Math.cos(b)*E,Y-R*(1-e)*.45+Math.sin(b)*E*.85)}x.closePath();x.fill()}} }); }
  // tear the clouds with noise so their alpha is uneven, and keep a clean border around each cell
  const d=x.getImageData(0,0,T*4,T*8),a=d.data,N=NT.image.data; for(let y=0;y<T*8;y++)for(let X=0;X<T*4;X++){const o=(y*T*4+X)*4,u=X%T/T-.5,v=y%T/T-.5,q=Math.hypot(u,v)*2; if(y<T){const n=N[((X*2&255)+(y*2&255)*256)*4]*.6/255+N[((X*3+70&255)+(y*3+31&255)*256)*4+2]*.4/255; a[o+3]*=sstep(.24,.56,n+.24*(1-q))*sstep(.98,.62,q); a[o]=a[o+1]=a[o+2]=Math.max(a[o],140)} else if((y/T|0)==5){ // sheet of water: strands and holes, thinner towards the rim
      const s=(X/T|0)*61,N_=(p,q,c)=>N[((p+s&255)+(q&255)*256)*4+c]/255,w1=1-Math.abs(N_(X,y*2,0)*2-1)*2.2,w2=1-Math.abs(N_(X*3,y*4+40,2)*2-1)*2,w=clamp(w1*.62+w2*.38,0,1); a[o+3]=255*clamp((1.12-q*1.12)*(.28+1.15*w),0,1); a[o]=a[o+1]=a[o+2]=150+105*w }
    else a[o+3]*=sstep(1,.94,q)}
  const t=new THREE.DataTexture(new Uint8Array(a.buffer.slice(0)),T*4,T*8);t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();
/* colour of the ground at a point: the same recipe as the terrain shader, so dust, sand and grass match what lies under them */
const TXD=NT.image.data, tx=(u,v,c)=>{u=(u-Math.floor(u))*256-.5;v=(v-Math.floor(v))*256-.5;const i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,q=(a,b)=>TXD[((a&255)+(b&255)*256)*4+c];return lerp(lerp(q(i,j),q(i+1,j),f),lerp(q(i,j+1),q(i+1,j+1),f),g)/255};
const GC=[0,0,0,0]; // linear r, g, b and how much living green covers the spot
function groundInfo(x,z,y,steep=0){ const s=at(z),d=x-s.c,ad=Math.abs(d),f=s.f,wall=Math.max(0,ad-(d>0?s.l:s.r))/9,sm=s.sm,o=s.o,L=o>.3?lakeNear(z):null;
  const nA=tx(x*.011,z*.011,0),nB=tx(x*.09,z*.09,0),nC=.5, mx=(c,r,g,b,k)=>{c[0]+=(r-c[0])*k;c[1]+=(g-c[1])*k;c[2]+=(b-c[2])*k}, C=GC;
  let w=-sm*sstep(5.2,3.2,ad); if(L) w=o*clamp(.45+.75*sstep(1.6,.2,Math.abs(y-L.lvl-.25))*(1-.4*sstep(0,3,ad<4?3-ad*.7:0)),0,1); w+=2*f; const az=wall-f*Math.max(sstep(5.2,2.4,ad),.9*steep);
  const k=sstep(.3,.7,nA); C[0]=lerp(.56,.74,k);C[1]=lerp(.165,.285,k);C[2]=lerp(.075,.135,k); mx(C,.42,.13,.06,sstep(.52,.72,nB)*.45); const gr=sstep(.12,.7,az+nB*.5-.25); mx(C,.418,.1375,.066,gr);
  { const m=(c)=>tx(x*.0042,z*.0042,c)*.6+tx(x*.0105+.37,z*.0105+.37,1-c)*.4,u=sstep(.34,.66,m(0)),v=sstep(.36,.64,m(1)); C[0]*=lerp(lerp(1.20,.84,u),lerp(.98,1.16,u),v);C[1]*=lerp(lerp(1.04,.76,u),lerp(1.10,.84,u),v);C[2]*=lerp(lerp(.78,.84,u),lerp(1.16,.70,u),v); }
  const road=clamp(-w,0,1),gn=clamp(w,0,1),fst=clamp(w-1,0,1); { const q=.86+.28*nB; mx(C,.70*q,.33*q,.19*q,road*.8); }
  const gm=gn>.02?sstep(.90,1.12,gn*.66+nB*.75+nA*.35+nC*.12-.12):0; { const q=.75+.5*nA,h=nC*.8+nB*.3; mx(C,lerp(.065,.2,h)*q,lerp(.095,.2,h)*q,lerp(.022,.055,h)*q,gm); mx(C,.23,.10,.055,sstep(.8,1,gn)*(1-gm)*.5); } let green=gm*(1-fst);
  if(fst>0){ const pth=sstep(.25,.75,clamp(-az,0,1)+(nB-.5)*.7),e=sstep(.3,.7,nB)*.97+0,h=nB*.6+.225,l=sstep(.40,.55,nA*.45+nB*.55); const M=[lerp(.115,.030+.085*h,l),lerp(.078,.066+.109*h,l),lerp(.027,.012+.02*h,l)]; mx(M,lerp(.105,.235,e)*.97,lerp(.052,.125,e)*.97,lerp(.028,.066,e)*.97,pth); mx(C,M[0],M[1],M[2],fst); green=Math.max(green,fst*(1-pth)*(.35+.65*l)); }
  C[3]=green*(1-sstep(.10,.40,wall)*(1-fst)); return C; }
const DN=mobile?900:1700,du={p:new Float32Array(DN*3),v:new Float32Array(DN*3),q:new Float32Array(DN*4),r:new Float32Array(DN*4),k:new Float32Array(DN*3),by:new Float32Array(DN),free:new Uint8Array(DN),rv:new Float32Array(DN),g:new Float32Array(DN),wt:new Uint8Array(DN),gl:new Uint8Array(DN),i:0,life:new Float32Array(DN),max:new Float32Array(DN)};
// quads turned to the camera, one instance each (points have a size limit on phones and vanish when their centre leaves the view)
const dg=new THREE.InstancedBufferGeometry();dg.setAttribute('position',FB([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));dg.setIndex([0,1,2,0,2,3]);dg.instanceCount=DN; for(const[n,a,c]of[['at',du.p,3],['q',du.q,4],['r',du.r,4],['kc',du.k,3],['ve',du.v,3]])dg.setAttribute(n,new THREE.InstancedBufferAttribute(a,c).setUsage(THREE.DynamicDrawUsage));
/* Heights around the camera in a wrapping texture, rows and columns are filled in as it moves. Clouds read it to fade out softly
   where they touch sand, stones or the foot of a cliff. */
const HMN=mobile?96:128, HMC=.75, hF=new Float32Array(HMN*HMN), hG=new Float32Array(HMN*HMN), hD=new Uint16Array(HMN*HMN), hT=new THREE.DataTexture(hD,HMN,HMN,THREE.RedFormat,THREE.HalfFloatType); hT.wrapS=hT.wrapT=THREE.RepeatWrapping;hT.minFilter=hT.magFilter=THREE.LinearFilter;hT.needsUpdate=true;
const hm={x:1e9,z:1e9,o:V(1e9),u:new THREE.Vector4()}; U.uHT={value:hT}; U.uHO={value:hm.u};
function hCell(i,j){ const x=i*HMC,z=j*HMC,s=at(z),d=x-s.c,over=Math.abs(d)-(d>0?s.l:s.r)-s.tw; let y=groundAt(x,z)+Math.max(0,over)*4; const C=chunks.get(Math.floor(z/CH)); if(C?.solid) for(const o of C.solid){const a=x-o.x,b=z-o.z,q=(a*a+b*b)/(o.r*o.r); if(q<1) y=Math.max(y,o.y+o.h*(.25+Math.sqrt(1-q)))}
  const k=((j%HMN+HMN)%HMN)*HMN+(i%HMN+HMN)%HMN; hG[k]=y; y=Math.max(y,waterLevel(z)); hD[k]=THREE.DataUtils.toHalfFloat(clamp((hF[k]=y)-hm.o.y,-900,900)); }
// ground with boulders, from the table when the point is inside it
function groundNear(x,z){ const u=x/HMC,v=z/HMC,i=Math.floor(u),j=Math.floor(v),H=HMN/2-1; if(Math.abs(i-hm.x)>=H||Math.abs(j-hm.z)>=H) return groundAt(x,z); const w=k=>((k%HMN)+HMN)%HMN,a=w(i),b=w(i+1),c=w(j)*HMN,d=w(j+1)*HMN; return lerp(lerp(hG[c+a],hG[c+b],u-i),lerp(hG[d+a],hG[d+b],u-i),v-j); }
function heightStep(){ const cx=Math.round(cam.position.x/HMC),cz=Math.round(cam.position.z/HMC),H=HMN/2; let ch=false; if(hm.o.y!=org.y){ hm.o.y=org.y; for(let k=0;k<hD.length;k++) hD[k]=THREE.DataUtils.toHalfFloat(clamp(hF[k]-org.y,-900,900)); ch=true } hm.o.copy(org); if(Math.abs(cx-hm.x)>H||Math.abs(cz-hm.z)>H){ hm.x=cx;hm.z=cz-HMN; } // a jump along the road fills it anew
  const A=hm.x-H,row=j=>{for(let i=0;i<HMN;i++)hCell(hm.x-H+i,j)};
  while(hm.z<cz){hm.z++;row(hm.z+H-1);ch=true} while(hm.z>cz){hm.z--;row(hm.z-H);ch=true}
  while(hm.x<cx){hm.x++;for(let j=0;j<HMN;j++)hCell(hm.x+H-1,hm.z-H+j);ch=true} while(hm.x>cx){hm.x--;for(let j=0;j<HMN;j++)hCell(hm.x-H,hm.z-H+j);ch=true}
  const L=HMN*HMC; hm.u.set(org.x/L-Math.floor(org.x/L)+.5/HMN,org.z/L-Math.floor(org.z/L)+.5/HMN,1/L,L*.46); if(ch) hT.needsUpdate=true; }
const windV=V(-3,0,-8); U.uWv={value:windV}; U.uAt={value:atlas};
// q: size, opacity, own random number, kind; r: spin angle, atlas cell, age 0..1
const dustMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,uOg:{value:org},uH:{value:800},uNr:{value:new THREE.Vector2(1.8,5)}},
  vertexShader:`${giVert}attribute vec4 q,r;attribute vec3 kc,at,ve;varying vec2 pc;varying vec3 vw,vC;varying float vS,vR;uniform float uH,uT;uniform vec3 uTp,uHd,uWv;varying vec4 v,vr;varying vec3 vk;varying vec2 cs,ca;varying vec3 w;varying float tl;varying vec3 vV;void main(){v=q;vr=r;vk=kc;giAt((modelMatrix*vec4(at,1.)).xyz);vec4 m=modelViewMatrix*vec4(at,1.);{vec3 l=uTp-m.xyz;float d=length(l);tl=smoothstep(-.2,.6,dot(l/d,uHd))/(1.+d*d*.18);}w=m.xyz*mat3(viewMatrix);gl_Position=projectionMatrix*m;
    cs=vec2(cos(r.x),sin(r.x)); float a=0.; bool wd=abs(q.w-5.)<.5; if(wd){vec4 e=projectionMatrix*(m+viewMatrix*vec4(uWv*.05,0.));vec2 d=(e.xy/e.w-gl_Position.xy/gl_Position.w)*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.);a=clamp(atan(d.y,abs(d.x)+1e-4)*sign(d.x)*-1.,-.22,.22)+(q.z-.5)*.10;} ca=vec2(cos(a),sin(a));
    float br=1.+(q.w<.5||wd?.09:0.)*sin(uT*(1.3+2.9*q.z)+q.z*47.);
    vS=q.x*br;pc=vec2(position.x,-position.y)*.5+.5; vec2 k=position.xy*.5*vS; vR=1.; float dn=0.; if(abs(q.w-6.5)<1.){ // water is drawn out along its flight
      vec3 e=mat3(viewMatrix)*ve;float l=length(e.xy),s=1.+min(l*(q.w<6.5?.10:.055),1.1);vec2 d=l>.01?e.xy/l:vec2(1.,0.);k=d*k.x*s+vec2(-d.y,d.x)*k.y/sqrt(s);}
    if(q.w<.5||wd){ // square clouds, but their centre sinks under the ground as they grow, so only a low top rolls over it; seen from above it stays in place
      float up=abs(normalize(cameraPosition-(modelMatrix*vec4(at,1.)).xyz).y); dn=max(0.,(q.w<.5?.35*vS-.62-.055*vS:.27*vS-.95))*(1.-up*up); m.xyz-=dn*viewMatrix[1].xyz; } vV=m.xyz+vec3(k,0.);gl_Position=projectionMatrix*vec4(vV,1.); vw=at-vec3(0.,dn,0.)+vec3(k,0.)*mat3(viewMatrix); vC=cameraPosition-(modelMatrix*vec4(at,1.)).xyz;if(q.y<=.002||length(vC)<vS*.10)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:`uniform sampler2D uN,uAt;uniform vec2 uNr;uniform float uCar,uCamb,uHi,uT,uFd;uniform vec3 uSC,uAC,uHm,uGiC;uniform float uTk;varying vec4 vG1;varying vec3 vG2;varying vec4 v,vr;varying vec3 vk;varying vec2 cs,ca,pc;varying vec3 w,vw,vC;varying float tl,vS,vR;varying vec3 vV;uniform vec3 uHp,uHd,uHx;uniform sampler2D uHT;uniform vec4 uHO;uniform vec3 uKp,uKs,uOg;${cabCut}${hazeFn}
  float soft(float h){ if(length(vC.xz)>uHO.w)return 1.; float g=texture2D(uHT,vw.xz*uHO.z+uHO.xy).r; return smoothstep(0.,h,vw.y-g); }
  // light a cloud scatters inside the headlight cone: strong near the car, soft at the rim, brighter when looking into the lamps
  float inBeam(float s){ vec3 L=vV-uHp-uHx*s;float d=length(L);L/=d;float c=dot(L,normalize(uHd+normalize(uHx)*s*.15));return uHi*(smoothstep(.92,.985,c)*.85+.05*smoothstep(.45,.85,c))/(1.+d*d*.010)*smoothstep(.0,1.5,d)*(.75+.9*pow(max(dot(L,-normalize(vV)),0.),3.)); }
  void main(){
   vec2 c=pc-.5,o=vec2(c.x*ca.x+c.y*ca.y,-c.x*ca.y+c.y*ca.x); float kd=v.w; bool wd=abs(kd-5.)<.5; if(dot(o,o)>.24)discard; vec2 p=vec2(o.x*cs.x+o.y*cs.y,-o.x*cs.y+o.y*cs.x);
   if(abs(kd-8.)<.5)p.x/=.35+.65*abs(cos(vr.x*1.3+v.z*9.)); // tumbling twigs
   if(max(abs(p.x),abs(p.y))>.495)discard; if(kd<.5||wd){ vec2 e=vec2(texture2D(uN,p*.22+vec2(v.z*3.7,vr.z*.32+v.z)).r,texture2D(uN,p*.22+vec2(vr.z*.28+v.z*5.3,v.z*2.1)).g)-.5; float sw=length(p)*5.; p+=vec2(e.y,-e.x)*.42*smoothstep(2.4,.6,sw); }
   float cl=floor(vr.y+.5); // interpolation can leave 19.999 instead of 20
   vec4 t=texture2D(uAt,(p+.5+vec2(mod(cl,4.),floor(cl*.25+.01)))*vec2(.25,.125));
   float hb=uHi>.02?inBeam(1.)+inBeam(-1.):0.;
   float sv=vr.w; // sunlight where this particle was raised; the sum below equals what the flat ground there receives, so dust is never darker than its sand
   // skylight + bounced light exactly as the ground shader adds them, and a share of the sun scattered into the shade under open sky
   vec3 gl=uHm*mix(.22,.72,vG1.a)+mix(vG1.rgb,vec3(dot(vG1.rgb,vec3(.33))),.16)*max(.6,1.+2.*vG2.y)*uGiC; sv+=.07*(1.-sv)*vG1.a;
   vec3 lt=max(gl*1.2,uAC*uCamb*1.05)+uSC*sv*1.12*(.12+.88*abs(uSd.y))*(1.-c.y*.40)+vec3(.05,.045,.035)*uHi*.12+vec3(1.,.92,.76)*hb*1.55+vec3(1.,.03,.01)*uTk*tl*.42; float s=pow(max(dot(normalize(w),uSd),0.),4.),L=length(w),a=t.a*v.y; vec3 k;
   if(kd<.5||wd){ // cloud: two layers of lumps slide over each other; with age thin places open first, so it dissolves instead of just fading
     vec2 b0=mix(p,(p-o)+o*vec2(vR,1.),step(1.01,vR)); float n1=texture2D(uN,b0*.34+vec2(v.z*7.3,v.z*3.1+vr.z*.16)).r,n2=texture2D(uN,b0*.85+vec2(v.z*5.1-vr.z*.13,v.z*9.7-vr.z*.22)).r,b=n1*.62+n2*.38,er=vr.z*vr.z*(1.6-.6*vr.z);
     float d=t.a*(.10+1.75*b)*(kd<.5?1.12:1.); a=smoothstep(er*.62,er*.62+(wd?.50:.55),d*1.25)*v.y*(wd?.46:1.)*soft(clamp(vS*.17,.15,wd?.55:.5))*smoothstep(wd?.18:.10,wd?.80:.42,length(vC)/vS)*smoothstep(.4,2.4,L);
     float lm=t.r*.5+smoothstep(.34,.68,b)*.62; k=vk*lt*(.84+.30*lm)+uSC*vk*s*sv*lm*.35; if(wd){a*=smoothstep(.24,.05,dot(o,o))*(1.+min(hb*.55,.9));if(vr.y>3.5)a=t.a*v.y*1.1*smoothstep(1.,5.,L)*smoothstep(.36,.60,n1)*soft(.45);} }
   else if(kd<1.5){ a*=smoothstep(.5,1.6,L); k=vk*lt*(.75+.5*t.r); }
   else if(kd<2.5){ a*=1.25*smoothstep(.4,2.2,L)*soft(.35); k=vec3(.95,.98,1.)*(lt*.95+uSC*s*.3*sv)*(.7+.3*t.r); }
   else if(kd<3.5){ a*=smoothstep(.5,1.8,L); k=vk*lt*(.75+.5*t.r); }
   else if(kd<7.5&&kd>5.5){ // water: strands lit through from behind, a sheet tears into holes with age
     float er=vr.z*vr.z; float q0=kd<6.5?t.a*.85:smoothstep(.10+er*.8,.62+er*.7,t.a); a=q0*v.y*(kd<6.5?1.:.50)*smoothstep(uNr.x,uNr.y,L)*soft(.12); vec3 wc=mix(vec3(.60,.68,.68),vk*1.6,.42);
     k=wc*(lt*(.42+.62*t.r*t.r)+uSC*sv*(s*.9+.16*smoothstep(.80,1.,t.r))); }
   else if(kd>8.5){ a*=smoothstep(.5,1.6,L); k=vk*lt*(.30+.62*t.r*t.r); }
   else if(kd>7.5){ a*=smoothstep(.5,1.6,L); k=pow(t.rgb,vec3(2.2))*1.25*lt; }
   else { a*=smoothstep(.5,1.8,L); k=mix(pow(t.rgb,vec3(2.2))*2.2,vk*(.7+.5*t.r),.45)*lt; }
   { float q=L*uFd; k=mix(k,hazeCol(w/L),1.-exp(-q*q)); }
   a*=smoothstep(-.03,.05,cabD(vw+uOg)); // clouds and drops end at the cabin
   gl_FragColor=vec4(k,a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
const dust=new THREE.Mesh(dg,dustMat);dust.frustumCulled=false;dust.renderOrder=8;scene.add(dust);
const ROWT=[0,8,0,4,12,0,16,20,24,28], alpha=new Float32Array(DN), PC=[.7,.3,.15]; let acc=0,windA=0;
// fine powder is lighter and a little paler than the ground it comes from
const dustTone=(x,z,y)=>{const F=at(z).f,c=groundInfo(x,z,y),g=c[3]*.75,q=[.30,.165,.09];for(let i=0;i<3;i++)c[i]=lerp(c[i],q[i],g);const m=(c[0]+c[1]+c[2])/3;for(let i=0;i<3;i++)PC[i]=(lerp(c[i],m,.06)*1.12+.008)*(1-.38*F);return c[3]};
// how much sun reaches a cloud at a point (0 in shade); measured where the dust is, not where the car is
let puffLit=1; // the sunlit interval of a spot never changes, so it is measured once per 2 m cell, exactly as the ground does it
const litC=new Map(); function litAt(x,y,z){ const i=Math.round(x/2),j=Math.round(z/2),k=i*100003+j; let e=litC.get(k); if(!e){ bakeSun(i*2,groundAt(i*2,j*2)+.4,j*2,D7,1.6); if(litC.size>4000) litC.clear(); litC.set(k,e=[BE[0],BE[1]]); } const t=U.uTh.value; return sstep(e[0]-.035,e[0]+.035,t)*(1-sstep(e[1]-.035,e[1]+.035,t)); }
function puff(x,y,z,vx,vy,vz,size,al,life,kind=0){const i=du.i,r=Math.random;du.i=(i+1)%DN;du.p.set([x-org.x,y-org.y,z-org.z],i*3);du.v.set([vx,vy,vz],i*3);du.q.set([size,0,r(),kind],i*4);du.life[i]=du.max[i]=life;alpha[i]=al;du.by[i]=y-org.y-.1;du.free[i]=0;du.gl[i]=0;
  const v=.86+.28*r(); du.k.set([PC[0]*v,PC[1]*v,PC[2]*v],i*3); du.g[i]=.55+r()*r()*1.3+r()*.35;
  du.r.set([r()*6.283,ROWT[kind]+(kind==8?(r()<.36?1:r()<.5?0:r()<.5?2:3):r()*4|0),0,puffLit],i*4); du.rv[i]=(r()<.5?-1:1)*(kind==0||kind==2?.12+Math.pow(r(),1.7)*3.0:kind==5?.10+r()*r()*1.5:3+r()*9); du.wt[i]=0; return i}
/* wind: separate waves of sand with calm between them. Each has its own length, speed and density, thick and thin along the way */
const gw={on:false,t:3,z:0,L:0,v:0,k:0,s:0,dir:1,age:0};
function windStep(dt,sp){ const r=Math.random, g=gw; if(!(GV.wind>.02)){g.on=false;return}
  if(!g.on){ if((g.t-=dt)>0) return; const dir=fw.z>-.2?1:-1,s=at(car.p.z+dir*50),open=(1-s.f)*(1-Math.min(1,s.o*2))*(1-s.tn); if(open<.4){g.t=.6;return}
    g.on=true;g.age=0;g.dir=dir;g.L=26+Math.pow(r(),1.4)*(100+70*s.pl);g.v=4.5+r()*8;g.k=.55+.5*r();g.s=r()*100;g.z=car.p.z+dir*(38+sp*1.2); const pl=s.pl; windV.set((r()<.5?-1:1)*(1.2+8*pl)*(.7+.6*r()),0,-dir*g.v*lerp(1,.6,pl)); }
  g.age+=dt; g.z+=windV.z*dt; const cz=cam.position.z,h=(g.z-cz)*g.dir,t=h+g.L; if(t<-4||h>170||g.age>28){ g.on=false; g.t=(2.5+r()*r()*12)/Math.max(.35,GV.wind); return }
  const a=Math.max(h,-2),b=Math.min(t,56+sp*2); if(b<=a) return; windA+=dt*(b-a)*(mobile?3.6:7.5)*Math.min(2,GV.wind);
  while(windA>1){ windA--; const d=a+(b-a)*r(),u=(d-h)/g.L,den=Math.pow(Math.sin(Math.PI*clamp(u,0,1)),.6)*clamp(.42+1.15*n2(u*g.L/11+g.s,g.s),.04,1); if(r()>den) continue;
    const z=cz+g.dir*d,s={...at(z)},op=(1-s.f)*(1-Math.min(1,s.o*2))*(1-s.tn); if(r()>op) continue; const half=Math.min(15,(s.l+s.r)/2),x=s.c+(r()*2-1)*half-windV.x*.8,y=groundAt(x,z),big=r(); dustTone(x,z,y); for(let i=0;i<3;i++) PC[i]=PC[i]*1.04+.008; puffLit=litAt(x,y+1.2,z); const id=puff(x,y+.1+big*.2,z,windV.x*(.75+r()*.5),0,windV.z*(.75+r()*.5),2.8+big*4.2,Math.min(1.7,(1.5+.8*r())*g.k*(.6+.7*den)),2.4+r()*2.4,5); if(r()<.36){du.r[id*4+1]=4+(r()*4|0);du.q[id*4]=2.0+big*2.6} } }
/* a hard landing in soft sand: a burst of sand and a crater that stays */
function slam(q){ const x=car.p.x,z=car.p.z,s={...at(z)},y=groundAt(x,z),wl=waterLevel(z),r=Math.random,K=Math.min(2,GV.dust)*(mobile?.6:1); if(wl>-1e8&&y<wl-.05){ const e=Math.min(1.5,q*.8+Math.hypot(car.v.x,car.v.z)/30); car.plunge=e; groundInfo(x,z,wl); for(let i=0;i<3;i++)PC[i]=GC[i]; puffLit=litAt(x,wl+.3,z); splashRing(x,wl+.05,z,spec.half[1]*.75,e,.45); return } const so=softAt(x,z)*(1-s.f*.6)*(1-s.tn); dustTone(x,z,y); const e=Math.min(1.5,q)*(.35+.65*so), R=Math.max(1.5,spec.half[1]*.75);
  for(let i=0,n=(16+34*e)*K;i<n;i++){const a=i*2.39996+r()*.4,v=(3+r()*5.5)*(.6+e*.5),c=Math.cos(a),d=Math.sin(a); puff(x+c*R*.8,y+.25,z+d*R*.8,car.v.x*.35+c*v*1.25,.4+r()*1.0*e,car.v.z*.35+d*v*1.25,.8+r()*1.3,.95,1.9+r()*2.4); }
  for(let i=0,n=(12+34*e)*K*(1-s.f*.5);i<n;i++){const a=r()*6.283,v=2+r()*4.5,c=Math.cos(a),d=Math.sin(a); puff(x+c*R*.7,y+.2,z+d*R*.7,car.v.x*.45+c*v,2.4+r()*4.6*e,car.v.z*.45+d*v,.5+r()*.8,1,.9+r()*.8,s.f>.5&&r()<.7?4:3); }
  bodyD.d=Math.min(1,bodyD.d+.18*e); bodyD.g=Math.min(1,bodyD.g+.22*e);
  if(so>.30&&s.f<.3&&s.o<.3) crater(x,z,(1.75+.5*q)*spec.half[1]/2.3,clamp(.44*q*so,.10,.46)); }
function crater(x,z,r,D){ let i=craters.length; if(i>3){ i=0; for(let k=1;k<4;k++) if(Math.abs(craters[k].z-cam.position.z)>Math.abs(craters[i].z-cam.position.z)) i=k; const o=craters[i]; craters[i]={x,z,r,d:0,D,t:0}; reform(o) } else craters.push({x,z,r,d:0,D,t:0}); }
function reform(o){ // move the built floor vertices around a crater to the current ground height
  for(let k=Math.floor((o.z-o.r*1.8)/CH);k<=Math.floor((o.z+o.r*1.8)/CH);k++){ const c=chunks.get(k); if(!c) continue; const P=c.grp.children[0].geometry.attributes.position,p=P.array,W=FC+1,gx=c.grp.position.x,gy=c.grp.position.y,z0=k*CH,j0=Math.max(0,Math.ceil(o.z-z0-o.r*1.8)),j1=Math.min(ROWS,Math.floor(o.z-z0+o.r*1.8)); if(j1<j0) continue;
    for(let j=j0;j<=j1;j++)for(let i=0;i<W;i++){const q=(j*W+i)*3,X=p[q]+gx; if(Math.abs(X-o.x)<o.r*1.8) p[q+1]=groundAt(X,z0+j)-gy}
    P.addUpdateRange(j0*W*3,(j1-j0+1)*W*3); P.needsUpdate=true; } }
function craterStep(dt){ craters.forEach((c,i)=>{ if(c.t<1){ c.t=Math.min(1,c.t+dt/.22); c.d=c.D*sstep(0,1,c.t); reform(c) } U.uCr.value[i].set(c.x,c.z,c.r,c.d) }); }
function dustStep(dt){ const r=Math.random, K=Math.min(2,GV.dust)*(mobile?.75:1);
  puffLit=litAt(car.p.x-fw.x*2.5,car.p.y+.5,car.p.z-fw.z*2.5);
  if(car.landed>.5&&!demo) slam(car.landed); craterStep(dt);
  acc+=dt*60; const emit=acc>=1; if(emit) acc%=1; const sp=Math.hypot(car.v.x,car.v.z);
  for(const w of car.wheels){ // the moment a wheel hits the water
    if(w.wet>.04){ if((w.dry??9)>.22){ const E=clamp((sp+1.6*Math.max(0,-car.v.y))/15,0,1.5),x=car.p.x+lf.x*w.x+fw.x*w.z,Z=car.p.z+lf.z*w.x+fw.z*w.z,wl=waterLevel(Z); if(E>.05) w.plop=E; if(E>.2&&wl>-1e8){ bowHit(E*(w.front||car.v.dot(fw)<0?1:.6)); groundInfo(x,Z,wl); for(let i=0;i<3;i++)PC[i]=GC[i]; puffLit=litAt(x,wl+.3,Z); splashRing(x,wl+.04,Z,w.r*.7,E*(w.front?1:.6)); } } w.dry=0 } else w.dry=(w.dry??9)+dt; }
  bowStep(dt,emit);
  if(emit) for(let k=0;k<NW;k++){const w=car.wheels[k]; if(w.wet>.03){ wheelWater(w,dt,sp); w.fresh=0; continue } w.jet=0; if(!w.con) continue; const X=w.cp.x,Y=w.cp.y,Z=w.cp.z, s0=at(Z), f=s0.f, o=s0.o, back=w.slip*3+Math.min(3,sp*.12), sg=Math.sign(car.v.dot(fw)||1);
    const gr=dustTone(X,Z,Y),lk=locked(w,sp),lx=lk?car.v.x/sp*w.r*.95:0,lz=lk?car.v.z/sp*w.r*.95:0;
    const s=(1-.55*gr)*(clamp(sp/24,0,1)*.60+clamp(w.slip,0,2)*.50)*(1-.60*f)*(1-.6*(S_wet(w)));
    if(w.fresh>.5&&sp>4){ for(let j=0;j<5*K;j++) puff(X+r()-.5,Y+.2,Z+r()-.5,car.v.x*.5+(r()-.5)*6,.4+r()*.8,car.v.z*.5+(r()-.5)*5,.9+r()*.5,.85*(1-.4*f),1.8+r()*1.4); for(let j=0;j<3*K;j++) puff(X,Y+.15,Z,car.v.x*.5+(r()-.5)*4,2+r()*2.5,car.v.z*.5+(r()-.5)*4,.7,1,.8,r()<f?4:3); }
    w.dust=[PC[0],PC[1],PC[2],f,o*Math.min(1,gr)]; w.load=Math.min(1,(w.load||0)+dt*60*(.012+sp*.004)*(w.rock?.4:1));
    w.fresh=0; for(let n=s*(k<2?.45:1.15)*K;n>0&&r()<n;n--) puff(X+(r()-.5)*.3+lx,Y+.2,Z+lz,(lk?car.v.x*(.8+.3*r()):car.v.x*.28-fw.x*w.slip*2)+(r()-.5)*1.8,.25+r()*.55+w.slip*.25,(lk?car.v.z*(.8+.3*r()):car.v.z*.28-fw.z*w.slip*2)+(r()-.5)*1.8,.45+r()*r()*.95,.66+.34*Math.min(1,s),1.6+r()*r()*3.0);
    wheelDirt(w,k,sp,sg,K,gr);
    // grains and clods leave the tread backwards and fall
    if(!w.rock&&r()<(clamp((sp-3)/20,0,1)*.30+w.slip*.42)*(k<2?.6:1)*K) puff(X+(r()-.5)*.25+lx,Y+.12,Z+lz,(lk?car.v.x*(.9+.3*r()):car.v.x*.55-fw.x*sg*back)+(r()-.5)*1.6,1.1+r()*2.2+w.slip*.9,(lk?car.v.z*(.9+.3*r()):car.v.z*.55-fw.z*sg*back)+(r()-.5)*1.6,.32+r()*.38,.95,.55+r()*.45,r()<Math.max(f*.85,o*Math.min(.5,gr))?4:3);
    if(r()<w.slip*.22+(w.rock?.12:0)) puff(X+lx,Y+.1,Z+lz,(lk?car.v.x*(.8+.4*r()):car.v.x*.4-fw.x*sg*w.slip*3)+(r()-.5)*3,2+r()*3.5,(lk?car.v.z*(.8+.4*r()):car.v.z*.4-fw.z*sg*w.slip*3)+(r()-.5)*3,.035+r()*r()*.075,1,.9,1); }
  if(emit){const H=fallsNear(car.p.z),h=H[r()*H.length|0]; if(h&&Math.abs(h.z-car.p.z)<90) puff(h.x-h.sd*r()*1.6,h.y+.2,h.z+(r()-.5)*h.w,-h.sd*(.4+r()*1.4),(1+r()*1.8)*h.pw,(r()-.5)*1.6,(1.2+r()*1.4)*(.5+h.pw*.5),.20+.06*h.pw,1.5+r(),2)}
  if(emit) for(const w of car.wheels) airDirt(w,K);
  windStep(dt,sp);
  for(const w of car.wheels){ if(!w.con) w.off=(w.off||0)+dt; else{ if(w.off>.22) w.fresh=1; w.off=0 } }
  const P=du.p,W=du.v,Q=du.q; du.f=(du.f||0)+1;
  for(let i=0;i<DN;i++){ if(du.life[i]<=0) continue; du.life[i]-=dt; const q=i*4,p=i*3,t=clamp(du.life[i]/du.max[i],0,1),kd=Q[q+3],e=1-t,ag=du.max[i]-du.life[i]; du.r[q+2]=e; if((kd==0||kd==5)&&(i+du.f)%15==0) du.r[q+3]+=(litAt(P[p]+org.x,P[p+1]+org.y+.4,P[p+2]+org.z)-du.r[q+3])*.7;
    if(kd>5.5){ const wa=kd<7.5; W[p+1]-=9.8*dt; const k=1-dt*(kd==7?1.0:kd==6?.55:.35); W[p]*=k;W[p+2]*=k; if(wa) Q[q]+=dt*(kd==7?1.9+.6*Q[q]:.9);
      Q[q+1]=alpha[i]*Math.min(1,ag*(wa?16:30))*(wa?Math.min(1,t*2.6):Math.min(1,t*5));
      if((i+du.f)%4==0||ag<dt*1.5){ const Z=P[p+2]+org.z,g=groundAt(P[p]+org.x,Z),l=waterLevel(Z); du.wt[i]=l>g+.02?1:0; du.by[i]=Math.max(g,l)-org.y; }
      if(P[p+1]<du.by[i]+(wa?0:.03)&&W[p+1]<0){ if(wa||(kd==9&&du.wt[i])){ if(du.wt[i]&&ag>.12&&(i&1)) stamp(P[p]+org.x,P[p+2]+org.z,.34+Q[q]*.12,-.016-.02*Math.min(1,Q[q]),kd==7?.16:.09); du.life[i]=Math.min(du.life[i],wa?.10:.02); W[p]*=.3;W[p+2]*=.3;W[p+1]=wa?.3:0; du.max[i]=Math.max(du.life[i]*2.6,.05); } else { P[p+1]=du.by[i]+.03; W[p+1]=W[p+1]<-3?-W[p+1]*.22:0; W[p]*=.5;W[p+2]*=.5;du.rv[i]*=.4; } } }
    else if(kd==1){ Q[q+1]=Math.min(1,ag*30); W[p+1]-=9.8*dt; }
    else if(kd==3||kd==4){ Q[q+1]=alpha[i]*Math.min(1,t*2.2)*sstep(0,.09,ag); W[p+1]-=8.5*dt; const k=1-dt*1.1; W[p]*=k;W[p+2]*=k; Q[q]+=dt*(kd==3?.9:.45); }
    else if(kd==5){ Q[q+1]=alpha[i]*sstep(0,.7,ag)*Math.pow(t,.55); Q[q]+=dt*(.25+.65*du.g[i]); if((i+du.f)%6==0) du.by[i]=groundAt(P[p]+org.x,P[p+2]+org.z)-org.y; P[p+1]+=(du.by[i]+.10+Math.min(.42,Q[q]*.07)-P[p+1])*Math.min(1,dt*4); W[p]+=Math.sin(clock*1.7+i)*dt*2; }
    else{ // clouds: burst and slow down, then sink, spread and thin out all at once until nothing is left
      const wt=kd==2, k=Math.max(0,1-dt*(wt?1.5:2.1)); Q[q+1]=wt?alpha[i]*Math.pow(t,1.25)*sstep(0,.14,ag):alpha[i]*sstep(0,.24,ag)*Math.pow(t,1.3); Q[q]+=dt*(wt?1.5*(.4+t):du.g[i]*(Q[q]<20?3.3+1.8*e:.6)); W[p]*=k;W[p+1]*=k;W[p+2]*=k; W[p+1]-=dt*(wt?6:1.5*sstep(.10,.55,e)); W[p]+=dt*(windV.x*.06+Math.sin(P[p+1]*2.3+i+clock*2.1)*1.1*t); W[p+2]+=dt*(windV.z*.03+Math.cos(P[p]*1.7+i*2+clock*1.8)*1.1*t);
      if(!wt&&!du.free[i]){ if((i+du.f)%6==0) du.by[i]=groundAt(P[p]+org.x,P[p+2]+org.z)-org.y; // hugs the ground at its own small height and rolls over it
        const lo=du.by[i]+(1.0+.12*Q[q])*(.17+.20*Q[q+2])+.07*Math.sin(clock*(1.5+Q[q+2])+i), dy=lo-P[p+1]; P[p+1]+=dy*Math.min(1,dt*(dy>0?5:2.2)); } }
    if(du.life[i]<=0) Q[q+1]=0;
    du.r[q]+=du.rv[i]*dt; if(kd==0||kd==2) du.rv[i]*=1-dt*.45;
    P[p]+=W[p]*dt;P[p+1]+=W[p+1]*dt;P[p+2]+=W[p+2]*dt; if(kd>5.5||kd==2) panels(i,dt); }
  for(const a of['at','q','r','kc','ve']) dg.attributes[a].needsUpdate=true; }
/* a spinning wheel off the ground throws off what the tread still holds: dust, grains, a few stones, drops when wet. The supply runs out */
function airDirt(w,K){ const v=w.om*w.r,A=clamp((Math.abs(v)-2)/16,0,1),L=w.load||0,wt=S_wet(w); if(w.con||(w.off||0)<.04||A<=0||(L<.04&&wt<.1)) return; const r=Math.random; hub.copy(car.p).addScaledVector(lf,w.x).addScaledVector(up,w.s).addScaledVector(fw,w.z); if(hub.y-groundNear(hub.x,hub.z)<w.r*.8) return;
  const one=(kind,size,al,life,q)=>{ const a=r()*6.283,c=Math.cos(a),s=Math.sin(a),e=v*q,o=(r()-.5)*.34,g=w.r*.96; return puff(hub.x+(up.x*c+fw.x*s)*g+lf.x*o,hub.y+(up.y*c+fw.y*s)*g+lf.y*o,hub.z+(up.z*c+fw.z*s)*g+lf.z*o,car.v.x*.86+(fw.x*c-up.x*s)*e+(r()-.5)*.8,car.v.y*.7+(fw.y*c-up.y*s)*e+(r()-.5)*.8,car.v.z*.86+(fw.z*c-up.z*s)*e+(r()-.5)*.8,size,al,life,kind) };
  const D=w.dust; puffLit=litAt(hub.x,hub.y,hub.z);
  if(D&&L>.04){ for(let i=0;i<3;i++)PC[i]=D[i]; const Q=A*L*(1-.7*wt); for(let n=Q*1.1*K;n>0&&r()<n;n--) du.free[one(0,.22+r()*.35,.30+.35*L,.7+r()*.8,.16+.14*r())]=1;
    for(let n=Q*1.7*K;n>0&&r()<n;n--) one(r()<Math.max(D[3]*.8,D[4]*.5)?4:3,.16+r()*.24,.9,.5+r()*.4,.25+.25*r()); if(r()<Q*.55) one(1,.025+r()*r()*.05,1,1.1,.3+.3*r()); w.load=L*(1-.035*A); }
  if(wt>.1){ groundInfo(hub.x,hub.z,hub.y); for(let i=0;i<3;i++)PC[i]=GC[i]; for(let n=A*wt*1.6*K;n>0&&r()<n;n--) one(6,.10+r()*.16,.8,.6+r()*.5,.35+.3*r()); if(w.soil) w.soil[2]*=1-.02*A; } }
const S_wet=w=>w.soil?w.soil[2]:0; // a wet tyre raises less dust
function rebase(){ if(Math.hypot(car.p.x-org.x,car.p.z-org.z)<400) return; const ox=car.p.x-org.x,oy=car.p.y-org.y,oz=car.p.z-org.z; org.copy(car.p);
  const a=du.p; for(let i=0;i<a.length;i+=3){a[i]-=ox;a[i+1]-=oy;a[i+2]-=oz;du.by[i/3]-=oy} const b=trk.b; for(let i=0;i<b.length;i+=TS){b[i]-=ox;b[i+1]-=oy;b[i+2]-=oz} const h=heap.b; for(let i=0;i<h.length;i+=HF){h[i]-=ox;h[i+1]-=oy;h[i+2]-=oz} heap.full=true;hib.clearUpdateRanges();hib.needsUpdate=true;heapM.position.copy(org);
  trk.full=true;tib.clearUpdateRanges();tib.needsUpdate=true;trackM.position.copy(org);dust.position.copy(org); }
