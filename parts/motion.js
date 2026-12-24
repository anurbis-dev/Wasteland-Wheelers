/* ================= brand motion: title lockup, loader and brush wipes. Runs before the game; animates transform and opacity only, so it stays smooth while the main thread builds the canyon ================= */
window.BRAND=(()=>{
const ST=/*STROKES*/{}, calm=matchMedia('(prefers-reduced-motion:reduce)').matches, LOGO=[10,114,946,744], CELL=[124,130,56.5,84,64,16]; // see brand/motion.py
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
async function lockup(h){ const[L,W]=await Promise.all([file('logo'),file('wheels')]); const e=div('lk'), p={}; for(const n of['sun','butteR','butteL','dustR','dustL','dustM','plate']) p[n]=layer(e,LOGO,L[n].b,L[n].s,n);
  const c=car(e,LOGO,L,W); const word=n=>Object.keys(L).filter(k=>RegExp('^'+n+'\\d$').test(k)).map(k=>layer(e,LOGO,L[k].b,L[k].s)); T={e,p,c,w:[word('a'),word('b')]}; h.replaceChildren(e); if(wanted) intro(); else if(!calm) e.style.visibility='hidden'; }
function intro(){ wanted=true; if(!T||T.on) return; T.on=1; const{e,p,c,w}=T; e.style.visibility=''; if(calm) return;
  an(p.plate,[{clipPath:'inset(-2% 100% -2% -2%)'},{clipPath:'inset(-2% -2% -2% -2%)'}],{duration:420,easing:'cubic-bezier(.7,0,.2,1)'});
  an(p.sun,[{transform:'translateY(33cqw)',opacity:0},{opacity:1,offset:.1},{transform:'none',opacity:1}],{duration:900,delay:260,easing:OUT});
  an(p.butteR,[{transform:'translateY(25cqw)',opacity:0},{opacity:1,offset:.1},{transform:'none',opacity:1}],{duration:620,delay:440,easing:BACK}); an(p.butteL,[{transform:'translateY(18cqw)',opacity:0},{opacity:1,offset:.1},{transform:'none',opacity:1}],{duration:560,delay:520,easing:BACK});
  w.forEach((g,k)=>g.forEach((q,i)=>an(q,[{transform:`translate(${k?9:-9}cqw,-3cqw) scale(1.9) rotate(${k?7:-7}deg)`,opacity:0},{transform:'scale(.94)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:300,delay:360+k*230+i*36,easing:'cubic-bezier(.3,0,.3,1)'})));
  const land=1500; an(c.e,[{transform:'translate(88cqw,-15.8cqw)',opacity:0,easing:'cubic-bezier(.2,.6,.3,1)'},{opacity:1,offset:.08},{transform:'translate(-3.2cqw,.6cqw) rotate(-1.6deg)',opacity:1,offset:.72,easing:'ease-in-out'},{transform:'translate(.8cqw,-.15cqw) rotate(.7deg)',offset:.88,easing:'ease-in-out'},{transform:'none',opacity:1}],{duration:1050,delay:land-760});
  for(const[n,x]of[['dustR',-1],['dustM',-1],['dustL',1]]){ const q=p[n]; q.style.transformOrigin=x<0?'0% 100%':'100% 100%'; an(q,[{transform:'scale(.1,0)',opacity:0},{transform:'scale(1.1,1.22)',opacity:1,offset:.6},{transform:'none',opacity:1}],{duration:640,delay:land-(n=='dustR'?420:n=='dustM'?300:180),easing:OUT});
    q.animate([{transform:'none'},{transform:`scale(1.03,${n=='dustM'?1.12:1.08})`},{transform:'none'}],{duration:n=='dustR'?3100:2500,delay:land+500,iterations:1/0,easing:'ease-in-out'}) }
  an(e,[0,.9,-.7,.4,-.2,0].map((y,i)=>({transform:`translate(${i%2?-y*.4:y*.3}cqw,${y}cqw)`})),{duration:340,delay:land-60});
  an(c.glow,[{opacity:0,scale:.2},{opacity:1,scale:1.5,offset:.25},{opacity:.42,scale:1}],{duration:900,delay:land,easing:'ease-out'});
  c.rate(2); for(let i=1;i<=12;i++) setTimeout(()=>c.rate(2-1.65*Math.sin(i/12*Math.PI/2)),land-500+i*70); }

/* ---- loader: the badge turns, the car shakes inside ---- */
async function loader(h){ const L=await file('emblem'), F=[962,163,544,544], e=div('bd'); layer(e,F,[962,163,544,544],L.ring.s,'ring'); const v=div('view',e), V=[1067,268,334,334]; layer(v,V,V,L.sky.s+L.rocks.s+L.ground.s); layer(v,V,L.front.b,L.front.s,'front'); h.replaceChildren(e); }

/* ---- screen wipe: brush strokes run after the car to the left and cover the screen, `mid` swaps what is behind them, then they leave ---- */
let busy=false;
function wipe(mid,{car:withCar=false}={}){ if(busy||calm){mid();return} busy=true; const w=innerWidth,h=innerHeight,A=10.2*Math.PI/180,W=(w*Math.cos(A)+h*Math.sin(A))*1.1,H=(h*Math.cos(A)+w*Math.sin(A))*1.08,N=5, tin=withCar?430:290, hold=withCar?300:40, tout=withCar?430:300;
  const root=div('wipe',document.body), box=div('box',root); box.style.cssText=`width:${W}px;height:${H}px`; const B=[];
  const band=(y,k,hh,col,lead)=>{ const e=div('ly',box); e.style.cssText=`left:-20%;width:140%;top:${y}px;height:${hh}px`; e.innerHTML=`<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path fill="${col}" d="${ST.wipe[k%3]}"/></svg>`; B.push([e,lead]) }, bh=H/N;
  for(const i of[1,3]) band((i-.32)*bh,i+1,bh*1.5,'#fb5a22',-1); for(let i=0;i<N;i++) if(i!=2) band((i-.14)*bh,i,bh*1.28,'#15100f',Math.abs(i-2)); band(1.8*bh,0,bh*1.4,'#15100f',0);
  if(withCar){ band(2.42*bh,1,bh*.34,'#fb5a22',.6); band(2.70*bh,2,bh*.07,'#fde7c4',1.4) }
  const X=W*1.22, lag=withCar?46:26; B.forEach(([e,l])=>an(e,[{transform:`translateX(${X}px)`},{transform:'none'}],{duration:tin-lag*2,delay:Math.max(0,l)*lag,easing:'cubic-bezier(.3,.1,.3,1)'}));
  let go=null; if(withCar) Promise.all([file('logo'),file('wheels')]).then(([L,C])=>{ if(!root.isConnected) return; const F=[180,250,520,260], cw=Math.min(W*.5,H*.62,620), c=div('ride',box); c.style.cssText=`width:${cw}px;left:${(W-cw)/2}px;top:${2.47*bh-.395*cw}px`; layer(c,F,L.dustR.b,L.dustR.s); const k=car(c,F,L,C); k.rate(1.8); k.glow.style.opacity=.6;
      an(c,[{transform:`translateX(${W*.8}px)`},{transform:'none'}],{duration:tin-20,easing:'cubic-bezier(.2,.5,.4,1)'}); go=()=>an(c,[{transform:'none'},{transform:`translateX(${-W}px)`}],{duration:tout*.8,easing:IN}) }).catch(()=>{});
  setTimeout(()=>{ const t=performance.now(); try{mid()}finally{ const left=()=>setTimeout(()=>{ go?.(); B.forEach(([e,l])=>e.animate([{transform:'none'},{transform:`translateX(${-X}px)`}],{duration:tout-lag*2,delay:l<0?lag*1.6:l*lag+(withCar?60:0),easing:IN,fill:'both'})); setTimeout(()=>{root.remove();busy=false},tout+90) },Math.max(0,hold-(performance.now()-t))); requestAnimationFrame(()=>requestAnimationFrame(left)); } },tin+30); }
return{lockup,intro,loader,wipe,get busy(){return busy},rest(){ if(T) T.e.getAnimations({subtree:true}).forEach(a=>a.pause()) }} })();
BRAND.loader(document.getElementById('ldE')).catch(()=>{}); BRAND.lockup(document.querySelector('#intro h1')).catch(()=>{});
