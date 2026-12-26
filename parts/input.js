/* ================= input ================= */
const keys={}, touch={steer:0,gas:0,brake:0,nitro:0,hand:0,reel:0}; let auto=saved.auto??true, demo=!saved.drive;
function setAuto(v){auto=v;if(v)engine(true);$('bAuto').setAttribute('aria-pressed',v)}
// the player starts from a standstill; until the first pedal the parking brake holds the car on slopes
let parked=false;
function takeOver(){demo=false;engine(true,true);swapEnd();cabWarm();reset(car.p.z);parked=true;fullscreen();$('ui').classList.remove('demo');setAuto(false);setCam(0);zoneNow=-1;setSound(true)}
// the action (E, X on a gamepad): the winch listens to it and hooks, held it reels, a short press lets go, see winch.js
const action=()=>dispatchEvent(new Event('action'));
const KM={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',Space:'h',ShiftLeft:'n',ShiftRight:'n'};
addEventListener('keydown',e=>{ if(!$('volBox').hidden){ if(e.code=='Escape'){volBox(false);$('bSnd').focus();return} if($('volBox').contains(e.target)&&e.code.startsWith('Arrow')) return; if(KM[e.code]) volBox(false) } if(e.code=='Escape'||e.code=='KeyM'){menu(!$('menu').classList.contains('on'));return} if(paused||$('menu').classList.contains('on')) return; if(e.target.tagName=='BUTTON'&&(e.code=='Space'||e.code=='Enter')&&demo) return; const k=KM[e.code]; if(k){e.preventDefault();keys[k]=1;if(demo)takeOver();else if(auto)setAuto(false)} if(e.code=='KeyC')nextCam(); if(e.code=='KeyE'&&!e.repeat&&!demo){keys.q=1;action()} if(e.code=='KeyI'&&!e.repeat&&!demo)engine(!eng.on); if(e.code=='KeyR'){reset(car.p.z);snap=true} });
addEventListener('keyup',e=>{if(e.code=='KeyE')keys.q=0;const k=KM[e.code];if(k)keys[k]=0});
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;touch.reel=touch.gas=touch.brake=touch.nitro=touch.hand=touch.steer=0});
/* The engine: on is what the driver wants, run says it turns by itself, t counts the starter down. Stopping it switches the autopilot off;
   a new press on the gas or nitro starts it again, so nobody gets stuck with a silent car. */
const CRANK=.9, eng={on:true,run:true,t:0,spin:1,held:false};
function engIcon(){ $('bEng').setAttribute('aria-pressed',eng.on); $('bEng').title=(eng.on?'Заглушить':'Завести')+' двигатель (I)'; $('bEng').setAttribute('aria-label',eng.on?'Заглушить двигатель':'Завести двигатель') }
function engine(on,now){ if(now){eng.on=eng.run=true;eng.t=0;eng.spin=1} else if(on!=eng.on){ eng.on=on;
    if(on){eng.t=CRANK;hush('stop');play('start',1.1,.96+Math.random()*.08,0,.2,'start')} else{ if(eng.run)play('stop',.9,.93+Math.random()*.14,0,.2,'stop'); eng.run=false;eng.t=0;eng.held=true;hush('start');if(auto)setAuto(false); if(car.v.length()<1)parked=true } } engIcon(); }
function engineStep(dt){ const go=input.gas>.1; if(!eng.on){ if(!go) eng.held=false; else if(!eng.held) engine(true) }
  if(eng.t>0&&(eng.t-=dt)<=0){eng.t=0;eng.run=true;rpm=.62} // catches with a short flare
  eng.spin=eng.run?damp(eng.spin,1,14,dt):Math.max(0,eng.spin-dt*1.7); if(!eng.run) input.gas=input.nitro=0; }
const click=(id,fn)=>$(id).addEventListener('click',e=>{fn();e.currentTarget.blur()});
click('go',()=>{fullscreen();setSound(true);BRAND.wipe(takeOver,{car:true})});click('bCam',nextCam);click('bAuto',()=>setAuto(!auto));click('bEng',()=>engine(!eng.on));click('bRst',()=>BRAND.wipe(()=>{reset(car.p.z);snap=true}));
const viewReset=()=>{ if(viewOpt()){Object.assign(viewOpt(),{o:0,p:0},camMode?{f:0,h:0}:{d:1});saveOpt()} };
/* The volumes hang under the sound button. They close on a touch elsewhere, a driving key, Escape, the menu
   and two seconds after the last thing done to them, whatever the pedals and the wheel are doing. A slider held by a finger keeps them open. */
let volT=0, volHeld=false; const volKeep=()=>{volT=2};
function volBox(on){ $('volBox').hidden=!on; $('bSnd').setAttribute('aria-expanded',on); volHeld=false; volKeep() }
for(const t of['input','focusin','pointerdown']) $('volBox').addEventListener(t,()=>{volKeep();if(t=='pointerdown')volHeld=true}); for(const t of['pointerup','pointercancel','blur']) addEventListener(t,e=>{if(volHeld&&(t!='blur'||e.target==window)){volHeld=false;volKeep()}},true);
$('bSnd').addEventListener('click',e=>{ const on=$('volBox').hidden; if(on&&!au?.on)setSound(true); volBox(on); if(on&&!e.detail)$('q-vol').focus(); else $('bSnd').blur() }); // opened from the keyboard: the arrows go to the sliders
$('volBox').addEventListener('pointerup',()=>document.activeElement.blur()); addEventListener('pointerdown',e=>{if(!$('volBox').hidden&&!e.target.closest?.('#volBox,#bSnd'))volBox(false)},true);
for(const[id,k]of[['gas','gas'],['brake','brake'],['nitro','nitro'],['hand','hand']]){const b=$(id),off=()=>{touch[k]=0;b.classList.remove('on')};
  b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}touch[k]=1;b.classList.add('on');if(auto)setAuto(false)});
  for(const t of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,off)}
{ // left third steers (floating origin), elsewhere a drag orbits the camera
  let sid=null,sx=0,oid=null,ox=0,oy=0,pid=null,px=0,py=0,moved=0,tapT=0; const keep=()=>{const H=viewOpt();if(H&&!demo){H.o=wrap(orbit);H.p=orbitP;saveOpt()}}, zoom=k=>{if(camMode==4&&!demo) seatMove(Math.log(k)*-.18,0); else if(camMode==0&&!demo)OPT.chase.d=clamp(OPT.chase.d*k,.62,2.2)};
  /* inside the cabin the zoom gestures set the seat: sideways swipe slides it forward and back, up and down swipe changes the height.
     The first centimetre of the swipe decides which of the two it is */
  let axis='',ax_=0,ay_=0,ap_=0; const seatMove=(f,h)=>{const C=OPT.cab;C.f=clamp((C.f||0)+f,-.12,.20);C.h=clamp((C.h||0)+h,-.09,.11)};
  const seatDrag=(dx,dy,dp=0)=>{ if(demo) return; ax_+=dx;ay_+=dy;ap_+=dp; if(!axis){ const m=Math.max(Math.abs(ax_),Math.abs(ay_),Math.abs(ap_)); if(m<9) return; axis=m==Math.abs(ap_)?'p':m==Math.abs(ax_)?'x':'y' } if(axis=='x') seatMove(dx*.0011,0); else if(axis=='y') seatMove(0,-dy*.0009); else seatMove(dp*.0011,0) };
  // in the chase view the angle, height (drag) and distance (pinch, wheel) set by the player become its new default; a double tap restores the original
  const cv=$('view'),knob=$('knob'),W=62;
  cv.addEventListener('pointerdown',e=>{ axis='';ax_=ay_=ap_=0; for(const id of[sid,oid,pid]) if(id!==null&&(e.isPrimary||id===e.pointerId)) up({pointerId:id}); try{cv.setPointerCapture(e.pointerId)}catch{} if(!demo&&e.pointerType!='mouse'&&e.clientX<innerWidth*.5&&e.clientY>innerHeight*.4&&sid===null){sid=e.pointerId;sx=e.clientX;const r=$('stick').getBoundingClientRect(),c=r.left+r.width/2; if(Math.abs(sx-c)<75) sx=lerp(sx,c,.5); if(auto)setAuto(false)}
    else if(oid===null){oid=e.pointerId;ox=e.clientX;oy=e.clientY;moved=e.button==1?99:0;orbitHold=true} else if(pid===null){pid=e.pointerId;px=e.clientX;py=e.clientY} });
  cv.addEventListener('pointermove',e=>{ if(e.pointerType=='mouse'&&!e.buttons&&e.pointerId===oid) up(e); else if(e.pointerId===sid){const d=clamp((e.clientX-sx)/W,-1,1);touch.steer=-Math.sign(d)*Math.abs(d)**1.35;knob.style.transform=`translateX(${d*44}px)`}
    else if(pid!==null&&(e.pointerId===pid||e.pointerId===oid)){ const a=Math.hypot(ox-px,oy-py),mx=(ox+px)/2,my=(oy+py)/2; if(e.pointerId===pid){px=e.clientX;py=e.clientY}else{ox=e.clientX;oy=e.clientY} const b=Math.hypot(ox-px,oy-py); moved=99; if(camMode==4) seatDrag((ox+px)/2-mx,(oy+py)/2-my,(b-a)/2); else if(a>20&&b>20)zoom(a/b) }
    else if(e.pointerId===oid&&e.pointerType=='mouse'&&e.buttons&4){ const dx=e.clientX-ox,dy=e.clientY-oy; ox=e.clientX;oy=e.clientY;moved=99; if(camMode==4) seatDrag(dx,dy); else zoom(Math.exp(-(Math.abs(dx)>Math.abs(dy)?dx:-dy)*.005)) } // middle button: right or up brings the camera closer, left or down moves it away
    else if(e.pointerId===oid){moved+=Math.abs(e.clientX-ox)+Math.abs(e.clientY-oy);orbitBy((e.clientX-ox)*(camMode==4?.005:.008),(e.clientY-oy)*.004);ox=e.clientX;oy=e.clientY} });
  const up=e=>{if(e.pointerId===sid){sid=null;touch.steer=0;knob.style.transform=''}if(e.pointerId===pid){pid=null;keep()}
    if(e.pointerId===oid){oid=null;orbitHold=false;pid=null; const t=performance.now(); if(moved>6)keep(); else if(t-tapT<350&&viewOpt())viewReset(); tapT=t}};
  for(const t of['pointerup','pointercancel','lostpointercapture']) addEventListener(t,up,true);
  /* The release of a finger can get lost (another window, full screen, a system gesture). A forgotten finger would turn every
     new drag into a pinch, so whatever the browser no longer reports as touching is let go. */
  const live=new Set(),drop=keepId=>{for(const id of[sid,oid,pid]) if(id!==null&&id!==keepId) up({pointerId:id})}; let lastId=null;
  addEventListener('pointerdown',e=>{if(e.pointerType=='touch'){live.add(e.pointerId);lastId=e.pointerId}},true); for(const t of['pointerup','pointercancel']) addEventListener(t,e=>live.delete(e.pointerId),true);
  addEventListener('touchstart',e=>{if(live.size>e.touches.length){live.clear();live.add(lastId);if(pid===lastId){pid=null;oid=lastId;ox=px;oy=py;moved=0;orbitHold=true;drop(lastId)}else drop(lastId)}},{capture:true,passive:true});
  addEventListener('blur',()=>{live.clear();drop()}); document.addEventListener('visibilitychange',()=>{live.clear();drop()});
  cv.addEventListener('mousedown',e=>{if(e.button==1)e.preventDefault()}); // no browser autoscroll
  cv.addEventListener('wheel',e=>{e.preventDefault();if(camMode==4&&e.shiftKey){if(!demo)seatMove(0,-(e.deltaY||e.deltaX)*.0002)}else zoom(Math.exp(e.deltaY*.001));saveOpt()},{passive:false}); addEventListener('contextmenu',e=>e.preventDefault()); }
/* the interface melts away when nobody touches anything for a while; any touch, key or mouse move brings it back.
   While it is away the small buttons do not catch the finger, the wheel and pedals still work */
let idleT=0; const fingers=new Set(), wake=()=>{idleT=0;$('ui').classList.remove('idle')};
for(const t of['pointerdown','pointermove','keydown','wheel','touchstart','focusin']) addEventListener(t,e=>{ if(t=='pointerdown'){ fingers.add(e.pointerId); if(e.pointerType=='touch') $('ui').classList.add('touch') } if(t=='pointermove'&&e.pointerType=='mouse'&&Math.abs(e.movementX)+Math.abs(e.movementY)<2) return; wake() },{capture:true,passive:true});
for(const t of['pointerup','pointercancel']) addEventListener(t,e=>{fingers.delete(e.pointerId);idleT=0},true); addEventListener('blur',()=>fingers.clear());
function idleStep(dt){ if(!$('volBox').hidden&&!volHeld&&(volT-=dt)<=0) volBox(false);
  let held=fingers.size>0||demo||$('menu').classList.contains('on'); for(const k in keys) if(keys[k]) held=true; if(held){ if(idleT) wake(); idleT=0; return } if((idleT+=dt)>4) $('ui').classList.add('idle'); }
let stuck=0,dgO=0,dgT=0;
function dodge(dt,Z=car.p.z){ // autopilot: sidestep boulders standing on the racing line
  if((dgT-=dt)<=0){ dgT=.12; let best=1e9,want=0; const c=Math.floor(Z/CH); for(let i=c;i<=c+1;i++) for(const o of chunks.get(i)?.rocks||[]) if(o.kind>=2){ const dz=o.z-Z; if(dz<2||dz>34||dz>best) continue; const off=o.x-sectI(Math.floor(o.z)).c,gap=o.r+2.3; if(Math.abs(off)<gap+1.2){best=dz;want=off>0?off-gap-1:off+gap+1} } dodge.w=clamp(want,-9,9); }
  return dgO=damp(dgO,dodge.w||0,3,dt); }
function control(dt){
  if(swap.on==1){ const sp=car.v.dot(fw),k=sstep(0,.3,swap.t); input.steer=clamp(-car.w.y*.3,-1,1); input.gas=input.nitro=0; input.brake=sp>2?k:0; input.hand=sp>2?0:1; stuck=0; car.flip=0; return } // title screen: this car gives way to the next one
  if(auto){ parked=false; const sp=Math.hypot(car.v.x,car.v.z),z=car.p.z,L=8+sp*.6,g=at(z+L),tx=g.c+2.5*Math.sin(z/43)*(1-g.sm)+dodge(dt),hd=Math.atan2(fw.x,fw.z),vd=sp>4?Math.atan2(car.v.x,car.v.z):hd,a=wrap(Math.atan2(tx-car.p.x,L)-hd-wrap(vd-hd)*.5);
    const c1=sectI(Math.floor(z+15)).c,c2=sectI(Math.floor(z+35)).c,c3=sectI(Math.floor(z+55)).c,cur=Math.abs(c1-2*c2+c3)/400, goal=clamp(Math.sqrt(4.6/(cur+.006)),10,g.sm>.6?25:21)-Math.min(6,Math.abs(car.p.x-at(z).c)*.5);
    input.steer=clamp(a*3.4-car.w.y*.15,-1,1); input.gas=clamp((goal-sp)*.35+.25,0,1); input.brake=sp>goal+4?.5:0; input.hand=0; input.nitro=0;
    stuck=sp<1.5?stuck+dt:0; if(stuck>3){reset(z+4);snap=true;stuck=0} }
  else { input.steer=clamp(touch.steer+pad.steer+(keys.l||0)-(keys.r||0),-1,1);input.gas=Math.max(touch.gas,touch.nitro,pad.gas,pad.nitro,keys.u||0,keys.n||0);input.brake=Math.max(touch.brake,pad.brake,keys.d||0);input.hand=Math.max(keys.h||0,touch.hand,pad.hand);input.nitro=touch.nitro||pad.nitro||keys.n||0; if(input.gas||input.brake||input.hand) parked=false; if(parked) input.hand=1;
    stuck=eng.run&&!hooked()&&Math.max(input.gas,input.brake)>.5&&car.v.length()<1.2?stuck+dt:0; if(stuck>2.5){reset(car.p.z+3);snap=true;stuck=0} }
  car.flip=(up.y<.35&&car.v.length()<4)?(car.flip||0)+dt:0; if(car.flip>1.6||!isFinite(car.p.x+car.q.w)||car.p.y<at(car.p.z).b-15){reset(isFinite(car.p.z)?car.p.z:0);snap=true}
}

