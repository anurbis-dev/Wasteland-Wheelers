/* ================= grass =================
   Tufts grow only where the ground shader paints green. They are instanced per 10 m strip in random order, so drawing
   the first N of them thins the strip evenly; each tuft shrinks away at its own distance and nothing pops. */
const GDIST=mobile?21:34, prP=new Float32Array(PRN*PRN), prB=new Float32Array(PRN*PRN), prT=new THREE.DataTexture(new Uint8Array(PRN*PRN*4).fill(128),PRN,PRN,THREE.RGBAFormat,THREE.UnsignedByteType); // r: grass, g: plants, ba: which way the plants give
prT.wrapS=prT.wrapT=THREE.RepeatWrapping;prT.minFilter=prT.magFilter=THREE.LinearFilter;prT.needsUpdate=true; U.uPr={value:prT}; U.uPw={value:0}; U.uGD={value:GDIST};
const tuftGeo=(()=>{const g=new Leaf; for(let i=0;i<9;i++){const a=i*2.39996,q=.028*i,x=Math.cos(a)*q,z=Math.sin(a)*q,h=.62+.38*h2(i,5),l=.10+.26*h2(i,6),t=a+1.2*(h2(i,8)-.5),w=.017,c=.80+.35*h2(i,7),r=[.62*c,.66*c,.60*c],e=[1.75*c,1.62*c,1.05*c],m=[x,-.06,z],T=[x+Math.cos(t)*l,h,z+Math.sin(t)*l];
  g.tri([x-Math.sin(t)*w,-.06,z+Math.cos(t)*w],[x+Math.sin(t)*w,-.06,z-Math.cos(t)*w],T,r,r,e,[Math.cos(t)*.35,1,Math.sin(t)*.35],m,m,T)} return g.geo()})();
const grassMat=terrainMat({bk:'bakedSh(vWP,0.)',occ:'.70*(1.-smoothstep(0.,.55,position.y))',vpars:'attribute vec4 anc;uniform sampler2D uPr;uniform float uGD;uniform vec3 uKf;\n',extra:{side:THREE.DoubleSide,vertexColors:true},normal:'normal=normalize(vNormal);',light:leafLight,
  vertex:`{ vec4 ow=modelMatrix*vec4(instanceMatrix[3].xyz,1.); float D=distance(ow.xz,cameraPosition.xz),Dm=uGD*(1.-.72*pow(aux.z,.8)),k=1.-smoothstep(Dm*.66,Dm,D),y=max(position.y,0.);
    transformed=anc.xyz+(transformed-anc.xyz)*(1.+1.5*smoothstep(.12,.8,D/uGD)); mat3 im=mat3(instanceMatrix); float s2=dot(im[0],im[0]),p=texture2D(uPr,ow.xz/${(PRN*PRC).toFixed(1)}).r;
    vec3 wd=vec3(sin(uT*1.9+ow.x*.45+ow.z*.3)+.5*sin(uT*4.3+ow.z*1.3),0.,cos(uT*1.6+ow.z*.5))*.055*(1.-p); vec3 l=((wd+uKf*vec3(1.,0.,1.)*p*.42)*im)/s2;
    transformed.xz+=l.xz*y*y; transformed.y*=1.-.84*p; transformed*=k; }`});
/* wheels press the grass down, it slowly stands up again; the body does the same to bushes and ferns (pushV in sky.js), they are back sooner */
let prX=0,prZ=0;
function pressStep(dt){ const cx=Math.floor(car.p.x/PRC),cz=Math.floor(car.p.z/PRC),m=PRN-1,H=PRN/2,u8=prT.image.data; if(Math.abs(cx-prX)>H||Math.abs(cz-prZ)>H){ prP.fill(0);prB.fill(0) }
  else{ for(let z=Math.min(cz,prZ),e=Math.max(cz,prZ);z<e;z++){const r=((z+H)&m)*PRN;prP.fill(0,r,r+PRN);prB.fill(0,r,r+PRN)} for(let x=Math.min(cx,prX),e=Math.max(cx,prX);x<e;x++){const c=(x+H)&m;for(let j=0;j<PRN;j++)prP[j*PRN+c]=prB[j*PRN+c]=0} } prX=cx;prZ=cz;
  const k=Math.exp(-dt/3.2),kb=Math.exp(-dt/1.1); for(let i=0;i<prP.length;i++){prP[i]*=k;prB[i]*=kb}
  const st=(x,z,R,v)=>{ const X=x/PRC-.5,Z=z/PRC-.5,q=R/PRC; for(let j=Math.ceil(Z-q);j<=Z+q;j++)for(let i=Math.ceil(X-q);i<=X+q;i++){const d=1-((i-X)**2+(j-Z)**2)/(q*q); if(d>0){const o=(j&m)*PRN+(i&m); prP[o]=Math.max(prP[o],v*Math.min(1,d*2.2))}} };
  if(car.air<.1){ for(const w of car.wheels) if(w.con) st(w.cp.x,w.cp.z,.52,1); for(const z of[-1,0,1]) st(car.p.x+fw.x*z*spec.half[1]*.55,car.p.z+fw.z*z*spec.half[1]*.55,.9,.5); }
  U.uPw.value=damp(U.uPw.value,Math.min(1,car.v.length()/5),3,dt);
  if(car.p.y-spec.com-groundAt(car.p.x,car.p.z)<1.2){ // the outline of the body with a soft edge E: out to the sides, forward at the nose, back at the tail
    const E=.5,[hw,hl]=spec.half,l=Math.hypot(fw.x,fw.z)||1,fx=fw.x/l,fz=fw.z/l,q=Math.hypot(hw+E,hl+E)/PRC,X=car.p.x/PRC-.5,Z=car.p.z/PRC-.5;
    for(let j=Math.ceil(Z-q);j<=Z+q;j++)for(let i=Math.ceil(X-q);i<=X+q;i++){ const x=(i-X)*PRC,z=(j-Z)*PRC,f=x*fx+z*fz,s=x*fz-z*fx,e=Math.min(hw+E-Math.abs(s),hl+E-Math.abs(f)); if(e<=0) continue;
      const o=(j&m)*PRN+(i&m),v=sstep(0,E,e); if(v<prB[o]) continue; prB[o]=v; const a=clamp(s/hw*1.6,-1,1),b=clamp((Math.abs(f)-hl+.6)/.6,0,1)*Math.sign(f); u8[o*4+2]=128+127*clamp(a*fz+b*fx,-1,1); u8[o*4+3]=128+127*clamp(b*fz-a*fx,-1,1); } }
  for(let i=0;i<prP.length;i++){u8[i*4]=prP[i]*255;u8[i*4+1]=prB[i]*255} prT.needsUpdate=true; }
/* builds the four strips of one chunk; gs fills BE with the sun interval of a spot */
function* growGrass(grp,ci,ox,oy,gs,out){ const z0=ci*CH,r=rng(ci*4421+SEED),M=new THREE.Matrix4(),q=new THREE.Quaternion(),p=V(),s=V(),DENS=mobile?2.3:4.6;
  for(let c=0;c<4;c++){ const sm={...at(z0+5+c*10)},wl=Math.min(27,sm.l+sm.tw*.6),wr=Math.min(27,sm.r+sm.tw*.6),n=(wl+wr)*10*DENS|0,mat=new Float32Array(n*16),A=new Float32Array(n*4),C=new Float32Array(n*3); let k=0;
    for(let i=0;i<n;i++){ if(i%350==349) yield; const z=z0+c*10+r()*10,sc=at(z).c,d=-wr+r()*(wl+wr),x=sc+d,ad=Math.abs(d),y=groundAt(x,z),w=waterLevel(z); if(w>-1e8&&y<w+.05) continue;
      const st=at(z).f>.3?sstep(.75,1.35,Math.hypot(groundAt(x+.4,z)-y,groundAt(x,z+.4)-y)/.4):0, g=groundInfo(x,z,y,st); if(r()*.85>g[3]) continue;
      const hn=n2(x/5.5+31,z/5.5), h=(.27+.21*(hn+1)*.9+.30*r()*r()+.06*r())*(ad<3.1?.62:1), a=r()*6.283, w0=.85+r()*.55; M.compose(p.set(x-ox,y-oy,z-z0),q.setFromAxisAngle(UP,a),s.set(w0,h,w0)); M.toArray(mat,k*16);
      const o={x,z}; gs(o); A[k*4]=BE[0];A[k*4+1]=BE[1];A[k*4+3]=2*at(z).f;
      const t=n2(x/8,z/8+50)*.8+(r()-.5)*.7,e=.78+.5*r(),G=(g[0]+g[1]*2+g[2])/4*1.30*e; // olive and dry in places, cool and deep in others
      let cr=lerp(.95,1.55,clamp(t,0,1)),cg=1.22,cb=.34; if(t<0){cr=lerp(.95,.55,-t);cb=lerp(.34,.52,-t)} if(r()<.05){cr=1.9;cg=1.4;cb=.55} C[k*3]=G*cr;C[k*3+1]=G*cg;C[k*3+2]=G*cb; k++; }
    if(!k) continue; for(let i=0;i<k;i++) A[i*4+2]=i/k; const geo=new THREE.BufferGeometry(); for(const v in tuftGeo.attributes) geo.setAttribute(v,tuftGeo.attributes[v]); geo.setIndex(tuftGeo.index);
    geo.setAttribute('aux',new THREE.InstancedBufferAttribute(A.slice(0,k*4),4)); const im=new THREE.InstancedMesh(geo,grassMat,k); im.instanceMatrix=new THREE.InstancedBufferAttribute(mat.slice(0,k*16),16); im.instanceColor=new THREE.InstancedBufferAttribute(C.slice(0,k*3),3); im.receiveShadow=!mobile; im.computeBoundingSphere(); im.visible=false; im.renderOrder=.4; im.userData={z:z0+5+c*10,n:k}; grp.add(im); out.push(im); yield; } }
function grassLod(L,z){ const G=U.uGD.value=GDIST*(1-.35*load); for(const m of L){ const q=Math.max(0,Math.abs(m.userData.z-z)-5)/G; m.visible=q<1; if(m.visible) m.count=Math.max(1,Math.ceil(m.userData.n*Math.min(1,Math.pow((1-q)/.72,1.25)))); } }
