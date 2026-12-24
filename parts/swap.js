/* ================= changing the car on the title screen =================
   The old car fades out where it drives, the new one is dropped into its place from a small height and fades in; the camera never cuts.
   While it is half transparent the frame is drawn twice, with the car and without it, and the two pictures are mixed:
   so the car fades as one picture, together with its shadow, lamps and their light, and nothing shows through its panels. */
const swap={to:-1,a:1,up:0};
const fadeT={value:null}, fadeA={value:1}, fadeS=new THREE.Scene(), fadeC=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
{ const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{t:fadeT,a:fadeA},transparent:true,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;uniform float a;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(t,u).rgb,a);}'})); q.frustumCulled=false; fadeS.add(q); }
const swapTo=i=>{ swap.to=(i+SPECS.length)%SPECS.length; if(swap.to==carId&&swap.a>=1) swap.to=-1 }, shownCar=()=>swap.to<0?carId:swap.to;
function swapNow(){ setCar(swap.to); swap.to=-1; OPT.car=carId; saveOpt(); showCar(); }
function swapEnd(){ if(swap.to>=0) swapNow(); swap.a=1; swap.up=0; } // the game starts: no half measures
const under=t=>groundAt(car.p.x+car.v.x*t,car.p.z+car.v.z*t);
function swapStep(dt){ if(swap.to>=0||swap.a<1||swap.up) shotT=Math.max(shotT,1.5); // no change of view meanwhile
  if(swap.to>=0){ if((swap.a-=dt/.7)<=0){ swap.a=0; swapNow(); let y=-1e9; for(const w of car.wheels){ loc(_a,w.x,0,w.z); y=Math.max(y,groundAt(_a.x,_a.z)) } y+=COMY; swap.up=1.1; car.p.y=y+swap.up; car.v.y=(under(.47)-under(0))/.47; // falls relative to the slope, so it lands at once on any ground
    car.w.set(0,0,0); } }
  else if(swap.a<1) swap.a=Math.min(1,swap.a+dt/.42); }
// the camera looks at the place where the car will land, not at the falling car
function camStep(dt){ if(!swap.up) return camera(dt); const y=car.p.y,v=car.v.y; swap.up=car.air>0?Math.min(swap.up,Math.max(0,y-COMY-under(0))):damp(swap.up,0,8,dt); if(swap.up<.01) swap.up=0; car.p.y-=swap.up; if(swap.up) car.v.y=0; camera(dt); car.p.y=y; car.v.y=v; }
function draw(){ if(swap.a>=1){ if(fadeT.value){fadeT.value.dispose();fadeT.value=null} R.render(scene,cam); return }
  const c=R.domElement; let t=fadeT.value; if(!t||t.image.width!=c.width||t.image.height!=c.height){ t?.dispose(); t=fadeT.value=new THREE.FramebufferTexture(c.width,c.height) }
  if(swap.a>0){ R.render(scene,cam); R.copyFramebufferToTexture(t) }
  const L=[carG,flM,motes],was=L.map(o=>o.visible),hi=U.uHi.value,tk=U.uTk.value,k=U.uKs.value,kx=k.x,ky=k.y; L.forEach(o=>o.visible=false); U.uHi.value=U.uTk.value=0; k.x=k.y=-99; R.render(scene,cam); L.forEach((o,i)=>o.visible=was[i]); U.uHi.value=hi;U.uTk.value=tk;k.x=kx;k.y=ky;
  if(swap.a>0){ fadeA.value=swap.a*swap.a*(3-2*swap.a); R.autoClear=false; R.render(fadeS,fadeC); R.autoClear=true } }

