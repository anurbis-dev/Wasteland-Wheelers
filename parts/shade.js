/* ================= soft shade map =================
   Casters are flat [x, z, height of the crown, radius, density]; a few hundred are drawn per frame into a back
   buffer, which replaces the visible one when complete. Sun movement and driving therefore cost almost nothing. */
let shJob=null, shBack=new Uint8Array(SHN*SHN*2);
function shBegin(){ const d=cam.getWorldDirection(_a), l=Math.hypot(d.x,d.z)||1, H=SHN/2, x=Math.round((cam.position.x+d.x/l*34)/SHC)-H, z=Math.round((cam.position.z+d.z/l*34)/SHC)-H, L=[];
  for(const[k,c]of chunks) if(c.grp.userData.cast&&(k+1)*CH>z*SHC-16&&k*CH<(z+SHN)*SHC+16) L.push(c.grp.userData.cast);
  const h=Math.hypot(sunV.x,sunV.z)||1e-4, t=h/sunV.y; shBack.fill(0);
  for(const[k,c]of chunks) if(c.grp.userData.sink&&(k+1)*CH>z*SHC-8&&k*CH<(z+SHN)*SHC+8) for(let q=c.grp.userData.sink,i=0;i<q.length;i+=8) shSink(q,i,x,z);
  loadShade(L,x,z); shJob={x,z,L,i:0,j:0,dx:-sunV.x/h,dz:-sunV.z/h,t,e:Math.min(1+.42*t,2.8)}; }
/* Ground covered by something that stands in it: full just inside the outline, then it fades out over SKF metres. The distance is measured in space
   to the ground as it slopes there (a plane), not on the map seen from above, so on a hillside the stain does not stretch downhill. */
const SKF=2.6;
function shSink(q,k,x,z){ const X=q[k],Z=q[k+1],a=q[k+2],b=q[k+3],h=q[k+4],up=q[k+5],gx=q[k+6],gz=q[k+7],i0=Math.max(0,Math.ceil((X-a-SKF)/SHC-x)),i1=Math.min(SHN-1,(X+a+SKF)/SHC-x),j0=Math.max(0,Math.ceil((Z-b-SKF)/SHC-z)),j1=Math.min(SHN-1,(Z+b+SKF)/SHC-z);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){ const u=(i+x)*SHC-X,w=(j+z)*SHC-Z,y=gx*u+gz*w-up,e=Math.sqrt((u/a)**2+(w/b)**2+(y/h)**2),d=e>1?(1-1/e)*Math.sqrt(u*u+w*w+y*y):0,v=e<1?255:(1-d/SKF)*255,o=(j*SHN+i)*2+1; if(v>shBack[o]) shBack[o]=v; } }
function shBlob(J,x,z,h,r,k){ const {dx,dz,e}=J, o=Math.min(J.t*h,17), cx=(x+dx*o)/SHC-J.x, cz=(z+dz*o)/SHC-J.z, R=r/SHC, m=R*e, i0=Math.max(0,Math.ceil(cx-m)),i1=Math.min(SHN-1,cx+m),j0=Math.max(0,Math.ceil(cz-m)),j1=Math.min(SHN-1,cz+m), q=1/(R*R),qe=q/(e*e),K=k*(1.15-.15*e);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){ const u=i-cx,v=j-cz,a=u*dx+v*dz,b=u*dz-v*dx,d=1-a*a*qe-b*b*q; if(d>0){const o=(j*SHN+i)*2,s=shBack[o];shBack[o]=s+(255-s)*K*Math.min(1,d*1.7)} } }
function shadeStep(n=260){ if(!shJob) shBegin(); const J=shJob;
  while(n-->0){ const A=J.L[J.i]; if(!A) break; if(J.j>=A.length){J.i++;J.j=0;continue} const j=J.j; J.j+=5; shBlob(J,A[j],A[j+1],A[j+2],A[j+3],A[j+4]); }
  if(!J.L[J.i]){ const d=shT.image.data; shT.image.data=shBack; shBack=d; shT.needsUpdate=true; U.uShO.value.set((J.x-.5)*SHC,(J.z-.5)*SHC,1/(SHN*SHC)); shJob=null; } }
function shadeAll(){ shJob=null; shadeStep(1e6); }
