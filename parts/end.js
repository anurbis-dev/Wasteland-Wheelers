/* ================= HUD: speedometer, zones, tricks ================= */
const ax=$('arc').getContext('2d'); let hudT=0,startZ=saved.z?saved.z-(saved.dist||0):0,maxZ=saved.dist||0,score=saved.score||0,shown=-1,zoneNow=-1,zoneT=0;
const fmt=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g,' '), dec=(n,k=1)=>n.toFixed(k).replace('.',',');
function gauge(sp){ ax.clearRect(0,0,264,264); ax.save();ax.translate(132,132); const N=36,a0=Math.PI*.78,a1=Math.PI*2.22,lit=clamp(sp/150,0,1)*N;
  const bg=ax.createRadialGradient(0,0,20,0,0,130);bg.addColorStop(0,'rgba(42,13,6,.72)');bg.addColorStop(.8,'rgba(42,13,6,.5)');bg.addColorStop(1,'rgba(42,13,6,0)');ax.fillStyle=bg;ax.beginPath();ax.arc(0,0,130,0,7);ax.fill();
  for(let i=0;i<N;i++){const a=a0+(a1-a0)*(i+.5)/N,on=i<lit,big=i%6==0; ax.save();ax.rotate(a);ax.transform(1,.28,0,1,0,0);ax.fillStyle=on?(i>28?'#ff2d12':i>18?'#ff5a1f':i>8?'#ff9a2e':'#ffd27a'):'rgba(255,230,207,.20)'; const r0=big?92:98;ax.fillRect(r0,-5,122-r0,8.5);ax.restore();}
  ax.lineCap='butt';ax.lineWidth=7;ax.strokeStyle='rgba(255,230,207,.18)';ax.beginPath();ax.arc(0,0,82,a0,a1);ax.stroke();ax.strokeStyle=car.boost?'#fff':'#35d6c4';ax.beginPath();ax.arc(0,0,82,a0,a0+(a1-a0)*car.nitro);ax.stroke();
  ax.fillStyle='#ffb52e';ax.font='italic 900 34px "Exo 2",sans-serif';ax.textAlign='center';ax.fillText(!eng.run?'P':car.v.dot(fw)<-1?'R':sp<2?'N':gear+1,0,104);ax.restore(); }
const ZI=['<path d="M2 21L5 6h4l2 15M13 21l2-12h4l3 12"/>','<path d="M4 5l7 7-7 7M12 5l7 7-7 7"/>','<path d="M2 20l4-8 5-2 4 10zM14 20l3-6 4 2 1 4z"/>','<path d="M2 18h20M5 18l3-6h4l2 6M17 6.500a2.500 2.500 0 1 0 .1 0"/>','<path d="M2 21V12a10 10 0 0 1 20 0v9M7 21v-8a5 5 0 0 1 10 0v8"/>','<path d="M12 22c1-5 1-8 0-12M12 10C9 6 5 6 3 9M12 10c3-4 7-4 9-1M12 10C10 5 7 3 5 3.500M12 10c2-5 5-7 7-6.500"/>','<path d="M12 22v-8M12 17l-4-3M12 15.500l4-3M7 14.500a4 4 0 0 1-1.500-7.500A6.500 6.500 0 0 1 18 6a4.300 4.300 0 0 1-1 8.500"/>'];
let combo=0,comboT=0,trickQ=[],trickBusy=0; const STAR='<svg viewBox="0 0 24 24"><path d="M12 2l3 6.700 7.200.8-5.400 4.900 1.500 7.200L12 18l-6.300 3.600 1.500-7.200L1.800 9.500 9 8.700z"/></svg>';
function trick(name,val,pts,stars){ if(demo||!TRICKS) return; combo=comboT>0?Math.min(combo+1,9):1; comboT=5; const p=Math.round(pts*combo/10)*10; score+=p; trickQ.push({name,val,p,stars,combo}); if(trickQ.length>2) trickQ.shift(); }
function showTrick(o){ const e=$('trick'); e.classList.remove('on'); $('tName').textContent=o.name;$('tVal').textContent=o.val;$('tPts').textContent='+'+fmt(o.p);$('tMul').textContent=o.combo>1?'×'+o.combo:'';$('tStars').innerHTML=STAR.repeat(o.stars); void e.offsetWidth; if(!OPT.tricks){trickBusy=.1;return} e.classList.add('on'); trickBusy=3.35; play('trick',.55,1+o.combo*.05,0,.5); if(o.stars>2) play('crowd',.5,1,0,3); }
const ev={air:0,flip:0,roll:0,dr:0,dl:0,dg:0,fast:0,wet:0,down:0,soft:0};
function tricks(dt){
  comboT-=dt; const sp=Math.hypot(car.v.x,car.v.z);
  if(car.air>0){ev.air=car.air;ev.flip+=car.w.dot(lf)*dt;ev.roll+=car.w.dot(fw)*dt;ev.down=car.v.y;car.landed=0}
  else if(ev.air>0){ const a=ev.air; car.landed=clamp(-ev.down/7,0,1.6)*(a>.18?1:0); if(up.y>.6){
      if(Math.abs(ev.flip)>5) trick('Сальто',dec(a)+' с',1500,3); else if(Math.abs(ev.roll)>5) trick('Бочка',dec(a)+' с',1800,3);
      else if(a>2.1) trick('В стратосферу',dec(a)+' с',a*520,3); else if(a>1.35) trick('Большой полёт',dec(a)+' с',a*400,2); else if(a>.75) trick('Полёт',dec(a)+' с',a*300,1);
      if(a>1) ev.soft=.35; } ev.air=ev.flip=ev.roll=0; } else car.landed=0;
  if(ev.soft>0&&(ev.soft-=dt)<=0){ if(car.wheels.every(w=>w.con)&&up.y>.9&&car.smax<BUMP-.02) trick('Мягкая посадка',NW>4?'6 колёс':'4 колеса',300,2); }
  car.smax=car.air>0?-1:Math.max(car.smax??-1,...car.wheels.map(w=>w.s-w.s0));
  const b=sp>8&&!car.air?Math.abs(Math.atan2(car.v.dot(lf),Math.max(.1,car.v.dot(fw)))):0;
  if(b>.30&&b<1.7){ev.dr+=dt;ev.dl+=sp*dt;ev.dg=.35} else if(ev.dr>0&&(ev.dg-=dt)<=0){ if(ev.dr>.9) trick(ev.dr>2?'Мастер заноса':'Занос',Math.round(ev.dl)+' м',ev.dl*14,ev.dr>2?3:ev.dr>1.4?2:1); ev.dr=ev.dl=0; }
  if((ev.fast-=dt)<=0&&sp*3.6>112){trick('На пределе',Math.round(sp*3.6)+' км/ч',500,2);ev.fast=25}
  if((ev.wet-=dt)<=0&&sp>11&&car.wheels.some(w=>w.wet>.08)){trick('Через брод',Math.round(sp*3.6)+' км/ч',350,1);ev.wet=12}
  for(const o of near) if(o.kind>=2&&o.r>(o.kind==3?0:.6)&&!o.nm){ const dx=o.x-car.p.x,dz=o.z-car.p.z,al=dx*fw.x+dz*fw.z,la=Math.abs(dx*lf.x+dz*lf.z)-o.r-spec.wheels[0][0]-.2; if(o.touched){o.nm=1;continue} if(al<-1.2&&al>-4&&la<.75&&sp>13){o.nm=1;trick('Впритирку',Math.max(1,Math.round(Math.max(0,la)*100))+' см',400,2)} }
  trickBusy-=dt; if(trickBusy<=0){ if(trickQ.length) showTrick(trickQ.shift()); else if(trickBusy<-.2) $('trick').classList.remove('on'); }
}
function hud(dt){
  tricks(dt); const sp=car.v.length()*3.6;
  if((hudT+=dt)<.05)return; hudT=0; maxZ=Math.max(maxZ,car.p.z-startZ);
  const k=Math.round(sp); if(k!==shown)$('kmh').textContent=shown=k; gauge(sp);
  $('dist').textContent=maxZ<1000?`${Math.round(maxZ)} м`:`${dec(maxZ/1000,2)} км`; $('pts').textContent=score?fmt(score):'';
  $('nitro').firstElementChild.style.transform=`scaleX(${car.nitro})`;
  const z=typeOf(Math.floor(car.p.z/SEG)); if(z!==zoneNow){zoneNow=z;$('zName').textContent=ZN[z];$('zIcon').innerHTML=ZI[z];if(!demo&&OPT.zone){$('zone').classList.add('on');zoneT=3.6}} if(zoneT>0&&(zoneT-=.05)<=0)$('zone').classList.remove('on');
}

/* ================= main loop ================= */
function size(){R.setPixelRatio(dpr);R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();dustMat.uniforms.uH.value=innerHeight*dpr*.5}
addEventListener('resize',size);size();
const z0=saved.z||0; org.set(at(z0).c,at(z0).b,z0); trackM.position.copy(org);heapM.position.copy(org);dust.position.copy(org);
setCar(saved.car??OPT.car); reset(z0); car.v.copy(V(0,0,14).applyQuaternion(car.q)); if(!demo){car.v.set(0,0,0);$('ui').classList.remove('demo')} setAuto(auto); setCam(camMode); soundIcon(); engIcon(); buildMenu();
for(const w of car.wheels) w.om=car.v.length()/w.r;
let last=0,slow=0,frames=0,ready=false,open=false;
function tick(dt){ swapStep(dt); gfxZone(); daylight(dt); gatherRocks(car.p.x,car.p.z); control(dt); engineStep(dt); winchStep(dt); blow.v=0; const n=Math.max(1,Math.ceil(dt*240)); for(let i=0;i<n;i++) step(dt/n); rebase(); heapStep(dt); tracks(dt); soilStep(dt); dirtStep(dt); giStep(); dustStep(dt); pressStep(dt); camStep(dt); lensStep(dt); heightStep(); waveStep(dt); plantLod(); pose(dt); loadsDraw(dt); leafShadows(dt); shadeStep(); hud(dt); idleStep(dt); sound(dt); }
/* When frames take too long, detailed plants and grass are first gradually drawn closer to the camera only. The resolution is the last
   resort: it goes down only if that was not enough and the game still runs below 36 fps, and it comes back if lowering it did not help.
   This runs before the frame is drawn, because resizing the canvas clears it. */
const full=dpr; let hard=0,was=0,gaveUp=false;
function pace(raw){ if(raw>.2) return; slow=lerp(slow||raw,raw,.04); if(++frames<90) return;
  load=clamp(load+raw*(slow>.0205?.12:slow<.0178?-.02:0),0,1); if(gaveUp) return;
  hard=load==1&&slow>.028?hard+raw:0; if(hard<5) return; hard=0;
  if(was&&slow>was*.95){ dpr=full;gaveUp=true;size() } else if(dpr>1){ was=slow;dpr=Math.max(1,dpr*.87);size() } }
function frame(now){
  requestAnimationFrame(frame);
  if(!ready){ const c=Math.floor(car.p.z/CH); streamChunks(car.p.z,1,14); for(let i=c-1;i<=c+5;i++) if(!chunks.has(i)) return;
    ready=true; warmUp().catch(e=>console.error(e)).then(()=>BRAND.ready(()=>{$('load').remove();open=true;last=performance.now();if(demo)BRAND.intro()})); }
  if(!open) return; // the game stands still until the loader is covered, so the badge has the GPU to itself
  const raw=(now-last)/1000; last=now; if(raw<=0||window.__manual) return; const dt=Math.min(raw,.05);
  pace(raw); padStep(dt);
  if(paused){if(au?.on)ambience(0,0);if(gfxOpen){giStep();shadeStep();plantLod();leafShadows(raw)}}else tick(dt); streamChunks(car.p.z,fw.z>-.3?1:-1,paused&&gfxOpen?24:chunks.has(Math.floor(car.p.z/CH)+(fw.z>-.3?5:-5))?1:2.5); mirrorStep(); seeStep(); R.render(scene,cam);
}
document.addEventListener('visibilitychange',()=>{if(au?.on)document.hidden?au.A.suspend():au.A.resume()});
window.buggy={winch:WIN,loads,findsAt,get aim(){return aim},winchHook,winchOff,get orbit(){return[orbit,orbitP]},padStep,padSetup,padRead,pad,get padCur(){return padCur},mix:()=>MIX,mixPack,pools,ps,set veil(v){veil=v},pace,get dpr(){return dpr},get load(){return load},set load(v){load=v},swap,swapTo,get cab(){return vis.cab},pickCar,look:(o,p)=>{orbit=o;orbitP=p;OPT.cab.o=o;OPT.cab.p=p},keys,touch,car,get spec(){return spec},setCar,archesOf,input,tick,R,scene,cam,setCam,reset,chunks,takeOver,stream:streamChunks,render:()=>{mirrorStep();mirrorStep(1);seeStep();R.render(scene,cam)},shot:n=>{camMode=3;shot=n;shotT=99;snap=true},at,groundAt,typeOf,tunnelIn,lakeNear,streamsNear,waterLevel,lod:plantLod,lean,pose,wipe,camera,U,gw,craters,crater,groundInfo,slam,shade:shadeAll,dirt:bodyD,GV,get LOOK(){return LOOK},pageSource,gotoZone,gfxZone,gfxApply,litAt,clearance,archT,bakeSun,BE,D7,veg,beamU,hm,hT,wv,stamp,waveStep,room,camFree,get pull(){return pull},gfxRead,get vis(){return vis},puffs:du,dustO:()=>org,bow,pan,lens:ln,lensStep,time:t=>{tod=t*Math.PI;daylight(0);giAll()},goto:z=>{reset(z);snap=true;sect.clear();streamChunks(z,1,1e5)},giAll,sectI,soil:soilA,rimSoil:rimA,heap,trick,play,audio:()=>au,rpm:()=>[rpm,gear],eng,engine,blow,nearB,snd,OPT,get paused(){return paused},get score(){return score}};
hot?.snapshot?.(()=>({seed:SEED,z:car.p.z,dist:maxZ,drive:!demo,auto,cam:camMode,tod,score,car:carId}));
requestAnimationFrame(frame);
}
// start() blocks the page for a while: the badge has to be on the screen and turning before that
BRAND.shown.then(()=>{ if(hot?.ready) hot.ready(d=>start(d||{})); else start(hot?.data??{}) });
