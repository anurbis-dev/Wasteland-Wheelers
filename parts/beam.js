/* ================= headlight beams =================
   One beam per lamp block, left and right, as wide at its start as the block (BR0); headLamp() lights the ground with the same pair. HBK: how far behind the lens the light on the ground converges, so it is already wide at the bumper. Each beam is a short march through a soft cone, cut off at the ground plane under the car, so it has no hard edges.
   Motes of dust hang in the world and drift on their own; only those that pass through a beam light up. */
const BMLEN=13, BR0=.22, BR1=4.6, HBK=1.1, BTOE=.15, MOX=17, MOY=4.6;
const beamFn=`
  float beamD(vec3 p){ float t=p.z/${BMLEN.toFixed(1)}; if(t<0.||t>1.)return 0.; float r=length(p.xy)/mix(${BR0.toFixed(2)},${BR1.toFixed(2)},t); return smoothstep(1.,.28,r)*smoothstep(-.01,.03,t)*(1.-t)*(1.-t)*1.9/(.6+t); }`;
const beamU={uBI:{value:0},uBP:{value:[V(),V()]},uBM:{value:new THREE.Matrix3()},uBG:{value:0},uMC:{value:V()},uMO:{value:V()},uT:U.uT,uN:U.uN,uH:{value:400}};
const beamG=(()=>{const g=new THREE.CylinderGeometry(BR1,BR0,BMLEN,20,1,false);g.rotateX(Math.PI/2);g.translate(0,0,BMLEN/2);return g})();
// seen from outside the march starts on the near wall of the cone, from inside it starts at the lens
const beamMs=[0,1].map(inside=>new THREE.ShaderMaterial({defines:inside?{INSIDE:1}:{},depthTest:!inside,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:inside?THREE.BackSide:THREE.FrontSide,uniforms:beamU,
  vertexShader:`varying vec3 vP,vC;void main(){vP=position;vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float uBI,uBG,uT;uniform sampler2D uN;varying vec3 vP,vC;${beamFn}
  void main(){ vec3 d=normalize(vP-vC); float k=${((BR1-BR0)/BMLEN).toFixed(4)},k2=k*k,r0=${BR0.toFixed(2)}+k*vP.z; // far side of the cone along the ray
    #ifdef INSIDE
    vec3 o=vC; float s=length(vP-vC);
    #else
    vec3 o=vP; float a=dot(d.xy,d.xy)-k2*d.z*d.z,b=dot(vP.xy,d.xy)-k*r0*d.z,s=a>1e-4?-2.*b/a:20.; if(s<=0.)s=20.;
    if(d.z>1e-3)s=min(s,(${BMLEN.toFixed(1)}-vP.z)/d.z); else if(d.z<-1e-3)s=min(s,-vP.z/d.z);
    #endif
    float gy=d.y-.09*d.z,gh=o.y-uBG-.09*o.z; if(gh<=0.&&gy<=0.)discard; if(gy<-1e-3)s=min(s,-gh/gy); s=min(s,20.);
    float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),q=0.; for(int i=0;i<8;i++){vec3 p=o+d*s*(float(i)+j)/8.; q+=beamD(p)*smoothstep(0.,.35,p.y-uBG-.09*p.z)*smoothstep(.4,3.,distance(p,vC));}
    float n=texture2D(uN,vP.xz*.05+uT*vec2(.004,.011)).r; q*=s/8.*(.72+.56*n);
    q=1.5*(1.-exp(-q/1.5)); gl_FragColor=vec4(vec3(1.,.94,.82)*q*uBI*.040,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`}));
const beams=[0,1].map(()=>{const m=new THREE.Mesh(beamG,beamMs[0]);m.renderOrder=6.4;m.frustumCulled=false;carG.add(m);return m});
const moteN=mobile?800:1400, motes=(()=>{ const g=new THREE.BufferGeometry(),a=new Float32Array(moteN*3),b=new Float32Array(moteN*4),r=rng(77); for(let i=0;i<a.length;i++)a[i]=r(); for(let i=0;i<b.length;i++)b[i]=r();
  g.setAttribute('position',BA(a,3));g.setAttribute('sd',BA(b,4));
  const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:beamU,
    vertexShader:`attribute vec4 sd;uniform vec3 uMC,uMO,uBP[2];uniform mat3 uBM;uniform float uT,uBI,uH,uBG;varying float vB;${beamFn}
    float inB(vec3 p,vec3 o,float s){vec3 q=p-o;return q.y<uBG?0.:beamD(vec3(q.x-s*${BTOE.toFixed(3)}*q.z,q.y+.09*q.z,q.z));}
    void main(){ vec3 L=vec3(${MOX.toFixed(1)},${MOY.toFixed(1)},${MOX.toFixed(1)}),w=6.2832*(sd.xyz*.10+.03);
      vec3 dr=vec3(sin(uT*w.x+sd.y*40.)+.6*sin(uT*w.y*1.7+sd.z*50.),.7*sin(uT*w.z+sd.x*60.)+.4*sin(uT*w.x*2.1+sd.w*30.),cos(uT*w.y+sd.w*40.)+.6*cos(uT*w.z*1.9+sd.x*50.))*(.16+.30*sd.w);
      vec3 e=fract(position+dr/L-uMC)-.5,rel=e*L,p=(rel+uMO)*uBM; // to the car's own axes
      vec4 mv=viewMatrix*vec4(modelMatrix[3].xyz+rel,1.); float D=max(-mv.z,.1); e=1.-smoothstep(.40,.5,abs(e));
      vB=min(1.,(inB(p,uBP[0],1.)+inB(p,uBP[1],-1.))*3.2)*e.x*e.y*e.z*(.45+.55*sin(uT*(.5+sd.x)+sd.y*50.))*smoothstep(.5,1.6,D)*uBI;
      float s=(.0075+.0095*sd.z*sd.z)*uH*projectionMatrix[1][1]*2./D; vB*=min(1.,s*s/2.2); gl_PointSize=clamp(s,2.,7.); gl_Position=vB<.01?vec4(2.,2.,2.,1.):projectionMatrix*mv; }`,
    fragmentShader:`varying float vB;void main(){vec2 q=gl_PointCoord*2.-1.;float a=1.-dot(q,q);if(a<=0.)discard;gl_FragColor=vec4(vec3(1.,.98,.94)*a*vB*1.7,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`})); m.renderOrder=6.45;m.frustumCulled=false;scene.add(m);return m})();
const _bm=new THREE.Matrix4(), frac=v=>v-Math.floor(v);
function beamStep(on){ const h=spec.heads[0]; loc(_a,0,h[1]-COMY,h[2]); // the beam in the air ends at the water, and there is none from a lamp under it
  const wl=waterLevel(_a.z),wet=wl>-1e8&&wl>groundAt(_a.x,_a.z)?wl-_a.y:-9,k=GV.beam*GV.head*(1-sstep(-.12,.08,wet)); beamU.uBI.value=damp(beamU.uBI.value,k*lerp(.42,1,on)*lampK,5,1/60); const vis_=beamU.uBI.value>.01; motes.visible=vis_; beams.forEach((m,i)=>{m.visible=vis_;m.position.set(i?-h[0]:h[0],h[1]-COMY,h[2]);m.rotation.set(.09,i?-BTOE:BTOE,0);beamU.uBP.value[i].copy(m.position)});
  beamU.uBG.value=Math.max(-h[1],Math.min(wet,0))+.02; carG.updateMatrixWorld(); for(const m of beams){ m.worldToLocal(_a.copy(cam.position)); m.material=beamMs[_a.z>0&&_a.z<BMLEN&&Math.hypot(_a.x,_a.y)<lerp(BR0,BR1,_a.z/BMLEN)?1:0]; } _bm.extractRotation(carG.matrixWorld); beamU.uBM.value.setFromMatrix4(_bm);
  const c=motes.position.copy(car.p).addScaledVector(fw,8.2); c.y+=.3; beamU.uMC.value.set(frac(c.x/MOX),frac(c.y/MOY),frac(c.z/MOX)); beamU.uMO.value.copy(c).sub(car.p); }
