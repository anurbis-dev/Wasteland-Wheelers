
/* ================= settings and garage ================= */
let paused=false; const THUMB=/*THUMBS*/[];
const STATN=['Скорость','Манёвр','Масса'], bars=i=>SPECS[i].stat.map((v,k)=>`<span class="st" title="${STATN[k]}"><svg class="i" viewBox="0 0 24 24" role="img" aria-label="${STATN[k]}">${['<path d="M3 17a9 9 0 1 1 18 0M12 17l4.500-6"/><circle class="f" cx="12" cy="17" r="1.800"/>','<path d="M4 20c0-8 16-6 16-15M16 8l4-4 3 4.500M4 20h.01"/>','<path d="M8.500 8h7l3.500 12H5zM12 8a2.700 2.700 0 1 0-.1 0"/>'][k]}</svg><i><b style="width:${v*100}%"></b></i></span>`).join('');
function canFull(){const e=document.documentElement;return !!(document.fullscreenEnabled??document.webkitFullscreenEnabled)&&!!(e.requestFullscreen||e.webkitRequestFullscreen)}
function fullscreen(){ if(!OPT.fs||!canFull()||document.fullscreenElement||document.webkitFullscreenElement) return; const e=document.documentElement; try{const p=(e.requestFullscreen||e.webkitRequestFullscreen).call(e,{navigationUI:'hide'});p?.catch?.(()=>{})}catch{} }
function pickCar(i){ setCar(i); OPT.car=carId; saveOpt(); showCar(); if(demo){camMode=3;shot=1;shotT=9} else {car.v.multiplyScalar(.5);tick(1/60);snap=true} cabWarm(); }
function showCar(){ $('cName').textContent=SPECS[carId].name;document.querySelectorAll('.carB').forEach((b,i)=>b.setAttribute('aria-pressed',i==carId)); }
function applyOpt(){ const c=$('ui').classList;c.toggle('noTrick',!OPT.tricks||!TRICKS);c.toggle('noZone',!OPT.zone);c.toggle('noGauge',!OPT.gauge); if(!OPT.zone)$('zone').classList.remove('on'); if(!OPT.tricks)$('trick').classList.remove('on'); volumes(); winchFit(); }
function menu(on){ volBox(false); $('menu').classList.toggle('on',on); $('menu').inert=!on; if(!on&&au){sampleN++;hushSample()} if(!on&&gfxOpen) tab('car'); $('bMenu').setAttribute('aria-expanded',on); paused=on&&!demo; for(const k in keys)keys[k]=0; touch.reel=touch.gas=touch.brake=touch.nitro=touch.hand=touch.steer=0;
  if(paused&&au) for(const n in au.L) if(!AMB.has(n)) au.L[n].g.gain.setTargetAtTime(0,au.A.currentTime,.08); if(on) $('t-car').focus({preventScroll:true}); else {$('bMenu').blur();$('mClose').blur()} }
/* graphics tab */
let gfxOpen=false;
const GL=[['Общее',['exp','Яркость картинки',40,200],['tod','Время суток'],['vig','Затемнение по краям',0,125]],
 ['Солнце и луна',['sun','Сила солнца',0,250],['sunC','Оттенок солнца'],['moon','Сила луны',0,300],['moonC','Оттенок луны']],
 ['Рассеянный свет',['amb','Свет неба',0,250],['ambC','Оттенок неба'],['env','Отражения на машине',0,250]],
 ['Глобальное освещение',['gi','Отражённый свет',0,300],['giC','Оттенок'],['ao','Затемнение в углах и под машиной',0,120]],
 ['Тени',['sh','Плотность',0,125],['shR','Дальность чётких теней',60,250]],
 ['Туман',['fog','Плотность',0,400],['fogC','Оттенок']],
 ['Фары и линза',['head','Свет фар',0,300],['beam','Лучи фар и пылинки',0,300],['tail','Отсвет стоп-сигналов',0,300],['fl','Сила бликов',0,300],['flW','Длина бликов',30,250]],
 ['Эффекты',['dust','Пыль и камни от колёс',0,200],['wind','Песок на ветру',0,200],['dirt','Грязь на машине',0,150],['rut','Глубина следов',0,200],['ray','Лучи в лесу',0,300]]];
const TABS=['car','opt','snd','gfx'];
function tab(n){ if(au&&n!='snd'){sampleN++;hushSample()} if(n=='snd')mixSync(); for(const k of TABS){const on=k==n;$('t-'+k).setAttribute('aria-selected',on);$('t-'+k).tabIndex=on?0:-1;$('p-'+k).hidden=!on} gfxOpen=n=='gfx'; $('menu').classList.toggle('gfx',gfxOpen); $('sheet').scrollTop=0; if(gfxOpen){gScope=demo?-1:typeOf(Math.floor(car.p.z/SEG));scopeUI();gfxSync()}
  if(paused||!gfxOpen){ if(gfxOpen){const w=innerWidth,h=innerHeight,l=w>h;cam.setViewOffset(w,h,l?Math.min(350,w*.46)/2:0,l?0:h*.20,w,h)} else if(cam.view&&!demo) cam.clearViewOffset(); cam.updateProjectionMatrix(); } }
const clockOf=()=>{const h=(6+tod/Math.PI*12)%24,m=Math.floor(h*60/10)*10;return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
function gfxSync(){ for(const g of GL) for(const[k]of g.slice(1)){ const e=$('g-'+k); if(k=='tod'){e.value=((6+tod/Math.PI*12)%24)/24*100;e.nextElementSibling.textContent=clockOf()} else{e.value=lookVal(k,gScope); if(!k.endsWith('C')) e.nextElementSibling.textContent=e.value} if(e.type=='range') e.style.setProperty('--v',(e.value-e.min)/(e.max-e.min)*100+'%'); } }
function gfxChange(){ gfxRead(); gfxZone(true); if(paused){pose(1/60);dirtStep(0)} }
/* scope of the sliders: -1 everywhere, otherwise one location */
let gScope=-1; const ZB=['Везде',...ZN];
function scopeUI(){ document.querySelectorAll('#gZones button').forEach((b,i)=>{b.setAttribute('aria-pressed',i-1==gScope);b.classList.toggle('own',i>0&&!!Object.keys(LOOK.z[i-1]||{}).length);if(i-1==gScope)b.scrollIntoView({block:'nearest',inline:'center'})});
  $('gHint').textContent=gScope<0?'Меняет все локации сразу.':`Меняет только локацию «${ZN[gScope]}».`; $('gReset').textContent=gScope<0?'Сбросить всё':'Сбросить локацию'; $('gBake').disabled=JSON.stringify(LOOK)==JSON.stringify(BAKE)&&sameMix(MIX,BAKEMIX); }
function setLook(k,v){ if(gScope<0){ LOOK.all[k]=v; if(v===GDEF[k]) delete LOOK.all[k]; for(const z in LOOK.z){delete LOOK.z[z][k];if(!Object.keys(LOOK.z[z]).length)delete LOOK.z[z]} } else{ const o=LOOK.z[gScope]||(LOOK.z[gScope]={}); o[k]=v; if(v===(LOOK.all[k]??GDEF[k])) delete o[k]; if(!Object.keys(o).length) delete LOOK.z[gScope]; } keepLook(); }
function keepLook(){ OPT.gfx=JSON.stringify(LOOK)==JSON.stringify(BAKE)?null:LOOK; }
// drive to the nearest stretch of a location, so its look can be tuned on the spot
function gotoZone(t){ const c=Math.floor(car.p.z/SEG); if(typeOf(c)==t) return; for(let d=1;d<16;d++) for(const i of[c+d,c-d]) if(i>=0&&typeOf(i)==t){ const z=i*SEG+SEG*.42; reset(z); car.v.set(0,0,0); snap=true; rebase(); gfxZone(true); up.set(0,1,0);fw.set(0,0,1).applyQuaternion(car.q);lf.set(1,0,0).applyQuaternion(car.q); camera(1/60); pose(1/60); streamChunks(z,1,60); shJob=null; tab('gfx'); return } }
/* The page rebuilds its own source: the static head from #tpl, the look, and this script exactly as it was delivered. */
function pageSource(look){ const j=o=>JSON.stringify(o).replace(/</g,'\\u003c'), tpl=$('tpl').textContent; return JSON.parse(tpl).replace('%%BAKE%%',()=>j(look)).replace('%%TPL%%',()=>tpl)+$('main').textContent.replace(/^\n/,'')+'</'+'script>\n</body>\n</html>\n'; }
let pageApi; async function bakeLook(id='gBake'){ const b=$(id),say=(t,ms=2600)=>{b.textContent=t;clearTimeout(b.t);if(ms)b.t=setTimeout(()=>{b.textContent='Сохранить в игру';scopeUI();mixSync()},ms)}; b.disabled=true; say('Сохраняем…',0);
  try{ if(!pageApi) pageApi=await Promise.race([window.claude?.use?.('artifact')??null,new Promise(r=>setTimeout(r,12000,null))]); if(!pageApi) throw{code:'none'}; const snd=await mixPack(),page=pageSource(snd?{...LOOK,snd}:LOOK),g=OPT.gfx,m=OPT.mix; OPT.gfx=OPT.mix=null; saveOpt(); try{ await pageApi.publish(page); }catch(e){OPT.gfx=g;OPT.mix=m;saveOpt();throw e} Object.assign(BAKE,lookOf(LOOK)); Object.assign(BAKEMIX,mixOf(MIX)); Object.assign(bakeOwn,snd?.own); say('Сохранено') }
  catch(e){ say({none:'Здесь сохранить нельзя',not_writer:'Сохранять может только автор',not_granted:'Сохранять может только автор',conflict:'Есть новая версия, обновляем',rate_limited:'Слишком часто, подождите'}[e?.code]||'Не сохранилось, попробуйте ещё раз',4200) } }
function buildGfx(){
  $('gList').innerHTML=GL.map(([t,...L])=>`<h2>${t}</h2>`+L.map(([k,n,a=0,b=100])=>k.endsWith('C')?`<label class="gr c" for="g-${k}"><span>${n}</span><input type="color" id="g-${k}"></label>`:`<label class="gr" for="g-${k}"><span>${n}</span><input type="range" id="g-${k}" min="${a}" max="${b}" step="${k=='tod'?.5:5}"><output></output></label>`).join('')).join('');
  for(const g of GL) for(const[k]of g.slice(1)){ const e=$('g-'+k); e.addEventListener('input',()=>{ if(k=='tod'){tod=((e.value/100*24+18)%24)/12*Math.PI;daylight(0);if(paused)pose(1/60)} else{setLook(k,k.endsWith('C')?e.value:+e.value); gfxChange(); scopeUI()} gfxSync(); }); e.addEventListener('change',saveOpt); }
  $('gZones').innerHTML=ZB.map(n=>`<button>${n}</button>`).join(''); document.querySelectorAll('#gZones button').forEach((b,i)=>b.addEventListener('click',()=>{const f=()=>{gScope=i-1;if(gScope>=0)gotoZone(gScope);gScope=i-1;scopeUI();gfxSync()};if(i&&typeOf(Math.floor(car.p.z/SEG))!=i-1)BRAND.wipe(f,{car:true});else f()}));
  $('gReset').addEventListener('click',()=>{if(gScope<0)LOOK=lookOf();else delete LOOK.z[gScope];keepLook();gfxChange();gfxSync();scopeUI();saveOpt()}); $('gBake').addEventListener('click',bakeLook);
  $('gCopy').addEventListener('click',async()=>{ const b=$('gCopy'),t=JSON.stringify(LOOK); let ok=true; try{await navigator.clipboard.writeText(t)}catch{ const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();try{ok=document.execCommand('copy')}catch{ok=false}a.remove() } b.textContent=ok?'Скопировано':'Не удалось'; setTimeout(()=>b.textContent='Скопировать',1600); });
  for(const k of TABS) $('t-'+k).addEventListener('click',()=>tab(k));
  $('tabs').addEventListener('keydown',e=>{const d=e.key=='ArrowRight'?1:e.key=='ArrowLeft'?2:0;if(!d)return;const L=TABS,n=L[(L.findIndex(k=>$('t-'+k).tabIndex==0)+d)%L.length];tab(n);$('t-'+n).focus()});
  tab('car'); }
function buildMenu(){ $('o-tricks').hidden=!TRICKS; buildMix(); buildGfx();
  $('mCars').innerHTML=SPECS.map((s,i)=>`<button class="carB" aria-label="${s.name}"><img alt="" src="${THUMB[i]||''}"><strong>${s.name}</strong><span class="sts">${bars(i)}</span></button>`).join('');
  document.querySelectorAll('.carB').forEach((b,i)=>b.addEventListener('click',()=>{if(demo)swapTo(i);else if(i!=carId)BRAND.wipe(()=>pickCar(i))}));
  // every volume has two sliders: in the settings (o-) and in the small panel under the sound button (q-)
  for(const k of['vol','mus','sfx','amb']){ const o=$('o-'+k),row=o.closest('label'),q=o.cloneNode(); q.id='q-'+k; q.setAttribute('aria-label',row.querySelector('span').textContent); $('volBox').append(row.querySelector('svg').cloneNode(true),q,document.createElement('output'));
    const v=()=>{for(const r of[o,q]){r.value=Math.round(OPT[k]*100);r.style.setProperty('--v',r.value+'%');r.nextElementSibling.textContent=r.value}}; v();
    for(const r of[o,q]){ r.addEventListener('input',()=>{OPT[k]=r.value/100;v();volumes();soundIcon()}); r.addEventListener('change',()=>{saveOpt();if(!au?.on)setSound(true);if(k=='sfx'||k=='vol')play('stone2',.8)}) } }
  { const r=$('o-day'),v=()=>{r.style.setProperty('--v',r.value+'%');const m=dayRate?3.5/dayRate:0; r.nextElementSibling.textContent=!m?'стоп':m<9.5?m.toFixed(1).replace('.',',')+' мин':Math.round(m)+' мин'}; r.value=Math.round(OPT.day*100);v();
    r.addEventListener('input',()=>{OPT.day=r.value/100;dayPace();v()}); r.addEventListener('change',saveOpt); }
  for(const k of['fs','tricks','zone','gauge','lens','winch','invX','invY']){ const b=$('o-'+k),v=()=>b.setAttribute('aria-checked',!!OPT[k]); if(k=='fs'&&!canFull()){b.disabled=true;OPT.fs=false;$('fsNote').hidden=false} v();
    b.addEventListener('click',()=>{OPT[k]=!OPT[k];v();saveOpt();applyOpt(); if(k=='fs'){if(OPT.fs)fullscreen();else if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}}); }
  click('bMenu',()=>menu(!$('menu').classList.contains('on')));$('mClose').addEventListener('click',()=>menu(false));$('menu').addEventListener('pointerdown',e=>{if(e.target==$('menu'))menu(false)});
  $('cPrev').addEventListener('click',()=>swapTo(shownCar()+2));$('cNext').addEventListener('click',()=>swapTo(shownCar()+1)); $('menu').inert=true; showCar(); applyOpt(); }

