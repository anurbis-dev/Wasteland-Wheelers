/* ================= dirt and water on the camera glass =================
   A flying particle that reaches the camera sticks to the glass where it hit: mud and sand cling and flake off, water runs down
   and leaves a wet trail. One instanced draw of small quads; every spot lives a couple of seconds, spots near the middle stay small.
   Kinds here: 0 mud, 1 water, 2 sand. a: place in the frame, size, age 0..1; b: kind, own number, trail, sunlight */
const LN=mobile?26:36, LZ=mobile?1.8:1.3, ln={i:0,n:0,hits:[0,0,0],life:new Float32Array(LN),max:new Float32Array(LN),v:new Float32Array(LN),w:new Float32Array(LN),A:new Float32Array(LN*4),B:new Float32Array(LN*4),K:new Float32Array(LN*3),p:V(),t:[0,0,0]};
const lg=new THREE.InstancedBufferGeometry(); lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3)); lg.setIndex([0,1,2,0,2,3]); lg.instanceCount=0;
for(const[k,a,n]of[['a',ln.A,4],['b',ln.B,4],['c',ln.K,3]]) lg.setAttribute(k,new THREE.InstancedBufferAttribute(a,n).setUsage(THREE.DynamicDrawUsage));
const lensM=new THREE.Mesh(lg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{...U,uAsp:{value:1}},
  vertexShader:`attribute vec4 a,b;attribute vec3 c;uniform float uAsp;varying vec2 p;varying vec4 vb;varying vec3 vc,vd;varying float ag;
  void main(){p=position.xy*1.05;if(p.y>0.)p.y+=b.z;vb=b;vc=c;ag=a.w;vec2 q=a.xy+p*a.z*vec2(1./uAsp,1.);vd=vec3(-viewMatrix[0].z,-viewMatrix[1].z,-viewMatrix[2].z);gl_Position=vec4(a.z>0.?q:vec2(2.),0.,1.);}`,
  fragmentShader:`uniform sampler2D uN;uniform vec3 uSC,uAC,uHm;uniform float uCamb,uHi;varying vec2 p;varying vec4 vb;varying vec3 vc,vd;varying float ag;${hazeFn}
  void main(){ float sd=vb.y,r=length(p);vec3 lt=uHm*.62+uAC*uCamb*.8+uSC*vb.w*.42+vec3(.05,.045,.035)*uHi*.5,k;float a;
   if(vb.x>.5&&vb.x<1.5){ // a drop shows the view upside down: light below, dark above, with a dark rim and a glint
     float wob=(texture2D(uN,vec2(sd*7.,p.y*.05+sd)).r-.5);vec2 q=p;q.x-=wob*.5*smoothstep(.2,1.2,p.y);
     float n=texture2D(uN,normalize(p+1e-4)*.05+sd*3.).r-.5; vec2 h=q;h.y*=q.y>0.?.80:1.08; float e=1.-dot(h,h)/pow(.72+n*.5,2.);
     float in0=smoothstep(0.,.22,e);vec3 N=vec3(h/.8,sqrt(max(e,0.)));
     float w=.30*(1.-.55*q.y/max(vb.z,.01)),tr=vb.z>.05?smoothstep(w,w*.35,abs(q.x))*step(0.,q.y)*smoothstep(vb.z,vb.z*.35,q.y)*smoothstep(.30,.52,texture2D(uN,vec2(q.x*.12+sd*5.,q.y*.10+sd)).r+.12):0.;
     vec3 up=hazeCol(normalize(vec3(vd.x,.12,vd.z))),dn=vec3(.24,.17,.12)*lt;
     k=mix(dn,up,smoothstep(-.35,.45,-N.y+.12*n))*mix(.55,1.,smoothstep(.05,.45,e));
     float g=smoothstep(.16,.04,length(h-vec2(-.24,.30)))*.9;k+=up*g;
     float body=in0*(.34+.42*smoothstep(.55,.05,e)+g*.5);
     float ta=tr*.26*(1.-in0);k=mix(k,up*.85,step(body,ta));a=max(body,ta)*(1.-smoothstep(.55,1.,ag));
   } else { // a splat: a lumpy core with fingers and loose crumbs around it; it dries from the edge inwards and falls off in flakes
     bool sn=vb.x>1.5;vec2 u=normalize(p+1e-4);float f=texture2D(uN,u*.045+sd*5.).r,n=texture2D(uN,p*.20+sd*3.).r,m=texture2D(uN,p*(sn?.70:.42)+sd*9.).r;
     float d=(sn?.48:.52)+(f-.5)*.7-r+(n-.5)*.75+(m-.5)*(sn?.9:.35); d=max(d,(m-(sn?.58:.62))*2.2*smoothstep(1.,.6,r)); d*=smoothstep(1.03,.85,r);
     float t=ag*ag*.75; d-=t*(.35+1.3*m); a=smoothstep(0.,sn?.22:.15,d)*(sn?.80:.92)*(1.-smoothstep(.72,1.,ag));
     float cm=dot(vc,vec3(.333));k=(sn?mix(vc,vc*vc/max(cm,.01),.5):mix(vec3(cm)*vec3(1.12,.98,.84),vc,.55)*.8)*mix(vec3(dot(lt,vec3(.33))),lt,.25)*(sn?2.1:.95)*(.72+.55*m)*(1.+.35*smoothstep(.16,.0,d)); }
   if(a<.004)discard; gl_FragColor=vec4(k,a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`})); lensM.frustumCulled=false; lensM.renderOrder=999; scene.add(lensM);
function lensClear(){ ln.life.fill(0); ln.n=0; lg.instanceCount=0; for(let i=0;i<LN;i++) ln.A[i*4+2]=0; }
function lensHit(kind,x,y,size,r,g,b,sun){ const i=ln.i,q=i*4,R=Math.random; ln.i=(i+1)%LN; const mid=sstep(.15,.85,Math.hypot(x,y)); // small where the player looks, large at the rim
  ln.A.set([x,y,size*(.45+.55*mid),0],q); ln.B.set([kind,R(),0,sun],q); ln.K.set([r,g,b],i*3); ln.life[i]=ln.max[i]=(kind==1?1.5+R()*.9:kind==2?.8+R()*.6:1.5+R()*1.1)*(.7+.3*mid); ln.v[i]=0; ln.w[i]=.08+R()*.5; ln.hits[kind]++; }
ln.hit=lensHit; const LGAP=[.13,.05,.14]; // seconds between hits of one kind, so a big splash cannot close the view
function lensStep(dt){ const on=OPT.lens&&camMode!=4, c=cam.position, t=ln.p; tV.subVectors(c,t); t.copy(c); if(!on||tV.length()>4+car.v.length()*dt*2){ if(ln.n) lensClear(); return } // a cut wipes the glass
  tV.divideScalar(Math.max(dt,1e-3)); cam.updateMatrixWorld(); const m=cam.matrixWorldInverse.elements,P=cam.projectionMatrix.elements,p=du.p,v=du.v,Q=du.q,cx=c.x-org.x,cy=c.y-org.y,cz=c.z-org.z;
  for(let k=0;k<3;k++) ln.t[k]-=dt;
  for(let i=0;i<DN;i++){ if(du.life[i]<=0) continue; const kd=Q[i*4+3]; if(kd<1.5||kd==5||kd==8) continue; const o=i*3,x=p[o]-cx,y=p[o+1]-cy,z=p[o+2]-cz; if(x*x+y*y+z*z>9) continue;
    const kind=kd==3?2:kd==4||kd==9?0:1; if(ln.t[kind]>0) continue;
    const d=-(m[2]*x+m[6]*y+m[10]*z),u=v[o]-tV.x,s=v[o+1]-tV.y,w=v[o+2]-tV.z,cl=m[2]*u+m[6]*s+m[10]*w; // depth in front of the glass and closing speed
    if(cl<.8||d>LZ||d<LZ-.35-cl*dt) continue; const D=LZ,X=(m[0]*x+m[4]*y+m[8]*z)*P[0]/D-P[8],Y=(m[1]*x+m[5]*y+m[9]*z)*P[5]/D-P[9]; if(Math.abs(X)>1.1||Math.abs(Y)>1.1) continue;
    const S=Q[i*4],R=Math.random,sun=du.r[i*4+3]; ln.t[kind]=LGAP[kind]*(.6+.8*R());
    lensHit(kind,X,Y,kind==1?(kd==2?.022+R()*.02:.045+R()*R()*.09+Math.min(.03,S*.03)):kind==2?.06+R()*.10:.08+R()*.12+Math.min(.10,S*.25),du.k[o],du.k[o+1],du.k[o+2],sun); if(kd!=2) du.life[i]=Math.min(du.life[i],.02); }
  let n=0; for(let i=0;i<LN;i++){ const q=i*4; if(ln.life[i]<=0) continue; if((ln.life[i]-=dt)<=0){ ln.A[q+2]=0; continue } n++; const A=ln.A,B=ln.B,e=1-ln.life[i]/ln.max[i]; A[q+3]=e;
    if(B[q]==1){ // a drop hangs, lets go, runs in jerks and gets smaller as it wets the glass
      const s=A[q+2],go=ln.max[i]-ln.life[i]-ln.w[i]; if(go>0){ const jerk=.55+.45*Math.sin(clock*(5+4*B[q+1])+B[q+1]*40), to=(.10+s*7)*jerk*Math.min(1,go*2.5); ln.v[i]=damp(ln.v[i],to,7,dt); const dy=ln.v[i]*dt; A[q+1]-=dy; A[q]+=Math.sin(clock*3+B[q+1]*50)*dy*.12; B[q+2]=Math.min(7,B[q+2]+dy/s); A[q+2]=s*(1-dt*.22); } }
    else if(B[q]==0) A[q+1]-=dt*.012*e; }
  ln.n=n; lg.instanceCount=n?LN:0; if(n){ lensM.material.uniforms.uAsp.value=cam.aspect; for(const k of['a','b','c']) lg.attributes[k].needsUpdate=true; } }
const tV=V();
