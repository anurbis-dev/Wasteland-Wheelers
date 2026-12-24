/* ================= soft shade map =================
   Casters are flat [x, z, height of the crown, radius, density]; a few hundred are drawn per frame into a back
   buffer, which replaces the visible one when complete. Sun movement and driving therefore cost almost nothing. */
let shJob=null, shBack=new Uint8Array(SHN*SHN*2);
function shBegin(){ const d=cam.getWorldDirection(_a), l=Math.hypot(d.x,d.z)||1, H=SHN/2, x=Math.round((cam.position.x+d.x/l*34)/SHC)-H, z=Math.round((cam.position.z+d.z/l*34)/SHC)-H, L=[];
  for(const[k,c]of chunks) if(c.grp.userData.cast&&(k+1)*CH>z*SHC-16&&k*CH<(z+SHN)*SHC+16) L.push(c.grp.userData.cast);
  const h=Math.hypot(sunV.x,sunV.z)||1e-4, t=h/sunV.y; shBack.fill(0);
  for(const[k,c]of chunks) if(c.grp.userData.sink&&(k+1)*CH>z*SHC-8&&k*CH<(z+SHN)*SHC+8) for(let q=c.grp.userData.sink,i=0;i<q.length;i+=4) shSink(q[i]/SHC-x,q[i+1]/SHC-z,q[i+2]/SHC,q[i+3]/SHC);
  shJob={x,z,L,i:0,j:0,dx:-sunV.x/h,dz:-sunV.z/h,t,e:Math.min(1+.42*t,2.8)}; }
// ground covered by something that stands in it: full inside the outline, gone .7 m outside
function shSink(cx,cz,a,b){ const F=.7/SHC,I=.3/SHC,m=(a+b)/2,i0=Math.max(0,Math.ceil(cx-a-F)),i1=Math.min(SHN-1,cx+a+F),j0=Math.max(0,Math.ceil(cz-b-F)),j1=Math.min(SHN-1,cz+b+F);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){ const v=(m+F-Math.hypot((i-cx)*m/a,(j-cz)*m/b))/(F+I)*255,o=(j*SHN+i)*2+1; if(v>shBack[o]) shBack[o]=Math.min(255,v); } }
function shBlob(J,x,z,h,r,k){ const {dx,dz,e}=J, o=Math.min(J.t*h,17), cx=(x+dx*o)/SHC-J.x, cz=(z+dz*o)/SHC-J.z, R=r/SHC, m=R*e, i0=Math.max(0,Math.ceil(cx-m)),i1=Math.min(SHN-1,cx+m),j0=Math.max(0,Math.ceil(cz-m)),j1=Math.min(SHN-1,cz+m), q=1/(R*R),qe=q/(e*e),K=k*(1.15-.15*e);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){ const u=i-cx,v=j-cz,a=u*dx+v*dz,b=u*dz-v*dx,d=1-a*a*qe-b*b*q; if(d>0){const o=(j*SHN+i)*2,s=shBack[o];shBack[o]=s+(255-s)*K*Math.min(1,d*1.7)} } }
function shadeStep(n=260){ if(!shJob) shBegin(); const J=shJob;
  while(n-->0){ const A=J.L[J.i]; if(!A) break; if(J.j>=A.length){J.i++;J.j=0;continue} const j=J.j; J.j+=5; shBlob(J,A[j],A[j+1],A[j+2],A[j+3],A[j+4]); }
  if(!J.L[J.i]){ const d=shT.image.data; shT.image.data=shBack; shBack=d; shT.needsUpdate=true; U.uShO.value.set((J.x-.5)*SHC,(J.z-.5)*SHC,1/(SHN*SHC)); shJob=null; } }
function shadeAll(){ shJob=null; shadeStep(1e6); }
