/* ================= chunks ================= */
const FC=64, ROWS=40, floorIdx=[], LAY=6, WC=LAY*3+4, WR=20, wallIdx=[];
for(let j=0;j<ROWS;j++)for(let i=0;i<FC;i++){const a=j*(FC+1)+i,b=a+FC+1;floorIdx.push(a,b,a+1,a+1,b,b+1)}
for(let q=0;q<2;q++)for(let j=0;j<WR;j++)for(let i=0;i<WC-1;i++){const a=q*WC*(WR+1)+j*WC+i,b=a+WC;(i+j)%2?wallIdx.push(a,b,a+1,a+1,b,b+1):wallIdx.push(a,b,b+1,a,b+1,a+1)}
const floorIB=new THREE.BufferAttribute(new Uint16Array(floorIdx),1), wallIB=new THREE.BufferAttribute(new Uint16Array(wallIdx),1);
const rockGeo=(()=>{const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const v=V().fromBufferAttribute(p,i),k=.80+.36*h2(Math.round(v.x*50)+Math.round(v.y*50)*131,Math.round(v.z*50));p.setXYZ(i,v.x*k,v.y*k,v.z*k)}return g})();
const pebGeo=new THREE.IcosahedronGeometry(1,0);
const BA=(a,n)=>new THREE.BufferAttribute(a,n), FB=(a,n)=>new THREE.Float32BufferAttribute(a,n);
/* Plants, built once on first use. Leaves carry soft hand-made normals so they shade like foliage, not like facets.
   The light version is cut out of the detailed one: with distance most leaves shrink into their stems while every fourth
   grows to cover for them, and at the switch both meshes are the same shape, so the change cannot be seen. */
class Leaf{ constructor(){this.p=[];this.c=[];this.n=[];this.a=[];this.kp=[];this.K=0;this.W=-1;this.s=[];this.st=null;this.sw=0}
  v(p,c,n){this.p.push(p[0],p[1],p[2]);this.c.push(c[0],c[1],c[2]);const l=Math.hypot(n[0],n[1],n[2])||1;this.n.push(n[0]/l,n[1]/l,n[2]/l)}
  tri(a,b,c,ca,cb,cc,n,o=a,q=o,u=o){this.v(a,ca,n);this.v(b,cb,n);this.v(c,cc,n);const r=this.W<0?h2(o[0]*517+o[2]*91|0,o[1]*733+o[2]*389|0):this.K?1:0; // W: solid parts, the replacement grows first
    this.a.push(...o,r,...q,r,...u,r); const S=this.st,sl=this.W>=0||this.K&&!S; for(const[p,e]of[[a,o],[b,q],[c,u]]) sl?this.s.push(...(p.r||[0,0,0]),1):this.s.push((S||e)[0]-p[0],(S||e)[1]-p[1],(S||e)[2]-p[2],this.sw); this.kp.push(this.K);return this}
  // parts that stay in the light version: A..D are their positions there
  ktri(a,b,c,ca,cb,cc,n,A=a,B=b,C=c){this.K=1;this.tri(a,b,c,ca,cb,cc,n,A,B,C);this.K=0;return this}
  kquad(a,b,c,d,c1,c2,n,A=a,B=b,C=c,D=d){return this.ktri(a,b,c,c1,c1,c2,n,A,B,C).ktri(a,c,d,c1,c2,c2,n,A,C,D)}
  low(){const g=new Leaf;this.kp.forEach((k,i)=>{if(!k)return;const v=(A,s,j,m=s)=>Array.from(A.slice((i*3+j)*s,(i*3+j)*s+m)),t=[0,1,2].map(j=>v(this.a,4,j,3));g.v(t[0],v(this.c,3,0),v(this.n,3,0));g.v(t[1],v(this.c,3,1),v(this.n,3,1));g.v(t[2],v(this.c,3,2),v(this.n,3,2));for(const q of t)g.a.push(...q,0); for(let j=0;j<3;j++){const q=v(this.s,4,j);q[3]>.5?g.s.push(...q):g.s.push(0,0,0,1)}});return g.geo()}
  quad(a,b,c,d,c1,c2,n,o,q){this.tri(a,b,c,c1,c1,c2,n,o||a,o||a,q||o||a);return this.tri(a,c,d,c1,c2,c2,n,o||a,q||o||a,q||o||a)}
  geo(){return weld([['position',this.p,3],['normal',this.n,3],['color',this.c,3],['anc',this.a,4],['stm',this.s,4]])} }
/* Corners that triangles share are stored and processed once; normals and stem vectors are kept in short formats */
function weld(L,ix){ const n=ix?.length??L[0][1].length/3,at=new Map(),I=[],keep=[]; for(let i=0;i<n;i++){ const e=ix?ix[i]:i; let k=''; for(const[,a,s]of L) for(let j=0;j<s;j++) k+=a[e*s+j]+','; let q=at.get(k); if(q===undefined){at.set(k,q=keep.length);keep.push(e)} I.push(q) }
  const g=new THREE.BufferGeometry(),m=keep.length; for(const[name,a,s]of L){ const pick=(T,w,f)=>{const o=new T(m*w);keep.forEach((v,i)=>{for(let j=0;j<s;j++)o[i*w+j]=f(a[v*s+j])});return o};
    g.setAttribute(name,name=='normal'?new THREE.BufferAttribute(pick(Int8Array,4,v=>Math.round(v*127)),4,true):s==4?new THREE.Float16BufferAttribute(pick(Uint16Array,4,THREE.DataUtils.toHalfFloat),4):BA(pick(Float32Array,s,v=>v),s)); }
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(I),1)); return g; }
/* natural gradient along a plant part: t=0 at the root (deep, cool, saturated) to 1 at the tip (light, warm, drier) */
const grade=(c,t,a=1)=>{t=clamp(t,0,1);const l=lerp(1,.34+.92*Math.pow(t,.85),a),w=(t-.45)*a,g=c[0]*.3+c[1]*.5+c[2]*.2,s=1+.38*a*(.55-t);return[Math.max(0,g+(c[0]-g)*s)*l*(1+.55*w),Math.max(0,g+(c[1]-g)*s)*l*(1+.10*w),Math.max(0,g+(c[2]-g)*s)*l*(1-.50*w)]};
const hexc=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]}, mixc=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
/* one pinnate frond: curved midrib with paired leaflets. o: root [x,y,z], ang, len, rise, drop, lw leaflet length, n pairs */
function frond(g,o){ const{root:[ox,oy,oz],ang,len,rise,drop,lw,n,c0,c1,rib,w=.055,droop=.35,start=.12,twist=0,keep=true}=o,st=n>9?4:3,ca=Math.cos(ang),sa=Math.sin(ang);
  const at=s=>{const q=len*s*(1-.13*s*s);return[ox+ca*q,oy+rise*s-drop*s*s*(.6+.4*s),oz+sa*q]}, sg=n>9?6:4;
  for(let i=0;i<sg;i++){const a=at(i/sg),b=at((i+1)/sg),e=.026*(1-i/sg)*len*.35+.005,nn=[ca*.3,1,sa*.3],rs=sg/2,B=at(Math.min(1,(i+rs)/sg)),k=keep&&i%rs==0;const Q=[[a[0]-sa*e,a[1],a[2]+ca*e],[a[0]+sa*e,a[1],a[2]-ca*e],[b[0]+sa*e*.8,b[1],b[2]-ca*e*.8],[b[0]-sa*e*.8,b[1],b[2]+ca*e*.8],grade(rib,i/sg),grade(rib,(i+1)/sg),nn];k?g.kquad(...Q,Q[0],Q[1],[B[0]+sa*e*.8,B[1],B[2]-ca*e*.8],[B[0]-sa*e*.8,B[1],B[2]+ca*e*.8]):g.quad(...Q,a,b)}
  const leaf=(i,sd)=>{ const s=start+(1-start)*(i+(sd>0?0:.45))/n,a=at(s),b=at(Math.min(1,s+w*1.5/len)),k=lw*Math.pow(Math.sin(Math.PI*(.13+.80*s)),.75)*(.9+.2*h2(i*2+sd,ang*50|0)),fwd=.45+.75*s,dn=droop*k*(1+s)+twist*k*sd;
    return{s,a,b,t:[a[0]+(-sa*sd+ca*fwd)*k*.86,a[1]-dn+(.10-.2*s)*k,a[2]+(ca*sd+sa*fwd)*k*.86]} };
  for(let i=0;i<n;i++) for(const sd of[1,-1]){ const{s,a,b,t}=leaf(i,sd), m=mixc(c0,c1,.25+.75*s*h2(i,sd+3)), nn=[ca*.35-sa*sd*.45,1,sa*.35+ca*sd*.45]; const y=.10+.50*s,Q=[a,b,t,grade(mixc(c0,m,.4),y),grade(m,y+.06),grade(mixc(m,c1,.6),y+.42),nn]; keep&&i%st==0?(g.st=a,g.ktri(...Q,a,at(Math.min(1,s+(1-start)/n*st*.92)),leaf(Math.min(n-1,i+(st-1)/2),sd).t),g.st=null):g.tri(...Q,a,b,a); } }
function blade(g,o){ // simple tapered leaf, folded along the midrib; used for far plants and broad leaves
  const{root:[ox,oy,oz],ang,len,rise,drop,wid,c0,c1,n=5,pow=.7,fold=.45}=o,ca=Math.cos(ang),sa=Math.sin(ang);let P=null; for(let i=0;i<=n;i++){const s=i/n,q=len*s*(1-.12*s),y=oy+rise*s-drop*s*s,w=wid*Math.pow(Math.sin(Math.PI*Math.min(1,.05+s*.95)),pow)+.003,e=w*fold,m=[ox+ca*q,y,oz+sa*q],a=[m[0]-sa*w,y-e,m[2]+ca*w],b=[m[0]+sa*w,y-e,m[2]-ca*w],k=grade(mixc(c0,c1,s),.08+.92*s);
    if(P){const l=mixc(P[3],[1,1,.7],.10);g.quad(P[0],P[1],a,m,P[3],k,[ca*.3-sa*.5,1,sa*.3+ca*.5],P[0],m).quad(P[0],P[2],b,m,l,k,[ca*.3+sa*.5,1,sa*.3-ca*.5],P[0],m)} P=[m,a,b,k]} }
function trunk(g,H,bend,r0,r1,rings,sides,ca,cb){ g.W=1; const at=s=>[bend*s*s,H*s]; for(let i=0;i<rings;i++){ const a=at(i/rings),b=at((i+1)/rings),ra=lerp(r0,r1,Math.pow(i/rings,.6))*(rings>8?.88:1),rb=lerp(r0,r1,Math.pow((i+1)/rings,.6))*(rings>8?1.13:1),c=i%2?ca:cb, tone=s=>{const m=sstep(.30,0,s);return x=>mixc(grade(mixc(x,[.10,.115,.04],m*.55),.30+.60*s),[0,0,0],.30*sstep(.86,1,s))}, t0=tone(i/rings),t1_=tone((i+1)/rings);
    for(let j=0;j<sides;j++){const p=(j+i*.5)/sides*6.2832,q=(j+1+i*.5)/sides*6.2832,cp=Math.cos(p),sp=Math.sin(p),cq=Math.cos(q),sq=Math.sin(q),n=[cp+cq,.15,sp+sq],d=mixc(c,[0,0,0],.25*h2(i,j)); const X=(o,R,c,s)=>{const p=[o[0]+c*R,o[1],s*R];p.r=[c*R,0,s*R];return p},Q=[X(a,ra,cp,sp),X(a,ra,cq,sq),X(b,rb,cq,sq),X(b,rb,cp,sp),t0(mixc(d,[0,0,0],.18)),t1_(d),n]; if(i%3||j%2) g.quad(...Q,[a[0],a[1],0],[b[0],b[1],0]); else{ const e=Math.min(rings,i+3),E=at(e/rings),R0=lerp(r0,r1,Math.pow(i/rings,.6)),R1=lerp(r0,r1,Math.pow(e/rings,.6)),u=j/sides*6.2832,v=(j+2)/sides*6.2832,w=(o,R,t)=>[o[0]+Math.cos(t)*R,o[1],Math.sin(t)*R]; g.kquad(...Q,w(a,R0,u),w(a,R0,v),w(E,R1,v),w(E,R1,u)) }} } g.W=-1; }
let vegC=null; function veg(){ if(vegC) return vegC;
  const G0=hexc(0x2f5a1c),G1=hexc(0x86b043),D0=hexc(0x3d6a4a),D1=hexc(0x8fae72),Y=hexc(0xb7a45a),BR=hexc(0x8d6a3a),BR2=hexc(0x5e4326),T1=hexc(0x93704c),T2=hexc(0x6b4c33),out={palm:[],palmL:[],palmB:[]}, ball=(g,x,y,z,r,c,keep)=>{g.st=[x,y,z];g.sw=.25;const o=new THREE.IcosahedronGeometry(r,0).attributes.position.array;for(let i=0;i<o.length;i+=9){const q=k=>[x+o[i+k],y+o[i+k+1],z+o[i+k+2]];const Q=[q(0),q(3),q(6),c,c,mixc(c,[0,0,0],.3),[o[i]+o[i+3]+o[i+6],o[i+1]+o[i+4]+o[i+7]+.2*r,o[i+2]+o[i+5]+o[i+8]]];keep?g.ktri(...Q):g.tri(...Q,[x,y,z])} g.st=null;g.sw=0};
  for(const hi of[1,0]){
    const co=new Leaf,da=new Leaf,fa=new Leaf, crown=(g,x,H,n,f)=>{for(let i=0;i<n;i++){const t=i/n,o={root:[x,H,0],ang:i*2.39996,...f(t,i)};hi?frond(g,o):i%2?0:blade(g,{...o,len:o.len*1.02,wid:o.lw*.50,rise:o.rise,drop:o.drop,n:4})}};
    // coconut palm: curved trunk, long arching fronds
    trunk(co,6.4,1.5,.27,.12,hi?16:5,hi?8:5,T1,T2); crown(co,1.5,6.35,hi?17:22,t=>({len:3.5-.5*Math.abs(t-.5),rise:2.3-3.0*t,drop:2.3+.5*t,lw:.80,n:15,w:.115,c0:G0,c1:mixc(G1,Y,Math.max(0,t-.75)*2),rib:Y,droop:.55+.35*t}));
    for(let i=0;i<7;i++) ball(co,1.5+Math.cos(i*.9)*.24,6.12-.14*(i%2),Math.sin(i*.9)*.24,.13,i%3?hexc(0x7a8a35):hexc(0x9a5a22));
    // date palm: straight and tall, stiff blue-green crown, skirt of dry fronds, fruit clusters
    trunk(da,8.2,.25,.32,.22,hi?20:5,hi?8:5,hexc(0x7d5e42),hexc(0x553d2a)); crown(da,.25,8.15,hi?20:26,t=>({len:2.9,rise:2.5-3.1*t,drop:1.35+.5*t,lw:.54,n:13,w:.11,c0:D0,c1:D1,rib:hexc(0xa8a070),droop:.10,twist:.22}));
    if(hi) for(let i=0;i<9;i++) frond(da,{root:[.25,8.0,0],ang:i*.7+.3,len:1.5,rise:-1.0,drop:1.5,lw:.42,n:8,c0:BR2,c1:BR,rib:BR,droop:.7,keep:i%2==0});
    for(let i=0;i<(hi?4:2);i++){const a=i*1.57+.4,x=.25+Math.cos(a)*.6,z=Math.sin(a)*.6;for(let k=0;k<(hi?6:2);k++) ball(da,x+Math.cos(k*2.1)*.10,7.45-k*.10,z+Math.sin(k*2.1)*.10,.085,hexc(k%2?0xc9641a:0xe08a2a),i<2&&k%3==0)}
    // fan palm: short, round pleated leaves on stalks
    trunk(fa,2.6,.2,.24,.17,hi?8:4,hi?7:5,T2,BR2); for(let i=0;i<(hi?17:11);i++){ const a=i*2.39996,t=i/(hi?17:11),ca=Math.cos(a),sa=Math.sin(a),L=1.15+.3*(1-t),y=2.6+1.25-1.7*t,hx=.2+ca*L,hz=sa*L,nb=hi?13:6; fa.kquad([.2-sa*.02,2.55,ca*.02],[.2+sa*.02,2.55,-ca*.02],[hx+sa*.015,y,hz-ca*.015],[hx-sa*.015,y,hz+ca*.015],Y,Y,[0,1,0]);
      for(let k=0;k<nb;k++){const b=((k+.5)/nb-.5)*4.3,cb=Math.cos(b),sb=Math.sin(b),R=.92*(1-.16*Math.abs(b)/2.1),dx=ca*cb-sa*sb,dz=sa*cb+ca*sb,wd=2.2/nb,up=.32*cb-.18*t-.15; const e=[hx+(dx-dz*wd*.5)*R*.62,y+up*R*.62+(k%2?.05:0),hz+(dz+dx*wd*.5)*R*.62],f=[hx+(dx+dz*wd*.5)*R*.62,y+up*R*.62-(k%2?.05:0),hz+(dz-dx*wd*.5)*R*.62],tp=[hx+dx*R,y+up*R-.20,hz+dz*R],n=[dx*.4,1,dz*.4]; const W=v=>[hx+(v[0]-hx)*1+(v[0]-(e[0]+f[0])/2)*1.9,v[1],v[2]+(v[2]-(e[2]+f[2])/2)*1.9],g1=mixc(G0,G1,.6),h0=[hx,y,hz]; k%3==1?(fa.st=h0,fa.ktri(h0,e,f,G0,g1,g1,n,h0,W(e),W(f)).ktri(e,tp,f,g1,mixc(G1,Y,.4),g1,n,W(e),tp,W(f)),fa.st=null):fa.tri(h0,e,f,G0,g1,g1,n,h0,h0,h0).tri(e,tp,f,g1,mixc(G1,Y,.4),g1,n,h0,h0,h0); } }
    if(hi){out.palm=[co.geo(),da.geo(),fa.geo()];out.palmL=[co.low(),da.low(),fa.low()]} else out.palmB=[co.geo(),da.geo(),fa.geo()];
    const fe=new Leaf; for(let i=0;i<(hi?12:8);i++){const k=i%3,o={root:[0,.02,0],ang:i*2.39996,len:1.05+.22*k,rise:1.35-.33*k,drop:1.15-.05*k,lw:.27,n:15,w:.07,start:.10,c0:hexc(0x23541c),c1:hexc(0x7fb548),rib:hexc(0x5d4a22),droop:.12,keep:i<8};hi?frond(fe,o):blade(fe,{...o,wid:.17,n:2})}
    if(hi) for(let i=0;i<3;i++){const a=i*2.1,x=Math.cos(a)*.08,z=Math.sin(a)*.08;blade(fe,{root:[x,0,z],ang:a,len:.18,rise:.62,drop:.10,wid:.02,c0:G0,c1:G1,n:3});ball(fe,x*3.1,.53,z*3.1,.05,hexc(0x9ab85a))} // young curled shoots
    if(hi){out.fern=fe.geo();out.fernL=fe.low()} else out.fernB=fe.geo(); }
  const bl=new Leaf; for(let i=0;i<9;i++){const k=i%3;blade(bl,{root:[0,0,0],ang:i*2.39996,len:1.05+.35*k,rise:1.9-.45*k,drop:1.25,wid:.25,c0:hexc(0x1d4d24),c1:hexc(0x5f9a3c),n:6,pow:.55,fold:.3})} out.broad=bl.geo();
  const re=new Leaf; for(let i=0;i<20;i++){const a=i*2.4,q=.05+.022*i;blade(re,{root:[Math.cos(a)*q,-.3,Math.sin(a)*q],ang:a+1,len:.25+.03*(i%7),rise:1.7+.09*(i%8),drop:.22,wid:.015,c0:hexc(0x2f4a1c),c1:hexc(0x7f8c40),n:2})} for(let i=0;i<5;i++){const a=i*1.3,x=Math.cos(a)*.22,z=Math.sin(a)*.22,h=1.55+.12*i;for(let j=0;j<4;j++){const p=j*1.5708,q=p+1.5708,R=.035;re.quad([x+Math.cos(p)*R,h,z+Math.sin(p)*R],[x+Math.cos(q)*R,h,z+Math.sin(q)*R],[x+Math.cos(q)*R,h+.26,z+Math.sin(q)*R],[x+Math.cos(p)*R,h+.26,z+Math.sin(p)*R],BR2,hexc(0x6b3f1c),[Math.cos(p+.8),.3,Math.sin(p+.8)])} re.quad([x-.014,-.3,z],[x+.014,-.3,z],[x+.011,h+.05,z],[x-.011,h+.05,z],G0,Y,[0,1,0]).quad([x,-.3,z-.014],[x,-.3,z+.014],[x,h+.05,z+.011],[x,h+.05,z-.011],G0,Y,[0,1,0]).tri([x-.01,h+.25,z],[x+.01,h+.25,z],[x,h+.45,z],G0,G0,Y,[0,1,0])} out.reed=re.geo();
  const pd=new Leaf; for(let k=0;k<4;k++){const cx=Math.cos(k*2.2)*.42*k*.75,cz=Math.sin(k*2.2)*.42*k*.75,R=.36-.05*k;for(let j=0;j<9;j++){const a=.35+j/9*5.7+k,b=.35+(j+1)/9*5.7+k,g=hexc(j%2?0x2f6b32:0x3b7d3a);pd.tri([cx,.012,cz],[cx+Math.cos(a)*R,.03,cz+Math.sin(a)*R],[cx+Math.cos(b)*R,.03,cz+Math.sin(b)*R],mixc(g,Y,.3),g,g,[0,1,0])}} for(let i=0;i<14;i++){const a=i*2.4,o=i>8?.10:.19,y=i>8?.19:.11;pd.tri([Math.cos(a+1.3)*.035,.03,Math.sin(a+1.3)*.035],[Math.cos(a-1.3)*.035,.03,Math.sin(a-1.3)*.035],[Math.cos(a)*o,y,Math.sin(a)*o],hexc(0xffd9a0),hexc(0xffd9a0),hexc(i>8?0xfff0f4:0xf28ab2),[Math.cos(a)*.4,1,Math.sin(a)*.4])} out.pad=pd.geo();
  /* --- forest --- */
  const rr=rng(91), GD=hexc(0x173d12),GM=hexc(0x3f7a24),GL=hexc(0x8fbf45),BK=hexc(0x6a5a48),BK2=hexc(0x3f352a),MO=hexc(0x4c6b26);
  // a puff of leaves: folded diamonds on a flattened ball, dark inside and below, bright on top; C is the crown centre
  const puffL=(g,c,R,n,sz,C,k0=GD,k1=GM,k2=GL)=>{for(let i=0;i<n;i++){const u=rr()*2-1,a=rr()*6.2832,q=Math.sqrt(1-u*u),d=[q*Math.cos(a),u,q*Math.sin(a)],e=R*(.55+.5*rr()),p=[c[0]+d[0]*e,c[1]+d[1]*e*.72,c[2]+d[2]*e];
      let t=[d[0]+rr()-.5,d[1]*.5-.35+(rr()-.5)*.5,d[2]+rr()-.5];const tl=Math.hypot(...t)||1;t=t.map(v=>v/tl);const b=rr()*6.28,sv=[-t[2]+t[1]*Math.cos(b)*.5,Math.sin(b)*.5,t[0]+t[1]*Math.sin(b)*.5],sl=Math.hypot(...sv)||1,s=sz*(.7+.6*rr()),w=s*.30/sl;
      const m=[p[0]+t[0]*s*.45,p[1]+t[1]*s*.45+s*.06,p[2]+t[2]*s*.45],A=[m[0]+sv[0]*w,m[1]+sv[1]*w-s*.05,m[2]+sv[2]*w],B=[m[0]-sv[0]*w,m[1]-sv[1]*w-s*.05,m[2]-sv[2]*w],T=[p[0]+t[0]*s,p[1]+t[1]*s-s*.12,p[2]+t[2]*s];
      const nn=[p[0]-C[0]+d[0]*R*.8,(p[1]-C[1])*1.3+d[1]*R*.8+R*.7,p[2]-C[2]+d[2]*R*.8],h=clamp(.42+.38*d[1]+(p[1]-C[1])*.10+(rr()-.5)*.35,0,1),k=h<.5?mixc(k0,k1,h*2):mixc(k1,k2,h*2-1), hv=(rr()-.5)*.22, dp=clamp(.10+.42*h+.40*(e/R-.55)*2*(.4+.6*h)+hv,0,1);
      const kr=grade(mixc(k,k0,.55),dp-.10),km=grade(k,dp+.14),kt=grade(mixc(k,k2,.35),dp+.42); if(i%4) g.tri(p,A,T,kr,km,kt,nn).tri(p,T,B,kr,kt,km,nn); else{const F=v=>v.map((q,j)=>p[j]+(q-p[j])*1.95); g.st=p; g.ktri(p,A,T,kr,km,kt,nn,p,F(A),F(T)).ktri(p,T,B,kr,kt,km,nn,p,F(T),F(B)); g.st=null} }};
  // a bent tube along a path: trunk or branch; every point remembers its distance from the axis
  const tube=(g,P,rad,m,c0,c1,h0=0,h1=1,keep=true)=>{ if(!keep) g.W=1; let R=null; const n=P.length-1; for(let i=0;i<=n;i++){ const a=P[Math.max(0,i-1)],b=P[Math.min(n,i+1)],d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,ref=Math.abs(d[1])/l>.8?[0,0,1]:[0,1,0];
      let u=[d[1]*ref[2]-d[2]*ref[1],d[2]*ref[0]-d[0]*ref[2],d[0]*ref[1]-d[1]*ref[0]];const ul=Math.hypot(...u)||1;u=u.map(v=>v/ul);const v=[(d[1]*u[2]-d[2]*u[1])/l,(d[2]*u[0]-d[0]*u[2])/l,(d[0]*u[1]-d[1]*u[0])/l],ring=[];
      if(R&&u[0]*R.u[0]+u[1]*R.u[1]+u[2]*R.u[2]<0){u=u.map(x=>-x);v.forEach((x,k)=>v[k]=-x)}
      for(let j=0;j<m;j++){const t=j/m*6.2832,c=Math.cos(t),s=Math.sin(t),e=rad[i]*(1+.16*(h2(j*7+i,m)-.5)*(m>5?1:0)),r=[0,1,2].map(k=>(u[k]*c+v[k]*s)*e),p=P[i].map((q,k)=>q+r[k]);p.r=r;ring.push(p)} ring.u=u;
      if(R){ const t0=lerp(h0,h1,(i-1)/n),t1=lerp(h0,h1,i/n); for(let j=0;j<m;j++){const k=(j+1)%m,nn=[0,1,2].map(q=>ring[j].r[q]+ring[k].r[q]+R[j].r[q]+R[k].r[q]),nl=Math.hypot(...nn)||1,gm=clamp(nn[1]/nl*1.3+.55*sstep(.22,0,t0),0,.85),w=1-.22*h2(i*5+j,m+3),K=(c,t)=>mixc(grade(mixc(c,MO,gm),.30+.5*t),[0,0,0],1-w); const Q=[R[j],R[k],ring[k],ring[j],K(mixc(c0,c1,t0),t0),K(mixc(c0,c1,t1),t1),nn]; keep?g.kquad(...Q):g.quad(...Q,P[i-1],P[i])} }
      R=ring; } g.W=-1; };
  const rope=(g,x,y,z,L,lv)=>{const w=.012,q=(rr()-.5)*.5;g.kquad([x-w,y,z],[x+w,y,z],[x+q+w,y-L,z],[x+q-w,y-L,z],BK2,GM,[1,.3,0]).kquad([x,y,z-w],[x,y,z+w],[x+q,y-L,z+w],[x+q,y-L,z-w],BK2,GM,[0,.3,1]);
    for(let i=0;i<lv;i++){const t=(i+rr())/lv,a=rr()*6.28,s=.10+.12*rr(),px=x+q*t,py=y-L*t,c=Math.cos(a),e=Math.sin(a),A=[px,py,z],B=[px+c*s-e*s*.45,py-s*.5,z+e*s+c*s*.45],C=[px+c*s*1.5+e*s*.2,py-s*1.5,z+e*s*1.5-c*s*.2],F=v=>v.map((q,j)=>A[j]+(q-A[j])*2),Q=[A,B,C,GD,GM,mixc(GM,GL,rr()),[c,.7,e]];g.st=A; i%4?g.tri(...Q):g.ktri(...Q,A,F(B),F(C)); g.st=null}};
  const RX=(x,y,z)=>{const p=[x,y,z];p.r=[x,0,z];return p}, roots=(g,n,r,h,c)=>{for(let i=0;i<n;i++){const a=i/n*6.28+rr()*.5,cx=Math.cos(a),sz=Math.sin(a),R=r*(2.4+rr());for(const s of[1,-1])g.ktri(RX(cx*r*.6,h*(.8+.4*rr()),sz*r*.6),RX(cx*r*.5-sz*r*.32*s,-.4,sz*r*.5+cx*r*.32*s),RX(cx*R,-.4,sz*R),c,mixc(c,MO,.5),mixc(BK2,MO,.6),[-sz*s,.3,cx*s])}};
  /* Trees grow from a few numbers: stems wander upward, limbs leave them at different heights, bend towards the light and
     fork into twigs, and leaves sit where the twigs end. Species differ in proportions; +x is the side of the road. */
  const grow=(sd,o)=>{ const g=new Leaf,q=rng(sd),J=k=>(q()-.5)*2*k,nz=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},tips=[],{bark:[b0,b1]}=o;
    const walk=(p,d,len,n,wob,up)=>{ const P=[p.slice()];d=nz(d);for(let i=0;i<n;i++){d=nz([d[0]+J(wob),d[1]+J(wob)*.6+up,d[2]+J(wob)]);p=p.map((v,k)=>v+d[k]*len/n);P.push(p)} P.d=d; return P }, on=(P,t)=>{const f=clamp(t,0,.999)*(P.length-1),i=f|0;return P[i].map((v,k)=>lerp(v,P[i+1][k],f-i))};
    const leaf=(p,r)=>tips.push([p,r*(.8+.45*q())]);
    o.stems.forEach(([dir,H,r0],si)=>{ const N=Math.max(4,Math.round(H/1.5)),P=walk([J(.1)*si,-.35,J(.1)*si],dir,H,N,o.wob,o.up??.04),R=P.map((_,i)=>{const t=i/N;return r0*(1-.72*t)*(1+.55*Math.max(0,1-t*7))}); tube(g,P,R,r0>.3?7:6,b0,b1); leaf(P[N],o.pr);
      const nl=Math.round(o.nl*(si?.7:1)); let az=q()*6.28; for(let i=0;i<nl;i++){ az+=2.39996+J(.5); const t=lerp(o.t0,.97,Math.pow((i+.5*q())/nl,.85)),a=on(P,t),k=(t-o.t0)/(1-o.t0),ca=Math.cos(az),sa=Math.sin(az),rd=o.lean?1+.55*ca*k:1; let L=o.len(k)*(.72+.56*q())*rd,el=o.el(k)+J(.18);
        if(o.lean&&a[0]+ca*L>2.4&&a[1]+Math.sin(el)*L<6.4) L*=.45; if(L<.5) continue; // nothing low over the road
        const rb=Math.min(r0*(1-.72*t)*.62,.05+L*.032),B=walk(a,[ca*Math.cos(el),Math.sin(el),sa*Math.cos(el)],L,3,.20,o.bend??.10); tube(g,B,[rb,rb*.72,rb*.48,rb*.26],4,b0,b1,.45,.95); leaf(B[3],o.pr);
        const nt=L>2.6?3:L>1.3?2:1; for(let w=0;w<nt;w++){ const s=.42+.42*(w+q()*.6)/nt,c=on(B,s),sg=w%2?1:-1,ta=az+sg*(.65+.5*q()),tl=L*(.34+.22*q()),T=walk(c,[Math.cos(ta),.30+J(.35),Math.sin(ta)],tl,2,.2,.10); tube(g,T,[rb*.42,rb*.28,rb*.14],3,b0,b1,.6,1,false); leaf(T[2],o.pr*.86); } } });
    const C=[0,1,2].map(k=>tips.reduce((a,t)=>a+t[0][k],0)/tips.length), n=Math.round(o.leaves*(mobile?.8:1)/tips.length); let rs=0;
    for(const[p,r]of tips){ rs+=Math.hypot(p[0]-C[0],p[2]-C[2])**2; puffL(g,p,r,n,o.sz,[lerp(p[0],C[0],.55),Math.min(p[1],C[1])-.4,lerp(p[2],C[2],.55)],...(o.tone||[])); }
    for(let i=0;i<(o.ropes||0);i++){const t=tips[q()*tips.length|0][0]; if(t[1]>4.5) rope(g,t[0],t[1],t[2],t[0]>2.2?Math.min(t[1]-4.6,1+1.6*q()):1.5+q()*Math.min(5.5,t[1]-2),14)}
    if(o.roots) roots(g,o.roots,o.stems[0][2],o.rh||1.4,b0); if(o.epi) for(let k=0;k<3;k++)for(let i=0;i<5;i++)frond(g,{root:[.05*k,2.6+k*2.6,0],ang:i*1.257+k,len:.95,rise:.55,drop:.95,lw:.2,n:7,c0:GD,c1:GL,rib:GM,keep:false});
    return{g,top:C[1],off:C[0],R:Math.sqrt(rs/tips.length)*1.25+o.pr*.6,k:o.shade??.68,r0:o.stems[0][2]} };
  { const G1_=hexc(0x857662),G2_=hexc(0x5f5343),W1=hexc(0x9a927f),W2=hexc(0x6f6857),R1=hexc(0x7a4f36),R2=hexc(0x4b3123),OL=[hexc(0x1e3f10),hexc(0x4c7a26),hexc(0x9fbe4a)],BG=[hexc(0x0f3518),hexc(0x2f6d34),hexc(0x77b25a)];
    const T=new Leaf; trunk(T,3.1,.35,.20,.13,12,6,hexc(0x6e5238),hexc(0x463424)); for(let i=0;i<17;i++){const t=i/17;frond(T,{root:[.35,3.08,0],ang:i*2.39996,len:2.5-.5*t,rise:1.5-1.5*t,drop:1.35+.4*t,lw:.50,n:17,w:.075,start:.08,c0:GD,c1:hexc(0x86bb4a),rib:hexc(0x6b5a2a),droop:.12})} // tree fern
    out.trees=[
      grow(11,{bark:[BK,mixc(BK,BK2,.5)],stems:[[[.36,1,.04],10.2,.46]],wob:.11,nl:12,t0:.36,len:k=>4.6-1.2*k,el:k=>.12+.55*k,lean:1,pr:1.05,leaves:1050,sz:.60,ropes:10,roots:6,rh:.6,shade:.74}), // leans over the road
      grow(23,{bark:[R1,R2],stems:[[[.44,1,-.10],9.2,.36],[[-.42,1,.35],6.2,.27]],wob:.20,nl:8,t0:.34,len:k=>4.0-1.2*k,el:k=>.05+.5*k,lean:1,pr:.95,leaves:950,sz:.56,ropes:7,roots:5,rh:.5,tone:OL}), // crooked, two stems
      grow(37,{bark:[G1_,G2_],stems:[[[.03,1,.02],16.0,.56]],wob:.07,nl:13,t0:.52,len:k=>4.4-2.6*k,el:k=>.25+.55*k,pr:1.25,leaves:1050,sz:.66,ropes:8,roots:7,rh:2.8,epi:1}), // tall canopy tree
      grow(41,{bark:[W1,W2],stems:[[[-.03,1,.05],13.5,.30]],wob:.09,nl:19,t0:.20,len:k=>2.7-1.9*k,el:k=>-.22+.55*k,bend:.02,pr:.72,leaves:950,sz:.50,tone:BG,shade:.6}), // slender, branches in tiers from low down
      grow(59,{bark:[BK,BK2],stems:[[[.42,1,.10],6.2,.42],[[-.38,1,.42],5.6,.33],[[-.12,1,-.55],5.9,.35]],wob:.17,up:-.01,nl:6,t0:.38,len:k=>3.7-1.1*k,el:k=>.10+.45*k,bend:.06,pr:.95,leaves:1100,sz:.58,roots:7,rh:.45,tone:OL,shade:.74}), // low and wide, forks at the ground
      grow(67,{bark:[W2,G2_],stems:[[[.16,1,-.14],7.4,.19]],wob:.26,nl:8,t0:.30,len:k=>2.6-1.0*k,el:k=>.30+.5*k,pr:.70,leaves:520,sz:.48,shade:.5}), // thin crooked undergrowth
      {g:T,top:3.4,off:.3,R:2.3,k:.55,r0:.2}];
    out.treeInfo=out.trees.map(t=>[t.g.p.length/9,t.g.kp.filter(k=>k).length,+t.off.toFixed(1),+t.top.toFixed(1),+t.R.toFixed(1)]); for(const t of out.trees){t.hi=t.g.geo();t.lo=t.g.low();delete t.g}
    const hi=1;
    const bu=new Leaf; for(const[x,y,z,r]of[[0,.55,0,.62],[.55,.38,.25,.45],[-.4,.36,.4,.48],[-.1,.34,-.5,.46]]) puffL(bu,[x,y,z],r,hi?30:7,hi?.30:.62,[0,.1,0],GD,hexc(0x4a8a2c),hexc(0xa3cc55)); if(hi){const F=[0xff5a4a,0xffc23a,0xf7f0ff];for(let i=0;i<9;i++){const a=i*2.4,q=.25+.6*rr();ball(bu,Math.cos(a)*q,.95-.5*q+.1*rr(),Math.sin(a)*q,.045,hexc(F[i%3]))}} out.bush=bu.geo();out.bushL=bu.low();
    // hanging greenery for rock faces, looks along +x
    const dr=new Leaf; for(let i=0;i<(hi?120:26);i++){const y=-Math.pow(rr(),1.3)*5.2,z=(rr()-.5)*2.6*(1+y*.13),x=.12+.28*rr(),s=(hi?.26:.62)*(.7+.6*rr()),k=mixc(mixc(GD,GM,rr()),GL,rr()*.55),tz=(rr()-.5)*.8;const A=[x,y,z],B=[x+.10,y-s*.45,z+s*.42],C=[x+.06,y-s*1.1,z+tz*s],D=[x+.10,y-s*.45,z-s*.42],k0=grade(mixc(k,GD,.5),.12),k1=grade(k,.5),k2=grade(k,.95),F=v=>v.map((q,j)=>A[j]+(q-A[j])*2); dr.st=A; i%4?dr.tri(A,B,C,k0,k1,k2,[1,.55,.35]).tri(A,C,D,k0,k2,k1,[1,.55,-.35]):dr.ktri(A,B,C,k0,k1,k2,[1,.55,.35],A,F(B),F(C)).ktri(A,C,D,k0,k2,k1,[1,.55,-.35],A,F(C),F(D)); dr.st=null}
    for(let i=0;i<(hi?6:2);i++) rope(dr,.25+.3*rr(),0,(rr()-.5)*2.2,3.5+3.5*rr(),hi?12:3); out.drape=dr.geo();out.drapeL=dr.low(); }
  { const g=new THREE.Group(); {const b=new THREE.BufferGeometry();for(const[n,k]of[['position',3],['normal',3],['aux',4],['occ',1]])b.setAttribute(n,FB(new Float32Array(3*k),k)); for(const m of[wallNear,wallFar,sandMid,sandFar]) g.add(new THREE.Mesh(b,m)); g.add(new THREE.InstancedMesh(b,rockFar,1)); const i=new THREE.InstancedMesh(b,rockNear,1); g.add(i); const j=i.clone(); j.receiveShadow=true; g.add(j)} for(const m of[leafMat,leafNear]) for(const s of[true,false]){const o=new THREE.InstancedMesh(out.fern,m,1);o.setColorAt(0,new THREE.Color(1,1,1));o.receiveShadow=s;g.add(o)} R.compile(g,cam,scene); } // both leaf shaders are ready before the first plant comes close
  return vegC=out; }
// forest cliffs lean over the road: metres of overhang and its growth with height
const leanOf=(z,sd,f)=>f>0?f*(8+4.2*n2(z/24,sd*9+70)):0, leanK=h=>sstep(5,21,h);
// how far the canyon wall steps back at height q above its foot (same layers as the wall mesh, without roughness)
function setback(z,sd,q){ const s=at(z),H=sd>0?s.hl:s.hr,zz=z+phase,ks=Math.min(1,H/26)*(1-.68*s.f),but=2.8*Math.abs(n2(zz/19,sd*7+60)),ln=leanOf(z,sd,s.f); let a=-.2,h=-2.5;
  for(let L=0;L<LAY;L++){ const ld=((.5+2.6*h2(L,sd+15))*(1+.9*n2(zz/23,L*5+sd))+(L==1?but:0))*ks,p=h; h=Math.max(h,0)+H/LAY*(.65+.7*h2(L,sd+5)); if(q<h) return a+.4*clamp((q-p)/(h-p),0,1)-ln*leanK(q); a+=.5+ld; } return a+6-ln; }
function wallTop(z,sd){ const s=at(z),H=sd>0?s.hl:s.hr; let h=0; for(let L=0;L<LAY;L++) h+=H/LAY*(.65+.7*h2(L,sd+5)); return h; }
const chunks=new Map();
const FE=new Float32Array(17*11*2), GX=new Float32Array((FC+1)*(ROWS+3)), GY=new Float32Array((FC+1)*(ROWS+3));
function instanced(grp,geo,mat,list,ox,oy,z0,place,shadow,thr=.2,sun=null){ if(!list.length) return null; const g=new THREE.BufferGeometry(); for(const k in geo.attributes) g.setAttribute(k,geo.attributes[k]);
  const A=new Float32Array(list.length*4),im=new THREE.InstancedMesh(g,mat,list.length),M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=V(),s=V(),c=new THREE.Color();
  list.forEach((o,i)=>{ place(o,e,p,s); p.x-=ox;p.y-=oy;p.z-=z0; im.setMatrixAt(i,M.compose(p,q.setFromEuler(e),s)); if(o.tint) im.setColorAt(i,c.set(o.tint));
    if(sun)sun(o);else bakeSun(o.x,o.y+(o.h||1),o.z,D4,1.8); A.set([BE[0],BE[1],thr,o.g||0],i*4); if(o.kind==2){o.im=im;o.ii=i} });
  g.setAttribute('aux',new THREE.InstancedBufferAttribute(A,4)); im.receiveShadow=im.userData.cast=shadow; /* cast: into the baked map, leafsh.js */ im.computeBoundingSphere(); grp.add(im); return im; }
/* Plants of all chunks are drawn from shared pools: one per geometry and detail level. A chunk only keeps records (matrices, sun
   intervals, colours, bounding spheres); every few frames a pool is refilled with the plants the lens can actually see, nearest strips
   first. So a dense forest costs what is in the frame, not what has been built around it. */
const pools=new Map(), PM=2.5; let load=0; // load 0..1: how much the detail distances are pulled in when frames take too long, see the main loop
// PM: how far the camera may move before a pool is refilled out of turn, metres
function plants(geo,mat,list,ox,oy,z0,place,cast,thr,sun){ const n=list.length; if(!n) return null; const k=geo.uuid+(thr==0?'r':''); let P=pools.get(k);
  if(!P){ if(!geo.boundingSphere) geo.computeBoundingSphere(); pools.set(k,P={geo,mat,thr,cast,recs:[],id:pools.size,near:null,far:null,sh:null,p:V(1e9,0,0),d:V(),dirty:true}) }
  const R_={P,n,ox,oy,z0,z:0,M:new Float32Array(n*16),A:new Float32Array(n*4),C:new Float32Array(n*3),S:new Float32Array(n*4)},M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=V(),s=V(),c=new THREE.Color(),B=geo.boundingSphere;
  list.forEach((o,i)=>{ place(o,e,p,s); p.x-=ox;p.y-=oy;p.z-=z0; M.compose(p,q.setFromEuler(e),s).toArray(R_.M,i*16); c.set(o.tint||0xffffff).toArray(R_.C,i*3); R_.z+=(p.z+z0)/n;
    if(!o.sun){ if(sun)sun(o);else bakeSun(o.x,o.y+(o.h||1),o.z,D4,1.8); o.sun=[BE[0],BE[1]] } R_.A.set([o.sun[0],o.sun[1],thr,o.g||0],i*4);
    p.copy(B.center).applyMatrix4(M); R_.S.set([p.x,p.y,p.z,B.radius*Math.max(s.x,s.y,s.z)*1.12+.2],i*4); });
  return R_; }
function poolMesh(P,m,n){ // room for n plants
  if(m&&m.cap>=n) return m; let cap=m?m.cap:16; while(cap<n) cap*=2; const g=new THREE.BufferGeometry(),G=P.geo; for(const k in G.attributes) g.setAttribute(k,G.attributes[k]); g.setIndex(G.index);
  const dyn=(k)=>new THREE.InstancedBufferAttribute(new Float32Array(cap*k),k).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aux',dyn(4)); const o=new THREE.InstancedMesh(g,P.mat,0); o.instanceMatrix=dyn(16); o.instanceColor=dyn(3); o.cap=cap; o.renderOrder=P.thr<0?.3:.2; o.frustumCulled=false; o.matrixAutoUpdate=false;
  o.receiveShadow=P.cast;
  if(m){ scene.remove(m); freeMesh(m) } scene.add(o); return o; }
const pB=V(0,0,0), pF={n:new Int32Array(3),R:[[],[],[]]}, pV=new THREE.Matrix4(), pD=V();
/* Far plants that cannot be seen: the line of sight runs into a cliff at a bend or through a long stretch of forest. x, z, top: the plant */
let veil=26; // metres of thicket nothing shows through
function unseen(x,z,top){ const c=cam.position,dx=x-c.x,dz=z-c.z,L=Math.hypot(dx,dz),n=Math.ceil(L/7); let leaf=0; if(veil>1e8||c.y-at(c.z).b>7) return false;
  for(let i=1;i<n;i++){ const t=i/n,q=at(c.z+dz*t),d=c.x+dx*t-q.c,a=Math.abs(d),w=(d>0?q.l:q.r)+q.tw,y=c.y+(top-c.y)*t-q.b; if(a>w+4&&y<9) return true; if(a>8&&y<8&&q.f>.6&&(leaf+=L/n)>veil) return true }
  return false; }
function poolFill(P){ const c=cam.position,e=pV.elements,z=P.thr, tx=1/cam.projectionMatrix.elements[0]+.13,ty=1/cam.projectionMatrix.elements[5]+.13+Math.abs(cam.projectionMatrix.elements[9])/cam.projectionMatrix.elements[5],
    qx=Math.hypot(1,tx),qy=Math.hypot(1,ty),lens=P.mat===leafMat,K=1-.4*load,zf=z>400?500+(z-500)*K:z>0?Math.max(z*K,Math.min(z,24)):z*K,lo=z<0?-zf*.99-PM:-1,hi=z>400?zf-500+PM:z>0?zf+PM:1e9,mir=camMode==4,sets=pF.R, kx=car.p.x-c.x,ky=car.p.y-c.y,kz=car.p.z-c.z,kk=1/(kx*kx+ky*ky+kz*kz+1e-6), way=(x,y,Z,R)=>{const t=clamp((x*kx+y*ky+Z*kz)*kk,0,1);return Math.hypot(x-kx*t,y-ky*t,Z-kz*t)<R+3}; /* way: it may stand between the lens and the car */ for(const s of sets) s.length=0;
  P.p.copy(c);P.d.copy(pD);P.dirty=false; P.recs.sort((a,b)=>Math.abs(a.z-c.z)-Math.abs(b.z-c.z));
  for(const r of P.recs){ if(Math.abs(r.z-c.z)-42>hi) continue; const S=r.S,M=r.M,dx=r.ox-c.x,dy=r.oy-c.y,dz=r.z0-c.z;
    for(let i=0;i<r.n;i++){ const j=i*4,x=S[j]+dx,y=S[j+1]+dy,Z=S[j+2]+dz,R=S[j+3]+PM*.4,ix=M[i*16+12]+dx,iz=M[i*16+14]+dz,D=Math.sqrt(ix*ix+iz*iz); if(D>hi||D<lo) continue;
      const w=-(e[2]*x+e[6]*y+e[10]*Z),vx=Math.abs(e[0]*x+e[4]*y+e[8]*Z),vy=Math.abs(e[1]*x+e[5]*y+e[9]*Z);
      if(((w>-R&&vx<w*tx+R*qx&&vy<w*ty+R*qy)||(mir&&w<R&&D<60))&&!(D>36&&z<=0&&unseen(ix+c.x,iz+c.z,y+R+c.y))) sets[lens&&(D-R<8||D<45&&way(x,y,Z,R))?0:1].push(r,i); } }
  ['near','far'].forEach((k,q)=>{ const s=sets[q],n=s.length/2; let m=P[k]; if(!n){ if(m) m.visible=false; return } m=P[k]=poolMesh(P,m,n); if(q==0){m.material=leafNear;m.renderOrder=.1} m.visible=true; m.count=n;
    const T=m.instanceMatrix.array,A=m.geometry.attributes.aux.array,C=m.instanceColor.array;
    for(let i=0;i<n;i++){ const r=s[i*2],a=s[i*2+1],M=r.M,o=i*16,t=a*16; for(let v=0;v<16;v++) T[o+v]=M[t+v]; T[o+12]=M[t+12]+(r.ox-pB.x);T[o+13]=M[t+13]+(r.oy-pB.y);T[o+14]=M[t+14]+(r.z0-pB.z);
      for(let v=0;v<4;v++) A[i*4+v]=r.A[a*4+v]; A[i*4+2]=zf; for(let v=0;v<3;v++) C[i*3+v]=r.C[a*3+v]; }
    for(const[a,w]of[[m.instanceMatrix,16],[m.geometry.attributes.aux,4],[m.instanceColor,3]]){ a.clearUpdateRanges();a.addUpdateRange(0,n*w);a.needsUpdate=true } m.position.copy(pB); m.updateMatrix(); }); }
let poolN=0;
function poolStep(){ const c=cam.position; cam.updateMatrixWorld(); pV.copy(cam.matrixWorldInverse); cam.getWorldDirection(pD); poolN++;
  // the shared origin moves rarely, so the numbers in the buffers stay exactly the same from one refill to the next
  let all=false; if(Math.abs(c.x-pB.x)>400||Math.abs(c.y-pB.y)>400||Math.abs(c.z-pB.z)>800){ pB.set(Math.round(c.x/256)*256,Math.round(c.y/256)*256,Math.round(c.z/256)*256); all=true }
  for(const P of pools.values()) if(all||P.dirty||(poolN+P.id)%6==0||P.d.dot(pD)<.9962||P.p.distanceToSquared(c)>PM*PM) poolFill(P); }
function* buildChunk(ci){
  const z0=ci*CH, grp=new THREE.Group(), rocks=[], brush=[], sink=[], stain=(x,z,a,b,h=1e6,y)=>{const g=groundAt(x,z),e=.6; return sink.push(x,z,a,b,h,y===undefined?0:y-g,(groundAt(x+e,z)-groundAt(x-e,z))/2/e,(groundAt(x,z+e)-groundAt(x,z-e))/2/e)-8}, /* outline, half height and centre above the ground, slope of the ground: see shSink */ s0={...at(z0+CH/2)}, ox=s0.c, oy=s0.b, lake=s0.o>.4?lakeNear(z0+CH/2):null; grp.position.set(ox,oy,z0); let flo;
  const fe=new Float32Array(17*11*2); const colD=(s,i)=>{const u=i/FC*2-1,e=1+.9*s.pl;return Math.sign(u)*Math.pow(Math.abs(u),e)*((u>0?s.l:s.r)+s.tw+1.2)};
  { // floor: heights with one border row on each side, normals from neighbours, sun intervals on a coarse lattice
    const W=FC+1,n=W*(ROWS+1),P=new Float32Array(n*3),N=new Float32Array(n*3),A=new Float32Array(n*4);
    for(let j=-1;j<=ROWS+1;j++){ const z=z0+j*CH/ROWS,s={...at(z)},o=(j+1)*W; for(let i=0;i<=FC;i++){const x=s.c+colD(s,i);GX[o+i]=x;GY[o+i]=groundAt(x,z)} }
    const gx=GX.slice(),gy=GY.slice(); yield;
    for(let b=0;b<=10;b++){ for(let a=0;a<=16;a++){const o=(b*4+1)*W+a*4;bakeSun(gx[o],gy[o]+.1,z0+b*4,D7,1.6);fe[(b*17+a)*2]=BE[0];fe[(b*17+a)*2+1]=BE[1]} if(b%2) yield; }
    for(let j=0,k=0;j<=ROWS;j++){ const z=z0+j*CH/ROWS,s={...at(z)},o=(j+1)*W,L=s.o>.3?lakeNear(z):null,b=Math.min(9,j>>2),fb=j/4-b;
      for(let i=0;i<=FC;i++,k++){ const q=o+i,l=i?q-1:q,r=i<FC?q+1:q,x=gx[q],y=gy[q],d=x-s.c,ad=Math.abs(d);
        const sx=(gy[r]-gy[l])/(gx[r]-gx[l]), dxz=(gx[q+W]-gx[q-W])/2, sz=(gy[q+W]-gy[q-W])/2-sx*dxz, m=1/Math.hypot(sx,1,sz);
        P[k*3]=x-ox;P[k*3+1]=y-oy;P[k*3+2]=z-z0;N[k*3]=-sx*m;N[k*3+1]=m;N[k*3+2]=-sz*m;
        const a=Math.min(15,i>>2),fa=i/4-a,e=(b*17+a)*2; for(let c=0;c<2;c++) A[k*4+c]=lerp(lerp(fe[e+c],fe[e+2+c],fa),lerp(fe[e+34+c],fe[e+36+c],fa),fb);
        A[k*4+2]=Math.max(0,ad-(d>0?s.l:s.r))/9-s.f*Math.max(sstep(5.2,2.4,ad),.9*sstep(.75,1.35,Math.hypot(sx,sz))); let g=-s.sm*sstep(5.2,3.2,ad); if(L) g=s.o*clamp(.45+.75*sstep(1.6,.2,Math.abs(y-L.lvl-.25))*(1-.4*sstep(0,3,ad<4?3-ad*.7:0)),0,1); A[k*4+3]=g+2*s.f; }
      if(j%10==9) yield; }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',BA(P,3));g.setAttribute('normal',BA(N,3));g.setAttribute('aux',BA(A,4));g.setIndex(floorIB); flo=g;
    const m=new THREE.Mesh(g,sandMat); m.receiveShadow=true; grp.add(m); }
  { const n=WC*(WR+1)*2,P=new Float32Array(n*3),A=new Float32Array(n*4),O=new Float32Array(n); let k=0;
    for(const sd of [1,-1]) for(let j=0;j<=WR;j++){
      const z=z0+j*CH/WR,s={...at(z)},c=s.c,ft=(sd>0?s.l:s.r)+s.tw,H=sd>0?s.hl:s.hr,y0=groundAt(c+sd*ft,z),ks=Math.min(1,H/26)*(1-.68*s.f),ln=leanOf(z,sd,s.f);
      const zz=z+phase, but=2.8*Math.abs(n2(zz/19,sd*7+60)), gap=gapAt(z,sd); let a=-.2, h=-2.5;
      const put=(a,h,rough)=>{ const cl=gap>.02?gap*sstep(17,4,h):0; O[k]=.92*cl; // no baked shading on the cliffs, dark bands made the layers look torn apart; only the cleft of a brook is dark
        const yy=y0+h, nx=rough*(1.7*n2(zz/6.5,h/5+sd*40)+.8*n2(zz/2.7,h/2.4+sd*80));
        const x=c+sd*(ft+Math.max(a+nx,-1.6)+cl*10-ln*leanK(h)), zj=z+(j>0&&j<WR?.55*n2(zz/2,h+sd*9)*rough:0);
        P[k*3]=x-ox;P[k*3+1]=yy+(rough?.5*n2(zz/4,h*3):0)-oy;P[k*3+2]=zj-z0;
        if(j%2==0){bakeSun(x-sd*1.6,yy+.8,z,D4,1.8);A[k*4]=BE[0];A[k*4+1]=BE[1]} A[k*4+2]=clamp(h/12,0,1);A[k*4+3]=s.o*sstep(16,2,h)+2*s.f;k++; };
      put(a,h,0);
      for(let L=0;L<LAY;L++){ const ch=H/LAY*(.65+.7*h2(L,sd+5)), ld=((.5+2.6*h2(L,sd+15))*(1+.9*n2(zz/23,L*5+sd))+(L==1?but:0))*ks;
        put(a,h<0?.3:h+.3,1); put(a+.3,h+ch*.55,1.15); h=Math.max(h,0)+ch; put(a+.5,h,1); a+=.5+ld; }
      put(a+9,h+2+3*n2(zz/16,sd*3+90),1.5); put(a+30,h+7*n2(zz/40,sd*3+95),1); put(a+95,h-14,1);
      if(j%2==0) yield; }
    for(let q=0;q<2;q++)for(let j=1;j<WR;j+=2)for(let i=0;i<WC;i++){const o=(q*WC*(WR+1)+j*WC+i)*4,w=WC*4;for(let c=0;c<2;c++)A[o+c]=(A[o-w+c]+A[o+w+c])/2}
    const g=new THREE.BufferGeometry(); g.setAttribute('position',BA(P,3));g.setAttribute('aux',BA(A,4));g.setAttribute('occ',BA(O,1));g.setIndex(wallIB);
    grp.add(new THREE.Mesh(g,wallMat)); }
  for(const o of archesOf(ci)){ const Q=10,P=[],A=[],I=[],pt=t=>{ // arc parameter → point, dense where the curve is steep
      const a=t*Math.PI,cu=Math.cos(a),u=Math.sign(cu)*Math.pow(Math.abs(cu),2/o.p*.95); return [o.x0+u*o.w,archY(o,u),o.z+o.k*u,u]; };
    const ring=(x,y,z,nx,ny,th,i,ay,az)=>{ for(let j=0;j<Q;j++){ const an=j/Q*6.283,cn=Math.cos(an),sn=Math.sin(an),sp=v=>Math.sign(v)*Math.pow(Math.abs(v),o.sq),
        k=th*(1+(.14+o.ro*.7)*n2(i*.9+o.sd,j*1.3+o.z)+.12*n2(i*2.1,j*2.7)+o.ro*.45*(h2(i*31+j,ci+17)-.5)),v=sp(sn)*k*ay; P.push(x+nx*v-ox,y+ny*v-oy,z+sp(cn)*k*az-z0); A.push(BE[0],BE[1],.55,s0.o*.5+2*s0.f); } };
    // rings that cross the ground leave their outline for the dark stain under the rock; near: only the closest one
    const foot=(n,near)=>{ let best=null,bd=1e9; for(let i=0,b=P.length/3-(n+1)*Q;i<=n;i++,b+=Q){ let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z2=1e9,z1=-1e9; for(let j=0;j<Q;j++){const q=(b+j)*3;x0=Math.min(x0,P[q]);x1=Math.max(x1,P[q]);y0=Math.min(y0,P[q+1]);y1=Math.max(y1,P[q+1]);z2=Math.min(z2,P[q+2]);z1=Math.max(z1,P[q+2])}
        const x=(x0+x1)/2+ox,z=(z2+z1)/2+z0,g=groundAt(x,z)-oy,e=[x,z,(x1-x0)/2,(z1-z2)/2]; if(near){const d=Math.abs((y0+y1)/2-g);if(d<bd){bd=d;best=e}} else if(y0<g+.3&&y1>g-.5&&Math.abs((y0+y1)/2-g)<1.2) stain(...e); } if(best&&bd<2.5) stain(...best); };
    const tube=n=>{const b=P.length/3-(n+1)*Q; for(let i=0;i<n;i++)for(let j=0;j<Q;j++){const a=b+i*Q+j,d=b+i*Q+(j+1)%Q;I.push(a,d,a+Q,d,d+Q,a+Q)}};
    { const RS=32; for(let i=0;i<=RS;i++){ const t=i/RS,[x,y,z,u]=pt(t),a=pt(Math.max(0,t-.02)),b=pt(Math.min(1,t+.02)); let tx=b[0]-a[0],ty=b[1]-a[1];const tl=Math.hypot(tx,ty)||1;
        const foot=o.legs==1||o.legs==Math.sign(u)?1+.6*Math.pow(1-clamp((y-o.y0-o.e*u)/o.H,0,1),2.2):1, th=Math.max(.02,archT(o,u)*foot); if(i%2==0) bakeSun(x,y+th*o.ay+.8,z+1,D4,1.8); ring(x,y,z,ty/tl,-tx/tl,th,i,o.ay,o.az); } tube(RS); if(o.legs) foot(RS); }
    if(o.col){ const l=o.col,n=9; bakeSun(l.x-l.s*3,l.y+4,l.z+2,D4,1.8); for(let i=0;i<=n;i++){const f=i/n; ring(l.x+.5*n2(f*3,o.sd),lerp(l.y,l.t,f),l.z,1,0,l.r*(.8+1.1*Math.pow(Math.abs(f*2-1.1),2.2)),i+50,1,1)} // rings lie flat here
      const b=P.length/3-(n+1)*Q; for(let i=0;i<=n;i++)for(let j=0;j<Q;j++) P[(b+i*Q+j)*3+1]=lerp(l.y,l.t,i/n)-oy; tube(n); foot(n,1); rocks.push({x:l.x,z:l.z,y:groundAt(l.x,l.z),r:l.r*1.35,h:9,kind:4}); }
    const g=new THREE.BufferGeometry();g.setAttribute('position',FB(P,3));g.setAttribute('aux',FB(A,4));g.setIndex(I);grp.add(new THREE.Mesh(g,wallMat));
    if(o.legs) for(const e of o.legs==1?[1,-1]:[o.legs]){ const x=o.x0+e*o.w,z=o.z+e*o.k; rocks.push({x,z,y:groundAt(x,z),r:archT(o,e)*Math.max(.8,Math.min(1.4,o.az))*1.3,h:9,kind:4}); }
    yield; }
  if(s0.tn>.3){ // tunnel bore and rock faces around its mouths
    const si=Math.floor((z0+1)/SEG),za=si*SEG+TA,zb=si*SEG+TB,lo=Math.max(z0,za),hi=Math.min(z0+CH,zb),Q=14;
    const bore=(z,j,o)=>{const s=at(z),f=j/Q*(Math.PI+.5)-.25,R=s.l+s.tw+.7,k=1+.13*n2(z/4.5,j*1.7)+.05*n2(z/1.9,j*3+50);return o.set(s.c+Math.cos(f)*R*k,s.b+Math.sin(f)*TH*k,z)}, p=V();
    if(typeOf(si)==TUNNEL&&hi>lo){ const n=Math.max(1,Math.round((hi-lo)/2)),P=[],A=[],I=[];
      for(let i=0;i<=n;i++){const z=lo+(hi-lo)*i/n;for(let j=0;j<=Q;j++){bore(z,j,p);P.push(p.x-ox,p.y-oy,z-z0);A.push(1+clamp(tunnelIn(z)/12,0,1),0,.3,0);if(i<n&&j<Q){const a=i*(Q+1)+j,b=a+Q+1;I.push(a,b,a+1,a+1,b,b+1)}}}
      const g=new THREE.BufferGeometry();g.setAttribute('position',FB(P,3));g.setAttribute('aux',FB(A,4));g.setIndex(I);grp.add(new THREE.Mesh(g,wallMat));
      const cr=[],r=rng(ci*77+SEED); for(let z=lo+3;z<hi;z+=5+r()*7){const s=at(z),sd=r()<.5?1:-1,n=2+(r()*3|0);for(let i=0;i<n;i++){const x=s.c+sd*(s.l+s.tw-1-r()*1.2),zz=z+r()*1.2;cr.push(x,groundAt(x,zz),zz,.10+r()*.13,.35+r()*.8,r()*6,sd)}}
      const im=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1,0),crystalMat,cr.length/7),M=new THREE.Matrix4(),q=new THREE.Quaternion();
      for(let i=0;i<cr.length;i+=7){q.setFromEuler(new THREE.Euler(Math.sin(cr[i+5])*.35,cr[i+5],cr[i+6]*.4));im.setMatrixAt(i/7,M.compose(V(cr[i]-ox,cr[i+1]+cr[i+4]*.4-oy,cr[i+2]-z0),q,V(cr[i+3],cr[i+4],cr[i+3])))} im.computeBoundingSphere(); grp.add(im); yield; }
    for(const[zp,dir]of[[za,-1],[zb,1]]) if(typeOf(si)==TUNNEL&&zp>=z0&&zp<z0+CH){ const K=8,P=[],A=[],I=[],s={...at(zp)};
      for(let k=0;k<=K;k++)for(let j=0;j<=Q;j++){ const f=j/Q*(Math.PI+.5)-.25,t=k/K; bore(zp,j,p); 
          const x=p.x+Math.cos(f)*t*30,y=p.y+Math.max(0,Math.sin(f))*t*(s.hl-TH+6)+(k?1.5*n2(j*1.9,k*2.3+zp):0), step=k%2?0:1.2, zz=zp+dir*(k==0?.2:2.6-t*9+step+1.6*n2(j*1.3+k*3.1,zp+k));
          P.push(x-ox,y-oy,zz-z0); bakeSun(x,y+1,zz+dir*1.5,D4,1.8); if(BE[0]>=1){BE[0]=-.1;BE[1]=1.1} if(k==0){BE[0]=1;BE[1]=0} A.push(BE[0],BE[1],clamp(t*2,0,1),0);
          if(k<K&&j<Q){const a=k*(Q+1)+j,b=a+Q+1;I.push(a,b,a+1,a+1,b,b+1)} }
      const g=new THREE.BufferGeometry();g.setAttribute('position',FB(P,3));g.setAttribute('aux',FB(A,4));g.setIndex(I);grp.add(new THREE.Mesh(g,wallMat)); yield; } }
  const falls=[], ledges=[]; for(const lk of [lakeNear(z0+1),...streamsNear(z0+1)]) if(lk&&lk.zc>=z0&&lk.zc<z0+CH){ // water surface and waterfalls, owned by the chunk holding the lake centre
    const foot=z=>{const s={...at(z)},ft=(lk.sd>0?s.l:s.r)+s.tw;return{c:s.c,ft,H:lk.sd>0?s.hl:s.hr,y:groundAt(s.c+lk.sd*ft,z)}}, p=[],uv=[],fx=[],ix=[], tan=(foot(lk.zc+1).c-foot(lk.zc-1).c)/2;
    // sheet: path of [distance from axis, height above lake, width factor, foam]
    const back=(z,h)=>Math.max(0,setback(z,lk.sd,lk.lvl+h-foot(z).y));
    const sheet=(F,path,z,w,sd,off)=>{ if(F.kind!=4) path=path.map(([d,h,k,fo])=>[d+back(F.z,h),h,k,fo]); let len=0; const b0=p.length/3,C=8; path.forEach(([d,h,k,fo],i)=>{ if(i)len+=Math.hypot(d-path[i-1][0],h-path[i-1][1]); for(let j=0;j<=C;j++){ const q=(j/C-.5)*w*k, zz=z+q, r=n2(j*.9+sd,i*.35+F.seed)*.35;
        p.push(F.c+lk.sd*(d+off+r)+tan*q-ox,lk.lvl+h-oy+(fo>.5?.04:0),zz-z0);uv.push(j/C,len,w*k);fx.push(fo,sd%17);
        if(i<path.length-1&&j<C){const a=b0+i*(C+1)+j,b=a+C+1;ix.push(a,b,a+1,a+1,b,b+1)} } }); };
    const drop=(out,d0,h0,d1,h1,k0,k1,n)=>{for(let i=1;i<=n;i++){const t=i/n;out.push([lerp(d0,d1,Math.sqrt(t)),h0-(h0-h1)*t*(.3+.7*t),lerp(k0,k1,t),Math.max(0,(t-.72)/.28)**2])}};
    lk.hits=[];
    for(const F of lk.falls){ p.length=uv.length=fx.length=ix.length=0; const {c,ft,H}=foot(F.z); F.c=c; const top=H*F.hk, hit=(d,h,w,pw)=>lk.hits.push({sd:lk.sd,x:c+lk.sd*(d+back(F.z,h)),y:lk.lvl+h,z:F.z,w,pw}), rock=(d,h,w,n,r)=>{for(let i=0;i<n;i++){const q=n>1?i/(n-1)-.5:0,z=F.z+q*w+(h2(i,n+F.z|0)-.5)*.8;ledges.push({x:c+tan*q*w+lk.sd*(d+back(F.z,h)+h2(i,7+n)*1.1),z,y:lk.lvl+h-r*.62,r:r*(.8+.5*h2(i,9+n)),h:r*.62,kind:5,a:h2(i,F.z|0)*6,g:.9,b:[.2,.2,.6]})}};
      if(F.kind==4){ // free fall from an overhanging lip into the stream
        const y=foot(F.z).y,lip=ft+setback(F.z,lk.sd,lk.lvl+top-y)-.4,d1=Math.max(5.5,Math.min(lip-1.7,ft-2.2)),path=[[lip+5,top+.5,.8,0],[lip+1.5,top+.2,.85,0],[lip-.1,top,.9,.1]]; drop(path,lip-.1,top,d1,-.05,.9,1.25,16); sheet(F,path,F.z,F.w,1,0); sheet(F,path,F.z+.25,F.w*.7,5,-.22);
        lk.hits.push({sd:lk.sd,x:c+lk.sd*d1,y:lk.lvl,z:F.z,w:F.w*1.2,pw:.9}); for(let i=0;i<7;i++){const a=i*.9+F.seed,z=F.z+Math.sin(a)*(F.w*.7+1),x=c+lk.sd*(d1+1.6+Math.cos(a)*1.6);ledges.push({x,z,y:lk.lvl-.35,r:.5+.7*h2(i,F.z|0),h:.45+.5*h2(i,3+F.z|0),kind:5,a,g:2,b:[.3,.3,.6]})} }
      else if(F.kind==1){ // cascade: three or four basins stepping down the talus
        const n=F.main?4:3, path=[[ft+5,top+.6,.55,0],[ft+3.5,top+.3,.6,0]]; let d=ft+2.6,h=top; path.push([d,h,.62,.1]);
        for(let i=0;i<n;i++){ const last=i==n-1,h1=last?0:top*[.60,.33,.14][i+(n==3?1:0)]*1.0, d1=d-1.0-.25*i, k0=.62+i*.22,k1=k0+.12; rock(d+.9,h+.1,F.w*k0*1.5,4,1.5); drop(path,d,h,d1,h1,k0,k1,7); hit(d1-.5,h1,F.w*k1,last?1:.55);
          if(!last){ const run=2.1+h2(i,F.z|0)*1.4; rock(d1-run*.4,h1-.15,F.w*(k1+.35),5,1.7); path.push([d1-run*.45,h1-.05,k1+.16,.75],[d1-run,h1-.12,k1+.12,.35]); d=d1-run; h=h1-.12; } }
        sheet(F,path,F.z,F.w,1,0); sheet(F,path,F.z+.3,F.w*.7,5,-.16); }
      else { const strands=F.kind==3?3:1; for(let q=0;q<strands;q++){ const w=F.w*(strands>1?[.42,.26,.2][q]:1), z=F.z+(strands>1?[-1.4,1.9,3.6][q]:0), tp=top*(strands>1?[1,.86,.7][q]:1), path=[[ft+5,tp+.5,.8,0],[ft+4,tp+.2,.85,0],[ft+1.4,tp-.1,.9,.15]]; rock(ft+2.6,tp+.1,F.w*1.1,strands>1?2:4,1.5);
            if(F.kind==0||F.kind==3){ const m=tp*(.34+.1*q); drop(path,ft+1.4,tp-.1,ft-1.0,m,.9,1,8); path.push([ft-1.5,m-.1,1.1,.6]); if(!q){rock(ft+.2,m-.1,w*1.6,3,1.3);hit(ft-1.2,m,w,.35)} drop(path,ft-1.5,m-.1,ft-2.9,0,1.1,1.35,7); }
            else drop(path,ft+1.4,tp-.1,ft-2.4,0,.9,1.06,13);
            sheet(F,path,z,w,1+q*3,0); sheet(F,path,z+.2,w*.72,4+q*3,-.2); hit(ft-3,0,w*1.2,F.kind==2?1:.8); } }
      if(F.kind!=4) rock(ft-3.6,.25,F.w*1.7,F.main?6:4,.95);
      const g=new THREE.BufferGeometry();g.setAttribute('position',FB(p,3));g.setAttribute('fuv',FB(uv,3));g.setAttribute('ffx',FB(fx,2));g.setIndex([...ix]);g.computeVertexNormals();const f=new THREE.Mesh(g,fallMat),b=lk.hits[lk.hits.length-1];f.renderOrder=2;f.userData={x:b.x+(F.kind==4?0:lk.sd*.6),z:F.z,t:tan};grp.add(f);falls.push(f); yield; }
    let g;
    const ST=lk.stream,X=ST?64:76,Z=ST?40:120,ZR=ST?8.5:58,XQ=at(ST?lk.zc:lk.zf),X0=-(lk.sd>0?XQ.r:XQ.l)-XQ.tw-9,XW=ST?XQ.l+XQ.r+2*XQ.tw+9.5:35-X0,P=[],D=[],A=[],I=[],base=lk.hits.filter(h=>h.y<lk.lvl+.5),GX=X/4,GZ=ST?8:18,SG=[];
    for(let j=0;j<=GZ;j++){const z=lk.zc-ZR+j*2*ZR/GZ,c=at(z).c;for(let i=0;i<=GX;i++){bakeSun(c+(X0+i/GX*XW)*lk.sd,lk.lvl,z,D4,1.7);SG.push([BE[0],BE[1]])} if(j%4==3) yield;}
    const sunAt=(i,j,k)=>{const u=i/4,v=j*GZ/Z,a=Math.min(GX-1,u|0),b=Math.min(GZ-1,v|0),q=(m,n)=>SG[n*(GX+1)+m][k];return lerp(lerp(q(a,b),q(a+1,b),u-a),lerp(q(a,b+1),q(a+1,b+1),u-a),v-b)};
    for(let j=0;j<=Z;j++){const z=lk.zc-ZR+j*2*ZR/Z,s={...at(z)};for(let i=0;i<=X;i++){const d=(X0+i/X*XW)*lk.sd,x=s.c+d;P.push(x-ox,lk.lvl-oy,z-z0); let r=99,pw=0; for(const h of base){const e=Math.hypot(x-h.x,Math.max(0,Math.abs(z-h.z)-h.w*.4));if(e<r){r=e;pw=h.pw}} D.push(lk.lvl-groundAt(x,z),r,pw);
        A.push(sunAt(i,j,0),sunAt(i,j,1),lk.tur,ST?2:0);if(i<X&&j<Z){const a=j*(X+1)+i,b=a+X+1;I.push(a,b,a+1,a+1,b,b+1)}} if(j%8==7) yield;}
    g=new THREE.BufferGeometry();g.setAttribute('position',FB(P,3));g.setAttribute('dep',FB(D,3));g.setAttribute('aux',FB(A,4));g.setIndex(I);g.computeBoundingSphere();const m=new THREE.Mesh(g,waterMat);m.renderOrder=1;m.onBeforeRender=seeWater;grp.add(m); yield; }
  { const r=rng(ci*7919+SEED),list=ledges,palms=[[],[],[]],ferns=[],broads=[],reeds=[],turf=[],pads=[],trees=Array.from({length:7},()=>[]),rim=[[],[],[]],bush=[],drape=[],fernF=[],VQ=mobile?.7:1;
    const add=(d,z,rad,kind)=>{ if(rad>.3&&gapAt(z,d>0?1:-1)>.2) return; const s=at(z),x=s.c+d,fl=kind==1?.42+r()*.2:.6+r()*.5; const y=groundAt(x,z),sl=Math.hypot(groundAt(x+.5,z)-groundAt(x-.5,z),groundAt(x,z+.5)-groundAt(x,z-.5)); list.push({x,z,y:y-(kind==2?rad*sl*.6:0),r:rad,h:rad*fl,kind,a:r()*6.28,g:s0.o*.7+2*s0.f,b:[r(),r(),r()]})};
    const {pl,sm,rk,tn,o,f:fo}=s0, wd=pl*22, quiet=Math.abs(z0)<=30?.3:1;
    for(let i=0;i<60+rk*50;i++) add((r()*2-1)*(17+wd*.3)*(tn>.5?.5:1),z0+r()*CH,.035+r()*r()*.13,0);
    for(let i=0,n=12*(1-.85*sm)*(1+.35*rk)*(1-.5*tn)*(1-.55*fo)*quiet;i<n;i++){ const d=(r()*2-1)*(12+wd*.5)*(tn>.5?.6:1),q=r(); if(Math.abs(d)<3.6&&q<.72) continue; add(d,z0+r()*CH,.22+r()*(Math.abs(d)<3.6?.12:.27),1); }
    for(let i=0,n=20+rk*10;i<n;i++){const z=z0+r()*CH,s=at(z),sd=r()<.5?1:-1,w=sd>0?s.l:s.r,q=r(),tw=s.tw; add(sd*(w+tw*(.25+r()*.6)),z,(.35+q*q*2.1)*(tn>.5?.3:1),2);}
    for(let i=0,n=(rk*2.2+pl*6+(r()<.6?1.5:0))*(1-sm)*(1-tn)*(1-fo)*quiet;i<n-.5;i++){const sd=r()<.5?1:-1;add(sd*(7+r()*(6+wd*1.6)),z0+r()*CH,.7+r()*(1.0+pl*1.2),2);}
    // every tree gets its own height, spread and trunk thickness
    const shape=(s0_,h0,h1)=>({s:s0_,sy:lerp(h0,h1,r()),w:.82+r()*.36,th:.62*Math.pow(2.9,r())});
    if(o>.35){ const spot=(n,arr,min,mk)=>{for(let i=0;i<n;i++){const z=z0+r()*CH,s={...at(z)},L=lakeNear(z),sd=r()<.62?(L?L.sd:1):-1,w=(sd>0?s.l:s.r)+s.tw-1.5,d=sd*(min+r()*(w-min)),x=s.c+d,y=groundAt(x,z);if(!L||y<L.lvl+.05||(y>L.lvl+3.5&&r()<.45)||(arr===ferns&&n2(x/6,z/6)<.02)||(arr===broads&&n2(x/7+20,z/7)<0))continue;arr.push(mk(x,y,z))}};
      const tints=[0xffffff,0xf0ffe0,0xe0f0c8,0xfff4d0],tn_=()=>tints[r()*4|0], q=k=>k*s0.o|0, L_=lakeNear;
      // three storeys, as in a real oasis: tall palms in groves, young palms and shrubs under them, ferns and grass on the ground
      const pal=(min,sc,v0)=>(x,y,z)=>{const v=v0??(r()<.40?0:r()<.75?1:2);return{x,y,z,v,...(sc<.6?{s:sc*(.8+r()*.5)}:{...shape(sc*(.82+r()*.36),.66,1.42),w:1}),a:r()*6.28,h:5*sc,t:(r()-.5)*.18,tint:tn_(),young:sc<.6}}, wet=(x,z,m)=>{const wl=waterLevel(z);return wl>-1e8&&groundAt(x,z)<wl+m};
      spot(q(48),{push:o=>palms[o.v].push(o)},6.2,pal(6.2,1));
      for(const g of palms.flat()) if(g.v<2&&r()<.62) for(let k=0,n=1+(r()*2.4|0);k<n;k++){ const a=r()*6.28,e=1.3+r()*2.2,x=g.x+Math.cos(a)*e,z=g.z+Math.sin(a)*e; if(Math.abs(x-at(z).c)<6.2||wet(x,z,.05)) continue; palms[g.v].push({x,y:groundAt(x,z),z,v:g.v,...shape(.5+r()*.5,.70,1.35),w:1,a:r()*6.28,h:3,t:.10+r()*.14,tint:tn_()}); } // clumps
      spot(q(16),{push:o=>trees[o.v].push(o)},8.5,(x,y,z)=>{const v=[4,4,3,5][r()*4|0];return{x,y:y-.1,z,v,a:r()*6.28,h:5,t:(r()-.5)*.12,tint:tn_(),...shape(.62+r()*.42,.70,1.25)}}); // broadleaf trees between the palms
      spot(q(46),{push:o=>palms[o.v].push(o)},5.2,(x,y,z)=>pal(5,.30,r()<.6?1:2)(x,y+.1-.9*0,z));
      spot(q(150*VQ),bush,4.6,(x,y,z)=>({x,y,z,s:.7+r()+1.5*r()**5,a:r()*6.28,h:.7,t:0,tint:tn_()}));
      spot(q(230*VQ),ferns,4.4,(x,y,z)=>({x,y,z,s:.7+r()*r()*1.4,a:r()*6.28,h:.6,t:0,tint:tn_()}));
      spot(q(260*VQ),fernF,4.2,(x,y,z)=>({x,y,z,s:.6+r()*1.0,a:r()*6.28,h:.6,t:0,tint:tn_()}));
      spot(q(150*VQ),broads,5,(x,y,z)=>({x,y,z,s:.65+r()*r()*1.3,a:r()*6.28,h:.9,t:0,tint:tn_()}));
      for(let i=0;i<q(150*VQ);i++){ const z=z0+r()*CH,s={...at(z)},sd=r()<.5?1:-1,w=sd>0?s.l:s.r,x=s.c+sd*(w+s.tw*(.05+.9*r())),y=groundAt(x,z); if(wet(x,z,.08)||L_(z)?.hits?.some(h=>Math.hypot(h.x-x,h.z-z)<3.5)) continue; const v=r(),o={x,y,z,s:.8+r()*1.0,a:r()*6.28,h:.7,t:0,tint:tn_()}; // green belt along the foot of the cliffs
        v<.45?bush.push({...o,s:o.s+1.2*r()**3}):v<.72?fernF.push(o):v<.92?broads.push(o):palms[r()<.5?1:2].push({...o,s:.4+r()*.5,h:3}); }
      for(let i=0;i<q(44);i++){ const z=z0+r()*CH,s={...at(z)},sd=r()<.5?1:-1,ft=(sd>0?s.l:s.r)+s.tw,y0=groundAt(s.c+sd*ft,z),h=2.5+r()*r()*17,zz=z+phase; if(L_(z)?.hits?.some(H=>H.sd==sd&&Math.abs(H.z-z)<H.w*.6+2)) continue; const nx=1.7*n2(zz/6.5,h/5+sd*40)+.8*n2(zz/2.7,h/2.4+sd*80); drape.push({x:s.c+sd*(ft+Math.max(-1.6,setback(z,sd,h)+nx)-.25),y:y0+h,z,s:.8+r()*.9,a:(sd>0?Math.PI:0)+(r()-.5)*.5,h:0,t:0,tint:tn_()}); }
      const L=lakeNear(z0+CH/2); if(L) for(let i=0;i<900;i++){ const z=z0+r()*CH,s={...at(z)},d=L.sd*(3.5+r()*30),x=s.c+d,y=groundAt(x,z),dp=L.lvl-y; if(Math.abs(z-L.zc)>54||L.hits?.some(h=>Math.hypot(h.x-x,h.z-z)<5)) continue; // shoreline reeds and lily pads, only where the water surface really is
          if(dp>-.12&&dp<.42&&reeds.length<150&&n2(x/5,z/5)>-.3) reeds.push({x,z,y:y+.25,s:.7+r()*.6,a:r()*6.28,h:1,t:(r()-.5)*.1,tint:tn_()});
          else if(dp>.55&&pads.length<46&&n2(x/6+40,z/6)>.0){ const sc=.6+r()*.7,e=1.35*sc; if([0,.8,1.6,2.4,3.1,3.9,4.7,5.5].map(a=>[Math.cos(a)*e,Math.sin(a)*e]).every(([a,b])=>L.lvl-groundAt(x+a,z+b)>.3)) pads.push({x,z,y:L.lvl+.08+.006-.012*sc,s:sc,a:r()*6.28,h:.3,t:0,tint:tn_()}); } } }
    if(fo>.02){ // dense forest: overhanging trees, tree ferns, understorey, hanging greenery on the cliffs
      const tints=[0xffffff,0xeaffd8,0xd8ecc0,0xfff6d0,0xc8e6b8],tn_=()=>tints[r()*5|0], G=2, sow=(n,arr,min,pw,mk)=>{for(let i=0;i<n;i++){const z=z0+r()*CH,s={...at(z)};if(r()>s.f*1.15)continue;const sd=r()<.5?1:-1,w=(sd>0?s.l:s.r)+s.tw-.6,e=min+Math.pow(r(),pw)*(w-min),x=s.c+sd*e,y=groundAt(x,z),wl=waterLevel(z);if(wl>-1e8&&y<wl+.06)continue;const o=mk(x,y,z,sd,e);if(o)arr.push({x,y,z,a:r()*6.28,t:0,g:G,h:.6,tint:tn_(),...o})}};
      for(const sd of[1,-1]) for(let z=z0+r()*5;z<z0+CH;z+=2.6+7*r()*r()+r()*2){ const s={...at(z)}; if(r()>s.f*1.3||n2(z/15+sd*9,3)>.55||streamsNear(z).some(q=>Math.abs(q.zc-z)<4.2)) continue; const e=6.7+r()*r()*7,x=s.c+sd*e,q=r(),v=e>9.6&&q<.45?4:q<.60?0:1; // groups and clearings, not a fence
        trees[v].push({x,y:groundAt(x-sd*.45,z)-.12-r()*.25,z,a:(sd>0?Math.PI:0)+(r()-.5)*1.3,h:8,t:(r()-.5)*.07,g:1.45,tint:tn_(),...shape(.84+r()*.28,.72,1.38)}); }
      sow(9,trees[2],9.5,1,()=>({h:14,g:1.3,t:(r()-.5)*.06,...shape(.75+r()*.35,.72,1.30)}));
      sow(11,trees[3],8.2,1,()=>({h:9,g:1.3,t:(r()-.5)*.08,...shape(.70+r()*.45,.62,1.35)}));
      sow(6,trees[4],10,1,()=>({h:6,g:1.4,t:(r()-.5)*.10,...shape(.75+r()*.45,.75,1.30)}));
      sow(16,trees[5],6.6,1.2,()=>({h:5,g:1.6,t:(r()-.5)*.20,...shape(.55+r()*.55,.70,1.35)}));
      sow(26,trees[6],6.0,1,()=>({h:3,g:1.8,t:(r()-.5)*.16,...shape(.7+r()*.6,.55,1.55)}));
      sow(185*VQ,bush,4.7,1.2,()=>({s:.65+r()*1.15}));
      sow(155*VQ,ferns,4.3,1.3,()=>({s:.65+r()*r()*1.3})); sow(400*VQ,fernF,4.1,1.1,()=>({s:.6+r()*1.1}));
      sow(110*VQ,broads,4.9,1.2,()=>({s:.7+r()*r()*1.3}));
      for(let i=0;i<78;i++){ const z=z0+r()*CH,s={...at(z)}; if(r()>s.f*1.2) continue; const sd=r()<.5?1:-1,ft=(sd>0?s.l:s.r)+s.tw,y0=groundAt(s.c+sd*ft,z),h=6+Math.pow(r(),.8)*24,zz=z+phase; if(h>wallTop(z,sd)||streamsNear(z).some(q=>q.sd==sd&&Math.abs(q.zc-z)<4)) continue;
        const nx=1.7*n2(zz/6.5,h/5+sd*40)+.8*n2(zz/2.7,h/2.4+sd*80); drape.push({x:s.c+sd*(ft+Math.max(-1.6,setback(z,sd,h)+nx)-.25),y:y0+h,z,s:.9+r()*1.1,a:(sd>0?Math.PI:0)+(r()-.5)*.5,h:0,t:0,g:1.7,tint:tn_()}); }
      for(let i=0;i<9;i++){ const z=z0+r()*CH,s={...at(z)}; if(r()>s.f*1.2) continue; const sd=r()<.5?1:-1,ft=(sd>0?s.l:s.r)+s.tw,h=wallTop(z,sd); rim[r()*3|0].push({x:s.c+sd*(ft+setback(z,sd,h-.3)+1.2+r()*2),y:groundAt(s.c+sd*ft,z)+h-.9,z,a:(sd>0?Math.PI:0)+(r()-.5)*1.2,h:6,t:(r()-.5)*.08,g:1,tint:tn_(),...shape(.72+r()*.4,.65,1.25)}); } }
    if(o<=.35) for(let i=0,n=(pl*26+(1-tn)*3)*(1-fo);i<n;i++){ const z=z0+r()*CH,sd=r()<.5?1:-1,s=at(z),x=s.c+sd*(7+r()*(6+wd*2)); ferns.push({x,z,y:groundAt(x,z),s:.35+r()*.55,a:r()*6,h:.4,t:0,tint:r()<.5?0xffb060:0xff9050}); }
    for(const l of[list,ferns,broads,fernF,bush,...palms,...trees]) for(let i=l.length;i--;) if(!(l[i].kind>4)&&!findClear(l[i].x,l[i].z)) l.splice(i,1); yield;
    for(const small of[true,false]) instanced(grp,small?pebGeo:rockGeo,rockMat,list.filter(o=>!o.kind==small),ox,oy,z0,(o,e,p,s)=>{const f=o.kind==1;e.set(f?0:o.b[0]*.6,o.a,f?0:o.b[1]*.6);p.set(o.x,o.y+(o.kind==2||o.kind==5?o.h*.25:0),o.z);s.set(o.r,o.h,o.r*(f?1:.75+o.b[2]*.4))},!small); yield;
    const pv=(o,e,p,s)=>{e.set(o.t,o.a,o.t);p.set(o.x,o.y-.08,o.z);const w=o.s*(o.w||1),e_=o.th?Math.pow(o.th,.2):1; s.set(w*2*e_/(1+e_),o.s*(o.sy||1),w*2/(1+e_))}; // x:z ratio carries the trunk thickness, see the shader
    const vg=veg(),rec=[],hi=1,lo=2,small=3,put=(geo,l,sh,to,low,mat=leafMat,D=LOWD)=>{const m=plants(geo,mat,l,ox,oy,z0,pv,sh,to===hi?D:to===lo?-D:to===small?500+MID:0,low?gs:null);if(m)rec.push(m)};
    // low plants take their sun from the floor lattice
    const gs=o=>{const b=clamp((o.z-z0)/4,0,9.99),s=at(o.z),d=o.x-s.c,u=Math.sign(d)*Math.pow(Math.min(1,Math.abs(d)/((d>0?s.l:s.r)+s.tw+1.2)),1/(1+.9*s.pl)),a=clamp((u+1)*8,0,15.99),i=a|0,j=b|0,q=(j*17+i)*2,fa=a-i,fb=b-j; for(let c=0;c<2;c++) BE[c]=lerp(lerp(fe[q+c],fe[q+2+c],fa),lerp(fe[q+34+c],fe[q+36+c],fa),fb)};
    for(let v=0;v<3;v++){const big=palms[v].filter(o=>o.s>=.6),yng=palms[v].filter(o=>o.s<.6);put(vg.palm[v],big,true,hi,0,leafMat,TREED);put(vg.palmL[v],big,false,lo,0,leafMat,TREED);put(vg.palmB[v],yng,false,small,1);yield} yield;
    put(vg.fern,ferns,true,hi,1);put(vg.fernL,ferns,false,lo,1);put(vg.fernB,fernF,false,small,1);yield; put(vg.broad,broads,true,small,1);put(vg.reed,reeds,false,small,1);put(vg.pad,pads,false,small,1,padMat);yield;
    put(vg.bush,bush,false,hi,1);put(vg.bushL,bush,false,lo,1);yield;
    for(let v=0;v<7;v++){put(vg.trees[v].hi,trees[v],true,hi,v==6,leafMat,TREED);put(vg.trees[v].lo,trees[v],false,lo,v==6,leafMat,TREED);if(trees[v].length)yield}
    put(vg.drape,drape,false,hi,0,leafMat,TREED);put(vg.drapeL,drape,false,lo,0,leafMat,TREED);[0,1,4].forEach((v,i)=>put(vg.trees[v].lo,rim[i],false));yield;
    if(fo>.3){ const rays=[]; for(let i=0;i<14*fo;i++){const z=z0+r()*CH,s=at(z),x=s.c+(r()-.5)*13;rays.push({x,y:groundAt(x,z),z,s:1.4+r()*2.6,h:5,g:r()*20})} const m=instanced(grp,rayGeo,rayMat,rays,ox,oy,z0,(o,e,p,s)=>{e.set(0,0,0);p.set(o.x,o.y+4.5,o.z);s.setScalar(o.s)},false,1); if(m){m.renderOrder=7;m.frustumCulled=false} }
    if(o>.3||fo>.2) yield* growGrass(grp,ci,ox,oy,gs,turf);
    const cast=[],cs=(l,h,r,k,off=0)=>{for(const o of l) cast.push(o.x+Math.cos(o.a)*off*o.s,o.z-Math.sin(o.a)*off*o.s,h*o.s*(o.sy||1),r*o.s*(o.w||1),k)};
    vg.trees.forEach((t,v)=>cs(trees[v],t.top,t.R,t.k,t.off));cs(palms[0],6.6,3.0,.55,1.5);cs(palms[1],8.3,2.6,.58,.2);cs(palms[2],2.9,1.9,.62,.2);cs(bush,.4,1.15,.62);cs(broads,.5,1.2,.42);cs(ferns,.4,1.0,.38);
    for(const o of list) if(o.kind==2||o.kind==5) o.cs=cast.push(o.x,o.z,o.h*.5,o.r*1.08,.8)-5;
    for(const o of list) if((o.kind==2||o.kind==5)&&o.r>.35){ const y=o.y+o.h*.25; if(Math.abs(y-groundAt(o.x,o.z))<o.h+.6) o.sk=stain(o.x,o.z,o.r*.95,o.r*.95,o.h*.95,y) }
    for(let v=0;v<6;v++) for(const o of trees[v]){ const R=(.05+vg.trees[v].r0)*o.s*o.th; if(R>.22) stain(o.x,o.z,R,R) }
    grp.userData={cast,turf,rec,sink};
    { // contact shade on the ground under stones, plants and along the cliffs
      const W=FC+1,p=flo.attributes.position.array,O=new Float32Array(W*(ROWS+1)), dab=(o,R,k)=>{ const X=o.x-ox,Z=o.z-z0; for(let j=Math.max(0,Math.ceil(Z-R)),e=Math.min(ROWS,Z+R);j<=e;j++){ const w=k*Math.min(1,j/2,(ROWS-j)/2),q=j*W; if(w>0) for(let i=0;i<=FC;i++){ const dx=p[(q+i)*3]-X; if(dx>R||dx<-R) continue; const d=1-(dx*dx+(j-Z)**2)/(R*R); if(d>0) O[q+i]=1-(1-O[q+i])*(1-w*d); } } };
      for(const o of list) if(o.kind==2||o.kind==5) dab(o,o.r*1.9+.5,.62); for(const o of bush) dab(o,o.s*1.5+.4,.5); for(const o of palms.flat()) dab(o,1.3+o.s,.45); trees.forEach((l,v)=>{for(const o of l) dab(o,[2.8,2.6,3.2,2.2,3.0,1.5,1.8][v],.55)}); for(const o of ferns) dab(o,o.s+.5,.32);
      flo.setAttribute('occ',BA(O,1)); }
    yield; for(let k=ci*CH/10;k<(ci+1)*CH/10;k++){giSlice(k);giLight(giSlot(k));giLight(giSlot(k));yield}
    // soft plants a car drives through: r is how far they reach, w how woody they are
    for(const o of bush) brush.push({x:o.x,z:o.z,r:o.s*.8,w:1}); for(const o of palms.flat()) if(o.s<=.42) brush.push({x:o.x,z:o.z,r:o.s*1.6,w:.5}); for(const l of [ferns,fernF,broads]) for(const o of l) if(o.s>.3) brush.push({x:o.x,z:o.z,r:o.s*.7,w:.25});
    for(const o of list) if(o.kind&&o.kind<5) rocks.push(o); for(const o of palms.flat()) if(o.s>.42) rocks.push({x:o.x,z:o.z,y:o.y,r:.3*o.s*(o.th?.5+.5*o.th:1),h:9,kind:3}); for(let v=0;v<6;v++) for(const o of trees[v]) rocks.push({x:o.x,z:o.z,y:o.y,r:.12+vg.trees[v].r0*o.s*o.th,h:9,kind:3}); }
  grp.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false; if(o.isMesh&&!o.renderOrder&&!o.material.transparent) o.renderOrder=.5}); // the expensive ground and walls come after the car and the plants that hide them
  scene.add(grp); for(const m of grp.userData.rec||[]){ m.P.recs.push(m); if(Math.abs(z0+CH/2-cam.position.z)<90) m.P.dirty=true } chunks.set(ci,{grp,rocks,falls,brush,solid:ledges.filter(o=>(o.kind==2||o.kind==5)&&o.r>.45)});
}
// buffers shared with other chunks stay on the GPU: disposing a geometry that still holds them would upload them all over again
function freeMesh(o){ const g=o.geometry; if(!g) return; if(o.isInstancedMesh){ for(const k in g.attributes) if(!g.attributes[k].isInstancedBufferAttribute) g.deleteAttribute(k); g.setIndex(null); o.dispose() } else if(g.index===floorIB||g.index===wallIB) g.setIndex(null); g.dispose(); }
function dropChunk(ci){const c=chunks.get(ci);scene.remove(c.grp);for(const m of c.grp.userData.rec||[]){const L=m.P.recs;L.splice(L.indexOf(m),1)}c.grp.traverse(freeMesh);chunks.delete(ci)}
const AHEAD=9, BEHIND=3; let job=null, jobId=0;
function streamChunks(z,dir,budget){
  const c=Math.floor(z/CH), lo=c-(dir>0?BEHIND:AHEAD), hi=c+(dir>0?AHEAD:BEHIND), t=performance.now();
  for(const k of chunks.keys()) if(k<lo-1||k>hi+1) dropChunk(k);
  do{ if(!job){ let best=null; for(let i=lo;i<=hi;i++) if(!chunks.has(i)&&(best===null||Math.abs(i-c)<Math.abs(best-c))) best=i;
      if(best===null) return; jobId=best; job=buildChunk(best); }
    if(job.next().done) job=null;
  }while(performance.now()-t<budget);
}
/* Detail levels cross-fade in the vertex shader: every leaf shrinks to its own stem point, one after another,
   so nothing switches at once. Plants out of range or out of the frame are left out when a pool is filled. */
const LOWD=mobile?22:30, TREED=mobile?34:46, MID=mobile?85:110;
/* which version of the ground and cliff materials a strip needs; e: distance to it along the road, r: how far it is from the car shadow map */
const lensR=(m,on,e,r)=>{const t=m.material; if(t===wallMat||t===wallNear||t===wallFar) m.material=on?wallNear:e>FARW?wallFar:wallMat; else if(t===rockMat||t===rockNear||t===rockFar) m.material=on?rockNear:e>FARW?rockFar:rockMat;
  else if(t===sandMat||t===sandMid||t===sandFar){ m.material=e>FARS&&r>0?sandFar:r>0?sandMid:sandMat; m.receiveShadow=m.material===sandMat } };
// strips between the camera and the car (z0..z1) get the materials that can open up in front of it
function plantLod(){ const z=cam.position.z; const z0=Math.min(z-8,Math.max(car.p.z,z-45)), z1=Math.max(z+8,Math.min(car.p.z,z+45)); const reach=Math.min(70,11*GV.shR/Math.max(.07,sunV.y))+3; for(const[k,c]of chunks){const u=c.grp.userData; const nr=k*CH<z1&&(k+1)*CH>z0; { const m=(k+.5)*CH,e=Math.abs(m-z)-CH/2,r=Math.min(Math.abs(m-car.p.z)-CH/2-reach,e-50),key=nr?1:e>FARW?2:e>FARS?3:4,k2=key*2+(r>0); if(k2!==c.lv){c.lv=k2;for(const o of c.grp.children)lensR(o,nr,e,r)} } if(!u.turf) continue; grassLod(u.turf,z);
  for(const f of c.falls){ // a sheet of water between the camera and the car is drawn after the glass and the dust, otherwise before them
    const d=f.userData, s=p=>Math.sign(p.x-d.x-d.t*clamp(p.z-d.z,-6,6)); f.renderOrder=s(cam.position)!=s(car.p)?8.5:2; }
  }
  poolStep(); }
const rayGeo=new THREE.PlaneGeometry(1,2);
const near=[],nearB=[];           // rocks and soft plants close to the car, refreshed every frame
function gatherRocks(x,z){ near.length=nearB.length=0; const c=Math.floor(z/CH); for(let i=c-1;i<=c+1;i++){const k=chunks.get(i); if(k) for(const o of k.rocks) if(Math.abs(o.x-x)<6&&Math.abs(o.z-z)<6) near.push(o); if(k) for(const o of k.brush) if(Math.abs(o.x-x)<5&&Math.abs(o.z-z)<5) nearB.push(o);} }
let onRock=0;
function surf(x,z){ let y=groundAt(x,z); for(const o of near) if(o.kind==1){const dx=x-o.x,dz=z-o.z,q=(dx*dx+dz*dz)/(o.r*o.r*.9); if(q<1){const h=o.y+o.h*.92*Math.sqrt(1-q);if(h>y+.03){y=h;onRock=o.h}}} return y; }
