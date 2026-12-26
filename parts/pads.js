/* ================= gamepads, wheels and flight sticks =================
   Every device is brought to one set of controls (PF), so the game knows only "a", "rt", "lx" and so on. The layout comes from
   1) the browser, when it reports the "standard" mapping; 2) the table of wheels below; 3) the SDL_GameControllerDB table by vendor and product;
   4) the commonest layout of the platform. The table numbers only the axes a device has. Browsers on Windows and Mac give an axis the number of its
   HID usage instead (X Y Z Rx Ry Rz ...), with gaps, and the hat as axis 9; on Linux there are no gaps and the hat is the last two axes. */
const PADDB=/*PADS*/{}, PF='a b x y lb rb lt rt back start l3 r3 up down left right lx ly rx ry'.split(' '), STDPAD='0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,a0,a1,a2,a3';
const OSP=/Android|iPhone|iPad/.test(navigator.userAgent)?'':/Win/.test(navigator.platform)?'win':/Mac/.test(navigator.platform)?'mac':/Linux/.test(navigator.platform)?'linux':'';
/* wheels: [layout, usages of its axes, ids]. Pedal layouts as in the Oversteer project, the ids as in SDL; which end of a pedal is "released" is learned from the first reading */
const G29='0,2,1,3,5,4,a3,a2,8,9,,,h1,h4,h8,h2,a0', TM='5,4,3,2,0,1,a1,a2,,,,,h1,h4,h8,h2,a0', TML=OSP=='linux'?'5,4,3,2,0,1,a3,a2,,,,,h1,h4,h8,h2,a0':TM, Z4=[0,1,2,5], WHEELS=[
 [G29,Z4,'046dc24f 046dc260 046dc266 046dc267 046dc299 046dc29b'],
 ['0,1,2,3,5,4,a2,a1,7,6,,,h1,h4,h8,h2,a0',Z4,'046dc261 046dc262 046dc26d 046dc26e 046dc294 046dc295 046dc298 046dc29a 046dca03 044fb66a'],
 ['0,2,1,3,5,4,a2,a1,8,9,,,h1,h4,h8,h2,a0',[0,3,4,5],'046dc268 046dc269 046dc272'],
 [TM,[0,1,5,6],'044fb677 044fb67f 044fb696'],
 [TML,OSP=='linux'?Z4:[0,1,5,6],'044fb65d 044fb65e 044fb664 044fb669 044fb66d 044fb66e 044fb66f 044fb691 044fb692 044fb689'],
 [G29,Z4,'00791864 11ff0511 044fb655 04830522 0483a355 0583a132 0583a133 0583a202 0583b002 0583b005 0583b008 0583b009 0583b018 0eb70001 0eb70004 0eb70005 0eb70006 0eb70007 0eb70011 0eb70020 0eb70197 0eb7038e 0eb70e03 1209ffb0 16d00d5a 16d00d5f 16d00d60 16d00d61 2433f300 2433f301 2433f303 2433f306 34160301 34160302 346e0000 346e0002 346e0004 346e0005 346e0006 36e6400f']];
const STICKS='044f0402 044fb10a 046dc215 05836258 0583688f 05837070 0583a019 0583a131 0583a209 0583b010 0583b012 0583b013 07382221 07382237 10f57084 231d0126 231d0127 231d0200 33444391 33448390', THROTTLES='044f0404 0738a221 10f57085 33440196';
function padId(id){ const m=id.match(/Vendor: ?([0-9a-f]{1,4}) Product: ?([0-9a-f]{1,4})/i)||id.match(/^([0-9a-f]{1,4})-([0-9a-f]{1,4})-/i); return m?(m[1].padStart(4,'0')+m[2].padStart(4,'0')).toLowerCase():'' }
const hasId=(s,id)=>{ for(let i=0;i<s.length;i+=8) if(s.startsWith(id,i)) return true; return false };
const padTop=(l,ax)=>l.split(',').reduce((n,t)=>{const m=t.match(ax?/a(\d+)/:/^(\d+)$/);return m?Math.max(n,+m[1]+1):n},0);
function padSetup(g,os=OSP){ const id=padId(g.id),name=g.id.replace(/\s*\((?:[^()]*(?:Vendor:|STANDARD GAMEPAD))[^()]*\)\s*$/i,'').replace(/^[0-9a-f]{1,4}-[0-9a-f]{1,4}-/i,'').trim(), std=g.mapping=='standard', w=id&&WHEELS.find(w=>w[2].split(' ').includes(id));
  if(id&&THROTTLES.includes(id)) return {off:true};
  let row; if(!std&&id&&os) for(const o of[os,'win','mac','linux']) if(row??=PADDB[o].find(([l,s])=>hasId(s,id)&&padTop(l)<=g.buttons.length&&padTop(l,1)<=g.axes.length)) break; // a device missing for this platform is usually wired the same on another
  const kind=w||!row&&/wheel|racing/i.test(name)?'wheel':id&&STICKS.includes(id)||!std&&!row&&/joystick|flight|hotas|stick/i.test(name)&&g.axes.length!=4?'stick':'pad';
  let lay=std?STDPAD:w?w[0]:kind=='wheel'?G29:kind=='stick'?'0,1,2,3,4,5,,,6,7,,,h1,h4,h8,h2,a0,a1':row?row[0]:PADDB[os=='mac'?'win':os]?.at(-1)[0]||STDPAD;
  const v=id.slice(0,4), brand=v=='054c'||/dualshock|dualsense|playstation/i.test(name)?'ps':v=='057e'||/nintendo|joy-con|switch/i.test(name)?'nin':'xb';
  return {key:g.id+g.mapping,id,name:name||'Геймпад',kind,brand,std,src:std?'browser':w?'wheels':row?'table':'guess',lay,map:Object.fromEntries(lay.split(',').map((t,i)=>[PF[i],t])),n:padTop(lay,1),use:!std&&kind=='wheel'?w?.[1]||Z4:null,gaps:!std&&(os=='win'||os=='mac'),seen:new Set([0,1]),rest:{},s:{},was:null} }
// the place of the table's axis n in the browser's list
function padAxis(d,g,n){ if(!d.gaps||g.axes.length<=d.n) return n; if(d.use) return d.use[n]??n; const L=[...d.seen].sort((a,b)=>a-b); return (L.length>=d.n?L:d.n==4||d.n==3&&g.axes.length<9?[0,1,2,5]:[0,1,2,3,4,5,6,7,8])[n]??n }
function padRead(d,g){ const A=g.axes,s=d.s, HX=A.length-2;
  for(let i=0;i<A.length;i++) if(A[i]){ if(i!=9||!d.gaps) d.seen.add(i); d.rest[i]??=A[i] }
  let hat=0; if(d.gaps){ const v=A[9],k=(v+1)*3.5,r=Math.round(k); if(A.length>9&&Math.abs(v)<1.01&&Math.abs(k-r)<.15) hat=[1,3,2,6,4,12,8,9][r] } // eight directions clockwise from the top; anything else is released
  else if(HX>=d.n) hat=(A[HX+1]<-.5?1:0)|(A[HX]>.5?2:0)|(A[HX+1]>.5?4:0)|(A[HX]<-.5?8:0);
  for(const k of PF){ const t=d.map[k]; if(!t){s[k]=0;continue} if(t[0]=='h'){s[k]=hat&+t.slice(1)?1:0;continue}
    const m=t.match(/^([+-]?)a(\d+)(~?)$/); if(!m){const b=g.buttons[t];s[k]=b?Math.max(b.value,b.pressed?1:0):0;continue}
    const i=padAxis(d,g,+m[2]); let v=clamp(A[i]||0,-1,1); if(m[3]) v=-v;
    if(k=='lx'||k=='ly'||k=='rx'||k=='ry') s[k]=m[1]=='-'?-v:v; else if(m[1]) s[k]=Math.max(0,m[1]=='-'?-v:v);
    else if(k=='lt'||k=='rt') s[k]=!(i in d.rest)?0:d.kind=='wheel'&&d.rest[i]>.3?(1-v)/2:(v+1)/2; // an axis that has not reported yet reads 0, which is not half a pedal
    else s[k]=v>.5?1:0 }
  return s }
const pads=new Map(), pad={steer:0,gas:0,brake:0,hand:0,nitro:0,reel:0}; let padCur=null,padEat=new Set(),padLook=false,padTilt=false,padHold=0,padRep=0,padDir='',padNo=false,padMsgT=0;
const dead=(v,z)=>Math.abs(v)<z?0:Math.sign(v)*(Math.abs(v)-z)/(1-z);
const KEYN={xb:{a:'A',b:'B',x:'X',y:'Y',lb:'LB',rb:'RB',lt:'LT',rt:'RT',back:'View',start:'Menu'},ps:{a:'✕',b:'○',x:'□',y:'△',lb:'L1',rb:'R1',lt:'L2',rt:'R2',back:'Share',start:'Options'},nin:{a:'B',b:'A',x:'Y',y:'X',lb:'L',rb:'R',lt:'ZL',rt:'ZR',back:'−',start:'+'}}, KINDN={pad:'Геймпад',wheel:'Руль',stick:'Джойстик'};
function padSay(t){ const e=$('padMsg'); e.textContent=t; e.classList.add('on'); clearTimeout(padMsgT); padMsgT=setTimeout(()=>e.classList.remove('on'),3200) }
function padInfo(){ const d=padCur,e=$('padKeys'); $('padName').textContent=padNo?'Эта страница не получает доступа к геймпаду. Откройте игру на GitHub Pages.':d?KINDN[d.kind]+': '+d.name:'Подключите геймпад, руль или джойстик и нажмите на нём любую кнопку. Раскладка подберётся сама.';
  const K=KEYN[d?.brand||'xb'], num=k=>d.src=='browser'||d.kind=='pad'?K[k]:/^\d+$/.test(d.map[k])?'кнопка '+(+d.map[k]+1):'', or=(...L)=>[...new Set(L.filter(k=>d.map[k]).map(num).filter(Boolean))].join(' или ');
  e.replaceChildren(...(!d?[]:[['Газ',d.kind=='wheel'?'педаль газа':d.kind=='stick'?'от себя или '+or('a'):or('rt','a')],['Тормоз, задний ход',d.kind=='wheel'?'педаль тормоза':d.kind=='stick'?'на себя':d.map.lt?or('lt'):or('x')],['Ручник',or('b','lb')],['Нитро',or('rb')],['Зацепить и отцепить трос',!xBrake(d)?or('x'):''],['Мотать лебёдку',d.map.right&&d.lay.includes('a0')?'удерживать крестовину вправо':''],['Камера',or('y')],['Осмотреться',d.map.rx?'правый стик':''],['Вернуть на трассу',or('back')],['Автопилот',d.map.up?'крестовина вверх':''],['Двигатель',d.map.l3?'удерживать нажатым левый стик':''],['Сбросить камеру',d.map.r3?'нажать правый стик':''],['Громкость',d.map.down?'крестовина вниз':''],['Меню',or('start')]]).filter(r=>r[1]).map(r=>{const w=document.createElement('div');r.forEach((t,i)=>{const n=document.createElement(i?'dd':'dt');n.textContent=t;w.append(n)});return w})) }
const padSlide=(a,dx)=>{ dx>0?a.stepUp():a.stepDown(); for(const t of['input','change'])a.dispatchEvent(new Event(t,{bubbles:true})); };
/* The small volume panel: the cross pressed down opens it, then the cross or the right stick picks and moves a slider while the car drives on; the camera waits. A stick already tilted has to come back to the middle first (padTilt). */
function padOpen(){ if(!au?.on)setSound(true); volBox(true); padTilt=true; $('q-vol').focus() }
function padVol(k){ wake(); volKeep(); padEat.add(k); const L=[...$('volBox').querySelectorAll('input')],i=L.indexOf(document.activeElement); if(k=='b') return volBox(false); const[dx,dy]=PDIR[k]; if(i<0) L[0].focus(); else if(dx) padSlide(L[i],dx); else L[clamp(i+dy,0,L.length-1)].focus() }
function padMenu(k){ const sh=$('sheet'),a=document.activeElement; if(k=='b'||k=='start') return menu(false);
  if(k=='lb'||k=='rb'){ const n=TABS[(TABS.findIndex(t=>$('t-'+t).tabIndex==0)+(k=='rb'?1:3))%4]; tab(n);$('t-'+n).focus({preventScroll:true});return }
  if(k=='a'){ if(sh.contains(a)) a.click(); return } if(!(k in PDIR)) return;
  const [dx,dy]=PDIR[k]; if(dx&&sh.contains(a)){ if(a.type=='range') return padSlide(a,dx);
    if(a.tagName=='SELECT'){ const i=clamp(a.selectedIndex+dx,0,a.length-1); if(i!=a.selectedIndex){a.selectedIndex=i;a.dispatchEvent(new Event('change',{bubbles:true}))} return } }
  const r=(sh.contains(a)?a:$('t-car')).getBoundingClientRect(); let best=null,bs=1e9; // the nearest control in that direction
  for(const e of sh.querySelectorAll('button:not(:disabled),input:not([type=file]):not(:disabled),select')){ const q=e.getBoundingClientRect(); if(e==a||!q.width) continue; const al=dx?(q.left+q.right-r.left-r.right)/2*dx:(q.top+q.bottom-r.top-r.bottom)/2*dy; if(al<6) continue;
    const ac=dx?Math.max(0,q.top-r.bottom,r.top-q.bottom):Math.max(0,q.left-r.right,r.left-q.right), c=al+ac*3+Math.abs(dx?q.top-r.top:q.left-r.left)*.1; if(c<bs){bs=c;best=e} }
  if(best){best.focus({preventScroll:true});best.scrollIntoView({block:'nearest'})} }
const PDIR={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
function padPress(k){ wake(); const on=$('menu').classList.contains('on'); if(BRAND.busy) return; if(on){padEat.add(k);return padMenu(k)}
  if(!$('volBox').hidden&&(k=='b'||k in PDIR)) return padVol(k);
  if(demo){ padEat.add(k); if(k=='a') $('go').click(); else if(k=='start') menu(true); else if(k=='left'||k=='lb') swapTo(shownCar()+2); else if(k=='right'||k=='rb') swapTo(shownCar()+1); else if(k=='y') nextCam(); else if(k=='down') padOpen(); return }
  if(k=='start') menu(true); else if(k=='y') nextCam(); else if(k=='back') $('bRst').click(); else if(k=='up') setAuto(!auto); else if(k=='down') padOpen(); else if(k=='r3') viewReset(); else if(k=='x'&&!xBrake(padCur)) action(); }
const xBrake=d=>!d.map.lt&&d.kind!='stick'; // X is the action (the winch), it brakes only where nothing else can
function padStep(dt){
  let L=[]; if(!padNo) try{ L=[...navigator.getGamepads?.()||[]].filter(g=>g&&g.connected!==false) }catch{ padNo=true; padInfo() }
  for(const[i,d]of pads) if(!L.some(g=>g.index==i&&g.id+g.mapping==d.key)){ pads.delete(i); if(d==padCur){ padCur=null; padInfo(); padSay('Отключено: '+d.name); if(!demo&&!paused&&$('ui').classList.contains('pad')) menu(true) } }
  let D=null; for(const g of L){ let d=pads.get(g.index); if(!d){ d=padSetup(g); if(d.off) continue; pads.set(g.index,d); padSay(KINDN[d.kind]+': '+d.name); if(!padCur){padCur=d;padInfo()} }
    const s=padRead(d,g), now={}; for(const k of PF.slice(0,16)) now[k]=s[k]>.5;
    const hit=PF.slice(0,16).filter(k=>d.was&&now[k]&&!d.was[k]); d.was=now; if(d!=padCur&&(hit.length||d.kind!='wheel'&&Math.abs(s.lx)>.7)){padCur=d;padEat.clear();padInfo()}
    if(d==padCur) D={d,s,hit}; }
  pad.steer=pad.gas=pad.brake=pad.hand=pad.nitro=pad.reel=0; if(!D){ if(padLook) padLook=orbitHold=false; return }
  const{d,s,hit}=D, ui=$('ui').classList; if(hit.length||d.kind!='wheel'&&Math.hypot(s.lx,s.ly)>.6){ ui.add('pad');ui.remove('touch') }
  for(const k of padEat) if(!d.was[k]) padEat.delete(k);
  for(const k of hit) padPress(k);
  const on=$('menu').classList.contains('on'), vb=!on&&!$('volBox').hidden, fx=vb?s.rx:s.lx, fy=vb?s.ry:s.ly; if(Math.hypot(s.rx,s.ry)<.3) padTilt=false;
  const flick=(vb?!padTilt:d.kind!='wheel')&&Math.max(Math.abs(fx),Math.abs(fy))>.6?Math.abs(fx)>Math.abs(fy)?fx<0?'left':'right':fy<0?'up':'down':'';
  if(on||demo||vb){ const w=Object.keys(PDIR).find(k=>d.was[k])||flick; if(w!=padDir){ if(w&&w==flick&&!d.was[w]&&(on||vb||w=='left'||w=='right')) on?padMenu(w):padPress(w); padDir=w;padRep=.45 } else if((on||vb)&&w&&(padRep-=dt)<=0){padRep=.09;on?padMenu(w):padVol(w)} if(on||demo){ if(padLook) padLook=orbitHold=false; return } } else padDir='';
  if(!s.l3||padEat.has('l3')) padHold=0; else if((padHold+=dt)>.5){ padEat.add('l3'); engine(!eng.on) } // held, because a stick is easily pressed by accident in a hard turn
  const v=k=>padEat.has(k)?0:s[k], push=k=>{const x=v(k);return x<.06?0:x};
  pad.steer=d.kind=='wheel'?clamp(-dead(s.lx,.008)*2.4,-1,1):-Math.sign(s.lx)*Math.abs(dead(s.lx,.13))**1.35; if(!d.lay.includes('a0')) pad.steer=clamp(v('left')-v('right'),-1,1); // the cross is for menus and actions, it steers only a device that has no stick
  pad.gas=Math.max(push('rt'),v('a')>.5?1:0); pad.brake=Math.max(push('lt'),xBrake(d)&&v('x')>.5?1:0); pad.hand=v('b')>.5||v('lb')>.5?1:0; pad.nitro=v('rb')>.5?1:0; pad.reel=d.lay.includes('a0')&&v('right')>.5?1:0;
  if(d.kind=='stick'){ const y=dead(s.ly,.13); pad.gas=Math.max(pad.gas,-y);pad.brake=Math.max(pad.brake,y) }
  if(auto&&(Math.abs(pad.steer)>.25||pad.gas>.2||pad.brake>.2||pad.hand||pad.nitro)) setAuto(false);
  const rx=dead(s.rx,.16),ry=dead(s.ry,.16); if(!vb&&(rx||ry)){ padLook=orbitHold=true; orbitBy(rx*2.8*dt,ry*1.5*dt) } else if(padLook) padLook=orbitHold=false; }
for(const t of['pointerdown','keydown']) addEventListener(t,()=>{ if(t=='pointerdown')$('ui').classList.remove('pad'); if(au?.on&&au.A.state=='suspended')au.A.resume() },{capture:true,passive:true}); // a gamepad button does not unlock the sound, the first touch or key does
padInfo();

