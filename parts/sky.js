/* ================= renderer, sky, time of day ================= */
const mobile=matchMedia('(pointer:coarse)').matches;
const R=new THREE.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'});
R.toneMapping=THREE.ACESFilmicToneMapping; R.toneMappingExposure=.93;
R.shadowMap.enabled=true; R.shadowMap.type=THREE.PCFSoftShadowMap;
let dpr=Math.min(devicePixelRatio||1,mobile?1.75:2);
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(62,1,.15,1500);
scene.fog=new THREE.FogExp2(0xe09a6c,.0052);
/* tileable noise texture shared by all shaders */
const NT=(()=>{const N=256,a=new Uint8Array(N*N*4),r=rng(5);
  const lat=f=>{const g=Array.from({length:f*f},()=>r());return(x,y)=>{x*=f/N;y*=f/N;const i=x|0,j=y|0;let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const q=(p,o)=>g[(p%f)+(o%f)*f];return lerp(lerp(q(i,j),q(i+1,j),u),lerp(q(i,j+1),q(i+1,j+1),u),v)}};
  const L=[lat(8),lat(16),lat(32),lat(64),lat(128)], M=[lat(4),lat(8),lat(16)];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const o=(x+y*N)*4,l=L.map(f=>f(x,y));
    a[o]=255*(l[0]*.45+l[1]*.27+l[2]*.16+l[3]*.12);a[o+1]=255*(M[0](x,y)*.5+M[1](x,y)*.3+M[2](x,y)*.2);a[o+2]=255*(l[3]*.5+l[4]*.5);a[o+3]=255*r();}
  const t=new THREE.DataTexture(a,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t})();
// uniforms shared by every material
const col=()=>({value:new THREE.Color()}), vec=()=>({value:V()});
const GIN=64, tex3=()=>{const t=new THREE.Data3DTexture(new Uint16Array(15*GIN*4),5,3,GIN);t.format=THREE.RGBAFormat;t.type=THREE.HalfFloatType;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapR=THREE.RepeatWrapping;t.needsUpdate=true;return t}, gi1=tex3(), gi2=tex3();
const giL=new THREE.DataTexture(new Uint16Array(GIN*4),GIN,1,THREE.RGBAFormat,THREE.HalfFloatType);giL.minFilter=giL.magFilter=THREE.LinearFilter;giL.wrapS=THREE.RepeatWrapping;giL.needsUpdate=true;
/* Soft shade map: blob shadows of trees, bushes and stones laid along the current sun direction in a 154 m window
   around the camera. The second channel marks the ground that lies inside stones, pillars and trunks. It takes over where the real shadow map fades out, so nothing lights up at that border. */
const SHN=256, SHC=.6, shT=new THREE.DataTexture(new Uint8Array(SHN*SHN*2),SHN,SHN,THREE.RGFormat,THREE.UnsignedByteType); shT.minFilter=shT.magFilter=THREE.LinearFilter; shT.needsUpdate=true;
const giVert=`uniform sampler2D uGL;uniform highp sampler3D uG1,uG2;varying vec4 vG1;varying vec3 vG2;
void giAt(vec3 P){float k=(P.z*.1+.5)/64.;vec4 l=texture(uGL,vec2(k,.5));vec3 c=vec3(((clamp((P.x-l.x)/max(l.y,1.),-1.,1.)*.5+.5)*4.+.5)/5.,(sqrt(clamp((P.y-l.z)/24.,0.,1.))*2.+.5)/3.,k);vG1=texture(uG1,c);vG2=texture(uG2,c).xyz;}\n`;
const giFrag=`uniform vec3 uGiC;varying vec4 vG1;varying vec3 vG2;
vec3 bounce(vec3 n){return mix(vG1.rgb,vec3(dot(vG1.rgb,vec3(.33))),.16)*max(0.,1.+2.*dot(vG2,normalize(n*mat3(viewMatrix))))*uGiC;}\n`;
const PSR=30, U={uPs0:{value:null},uPs1:{value:null},uPm0:{value:new THREE.Matrix4()},uPm1:{value:new THREE.Matrix4()},uPk:{value:0},uPt:{value:0},uVb:{value:new THREE.Vector4(1.4,1.3,2.9,.2)},uCr:{value:[0,1,2,3].map(()=>new THREE.Vector4())},uShT:{value:shT},uShO:{value:V(0,0,1/(SHN*SHC))},uGK:{value:new THREE.Vector4(1,1,1,1)},uGiC:col(),uFd:{value:.0052},uKp:vec(),uKf:vec(),uKu:vec(),uKs:{value:V(1,2.4,.74)},uDr:{value:new THREE.Vector4(.12,.25,0,0)},uDw:{value:0},uBh:{value:new THREE.Vector2(.42,1.75)},uCm:{value:new THREE.Matrix3()},uCb:{value:new THREE.Vector4()},uCw:{value:new THREE.Vector4()},uWp:{value:new THREE.Vector4()},uWu:vec(),uWe:{value:new THREE.Vector4(1,0,1,0)},uWa:{value:new THREE.Vector4(0,0,0,1)},uWg:{value:0},uWz:vec(),uGL:{value:giL},uG1:{value:gi1},uG2:{value:gi2},uTp:vec(),uTk:{value:0},uN:{value:NT},uT:{value:0},uTh:{value:.6},uSd:vec(),uMd:vec(),uHA:col(),uHS:col(),uZe:col(),uSC:col(),uAC:col(),uHm:col(),uNi:{value:0},uHp:vec(),uHd:vec(),uHx:vec(),uHi:{value:0},uCar:{value:1},uCamb:{value:1}};
const hazeFn=`uniform vec3 uSd,uHA,uHS;vec3 hazeCol(vec3 d){float s=max(dot(d,uSd),0.);return mix(uHA,uHS,s*s*s)+uHS*pow(s,24.)*.45;}`;
const C=THREE.ShaderChunk;
C.fog_pars_vertex=`#ifdef USE_FOG\nvarying vec3 vFogW;\n#endif`;
C.fog_vertex=`#ifdef USE_FOG\nvFogW=mvPosition.xyz*mat3(viewMatrix);\n#endif`;
C.fog_pars_fragment=`#ifdef USE_FOG\nuniform float fogDensity;varying vec3 vFogW;${hazeFn}
vec3 toneMapped(vec3 c){\n#ifdef TONE_MAPPING\nreturn toneMapping(c);\n#else\nreturn c;\n#endif\n}\n#endif`;
C.fog_fragment=`#ifdef USE_FOG\n{float L=length(vFogW);vec3 D=vFogW/L;float q=fogDensity*L;float f=(1.-exp(-q*q))*clamp(1.-D.y*1.1,.25,1.);
gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(toneMapped(hazeCol(D)),1.)).rgb,f);}\n#endif`;
// The shadow map holds the car only. Plants and rocks have a baked map of their own (leafsh.js), which sways with the wind and eases into gBK, the soft shade set by
// each terrain material. Both maps see the sun as a parallel projection, so one matrix leads from the coordinates of one to the other.
const leafSh=`#ifndef HAS_BK\nfloat gBK=1.;\n#endif\n#ifdef HAS_PS
uniform highp sampler2DShadow uPs0,uPs1;uniform highp mat4 uPm0,uPm1;uniform float uPk,uPt;
float psTap(highp sampler2DShadow t,vec3 c,float i){const float d=.45/PSN;c.xy=c.xy*.5+vec2(mod(i,2.),floor(i*.5+.01))*.5;return(texture(t,c+vec3(-d,-d*.4,0.))+texture(t,c+vec3(d*.4,-d,0.))+texture(t,c+vec3(d,d*.4,0.))+texture(t,c+vec3(-d*.4,d,0.)))*.25;}
float psOne(highp sampler2DShadow t,highp mat4 m,vec3 s,float I,float far){vec3 c=(m*vec4(s,1.)).xyz;vec2 e=abs(c.xy-.5)*2.;float k=far*(1.-smoothstep(.66,.97,max(e.x,e.y)));if(k<=0.||c.z>=1.)return gBK;c.z-=.0005;
  float i=floor(uPt);return mix(gBK,mix(1.,mix(psTap(t,c,i),psTap(t,c,i+1.),uPt-i),I),k);}
float plantSh(vec3 s,float I){float f=1.-smoothstep(32.,49.,length(vViewPosition));return uPk<=0.?psOne(uPs0,uPm0,s,I,f):uPk>=1.?psOne(uPs1,uPm1,s,I,f):mix(psOne(uPs0,uPm0,s,I,f),psOne(uPs1,uPm1,s,I,f),uPk);}
#else\nfloat plantSh(vec3 s,float I){return gBK;}\n#endif\n`.replace('PSN',mobile?'1024.':'1536.');
C.shadowmap_pars_fragment=C.shadowmap_pars_fragment.replace('return mix( 1.0, shadow, shadowIntensity );','vec2 sEd=abs(shadowCoord.xy-.5)*2.; return plantSh(shadowCoord.xyz,shadowIntensity)*mix( 1., mix(1.,shadow,shadowIntensity), frustumTest?1.-smoothstep(.55,.96,max(sEd.x,sEd.y)):0. );').replace('float getShadow(',leafSh+'float getShadow(');
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:U,
  vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
  fragmentShader:`varying vec3 d;uniform sampler2D uN;uniform vec3 uZe,uMd,uAC;uniform float uNi,uT;${hazeFn}
  float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  void main(){vec3 n=normalize(d);float y=max(n.y,0.),s=max(dot(n,uSd),0.),m=max(dot(n,uMd),0.);
  vec3 c=mix(hazeCol(n),uZe,smoothstep(.02,.75,y));
  if(uNi>.01){vec3 p=n*110.,q=floor(p);float h=h3(q);vec3 o=fract(p)-.5-(vec3(h3(q+7.),h3(q+13.),h3(q+19.))-.5)*.5;
    float st=step(.968,h)*smoothstep(.22,.0,length(o))*(.5+.5*sin(uT*2.+h*900.))*smoothstep(.04,.3,y);
    float mw=smoothstep(.42,.75,texture2D(uN,n.xz*.35+.2).r)*exp(-pow(dot(n,normalize(vec3(.75,.35,-.3)))*3.2,2.));
    c+=uNi*(vec3(.9,.95,1.1)*st*(1.+3.*fract(h*77.))+vec3(.02,.02,.036)*mw);
    float disc=smoothstep(.99925,.9994,m);c+=uNi*vec3(.8,.9,1.)*(disc*(.8+.5*texture2D(uN,n.xy*3.).r)*1.6+pow(m,300.)*.16+pow(m,20.)*.04);}
  c+=vec3(1.,.66,.36)*(pow(s,60.)*.7+smoothstep(.9991,.9995,s)*16.)*(1.-uNi);
  // distant mesas on the horizon
  float az=atan(n.x,n.z)/6.28318; for(float k=0.;k<2.;k++){float r=texture2D(uN,vec2(az*(2.+k),.13+k*.4)).r;
    float top=.012+.030*smoothstep(.44,.47,r)+.022*smoothstep(.55,.57,r)-k*.012;
    c=mix(c,hazeCol(n)*mix(vec3(.92,.80,.78),vec3(.75,.58,.55),k),smoothstep(.0015,-.0015,n.y-top));}
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),skyMat); sky.frustumCulled=false; sky.renderOrder=5; scene.add(sky);
{ // environment reflections for the car
  const es=new THREE.Scene(), sd=arc(.65,V()); // canyon panorama: banded cliffs with a torn skyline, hazy horizon, clear sky and the sun
  es.add(new THREE.Mesh(new THREE.SphereGeometry(50,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{uN:{value:NT},s:{value:sd}},
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D uN;uniform vec3 s;varying vec3 d;void main(){vec3 n=normalize(d);float az=atan(n.x,n.z)/6.28318,y=n.y,m=pow(max(dot(n,s),0.),3.);
      vec3 c=mix(vec3(1.25,.80,.52),vec3(.36,.56,.80),smoothstep(.02,.65,y)); c+=vec3(1.4,1.,.6)*m*.5+vec3(9.,7.6,5.6)*smoothstep(.990,.997,dot(n,s));
      float r=texture2D(uN,vec2(az*3.,.21)).r, top=.10+.62*abs(n.x)*smoothstep(.34,.60,r)+.10*r;
      vec3 w=mix(vec3(.20,.065,.03),vec3(.72,.30,.15),smoothstep(.38,.62,texture2D(uN,vec2(.4+az*.3,y*.9)).r))*(.55+.9*max(0.,dot(normalize(vec3(-n.x,.3,-n.z)),s))); c=mix(c,w,smoothstep(.012,-.012,y-top));
      c=mix(c,vec3(.50,.21,.105)*(.7+.5*texture2D(uN,n.xz*1.5).r),smoothstep(.0,-.05,y)); gl_FragColor=vec4(c,1.);}`})));
  const pm=new THREE.PMREMGenerator(R); scene.environment=pm.fromScene(es,.0,.1,200).texture; pm.dispose();
}
const hemi=new THREE.HemisphereLight(0xffffff,0xffffff,1), sunL=new THREE.DirectionalLight(0xffffff,1); sunL.castShadow=true; scene.add(hemi);
sunL.shadow.mapSize.setScalar(mobile?1024:2048); sunL.shadow.bias=-.0006; sunL.shadow.normalBias=.03;
Object.assign(sunL.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:1,far:70}); scene.add(sunL,sunL.target);
/* colour keys by sun height: [height, haze away, haze sunward, zenith, light, hemi sky, hemi ground, reflections] */
const KEY=[
 [-.34,[.026,.036,.078],[.036,.048,.095],[.006,.011,.032],[.42,.58,1.0],[.24,.33,.56],[.09,.08,.11],.17],
 [-.13,[.10,.065,.15],[.42,.13,.13],[.02,.028,.085],[.42,.45,.75],[.30,.28,.48],[.16,.10,.12],.22],
 [.00,[.36,.17,.22],[1.30,.42,.17],[.085,.10,.24],[2.4,.85,.30],[.62,.48,.62],[.32,.16,.12],.38],
 [.20,[.66,.32,.22],[1.45,.70,.30],[.15,.24,.38],[4.2,2.35,1.15],[.86,.84,.92],[.60,.32,.22],.62],
 [.55,[.80,.42,.25],[1.05,.66,.38],[.17,.33,.44],[4.1,3.35,2.55],[.76,.86,.92],[.62,.36,.25],.75]].map(k=>k.map((v,i)=>i&&i<7?new THREE.Color(...v):v));
let tod=saved.tod??.60*Math.PI, dark=0, woods=0; const sunV=V(), tc=new THREE.Color(); let lightT=.6;
function daylight(dt){
  tod=(tod+dt*Math.PI/(tod<Math.PI?130:80)*dayRate)%(2*Math.PI); const el=Math.sin(tod), day=tod<Math.PI; lightT=(day?tod:tod-Math.PI)/Math.PI;
  let i=0; while(i<KEY.length-2&&el>KEY[i+1][0]) i++; const a=KEY[i],b=KEY[i+1],f=sstep(a[0],b[0],el), mix=(o,k)=>o.lerpColors(a[k],b[k],f);
  mix(U.uHA.value,1);mix(U.uHS.value,2);mix(U.uZe.value,3); U.uHA.value.multiply(GV.fogC);U.uHS.value.multiply(GV.fogC);
  if(woods>.01){ const h=U.uHA.value,l=(h.r+h.g+h.b)/3; h.lerp(tc.setRGB(l*.78,l*1.12,l*.66),woods*.75); const q=U.uHS.value,m=(q.r+q.g+q.b)/3; q.lerp(tc.setRGB(m*1.05,m*1.10,m*.62),woods*.6); }
  const fade=sstep(0,.11,Math.abs(el)); mix(tc,4); sunL.color.copy(tc).multiply(day?GV.sunC:GV.moonC).multiplyScalar(fade*(day?GV.sun*1.08:GV.moon)); U.uSC.value.copy(sunL.color).multiplyScalar(.25);
  mix(hemi.color,5);mix(hemi.groundColor,6);hemi.color.multiply(GV.ambC);hemi.groundColor.multiply(GV.ambC);hemi.intensity=1.45*GV.amb; U.uHm.value.copy(hemi.color).multiplyScalar(hemi.intensity/Math.PI); U.uAC.value.copy(hemi.color).lerp(hemi.groundColor,.5).multiplyScalar(.62*GV.amb);
  scene.environmentIntensity=lerp(a[7],b[7],f)*GV.env*.92;
  arc(tod/Math.PI,U.uSd.value); if(!day){const s=U.uSd.value;arc(lightT,s).multiplyScalar(-1)} U.uMd.value.copy(U.uSd.value).multiplyScalar(-1);
  arc(lightT,sunV); sunV.y=Math.max(sunV.y,.07); sunV.normalize(); U.uTh.value=lightT; U.uNi.value=sstep(.03,-.3,el); dark=sstep(.12,-.1,el); U.uT.value=(U.uT.value+dt)%3600;
}
/* apply the graphics tab */
function gfxApply(){ R.toneMappingExposure=.96*GV.exp; scene.fog.density=U.uFd.value=.0052*GV.fog; U.uGiC.value.copy(GV.giC).multiplyScalar(.80*GV.gi); U.uGK.value.set(GV.ray,GV.ao,GV.sh,GV.rut);
  sunL.shadow.intensity=Math.min(1,GV.sh); const r=11*GV.shR,c=sunL.shadow.camera; if(c.right!==r){c.left=c.bottom=-r;c.right=c.top=r;c.updateProjectionMatrix();sunL.shadow.normalBias=.03*GV.shR} $('vig').style.opacity=Math.min(1,GV.vig*.8); daylight(0); }
gfxApply();
let gfxAt=1e9; function gfxZone(force){ const z=car.p.z; if(!force&&Math.abs(z-gfxAt)<.5) return; gfxAt=z; const s=at(z),w=[0,s.sm,s.rk,s.pl,s.tn,s.o,s.f]; let c=1,d=0; for(let i=1;i<NZ;i++) c-=w[i]; w[0]=Math.max(0,c);
  for(let i=0;i<NZ;i++) d+=Math.abs(w[i]-zW[i]); if(d<.004&&!force) return; let t=0; for(let i=0;i<NZ;i++) t+=w[i]; for(let i=0;i<NZ;i++) zW[i]=w[i]/t; if(force||Object.keys(LOOK.z).length){gfxMix();gfxApply()} }

/* ================= terrain materials ================= */
const litPars=`
#define HAS_BK
#define HAS_PS
float gBK=1.,gSK=0.;uniform sampler2D uShT;uniform vec3 uShO,uKp,uKf,uKu,uKs;uniform vec4 uGK,uCr[4];uniform float uTh,uHi;uniform vec3 uHp,uHd,uHx,uTp;uniform float uTk;
float bakedSh(vec3 P,float oc){vec2 u=(P.xz-uShO.xy)*uShO.z,e=abs(u-.5)*2.;vec2 t=texture2D(uShT,u).rg;float s=t.x,n=texture2D(uN,P.xz*.11).r*.6+texture2D(uN,P.xz*.43).b*.4;
  gSK=clamp(t.y+(n-.5)*.22*smoothstep(0.,.5,t.y),0.,1.);gSK=gSK*gSK*(1.-smoothstep(.80,.98,max(e.x,e.y))); // faint stain that melts into the ground where something stands in the ground
  s=clamp(s+(n-.5)*1.1*smoothstep(0.,.35,s)*(1.-s*.6),0.,1.);return 1.-min(1.,.80*uGK.z)*mix(min(1.,oc*.8),s,1.-smoothstep(.80,.98,max(e.x,e.y)));}
float carAO(vec3 P){vec3 r=P-uKp;float y=dot(r,uKu)+uKs.z;vec2 q=vec2(abs(dot(r,cross(uKu,uKf)))-uKs.x,abs(dot(r,uKf))-uKs.y);if(max(q.x,q.y)>1.)return 0.;
  q+=.35;float d=length(max(q,0.))+min(max(q.x,q.y),0.);return (1.-smoothstep(-.5,.8,d))*smoothstep(-1.3,-.1,y)*(1.-smoothstep(.35,1.1,y))*min(1.,uGK.y);}
float sunVis(vec2 e){return smoothstep(e.x-.035,e.x+.035,uTh)*(1.-smoothstep(e.y-.035,e.y+.035,uTh));}
// one lamp of the pair: s is +1 or -1, uHx points from the middle of the car to the lamp; the axes part a little so the two pools stay apart
float lampOne(vec3 P,vec3 n,float s){vec3 L=uHp+uHx*s-P;float d=length(L);L/=d;float c=dot(-L,normalize(uHd+normalize(uHx)*s*.15));return (smoothstep(.94,.992,c)*.95+.08*smoothstep(.4,.9,c))/(1.+d*d*.0045)*(max(dot(n,L),0.)*.65+.35);}
vec3 headLamp(vec3 P,vec3 n){return vec3(1.,.93,.78)*uHi*(lampOne(P,n,1.)+lampOne(P,n,-1.));}
vec3 tailLamp(vec3 P,vec3 n){vec3 L=uTp-P;float d=length(L);L/=d;return vec3(1.,.035,.012)*uTk*smoothstep(-.3,.55,dot(L,uHd))/(1.+d*d*.13)*(max(dot(n,L),0.)*.7+.3);}\n`;
// far: a light version for distant ground and cliffs, lit by the sun and the sky only; vend: vertex code that knows the world position
/* The bed in the main frame. Water close to the lens is opaque and brings its own picture of the bed (seeStep), so what lies under it gets a cheap dark bed instead of the full
   shading. It is seen only where the cabin cuts the water away. uPl: water level near the lens, from and to along Z, murkiness; uPo: is it on. */
U.uPl={value:new THREE.Vector4(-1e9,0,0,0)};U.uPo={value:0};
const deepFn=`uniform vec3 uAC;uniform vec4 uPl;uniform float uPo;
float deepAt(vec3 P){return uPo>.5&&P.z>uPl.y&&P.z<uPl.z&&distance(P,cameraPosition)<45.?uPl.x-P.y:-1.;}
vec3 deepBed(vec3 P,float d,float vis,float f){ float a=texture2D(uN,P.xz*.33+P.y*.21).r,b=texture2D(uN,P.xz*1.1+P.y*.4).b,t=uPl.w,m=smoothstep(.45,.72,t);
  vec2 q=P.xz*.085; float c=smoothstep(.075,.0,abs(texture2D(uN,q+vec2(uT*.011,uT*.007)).r-texture2D(uN,q*1.13+vec2(.4-uT*.009,uT*.012)).r))*(1.-.8*t)*vis;
  vec3 k=mix(vec3(.30,.135,.07),vec3(.12,.08,.045),f)*(.10+1.5*a*a*1.6)*(.45+1.1*b)*(1.+c*c*2.),w=mix(vec3(.012,.085,.085),mix(vec3(.11,.066,.034),vec3(.055,.046,.02),f),m);
  return mix(w*(.55+.9*a),k,exp(-(d+.2)*mix(.45,2.2,t)))*(uAC+uSC*(.25+.45*vis))*.75; }\n`;
function terrainMat(o){ const{far=false,sink=false,vend='',bk='',occ='occ',flat=false,color='',normal='',vertex='',light='',pars='',vpars='',extra={}}=o;
  const m=new THREE.MeshLambertMaterial({flatShading:flat,...extra});
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,U);
    s.vertexShader=vpars+'attribute vec4 aux;attribute float occ;uniform float uT;varying vec4 vA;varying vec3 vWP;varying float vOc;\n'+giVert+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertex).replace('#include <project_vertex>',
     `#include <project_vertex>\nvA=aux;vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWP=(modelMatrix*wq).xyz;giAt(vWP);vOc=${occ};${vend}`);
    s.fragmentShader='uniform sampler2D uN;uniform vec3 uSC;uniform float uT;varying vec4 vA;varying vec3 vWP;varying float vOc;\n'+litPars+tintFn+giFrag+deepFn+pars+s.fragmentShader
     .replace('void main() {','void main() {\nfloat dpB=deepAt(vWP);\n#ifndef NEARCUT\nif(dpB>.4){gl_FragColor=vec4(deepBed(vWP,dpB,sunVis(vA.xy),clamp(vA.w-1.,0.,1.)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\nreturn;}\n#endif')
     .replace('#include <opaque_fragment>','if(dpB>0.)outgoingLight=mix(outgoingLight,deepBed(vWP,dpB,sunVis(vA.xy),fst),min(1.,dpB*2.5));\n#include <opaque_fragment>')
     .replace('#include <color_fragment>','#include <color_fragment>\nfloat fst=clamp(vA.w-1.,0.,1.);\n'+color)
     .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+normal+(bk?`\ngBK=${bk};`:''))
     .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      reflectedLight.directDiffuse*=sunVis(vA.xy)*max(0.,1.-.22*vOc*uGK.y); if(!receiveShadow)reflectedLight.directDiffuse*=gBK;
      reflectedLight.indirectDiffuse*=mix(.22,.72,vG1.a)*(1.+.9*fst); reflectedLight.indirectDiffuse+=diffuseColor.rgb*bounce(normal); reflectedLight.indirectDiffuse*=max(.04,1.-.80*vOc*uGK.y)*${far?'1.':'(1.-.88*carAO(vWP))'};
      if(fst>0.){ // sunlight broken up by the forest canopy
        vec2 dq=vWP.xz-uSd.xz/max(abs(uSd.y),.3)*sign(uSd.y+1e-4)*vWP.y; float dl=texture2D(uN,dq*.042+uT*.0009).r*.55+texture2D(uN,dq*.15-uT*.0016).r*.45;
        reflectedLight.directDiffuse*=mix(1.,.16+1.5*smoothstep(.49,.60,dl),fst); }
      if(uHi>.01)reflectedLight.directDiffuse+=diffuseColor.rgb*headLamp(-vViewPosition,normal);
${far?'':'      if(uTk>.01)reflectedLight.directDiffuse+=(diffuseColor.rgb*.85+.05)*tailLamp(-vViewPosition,normal);\n'}${light}${sink?'\n{vec3 sk=1.-gSK*vec3(.46,.52,.54);reflectedLight.directDiffuse*=sk;reflectedLight.indirectDiffuse*=sk;}':''}`); };
  m.customProgramCacheKey=()=>color+normal+vertex+light+pars+occ+bk+vend+far+sink; return m;
}
/* big soft blotches of hue over sand and rock, tens of metres wide */
const tintFn=`vec3 macroT(vec2 p){vec2 a=texture2D(uN,p*.0042).rg*.6+texture2D(uN,p*.0105+.37).gr*.4;float u=smoothstep(.34,.66,a.x),v=smoothstep(.36,.64,a.y);
  return mix(mix(vec3(1.20,1.04,.78),vec3(.84,.76,.84),u),mix(vec3(.98,1.10,1.16),vec3(1.16,.84,.70),u),v);}\n`;
/* Fine grain fades to its average with distance; past that point the light versions of the materials take over without a visible step */
const NAV=[0,1,2].map(k=>{let s=0;const d=NT.image.data;for(let i=k;i<d.length;i+=4)s+=d[i];return(s/(d.length/4)/255).toFixed(4)}), FARS=60, FARW=84;
const sandCol=`float nA=texture2D(uN,P*.011).r,nB=texture2D(uN,P*.09).r,nC=mix(texture2D(uN,P*.8).b,${NAV[2]},smoothstep(30.,${FARS}.,length(vViewPosition)));
  vec3 sc=mix(vec3(.56,.165,.075),vec3(.74,.285,.135),smoothstep(.3,.7,nA));
  sc=mix(sc,vec3(.42,.13,.06),smoothstep(.52,.72,nB)*.45);
  float grav=smoothstep(.12,.7,vA.z+nB*.5-.25); sc=mix(sc,vec3(.38,.125,.06)*(.7+nC*.8),grav);
  sc*=macroT(P);
  vec3 cg=vec3(0.); for(int i=0;i<4;i++){vec4 c=uCr[i];if(c.w>0.){vec2 d=P-c.xy;float u=length(d)/c.z;if(u<1.8){u+=(nB-.5)*.22;vec2 e=d/(length(d)+.01);float r=u-1.12,g=(u<1.?4.*u*(1.-u*u):0.)-18.*r*exp(-30.*r*r);cg+=vec3(e.x,0.,e.y)*g*c.w/c.z*.8;sc*=1.-.30*smoothstep(1.,.2,u)*min(1.,c.w*4.);}}}
  float road=clamp(-vA.w,0.,1.),grn=clamp(vA.w,0.,1.);
  sc=mix(sc,vec3(.70,.33,.19)*(.86+.28*nB),road*.8);
  float gm=smoothstep(.90,1.12,grn*.66+nB*.75+nA*.35+nC*.12-.12)*step(.02,grn); sc=mix(sc,mix(vec3(.065,.095,.022),vec3(.20,.20,.055),nC*.8+nB*.3)*(.75+.5*nA),gm);
  sc=mix(sc,vec3(.23,.10,.055),smoothstep(.8,1.,grn)*(1.-gm)*.5);
  if(fst>0.){ float pth=smoothstep(.25,.75,clamp(-vA.z,0.,1.)+(nB-.5)*.7); grav*=1.-fst;
    vec3 soil=mix(vec3(.105,.052,.028),vec3(.235,.125,.066),smoothstep(.3,.7,nB))*(.72+.5*nC), lit_=mix(vec3(.075,.055,.02),vec3(.23,.125,.04),smoothstep(.35,.7,nC));
    vec3 moss=mix(vec3(.030,.066,.012),vec3(.115,.175,.032),nB*.6+nC*.45); sc=mix(sc,mix(mix(lit_,moss,smoothstep(.40,.55,nA*.45+nB*.55)),soil,pth),fst); }
  diffuseColor.rgb=sc*(.80+.4*nC);`, sandNor=`
  { float ds=length(vViewPosition),fd=1.-smoothstep(14.,60.,ds);
    vec4 q=texture2D(uN,P*.035); float ph=dot(P,vec2(1.3,5.2))+q.r*22.; float amp=(1.-grav)*(1.-road)*(1.-gm)*smoothstep(.35,.6,q.g)*fd;
    amp*=FLAT; float w=cos(ph)*.30*amp; vec3 g=vec3(.25*w,0.,w);
    float e=.012; float b0=texture2D(uN,P*.33).r; g.x+=(b0-texture2D(uN,P*.33+vec2(e,0.)).r)*(1.4+grav*5.)*fd; g.z+=(b0-texture2D(uN,P*.33+vec2(0.,e)).r)*(1.4+grav*5.)*fd;
    g-=cg; normal=normalize(normal+(viewMatrix*vec4(g,0.)).xyz); }`;
const sandMat=terrainMat({sink:true,bk:'bakedSh(vWP,vOc)',color:'\nvec2 P=vWP.xz;const float FLAT=1.;'+sandCol,normal:sandNor});
const rockCol=`
  float hy=vWP.y; vec2 wn=texture2D(uN,vec2(vWP.x+vWP.z,vWP.x-vWP.z)*.006).rg;
  float bnd=texture2D(uN,vec2(hy*.021+wn.g*.10,.37)).r, thin=texture2D(uN,vec2(hy*.15+wn.r*.2,.71)).r;
  vec3 rc=mix(vec3(.33,.085,.045),vec3(.66,.235,.115),smoothstep(.33,.6,bnd));
  rc=mix(rc,vec3(.80,.44,.27),smoothstep(.60,.70,bnd)*.8); rc*=.72+.56*thin; rc*=mix(vec3(1.),macroT(vWP.xz+vWP.y*.6),.85);
  float grain=texture2D(uN,vec2(vWP.x+vWP.z*.7,hy+vWP.z*.4)*.25).r, st=texture2D(uN,vec2((vWP.x+vWP.z)*.045,hy*.007)).r;
  grain=mix(grain,${NAV[0]},smoothstep(38.,${FARW}.,length(vViewPosition))); rc*=.70+.6*grain; rc=mix(rc,rc*vec3(.42,.36,.38),smoothstep(.55,.75,st)*vA.z*.8);
  rc=mix(rc,vec3(.10,.115,.04)*(.6+grain),clamp(vA.w,0.,1.)*smoothstep(.46,.68,st)*.72);
  if(fst>0.){ rc*=mix(vec3(1.),vec3(.62,.66,.62),fst); float mv=texture2D(uN,vec2((vWP.x+vWP.z)*.05,hy*.035)).r*.62+grain*.38; // wet rock under moss
    rc=mix(rc,mix(vec3(.022,.052,.010),vec3(.10,.165,.03),grain)*1.05,smoothstep(.36,.50,mv)*fst*.94); }
  diffuseColor.rgb=rc;
  float tun=smoothstep(1.3,2.,vA.x); if(tun>0.){ // glowing mineral veins inside tunnels
    vec2 vp=vec2(vWP.z*.021+hy*.012,hy*.035+vWP.x*.02); float vn=abs(texture2D(uN,vp).r-.5);
    totalEmissiveRadiance+=tun*vec3(.10,.95,.80)*(smoothstep(.014,.0,vn)*1.1+smoothstep(.09,.0,vn)*.10)*smoothstep(.42,.62,texture2D(uN,vp*.6+.4).g); }`;
const rockDef={bk:'mix(1.,bakedSh(vWP,vOc),.45)',flat:true,occ:'occ+.60*(1.-smoothstep(-.35,.45,position.y))',color:rockCol}, wallDef={flat:true,color:rockCol+' ',extra:{side:THREE.DoubleSide}}, rockMat=terrainMat(rockDef), wallMat=terrainMat(wallDef);
// light versions: wide blotches come from the vertices, no ripples, craters, car shadow or grain
const sub=(s,L)=>{for(const[a,b]of L){if(!s.includes(a)) throw Error('far material: '+a);s=s.replace(a,b)}return s}, vLod=s=>s.replace(/texture2D\(uN,([^;]*?)\)\.(rg|gr|r)/g,'textureLod(uN,$1,0.).$2');
const sandFar=terrainMat({far:true,sink:true,bk:'bakedSh(vWP,vOc)',vpars:'uniform sampler2D uN;varying vec4 vMc;\n'+vLod(tintFn),vend:'vMc=vec4(macroT(vWP.xz),textureLod(uN,vWP.xz*.011,0.).r);',pars:'varying vec4 vMc;\n',
  color:'\nvec2 P=vWP.xz;'+sub(sandCol,[['texture2D(uN,P*.011).r','vMc.w'],[/mix\(texture2D\(uN,P\*\.8\)[^;]*;/.exec(sandCol)[0],NAV[2]+';'],['macroT(P)','vMc.rgb'],[/  vec3 cg=vec3\(0\.\);[^\n]*\n/.exec(sandCol)[0],'']])});
const rockFarCol=sub(rockCol,[['vec2 wn=texture2D(uN,vec2(vWP.x+vWP.z,vWP.x-vWP.z)*.006).rg;','vec2 wn=vWn;'],['macroT(vWP.xz+vWP.y*.6)','vMc'],['texture2D(uN,vec2(vWP.x+vWP.z*.7,hy+vWP.z*.4)*.25).r',NAV[0]],[/grain=mix\([^;]*;/.exec(rockCol)[0],'']]),
  rockFarV={far:true,vpars:'uniform sampler2D uN;varying vec3 vMc;varying vec2 vWn;\n'+vLod(tintFn),pars:'varying vec3 vMc;varying vec2 vWn;\n',vend:'vMc=macroT(vWP.xz+vWP.y*.6);vWn=textureLod(uN,vec2(vWP.x+vWP.z,vWP.x-vWP.z)*.006,0.).rg;',color:rockFarCol},
  rockFar=terrainMat({...rockDef,...rockFarV}), wallFar=terrainMat({...wallDef,...rockFarV}), sandMid=terrainMat({sink:true,bk:'bakedSh(vWP,vOc)',color:'\nvec2 P=vWP.xz;const float FLAT=1.;'+sandCol,normal:sandNor}); // sandMid: the same sand, for strips the car shadow map does not reach
const lodFade=`
  { float zf=aux.z; ANC if(zf!=0.){ vec2 ic=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xz; float D=distance(ic,cameraPosition.xz);
    if(zf>400.) transformed*=1.-smoothstep((zf-500.)*.70,zf-500.,D);
    else if(zf>0.){ float f=1.-clamp((D/zf-.58)/.40,0.,1.); transformed=D<zf*.99?mix(an,transformed,smoothstep(anc.w*.65,anc.w*.65+.35,f)):vec3(0.); }
    else if(D<-zf*.99) transformed=vec3(0.); } }`;
/* a colour noise mask over all greenery: groves drift from olive to blue-green, every plant has its own shade, and
   the crown itself is uneven; bark varies separately between grey, reddish and dark */
/* Solid parts carry the vector from their axis (stm, w=1): a tree's trunk is made thicker or thinner by the ratio of its x and z scale.
   Leaves carry the vector to their stem (w=0): close to the lens and near the middle of the view they fold into the stem. */
const thick=`
  if(stm.w>.5&&dot(stm.xyz,stm.xyz)>0.){ float tk=pow(length(instanceMatrix[0].xyz)/length(instanceMatrix[2].xyz),5.)-1.; transformed+=stm.xyz*tk; an+=stm.xyz*tk*step(.5,anc.w); }`;
/* Nothing from outside shows inside the cabin. cabD: metres from a world point to the cabin, a box that narrows upwards (uCb, uCw), negative inside.
   uCm turns the world into the axes of the body with its lean. Below the sills the tub in cabin.js does the same for everything at once. */
const cabCut=`uniform mat3 uCm;uniform vec4 uCb,uCw;
float cabD(vec3 P){ vec3 p=(P-uKp)*uCm; p.y+=uKs.z; float k=clamp((p.y-uCb.z)/(uCb.w-uCb.z),0.,1.);
  return max(max(abs(p.x)-mix(uCw.x,uCw.y,k),max(p.z-mix(uCw.z,uCw.w,k),uCb.x-p.z)),max(p.y-uCb.w,uCb.y-p.y))-.035; }
`;
/* What stands between the lens and the car gets a torn opening. The noise lives in the world, not on the screen: it sits on the leaf
   or the stone itself, so the edge keeps changing as the camera moves. No tint and no rim, the thing itself just ends there.
   The opening is the outline of the car itself: the line of sight through a point has to pass the box around the car (uVb: half sizes with
   a margin, w: its centre above car.p), and the point has to be in front of it. Wherever the car is in the frame, nothing else opens up.
   Besides that, what almost touches the lens (NEARL) goes away: it matters when the camera flies into the crown of a tree.
   For the same reason plants also open up along a cylinder from the lens to the car.
   A loose stone (STONECUT) opens only when it really hides the car: it looks about as big as the car from the lens
   and its top reaches the line of sight to the middle of the car.
   A trunk (SOLIDCUT) gets the same opening, but never shows its dark inside through it: its far wall is not drawn near the lens. */
const cutPars=cabCut+`uniform vec4 uVb;
float tearN(vec3 Q){return textureLod(uN,Q.xz*.12+Q.y*vec2(.09,.06),2.).r*.52+textureLod(uN,Q.zy*.31+Q.x*vec2(.15,.19),2.).g*.32+textureLod(uN,Q.xy*.8+Q.z*vec2(.6,.45),1.).b*.16;}
`;
const nearCut=`
  #ifdef NEARCUT
  if(cabD(vWP)<0.)discard;
  { vec3 Q=vWP,vs=cross(uKu,uKf),vc=cameraPosition-uKp-uKu*uVb.w,vd=Q-cameraPosition; float L=length(vd);
    vec3 a0=vec3(dot(vc,vs),dot(vc,uKu),dot(vc,uKf))/uVb.xyz,b0=vec3(dot(vd,vs),dot(vd,uKu),dot(vd,uKf))/uVb.xyz; // the box becomes a unit ball
    float tc=-dot(a0,b0)/dot(b0,b0),o=(1.-smoothstep(.75,3.1,length(a0+b0*max(tc,0.))))*smoothstep(0.,.5,(tc-1.)*length(b0)),nl=1.-smoothstep(NEARL*.33,NEARL,L);
    #ifdef STONECUT
    o*=vCv.x; nl*=vCv.y;
    #endif
    o=max(o,nl);
    #ifdef SOLIDCUT
    float ax=clamp(-dot(vd,vc)/dot(vc,vc),0.,1.); o=max(o,(1.-smoothstep(.7,2.6,length(vd+vc*ax)))*smoothstep(0.,.5,(tc-1.)*length(b0))); // a cylinder from the lens to the car
    if(vSol>.5&&dot(normalize(vNormal),normalize(vViewPosition))<-.12)discard;
    #endif
    if(o>0.){ float lv=clamp(log2(max(tc,1.)),0.,5.),l0=floor(lv),n=mix(tearN(Q*exp2(l0)*1.5),tearN(Q*exp2(l0)*3.),lv-l0); // the closer to the lens, the smaller the hole and the finer its edge
      n=clamp((n-.5)*3.2+.5,0.,1.); float d=n-(o*1.75-.30),a=clamp(d/max(fwidth(d),.02)+.5,0.,1.); if(a<.02||L<.4)discard; diffuseColor.a=a; } else diffuseColor.a=1.; }
  #endif`;
const stoneV=`
  vCv=vec2(1.);
  #ifdef USE_INSTANCING
  { vec3 ic=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz; float ir=length(instanceMatrix[0].xyz),ih=length(instanceMatrix[1].xyz);
    float near=distance(uKp,cameraPosition)/max(distance(ic,cameraPosition)-ir*.5,.3); // how much bigger it looks than next to the car
    vec3 cl=uKp+vec3(0.,uVb.w,0.)-cameraPosition; float at=clamp(dot(ic-cameraPosition,cl)/dot(cl,cl),0.,1.);
    float over=(ic.y+ih*.95-cameraPosition.y-cl.y*at)/(uVb.y*max(at,.2)); // its top against the line of sight to the middle of the car
    vCv=vec2(smoothstep(.75,1.05,min(ir/(uVb.x*1.2),ih/uVb.y)*near)*smoothstep(-.3,.15,over),smoothstep(.4,.8,min(ir,ih))); }
  #endif`;
const cutRock=(o,st)=>{const m=terrainMat({...o,color:o.color+nearCut,pars:cutPars+(st?'varying vec2 vCv;\n':''),...(st&&{vpars:'uniform vec3 uKp;uniform vec4 uVb;varying vec2 vCv;\n',vertex:stoneV})}); m.defines={NEARCUT:'',NEARL:'1.0',...(st&&{STONECUT:''})}; m.alphaToCoverage=true; return m}, rockNear=cutRock(rockDef,1), wallNear=cutRock(wallDef);
const plantTint=`
  { vec2 wp=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xz; float id=fract(sin(dot(floor(wp*7.),vec2(12.9898,78.233)))*43758.5453),i2=fract(id*17.31),
      in1=texture2D(uN,(wp+position.xz*.45+position.y*.30)*.055+.3).r, a=clamp(.5+(texture2D(uN,wp*.014).r-.5)*2.4+(id-.5)*.85+(in1-.5)*1.5,0.,1.), b=clamp(.5+(texture2D(uN,wp.yx*.023+.6).r-.5)*1.8+(i2-.5)*.95+(in1-.5)*.7,0.,1.);
    vec3 lf=a<.5?mix(vec3(1.50,1.10,.46),vec3(1.),a*2.):mix(vec3(1.),vec3(.52,.86,1.25),a*2.-1.); lf*=mix(vec3(1.26,1.22,.90),vec3(.60,.68,.64),b); lf=mix(lf,vec3(1.95,.86,.42),step(.955,fract(id*5.7))*.7);
    vec3 bk=mix(mix(vec3(1.22,1.28,1.36),vec3(1.24,.82,.58),clamp(a*1.2-.1,0.,1.)),vec3(.52,.52,.56),i2*.75)*(.72+.56*in1);
    vColor.rgb*=mix(bk,lf,smoothstep(-.05,.09,(color.g-color.r)/(color.g+color.r+.002))); }`;
const leafLight=`{ vec3 Ls=normalize((viewMatrix*vec4(uSd.y>0.?uSd:-uSd,0.)).xyz); float thr=pow(max(dot(normalize(vViewPosition),-Ls),0.),2.)*.55+.12; reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.1,1.15,.5)*uSC*thr*sunVis(vA.xy); }`;
/* The car presses low plants down and parts them. uPr (pressStep in grass.js) is a map of the ground around the car: g is how hard a spot
   is pressed, ba the way out from under the body. A leaf reads it at its own root, so it moves as a whole; trunks and tall crowns stay. */
const PRN=128, PRC=.25, pushV=`
  { vec3 rw=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz; vec2 rd=rw.xz-uKp.xz;
    if(dot(rd,rd)<196.&&abs(rw.y-uKp.y)<6.&&!(stm.w>.5&&dot(stm.xyz,stm.xyz)>0.)){ mat3 im=mat3(instanceMatrix); vec3 lr=transformed+stm.xyz*(1.-stm.w); float hg=lr.y*length(im[1]);
      vec4 pt=texture2D(uPr,(rw.xz+(im*lr).xz)/${(PRN*PRC).toFixed(1)}); float pk=pt.g*(1.-smoothstep(2.4,3.6,hg))*step(-.3,hg);
      if(pk>0.){ vec2 o=(pt.ba*255.-128.)/127.*.8*pk; o+=vec2(sin(uT*17.+rw.x*3.+lr.z*2.),cos(uT*15.+rw.z*3.+lr.x*2.))*.16*pk*(1.-pk)*uPw; // it trembles while it stands up again
        vec3 w=vec3(o.x,0.,o.y)*smoothstep(0.,.7,hg); transformed+=vec3(dot(im[0],w)/dot(im[0],im[0]),0.,dot(im[2],w)/dot(im[2],im[2])); transformed.y*=1.-.80*pk; } } }`;
// the phase of the sway repeats every 256 m, the step in which the origin of the plant pools moves
const leafDef={bk:'mix(.74,bakedSh(vWP,0.),clamp(vOc*1.7,0.,1.))',occ:'.62*(1.-smoothstep(0.,.75,transformed.y*length(instanceMatrix[1].xyz)))*step(-.5,transformed.y)',flat:false,vpars:'attribute vec4 anc,stm;uniform sampler2D uN,uPr;uniform vec3 uKp;uniform float uPw;\n',pars:cutPars,extra:{side:THREE.DoubleSide,vertexColors:true},normal:`normal=normalize(vNormal);`,color:' ',
  light:leafLight,vertex:lodFade.replace('ANC','vec3 an=anc.xyz;'+thick)+plantTint+`
  { vec3 ip=instanceMatrix[3].xyz; vec3 tp=transformed; float hh=max(tp.y,0.)+length(tp.xz)*.6; float ph=uT*1.7+(ip.x+ip.z)*.4908739;
    transformed.x+=sin(ph)*.012*hh*hh*.5; transformed.z+=cos(ph*.8)*.010*hh*hh*.5; transformed.y+=sin(ph*2.3+tp.x*2.)*.03*length(tp.xz); }`+pushV};
const leafMat=terrainMat(leafDef), leafNear=terrainMat({...leafDef,color:nearCut,vpars:leafDef.vpars+'varying float vSol;\n',pars:leafDef.pars+'varying float vSol;\n',vertex:leafDef.vertex+'\n  vSol=stm.w;'}); leafNear.defines={SOLIDCUT:'',NEARCUT:'',NEARL:'1.7'}; leafNear.alphaToCoverage=true; // the second one only for plants around the camera
// waves around the car: height and foam, filled in by the simulation
const WN=mobile?96:128, hWD=new Uint16Array(WN*WN*2), hWT=new THREE.DataTexture(hWD,WN,WN,THREE.RGFormat,THREE.HalfFloatType), wU=new THREE.Vector4(0,0,1,0); hWT.wrapS=hWT.wrapT=THREE.RepeatWrapping;hWT.minFilter=hWT.magFilter=THREE.LinearFilter;hWT.needsUpdate=true; U.uWH={value:hWT};U.uWO={value:wU};
// lamps under water: place and strength (below zero for a tail lamp), then the car's direction and how many there are
U.uLs={value:Array.from({length:12},()=>new THREE.Vector4())};U.uLd={value:new THREE.Vector4()};
const waveFn=`uniform sampler2D uWH;uniform vec4 uWO;
  float waveK(vec2 p){vec2 d=abs(p-uWO.xy)*uWO.z;return uWO.w*(1.-smoothstep(.37,.48,max(d.x,d.y)));}
  vec2 waveAt(vec2 p){return texture2D(uWH,p*uWO.z+${(.5/WN).toFixed(6)}).rg;}
  float waveLow(vec2 p){return .25*(waveAt(p+vec2(.3,.3)).r+waveAt(p+vec2(-.3,.3)).r+waveAt(p+vec2(.3,-.3)).r+waveAt(p-vec2(.3,.3)).r)*waveK(p);}\n`;
// lily pads ride the same waves as the water surface
const padMat=terrainMat({bk:'bakedSh(vWP,0.)',flat:false,vpars:'attribute vec4 anc;\n'+waveFn,extra:{side:THREE.DoubleSide,vertexColors:true},normal:`normal=normalize(vNormal);`,vertex:lodFade.replace('ANC','vec3 an=anc.xyz;')+`
  { vec4 pw=modelMatrix*instanceMatrix*vec4(position,1.); transformed.y+=((sin(pw.x*.9+uT*1.3)+sin(pw.z*.7-uT*1.1))*.018+waveLow(pw.xz))/length(instanceMatrix[1].xyz); }`});
// shafts of light under the canopy: quads stretched along the sun ray and turned to the camera
const rayMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:U,
  vertexShader:`attribute vec4 aux;uniform vec3 uSd;varying vec2 q;varying float k;varying vec4 vA;void main(){vA=aux;q=position.xy;vec3 c=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float s=length(instanceMatrix[0].xyz);
    vec3 A=normalize(vec3(uSd.x,max(uSd.y,.35),uSd.z)),V=cameraPosition-c,S=normalize(cross(A,V));vec3 w=c+A*position.y*9.+S*position.x*s;float L=length(w-cameraPosition);k=smoothstep(3.,11.,L)*(1.-smoothstep(45.,80.,L))*smoothstep(.12,.45,uSd.y);
    q.x=position.x*2.;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`uniform sampler2D uN;uniform vec3 uSC;uniform float uT;varying vec2 q;varying float k;varying vec4 vA;${litPars}
  void main(){float n=texture2D(uN,vec2(q.x*.09+vA.w*.37+uT*.002,vA.w*.61)).r;float a=pow(max(1.-abs(q.x),0.),1.4)*smoothstep(.38,.66,n)*smoothstep(-.52,.15,q.y)*smoothstep(1.,.3,q.y);
    gl_FragColor=vec4(uSC*vec3(1.,.95,.76)*a*k*sunVis(vA.xy)*.15*uGK.x,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
const crystalMat=new THREE.MeshBasicMaterial({color:new THREE.Color(.25,2.4,2.0),fog:false});
/* What lies under the water is a picture of the bed, the stones and the car, looked up along the bent ray and dimmed by its way through the water. aux.z says how
   murky the water is: 0 clear, .45 an oasis lake, 1 silt. The picture is drawn into a corner of the canvas before the main frame and copied, like the mirrors: copying
   in the middle of a frame breaks the depth of smoothed edges on some GPUs, and the water flashed in white squares behind the leaves. Plants are left out of it, so they do
   not leak into the water either. The mirrors and water further than SEEF go without it and get a painted bed. uSee: is the picture there, 0, one pixel of the screen.
   uWh: wheel hubs and radii. uSm: the shadow map of the car, uSk: is it there, bias, map widths per metre, strength. */
const SEEF=80, SEES=mobile?.5:.75, seeB=new THREE.Vector2(), seeV=new THREE.Frustum(), seeM=new THREE.Matrix4(), seeS=new THREE.Sphere(); let seeT=null, seeOk=false;
U.uSeeT={value:null};U.uSee={value:new THREE.Vector4(0,0,0,0)};U.uWh={value:Array.from({length:6},()=>new THREE.Vector4())};U.uSm={value:null};U.uSmM={value:sunL.shadow.matrix};U.uSk={value:new THREE.Vector4()};
function seeWater(_r,_s,c){ const m=sunL.shadow.map,b=sunL.shadow.camera; U.uSm.value=m?.texture??null; U.uSk.value.set(m?1:0,.0012,1/(b.right-b.left),sunL.shadow.intensity); U.uSee.value.x=seeOk&&c===cam?1:0; waterMat.uniformsNeedUpdate=true; } // all water shares one material
function seeStep(){ seeOk=false; U.uPo.value=0; let z0=1e9,z1=-1e9; seeV.setFromProjectionMatrix(seeM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  for(const c of chunks.values()) for(const m of c.grp.children) if(m.material===waterMat){ m.updateWorldMatrix(true,false); /* a new strip has not been drawn yet */ seeS.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld); if(seeS.distanceToPoint(cam.position)<SEEF&&seeV.intersectsSphere(seeS)){z0=Math.min(z0,seeS.center.z-seeS.radius);z1=Math.max(z1,seeS.center.z+seeS.radius)} }
  if(z1<z0) return; const pr=R.getPixelRatio(); R.getDrawingBufferSize(seeB); const W=Math.floor(seeB.x*SEES),H=Math.floor(seeB.y*SEES); U.uSee.value.z=1/seeB.x;U.uSee.value.w=1/seeB.y; if(W<2||H<2) return;
  if(!seeT||seeT.image.width!==W||seeT.image.height!==H){ seeT?.dispose(); seeT=new THREE.FramebufferTexture(W,H); seeT.minFilter=seeT.magFilter=THREE.LinearFilter; U.uSeeT.value=seeT }
  const off=[],hide=o=>{ if(o.visible){ o.visible=false; off.push(o) } }, bed=[sandMat,sandMid,sandFar,rockMat,rockNear,rockFar,wallMat,wallNear,wallFar], keep=new Set([carG,loadG,trackM,heapM,hemi,sunL,sunL.target]);
  for(const[k,c]of chunks){ keep.add(c.grp); if((k+1)*CH<z0||k*CH>z1) hide(c.grp); else for(const o of c.grp.children) if(!bed.includes(o.material)) hide(o) }
  for(const o of scene.children) if(!keep.has(o)) hide(o); carG.traverse(o=>{ if(o.material?.blending===THREE.AdditiveBlending) hide(o) });
  const sh=R.shadowMap.autoUpdate; R.shadowMap.autoUpdate=false; R.setViewport(0,0,W/pr,H/pr);R.setScissor(0,0,W/pr,H/pr);R.setScissorTest(true);
  try{ R.render(scene,cam); R.copyFramebufferToTexture(seeT); seeOk=true } finally{ R.setScissorTest(false);size0();R.shadowMap.autoUpdate=sh; for(const o of off) o.visible=true }
  const z=cam.position.z,L=lakeNear(z)||streamNear(z); if(L){ const e=L.stream?8.5:58; U.uPl.value.set(L.lvl,L.zc-e,L.zc+e,L.tur); U.uPo.value=1 } }
// outlines of the car left on the water: a segment; birth, how far it spreads, distance of the outline from the segment, strength; a circle around all of them and is there any
const RPN=mobile?28:40, RLIFE=5.5; U.uRp={value:Array.from({length:RPN},()=>new THREE.Vector4())};U.uRq={value:Array.from({length:RPN},()=>new THREE.Vector4(0,0,0,0))};U.uRn={value:new THREE.Vector4(0,0,0,0)};
const waterMat=new THREE.ShaderMaterial({defines:{RPN,RLIFE:RLIFE.toFixed(1)},transparent:true,side:THREE.DoubleSide,depthWrite:false,uniforms:U,
  vertexShader:`${waveFn}attribute vec3 dep;attribute vec4 aux;varying vec3 vD;varying vec4 vA;varying vec3 w,vp;varying float vH;uniform float uT;void main(){vD=dep;vA=aux;vec3 p=position;w=(modelMatrix*vec4(p,1.)).xyz;
    p.y+=(sin(w.x*.9+uT*1.3)+sin(w.z*.7-uT*1.1))*.018*clamp(dep.x*2.,0.,1.);vH=waveLow(w.xz)*smoothstep(.0,.16,dep.x);p.y+=vH;w.y+=vH;vec4 m=modelViewMatrix*vec4(p,1.);vp=m.xyz;gl_Position=projectionMatrix*m;}`,
  fragmentShader:`uniform sampler2D uN;uniform vec3 uZe,uSC,uAC;uniform float uT,uFd;varying vec3 vD;varying vec4 vA;varying vec3 w,vp;varying float vH;uniform vec4 uLs[12],uLd;uniform vec2 uBh;${litPars}${cabCut}${hazeFn}${waveFn}
  vec2 grad(vec2 p){float e=.014,h=texture2D(uN,p).r;return vec2(h-texture2D(uN,p+vec2(e,0.)).r,h-texture2D(uN,p+vec2(0.,e)).r);}
  float web(vec2 p){float a=texture2D(uN,p+vec2(uT*.011,uT*.007)).r,b=texture2D(uN,p*1.13+vec2(.4-uT*.009,uT*.012)).r;return smoothstep(.075,.0,abs(a-b));}
  // a lamp below the surface: the view ray bends on the ripples, the spot spreads and turns green with the length of its way through the water
  vec3 sunkLamps(vec3 V,vec2 g,float tur){ g=g*2.2+(grad(w.xz*.21+vec2(uT*.021,-uT*.017))+grad(w.zx*.47-vec2(uT*.03,uT*.024))*.6)*1.5; vec3 T=refract(V,normalize(vec3(g.x,1.,g.y)),.752),o=vec3(0.);
    for(int i=0;i<12;i++){ if(float(i)>=uLd.w)break; vec4 l=uLs[i]; vec3 P=l.xyz-w,D=l.w<0.?-uLd.xyz:uLd.xyz; float R=length(P); if(R>5.)continue; float s=max(dot(P,T),0.),b=.09+.26*s; vec3 q=P-T*s; float r2=dot(q,q);
      float core=exp(-r2/(b*b))*.022/(b*b)*smoothstep(-.05,.5,dot(-T,D)),halo=exp(-sqrt(r2+.03)*2.6)*.30*smoothstep(-.75,.65,dot(-P,D)/max(R,.05));
      o+=abs(l.w)*(core+halo)*exp(-(s+R*.35)*vec3(2.6,.42,.42)*(.4+1.33*tur))*(l.w<0.?vec3(1.6,.05,.02):vec3(.75,.92,1.)); }
    return o; }
  uniform sampler2D uSeeT,uSm;uniform vec4 uSee,uSk,uWh[6];uniform highp mat4 uSmM,projectionMatrix;uniform vec4 uRp[RPN],uRq[RPN],uRn;uniform vec4 uVb;
  #include <packing>
  // the picture is tone mapped already: back to light
  vec3 seen(vec2 u){ vec3 c=texture2D(uSeeT,clamp(u,.001,.999)).rgb; c=mix(pow(c*.9478672986+.0521327014,vec3(2.4)),c*.0773993808,vec3(lessThanEqual(c,vec3(.04045))));
    c=clamp(mat3(.643038,.059269,.005962,.311187,.931436,.063929,.045775,.009295,.930118)*c,0.,.97); vec3 a=1.-.983729*c,b=.0245786-.432951*c; c=(-b+sqrt(max(b*b+4.*a*(.000090537+.238081*c),0.)))/(2.*a);
    return max(mat3(1.764741,-.147028,-.036337,-.675778,1.160252,-.162436,-.088963,-.013224,1.198773)*c,0.)*.6/toneMappingExposure; }
  // 1 in the sun, 0 in the shadow of the car; r: how soft, metres
  float carSun(vec3 P,float r){ vec3 c=(uSmM*vec4(P,1.)).xyz; vec2 e=abs(c.xy-.5)*2.; float k=uSk.x*(1.-smoothstep(.7,.97,max(e.x,e.y))); if(k<=0.||c.z>=1.)return 1.; c.z-=uSk.y; float s=0.;
    for(int i=0;i<12;i++){ float a=float(i)*2.39996,q=sqrt((float(i)+.5)/12.)*r*uSk.z; s+=step(c.z,unpackRGBAToDepth(texture2D(uSm,c.xy+vec2(cos(a),sin(a))*q))); } return mix(1.,s/12.,k*uSk.w); }
  // a ray against a box around the car (h: half sizes, y0: middle above the ground under the wheels): where it goes in and out
  vec2 hull(vec3 o,vec3 d,vec3 h,float y0){ vec3 a=cross(uKu,uKf); o-=uKp; vec3 O=vec3(dot(o,a),dot(o,uKu)+uKs.z-y0,dot(o,uKf)),D=vec3(dot(d,a),dot(d,uKu),dot(d,uKf)); D+=vec3(lessThan(abs(D),vec3(1e-4)))*2e-4; vec3 p=(-h-O)/D,q=(h-O)/D,m=min(p,q),M=max(p,q); return vec2(max(max(m.x,m.y),m.z),min(min(M.x,M.y),M.z)); }
  // outlines of the car on the water (ripStep in water.js): each one stays where it came off, lingers, then spreads and falls apart.
  // P, W: the point and how far noise and waves bend it, more with age; wd: half width; tear: 0..1, where the line is torn
  float outlines(vec2 P,vec2 W,float wd,float tear,float aa){ float s=0.; for(int i=0;i<RPN;i++){ vec4 a=uRp[i],q=uRq[i]; float g=(uT-q.x)/RLIFE; if(q.w<=0.||g<0.||g>1.)continue; vec2 b=a.zw-a.xy,o=P+W*(.30+.90*g)-a.xy;
      float d=abs(length(o-b*clamp(dot(o,b)/max(dot(b,b),1e-4),0.,1.))-q.z-q.y*g*(.35+.65*g)); if(d>.2)continue; float te=fract(tear+q.x*.37); te=abs(te*2.-1.); // every outline is torn in other places
      s=max(s,smoothstep(wd+aa,wd*.3,d)*smoothstep(.16+.50*g,.34+.52*g,te)*(1.-g*g)*smoothstep(0.,.04,g)*q.w); } return s; }
  void main(){ vec2 aw=fwidth(w.xz); /* derivatives do not work inside branches */ if(vD.x+vH<-.02||cabD(w)<0.)discard; vec3 dv=w-cameraPosition;float L0=length(dv);vec3 V=dv/L0; float nearK=1.-smoothstep(20.,90.,L0);
    float churn=vD.z*exp(-vD.y*vD.y*.045);
    vec2 g=grad(w.xz*.033+vec2(uT*.010,uT*.006))*1.1+grad(w.zx*.085+vec2(-uT*.016,uT*.013))*.9*(.4+.6*nearK)+grad(w.xz*.27+vec2(uT*.03,-uT*.05))*(.35*nearK+churn*1.6);
    // rings spreading from the falls
    float ring=sin(vD.y*3.2-uT*5.)*exp(-vD.y*.16)*vD.z; g*=mix(.22,.62,nearK)*clamp(-V.y*5.+.25,.25,1.);
    g*=1.5; float wF=0.,wC=0.,wK=waveK(w.xz); vec2 wS=vec2(0.);
    if(wK>.001){ vec2 c=waveAt(w.xz); wS=vec2(waveAt(w.xz-vec2(.2,0.)).r-waveAt(w.xz+vec2(.2,0.)).r,waveAt(w.xz-vec2(0.,.2)).r-waveAt(w.xz+vec2(0.,.2)).r)*2.5*wK; g+=wS*2.1+grad(w.xz*.4+vec2(uT*.05,-uT*.04))*min(1.,length(wS)*2.+c.g)*1.2; wF=c.g*wK; wC=smoothstep(.05,.16,c.r)*smoothstep(.12,.5,length(wS))*wK; }
    vec3 n=normalize(vec3(g.x,1.,g.y)); vec3 r=reflect(V,n); r.y=abs(r.y)+.02;
    float fst=clamp(vA.w-1.,0.,1.),vis=sunVis(vA.xy)*(1.-.55*fst),F=.025+.975*pow(1.-clamp(dot(-V,n),0.,1.),4.2); float dC=distance(w,uKp),dp=max(vD.x+vH,0.);
    // wheels stir up the silt; clouds of it drift in the murky places
    float tur=clamp(vA.z*(1.+(texture2D(uN,w.xz*.05+uT*.004).r-.5)*.6*smoothstep(0.,.3,vA.z))+min(wF,1.)*.30,0.,1.), sh=dC<16.?carSun(w+vec3(n.x,0.,n.z)*.35,.10+.22*tur):1., ao=dC<6.?carAO(w):0.;
    vec3 lit=uAC*(1.-.62*ao)+uSC*(.30*(.35+.65*sh)+.70*vis*sh);
    // reflected canyon walls with strata, then sky above them
    float az=abs(r.x)/(abs(r.z)+.2), band=texture2D(uN,vec2(r.y*.9+w.z*.004,.37)).r; vec3 wall=mix(vec3(.30,.10,.055),vec3(.62,.27,.15),smoothstep(.4,.62,band))*(uAC*.9+uSC*.45);
    vec3 sk=mix(mix(mix(hazeCol(normalize(r)),uZe*1.7,.55),uZe*1.25,smoothstep(.02,.5,r.y)),wall,smoothstep(1.05,.15,r.y/(.25+.9*min(az,1.))*.8)*.8); sk=mix(sk,mix(vec3(.05,.085,.025),vec3(.17,.24,.08),band)*(uAC+uSC*.5),fst*.78);
    if(dC<9.){ vec2 h=hull(w,normalize(r),vec3(uKs.x*.95,(uBh.y-uBh.x)*.5,uKs.y*.9),(uBh.x+uBh.y)*.5); sk=mix(sk,uAC*.20+uSC*.03,.88*smoothstep(0.,.7,min(h.y,6.)-max(h.x,0.))); } // the car darkens its own reflection
    vec3 ext=tur<.45?mix(vec3(.62,.13,.10),vec3(2.0,.52,.46),tur/.45):mix(vec3(2.0,.52,.46),mix(vec3(6.2,7.0,9.5),vec3(7.6,6.6,9.),fst),(tur-.45)/.55);
    vec3 T=refract(V,n,.752),T0=refract(V,vec3(0.,1.,0.),.752); float s=dp/max(-T.y,.5),gk=uSee.x*(1.-smoothstep(${SEEF-30}.,${SEEF-5}.,L0)),cau=smoothstep(.03,.30,dp)*vis*(1.+.6*fst)*sh*nearK*(1.-.75*tur); { vec2 c=(w+T*s).xz; float a=web(c*.085+n.xz*.03),b=web(c.yx*.19+n.xz*.05+.3); cau*=a*a*1.5+b*b*.7-.22; } /* bright threads, a little darker between them */ vec3 down=exp(-min(dp,3.)*ext*.45)*(1.-.35*(1.-exp(-dp*2.2)));
    vec3 bed=mix(vec3(.62,.30,.16),vec3(.30,.20,.11),fst)*(.75+.5*texture2D(uN,w.xz*.33).r)*(uAC+uSC*(.30+.70*vis))*(1.+cau*.8)*down;
    if(gk>0.){ float sv=min(dp/max(-V.y,.2),4.); vec3 Q=w+V*sv+((T-T0)*1.4+(T0-V)*.30)*min(s,2.); vec3 d=normalize(Q-cameraPosition);
      // no bending where the bent ray would meet the car above the water; under it the way through the water ends at the wheel or the body
      float st=1.; if(dC<9.){ vec2 h=hull(cameraPosition,d,vec3(uVb.x,uVb.y,uVb.z)*1.04,uKs.z+uVb.w); st=1.-smoothstep(-.15,.10,min(h.y,L0-.1)-max(h.x,0.)); Q=mix(w,Q,st); vec3 D=mix(V,T,st),a=cross(uKu,uKf);
        for(int i=0;i<6;i++){ vec4 q=uWh[i]; if(q.w<=0.)break; vec3 o=w-q.xyz,e=D; o+=a*dot(o,a)*1.2; e+=a*dot(e,a)*1.2; float A=dot(e,e),B=dot(o,e),X=B*B-A*(dot(o,o)-q.w*q.w); if(X>0.){ float t=(-B-sqrt(X))/A; if(t>-.2)s=min(s,max(t,0.)); } }
        h=hull(w,D,vec3(uKs.x*.8,(uBh.y-uBh.x)*.5,uKs.y*.9),(uBh.x+uBh.y)*.5); if(h.y>max(h.x,0.))s=min(s,max(h.x,0.)); }
      vec4 c1=projectionMatrix*viewMatrix*vec4(Q,1.),c0=projectionMatrix*viewMatrix*vec4(w,1.); vec2 z=1./uSee.zw,u=gl_FragCoord.xy*uSee.zw+(c1.xy/c1.w-c0.xy/c0.w)*.5; vec3 b=seen(u);
      float bl=smoothstep(.15,.9,tur)*min(s,.6)*projectionMatrix[1][1]*.10/L0; if(bl*z.y>.7){ vec2 e=vec2(bl*z.y/z.x,bl); b=(b+seen(u+e*vec2(.9,.4))+seen(u+e*vec2(-.4,.9))+seen(u-e*vec2(.9,.4))+seen(u+e*vec2(.4,-.9)))*.2; } // silt blurs what it hides
      bed=mix(bed,b*(1.+cau*2.4)*down,gk); }
    vec3 abs3=exp(-s*ext); vec3 body=mix(mix(vec3(.010,.17,.20),vec3(.03,.36,.35),exp(-dp*1.1)),mix(vec3(.40,.235,.115),vec3(.20,.165,.065),fst),smoothstep(.45,.72,tur)); vec3 k=body*(1.-mix(abs3.ggg,abs3,.35)*.97)*lit;
    k*=clamp(1.+dot(wS,normalize(uSd.xz+1e-4))*1.5*sign(uSd.y)*(.5+.5*vis),.45,1.9); // slopes facing the light are brighter
    float shore=mix(1.,smoothstep(0.,.05,dp),gk); k=mix(k,sk,F*.80*shore); bed*=abs3*(1.-F*.80*shore);
    vec3 S=normalize(uSd.y>-.01?uSd:-uSd); float sp=max(dot(normalize(r),S),0.); k+=uSC*vis*sh*shore*(pow(sp,420.)*22.+pow(sp,40.)*.22);
    if(uLd.w>.5) k+=sunkLamps(V,g,tur);
    // shore foam: two bands that breathe with the depth, plus white water below the falls
    float nz=texture2D(uN,w.xz*.21+vec2(uT*.02,-uT*.013)).b, nw=texture2D(uN,w.xz*.06+vec2(-uT*.03,uT*.02)).r;
    float edge=smoothstep(.11,.0,abs(dp-.05-.05*sin(uT*.9+nw*9.)))*.9+smoothstep(.07,.0,abs(dp-.24-.07*sin(uT*.7+nw*12.)))*.55;
    float foam=clamp(edge*(1.-.55*fst)*smoothstep(.38,.62,nz),0.,1.); float wh=churn*smoothstep(.30,.62,nw*.6+nz*.45+churn*.22)+vD.z*smoothstep(.3,.9,ring)*.25; foam=clamp(foam+wh,0.,1.);
    if(uRn.w>0.&&distance(w.xz,uRn.xy)<uRn.z){ vec2 q=w.xz; vec4 a=texture2D(uN,q*.13+vec2(uT*.004,0.)),b=texture2D(uN,q.yx*.37-vec2(0.,uT*.007));
      vec2 W=(vec2(a.r,a.g)-.5)*1.5+(vec2(b.r,b.g)-.5)*.7+(vec2(b.b,nz)-.5)*.10+clamp(wS,-.8,.8)*.7; // the waves of the car bend them too
      float th=smoothstep(.32,.70,texture2D(uN,q*.29+.6).r); foam=max(foam,outlines(q,W,.010+.075*th*th,texture2D(uN,q*.17+.37).r*1.6+b.b*.5,.6*max(aw.x,aw.y))*.82*smoothstep(0.,.06,dp)); }
    if(wF+wC>.01){ float l1=texture2D(uN,w.xz*.31+n.xz*.05).r,l2=texture2D(uN,w.xz*.83+vec2(.3,uT*.01)).b,lace=1.-abs(l1*1.3+l2*.7-1.)*3.2; float a=clamp(wF+wC*.6,0.,1.); foam=clamp(foam+smoothstep(1.02-a*1.15,1.35-a*.95,lace*.75+l2*.3+a*.25)*min(1.,a*1.8),0.,1.); }
    foam*=shore; k=mix(k,vec3(.93,.96,.94)*lit,foam*.88); bed*=1.-foam*.88; float glo=mix(1.,clamp((1.-abs3.g)*1.2+foam,0.,1.),gk); k+=mix(vec3(.05,.3,.3),vec3(.34,.24,.13),smoothstep(.45,.72,tur))*headLamp(vp,vec3(0.,1.,0.))*.4*glo; if(uTk>.01) k+=tailLamp(vp,vec3(0.,1.,0.))*.45*glo; // clear water does not catch the light, the bed does
    float q=L0*uFd; q=1.-exp(-q*q); k=mix(k,hazeCol(V)*(1.-abs3*(1.-F*.80)*(1.-foam*.88)*gk),q)+bed*mix(1.-q,1.,gk); // the picture of the bed has its haze already
    k=clamp(k,0.,50.); gl_FragColor=vec4(k,mix(max(foam*.9,mix(.35,1.,smoothstep(0.,.45,dp)))*smoothstep(-.02,.05,dp),1.,gk));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
const fallMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:U,
  vertexShader:`attribute vec3 fuv;attribute vec2 ffx;varying vec3 u,w,nn;varying vec2 fx;uniform float uT;void main(){u=fuv;fx=ffx;vec3 p=position;float a=uT*3.+fuv.y*1.4+fuv.x*9.+ffx.y*2.;p.x+=sin(a)*.07;p.z+=cos(a*.83)*.09*(.3+abs(fuv.x-.5));
    nn=normalMatrix*normal;w=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`uniform sampler2D uN;uniform vec3 uSC,uAC,uSd;uniform float uT,uFd;varying vec3 u,w,nn;varying vec2 fx;uniform vec3 uKp,uKs;
  ${cabCut}${hazeFn.replace('uSd,','')}
  void main(){ if(cabD(w)<0.)discard; float X=u.x*u.z*.115+fx.y*.137, sy=u.y; // long fast streaks, finer breakup, falling clumps
    float a=texture2D(uN,vec2(X*1.9,sy*.016-uT*.20)).r,b=texture2D(uN,vec2(X*4.7+.3,sy*.034-uT*.42)).b,c=texture2D(uN,vec2(X*.8+.6,sy*.045-uT*.36)).r;
    float ed=min(u.x,1.-u.x)*2., tear=smoothstep(.0,.55,ed+(a-.5)*1.1+(b-.5)*.45-fx.x*.1);
    float s=clamp(smoothstep(.36,.68,a*.55+b*.45)*.75+smoothstep(.55,.72,c)*.4+fx.x*.75,0.,1.);
    vec3 lit=uAC*1.2+uSC*.62; vec3 k=mix(vec3(.16,.47,.52),vec3(.96,.985,.98),s)*lit;
    vec3 d=w-cameraPosition;float L0=length(d);vec3 V=d/L0; k+=uSC*pow(max(dot(V,uSd),0.),6.)*.35*s;               // backlit glow
    float q=L0*uFd;k=mix(k,hazeCol(V),1.-exp(-q*q));
    float al=tear*mix(.30,.96,s)*(1.-.45*smoothstep(.62,.74,texture2D(uN,vec2(X*1.2+.8,sy*.022-uT*.25)).g)); gl_FragColor=vec4(k,al);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
