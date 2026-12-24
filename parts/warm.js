/* ================= warm-up behind the loader =================
   The badge is animated by the compositor, but it shares the GPU with the game: one frame that builds every shader and uploads every
   buffer would freeze it. So the first picture is prepared in small portions: one shader, or about a megabyte of buffers, at a time.
   The next portion starts only when the GPU is done with the last one. Nothing else is drawn until the loader is covered. */
const nextFrame=()=>new Promise(requestAnimationFrame);
async function gpuIdle(){ const gl=R.getContext(),s=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0); gl.flush(); for(let i=0;i<120;i++){ await nextFrame(); if(!s||gl.getSyncParameter(s,gl.SYNC_STATUS)==gl.SIGNALED) break } gl.deleteSync(s); }
const drawable=o=>o.isMesh||o.isPoints||o.isLine||o.isSprite;
async function warmUp(){
  for(let i=0;i<SPECS.length;i++){ bodyOf(i); await nextFrame() }
  shadeAll(); const b=vis.cab,h=b.full(); await nextFrame();
  ps.slow=true; try{ tick(1/60); for(let i=0;i<400&&ps.list;i++){ await gpuIdle(); leafShadows(0) } ps.fade=1 } finally{ ps.slow=false }
  for(const k in U){ const t=U[k].value; if(t?.isTexture&&!t.isDepthTexture&&!t.isRenderTargetTexture&&!t.isFramebufferTexture){ R.initTexture(t); await gpuIdle() } }
  // what the first frames draw, plus the cabin with its mirrors
  const was=h.visible,L=[]; h.visible=true; scene.traverseVisible(o=>{ if(drawable(o)) L.push(o) }); h.visible=was;
  const I=R.info.programs, build=async o=>{ const n=I.length,M=R.compile(o,cam,scene); if(I.length==n) return; for(let i=0;i<600;i++){ await nextFrame(); if([...M].every(m=>R.properties.get(m).currentProgram.isReady())) break } };
  for(const o of L) await build(o);
  for(let k=0;k<b.mir.length;k++){ const q=b.mir[k].q,m=q.material; q.material=mirL[k]; const w=build(q); q.material=m; await w }
  // draw them once into a few pixels; layers pick the objects of one portion and leave the lights as they are
  const seen=new Set(), size=o=>{ let n=0; const add=a=>{ a=a?.isInterleavedBufferAttribute?a.data:a; if(a?.array&&!seen.has(a)){ seen.add(a); n+=a.array.byteLength } }, g=o.geometry; if(g){ for(const k in g.attributes) add(g.attributes[k]); add(g.index) } add(o.instanceMatrix);add(o.instanceColor); return n };
  for(let i=0;i<L.length;){ const P=[]; let bytes=0,fresh=false;
    while(i<L.length&&bytes<1e6&&!fresh){ const o=L[i++]; P.push(o); bytes+=size(o); for(const m of[o.material].flat()) if(!seen.has(m)){ seen.add(m); fresh=true } }
    warmDraw(P,h); await gpuIdle(); }
  cabWarm(); await gpuIdle(); mirrorStep(); seeStep(); R.render(scene,cam); await gpuIdle(); }
function warmDraw(P,h){ const S=new Set(P),K=[],was=h.visible; scene.traverse(o=>{ if(drawable(o)){ K.push([o,o.layers.mask,o.frustumCulled]); if(S.has(o)) o.frustumCulled=false; else o.layers.mask=0 } }); h.visible=true;
  R.setViewport(0,0,8,8);R.setScissor(0,0,8,8);R.setScissorTest(true);
  try{ R.render(scene,cam) } finally{ R.setScissorTest(false);size0(); h.visible=was; for(const[o,m,f]of K){ o.layers.mask=m;o.frustumCulled=f } } }
