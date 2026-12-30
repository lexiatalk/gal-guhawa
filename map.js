// the map: drawn once from the ground itself, small in the corner, large on M, with the way to go marked on it
import {height,wd,rhw,RIV,PATH1,PATH3,CAVE,EDGE,BX,BA,BB,POOL,MOUTH,THIEVES,CAMP} from './world.js';
const S=66, N=S*2, K=8, SIZE=N*K, cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export function makeMap(w,o){
  const X=x=>(S-x)*K, Z=z=>(S-z)*K, mk=(a,b)=>{const c=document.createElement('canvas'); c.width=a; c.height=b||a; return c;}, line=(g,P,f)=>{g.beginPath(); P.forEach((p,i)=>i?g.lineTo(X(p[0]),Z(p[1])):g.moveTo(X(p[0]),Z(p[1]))); f&&f();};
  // ---------- the sheet: tinted heights, hill shade, contour lines, then paths, water, trees
  let base=null, dark=null;
  function paint(){
    const M=S*8, t=mk(M), h=t.getContext('2d'), im=h.createImageData(M,M), D=im.data; const row=new Float32Array((M+1)*(M+1)); for(let j=0;j<=M;j++) for(let i=0;i<=M;i++) row[j*(M+1)+i]=height(S-i/4,S-j/4);
    for(let j=0;j<M;j++) for(let i=0;i<M;i++){const k=j*(M+1)+i, y=row[k], a=row[k+1]-y, b=row[k+M+1]-y, x=S-i/4,z=S-j/4, R=Math.hypot(x,z), sh=1+cl((a*.9+b*.7)*1.5,-.30,.34), q=Math.floor(y/.45), ct=(Math.floor(row[k+1]/.45)!==q||Math.floor(row[k+M+1]/.45)!==q)?1:0, n=Math.sin(i*.31+Math.sin(j*.17)*2)*Math.sin(j*.27+1)*.04; let r=62,g=79,u=54; if(x>o.cliffX(z,1)){r=104;g=103;u=94;} const f=cl((R-EDGE)/7), v=sh*(1+n)*(1-.55*f); r*=v; g*=v; u*=v; if(ct){r=r*.80+4; g=g*.80+6; u=u*.80+4;} const p=(j*M+i)*4; D[p]=r; D[p+1]=g; D[p+2]=u; D[p+3]=255;}
    h.putImageData(im,0,0); base=mk(SIZE); const g=base.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(t,0,0,SIZE,SIZE); g.lineJoin=g.lineCap='round';
    for(const c of w.col){if(c.low||c.tent||c.r<.24||wd(c.x,c.z)<0||Math.hypot(c.x,c.z)>EDGE+1.5) continue; const r=(c.r>.5?1.9:1.35)*K; g.fillStyle='rgba(28,46,25,.42)'; g.beginPath(); g.arc(X(c.x)+3,Z(c.z)+4,r,0,7); g.fill(); g.fillStyle='rgba(52,84,42,.62)'; g.beginPath(); g.arc(X(c.x),Z(c.z),r,0,7); g.fill(); g.fillStyle='rgba(96,132,72,.35)'; g.beginPath(); g.arc(X(c.x)-r*.25,Z(c.z)-r*.28,r*.5,0,7); g.fill();}
    const seg=(wx,st)=>{for(let i=1;i<RIV.length;i++){g.lineWidth=(rhw(RIV[i][2])*2+wx)*K; g.strokeStyle=st; g.beginPath(); g.moveTo(X(RIV[i-1][0]),Z(RIV[i-1][1])); g.lineTo(X(RIV[i][0]),Z(RIV[i][1])); g.stroke();}}; const pool=(wx,st)=>{g.fillStyle=st; g.beginPath(); g.arc(X(POOL[0]),Z(POOL[1]),(4.7+wx/2)*K,0,7); g.fill();};
    seg(1.1,'#2c3a2c'); pool(1.1,'#2c3a2c'); seg(.2,'#7fb4bd'); pool(.2,'#7fb4bd'); seg(-.7,'#3f7f92'); pool(-.7,'#3f7f92'); seg(-3.4,'#34708a'); pool(-3.4,'#34708a');
    for(const [lw,st] of [[2.3,'rgba(44,34,20,.55)'],[1.45,'#cdb88a']]){g.lineWidth=lw*K; g.strokeStyle=st; line(g,PATH1,()=>g.stroke()); line(g,PATH3,()=>g.stroke());}
    g.lineWidth=1.9*K; g.lineCap='butt'; g.strokeStyle='#4b3620'; line(g,[[BX,BA],[BX,BB]],()=>g.stroke()); g.lineWidth=1.5*K; g.strokeStyle='#b98f57'; g.setLineDash([3,1.5]); line(g,[[BX,BA],[BX,BB]],()=>g.stroke()); g.setLineDash([]); g.lineCap='round';
    // the cave, seen only from inside
    dark=mk(SIZE); const d=dark.getContext('2d'); d.fillStyle='#15130f'; d.fillRect(0,0,SIZE,SIZE); d.lineJoin=d.lineCap='round'; for(const [e,st] of [[.7,'#3a342b'],[-.25,'#8a7a60']]){d.strokeStyle=st; for(let i=1;i<CAVE.length;i++){d.lineWidth=Math.max(1,o.hw(i/(CAVE.length-1)*o.len)*2+e)*K; d.beginPath(); d.moveTo(X(CAVE[i-1][0]),Z(CAVE[i-1][1])); d.lineTo(X(CAVE[i][0]),Z(CAVE[i][1])); d.stroke();}}
  }
  // ---------- finding the way: over paths where there are some, round trees, across the river only on the bridge
  const cost=new Float32Array(N*N), gs=new Float32Array(N*N), fr=new Int32Array(N*N), hp=new Int32Array(N*N*4), hk=new Float32Array(N*N*4); let east=null; const ci=x=>cl(Math.floor(x+S),0,N-1), id=(x,z)=>ci(z)*N+ci(x);
  function costs(open){if(east===open) return; east=open; for(let j=0;j<N;j++) for(let i=0;i<N;i++){const x=i-S+.5,z=j-S+.5; let c=1.35; if(Math.hypot(x,z)>EDGE+(Math.hypot(x-THIEVES[0],z-THIEVES[1])<12?14:0)||(!open&&x>16.4&&z<14&&z>-44)||x>o.cliffX(z,1)-.9) c=0; const br=Math.abs(x-BX)<.8&&z>BA-.6&&z<BB+.6; if(br) c=.8; else if(wd(x,z)<.7) c=0; cost[j*N+i]=c;}
    for(const p of w.col){if(p.r<.18) continue; const R=p.r+.45, a=Math.ceil(R); for(let j=-a;j<=a;j++) for(let i=-a;i<=a;i++){const x=Math.floor(p.x)+i+.5,z=Math.floor(p.z)+j+.5; if(Math.hypot(x-p.x,z-p.z)<R&&Math.abs(x)<S&&Math.abs(z)<S&&!(Math.abs(x-BX)<.8&&z>BA-1.6&&z<BB+1.6)) cost[id(x,z)]=0;}}
    for(const L of [PATH1,PATH3]) for(const p of L){const k=id(p[0],p[1]); if(cost[k]) cost[k]=.62;} }
  const free=(k)=>{if(cost[k]) return k; for(let r=1;r<7;r++) for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++){const q=k+j*N+i; if(q>=0&&q<N*N&&cost[q]) return q;} return k;};
  function find(x0,z0,x1,z1,open){
    costs(open); const a=free(id(x0,z0)), b=free(id(x1,z1)), bi=b%N,bj=(b/N)|0; gs.fill(1e9); fr.fill(-1); let n=0; const push=(k,f)=>{let i=n++; while(i>0){const p=(i-1)>>1; if(hk[p]<=f) break; hk[i]=hk[p]; hp[i]=hp[p]; i=p;} hk[i]=f; hp[i]=k;}, pop=()=>{const r=hp[0]; n--; if(n>0){const f=hk[n],k=hp[n]; let i=0; for(;;){let c=i*2+1; if(c>=n) break; if(c+1<n&&hk[c+1]<hk[c]) c++; if(hk[c]>=f) break; hk[i]=hk[c]; hp[i]=hp[c]; i=c;} hk[i]=f; hp[i]=k;} return r;};
    gs[a]=0; push(a,0); let it=0; while(n>0&&it++<60000&&n<hp.length-9){const k=pop(); if(k===b) break; const i=k%N,j=(k/N)|0, g=gs[k]; for(let q=0;q<8;q++){const di=[1,-1,0,0,1,1,-1,-1][q],dj=[0,0,1,-1,1,-1,1,-1][q], x=i+di,y=j+dj; if(x<0||y<0||x>=N||y>=N) continue; const m=y*N+x; if(!cost[m]||(di&&dj&&(!cost[j*N+x]||!cost[y*N+i]))) continue; const v=g+cost[m]*(di&&dj?1.414:1); if(v<gs[m]-1e-4){gs[m]=v; fr[m]=k; push(m,v+.60*Math.hypot(x-bi,y-bj));}}}
    if(fr[b]<0&&a!==b) return [[x0,z0],[x1,z1]]; let P=[]; for(let k=b;k>=0;k=fr[k]) P.push([k%N-S+.5,((k/N)|0)-S+.5]); P.reverse(); P[0]=[x0,z0]; P[P.length-1]=[x1,z1];
    for(let r=0;r<3;r++) P=P.map((p,i)=>i&&i<P.length-1?[(P[i-1][0]+2*p[0]+P[i+1][0])/4,(P[i-1][1]+2*p[1]+P[i+1][1])/4]:p); return P;
  }
  let R=[], goal=null, wait=0, len=0;
  const inCave=(x0,z0,g)=>{const near=(x,z)=>{let b=1e9,k=0; CAVE.forEach((p,i)=>{const d=(p[0]-x)**2+(p[1]-z)**2; if(d<b){b=d; k=i;}}); return k;}; const a=near(x0,z0), b=near(g[0],g[1]), P=[[x0,z0]]; for(let i=a;i!==b;i+=b>a?1:-1) P.push(CAVE[i]); P.push([g[0],g[1]]); return P;};
  // the first point of the way is himself; what he has passed falls away, so the way that is left only gets shorter
  function route(dt,me,g,open,cave){wait-=dt; if(!g){R=[]; goal=null; len=0; return;} const moved=R.length<2||Math.min(...R.slice(1,15).map(p=>Math.hypot(p[0]-me.x,p[1]-me.z)))>2.6; if(!goal||Math.hypot(goal[0]-g[0],goal[1]-g[1])>.6||(moved&&wait<0)||wait<-2.5){goal=[g[0],g[1]]; wait=.5; R=cave?inCave(me.x,me.z,g):find(me.x,me.z,g[0],g[1],open);} else if(R.length){let b=1e9,k=1; const n=Math.min(R.length,16), D=p=>Math.hypot(p[0]-me.x,p[1]-me.z); for(let i=1;i<n;i++){const d=D(R[i]); if(d<b){b=d; k=i;}} if(k>1) R.splice(1,k-1); if(R.length>2&&D(R[2])<=Math.hypot(R[2][0]-R[1][0],R[2][1]-R[1][1])+.05) R.splice(1,1); R[0]=[me.x,me.z];} len=0; for(let i=1;i<R.length;i++) len+=Math.hypot(R[i][0]-R[i-1][0],R[i][1]-R[i-1][1]);}
  const ahead=d=>{let l=0; for(let i=1;i<R.length;i++){const q=Math.hypot(R[i][0]-R[i-1][0],R[i][1]-R[i-1][1]); if(l+q>=d){const t=(d-l)/q; return [R[i-1][0]+(R[i][0]-R[i-1][0])*t,R[i-1][1]+(R[i][1]-R[i-1][1])*t];} l+=q;} return R[R.length-1];};
  // ---------- drawing
  function marks(g,s,v){ // everything that moves, in sheet coordinates; s = sheet pixels per screen pixel
    if(R.length>1){g.lineJoin=g.lineCap='round'; for(const [lw,st] of [[7.5,'rgba(20,12,2,.75)'],[4.6,'#f7b13c']]){g.lineWidth=lw*s; g.strokeStyle=st; line(g,R,()=>g.stroke());}}
    for(const e of v.dots){g.fillStyle=e[2]; g.strokeStyle='rgba(8,10,6,.8)'; g.lineWidth=1.4*s; g.beginPath(); g.arc(X(e[0]),Z(e[1]),(e[3]||3)*s,0,7); g.fill(); g.stroke();}
    for(const e of v.men){const x=X(e[0]),y=Z(e[1]); if(e[3]>0){g.save(); g.translate(x,y); g.rotate(-e[2]); const q=g.createRadialGradient(0,0,0,0,0,e[3]*K); q.addColorStop(0,'rgba(232,90,60,.55)'); q.addColorStop(1,'rgba(232,90,60,0)'); g.fillStyle=q; g.beginPath(); g.moveTo(0,0); g.arc(0,0,e[3]*K,-Math.PI/2-.62,-Math.PI/2+.62); g.fill(); g.restore();} g.fillStyle=e[4]||'#e0452f'; g.strokeStyle='#150705'; g.lineWidth=1.6*s; g.beginPath(); g.arc(x,y,4.4*s,0,7); g.fill(); g.stroke();}
    if(v.fire){const x=X(CAMP[0]),y=Z(CAMP[1]); g.fillStyle='#ff9b34'; g.strokeStyle='#2a1204'; g.lineWidth=1.5*s; g.beginPath(); g.moveTo(x,y-8*s); g.bezierCurveTo(x+7*s,y-1*s,x+5*s,y+6*s,x,y+6*s); g.bezierCurveTo(x-5*s,y+6*s,x-7*s,y-1*s,x,y-8*s); g.fill(); g.stroke();}
  }
  const flag=(g,x,y,s)=>{g.fillStyle='#f7b13c'; g.strokeStyle='#1c1103'; g.lineWidth=2*s; g.beginPath(); g.arc(x,y,6.2*s,0,7); g.fill(); g.stroke(); g.fillStyle='#1c1103'; g.beginPath(); g.arc(x,y,2.2*s,0,7); g.fill();}, arrow=(g,x,y,a,s)=>{g.save(); g.translate(x,y); g.rotate(a); g.fillStyle='#fdf6e4'; g.strokeStyle='#0d110a'; g.lineWidth=1.8*s; g.lineJoin='round'; g.beginPath(); g.moveTo(0,-9*s); g.lineTo(6.6*s,7.4*s); g.lineTo(0,3.6*s); g.lineTo(-6.6*s,7.4*s); g.closePath(); g.fill(); g.stroke(); g.restore();};
  let mw=0,mh=0,zoom=3.1;
  function mini(c,v,dt){ // turned so that ahead is up, he sits a little below the middle
    if(!base) paint(); const r=Math.min(devicePixelRatio||1,2), bw=c.clientWidth,bh=c.clientHeight; if(!bw) return; if(mw!==bw||mh!==bh){mw=bw; mh=bh; c.width=bw*r; c.height=bh*r;} const g=c.getContext('2d'), cx=bw/2, cy=bh*.60; zoom+=(((v.cave?5.2:3.3)-.95*cl(v.spd/6))-zoom)*Math.min(1,dt*2); const s=K/zoom;
    g.setTransform(r,0,0,r,0,0); g.fillStyle=v.cave?'#15130f':'#28331f'; g.fillRect(0,0,bw,bh); g.save(); g.translate(cx,cy); g.rotate(v.view); g.scale(1/s,1/s); g.translate(-X(v.x),-Z(v.z)); g.drawImage(v.cave?dark:base,0,0); marks(g,s,v); g.restore();
    const to=(x,z)=>{const dx=(v.x-x)*zoom,dy=(v.z-z)*zoom,c1=Math.cos(v.view),s1=Math.sin(v.view); return [dx*c1-dy*s1,dx*s1+dy*c1];}, pin=(p,m)=>{let [x,y]=p; const L=cx-m,T=cy-m,B=bh-cy-m, k=Math.max(Math.abs(x)/L,y<0?-y/T:y/B,1); return [cx+x/k,cy+y/k];};
    if(goal){const [x,y]=pin(to(...goal),9); flag(g,x,y,1);} {const [x,y]=pin(to(v.x,v.z+500),10); g.font='700 11px system-ui,"Noto Sans Sinhala",sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.lineWidth=3; g.strokeStyle='rgba(8,10,6,.85)'; g.strokeText('උ',x,y); g.fillStyle='#fdf6e4'; g.fillText('උ',x,y);} arrow(g,cx,cy,v.view-v.h,1);
  }
  function big(c,v,names){
    if(!base) paint(); const r=Math.min(devicePixelRatio||1,2), bw=c.clientWidth,bh=c.clientHeight; c.width=bw*r; c.height=bh*r; const g=c.getContext('2d'); g.setTransform(r,0,0,r,0,0); g.fillStyle='#1b2316'; g.fillRect(0,0,bw,bh); const z=Math.max(Math.min(bw,bh)/(N-6),bh>bw?bw/86:0), s=K/z; let ox=bw/2-X(0)/s, oy=bh/2-Z(0)/s; const wpx=SIZE/s; if(wpx>bw) ox=cl(bw/2-X(v.x)/s,bw-wpx,0); if(wpx>bh) oy=cl(bh/2-Z(v.z)/s,bh-wpx,0);
    g.save(); g.translate(ox,oy); g.scale(1/s,1/s); g.drawImage(v.cave?dark:base,0,0); marks(g,s,v); g.restore(); const P=(x,q)=>[X(x)/s+ox,Z(q)/s+oy]; if(goal){const [x,y]=P(...goal); flag(g,x,y,1.35);}
    g.textAlign='center'; g.textBaseline='alphabetic'; g.font='600 14px "Noto Sans Sinhala",system-ui,sans-serif'; g.lineJoin='round'; for(const [x,q,n] of names){const [a,b]=P(x,q); g.lineWidth=4; g.strokeStyle='rgba(10,14,8,.88)'; g.strokeText(n,a,b-14); g.fillStyle='#f6efdc'; g.fillText(n,a,b-14);} {const [a,b]=P(v.x,v.z); arrow(g,a,b,-v.h,1.5);}
  }
  return {mini,big,route,ahead,get R(){return R;},get len(){return len;},find,paint,get base(){return base;}};
}
