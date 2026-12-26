/* ================= car model ================= */
// Modelled in metres: +Z forward, +X left, y=0 is the ground at rest. COM sits at COMY.
let COMY=.74;
const carG=new THREE.Group(); scene.add(carG);
/* Tyre under load. tyD: direction to the ground in the frame of the tyre and the squash in tyre units (radius .5625).
   The rubber near the ground is pressed onto its plane, squeezed between it and the rim; what is lost in height goes sideways. */
const tyreDef=`attribute vec4 tyD;
vec3 tyre(vec3 p){ if(tyD.w<.0005) return p; float r=length(p.yz),t=clamp((r-.365)/.190,0.,1.),P=.5625-tyD.w; vec2 u=p.yz/r,d=normalize(tyD.yz+1e-5); float c=dot(u,d);
  float q=dot(vec3(p.x,u*.5625),tyD.xyz)-P,k=smoothstep(0.,.03,tyD.w),e=.5*(q+sqrt(q*q+.0012*k*k)),a=smoothstep(.30,1.,c); vec3 o=p; o-=tyD.xyz*e*pow(t,.85);
  o.x+=sign(p.x)*tyD.w*a*(.95*pow(4.*t*(1.-t),.6)+.30*t)*smoothstep(0.,.14,abs(p.x)); o-=tyD.xyz*max(0.,dot(o,tyD.xyz)-P); return o; }
`, tyreNrm=`{ vec3 a=normalize(abs(objectNormal.x)<.8?cross(objectNormal,vec3(1.,0.,0.)):cross(objectNormal,vec3(0.,1.,0.))),b=cross(objectNormal,a),o=tyre(position); objectNormal=normalize(cross(tyre(position+a*.004)-o,tyre(position+b*.004)-o)); }`;
const soilFrag=`
  { float ang=atan(vLp.y,vLp.z)/6.28318, rr=length(vLp.yz), s1=textureLod(uN,vec2(ang*3.,vLp.x*.9+rr*.8),0.).r, s2=textureLod(uN,vec2(ang*4.,vLp.x*2.+rr*1.7+.3),0.).b, gap=smoothstep(.56,.51,rr);
    dM=vSl.x*smoothstep(.22,.72,vSl.x*.5+s1*.75-.20+gap*.20); mM=smoothstep(1.04-vSl.y,1.20-vSl.y,s1*.70+s2*.30+gap*.10+.06)*step(.02,vSl.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.47,.225,.125),vec3(.21,.145,.085),vSl.w)*(.75+.5*s2),dM*.80);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.27,.105,.045),vec3(.070,.040,.022),vSl.w)*(.55+.9*s2),mM*.97); diffuseColor.rgb*=1.-.38*vSl.z; }`;
/* rims: dust settles in the barrel and around the hub, mud sticks as splashes from the tyre edge inwards; faces of the spokes stay cleaner */
const rimFrag=`
  { float r=length(vLp.yz),an=atan(vLp.z,vLp.y); vec2 q=vec2(an*.42+vLp.x*.6,r*1.1); float s0=texture2D(uN,q*1.3+.17).r,s1=texture2D(uN,vLp.yz*1.9+vLp.x).b,s2=texture2D(uN,vLp.zy*4.3+vLp.x*2.).b;
    float lip=smoothstep(.20,.35,r),deep=1.-smoothstep(-.02,.13,vLp.x),pl=max(lip*.75,deep); float n=s0*.5+s1*.35+s2*.15;
    dM=vSl.x*(.62+.38*pl)*(.62+.75*smoothstep(.32,.68,n)); float th=1.-vSl.y*(1.05+.45*pl); mM=smoothstep(th-.05,th+.10,n+.22*lip)*smoothstep(0.,.06,vSl.y); dM=min(dM,.9)*(1.-mM);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.47,.225,.12),vec3(.22,.155,.09),vSl.w),dM); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.27,.105,.045),vec3(.070,.040,.022),vSl.w)*(.6+.8*s2),mM*.95); diffuseColor.rgb*=1.-.25*vSl.z; }`;
/* brake discs: the pads keep them bare, so no dirt at all. Fine circular grooves, a drilled pattern and a dark worn edge on the swept ring */
const discFrag=`
  { float r=length(vLp.yz),a=atan(vLp.z,vLp.y),sw=smoothstep(.128,.134,r); float gr=texture2D(uN,vec2(r*9.,.37)).r*.6+texture2D(uN,vec2(r*31.,.71)).b*.4;
    float t=a/6.28318*12.+(r-.134)*7.,q=abs(fract(t)-.5),h=0.; for(int i=0;i<3;i++){float R=.154+.027*float(i),d=length(vec2((fract(t+float(i)*.33)-.5)*R*.5236,r-R));h=max(h,1.-smoothstep(.0045,.0065,d));}
    float face=sw*step(abs(abs(vLp.x+.05)-.0145),.0035); diffuseColor.rgb*=mix(1.,.74+.52*gr,sw)*(1.-.92*h*face)*(1.-.45*smoothstep(.226,.232,r)); }`;
/* dirt on the body. uDr: mud, dust, wash, tone (0 red sand, 1 forest earth). Mud climbs from the sills as a noise
   threshold: solid below, torn into spots above, smeared backwards by the wind; water eats it away along drip lines. */
const cabFn=`uniform vec4 uCb,uCw,uWp,uWa,uWe;uniform vec3 uWu;uniform float uWg;
float cabIn(vec3 p,vec3 n){ // 1 on seats, dash and the inner side of the shell; the cabin is a tapered box
  float k=clamp((p.y-uCb.z)/(uCb.w-uCb.z),0.,1.),w=mix(uCw.x,uCw.y,k),zf=mix(uCw.z,uCw.w,k),d=max(max(abs(p.x)-w,max(p.z-zf,uCb.x-p.z)),max(p.y-uCb.w,uCb.y-p.y));
  vec3 to=normalize(vec3(0.,(uCb.y+uCb.w)*.5,(zf+uCb.x)*.5)-p);return max(1.-smoothstep(-.09,-.05,d),(1.-smoothstep(.17,.23,d))*smoothstep(.0,.12,dot(n,to)));}\n`;
/* windscreen: its own dirt level, and a wiper whose blade slides out to follow the edges of the pane, so it cleans nearly all of it.
   uWp: pivot, angle at rest. uWu: fold of the pane in x, its slope in yz. uWe: side edge and top edge as offset and slope.
   uWa: blade angle, how clean the glass was before, stroke (0 at rest, 1 leaves streaks, 2 takes them off), direction */
const glassFrag=`{ vec3 q=vLp-uWp.xyz;float u=dot(q.yz,uWu.yz),ax=abs(q.x),r=length(vec2(q.x,u)),th=atan(u,q.x),on=step(abs(dot(q.yz,vec2(-uWu.z,uWu.y))+ax*uWu.x),.03);
  float ed=pow(pow(max(ax-uWe.y*u,0.)/uWe.x,14.)+pow(max(u-uWe.w*ax,0.)/uWe.z,14.),1./14.),sw=on*smoothstep(1.004,.985,ed)*smoothstep(.045,.07,r)*smoothstep(uWp.w-.03,uWp.w,min(th,3.14159-th));
  float bh=step(0.,(uWa.x-th)*uWa.w),s1=step(.5,uWa.z)*step(uWa.z,1.5),s2=step(1.5,uWa.z),lv=max(uWa.y,max(s1*bh,s2)),sk=texture2D(uN,vec2(r*2.6,.37)).b;
  float gd=uWg*(1.-sw*lv); dM=gd*(.34+.80*n)*.85; float st=smoothstep(.93-.33*gd,1.-.30*gd,B.b*.55+B.r*.35+A.r*.22); mM=st*gd;
  dM=max(dM,sw*(s1*bh+s2*(1.-bh))*(1.-smoothstep(sk*.75-.10,sk*.75+.22,.42))*uWg*(.34+.80*n)*.85); keep=1.; }`;
const bodyFrag=`
  vec3 nO=normalize(cross(dFdx(vLp),dFdy(vLp))),aN=pow(abs(nO),vec3(3.)); aN/=aN.x+aN.y+aN.z; float upO=nO.y;
  { float y=clamp((vLp.y-uBh.x)/(uBh.y-uBh.x),0.,1.);
    vec3 A=texture2D(uN,vec2(vLp.z*.30,vLp.y*1.5)).rgb*aN.x+texture2D(uN,vec2(vLp.z*.30+.3,vLp.x*1.5)).rgb*aN.y+texture2D(uN,vec2(vLp.x*.7+.6,vLp.y*.8)).rgb*aN.z;
    vec3 B=texture2D(uN,vec2(vLp.z*1.3+.2,vLp.y*2.8)).rgb*aN.x+texture2D(uN,vec2(vLp.z*1.3,vLp.x*2.8)).rgb*aN.y+texture2D(uN,vec2(vLp.x*2.4,vLp.y*2.4+.4)).rgb*aN.z;
    float n=smoothstep(.27,.73,A.r*.46+B.r*.40+B.b*.14), sp=0.; for(int i=0;i<3;i++){float d=vLp.z-uWz[i]+.95;sp+=exp(-d*d*2.2);} sp=min(sp,1.)*(1.-y)*smoothstep(.25,.75,abs(vLp.x)/uKs.x);
    float c0=1.-uDr.x, thr=.30+y*1.30-uDr.x*1.12-sp*.45*uDr.x+c0*c0*c0*c0*1.3; mM=smoothstep(thr,thr+.11,n)*smoothstep(0.,.08,uDr.x);
    float inn0=0.; float drip=y*.38+.62*smoothstep(.28,.72,texture2D(uN,vec2((vLp.z+vLp.x)*.75,vLp.y*.13)).r*.6+B.r*.4), e=uDr.z*1.32, keep=smoothstep(e-.20,e-.02,drip); mM*=keep;
    dM=uDr.y*clamp(.20+.42*max(upO,0.)+.34*(1.-y),0.,1.)*(.45+.75*n)*(1.-mM)*keep; INNER
    vec3 du=mix(vec3(.50,.245,.135),vec3(.24,.17,.10),uDr.w), mu=mix(vec3(.255,.098,.043),vec3(.082,.047,.025),uDr.w)*(.62+.85*B.b)*(.85+.3*A.r);
    diffuseColor.rgb=mix(diffuseColor.rgb,du,min(dM,.92)); diffuseColor.rgb=mix(diffuseColor.rgb,mu,mM*mix(.97,.80,y)); GLASSA }
  if(false){}`;
const bodyLight=`{ float lo=1.-smoothstep(.62,1.05,vLp.y),inn=1.-smoothstep(.58,.92,abs(vLp.x)/uKs.x),un=smoothstep(.15,-.8,upO); float k=max(un*.86,lo*inn*.78); k=1.-k*min(1.,uGK.y); reflectedLight.indirectDiffuse*=k;reflectedLight.indirectSpecular*=k;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=k;\n#endif\n }`;
const carPatch=(m,soil)=>{const IN=soil==4; if(IN) soil=0; const GL=m.transparent;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader='uniform vec3 uSd;\n'+giVert+(soil?'attribute vec4 soil;varying vec4 vSl;varying vec3 vLp;\n':'varying vec3 vLp;uniform vec3 uKs;\n')+s.vertexShader.replace('#include <shadowmap_vertex>',THREE.ShaderChunk.shadowmap_vertex.replace(/(vec3 shadowWorldNormal = [^;]*;)/,'$1 shadowWorldNormal*=dot(shadowWorldNormal,uSd)*(uSd.y+1e-4)<0.?-1.:1.;')).replace('#include <project_vertex>',`#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\ngiAt((modelMatrix*q).xyz);}${soil?'vSl=soil;vLp=position;':'vLp=position;\n#ifdef USE_INSTANCING\nvLp=(instanceMatrix*vec4(position,1.)).xyz+vec3(0.,uKs.z,0.);\n#endif\n'}`);
  if(soil==1) s.vertexShader=tyreDef+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+tyreNrm).replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=tyre(position);');
  s.fragmentShader='uniform sampler2D uN;uniform vec4 uGK;uniform vec3 uKs;varying vec3 vLp;\n'+(soil?'varying vec4 vSl;\n':'uniform vec4 uDr;uniform vec2 uBh;uniform vec3 uWz;uniform float uDw;\n'+cabFn)+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat dM=0.,mM=0.;'+(soil==3?discFrag:soil==2?rimFrag:soil?soilFrag:bodyFrag.replace('INNER',GL?glassFrag:'{float ci=1.-cabIn(vLp,nO);dM*=ci;mM*=ci;}').replace('GLASSA',GL?'diffuseColor.a=mix(diffuseColor.a,.96,max(mM,dM*.7));':''))).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.97,max(dM,mM)),.20,'+(soil?'vSl.z*.85':'uDw*.6')+');').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(m.clearcoat?'{vec3 fk=vec3(texture2D(uN,vLp.zy*3.1+vLp.x*2.3).a,texture2D(uN,vLp.xz*3.3+.4).a,texture2D(uN,vLp.xy*3.2+vLp.z*1.9+.7).a)-.5;normal=normalize(normal+fk*.16);}':''))
   .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-.96*max(dM,mM);\n#endif')
   .replace('#include <opaque_fragment>',GL?`{float gF=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.5);vec3 gS=totalSpecular*(1.-max(dM,mM))*2.4;float a0=max(diffuseColor.a,gF*.62),a1=a0+(1.-a0)*clamp(max(gS.r,max(gS.g,gS.b)),0.,.94);outgoingLight=(totalDiffuse*a0+gS)/max(a1,.02);diffuseColor.a=a1;}\n#include <opaque_fragment>`:'#include <opaque_fragment>')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-max(dM,mM);');
  s.fragmentShader='#define HAS_PS\nuniform float uCar,uCamb;\n'+giFrag+s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse*=uCar;reflectedLight.directSpecular*=uCar;reflectedLight.indirectDiffuse*=uCamb*mix(.40,.92,vG1.a);{vec3 gt=mix(vec3(1.),1.25*vG1.rgb/(max(vG1.r,max(vG1.g,vG1.b))+.02),.42)*uCamb*mix(.40,1.,vG1.a);reflectedLight.indirectSpecular*=gt;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=gt;clearcoatSpecularDirect*=uCar;\n#endif\n}reflectedLight.indirectDiffuse+=material.diffuseColor*bounce(normal);\n'+(soil?'':IN?bodyLight.replace('un*.86','un*.45').replace('*.78','*.38'):bodyLight))};m.customProgramCacheKey=()=>'car'+(soil||0)+IN+!!GL+!!m.clearcoat;return m};
const std=(o,soil)=>carPatch(new THREE.MeshStandardMaterial({flatShading:true,side:THREE.DoubleSide,vertexColors:true,...o}),soil);
// paint: metal flakes under a glossy clear coat; bare metal parts are true metals
const mats={paint:carPatch(new THREE.MeshPhysicalMaterial({flatShading:true,side:THREE.DoubleSide,vertexColors:true,metalness:.55,roughness:.46,clearcoat:1,clearcoatRoughness:.10})),dark:std({metalness:.35,roughness:.55}),copper:std({metalness:1,roughness:.27})};
const glass=carPatch(new THREE.MeshStandardMaterial({fog:false,color:0x0b1a1c,metalness:0,roughness:.03,transparent:true,opacity:.30,side:THREE.DoubleSide,flatShading:false}));
const wipM=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,side:THREE.DoubleSide,metalness:.3,roughness:.5});
const lampF=new THREE.MeshBasicMaterial({color:new THREE.Color(5,6.5,8),fog:false,side:THREE.DoubleSide}), lampR=new THREE.MeshBasicMaterial({toneMapped:false,color:new THREE.Color(.45,.008,.004),fog:false,side:THREE.DoubleSide});
const WHT=0xe2dad0,SIL=0xb8aca0,BRZ=0x9a6a48,TAN=0xb98d68,BLK=0x24262a,GRA=0x3d4248,CPR=0xad7550,OLV=0x5c5540;
class Geo{ constructor(){this.p=[];this.c=[]}
  tri(a,b,c,col){const k=new THREE.Color(col);for(const v of[a,b,c]){this.p.push(...v);this.c.push(k.r,k.g,k.b)}return this}
  poly(col,pts,mir=true){ // a hollow outline is cut properly: a plain fan would lay triangles over each other
    let n=[0,0,0];pts.forEach((a,i)=>{const b=pts[(i+1)%pts.length];n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])}); const m=n.map(Math.abs),ax=m.indexOf(Math.max(...m)),q=pts.map(p=>new THREE.Vector2(...p.filter((_,k)=>k!=ax)));
    let pos=0,neg=0;q.forEach((a,i)=>{const b=q[(i+1)%q.length],d=q[(i+2)%q.length],k=(b.x-a.x)*(d.y-b.y)-(b.y-a.y)*(d.x-b.x);if(k>1e-6)pos++;if(k<-1e-6)neg++});
    if(pts.length>4&&pos&&neg) for(const f of THREE.ShapeUtils.triangulateShape(q,[])) this.tri(pts[f[0]],pts[f[1]],pts[f[2]],col); else for(let i=1;i<pts.length-1;i++)this.tri(pts[0],pts[i],pts[i+1],col);
    if(mir&&pts.some(p=>Math.abs(p[0])>1e-6))this.poly(col,pts.map(p=>[-p[0],p[1],p[2]]),false);return this}
  // extruded side profile [[z,y],...] from x0 to x1
  prism(col,prof,x0,x1,mir=true,edge=col){this.poly(col,prof.map(([z,y])=>[x1,y,z]),mir);this.poly(col,prof.map(([z,y])=>[x0,y,z]),mir);
    prof.forEach(([z,y],i)=>{const[z2,y2]=prof[(i+1)%prof.length];this.poly(edge,[[x0,y,z],[x1,y,z],[x1,y2,z2],[x0,y2,z2]],mir)});return this}
  box(col,x,y,z,w,h,d,mir=false,tp=0){const f=[[z-d/2,y-h/2],[z+d/2,y-h/2],[z+d/2-tp,y+h/2],[z-d/2+tp,y+h/2]];return this.prism(col,f,x-w/2,x+w/2,mir)}
  add(g,col,m){g=g.index?g.toNonIndexed():g;if(m)g.applyMatrix4(m);const k=new THREE.Color(col);const a=g.attributes.position.array;for(let i=0;i<a.length;i+=3){this.p.push(a[i],a[i+1],a[i+2]);this.c.push(k.r,k.g,k.b)}return this}
  // round bar between two points; mirrored by default
  bar(col,a,b,r=.024,mir=true,n=6){ const A=V(...a),B=V(...b),d=B.clone().sub(A),L=d.length(),m=new THREE.Matrix4().compose(A.lerp(B,.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.divideScalar(L)),V(1,1,1));
    this.add(new THREE.CylinderGeometry(r,r,L,n,1,true),col,m); if(mir)this.bar(col,[-a[0],a[1],a[2]],[-b[0],b[1],b[2]],r,false,n); return this}
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.computeVertexNormals();return g}}
/* Each builder fills six material buckets: paint, dark trim, metal accents, glass, headlights, tail lights */
function buildScorpion({gp,gd,gc,gg,gl,gr}){ // named points of the left half
  const N0=[0,1.05,2.28],N1=[.36,1.03,2.24],HB=[.74,1.10,1.86],HL=[.70,.95,1.92],NL=[.34,.90,2.28],
  HC=[.34,1.19,1.55],W0=[0,1.31,1.02],W1=[.60,1.27,.90],F1=[.92,1.33,1.32],F2=[.60,1.17,1.72],
  R0=[0,1.80,.12],R1=[.50,1.76,.04],Q0=[0,1.84,-.62],Q1=[.52,1.78,-.68],T0=[0,1.50,-1.95],T1=[.50,1.47,-1.98],
  S1=[.88,1.22,.86],S2=[.95,1.27,-.66],M1=[1.00,.98,.62],M2=[1.04,.93,-.50],D1=[.80,.76,1.02],B1=[.88,.62,.72],B2=[.92,.60,-.86],
  C1=[.98,1.22,-1.02],C2=[.84,1.36,-1.70],FL=[.70,.98,1.55];
  gp.poly(WHT,[N0,N1,HC]).poly(WHT,[N0,HC,W0]).poly(SIL,[N1,F2,HC]).poly(TAN,[HC,W1,W0]).poly(WHT,[HC,F2,W1])
    .poly(WHT,[F2,F1,W1]).poly(SIL,[F2,HB,F1]).poly(WHT,[N1,HB,F2]).poly(WHT,[W1,F1,S1])
    .poly(TAN,[HB,HL,FL]).poly(BRZ,[HB,FL,F1]).poly(BRZ,[F1,FL,M1]).poly(TAN,[F1,M1,S1]).poly(BRZ,[FL,D1,M1]).poly(BRZ,[D1,B1,M1])
    .poly(WHT,[S1,S2,M1]).poly(SIL,[M1,S2,M2]).poly(TAN,[M1,M2,B1]).poly(BRZ,[B1,M2,B2])
    .poly(TAN,[S2,C1,M2]).poly(BRZ,[M2,C1,B2])
    .poly(WHT,[R0,R1,Q1,Q0]).poly(WHT,[Q0,Q1,T1,T0]).poly(WHT,[Q1,S2,C1]).poly(SIL,[Q1,C1,C2]).poly(WHT,[Q1,C2,T1]);
  // pillars and roof detail
  gd.poly(BLK,[W1,[.68,1.27,.87],[.56,1.75,.0],R1]).poly(BLK,[R1,[.56,1.75,0],[.58,1.76,-.66],Q1]);
  gd.poly(BLK,[S1,[.80,1.0,.8],[.86,1.0,-.6],S2]);
  gc.prism(CPR,[[.10,1.80],[-.10,1.88],[-.55,1.89],[-.62,1.83]],.18,.30).prism(CPR,[[-.70,1.80],[-.78,1.84],[-1.25,1.68],[-1.3,1.62]],.40,.47);
  gd.box(BLK,0,1.86,-.25,.34,.06,.5,false,.08);
  gg.poly(0xffffff,[W0,W1,R1,R0]);
  gd.poly(GRA,[W0,[.0,1.33,1.05],[.62,1.29,.93],W1]);
  // hood vents, seams
  gd.poly(BLK,[[.16,1.222,1.42],[.30,1.215,1.40],[.40,1.262,1.10],[.22,1.275,1.12]]);
  gc.poly(CPR,[[.0,1.066,2.24],[.07,1.066,2.23],[.05,1.20,1.62],[0,1.205,1.62]]);
  // grille, bumper, lights
  gd.poly(BLK,[N0,N1,NL,[0,.90,2.32]]).poly(BLK,[[0,.90,2.30],NL,[.30,.66,2.34],[0,.66,2.38]]);
  for(let i=0;i<4;i++) gd.box(GRA,0,.71+i*.075,2.345-i*.014,.5,.022,.03);
  gp.poly(WHT,[NL,HL,[.44,.62,2.26],[.30,.66,2.36]]).poly(SIL,[[0,.66,2.39],[.30,.66,2.36],[.26,.44,2.24],[0,.44,2.26]]).poly(TAN,[[.30,.66,2.36],[.44,.62,2.26],[.26,.44,2.24]]);
  gc.prism(CPR,[[2.36,.92],[2.40,.88],[2.42,.66],[2.36,.64]],.29,.345).box(CPR,0,.60,2.38,.30,.05,.06);
  gd.poly(BLK,[N1,HB,HL,NL]);
  gl.poly(0xffffff,[[.42,1.015,2.225],[.69,1.075,1.925],[.68,1.045,1.94],[.41,.985,2.24]]).poly(0xffffff,[[.42,.955,2.245],[.54,.97,2.12],[.53,.935,2.13],[.41,.925,2.25]]);
  // chassis, skirts, floor
  gd.prism(BLK,[[2.2,.46],[1.95,.72],[.95,.98],[.95,.42],[1.9,.40]],0,.36).box(BLK,0,.50,-.05,1.5,.2,2.2,false,.05).box(GRA,0,.60,-1.65,.76,.5,1.3,false,.1);
  gd.poly(GRA,[B1,B2,[1.0,.44,-.72],[.98,.44,.62]]).poly(BLK,[[1.0,.44,-.72],[.98,.44,.62],[.62,.38,.6],[.62,.38,-.7]]).poly(BLK,[D1,B1,[.98,.44,.62],[.66,.44,1.0]]).poly(BLK,[D1,[.66,.44,1.0],[.3,.44,1.0],[.3,1.1,1.0],[.7,1.1,1.05]]);
  gd.poly(GRA,[[.93,.80,1.0],[1.12,.60,.30],[1.0,.46,.62]]).poly(BLK,[[.93,.80,1.0],[1.12,.60,.30],[.90,.66,.5]]);
  gd.poly(BLK,[B2,C1,[.6,1.2,-1.05],[.6,.42,-.9],[1.0,.44,-.72]]);
  // rear fenders: faceted shell
  const a=[1.02,.62,-.82],b=[1.40,.80,-.92],c=[1.42,1.22,-.98],d=[1.02,1.30,-.90],e=[1.40,1.50,-1.52],f=[.86,1.53,-1.48],g=[1.38,1.43,-2.32],h=[.82,1.50,-2.36],i=[1.44,1.24,-1.30],j=[1.40,1.27,-2.38];
  gp.poly(WHT,[a,b,c,d]).poly(SIL,[c,e,f,d]).poly(WHT,[e,g,h,f]).poly(TAN,[b,i,c]).poly(BRZ,[c,i,e]).poly(SIL,[i,j,g,e]);
  gd.poly(BLK,[a,b,i,[1.0,1.2,-1.25]]).poly(BLK,[i,j,[.8,1.3,-2.38],[.8,1.24,-1.3]]);
  gc.poly(CPR,[j,g,[1.36,1.42,-2.40],[1.36,1.24,-2.46]]).poly(CPR,[[1.36,1.24,-2.46],[1.36,1.42,-2.40],[.84,1.48,-2.42],[.84,1.28,-2.46]]);
  gr.poly(0xffffff,[[1.33,1.36,-2.452],[1.33,1.40,-2.432],[.92,1.445,-2.445],[.92,1.40,-2.455]]);
  // rear deck: cargo pods, fins, rack
  gd.box(BLK,0,1.50,-2.05,1.0,.12,1.0,false,.05).box(GRA,.27,1.62,-2.05,.34,.2,.8,true,.08).box(BLK,0,1.60,-2.1,.12,.22,.9);
  gd.prism(GRA,[[-1.55,1.50],[-1.75,1.72],[-2.35,1.84],[-2.72,1.66],[-2.66,1.38],[-2.3,1.40]],.56,.80).prism(BLK,[[-1.42,1.52],[-1.62,1.98],[-1.72,1.98],[-1.95,1.66],[-1.95,1.52]],.60,.66);
  gr.poly(0xffffff,[[.62,1.60,-2.71],[.76,1.60,-2.71],[.76,1.47,-2.69],[.62,1.47,-2.69]]);
  gc.prism(CPR,[[-1.15,1.50],[-1.22,1.62],[-1.36,1.62],[-1.45,1.50]],.62,.68);
  gd.poly(BLK,[T0,T1,[.5,.9,-2.3],[0,.9,-2.3]]).box(GRA,0,.86,-2.36,.7,.12,.12).box(BLK,0,.62,-2.36,.5,.3,.06,false,.01);
  for(const x of[.2,-.2]) gc.add(new THREE.CylinderGeometry(.065,.075,.34,8,1,true),CPR,new THREE.Matrix4().makeRotationX(1.35).setPosition(x,1.02,-2.42));
  // mirrors, seats, dash
  // behind the seats: bulkhead with a shelf, a rolled bag and an extinguisher
  gd.prism(BLK,[[-.60,.62],[-.66,1.16],[-.74,1.20],[-1.10,1.20],[-1.10,.62]],0,.62).box(GRA,0,1.215,-.90,1.04,.03,.34).add(new THREE.CylinderGeometry(.095,.095,.62,12),0x54492f,new THREE.Matrix4().makeRotationZ(Math.PI/2).setPosition(-.14,1.32,-.90)).add(new THREE.CylinderGeometry(.055,.055,.30,12),0x7a1e14,new THREE.Matrix4().makeRotationX(Math.PI/2).setPosition(.36,1.29,-.90)); for(const x of[-.34,.06]) gc.add(new THREE.CylinderGeometry(.099,.099,.035,12,1,true),CPR,new THREE.Matrix4().makeRotationZ(Math.PI/2).setPosition(x,1.32,-.90));
  // roll cage and roof lights
  for(const x of[.5,-.5]) gd.add(new THREE.CylinderGeometry(.03,.03,.75,6),BLK,new THREE.Matrix4().makeRotationZ(x>0?.35:-.35).setPosition(x*1.28,1.45,-.62));
  for(const x of[-.3,-.1,.1,.3]) gl.box(0xffffff,x,1.83,.06,.12,.035,.02);
  gd.box(BLK,0,1.83,.03,.86,.06,.05);
}
function buildViper({gp,gd,gc,gg,gl,gr}){ // light sand rail: open cockpit, exposed cage and engine, tall wing
  const A=0xb9d62e,B=0x93b01f,D=0x5f7614,W=0xe9ecdc,K=0x1f2225,G=0x3a3f45,S=0xb9bec2,O=0xff6a1f;
  const a0=[0,.74,2.46],a1=[.20,.72,2.42],a2=[.27,.52,2.32],a3=[0,.46,2.38],b0=[0,1.00,1.40],b1=[.31,.95,1.32],b2=[.44,.72,1.38],b3=[.34,.46,1.40],
   c0=[0,1.19,.74],c1=[.42,1.15,.68],c2=[.68,.94,.64],c3=[.60,.46,.62],k=[.90,.76,.12],d1=[.52,1.14,-.52],d2=[.80,1.00,-.36],d3=[.74,.46,-.56],e1=[.46,1.34,-1.02],e2=[.70,1.05,-1.22],e3=[.66,.60,-1.05];
  gp.poly(A,[a0,a1,b1,b0]).poly(A,[b0,b1,c1,c0]).poly(B,[a1,a2,b2]).poly(A,[a1,b2,b1]).poly(D,[a2,b3,b2]).poly(A,[b1,b2,c2]).poly(B,[b1,c2,c1]).poly(D,[b2,b3,c3]).poly(B,[b2,c3,c2])
    .poly(A,[c1,c2,d2,d1]).poly(A,[c2,k,d2]).poly(B,[c2,c3,k]).poly(D,[c3,d3,k]).poly(B,[k,d3,d2]).poly(A,[d1,d2,e2,e1]).poly(B,[d2,e3,e2]).poly(D,[d2,d3,e3]).poly(W,[a0,[.07,.735,2.45],[.10,1.185,.76],c0]);
  // side radiator pods
  gp.prism(A,[[.05,.62],[.10,.96],[-.55,1.10],[-1.02,1.02],[-1.0,.62]],.80,1.02,true,B); gd.poly(K,[[.80,.66,.085],[1.02,.66,.085],[1.02,.92,.112],[.80,.92,.112]]); for(let i=0;i<3;i++) gd.box(G,.91,.71+i*.075,.115,.20,.018,.02,true);
  // headrest fairing and engine cover
  gp.poly(A,[[0,1.60,-.60],[.20,1.55,-.60],[.12,1.30,-1.62],[0,1.33,-1.62]]).poly(B,[[.20,1.55,-.60],[.26,1.16,-.62],[.16,1.10,-1.60],[.12,1.30,-1.62]]); gd.poly(K,[[0,1.60,-.60],[.20,1.55,-.60],[.26,1.16,-.62],[0,1.10,-.62]]);
  // cage
  const T=.026,P=[[.50,1.08,.70],[.36,1.72,.06],[.38,1.78,-.56],[.56,1.10,-1.08],[.42,.92,-2.05]]; for(let i=0;i<4;i++) gd.bar(K,P[i],P[i+1],T);
  gd.bar(K,[-.36,1.72,.06],[.36,1.72,.06],T,false).bar(K,[-.38,1.78,-.56],[.38,1.78,-.56],T,false).bar(K,[.38,1.78,-.56],[-.56,1.10,-1.08],T).bar(K,[.36,1.72,.06],[-.38,1.78,-.56],.018).bar(K,[.78,1.02,.30],[.38,1.75,-.25],.022).bar(K,[.38,1.78,-.56],[.44,1.22,-1.95],.022).bar(K,[.44,1.22,-1.95],[.42,.60,-2.10],.022).bar(K,[-.44,1.22,-1.95],[.44,1.22,-1.95],T,false).bar(K,[-.42,.60,-2.10],[.42,.60,-2.10],T,false);
  gd.bar(O,[.60,.50,.62],[.62,.50,-.62],.035).bar(K,[.30,.50,2.36],[.42,.98,2.20],.022).bar(K,[-.42,.98,2.20],[.42,.98,2.20],.022,false).bar(K,[.42,.98,2.20],[.38,.94,1.60],.018);
  gp.poly(A,[[0,1.80,.05],[.34,1.76,.04],[.36,1.82,-.52],[0,1.86,-.54]]); gd.poly(K,[[0,1.79,.05],[.34,1.75,.04],[.36,1.81,-.52],[0,1.85,-.54]]);
  gg.poly(0xffffff,[[0,1.19,.74],[.42,1.15,.68],[.40,1.38,.46],[0,1.43,.50]]);
  // floor, nose wing
  gd.prism(K,[[2.3,.47],[1.4,.44],[-1.2,.44],[-2.05,.56],[-2.05,.70],[1.4,.60]],0,.34).box(K,0,.47,-.1,1.3,.06,1.6);
  gp.prism(W,[[2.36,.60],[2.02,.70],[1.98,.68],[2.30,.57]],.24,.78,true,D); gp.prism(A,[[2.42,.52],[2.40,.70],[1.96,.82],[1.92,.60]],.76,.79);
  // engine: block, heads, intake stacks, headers
  gd.box(G,0,.82,-1.45,.46,.42,.72,false,.05).box(K,0,.70,-1.95,.34,.34,.34,false,.04); gc.box(S,.20,1.06,-1.42,.16,.14,.62,true,.03);
  for(let i=0;i<3;i++){ gc.bar(S,[.13,1.10,-1.20-i*.20],[.19,1.40,-1.20-i*.20],.045,true,8); gc.bar(CPR,[.27,1.00,-1.22-i*.18],[.44,.94,-1.42-i*.12],.030); }
  gc.bar(CPR,[.44,.94,-1.40],[.42,.98,-1.90],.045,true,8).bar(CPR,[.42,.98,-1.90],[.34,1.24,-2.42],.055,true,8);
  // wing
  gp.prism(A,[[-1.72,1.86],[-1.95,1.93],[-2.34,2.08],[-2.36,2.05],[-1.95,1.88]],0,.98,true,B).prism(W,[[-2.36,2.12],[-2.56,2.26],[-2.58,2.23],[-2.38,2.08]],0,.98,true,W).prism(B,[[-1.62,1.72],[-1.70,1.98],[-2.45,2.34],[-2.66,2.30],[-2.50,1.84]],.98,1.01);
  gd.bar(K,[.42,1.22,-1.95],[.50,1.93,-2.02],.024).bar(K,[.44,1.10,-2.02],[.50,2.02,-2.26],.020);
  gr.poly(0xffffff,[[1.005,1.90,-2.53],[1.005,2.26,-2.665],[.95,2.26,-2.665],[.95,1.90,-2.53]]).box(0xffffff,0,.62,-2.14,.40,.05,.02); 
  gl.poly(0xffffff,[[.205,.735,2.38],[.245,.66,2.36],[.40,.80,1.62],[.335,.89,1.62]]).box(0xffffff,.13,1.86,.07,.16,.06,.03,true); gd.box(K,0,1.83,.05,.62,.03,.05);
}
function buildRhino({gp,gd,gc,gg,gl,gr}){ // three-axle hauler: armoured cab, cargo bed, spare wheel
  const A=0x2f7f96,L=0x68aebc,B=0x1f5d72,D=0x143f50,W=0xe4e2d6,K=0x202327,G=0x3b4046,S=0x8b9095,O=0xe8742a;
  const g0=[0,1.20,3.06],g1=[.62,1.18,2.98],g2=[1.00,1.24,2.60],h0=[0,1.56,2.78],h1=[.62,1.53,2.70],h2=[1.00,1.47,2.40],w0=[0,1.72,2.22],w1=[.74,1.68,2.12],w2=[1.02,1.60,1.92],
   r0=[0,2.36,1.72],r1=[.66,2.32,1.66],r2=[.86,2.20,1.52],q0=[0,2.42,.70],q1=[.68,2.37,.68],q2=[.90,2.23,.66],s2=[1.12,1.62,.62],m1=[1.14,1.30,1.30],m2=[1.16,1.26,.60],d1=[1.02,.92,1.24],d2=[1.04,.90,.56],f=[1.00,1.22,1.90];
  gp.poly(A,[g0,g1,h1,h0]).poly(B,[g1,g2,h2,h1]).poly(L,[h0,h1,w1,w0]).poly(A,[h1,h2,w2]).poly(L,[h1,w2,w1]).poly(B,[g2,f,h2]).poly(A,[h2,f,w2]).poly(B,[f,m1,w2]).poly(A,[w2,m1,s2]).poly(L,[m1,m2,s2]).poly(B,[m1,d1,m2]).poly(D,[d1,d2,m2]).poly(D,[f,d1,m1])
    .poly(L,[r0,r1,q1,q0]).poly(A,[r1,r2,q2,q1]).poly(A,[q2,s2,[.98,2.0,.64]]).poly(B,[q0,q1,[.70,1.5,.55],[0,1.5,.55]]).poly(B,[q1,q2,s2,[.70,1.5,.55]]);
  gp.poly(W,[[.10,1.215,3.045],[.26,1.21,3.03],[.26,1.555,2.755],[.10,1.565,2.775]]).poly(W,[[.10,1.565,2.775],[.26,1.555,2.755],[.28,1.725,2.20],[.10,1.73,2.225]]).poly(W,[[.12,2.375,1.71],[.28,2.36,1.70],[.28,2.41,.70],[.12,2.42,.70]]);
  // pillars, side window frames, glass
  const wm=[.92,1.629,1.99],rm=[.79,2.242,1.57]; gg.poly(0xffffff,[w1,wm,rm,r1]); gd.poly(K,[wm,w2,r2,rm]).poly(K,[[.98,2.0,.64],q2,[.86,2.20,.95],[1.06,1.64,.98],s2]).poly(K,[w0,[0,1.74,2.25],[.76,1.70,2.15],w1]);
  gg.poly(0xffffff,[w0,w1,r1,r0]).poly(0xffffff,[w2,[1.06,1.64,.98],[.87,2.19,.96],r2]);
  // front: grille, winch bumper, bull bar
  gd.poly(K,[g0,g1,[.60,.86,3.02],[0,.86,3.08]]).poly(G,[g1,g2,[.98,.92,2.62],[.60,.86,3.02]]); for(let i=0;i<4;i++) gd.box(S,0,.92+i*.072,3.085-i*.006,.92,.022,.03);
  gp.poly(L,[[0,.86,3.14],[.66,.84,3.06],[.98,.92,2.70],[.92,.64,2.62],[.58,.56,2.98],[0,.56,3.06]]); gc.box(O,.40,.60,3.06,.09,.16,.10,true).box(S,0,.72,3.12,.34,.12,.12);
  gd.bar(K,[.42,.62,3.10],[.40,1.32,3.20],.032).bar(K,[-.40,1.32,3.20],[.40,1.32,3.20],.032,false).bar(K,[-.42,1.02,3.17],[.42,1.02,3.17],.026,false).bar(K,[.40,1.32,3.20],[.60,1.40,2.92],.026);
  // fender flares over every axle
  gp.prism(A,[[1.18,1.22],[1.42,1.68],[1.92,1.80],[2.52,1.76],[2.98,1.42],[2.94,1.32],[2.46,1.68],[1.92,1.71],[1.50,1.60],[1.28,1.20]],.972,1.54,true,L);
  gp.prism(A,[[.02,1.16],[-.26,1.66],[-.70,1.78],[-2.50,1.78],[-2.94,1.62],[-3.14,1.22],[-3.04,1.20],[-2.86,1.54],[-2.48,1.68],[-.72,1.68],[-.36,1.58],[-.08,1.16]],.972,1.54,true,L); gc.prism(O,[[-1.42,1.785],[-1.48,1.83],[-1.72,1.83],[-1.78,1.785]],1.05,1.50);
  // frame, tanks, steps
  gd.prism(K,[[2.95,.72],[2.6,1.0],[-3.0,1.0],[-3.1,.72]],0,.40).box(G,.78,.92,.05,.42,.42,.86,true,.05).box(K,0,1.15,-1.2,1.3,.30,3.4); gc.box(S,.78,.92,.05,.44,.05,.72,true); gd.box(K,1.10,.66,.92,.22,.05,.62,true).bar(K,[1.10,.66,1.16],[1.0,.95,1.16],.018).bar(K,[1.10,.66,.68],[1.0,.95,.68],.018);
  // cargo bed with sloped armour sides
  gd.box(K,0,1.62,-1.32,1.90,.08,3.50); gp.prism(B,[[.36,1.60],[.30,2.02],[-.20,2.12],[-2.86,2.12],[-3.06,1.98],[-3.10,1.60]],.94,1.00,true,L).poly(A,[[0,1.60,-3.10],[.96,1.60,-3.10],[.96,1.98,-3.06],[0,1.98,-3.06]]); for(const z of[-.35,-1.10,-1.85,-2.60]) gd.box(K,1.015,1.86,z,.04,.50,.08,true);
  // load: spare wheel, crates, jerrycans, tarp roll
  const sp=new THREE.TorusGeometry(.44,.17,8,18); gd.add(sp,0x1c1a19,new THREE.Matrix4().makeRotationX(-.18).setPosition(0,2.16,.22)).add(new THREE.CylinderGeometry(.28,.28,.16,10),0x4a4f55,new THREE.Matrix4().makeRotationX(Math.PI/2-.18).setPosition(0,2.16,.22));
  gd.box(G,-.42,1.98,-.72,.86,.62,.80,false,.05).box(0x4d5238,.46,1.92,-.62,.80,.50,.66,false,.04).box(0x54492f,.02,1.90,-1.66,1.55,.46,.78,false,.06); gc.box(O,-.42,2.31,-.72,.70,.04,.10).box(O,.02,2.15,-1.66,1.30,.04,.10); for(let i=0;i<3;i++) gc.box(i==1?W:O,-.62+i*.30,1.93,-2.42,.22,.52,.36,false,.04);
  gd.add(new THREE.CylinderGeometry(.17,.17,.86,10),0x8a7b5a,new THREE.Matrix4().makeRotationZ(Math.PI/2).setPosition(.44,1.84,-2.48));
  // rollover hoop, roof rack, snorkel, exhaust stacks
  gd.bar(K,[.88,1.66,.40],[.76,2.52,.34],.036).bar(K,[-.76,2.52,.34],[.76,2.52,.34],.036,false).bar(K,[.76,2.52,.34],[.92,2.10,-.55],.028); gd.bar(K,[.62,2.50,1.50],[.62,2.54,.74],.022).bar(K,[-.62,2.50,1.50],[.62,2.50,1.50],.022,false).bar(K,[-.62,2.54,.74],[.62,2.54,.74],.022,false).bar(K,[.62,2.36,1.44],[.62,2.50,1.50],.018).bar(K,[.62,2.38,.80],[.62,2.54,.74],.018).box(G,0,2.54,1.10,.80,.12,.46,false,.04);
  for(const x of[-.42,-.14,.14,.42]){gd.box(K,x,2.56,1.52,.20,.13,.08);gl.box(0xffffff,x,2.56,1.566,.15,.085,.01)}
  gd.bar(K,[1.03,1.52,1.98],[.92,2.30,1.56],.045,false,8).box(K,.92,2.36,1.60,.12,.14,.20); gc.bar(S,[.98,1.50,.46],[.98,2.62,.46],.060,true,8); gc.bar(CPR,[.98,2.62,.46],[.98,2.78,.36],.055,true,8);
  gl.poly(0xffffff,[[.66,1.13,2.985],[.96,1.18,2.66],[.955,1.06,2.665],[.655,1.02,3.0]]).poly(0xffffff,[[.66,.98,3.0],[.80,1.0,2.85],[.795,.94,2.85],[.655,.92,3.0]]);
  gr.box(0xffffff,.80,1.72,-3.11,.26,.09,.02,true).box(0xffffff,.80,1.88,-3.09,.26,.04,.02,true); gd.box(G,0,.86,-3.12,1.9,.14,.10).bar(K,[.80,.86,-3.10],[.80,1.60,-3.06],.03);
}
/* wheels: [half track, z, radius, tyre width scale]; bp: body contact points of the left half; pan: fenders and body outlines that stop flying water (water.js); sph: collision spheres along the body */
const SPECS=[
 {id:'scorpion',half:[1.12,2.3],dirt:[.42,1.75],dive:1,name:'Скорпион',ws:[[1.31,1.02],[1.80,.12],[.60,1.27,.90],[.50,1.76,.04]],cab:[[-1.2,.62,1.22,1.76],[.82,.46,.95,.08]],M:1300,I:[1900,2200,900],P:310000,F:12500,mu:1,drag:1,com:.74,build:buildScorpion,wheels:[[1.16,1.66,.56,1],[1.16,-1.66,.56,1]],rim:[0,6,0xd8a27c,0x3b302b,0xb2673f],cal:0xc8281a,pitch:1,cam:1,
  bp:[[.4,.46,2.2],[.95,.5,.5],[.95,.5,-.7],[.45,.45,-2.3],[1.35,1.3,-2.3],[.8,1.1,1.8],[.55,1.8,0],[.55,1.8,-.7],[.7,1.75,-2.5],[1.36,1.25,-1]],pan:[[.84,1.44,[[-.86,.70],[-.95,1.24],[-1.50,1.50],[-2.34,1.44],[-2.40,1.26]]],[0,.66,[[2.36,.46],[2.28,1.04],[1.55,1.19],[1.02,1.31],[.12,1.80],[-.65,1.84],[-1.96,1.50]]],[0,.92,[[2.2,.44],[-2.3,.44]]]],sph:[1.55,0,-1.6],
  heads:[[.56,1.03,2.14,1],[.47,.95,2.22,.5],[.1,1.83,.08,.4],[.3,1.83,.08,.4]],tails:[[1.12,1.42,-2.5,1],[.69,1.53,-2.74,.7]],flame:[.2,1.04,-2.75],ant:[-.68,1.52,-1.75],tower:[.50,.62],ix:.33,stat:[.80,.74,.62]},
 {id:'viper',half:[1.0,2.25],dirt:[.42,1.65],dive:.85,name:'Гадюка',ws:[[1.19,.74],[1.43,.50],[.42,1.15,.68],[.40,1.38,.46]],cab:[[-.60,.50,1.0,1.76],[.62,.35,.64,.06]],M:920,I:[1250,1450,620],P:262000,F:10800,mu:1.06,drag:.74,com:.70,build:buildViper,wheels:[[1.06,1.72,.50,.82],[1.14,-1.46,.60,1.12]],rim:[1,7,0xc9ced6,0x23262b,0xb9c41f],cal:0xc9d21e,pitch:1.24,cam:.94,
  bp:[[.24,.5,2.35],[.78,.58,2.1],[.85,.5,.3],[.8,.5,-.7],[.42,.58,-2.05],[.38,1.78,-.3],[.98,1.95,-2.3],[.5,1.1,-1.8]],pan:[[0,.40,[[2.44,.48],[2.45,.74],[1.40,1.0],[.74,1.19],[.50,1.43]]],[0,.70,[[2.3,.46],[-2.05,.50]]]],sph:[1.5,0,-1.5],
  heads:[[.29,.76,2.10,1],[.13,1.86,.12,.5]],tails:[[.98,2.08,-2.66,1],[0,.62,-2.18,.9]],flame:[.34,1.27,-2.52],ant:[-.42,1.22,-1.95],tower:[.38,.52],ix:.30,stat:[.96,.95,.34]},
 {id:'rhino',rearSteer:.42,half:[1.2,3.0],dirt:[.55,2.35],dive:1.05,name:'Носорог',ws:[[1.72,2.22],[2.36,1.72],[.74,1.68,2.12],[.66,2.32,1.66]],cab:[[.62,.9,1.6,2.34],[.98,.66,2.06,1.62]],M:2500,I:[5600,6400,2100],P:470000,F:22500,mu:.98,drag:1.75,com:1.0,build:buildRhino,wheels:[[1.27,2.14,.64,1.15],[1.27,-.78,.64,1.15],[1.27,-2.22,.64,1.15]],rim:[2,8,0xc8c4ba,0x4c4f52,0xd06a1a],cal:0xe07a1c,pitch:.74,cam:1.3,
  bp:[[.6,.6,3.0],[1.0,.7,2.5],[1.05,.7,.8],[.8,.74,-.8],[.8,.74,-3.0],[1.5,1.7,2.0],[1.5,1.7,-2.6],[.8,2.4,1.5],[.76,2.52,.3],[.95,2.12,-2.8]],pan:[[.97,1.54,[[2.96,1.36],[2.49,1.70],[1.92,1.75],[1.46,1.63],[1.22,1.20]]],[.97,1.54,[[-.02,1.16],[-.31,1.62],[-.71,1.73],[-2.49,1.73],[-2.90,1.58],[-3.10,1.20]]],[0,1.0,[[3.10,.60],[3.06,1.20],[2.78,1.56],[2.22,1.72],[1.72,2.36],[.70,2.42],[.55,1.60],[-3.10,1.62]]],[0,.92,[[3.0,.60],[-3.1,.72]]]],sph:[2.2,.6,-1.0,-2.5],
  heads:[[.80,1.10,2.92,1],[.73,.96,2.96,.5],[.14,2.56,1.60,.5],[.42,2.56,1.60,.5]],tails:[[.80,1.72,-3.16,1],[.80,1.88,-3.14,.55]],flame:[.98,2.80,.32],ant:[-.92,2.10,.10],tower:[.66,.66],ix:.42,stat:[.58,.62,1]}];
// headlight glow
const glowT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const glow=(o,x,y,z,s,c)=>{const g=new THREE.Sprite(new THREE.SpriteMaterial({toneMapped:c!=0xff1206,map:glowT,color:c,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));g.renderOrder=6.5;g.position.set(x,y,z);g.scale.setScalar(s);o.add(g);return g};
const both=(o,[x,y,z],s,c)=>[glow(o,x,y,z,s,c),glow(o,-x,y,z,s,c)], lampsOf=(o,L,s,c)=>L.flatMap(([x,y,z,k])=>(x?both(o,[x,y,z],s,c):[glow(o,x,y,z,s,c)]).map(g=>{g.userData.k=Math.sqrt(k);return g})), seamM=new THREE.LineBasicMaterial({color:0x2b1a12,fog:false,transparent:true,opacity:.42});
/* Halo of a roof lamp. It is a flat picture, so it would cut through the roof and hang inside the cabin: whatever lies under the roof line and behind the windscreen fades out.
   Seen from the front it moves towards the viewer, clear of the pillars. a, b: foot and top of the windscreen as [y,z] */
const roofHalo=(g,[a,b])=>{ const p=g.position,l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[(a[1]-b[1])/l,(b[0]-a[0])/l], u={uHw:{value:new THREE.Vector4(n[0],n[1],(p.y-b[0])*n[0]+(p.z-b[1])*n[1],p.y-b[0]>.3?.05:p.y-b[0])}}; g.material.customProgramCacheKey=()=>'halo';
  g.material.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vHl;\n'+s.vertexShader.replace(/gl_Position\s*=\s*projectionMatrix\s*\*\s*mvPosition;/,`{ vec3 o=modelMatrix[3].xyz,az=normalize(modelMatrix[2].xyz),e=cameraPosition-o; float D=length(e); e/=D; mvPosition.xyz+=mat3(viewMatrix)*e*min(.55*length(modelMatrix[0].xyz),D*.4)*smoothstep(.15,.6,dot(e,az));
      vec3 d=cameraPosition+mvPosition.xyz*mat3(viewMatrix)-o; vHl=vec3(dot(d,normalize(modelMatrix[0].xyz)),dot(d,normalize(modelMatrix[1].xyz)),dot(d,az)); } gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader='uniform vec4 uHw;varying vec3 vHl;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=max(smoothstep(.02,.16,dot(vHl.yz,uHw.xy)+uHw.z),smoothstep(-.01,.08,vHl.y+uHw.w));'); }; };
// wheels
/* Rims: a stepped barrel with a bolted beadlock ring, a hub with cap and nuts, and forged spokes with bevelled edges.
   Faces are machined bright, flanks stay dark. kind: 0 split Y spokes, 1 swept twin spokes, 2 heavy wheel with ribs and a brace ring */
const rimOf=(kind,n,face,side,acc)=>{ const g=new Geo,RZ=new THREE.Matrix4().makeRotationZ(-Math.PI/2),TAU=6.28319; // lathe Y → +X (outer side)
  const L=(p,m,c)=>g.add(new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),m),c,RZ), q4=(a,b,c,d,k)=>g.poly(k,[a,b,c,d],false);
  // spoke: sections [radius, angle, half width, front, back, bevel] joined into a solid
  const spoke=S=>{ const sec=S.map(([r,t,w,f,b,e])=>[[-w,b],[-w,f-e],[-w+e,f],[w-e,f],[w,f-e],[w,b]].map(([u,x])=>[x,r*Math.cos(t)-u*Math.sin(t),r*Math.sin(t)+u*Math.cos(t)]));
    for(let i=0;i<sec.length-1;i++)for(let k=0;k<6;k++){const m=(k+1)%6;q4(sec[i][k],sec[i][m],sec[i+1][m],sec[i+1][k],k==2?face:side)} };
  const nuts=(m,r,x,R,h,c,o=0,f=6)=>{for(let i=0;i<m;i++){const t=(i+o)/m*TAU;g.add(new THREE.CylinderGeometry(R*.9,R,h,f),c,new THREE.Matrix4().makeRotationZ(-Math.PI/2).setPosition(x,r*Math.cos(t),r*Math.sin(t)))}};
  L([[.350,-.185],[.335,-.180],[.305,-.150],[.288,-.09],[.288,.07],[.300,.115],[.312,.145]],44,side); L([[.312,.145],[.322,.168],[.336,.180]],44,face); // barrel, polished step
  L([[.318,.172],[.322,.197],[.330,.204],[.350,.204],[.360,.196],[.362,.176]],44,kind==2?side:acc); nuts(kind==2?16:20,.340,.206,.0075,.010,0xc4c7cc); // beadlock ring
  if(kind==0) for(let i=0;i<n;i++){ const t=i/n*TAU; spoke([[.050,t,.030,.120,.055,.007],[.115,t,.026,.122,.055,.008],[.180,t,.024,.128,.060,.008]]); for(const s of[-1,1]) spoke([[.165,t+s*.045,.0165,.127,.060,.006],[.235,t+s*.150,.0135,.139,.070,.005],[.304,t+s*.235,.0170,.160,.080,.005]]); }
  else if(kind==1) for(let i=0;i<n;i++){ const t=i/n*TAU; for(const s of[-1,1]) spoke([[.048,t+s*.16,.0150,.112,.055,.005],[.110,t+s*.135+.02,.0125,.118,.058,.005],[.200,t+s*.150+.08,.0105,.132,.066,.004],[.302,t+s*.185+.18,.0145,.160,.082,.004]]); }
  else { for(let i=0;i<n;i++){ const t=i/n*TAU; spoke([[.070,t,.036,.128,.055,.010],[.150,t,.030,.120,.055,.010],[.225,t,.034,.132,.060,.010],[.304,t,.050,.158,.070,.010]]); spoke([[.090,t,.008,.142,.110,.003],[.200,t,.007,.138,.110,.003],[.285,t,.006,.158,.130,.002]]); }
    L([[.196,.070],[.194,.128],[.200,.134],[.214,.135],[.220,.129],[.220,.070]],40,face); }
  // hub, nuts and cap
  const H=kind==2?.098:.074,X=kind==2?.150:.128; L([[.030,.050],[H+.012,.050],[H+.012,X-.022],[H,X-.004],[H*.60,X],[H*.60,X-.008]],28,side); nuts(kind==2?8:kind==1?5:6,H*.80,X+.002,.0088,.018,0xd0d3d8,.5); L([[H*.52,X-.01],[H*.52,X+.016],[H*.42,X+.026],[H*.16,X+.030],[.0005,X+.030]],24,acc); L([[H*.30,X+.029],[H*.27,X+.034],[H*.20,X+.034],[H*.18,X+.029]],20,face);
  g.add(new THREE.CylinderGeometry(.0045,.0045,.03,6),0x18181a,new THREE.Matrix4().makeRotationZ(-.9).setPosition(.150,.300*Math.cos(.26),.300*Math.sin(.26))); // valve
  return g.geo()};
/* Tyre: a round carcass (curved crown, soft shoulders, bulging sidewalls) and lugs bent over the same profile.
   Half of the profile runs from the crown centre to the bead as [radius, x]; tp(u,h) is a point u metres along it, h above the rubber */
const tireGeo=(()=>{ const V2=(r,x)=>new THREE.Vector2(r,x), hp=[[.537,0],[.5355,.045],[.530,.090],[.520,.130],[.504,.164],[.482,.190],[.455,.206],[.425,.211],[.395,.206],[.366,.192],[.338,.172]].map(p=>V2(...p)), cv=new THREE.SplineCurve(hp), LN=cv.getLength();
  const p=[],n=[],c=[], tp=(u,h,s)=>{const t=clamp(u/LN,0,1),a=cv.getPointAt(t),d=cv.getTangentAt(t); let nr=d.y,nx=-d.x; return[a.x+nr*h,s*(a.y+nx*h)]};
  const put=(P,N,C)=>{ const e=V(...P[1]).sub(V(...P[0])),g=V(...P[2]).sub(V(...P[0])),f=e.cross(g).normalize(),m=N?V(...N[0]).add(V(...N[1])).add(V(...N[2])):f, k=f.dot(m)<0?[0,2,1]:[0,1,2]; for(const i of k){p.push(...P[i]);n.push(...(N?N[i]:[f.x,f.y,f.z]));c.push(C.r,C.g,C.b)} };
  const at3=([r,x],a)=>[x,r*Math.cos(a),r*Math.sin(a)], quad=(P,N,C)=>{put([P[0],P[1],P[2]],N&&[N[0],N[1],N[2]],C);put([P[0],P[2],P[3]],N&&[N[0],N[2],N[3]],C)};
  // carcass, smooth all over
  const C0=new THREE.Color(0x1d1b1a),C1=new THREE.Color(0x2b2826),C2=new THREE.Color(0x262321), SEG=mobile?48:60, U_=[-1,-.93,-.86,-.78,-.70,-.61,-.52,-.43,-.33,-.22,-.11,0,.11,.22,.33,.43,.52,.61,.70,.78,.86,.93,1].map(q=>q*LN);
  const ring=U_.map(u=>{const sg=u<0?-1:1,d=cv.getTangentAt(Math.abs(u)/LN);return{q:tp(Math.abs(u),0,sg),m:[d.y,-d.x*sg]}});
  for(let i=0;i<SEG;i++){const a=i/SEG*6.28319,b=(i+1)/SEG*6.28319; for(let j=0;j<ring.length-1;j++){const A=ring[j],B=ring[j+1],N=(o,t)=>[o.m[1],o.m[0]*Math.cos(t),o.m[0]*Math.sin(t)]; quad([at3(A.q,a),at3(B.q,a),at3(B.q,b),at3(A.q,b)],[N(A,a),N(B,a),N(B,b),N(A,b)],C0)}}
  // lug: u0..u1 along the profile, angle a, half width w (metres on the crown), height h, skew k; sides lean in towards the top
  const lug=(s,u0,u1,a,w0,w1,h0,h1,k,nu,C)=>{ const R=.535,top=[],bot=[]; for(let i=0;i<=nu;i++){const t=i/nu,u=lerp(u0,u1,t),w=lerp(w0,w1,t),h=lerp(h0,h1,t),m=a+k*(t-.5)/R,e=i==0?.006:i==nu?-.006:0; top.push([at3(tp(u+e,h,s),m-w*.84/R),at3(tp(u+e,h,s),m+w*.84/R)]);bot.push([at3(tp(u,-.004,s),m-w/R),at3(tp(u,-.004,s),m+w/R)])}
    const o=at3(tp((u0+u1)/2,-.02,s),a), face=q=>{ const e=V(...q[1]).sub(V(...q[0])),f=e.cross(V(...q[2]).sub(V(...q[0]))),mid=V(...q[0]).add(V(...q[2])).multiplyScalar(.5).sub(V(...o)); quad(f.dot(mid)<0?[q[0],q[3],q[2],q[1]]:q,null,C) };
    for(let i=0;i<nu;i++){ face([top[i][0],top[i+1][0],top[i+1][1],top[i][1]]); for(const j of[0,1]) face([bot[i][j],bot[i+1][j],top[i+1][j],top[i][j]]); } face([bot[0][0],bot[0][1],top[0][1],top[0][0]]); face([bot[nu][0],bot[nu][1],top[nu][1],top[nu][0]]); };
  for(let i=0;i<20;i++)for(const s of[1,-1]){ const a=(i+(s>0?0:.5))/20*6.28319; lug(s,.012,.172,a,.031,.034,.0255,.024,-.075,5,C1); lug(s,.150,.262,a+.157,.030,.024,.023,.008,.0,4,C2); }
  const g=new THREE.BufferGeometry(); for(const[k,v]of[['position',p],['normal',n],['color',c]]) g.setAttribute(k,new THREE.Float32BufferAttribute(v,3)); return g; })();
const inst=(g,m,n)=>{const o=new THREE.InstancedMesh(g,m,n);o.frustumCulled=false;o.castShadow=o.receiveShadow=true;carG.add(o);return o};
const tireI=inst(tireGeo,std({metalness:0,roughness:.93,flatShading:false},1),6), rimI=inst(new THREE.BufferGeometry(),std({metalness:.85,roughness:.34},2),6);
// vented brake disc on a dark bell, turning with the wheel
const discGeo=(()=>{ const g=new Geo,RZ=new THREE.Matrix4().makeRotationZ(-Math.PI/2),L=(p,n,c)=>g.add(new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),n),c,RZ);
  for(const s of[-1,1]) L([[.130,-.05+s*.004],[.130,-.05+s*.0145],[.235,-.05+s*.0145],[.235,-.05+s*.004]],44,0xd9dee6);
  for(let i=0;i<22;i++) g.add(new THREE.BoxGeometry(.009,.092,.007),0x4a4b4e,new THREE.Matrix4().makeTranslation(-.05,.182,0).premultiply(new THREE.Matrix4().makeRotationX(i/22*6.2832)));
  L([[.130,-.0645],[.122,-.05],[.118,.012],[.06,.018]],20,0x55585d);
  // wheel hub: a solid cylinder through the bell, a flange the rim is bolted to, and a centring spigot inside the rim
  L([[.0005,-.100],[.050,-.100],[.056,-.094],[.056,.020],[.096,.022],[.100,.026],[.100,.046],[.096,.050],[.054,.050],[.050,.122],[.0005,.124]],28,0x8d9198); for(let i=0;i<6;i++) g.add(new THREE.CylinderGeometry(.009,.009,.016,6),0x3a3c40,new THREE.Matrix4().makeRotationZ(-Math.PI/2).setPosition(.016,.080*Math.cos(i*1.0472),.080*Math.sin(i*1.0472)));
  return g.geo(); })();
// caliper: two halves over the disc joined by a bridge, pistons inside, bolts; its middle looks along +Z of the wheel
const calGeo=(()=>{ const g=new Geo, sec=(r0,r1,a,x0,x1,n,c,bev=0)=>{ const P=(r,t,x)=>[x,r*Math.sin(t),r*Math.cos(t)],q=(a,b,d,e)=>g.poly(c,[a,b,d,e],false); for(let i=0;i<n;i++){ const t=-a+2*a*i/n,u=-a+2*a*(i+1)/n,e0=1-bev*(i==0?1:0),e1=1-bev*(i==n-1?1:0),R=r1*e0,Q=r1*e1;
      q(P(r0,t,x1),P(r0,u,x1),P(Q,u,x1),P(R,t,x1));q(P(r0,t,x0),P(R,t,x0),P(Q,u,x0),P(r0,u,x0));q(P(R,t,x0),P(R,t,x1),P(Q,u,x1),P(Q,u,x0));q(P(r0,t,x0),P(r0,u,x0),P(r0,u,x1),P(r0,t,x1)); if(!i)q(P(r0,t,x0),P(r0,t,x1),P(R,t,x1),P(R,t,x0)); if(i==n-1)q(P(r0,u,x0),P(Q,u,x0),P(Q,u,x1),P(r0,u,x1)); } };
  const W=0xffffff,D=0x3a3b3e,B=0xb8babd; sec(.148,.268,.62,-.026,.022,8,W,.05); sec(.142,.268,.62,-.142,-.074,8,W,.05); sec(.242,.272,.44,-.08,-.02,6,W); // halves and bridge
  sec(.150,.232,.46,-.034,-.026,5,D); sec(.150,.232,.46,-.074,-.066,5,D); // pads against the disc
  const cyl=(r,h,x,R,t,c,n=10)=>g.add(new THREE.CylinderGeometry(r,r,h,n),c,new THREE.Matrix4().makeRotationZ(-Math.PI/2).setPosition(x,R*Math.sin(t),R*Math.cos(t)));
  for(const t of[-.30,.30]){ cyl(.034,.022,-.150,.205,t,W,12); cyl(.030,.010,.026,.205,t,W,12); cyl(.018,.006,.033,.205,t,D,8) } for(const t of[-.54,.54]){ cyl(.011,.012,.026,.240,t,B,6); cyl(.013,.014,-.147,.225,t,B,6) }
  g.bar(D,[-.155,.215,.10],[-.19,.20,-.02],.008,false); return g.geo(); })();
const discI=inst(discGeo,std({metalness:.82,roughness:.24},3),6), calI=inst(calGeo,std({metalness:.35,roughness:.42},2),6); discI.castShadow=calI.castShadow=false; for(let i=0;i<6;i++) calI.setColorAt(i,new THREE.Color(1,1,1));
// per wheel: dust, mud, water film, soil tone (0 red sand, 1 forest earth)
const soilA=new THREE.InstancedBufferAttribute(new Float32Array(24),4), rimA=new THREE.InstancedBufferAttribute(new Float32Array(24),4); const calA=new THREE.InstancedBufferAttribute(new Float32Array(24),4); // tyres, rims and calipers are separate meshes, each with its own dirt
tireI.geometry.setAttribute('soil',soilA); const tyA=new THREE.InstancedBufferAttribute(new Float32Array(24),4); tyA.setUsage(THREE.DynamicDrawUsage); tireI.geometry.setAttribute('tyD',tyA);
{ const m=tireI.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}); m.onBeforeCompile=s=>{s.vertexShader=tyreDef+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=tyre(position);')}; }
calGeo.setAttribute('soil',calA);discGeo.setAttribute('soil',new THREE.InstancedBufferAttribute(new Float32Array(24),4));
// suspension links
const LINKS=8, linkGeo=new Geo().add(new THREE.CylinderGeometry(1,1,1,7),0xffffff).geo(), linkM=std({metalness:.55,roughness:.45}); 
const linkI=inst(linkGeo,linkM,LINKS*6);
// rubber bellows over the joints of the half shafts: narrow end at -Y, wide end at +Y, steel clamps on both ends
const bootGeo=(()=>{ const g=new Geo,P=[],n=6,L=(p,c)=>g.add(new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),20),c); P.push([.040,-.5],[.043,-.41]); for(let i=0;i<n;i++){ const t=(i+.5)/n,y=-.38+.74*t,r=lerp(.056,.092,t); P.push([r-.016,y-.052],[r,y-.010],[r,y+.010]); } P.push([.074,.37],[.080,.40],[.080,.5]); L(P,0x1b1b1d);
  L([[.042,-.48],[.047,-.475],[.047,-.435],[.042,-.43]],0xa9acb2); L([[.081,.42],[.086,.425],[.086,.475],[.081,.48]],0xa9acb2); L([[.080,.5],[.084,.52],[.084,.72],[.060,.76],[.02,.76]],0x5a5d62); return g.geo(); })();
const bootI=inst(bootGeo,std({metalness:.12,roughness:.72}),12); bootI.castShadow=false;
/* Upright (hub carrier). It sits inside the wheel right behind the disc: a bearing housing round the axle, ball joints above and
   below for the arms, lugs for the steering rod and the caliper. Origin on the kingpin, +X points to the wheel. */
const KO=.118, uprGeo=(()=>{ const g=new Geo,A=0x74787e,D=0x2c2d30,RZ=new THREE.Matrix4().makeRotationZ(-Math.PI/2),L=(p,n,c)=>g.add(new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),n),c,RZ);
  L([[.036,-.058],[.066,-.058],[.074,-.050],[.074,.018],[.066,.026],[.040,.026]],18,A); L([[.040,.026],[.060,.026],[.060,.034],[.040,.034]],18,D);
  for(const s of[-1,1]){ const p=[[-.052,s*.045],[.052,s*.045],[.030,s*.118],[-.030,s*.118]]; g.prism(A,p,-.026,.020,false); g.add(new THREE.SphereGeometry(.027,10,7),0xb4b7bc,new THREE.Matrix4().makeTranslation(0,s*.15,0)).add(new THREE.CylinderGeometry(.018,.028,.034,10),D,new THREE.Matrix4().makeTranslation(0,s*.128,0));
    g.bar(A,[-.004,-.040,s*.045],[-.012,-.080,s*.130],.015,false,8).add(new THREE.SphereGeometry(.020,8,6),0xb4b7bc,new THREE.Matrix4().makeTranslation(-.012,-.080,s*.130)); g.bar(A,[.004,.045,s*.050],[.010,.078,s*.150],.016,false,8); }
  return g.geo(); })();
const uprI=inst(uprGeo,std({metalness:.5,roughness:.5}),6);
const coilGeo=(()=>{class H extends THREE.Curve{getPoint(t){const a=t*5.25*6.2832;return V(Math.cos(a)*.077,t-.5,Math.sin(a)*.077)}}return new Geo().add(new THREE.TubeGeometry(new H,84,.0265,8),0xffffff).geo()})();
const coilI=inst(coilGeo,std({metalness:.3,roughness:.4,color:0xff5a1e,flatShading:false}),6);
// damper hardware, one unit long: the cup that holds the spring from above with its mount, and the threaded perch below
const cupGeo=(()=>{ const g=new Geo,L=(p,c,n=24)=>g.add(new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),n),c); L([[.110,-.5],[.121,-.5],[.123,-.46],[.123,-.36],[.118,-.33],[.118,.10],[.110,.20],[.082,.28],[.046,.31],[.042,.46],[.034,.5],[.0005,.5]],0x6f747b); L([[.110,-.5],[.110,.08],[.040,.16]],0x26282b); L([[.1235,-.30],[.1245,-.29],[.1245,-.20],[.1235,-.19],[.118,-.19]],0xb8bcc2);
  for(let i=0;i<6;i++){const a=i/6*6.2832;g.add(new THREE.CylinderGeometry(.009,.009,.07,6),0xc4c7cc,new THREE.Matrix4().makeTranslation(.070*Math.cos(a),.32,.070*Math.sin(a)))} return g.geo(); })();
const perGeo=(()=>{ const g=new Geo,L=(p,c)=>g.add(new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),24),c); L([[.036,-.5],[.050,-.48],[.050,-.05],[.036,0]],0x6f747b); L([[.050,-.1],[.100,.05],[.114,.12],[.114,.5],[.106,.5],[.104,.25],[.040,.2]],0x54585e); return g.geo(); })();
const cupI=inst(cupGeo,std({metalness:.75,roughness:.36}),6), perI=inst(perGeo,std({metalness:.75,roughness:.36}),6);
{const c=new THREE.Color();for(let i=0;i<LINKS*6;i++)linkI.setColorAt(i,c.set([0x4a4d52,0x4a4d52,0x33363a,0x33363a,0x222427,0xb9b4ac,0x9a9da3,0x222427][i%8]))}
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_a=V(),_b=V(),_c=V(),_s=V(),UP=V(0,1,0),AX=V(1,0,0);
function link(I,i,ax,ay,az,bx,by,bz,r,k=1){_a.set(ax,ay,az);_b.set(bx,by,bz);_c.subVectors(_b,_a);const L=_c.length();_q.setFromUnitVectors(UP,_c.divideScalar(L));_a.lerp(_b,.5);I.setMatrixAt(i,_m.compose(_a,_q,_s.set(r,L*k,r)))}
// whip antenna with its own spring dynamics
const ant={x:0,z:0,vx:0,vz:0,g:new THREE.BufferGeometry().setAttribute('position',BA(new Float32Array(8*3),3))};
const antL=new THREE.Line(ant.g,new THREE.LineBasicMaterial({color:0x18120f,fog:false}));antL.frustumCulled=false;carG.add(antL);
const flag=new THREE.Mesh(new THREE.PlaneGeometry(.26,.15,4,1).translate(-.13,0,0),new THREE.MeshLambertMaterial({color:0xff5a1e,side:THREE.DoubleSide,fog:false}));carG.add(flag);
/* One smoothing group for all panes of a car: they are cut finer and every vertex takes the average direction of the glass
   around it, so reflections glide from the windscreen to the side windows as on a bent pane. */
function smoothGlass(g){ const P=g.attributes.position.array,n=P.length/9,c=V(),T=[]; for(let i=0;i<P.length;i+=3) c.add(_a.set(P[i],P[i+1],P[i+2])); c.divideScalar(P.length/3);
  const cut=(a,b,d,k)=>{ if(k){const x=a.clone().lerp(b,.5),y=b.clone().lerp(d,.5),z=d.clone().lerp(a,.5);cut(a,x,z,k-1);cut(x,b,y,k-1);cut(z,y,d,k-1);cut(x,y,z,k-1);return}
    const m=V().subVectors(b,a).cross(V().subVectors(d,a)),o=a.clone().add(b).add(d).divideScalar(3); if(m.dot(_a.subVectors(o,c))<0){m.negate();T.push({v:[a,d,b],m,o})} else T.push({v:[a,b,d],m,o}); };
  for(let i=0;i<n;i++) cut(...[0,3,6].map(k=>V(P[i*9+k],P[i*9+k+1],P[i*9+k+2])),3);
  const p=[],N=[],memo=new Map(); for(const t of T) for(const v of t.v){ const k=v.toArray().map(q=>q.toFixed(3)).join(); let m=memo.get(k); if(!m){ m=V(); for(const u of T) m.addScaledVector(u.m,Math.exp(-u.o.distanceToSquared(v)/.10)); memo.set(k,m.normalize()); } p.push(v.x,v.y,v.z); N.push(m.x,m.y,m.z); }
  const o=new THREE.BufferGeometry(); o.setAttribute('position',FB(p,3));o.setAttribute('normal',FB(N,3));o.setAttribute('color',FB(new Array(p.length).fill(1),3)); return o; }
/* wiper of a pane given by the middle of its lower and upper edge and its two corners on one side. Everything is measured in the plane
   of the middle line: `edge` holds the side and the top as offset and slope, `reach` how far the blade goes at an angle without leaving
   the glass (corners rounded, as in the shader), `fold` how much the halves of the pane bend back */
function wiperOf([p,t,b,c]){ const l=Math.hypot(t[0]-p[0],t[1]-p[1]),u=V(0,(t[0]-p[0])/l,(t[1]-p[1])/l),n=V(0,-u.z,u.y),at2=(q,a)=>(q[1]-p[0])*a.y+(q[2]-p[1])*a.z,M=.025,bu=at2(b,u),cu=at2(c,u),k=(c[0]-b[0])/(cu-bu),e=[b[0]-k*bu-M,k,l-M,(cu-l)/c[0]];
  const reach=a=>{const x=Math.abs(Math.cos(a)),y=Math.sin(a);return Math.pow(Math.pow(Math.max(x-e[1]*y,0)/e[0],14)+Math.pow(Math.max(y-e[3]*x,0)/e[2],14),-1/14)}, park=Math.atan2(bu,b[0])+.045; let min=9; for(let a=park;a<1.58;a+=.02) min=Math.min(min,reach(a));
  return{p,u,n,edge:e,reach,park,min,fold:-(at2(b,n)/b[0]+at2(c,n)/c[0])/2}; }
/* visible bodies are built on first use and cached */
const _col=new THREE.Color(), bodies={}; let vis=null, carId=0;
function bodyOf(i){ if(bodies[i]) return bodies[i]; const sp=SPECS[i],o=new THREE.Group(),b={gp:new Geo,gd:new Geo,gc:new Geo,gg:new Geo,gl:new Geo,gr:new Geo}; sp.build(b);
  const mk=(g,m,sh=true)=>{const q=new THREE.Mesh(g.geo(),m);q.castShadow=q.receiveShadow=sh;o.add(q);return q};
  const pm=mk(b.gp,mats.paint);mk(b.gd,mats.dark);mk(b.gc,mats.copper);const gm=mk({geo:()=>smoothGlass(b.gg.geo())},glass,false);gm.renderOrder=6;mk(b.gl,lampF,false);mk(b.gr,lampR,false);
  o.add(new THREE.LineSegments(new THREE.EdgesGeometry(pm.geometry,8),seamM)); o.position.y=-sp.com; o.visible=false; carG.add(o);
  // wiper: pivot at the bottom centre of the windscreen, rests along its lower edge; the outer half of the blade slides on the inner one
  const W=wiperOf(sp.ws),wg=new THREE.Group(),arm=new THREE.Group(),wa=new Geo,wb=new Geo,Li=W.min,Lo=W.min-.05;
  wa.box(BLK,Li*.5,0,.014,Li,.022,.016).box(GRA,Li*.5+.025,-.010,.004,Li-.05,.014,.012).add(new THREE.CylinderGeometry(.026,.032,.05,8),GRA,new THREE.Matrix4().makeRotationX(Math.PI/2).setPosition(0,0,.015));
  wb.box(BLK,-Lo*.5,.006,.026,Lo,.016,.012).box(GRA,-Lo*.5,.010,.004,Lo,.014,.012).box(GRA,.02-Lo,.002,.028,.05,.032,.018);
  arm.rotation.order='ZYX'; arm.add(new THREE.Mesh(wa.geo(),wipM),W.tip=new THREE.Mesh(wb.geo(),wipM)); W.arm=arm;
  wg.add(arm); wg.matrixAutoUpdate=false; wg.matrix.makeBasis(V(1,0,0),W.u,W.n).setPosition(0,W.p[0]+W.n.y*.012,W.p[1]+W.n.z*.012); o.add(wg);
  return bodies[i]={o,gm,cab:furnish(i,o),wip:W,glows:lampsOf(o,sp.heads,.55,0x9fc8ff).map(g=>{if(g.position.y>sp.ws[1][0]-.1)roofHalo(g,sp.ws);return g}),tails:lampsOf(o,sp.tails,.6,0xff1206),flames:both(o,sp.flame,.01,0x6fa8ff),rim:rimOf(...sp.rim)}; }
function setCar(i){ carId=(i+SPECS.length)%SPECS.length; if(vis) vis.o.visible=false; vis=bodyOf(carId); vis.o.visible=true; fitCar(SPECS[carId]); rimI.geometry=vis.rim; vis.rim.setAttribute('soil',rimA); for(const I of[cupI,perI,tireI,rimI,coilI,discI,calI,uprI]) I.count=NW; winchOff(true); winchFit(); for(let i=0;i<6;i++) calI.setColorAt(i,_col.set(spec.cal)); calI.instanceColor.needsUpdate=true; linkI.count=NW*LINKS; bootI.count=NW*2; ant.pv=null;
  const sp=SPECS[carId],Z=sp.wheels.map(w=>w[1]); U.uWz.value.set(Z[0],Z[1],Z[2]??Z[1]); U.uBh.value.set(...sp.dirt); U.uCb.value.set(...sp.cab[0]);U.uCw.value.set(...sp.cab[1]);{ const W=vis.wip; U.uWp.value.set(0,W.p[0],W.p[1],W.park);U.uWu.value.set(W.fold,W.u.y,W.u.z);U.uWe.value.set(...W.edge); } U.uKs.value.set(sp.half[0],sp.half[1],sp.com); { const h=sp.dirt[1]/2+.15; U.uVb.value.set(sp.half[0]*1.2+.1,h*1.2,sp.half[1]*1.15,h-sp.com); } }

