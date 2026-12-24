/* ================= dirt and water on the camera glass =================
   Whatever flies close to the camera leaves a mark where it was seen: torn mud splats, sprays of specks, grains, murky beads and running
   drops, and clouds of dust lay a thin film over the whole glass. One instanced draw; every mark is a cluster from a small atlas made at
   the start, so a few quads give hundreds of specks. Marks near the middle stay small.
   Kinds here: 0 mud, 1 running drop, 2 sand, 3 murky beads, 4 the film (slot 0). a: place in the frame, size, age 0..1;
   b: kind, own number, trail or atlas cell, sunlight; c: colour, turn */
const LN=mobile?34:52, LZ=mobile?3.4:3, ln={i:1,n:0,film:0,fc:[.3,.2,.12],fs:1,hits:[0,0,0],life:new Float32Array(LN),max:new Float32Array(LN),v:new Float32Array(LN),w:new Float32Array(LN),A:new Float32Array(LN*4),B:new Float32Array(LN*4),K:new Float32Array(LN*4),p:V(),t:[0,0,0]};
/* the atlas, 4x4 cells: mud splats, sprays (they fly along +x), beads of dirty water, sand. Drops are blobs of one field, so close ones
   flow together. r,g: slope, b: thickness, a: thin dirty halo around the drops */
const lensTex=(()=>{ const S=mobile?128:256,W=S*4,D=new Uint8Array(W*W*4),F=new Float32Array(S*S),G=new Float32Array(S*S),Z=new Float32Array(S*S); let sd=7; const R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  const drop=(x,y,r,st=1,an=0,hal=1)=>{ const l=Math.min(1,(.96-r)/Math.max(.01,Math.hypot(x,y))); x*=l;y*=l; const c=Math.cos(an),s=Math.sin(an),e=r*st*2.2,h=S/2,a=R()*6,b=R()*6,d=R()*6,i0=Math.max(0,(x-e+1)*h|0),i1=Math.min(S-1,(x+e+1)*h),j0=Math.max(0,(y-e+1)*h|0),j1=Math.min(S-1,(y+e+1)*h);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){ const X=(i+.5)/h-1-x,Y=(j+.5)/h-1-y,u=(X*c+Y*s)/st,v=-X*s+Y*c,D2=u*u+v*v; if(D2>r*r*7.2) continue; let w=r; if(r>.02){ const t=Math.atan2(v,u); w*=1+.17*Math.sin(2*t+a)+.12*Math.sin(3*t+b)+.07*Math.sin(5*t+d) } const q=D2/(w*w); if(q<2.2) F[j*S+i]+=(1-q/2.2)**2; if(q<4.8) G[j*S+i]=Math.max(G[j*S+i],hal*(1-q/4.8)); } };
  const px=1.3/S*2, small=(a,b,k)=>Math.max(px,a+(b-a)*Math.pow(R(),k));
  for(let cell=0;cell<16;cell++){ F.fill(0);G.fill(0); const row=cell>>2;
    if(row==0){ const n=3+R()*4; for(let i=0;i<n;i++) drop((R()-.5)*.44,(R()-.5)*.44,.12+R()*.16,1+R()*.7,R()*6);
      const A0=R()*6.283; for(let k=0,m=8+R()*7;k<m;k++){ const a=R()*6.283,L=.32+Math.pow(R(),1.6)*.36+.3*Math.max(0,Math.cos(a-A0)); let q=.14+R()*.1,r=.03+R()*R()*.09; while(q<L){ drop(Math.cos(a)*q,Math.sin(a)*q,r,1.3+R()*1.5,a); q+=r*(1.1+R()*2.6); r*=.62+R()*.36; if(r<px) break } if(R()<.6) drop(Math.cos(a)*L,Math.sin(a)*L,.02+R()*.035,1.2,a); }
      for(let k=0;k<46;k++){ const a=R()*6.283,q=.25+Math.pow(R(),.7)*.7; drop(Math.cos(a)*q,Math.sin(a)*q,small(.006,.035,3),1+R(),a,.5); } }
    else if(row==1) for(let k=0;k<62;k++){ const q=R(),x=-.9+1.8*q,y=(R()+R()-1)*(.18+.62*q); drop(x,y,small(.010,.13,3.2)*(1.15-.4*q),1.1+R()*(1+1.8*q),y*.7+(R()-.5)*.3,.6); }
    else if(row==2) for(let k=0;k<75;k++){ const a=R()*6.283,q=Math.sqrt(R())*.9; drop(Math.cos(a)*q,Math.sin(a)*q,small(.012,.125,3.2),1+R()*.35,1.57); }
    else { for(let k=0;k<7;k++) drop((R()-.5),(R()-.5),.018+R()*.03,1.2,R()*6); for(let k=0;k<230;k++){ const a=R()*6.283,q=(R()+R()+R())/3*1.7-.1; drop(Math.cos(a)*q,Math.sin(a)*q,small(.005,.022,2.4),1+R()*.6,R()*6,.55); } }
    for(let j=0,o=0;j<S;j++)for(let i=0;i<S;i++,o++){ const f=F[o]; if(f<=.22){ Z[o]=0; continue } const z=sstep(.22,.95,f)*(.72+.28*Math.min(1,f/2.2)); Z[o]=row==2?z:z*(row==3?.62+.55*n2(i*26/S+cell*9,j*26/S):.74+.36*n2(i*11/S+cell*9,j*11/S)+.10*(n2(i*34/S,j*34/S+cell*5)-.5)) }
    const H=(i,j)=>Z[(j<0?0:j<S?j:S-1)*S+(i<0?0:i<S?i:S-1)];
    const ox=(cell&3)*S,oy=row*S,k=S/256*(row==3?6:7); for(let j=0;j<S;j++)for(let i=0;i<S;i++){ const o=((oy+j)*W+ox+i)*4; D[o]=clamp(128+(H(i-1,j)-H(i+1,j))*k*32,0,255);D[o+1]=clamp(128+(H(i,j-1)-H(i,j+1))*k*32,0,255);D[o+2]=clamp(H(i,j)*225,0,255);{ const g=G[j*S+i]; D[o+3]=g?clamp(g*255*(.35+.9*n2(i*9/S+cell*3,j*9/S)),0,255):0 } } }
  const t=new THREE.DataTexture(D,W,W); t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true; return t })();
const lg=new THREE.InstancedBufferGeometry(); lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3)); lg.setIndex([0,1,2,0,2,3]); lg.instanceCount=0;
for(const[k,a]of[['a',ln.A],['b',ln.B],['c',ln.K]]) lg.setAttribute(k,new THREE.InstancedBufferAttribute(a,4).setUsage(THREE.DynamicDrawUsage));
const lensM=new THREE.Mesh(lg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{...U,uAsp:{value:1},uLt:{value:lensTex}},
  vertexShader:`attribute vec4 a,b,c;uniform float uAsp;varying vec2 p,cs;varying vec4 vb;varying vec3 vc,vd,vs;varying float ag;uniform vec3 uSd;
  void main(){p=position.xy;vb=b;vc=c.rgb;ag=a.w;cs=vec2(cos(c.w),sin(c.w));bool rn=b.x>.5&&b.x<1.5;if(rn){p*=1.05;if(p.y>0.)p.y+=b.z;}
   vec2 q=a.xy+p*a.z*(rn?1.:.72+.28*smoothstep(0.,.03,a.w))*vec2(1./uAsp,1.);vd=vec3(-viewMatrix[0].z,-viewMatrix[1].z,-viewMatrix[2].z);vs=mat3(viewMatrix)*uSd;gl_Position=vec4(b.x>3.5?position.xy:a.z>0.?q:vec2(2.),0.,1.);if(b.x>3.5)p.x*=uAsp;}`,
  fragmentShader:`uniform sampler2D uN,uLt;uniform vec3 uSC,uAC,uHm;uniform float uCamb,uHi,uAsp;varying vec2 p,cs;varying vec4 vb;varying vec3 vc,vd,vs;varying float ag;${hazeFn}
  void main(){ float sd=vb.y;vec3 am=uHm*.62+uAC*uCamb*.8+vec3(.05,.045,.035)*uHi*.5,su=uSC*vb.w,lt=am+su*.42,k;float a;
   if(vb.x>3.5){ // the film: dust settles in clouds and streaks, thick at the rim and thin where the player looks
     float r=length(p/vec2(uAsp,1.)*vec2(.92,1.)),n=texture2D(uN,p*.31+.2).r,m=texture2D(uN,p*vec2(1.9,.9)+.6).r,g=texture2D(uN,p*5.3).r; float lv=vb.z;
     a=lv*(.05+.62*smoothstep(.5,1.35,r))*(.35+1.1*smoothstep(.25,.75,n*.65+m*.35))*(.72+.56*g); a=min(a,.55); float sc=pow(max(dot(vs,vec3(0.,0.,-1.)),0.),5.); k=vc*(mix(vec3(dot(lt,vec3(.33))),lt,.5)*1.3+su*sc*.8);
   } else if(vb.x>.5&&vb.x<1.5){ // a running drop: the view upside down through muddy water, with a dark rim, silt at the bottom and a glint
     float wob=(texture2D(uN,vec2(sd*7.,p.y*.05+sd)).r-.5);vec2 q=p;q.x-=wob*.5*smoothstep(.2,1.2,p.y);
     float n=texture2D(uN,normalize(p+1e-4)*.05+sd*3.).r-.5; vec2 h=q;h.y*=q.y>0.?.80:1.08; float e=1.-dot(h,h)/pow(.72+n*.5,2.);
     float in0=smoothstep(0.,.22,e);vec3 N=vec3(h/.8,sqrt(max(e,0.)));
     float w=.34*(1.-.55*q.y/max(vb.z,.01)),tr=vb.z>.05?smoothstep(w,w*.35,abs(q.x))*step(0.,q.y)*smoothstep(vb.z,vb.z*.35,q.y)*smoothstep(.26,.52,texture2D(uN,vec2(q.x*.12+sd*5.,q.y*.10+sd)).r+.12):0.;
     vec3 up=hazeCol(normalize(vec3(vd.x,.12,vd.z))),mu=vc*lt,dn=mu*.55; float si=texture2D(uN,p*.55+sd*4.).r,silt=clamp(.42+.5*smoothstep(.2,-.8,h.y)+(si-.5)*1.3,0.,1.);
     k=mix(mix(dn,up,smoothstep(-.35,.45,-N.y+.12*n)),mu,silt*.75)*mix(.45,1.,smoothstep(.02,.45,e));
     float g=smoothstep(.13,.04,length(h-vec2(-.24,.30)))*.8;k+=up*g;
     float body=in0*(.50+.35*smoothstep(.55,.05,e)+silt*.2);
     float ta=tr*(.20+.30*si)*(1.-in0);k=mix(k,mu*.9,step(body,ta));a=max(body,ta)*(1.-smoothstep(.6,1.,ag));
   } else { // a cluster from the atlas, turned along its flight; the thin parts dry out and flake off first
     vec2 u=vec2(p.x*cs.x+p.y*cs.y,-p.x*cs.y+p.y*cs.x); if(max(abs(u.x),abs(u.y))>.985)discard;
     vec4 t=texture2D(uLt,(u*.5+.5+vec2(mod(vb.z,4.),floor(vb.z*.25+.01)))*.25); vec2 s=(t.rg-.502)*4.;s=vec2(s.x*cs.x-s.y*cs.y,s.x*cs.y+s.y*cs.x); vec3 N=normalize(vec3(s,1.));
     float n=texture2D(uN,p*.33+sd*3.).r,er=smoothstep(.35,1.,ag)*(.25+1.1*n),h=max(t.b-er*.8,0.),dif=max(dot(N,normalize(vs+vec3(0.,.25,.6))),0.),fd=1.-smoothstep(.78,1.,ag);
     vec3 wm=vec3(1.04,1.,.93),sky=mix(wm*dot(am,vec3(.33)),am,.25)*(.62+.62*N.y)+mix(wm*dot(su,vec3(.33)),su,.5)*(.10+.50*dif); float bk=pow(max(-vs.z,0.),3.); // the sun behind thin mud shines through it
     if(vb.x<.5){ float core=smoothstep(.05,.20,h),tk=smoothstep(.12,.75,h); vec3 H=normalize(vs+vec3(0.,0.,1.)); float gl=pow(max(dot(N,H),0.),38.)*(1.-ag)*1.1+pow(max(dot(N,normalize(vec3(-.2,.7,.7))),0.),22.)*.28*(1.-ag);
       k=vc*mix(1.55,.85,tk)*sky*(.8+.4*n)+vc*su*bk*(1.-tk)*.9+(su*.45+am*.5)*gl*.62; float fl=t.a*.34*(1.-core)*(1.-smoothstep(.45,.95,ag)); k=mix(vc*1.25*lt,k,core/max(core+fl,.001)); a=(core*mix(.80,.97,tk)+fl)*fd;
     } else if(vb.x>2.5){ float core=smoothstep(.06,.30,h); vec3 up=hazeCol(normalize(vec3(vd.x,.12,vd.z)));float si=clamp(.45+(n-.5)*1.6-N.y*.35,0.,1.);
       k=mix(mix(vc*.45*lt,up*.6,smoothstep(.35,-.5,N.y)),vc*lt*1.05,.45+.5*si)*mix(.5,1.,smoothstep(.1,.6,h)); float g=pow(max(dot(N,normalize(vec3(-.35,.55,.75))),0.),40.);k+=up*g*.5;
       float fl=t.a*.30*(1.-core); k=mix(vc*1.1*lt,k,core/max(core+fl,.001)); a=(core*(.62+.25*si+.13*g)+fl)*fd;
     } else { float core=smoothstep(.05,.22,h),fl=t.a*.42*(1.-core)*(1.-smoothstep(.5,1.,ag)); k=vc*(.75+.6*n)*(sky*1.45+su*bk*.4); k=mix(vc*1.2*lt,k,core/max(core+fl,.001)); a=(core*.92+fl)*fd; } }
   if(a<.004)discard; gl_FragColor=vec4(k,a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`})); lensM.frustumCulled=false; lensM.renderOrder=999; scene.add(lensM);
function lensClear(){ ln.life.fill(0); ln.n=0; ln.film=0; lg.instanceCount=0; for(let i=0;i<LN;i++) ln.A[i*4+2]=0; }
const LIFE=[[1.6,1.3],[1.6,1.0],[1.3,.9],[1.4,1.0]];
function lensHit(kind,x,y,size,r,g,b,sun,turn=Math.random()*6.283,cell=-1){ const i=ln.i,q=i*4,R=Math.random; ln.i=i+1<LN?i+1:1; const mid=sstep(.1,.85,Math.hypot(x,y)); // small where the player looks, large at the rim
  if(cell<0) cell=[0,0,12,8][kind]+(R()*4|0); if(kind==3) turn=(R()-.5)*.5;
  ln.A.set([x,y,size*(.45+.55*mid)*Math.min(1,Math.pow(cam.aspect,.65)),0],q); ln.B.set([kind,R(),kind==1?0:cell,sun],q); ln.K.set([r,g,b,turn],q); ln.life[i]=ln.max[i]=(LIFE[kind][0]+R()*LIFE[kind][1])*(.65+.35*mid); ln.v[i]=0; ln.w[i]=.05+R()*.4; }
ln.hit=lensHit; const LGAP=[.15,.06,.13]; // seconds between hits of one kind, so a big splash cannot close the view
// wet earth is darker and browner than the ground it came from
const lensMud=(r,g,b,k)=>{ const m=(r+g+b)/3; return [lerp(m*1.62,r,.3)*k,lerp(m*.86,g,.25)*k,lerp(m*.40,b,.2)*k] };
function lensStep(dt){ const on=OPT.lens&&camMode!=4, c=cam.position, t=ln.p; tV.subVectors(c,t); t.copy(c); if(!on||tV.length()>4+car.v.length()*dt*2){ if(ln.n||ln.film) lensClear(); return } // a cut wipes the glass
  tV.divideScalar(Math.max(dt,1e-3)); cam.updateMatrixWorld(); const m=cam.matrixWorldInverse.elements,P=cam.projectionMatrix.elements,p=du.p,v=du.v,Q=du.q,cx=c.x-org.x,cy=c.y-org.y,cz=c.z-org.z,R=Math.random,LR=LZ*LZ*1.7; let fog=0;
  for(let k=0;k<3;k++) ln.t[k]-=dt;
  for(let i=0;i<DN;i++){ if(du.life[i]<=0) continue; const kd=Q[i*4+3],o=i*3,x=p[o]-cx,y=p[o+1]-cy,z=p[o+2]-cz,D2=x*x+y*y+z*z; if(kd<.5||kd==5){ // clouds: the glass gathers what it is flown through
      const S=Q[i*4],q=S*.55+1.1; if(D2>q*q) continue; const w=Q[i*4+1]*(1-Math.sqrt(D2)/q)*(kd==5?.35:1); fog+=w; const e=Math.min(1,w*dt*5); for(let k=0;k<3;k++) ln.fc[k]+=(du.k[o+k]*(k==0?.94:1.02)-ln.fc[k])*e; ln.fs+=(du.r[i*4+3]-ln.fs)*e; if(ln.t[2]>0||kd==5||R()>w*dt*7) continue; }
    else{ if(D2>LR||du.gl[i]||kd==8) continue; }
    const d=-(m[2]*x+m[6]*y+m[10]*z),vx=v[o]-tV.x,vy=v[o+1]-tV.y,vz=v[o+2]-tV.z,cl=m[2]*vx+m[6]*vy+m[10]*vz; // depth in front of the glass and closing speed
    let X,Y; if(kd<.5){ X=(R()*2-1);Y=(R()*2-1)*.95 } else { if(d>LZ||d<.12||cl<-1.5) continue; X=(m[0]*x+m[4]*y+m[8]*z)*P[0]/d-P[8];Y=(m[1]*x+m[5]*y+m[9]*z)*P[5]/d-P[9]; if(Math.abs(X)>1.25||Math.abs(Y)>1.3) continue; du.gl[i]=1; // every particle gets one chance: the closer and the faster towards the glass, the better
      if(R()>(1-d/LZ*.65)*(.45+.10*Math.max(0,cl))) continue; X=X*.8+(R()-.5)*.4;Y=Y*.8+(R()-.5)*.45; }
    const wat=kd==2||kd==6||kd==7,kind=wat?1:kd==4||kd==9?0:2; if(ln.t[kind]>0) continue; ln.t[kind]=LGAP[kind]*(.6+.8*R()); ln.hits[kind]++;
    { const l=Math.hypot(X,Y)||1,f=(l<.75?.42+l*.44:l)/l; X*=f;Y*=f; } // off the middle of the view
    const S=Math.min(1,Q[i*4]),sun=du.r[i*4+3],r=du.k[o],g=du.k[o+1],b=du.k[o+2],sx=m[0]*vx+m[4]*vy+m[8]*vz,sy=m[1]*vx+m[5]*vy+m[9]*vz,an=Math.atan2(sy+Y*2,sx+X*2),spray=()=>4+(R()*4|0);
    if(kind==1){ const f=kd==2?.5:1,M=lensMud(r,g,b,.8); lensHit(3,X,Y,(.16+R()*.22)*f,...M,sun); if(R()<.55) lensHit(1,X+(R()-.5)*.2,Y,(.028+R()*R()*.06)*f,...M,sun); if(kd!=2&&R()<.45) lensHit(0,X+(R()-.5)*.3,Y+(R()-.5)*.3,.14+R()*.20,...lensMud(r,g,b,.46),sun,an,spray()); ln.film*=.9; }
    else if(kind==0) R()<.5?lensHit(0,X,Y,.22+R()*.20+S*.10,...lensMud(r,g,b,.46),sun):lensHit(0,X,Y,.24+R()*.28,...lensMud(r,g,b,.46),sun,an,spray());
    else if(kd==1||R()<.38) lensHit(0,X,Y,kd==1?.12+R()*.16:.20+R()*.24,r*.72,g*.62,b*.52,sun,an,kd==4||R()<.12?-1:spray()); else lensHit(2,X,Y,.20+R()*.26,r,g,b,sun);
    if(kd>.5&&d<1.2) du.life[i]=Math.min(du.life[i],.02); }
  ln.film+=((1-Math.exp(-fog*.9))-ln.film)*Math.min(1,dt*(fog>.05?2.2:.42)); if(ln.film<.015&&fog<.01) ln.film=0;
  ln.B.set([4,.5,ln.film,ln.fs],0); ln.K.set([...ln.fc,0],0); ln.A[2]=ln.film>0?1:0;
  let n=0; for(let i=1;i<LN;i++){ const q=i*4; if(ln.life[i]<=0) continue; if((ln.life[i]-=dt)<=0){ ln.A[q+2]=0; continue } n++; const A=ln.A,B=ln.B,e=1-ln.life[i]/ln.max[i]; A[q+3]=e;
    if(B[q]==1){ // a drop hangs, lets go, runs in jerks and gets smaller as it wets the glass
      const s=A[q+2],go=ln.max[i]-ln.life[i]-ln.w[i]; if(go>0){ const jerk=.55+.45*Math.sin(clock*(5+4*B[q+1])+B[q+1]*40), to=(.10+s*7)*jerk*Math.min(1,go*2.5); ln.v[i]=damp(ln.v[i],to,7,dt); const dy=ln.v[i]*dt; A[q+1]-=dy; A[q]+=Math.sin(clock*3+B[q+1]*50)*dy*.12; B[q+2]=Math.min(7,B[q+2]+dy/s); A[q+2]=s*(1-dt*.22); } }
    else if(B[q]!=2) A[q+1]-=dt*(B[q]==3?.035:.016)*e; }
  ln.n=n; lg.instanceCount=n?LN:ln.film>0?1:0; if(lg.instanceCount){ lensM.material.uniforms.uAsp.value=cam.aspect; for(const k of['a','b','c']) lg.attributes[k].needsUpdate=true; } }
const tV=V();
