/* ================= shadows of plants and rocks =================
   They stand still, so their shadows are not drawn every frame. A map of a wide area ahead of the camera is baked bit by bit
   into a spare texture and then cross-fades with the one in use; a new one is started when the camera or the sun has
   moved on. The texture holds four moments of the plants swaying in the wind, side by side; they are played forth and back, blending. The per-frame shadow map is left to the car. Near the rim and in the distance the map eases into the soft shade blobs. */
const PSB=mobile?1024:1536, PSV=[-.95,-.32,.32,.95], psRT=[0,1].map(()=>{ const t=new THREE.WebGLRenderTarget(PSB*2,PSB*2,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false}),d=t.depthTexture=new THREE.DepthTexture(PSB*2,PSB*2,THREE.UnsignedIntType); d.compareFunction=THREE.LessEqualCompare; d.minFilter=d.magFilter=THREE.LinearFilter; return t });
const psC=new THREE.OrthographicCamera(-PSR,PSR,PSR,-PSR,1,190), psS=new THREE.Scene(), psM=[0,1].map(()=>new THREE.Matrix4()), psI=new THREE.Matrix4(), psH=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
psS.matrixWorldAutoUpdate=false; const psRock=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false}), psLeaf=psRock.clone(), psP={value:0};
// the same sway as in the leaf material (sky.js), at a given moment
psLeaf.onBeforeCompile=s=>{ s.uniforms.uPh=psP; s.vertexShader='uniform float uPh;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  { vec3 ip=instanceMatrix[3].xyz,tp=transformed; float hh=max(tp.y,0.)+length(tp.xz)*.6,ph=(ip.x+ip.z)*.4908739+uPh; transformed.x+=sin(ph)*.012*hh*hh*.36; transformed.z+=cos(ph*.8)*.010*hh*hh*.36; transformed.y+=sin(ph*2.3+tp.x*2.)*.045*length(tp.xz); }`) };
for(const t of psRT){ R.setRenderTarget(t);R.clear() } R.setRenderTarget(null); U.uPs0.value=psRT[0].depthTexture; U.uPs1.value=psRT[1].depthTexture;
const ps={cur:0,fade:1,list:null,L:null,i:0,k:0,c:V(1e9,0,0),sun:V(),n:-1,bakes:0}, psW=V(), psA=V();
function psFill(P){ // the plants of one kind whose shadow falls into the map
  const e=psC.matrixWorldInverse.elements,X=PSR,c=ps.c,s=pF.R[2]; s.length=0;
  for(const r of P.recs){ if(Math.abs(r.z-c.z)>100) continue; const S=r.S,dx=r.ox,dy=r.oy,dz=r.z0; for(let i=0;i<r.n;i++){ const j=i*4,x=S[j]+dx,y=S[j+1]+dy,z=S[j+2]+dz,R=S[j+3]; if(Math.hypot(x-c.x,z-c.z)<74+R&&Math.abs(e[0]*x+e[4]*y+e[8]*z+e[12])<X+R&&Math.abs(e[1]*x+e[5]*y+e[9]*z+e[13])<X+R) s.push(r,i) } }
  const n=s.length/2; if(!n) return null; let m=P.sh;
  if(!m||m.cap<n){ let cap=16; while(cap<n) cap*=2; if(m) freeMesh(m); const G=P.sg??=weld([['position',P.geo.attributes.position.array,3]],P.geo.index.array),g=new THREE.BufferGeometry(); g.setAttribute('position',G.attributes.position);g.setIndex(G.index);
    m=P.sh=new THREE.InstancedMesh(g,psLeaf,0); m.instanceMatrix=new THREE.InstancedBufferAttribute(new Float32Array(cap*16),16).setUsage(THREE.DynamicDrawUsage); m.cap=cap; m.frustumCulled=false; m.matrixAutoUpdate=false }
  const T=m.instanceMatrix.array; for(let i=0;i<n;i++){ const r=s[i*2],t=s[i*2+1]*16,o=i*16; for(let v=0;v<16;v++) T[o+v]=r.M[t+v]; T[o+12]+=r.ox-pB.x;T[o+13]+=r.oy-pB.y;T[o+14]+=r.z0-pB.z }
  m.count=n; m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,n*16);m.instanceMatrix.needsUpdate=true; m.position.copy(pB);m.updateMatrix();m.matrixWorld.copy(m.matrix); return m; }
function psBegin(){ ps.c.copy(psW);ps.sun.copy(sunV);ps.i=ps.k=0;ps.bakes++; psC.position.copy(psW).addScaledVector(sunV,95); psC.lookAt(psW); psC.updateMatrixWorld();
  { const q=2*PSR/PSB,e=psC.matrixWorldInverse.elements,o=e[12]%q,p=e[13]%q; psC.translateX(-o);psC.translateY(-p); psC.updateMatrixWorld() } // whole texels, so the leaves keep their outlines
  psM[1-ps.cur].multiplyMatrices(psH,psC.projectionMatrix).multiply(psC.matrixWorldInverse);
  ps.list=[...pools.values()].filter(P=>P.cast&&P.recs.length); const rocks=[]; for(const[k,c]of chunks) if(Math.abs((k+.5)*CH-psW.z)<95) for(const m of c.grp.children) if(m.isInstancedMesh&&m.userData.cast) rocks.push(m); ps.list.push(rocks); }
function psDraw(L,k){ if(!L.length) return; const t=R.getRenderTarget(),a=R.autoClear; R.autoClear=false; R.setRenderTarget(psRT[1-ps.cur]); const T=psRT[1-ps.cur]; if(!ps.i&&!k) R.clear(); psS.children=L; const rock=L[0].material!==psLeaf; psS.overrideMaterial=rock?psRock:psLeaf;
  T.viewport.set((k&1)*PSB,(k>>1)*PSB,PSB,PSB); R.setRenderTarget(T); psP.value=PSV[k]; R.render(psS,psC); T.viewport.set(0,0,PSB*2,PSB*2); psS.children=[]; R.setRenderTarget(t); R.autoClear=a; }
function leafShadows(dt){ cam.getWorldDirection(psA); const l=Math.hypot(psA.x,psA.z)||1,k=Math.min(1,l*1.5)*15; psW.set(cam.position.x+psA.x/l*k,groundAt(cam.position.x+psA.x/l*k,cam.position.z+psA.z/l*k),cam.position.z+psA.z/l*k);
  if(ps.fade<1) ps.fade=Math.min(1,ps.fade+dt/.4);
  const away=ps.c.distanceTo(psW),jump=away>40||ps.sun.dot(sunV)<.98; let n=0; for(const[c,q]of chunks) if(Math.abs((c+.5)*CH-psW.z)<60) n+=c+1;
  if(jump||!ps.list&&ps.fade>=1&&(away>4||ps.sun.dot(sunV)<.99996||n!==ps.n)){ ps.n=n; psBegin() }
  if(ps.list){ const z=ps.list.length; do{ if(!ps.k){ const L=ps.list[ps.i]; if(Array.isArray(L)) ps.L=L; else{ const m=psFill(L); ps.L=m?[m]:[] } if(!ps.L.length&&!ps.i) ps.L=[psE] } // one plant kind at one moment per frame
    psDraw(ps.L,ps.k); if(++ps.k>3||!ps.L.length){ ps.k=0;ps.i++ } }while(ps.i<z&&(jump||away>14)&&!ps.slow); if(ps.i>=z){ ps.list=null; ps.cur=1-ps.cur; ps.fade=jump?1:0 } }
  U.uPt.value=1.5+1.499*Math.sin(U.uT.value*1.15); U.uPk.value=ps.cur?ps.fade:1-ps.fade; sunL.updateMatrixWorld();sunL.target.updateMatrixWorld();sunL.shadow.updateMatrices(sunL); psI.copy(sunL.shadow.matrix).invert(); U.uPm0.value.multiplyMatrices(psM[0],psI);U.uPm1.value.multiplyMatrices(psM[1],psI); }
const psE=new THREE.Object3D();
