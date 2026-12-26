import * as THREE from 'three';
const $=i=>document.getElementById(i), V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, sstep=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
const hot=window.claude?.hot;

function start(saved){
/* ================= noise ================= */
const SEED=saved.seed??(Math.random()*1e6|0);
const h2=(x,y)=>{let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(SEED,1274126177);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const n2=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  return(lerp(lerp(h2(i,j),h2(i+1,j),u),lerp(h2(i,j+1),h2(i+1,j+1),u),v))*2-1};
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* player settings, kept between visits when storage is available */
const TRICKS=false; // trick announcements are switched off for now; true brings back the plates, the points and the switch in the settings
const OPT={vol:1,mus:.6,sfx:.8,amb:.7,day:.35,fs:matchMedia('(pointer:coarse)').matches,tricks:true,zone:true,gauge:true,invX:false,invY:false,winch:false,lens:!matchMedia('(prefers-reduced-motion:reduce)').matches,car:0,chase:{o:0,p:0,d:1},cab:{o:0,p:0,f:0,h:0}};
try{Object.assign(OPT,JSON.parse(localStorage.getItem('buggy.settings')||'{}'))}catch{}
// time of day: 0 stands still, .5 is the original pace, squared so the slow end is easy to set
let dayRate=0; const dayPace=()=>{dayRate=(OPT.day*2)**2}; dayPace();
// graphics tab: percentages of the tuned look (100 = as designed) and light tints
const GV={}, GDEF={exp:100,sun:100,moon:100,amb:100,env:100,gi:100,ao:100,sh:100,shR:100,fog:100,head:100,beam:100,tail:100,fl:100,flW:100,dust:100,wind:100,ray:100,dirt:100,rut:100,vig:100,sunC:'#ffffff',moonC:'#ffffff',ambC:'#ffffff',giC:'#ffffff',fogC:'#ffffff'};
/* A look is {all:{key:value}, z:{zone:{key:value}}}. The page carries one in its #bake block; the player's own edits live in
   OPT.gfx until they are saved into the page. GV is the mix of the zones the car is in, so looks blend at zone borders. */
const lookOf=o=>({all:{...(o?.all||{})},z:Object.fromEntries(Object.entries(o?.z||{}).map(([k,v])=>[k,{...v}]))});
const BAKE=(()=>{try{return lookOf(JSON.parse($('bake').textContent))}catch{return lookOf()}})();
if(OPT.gfx&&!OPT.gfx.all) OPT.gfx=Object.keys(OPT.gfx).length?{all:OPT.gfx,z:{}}:null;
let LOOK=lookOf(OPT.gfx||BAKE); const NZ=7, ZV=Array.from({length:NZ},()=>({})), zW=new Float64Array(NZ); zW[0]=1;
const lookVal=(k,z)=>(z>=0?LOOK.z[z]?.[k]:undefined)??LOOK.all[k]??GDEF[k];
function gfxMix(){ for(const k in GDEF){ if(k.endsWith('C')){const c=(GV[k]||(GV[k]=new THREE.Color())).setRGB(0,0,0);for(let z=0;z<NZ;z++)if(zW[z]>0){const q=ZV[z][k];c.r+=q.r*zW[z];c.g+=q.g*zW[z];c.b+=q.b*zW[z]}} else{let v=0;for(let z=0;z<NZ;z++)v+=ZV[z][k]*zW[z];GV[k]=v} } }
const gfxRead=()=>{for(let z=0;z<NZ;z++)for(const k in GDEF){const v=lookVal(k,z);ZV[z][k]=k.endsWith('C')?(ZV[z][k]||new THREE.Color()).set(v):v/100} gfxMix()}; gfxRead();
const saveOpt=()=>{try{localStorage.setItem('buggy.settings',JSON.stringify(OPT))}catch{}};

