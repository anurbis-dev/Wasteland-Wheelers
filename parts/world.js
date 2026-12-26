/* ================= world definition =================
   The route runs along +Z and is split into 240 m zones that blend into each other.
   Its cross-section is cached per metre and interpolated. */
const CH=40, SEG=240, BL=40, phase=h2(7,7)*1000, ZN=['Ущелье','Скоростной участок','Каменная гребёнка','Равнина','Туннель','Оазис','Затерянный лес'];
const CANYON=0,SMOOTH=1,ROCKY=2,PLAIN=3,TUNNEL=4,OASIS=5,FOREST=6, OPENING=[CANYON,OASIS,FOREST,TUNNEL,PLAIN,ROCKY,SMOOTH];
function typeOf(i){ if(i<0) return CANYON; if(i<7) return OPENING[i];
  const b=Math.floor(i/7),a=[0,1,2,3,4,5,6]; for(let k=6;k>0;k--){const j=Math.floor(h2(b,200+k)*(k+1));[a[k],a[j]]=[a[j],a[k]]} return a[i-b*7]; }
const relief=z=>22*n2((z+phase)/140,31)+2.2*n2((z+phase)/45,32);
const sect=new Map(), Wt=new Float64Array(7);
function sectI(k){
  let s=sect.get(k); if(s) return s;
  const z=k+phase, calm=sstep(20,80,Math.abs(k)), si=Math.floor(k/SEG), f=k-si*SEG;
  Wt.fill(0); const self=f<BL?.5+.5*sstep(0,BL,f):f>SEG-BL?.5+.5*sstep(SEG,SEG-BL,f):1;
  Wt[typeOf(si)]+=self; if(self<1) Wt[typeOf(f<BL?si-1:si+1)]+=1-self;
  const P=Wt[PLAIN],T=Wt[TUNNEL],O=Wt[OASIS],Sm=Wt[SMOOTH],Rk=Wt[ROCKY],F=Wt[FOREST];
  s={ c:46*Math.sin(z/118)+26*Math.sin(z/61+1.3)+18*n2(z/90,3)+F*9*Math.sin(z/19+2),
      l:14+5*n2(z/58,11)+2.2*n2(z/15,12), r:14+5*n2(z/58,21)+2.2*n2(z/15,22),
      b:relief(k)*sstep(10,110,Math.abs(k))*(1-.6*P-.45*T), d:0,
      hl:46+15*n2(z/90,41), hr:46+15*n2(z/90,51), tw:lerp(9,3.5,T),
      w:sstep(.2,.5,n2(z/75,61))*calm*(1-Sm)*(1-Rk*.75)*(1-T)*(1-O)*(1-F), ro:.86-.65*Sm-.12*Rk-.3*T-.6*O-.6*F, pl:P, sm:Sm, o:O, tn:T, rk:Rk, f:F, kl:0, kr:0, kn:0 };
  s.l=lerp(s.l,74+12*n2(z/40,13),P); s.r=lerp(s.r,74+12*n2(z/40,23),P); s.l=lerp(s.l,8,T); s.r=lerp(s.r,8,T);
  s.hl=lerp(s.hl,13+11*n2(z/50,43),P); s.hr=lerp(s.hr,13+11*n2(z/50,53),P);
  if(F>0){ s.l=lerp(s.l,9.4+2*n2(z/26,14),F); s.r=lerp(s.r,9.4+2*n2(z/26,24),F); s.tw=lerp(s.tw,7.5,F); s.b+=F*3*n2(z/27,78); let sn=1e9; const bk=n2(z/23,81); s.hl=lerp(s.hl,40+9*n2(z/60,44),F); s.hr=lerp(s.hr,40+9*n2(z/60,54),F);
    for(const q of streamsAt(typeOf(si)==FOREST?si:f<BL?si-1:si+1)){ const e=Math.abs(k-q.zc); sn=Math.min(sn,e); s.b=lerp(s.b,q.b,sstep(28,8,e)); }
    s.kn=F*sstep(4,15,sn); s.kl=s.kn*(1.3+2.8*clamp(bk*1.7,-1,1)); s.kr=s.kn*(1.3+2.8*clamp(-bk*1.1+n2(z/19,82)*1.1,-1,1)); }
  if(O>0){ const i=typeOf(si)==OASIS?si:f<BL?si-1:si+1, L=lakeAt(i); if(L.sd>0) s.l=lerp(s.l,24,O); else s.r=lerp(s.r,24,O); s.b=lerp(s.b,L.b,O); }
  // dune crests: long windward ramp, short lee side
  const D=72, ci=Math.floor(k/D), dm=calm*clamp(1-Sm*.8-T-O*1.2-F*1.5-Rk*.45,0,2);
  if(dm>0) for(let i=ci-1;i<=ci+1;i++){ if(h2(i,71)<.25) continue;
    const zc=(i+.3+.4*h2(i,72))*D, H=.9+1.5*h2(i,73), q=k-zc; s.d+=H*dm*(q<0?Math.exp(-q*q/95):Math.exp(-q*q/22)); }
  if(sect.size>6000) sect.clear();
  sect.set(k,s); return s;
}
const S={};
function at(z){ const k=Math.floor(z),f=z-k,a=sectI(k),b=sectI(k+1),g=1-f;
  S.c=a.c*g+b.c*f;S.l=a.l*g+b.l*f;S.r=a.r*g+b.r*f;S.b=a.b*g+b.b*f;S.d=a.d*g+b.d*f;S.hl=a.hl*g+b.hl*f;S.hr=a.hr*g+b.hr*f;S.tw=a.tw*g+b.tw*f;
  S.w=a.w*g+b.w*f;S.ro=a.ro*g+b.ro*f;S.pl=a.pl*g+b.pl*f;S.sm=a.sm*g+b.sm*f;S.o=a.o*g+b.o*f;S.tn=a.tn*g+b.tn*f;S.rk=a.rk*g+b.rk*f;S.kl=a.kl*g+b.kl*f;S.kr=a.kr*g+b.kr*f;S.kn=a.kn*g+b.kn*f;S.f=a.f*g+b.f*f; return S; }
// oasis lakes: one per zone, on a random side, with a shallow ford across the track
const lakes=new Map();
function lakeAt(i){ let L=lakes.get(i); if(!L){ const zc=(i+.5)*SEG,b=relief(zc); L={zc,b,lvl:b-.35,tur:.45,sd:h2(i,301)<.5?1:-1,zf:zc+37}; 
  // waterfalls: 0 tall ribbon, 1 stepped cascade, 2 wide curtain, 3 split strands
  const R=k=>h2(i,320+k), kinds=[1,0,2,3], a=i==1?0:(R(0)*4|0), n=2+(R(1)<.6?1:0); L.falls=[];
  for(let k=0;k<n;k++){ const kind=kinds[(a+k)%4]; L.falls.push({kind,z:zc+[0,-23,21][k]+(R(4+k)-.5)*5,w:[3.2,4.4,9.5,5.5][kind]*(k?.72:1),hk:(k?.34:.56)+R(8+k)*.16,main:!k,seed:R(12+k)*50}); }
  lakes.set(i,L);} return L; }
const lakeNear=z=>{const i=Math.floor(z/SEG);return typeOf(i)==OASIS?lakeAt(i):null};
function lakeMask(L,d,z,x){ const ds=d*L.sd, e=(ds-20)/15.5, g=(z-L.zc)/43, q=(e*e+g*g)*(1+.3*n2(x/9,z/9));
  return sstep(1.12,.5,q); }
/* running water: a winding bed of uneven width. chanK: 1 in the bed, 0 on dry ground; z0 is where it crosses the road */
const chanK=(X,z,z0,ph)=>{ const R=3.0+1.5*n2(X/4.6,z0+3)+.5*n2(X/1.7,z0+9), m=1.5*Math.sin(X/6.5+ph)+.7*n2(X/3.2,z0); return sstep(R,R*.3,Math.abs(z-z0-m)); };
/* where a brook leaves the canyon: a cleft in the cliff on that side, 1 in its middle */
function gapAt(z,sd){ const L=lakeNear(z); if(L){ if(sd==L.sd) return 0; const s=at(L.zf),X=s.c+sd*((sd>0?s.l:s.r)+s.tw); return Math.exp(-(((z-L.zf-1.5*Math.sin(X/6.5+L.zc))/2.1)**2)); }
  let g=0; for(const q of streamsNear(z)) if(sd!=q.sd&&Math.abs(z-q.zc)<9){ const s=at(q.zc),X=s.c+sd*((sd>0?s.l:s.r)+s.tw); g=Math.max(g,Math.exp(-(((z-q.zc-1.5*Math.sin(X/6.5+q.ph))/2.1)**2))); } return g; }
/* craters punched into soft sand by hard landings: {x,z,r,d} */
const craters=[];
const crH=(u,d)=>u<1?-d*(1-u*u)**2+.30*d*Math.exp(-((u-1.12)**2)*30):.30*d*Math.exp(-((u-1.12)**2)*30);
// forest streams: three per zone, one clear, one murky (tur, see waterMat) and one in between, each fed by a fall from the overhanging cliff and crossing the road
const strC=new Map(), NOSTR=[];
function streamsAt(i){ let L=strC.get(i); if(!L){ L=[]; const a=h2(i,350)<.5?1:-1; for(let k=0;k<3;k++){ const zc=i*SEG+52+k*66+(h2(i,351+k)-.5)*18,b=relief(zc); L.push({stream:1,tur:[.04+.10*h2(i,370),.82+.18*h2(i,371),h2(i,372)][(k+(h2(i,373)*3|0))%3],zc,b,lvl:b-.26,sd:k%2?-a:a,ph:h2(i,354+k)*6,falls:[{kind:4,z:zc,w:2.6+2.6*h2(i,357+k),hk:.50+.22*h2(i,360+k),main:true,seed:h2(i,363+k)*50}]}); } strC.set(i,L); } return L; }
const streamsNear=z=>{const i=Math.floor(z/SEG);return typeOf(i)==FOREST?streamsAt(i):NOSTR};
const streamNear=z=>{for(const q of streamsNear(z)) if(Math.abs(z-q.zc)<8.5) return q; return null};
const waterLevel=z=>{const L=lakeNear(z);if(L) return Math.abs(z-L.zc)<62?L.lvl:-1e9; const q=streamNear(z);return q?q.lvl:-1e9};
const fallsNear=z=>{const L=lakeNear(z);return L?L.hits||NOSTR:streamsNear(z).flatMap(q=>q.hits||NOSTR)};
// tunnel: signed distance inside its bore along Z (negative = outside)
const TH=9.6, TA=42, TB=SEG-42;
function tunnelIn(z){ const i=Math.floor(z/SEG); let q=-1e9; for(let k=i-1;k<=i+1;k++) if(typeOf(k)==TUNNEL) q=Math.max(q,Math.min(z-k*SEG-TA,k*SEG+TB-z)); return q; }
/* Things left on the road, by zone: buggies stuck in a gully, in mud or in a lake, and logs and pipes that fell off a truck (block: they lie across the
   road and appear only for a car with a winch). See winch.js. A gully is part of the ground, so it is there for everybody. */
const findC=new Map();
function findsAt(i){ let L=findC.get(i); if(L) return L; L=[]; if(findC.size>400) findC.clear(); findC.set(i,L); if(i<0) return L;
  const t=typeOf(i),z0=i*SEG,R=k=>h2(i,900+k),put=(o,d)=>{const s=sectI(Math.floor(o.z));L.push({x:s.c+d,...o})},v=R(3)*2|0,g=R(2)*3|0;
  if(t==OASIS&&R(1)<.85) put({k:'wreck',at:'lake',z:z0+SEG/2-12-R(2)*18,v,a:R(4)*6.283},0);
  if(t==FOREST&&R(1)<.8) put({k:'wreck',at:'mud',z:z0+149+R(2)*4,v,a:(R(4)-.5)*1.6+(R(9)<.5?0:Math.PI)},(R(0)<.5?1:-1)*5.6);
  if((t==CANYON||t==ROCKY||t==PLAIN)&&(i==0||R(1)<.7)){ const z=z0+80+40*g,s=sectI(z),sd=s.l>s.r?1:-1; put({k:'wreck',at:'pit',z,v,a:(R(4)-.5)*.5+(R(9)<.5?0:Math.PI)},sd*clamp(Math.max(s.l,s.r)-2,8.6,13)); L.pit={x:L.at(-1).x,z,r:4.3,d:1.75} }
  if((t==CANYON||t==ROCKY)&&(i==0||R(5)<.6)){ const z=z0+80+40*((g+1+(R(6)*2|0))%3); for(const s of[-1,1]) put({k:'pipe',block:1,z:z+s*(R(7+s)-.2)*2,a:Math.PI/2+(R(12+s)-.5)*.5},s*4.5+(R(8)-.5)) }
  if(t==TUNNEL&&R(5)<.6) put({k:'pipe',block:1,z:z0+118+R(6)*6,a:Math.PI/2+(R(7)-.5)*.5},R(8)-.5);
  if(t==FOREST&&R(5)<.85) put({k:'log',block:1,z:z0+83+R(6)*4,a:Math.PI/2+(R(7)-.5)*.4},(R(8)-.5)*.6);
  return L; }
let pitI=null,pitP=null; const pitNear=z=>{ const i=Math.floor(z/SEG); if(i!==pitI){ pitP=findsAt(i).pit; pitI=i } return pitP&&Math.abs(z-pitP.z)<pitP.r*1.6?pitP:null };
// plants and stones keep out of these places
const findClear=(x,z)=>{ for(const o of findsAt(Math.floor(z/SEG))) if(o.at!='lake'&&(o.block?Math.abs(z-o.z)<1.8&&Math.abs(x-o.x)<4.8:Math.hypot(x-o.x,(z-o.z)/1.3)<3.4)) return false; return true };
function groundAt(x,z){           // physical + visual floor height
  const s=at(z); let d=x-s.c; const w=d>0?s.l:s.r, m=w+s.tw; d=clamp(d,-m,m); const ad=Math.abs(d);
  const t=Math.max(0,ad-w)/s.tw, X=s.c+d, far=(1-.8*sstep(22,50,ad))*(1-.45*sstep(6.5,3.5,ad)), b=s.b,tw=s.tw;
  let y=b+s.d+s.ro*(.5*n2(X/11,z/12)+.17*far*n2(X/4.2+9,z/4.6))+.15*s.w*far*Math.sin(z*1.12)+(6.5*t*t+t*.7*n2(X/3,z/3))*tw/9;
  if(s.kn>0) y+=(d>0?s.kl:s.kr)*sstep(4.7,10.4,ad)+s.kn*sstep(4.4,7,ad)*(.45*n2(X/3.1,z/3.4)+.95*n2(X/6.5+5,z/7.5));
  if(s.pl>0) y+=s.pl*2.6*sstep(10,40,ad)*n2(X/26,z/30);
  { const P=pitNear(z); if(P){ const u=Math.hypot(X-P.x,(z-P.z)/1.6)/P.r; if(u<1) y-=P.d*sstep(1,.42,u) } }
  if(s.o>.5){ const L=lakeNear(z); if(L){const k=lakeMask(L,d,z,X); if(k>0) y=lerp(y,L.lvl-1.5,k); const ds=d*L.sd; if(ds<19&&Math.abs(z-L.zf)<8.5){ const c=chanK(X,z,L.zf,L.zc)*sstep(19,14,ds); if(c>0) y=Math.min(y,lerp(y,L.lvl-.36-.10*n2(X/2.3,z/2.3),c)); }} }
  if(s.f>.5){ const q=streamNear(z); if(q)y=lerp(y,q.lvl-.36-.10*n2(X/2.3,z/2.3),chanK(X,z,q.zc,q.ph)); }
  for(const c of craters){ const dz=z-c.z; if(dz>c.r*1.7||dz<-c.r*1.7) continue; const u=Math.hypot(s.c+d-c.x,dz)/c.r; if(u<1.7) y+=crH(u,c.d); }
  return y;
}
/* Rock arches. Density drifts along the route, so they come alone, in clusters or not at all.
   Each one is a curve in a (possibly skewed) cross plane: u in [-1,1] across, height yb + H*(1-|u|^p)^q. */
const archC=new Map(), NOARCH=[];
function archesOf(ci){ let L=archC.get(ci); if(L) return L; const zm=(ci+.5)*CH,s={...sectI(Math.floor(zm))}; L=NOARCH;
  if(Math.abs(ci)>1&&s.tn<.02&&s.o<.9){ const den=clamp(.34+.55*n2(zm/330,95)+.12*n2(zm/90,96),.03,.8)*(1-s.o*.8)*(1-s.f*.75), R=k=>h2(ci,400+k);
    if(s.pl>.5){ if(R(0)<.30+den*.3){ const sd=R(1)<.5?1:-1,w=6.5+R(2)*5; L=[{z:zm+(R(3)-.5)*20,c:sd*(R(4)<.45?0:w+9+R(5)*10),w,yb:-1.5,H:10+R(6)*9,p:2.6+R(7)*1.6,q:.55,th:1.7+R(8)*1.1,k:(R(9)-.5)*3,legs:1}]; } }
    else if(R(0)<den){ const w=Math.min(s.l,s.r)+s.tw, kind=R(1); L=[]; const add=o=>L.push({z:zm,c:0,w:w*1.22,yb:14,H:8,p:2,q:1,th:3,k:0,legs:0,...o});
      if(kind<.26){ const y=9+R(2)*22; add({yb:y,H:5+R(3)*8,th:2+R(4)*3.4,k:(R(5)-.5)*22}); }                                   // single span at any height, often diagonal
      else if(kind<.42){ add({yb:9+R(2)*3,H:4+R(3)*3,th:1.8+R(4),k:(R(5)-.5)*8}); add({z:zm+(R(6)-.5)*9,yb:24+R(7)*9,H:5+R(8)*6,th:3+R(4)*2.4,k:(R(9)-.5)*20}); } // two storeys
      else if(kind<.60){ const n=3+(R(2)*2|0),y=10+R(3)*7,g=7+R(4)*3; for(let i=0;i<n;i++) add({z:zm+(i-(n-1)/2)*g,yb:y+i*(R(5)-.4)*4,H:9+R(6)*4,p:2.3,q:.6,th:1.5+.5*h2(ci,430+i),k:0}); }     // ribbed gallery
      else if(kind<.76){ const sd=R(2)<.5?1:-1,b=w-7-R(3)*3,a=w*1.35; add({c:sd*(a+b)/2,w:(a-b)/2,yb:-1.5,H:13+R(4)*12,p:2.4,q:.6,th:1.9+R(5)*1.2,k:(R(6)-.5)*8,legs:-sd}); }           // flying buttress with a foot on the talus
      else if(kind<.90){ add({yb:15+R(2)*14,H:1.8,p:6,q:1,th:3.6+R(3)*2.6,k:(R(4)-.5)*14,flat:1}); }                                  // heavy natural bridge
      else { add({w:7.6+R(2)*1.8,yb:-1.5,H:12+R(3)*5,p:3,q:.55,th:1.7+R(4)*.8,k:(R(5)-.5)*2,legs:1}); } } }                              // free-standing gate over the track
  L=L.filter((o,i)=>{shapeArch(o,ci,i,L.length>2);return anchorArch(o)||(o.th*=.55,o.H*=.8,anchorArch(o))});
  if(archC.size>400) archC.clear(); archC.set(ci,L); return L; }
/* The body of an arch. sk leans the crown to one side, n makes the line uneven; thickness th runs along the span with its own
   ends (el, er), a swelling (mb at mu) and roughness; ay, az, sq are height, depth and squareness of the section.
   tl: how much higher the right end sits. col: a pillar beside the track that splits the opening in two. */
function shapeArch(o,ci,i,row){ const R=k=>h2(ci*7+(row?0:i*3),500+k), J=k=>h2(ci*7+i,540+k), pick=(a,b,k)=>a+(b-a)*R(k); let f=R(0)*7|0; if(o.legs&&(f==1||f>4)) f=[3,2,0][R(1)*3|0]; if(row&&f>4) f=R(1)*4|0; if(o.flat&&(f==0||f==2)) f=1;
  Object.assign(o,{f,sk:(R(2)-.5)*.5,n:.5+R(3)*.9,nf:1.6+R(4)*2,sd:ci*13.7+i*5.1,el:pick(1.2,2,5),er:pick(1.2,2,6),mb:0,mu:(R(7)-.5)*1.2,ro:.16+R(8)*.16,ay:pick(.85,1.15,9),az:pick(.8,1.3,10),sq:1,tl:(R(14)-.5)*4,col:null,e:0});
  o.th*=.75+.6*J(1); o.H*=.75+.6*J(2);
  if(f==0){ o.th=Math.min(o.th*.5,1.25);o.el=pick(1.7,3.4,5);o.er=pick(1.7,3.4,6);o.H*=1.25;o.ro=.12 }                       // needle: thin in the middle, spreading at the rock
  else if(f==1){ o.th=Math.max(o.th*1.25,3.2);o.az=pick(1.5,2.4,10);o.ay=pick(.75,1,9);o.sq=.55;o.H*=.55;o.el=o.er=1.15;o.p=pick(3,6,11);o.n=.4 } // slab bridge with a flat back
  else if(f==2){ o.ay=pick(1.5,2,9);o.az=pick(.42,.6,10);o.sq=.75;o.th=Math.min(o.th,2.6);o.ro=.24 }                          // fin: a tall narrow wall with a hole
  else if(f==3){ o.sk=(R(2)<.5?-1:1)*pick(.32,.46,11);o.mb=pick(.5,1.1,12);o.mu=-Math.sign(o.sk)*.35;o.el=pick(.7,1.1,5);o.er=pick(1.9,2.6,6);if(R(13)<.5)[o.el,o.er]=[o.er,o.el] } // leaning, one side heavy
  else if(f==4){ o.n=pick(1.6,2.6,3);o.nf=pick(3,4.5,4);o.ro=.42;o.sq=.7 }                                                     // broken line of boulders
  else if(f==5){ o.tl=(R(11)<.5?-1:1)*pick(5,9,12);o.yb+=3;o.H*=.6;o.el=pick(.8,1.2,5);o.er=pick(1.6,2.4,6);if(o.tl<0)[o.el,o.er]=[o.er,o.el];o.az=pick(.9,1.7,10) } // a fallen slab leaning from wall to wall
  else o.col={s:R(11)<.5?-1:1,r:pick(1,1.9,12)}; }
const archY=(o,u)=>{const v=u+o.sk*(1-u*u);return o.y0+o.e*u+o.H*Math.pow(Math.max(0,1-Math.pow(Math.min(1,Math.abs(v)),o.p)),o.q)+o.n*n2(u*o.nf+o.sd,7)*(1-u*u)};
function archT(o,u){ const a=Math.abs(u); let k=1+((u<0?o.el:o.er)-1)*Math.pow(a,2.4)+o.mb*Math.exp(-((u-o.mu)**2)/.07); k*=1+o.ro*1.3*n2(u*4.5+o.sd,31); return o.th*k; }
/* Every end finds its own support: a leg goes down into the ground under it, a span goes into the cliff on its side,
   at its own height, past the ledges, the roughness and the bend of the canyon. A wall too low for the span lowers it. */
function anchorArch(o){ const q={...at(o.z)},rd=q.b+q.d,E=[-1,1].map(e=>{ const z=o.z+e*o.k, leg=o.legs==1||o.legs==e; if(leg){const x=q.c+o.c+e*o.w; return{x,y:groundAt(x,z)-1.5}}
    const s={...at(z)},F=(e>0?s.l:s.r)+s.tw,yb=groundAt(s.c+e*F,z),T=archT(o,e),r=T*o.ay*1.4,rz=T*o.az*1.4,top=yb+wallTop(z,e)-r-.8,y=Math.min(rd+(o.legs?o.yb+o.H*.35:Math.max(7,o.yb+e*o.tl*.5)),top); if(y<rd+(o.legs?4:6)) return null;
    let a=0; for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const zz=z+j*rz*.5,t={...at(zz)},h=y+i*r*.5-groundAt(t.c+e*((e>0?t.l:t.r)+t.tw),zz); a=Math.max(a,e*(t.c-s.c)+(e>0?t.l:t.r)+t.tw+setback(zz,e,h)+gapAt(zz,e)*sstep(17,4,h)*10)}
    return{x:s.c+e*(a+4+T*.3),y}; });
  if(!E[0]||!E[1]) return false; o.x0=(E[0].x+E[1].x)/2; o.w=(E[1].x-E[0].x)/2; o.y0=(E[0].y+E[1].y)/2; o.e=(E[1].y-E[0].y)/2; o.c=o.x0-q.c;
  const low=()=>{o.gap=1e9;for(let d=-5;d<=5;d++){const u=(d-o.c)/o.w,T=Math.abs(u)<1?archT(o,u):0;if(T>.01)o.gap=Math.min(o.gap,archY(o,u)-T*o.ay*1.3)} return o.gap-rd};
  for(let i=0;i<4&&low()<5.6;i++) o.H+=5.8-low()+.3; if(low()<5) return false;
  if(o.col){ const x=q.c+o.col.s*(8+o.col.r),u=(x-o.x0)/o.w,z=o.z+o.k*u; if(Math.abs(u)<.8&&Math.abs(x-q.c)<(o.col.s>0?q.l:q.r)+q.tw-3){o.col.x=x;o.col.z=z;o.col.y=groundAt(x,z)-1;o.col.t=archY(o,u)} else o.col=null }
  return true; }
// lowest clear height over the track near z, used to keep the camera under low arches
function archCap(z){ let cap=1e9; const c=Math.floor(z/CH); for(let i=c-1;i<=c+1;i++) for(const o of archesOf(i)) if(Math.abs(o.c)<o.w) cap=Math.min(cap,o.gap-1+Math.max(0,Math.abs(o.z-z)-o.th-Math.abs(o.k)*.4)*.9); return cap; }

/* The sun crosses one tilted arc (t: 0 sunrise behind, 1 sunset ahead); the moon repeats it at night.
   Every terrain vertex stores the interval of t in which it is lit, so shadows follow the time of day. */
const AHX=.42,AHZ=.9075;
function arc(t,o){ const a=t*Math.PI,c=-Math.cos(a),s=Math.sin(a); return o.set(c*AHX+s*.5*AHZ,s*.866,c*AHZ-s*.5*AHX).normalize(); }
const mkDirs=n=>Array.from({length:n},(_,i)=>{const t=(i+.5)/n;return{t,d:arc(t,V())}});
const D7=mkDirs(7),D4=mkDirs(4),D9=mkDirs(1),BE=[0,1];
function clearance(x,y,z,d,g0){
  let v=1;
  for(let t=2;t<82;t*=g0){ const zz=z+d.z*t,s=at(zz),dd=x+d.x*t-s.c,a=Math.abs(dd)-(dd>0?s.l:s.r)-s.tw; let top;
    if(s.tn>.9&&tunnelIn(zz)>0) top=s.b+s.hl; else{ if(a<-4) continue; top=s.b+(dd>0?s.kl:s.kr)+6*s.tw/9+Math.min(dd>0?s.hl:s.hr,a*4.2+3); }
    v=Math.min(v,(y+d.y*t-top)/(1+t*.10)+.35); if(v<-1) return -1; }
  const c0=Math.floor(z/CH),st=d.z>0?1:-1;
  for(let i=c0,n=0;n<2;n++,i+=st) for(const o of archesOf(i)){ const t=(o.z-z)/d.z; if(t<0||t>90) continue; const u=(x+d.x*t-o.x0)/o.w,a=Math.abs(u); if(a>1.12) continue;
    const Y=y+d.y*t, top=archY(o,clamp(u,-1,1)), k=a>.8&&o.legs?(Y<top+o.th?-1:1):(Math.abs(Y-top)-archT(o,clamp(u,-1,1))*o.ay*1.1)/2.4+.35; v=Math.min(v,k); }
  return Math.max(v,-1);
}
function bakeSun(x,y,z,dirs,g){
  const q=tunnelIn(z); if(q>0){BE[0]=1+Math.min(1,q/12);BE[1]=0;return}
  let a=-1,b=-1,pa=0,pb=0,last=0,best=-2,bt=.5;
  for(let i=0;i<dirs.length;i++){ const c=clearance(x,y,z,dirs[i].d,g); if(c>best){best=c;bt=dirs[i].t}
    if(c>0){ if(a<0){a=i;pa=i?dirs[i-1].t+(dirs[i].t-dirs[i-1].t)*(-last)/(c-last):-.1} b=i;pb=1.1 }
    else if(b==i-1&&i>0) pb=dirs[i-1].t+(dirs[i].t-dirs[i-1].t)*last/(last-c);
    last=c; }
  if(a<0){BE[0]=Math.min(.95,bt+.07);BE[1]=bt-.07}else{BE[0]=pa;BE[1]=pb}
}
