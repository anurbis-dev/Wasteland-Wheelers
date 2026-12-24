/* ================= brand motion: title lockup, loader and brush wipes. Runs before the game; animates transform and opacity only, so it stays smooth while the main thread builds the canyon ================= */
window.BRAND=(()=>{
const ST=/*STROKES*/{}, calm=matchMedia('(prefers-reduced-motion:reduce)').matches, LOGO=[2,106,962,760], CELL=[124,130,56.5,84,64,16]; // see brand/motion.py
const WHEEL={far:[51,270,440,'inner'],rear:[47.5,647,363,'outer'],near:[56.5,470,391,'outer']};
const files={}, file=n=>files[n]??=fetch('brand/'+n+'.svg').then(r=>r.ok?r.text():Promise.reject(r.status)).then(t=>{ const host=document.createElement('div'); host.style.cssText='position:fixed;left:-9999px;top:0;width:900px;visibility:hidden'; host.innerHTML=t.slice(t.indexOf('<svg')); document.body.append(host);
  const o={}; for(const g of host.querySelectorAll('g[id]')){ const b=g.getBBox(); o[g.id]={b:[b.x-3,b.y-3,b.width+6,b.height+6],s:g.innerHTML} } host.remove(); return o });
const div=(c,p)=>{const e=document.createElement('div');e.className=c;p?.append(e);return e};
// one drawing on its own compositor layer; F = the rectangle of the drawing that the parent shows
const layer=(p,F,b,s,c='')=>{ const e=div('ly '+c,p); e.style.cssText=`left:${(b[0]-F[0])/F[2]*100}%;top:${(b[1]-F[1])/F[3]*100}%;width:${b[2]/F[2]*100}%;height:${b[3]/F[3]*100}%`; e.innerHTML=`<svg viewBox="${b.join(' ')}" preserveAspectRatio="none" aria-hidden="true">${s}</svg>`; return e };
const an=(e,k,o)=>e.animate(k,{fill:'both',...o}), OUT='cubic-bezier(.16,1,.3,1)', BACK='cubic-bezier(.2,1.5,.4,1)', IN='cubic-bezier(.6,0,.9,.4)';
function car(p,F,L,W){ const e=div('car',p), spin=[], w=n=>{ const[r,x,y,side]=WHEEL[n],[cw,ch,R,X,Y,N]=CELL,k=r/R, f=layer(e,F,[x-X*k,y-Y*k,cw*k,ch*k],'','wh'); f.innerHTML=`<svg viewBox="0 0 ${cw*N} ${ch}" style="width:${N*100}%" preserveAspectRatio="none" aria-hidden="true">${W[side].s}</svg>`;
    spin.push(an(f.firstChild,[{transform:'translateX(0)'},{transform:'translateX(-100%)'}],{duration:100,iterations:1/0,easing:`steps(${N})`})); return f }, b=n=>layer(e,F,L[n].b,L[n].s);
  const far=w('far'),arms=b('arms'),rear=w('rear'),body=b('body'),lamps=b('lamps'),near=w('near'), glow=div('glow',e); glow.style.cssText=`left:${(335-F[0])/F[2]*100}%;top:${(354-F[1])/F[3]*100}%`;
  if(calm) spin.forEach(s=>s.pause()); else{ const hop=(E,a,d,t=0)=>E.forEach(q=>an(q,[0,-a,a*.35,-a*.6,a*.2,0].map(y=>({transform:`translateY(${y}cqw)`,easing:'ease-in-out'})),{duration:d,iterations:1/0,delay:t})); hop([arms,body,lamps,glow],.22,760); hop([near],.12,430); hop([far],.12,430,-150); hop([rear],.12,430,-290) }
  return{e,glow,rate:r=>spin.forEach(s=>s.playbackRate=r)} }

/* ---- title ---- */
let T=null, wanted=false;
// the car comes in along the upper edge of the plate: near and rear wheel stay on that line, which is flatter on the right (see RIDGE in brand/make.py)
function ridePath(e,b){ const[r,x0,y,]=WHEEL.near,x1=WHEEL.rear[1],N=16,D=442, S=.21,E=.09,Q=420, drop=x=>{ const d=Math.min(x-x0,Q); return S*d-(S-E)*d*d/(2*Q)+E*Math.max(0,x-x0-Q) }, tilt=d=>Math.atan2(drop(x1+d)-drop(x0+d),x1-x0);
  e.style.transformOrigin=`${(x0-b[0])/b[2]*100}% ${(y+r-b[1])/b[3]*100}%`;
  return Array.from({length:N+1},(_,i)=>{ const d=D*(1-i/N); return{transform:`translate(${d/LOGO[2]*100}cqw,${-drop(x0+d)/LOGO[2]*100}cqw) rotate(${(tilt(0)-tilt(d))*180/Math.PI}deg)`,opacity:Math.min(1,i/N*4)} }) }
async function lockup(h){ const L=await file('logo'), e=div('lk'), p={}; for(const n of['outline','sun','butteR','butteL','dustR','dustL','dustM','plate','car']) p[n]=layer(e,LOGO,L[n].b,L[n].s,n);
  const word=n=>Object.keys(L).filter(k=>RegExp('^'+n+'\\d$').test(k)).map(k=>layer(e,LOGO,L[k].b,L[k].s)); T={e,p,w:[word('a'),word('b')],path:ridePath(p.car,L.car.b)}; h.replaceChildren(e); if(wanted) intro(); else if(!calm) e.style.visibility='hidden'; }
// the logo is put together from its parts and then stands still; the contour closes it. SLOW stretches the whole timeline
const SLOW=2.2;
function intro(){ wanted=true; if(!T||T.on) return; T.on=1; const{e,p,w}=T, A=(e,k,o)=>an(e,k,{...o,duration:o.duration*SLOW,delay:350+o.delay*SLOW}), rise=(q,y,duration,delay,easing)=>A(q,[{transform:`translateY(${y}cqw)`,opacity:0},{opacity:1,offset:.1},{transform:'none',opacity:1}],{duration,delay,easing});
  e.style.visibility=''; if(calm) return;
  A(p.plate,[{clipPath:'inset(-2% 100% -2% -2%)'},{clipPath:'inset(-2% -2% -2% -2%)'}],{duration:420,delay:0,easing:'cubic-bezier(.7,0,.2,1)'});
  rise(p.sun,33,800,260,OUT); rise(p.butteR,25,620,440,BACK); rise(p.butteL,18,560,520,BACK);
  w.forEach((g,k)=>g.forEach((q,i)=>A(q,[{transform:`translate(${k?9:-9}cqw,-3cqw) scale(1.9) rotate(${k?7:-7}deg)`,opacity:0},{transform:'scale(.94)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:300,delay:360+k*230+i*36,easing:'cubic-bezier(.3,0,.3,1)'})));
  A(p.car,T.path,{duration:620,delay:800,easing:OUT});
  for(const[n,x,t]of[['dustR','0%',1040],['dustM','50%',1100],['dustL','100%',1160]]){ p[n].style.transformOrigin=x+' 100%'; A(p[n],[{transform:'scale(.2,0)',opacity:0},{transform:'none',opacity:1}],{duration:380,delay:t,easing:OUT}) }
  A(p.outline,[{opacity:0,transform:'scale(.96)'},{opacity:1,transform:'none'}],{duration:240,delay:1520,easing:OUT}); A(e,[{transform:'none'},{transform:'scale(1.035)',offset:.4},{transform:'none'}],{duration:320,delay:1500,easing:'ease-in-out'}); }

/* ---- loader: the badge turns, the car shakes inside ---- */
async function loader(h){ const L=await file('emblem'), F=[962,163,544,544], e=div('bd'); layer(e,F,[962,163,544,544],L.ring.s,'ring'); const v=div('view',e), V=[1067,268,334,334]; layer(v,V,V,L.sky.s+L.rocks.s+L.ground.s); layer(v,V,L.front.b,L.front.s,'front'); h.replaceChildren(e); await new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(f,60)))); }

/* ---- screen wipe: brush strokes run after the car to the left and cover the screen, `mid` swaps what is behind them, then they leave ---- */
let busy=false;
function wipe(mid,{car:withCar=false}={}){ if(busy||calm){mid();return} busy=true; const w=innerWidth,h=innerHeight,A=10.2*Math.PI/180,W=(w*Math.cos(A)+h*Math.sin(A))*1.1,H=(h*Math.cos(A)+w*Math.sin(A))*1.08,N=5, tin=withCar?1000:560, hold=withCar?1100:160, tout=withCar?950:600;
  const root=div('wipe',document.body), box=div('box',root); box.style.cssText=`width:${W}px;height:${H}px`; const B=[];
  const band=(y,k,hh,col,lead)=>{ const e=div('ly',box); e.style.cssText=`left:-20%;width:140%;top:${y}px;height:${hh}px`; e.innerHTML=`<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path fill="${col}" d="${ST.wipe[k%3]}"/></svg>`; B.push([e,lead]) }, bh=H/N;
  for(const i of[1,3]) band((i-.32)*bh,i+1,bh*1.5,'#fb5a22',-1); for(let i=0;i<N;i++) if(i!=2) band((i-.14)*bh,i,bh*1.28,'#15100f',Math.abs(i-2)); band(1.8*bh,0,bh*1.4,'#15100f',0);
  if(withCar){ band(2.42*bh,1,bh*.34,'#fb5a22',.6); band(2.70*bh,2,bh*.07,'#fde7c4',1.4) }
  const X=W*1.22, lag=withCar?90:48; B.forEach(([e,l])=>an(e,[{transform:`translateX(${X}px)`},{transform:'none'}],{duration:tin-lag*2,delay:Math.max(0,l)*lag,easing:'cubic-bezier(.3,.1,.3,1)'}));
  let go=null; if(withCar) Promise.all([file('logo'),file('wheels')]).then(([L,C])=>{ if(!root.isConnected) return; const F=[180,250,520,260], cw=Math.min(W*.5,H*.62,620), c=div('ride',box); c.style.cssText=`width:${cw}px;left:${(W-cw)/2}px;top:${2.47*bh-.395*cw}px`; layer(c,F,L.dustR.b,L.dustR.s); const k=car(c,F,L,C); k.rate(1.2); k.glow.style.opacity=.6;
      const at=x=>({transform:`translateX(${x}px) rotate(12deg)`}); /* first along the stroke, then the tilt: a separate CSS rotate would turn the path as well */ an(c,[at(W*.8),at(0)],{duration:tin-20,easing:'cubic-bezier(.2,.6,.5,.95)'}); const x=-W*.07; c.animate([at(0),at(x)],{duration:hold+80,delay:tin-20,fill:'forwards'}); go=()=>an(c,[at(x),at(-W)],{duration:tout*.8,easing:IN}) }).catch(()=>{});
  setTimeout(()=>{ const t=performance.now(); try{mid()}finally{ const left=()=>setTimeout(()=>{ go?.(); B.forEach(([e,l])=>e.animate([{transform:'none'},{transform:`translateX(${-X}px)`}],{duration:tout-lag*2,delay:l<0?lag*1.6:l*lag+(withCar?110:0),easing:IN,fill:'both'})); setTimeout(()=>{root.remove();busy=false},tout+90) },Math.max(0,hold-(performance.now()-t))); requestAnimationFrame(()=>requestAnimationFrame(left)); } },tin+30); }
// the loader stays long enough to be seen
let loading=true; const born=performance.now(), ready=f=>setTimeout(()=>{loading=false;wipe(f)},calm?0:Math.max(0,3000-(performance.now()-born)));
// settles when the badge is on the screen; a slow or failed file does not hold the game for long
const shown=Promise.race([loader(document.getElementById('ldE')).catch(()=>{}),new Promise(f=>setTimeout(f,2500))]);
return{lockup,intro,shown,wipe,ready,get busy(){return busy||loading}} })();
BRAND.lockup(document.querySelector('#intro h1')).catch(()=>{});
