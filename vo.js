// Real voices. One recording per chapter; every line is cut out of it by its place and length.
// The mouth of whoever speaks follows the letters of the line; the forest answers softly, the cave rings, stone muffles.
export class Voices{
  constructor(snd,get,D){Object.assign(this,{s:snd,get,D,J:null,P:{},v:1,H:new Map(),k:0,last:{}});}
  async index(){if(!this.J) this.J=await (await this.get(this.D+'vo/vo.json')).json(); return this.J;}
  has(id){return !!(this.J&&this.J.L[id]);}
  ready(id){const l=this.J&&this.J.L[id]; return !!(l&&this.P[l.p]&&this.P[l.p].b);}
  dur(id){return this.J&&this.J.L[id]?this.J.L[id].d:0;}
  // a chapter's recording: fetched and decoded once, let go when it is no longer needed
  need(...ps){for(const p of ps) if(!this.P[p]){const q=this.P[p]={b:null,off:0}; q.w=(async()=>{try{await this.index(); const r=await this.get(this.D+'vo/'+p+'.mp3'); if(!r.ok) throw Error(p+' '+r.status); const O=self.OfflineAudioContext||self.webkitOfflineAudioContext, c=new O(1,1,24000), b=await c.decodeAudioData(await r.arrayBuffer()), x=b.getChannelData(0); let m=0,j=0; for(let i=0;i<.3*b.sampleRate;i++){const a=Math.abs(x[i]); if(a>m){m=a; j=i;}} q.off=m>.05?j/b.sampleRate-this.J.mark:0; q.b=b;}catch(e){this.err=String(e&&e.message||e); delete this.P[p];}})();} return Promise.all(ps.map(p=>this.P[p]&&this.P[p].w));}
  keep(...ps){for(const p in this.P) if(!ps.includes(p)&&this.P[p].b) delete this.P[p]; return this.need(...ps);}
  // ways to the ear: dry, an answer from the trees, the ring of the cave
  graph(){const c=this.s.c; if(!c) return null; if(this.g) return this.g; const out=c.createGain(), lim=c.createDynamicsCompressor(); lim.threshold.value=-9; lim.ratio.value=4; lim.attack.value=.004; lim.release.value=.16; out.connect(lim); lim.connect(c.destination);
    const ir=(d,f,q,pre,n=0)=>{const l=Math.ceil(d*c.sampleRate), b=c.createBuffer(2,l,c.sampleRate); for(let h=0;h<2;h++){const x=b.getChannelData(h); let y=0; for(let i=0;i<l;i++){const t=i/c.sampleRate; if(t<pre) continue; const u=(t-pre)/d, a=f*(1-.75*u); y+=a*((Math.random()*2-1)*Math.pow(1-u,q)*Math.exp(-3.2*u)-y); x[i]=y;} for(let i=0;i<n;i++){const j=Math.floor((pre+.018+Math.random()*.16)*c.sampleRate); if(j<l) x[j]+=(Math.random()<.5?-1:1)*.55*(1-i/n);}} return b;};
    const send=(b,g)=>{const v=c.createConvolver(), i=c.createGain(); v.buffer=b; i.gain.value=g; i.connect(v); v.connect(out); return i;}; this.g={out,lim,wood:send(ir(.75,.42,2.2,.045,5),.10),cave:send(ir(2.3,.30,1.3,.016,9),0)}; out.gain.value=this.v*this.s.v; return this.g;}
  vol(v){this.v=v; if(this.g) this.g.out.gain.setTargetAtTime(v*this.s.v,this.s.c.currentTime,.05);}
  // how much of the cave is round the listener
  room(k){if(!this.g||Math.abs(k-this.k)<.01) return; this.k=k; const t=this.s.c.currentTime; this.g.cave.gain.setTargetAtTime(.55*k,t,.25); this.g.wood.gain.setTargetAtTime(.10*(1-k),t,.25);}
  now(){const c=this.s.c; return c&&c.state==='running'?c.currentTime:null;}
  /* who: k hero, n Nethmi, b boss, g0..g2 thieves, s storyteller. o: v loudness, at ()=>[x,y,z] a place in the world, muf 0..1 behind stone, rate, wait */
  play(id,who,t,o={}){const l=this.J&&this.J.L[id]; if(!l) return null; const p=this.P[l.p]; if(!p||!p.b){this.need(l.p); return null;} this.stop(who,.05); const r=o.rate||1, h={id,who,l,r,d:l.d/r,t0:t+(o.wait||0),a0:null,o,e:[0,0,0,0]}, c=this.s.c, g=this.graph();
    if(g&&c.state==='running'){const at=c.currentTime+(o.wait||0)+.005, s=c.createBufferSource(), v=c.createGain(), f=c.createBiquadFilter(), w=c.createStereoPanner?c.createStereoPanner():null; s.buffer=p.b; s.playbackRate.value=r; f.type='lowpass'; f.frequency.value=12000; v.gain.value=0; s.connect(f); f.connect(v); if(w){v.connect(w); w.connect(g.out);} else v.connect(g.out); v.connect(g.wood); v.connect(g.cave); s.start(at,Math.max(0,l.a+p.off),l.d); s.onended=()=>{try{v.disconnect(); w&&w.disconnect();}catch(e){}}; Object.assign(h,{s,v,f,w,a0:at}); this.place(h,true);}
    this.H.set(who,h); this.last[id]=t; return h;}
  stop(who,f=.09){const h=this.H.get(who); if(!h) return; if(h.s){try{const c=this.s.c, t=c.currentTime; h.v.gain.cancelScheduledValues(t); h.v.gain.setTargetAtTime(0,t,f/3); h.s.stop(t+f*1.6);}catch(e){}} this.H.delete(who);}
  hush(){for(const k of [...this.H.keys()]) this.stop(k,.15);}
  time(h,t){const n=this.now(); return h.a0!=null&&n!=null?n-h.a0:t-h.t0;}
  busy(who,t){const h=this.H.get(who); return !!h&&this.time(h,t)<h.d;}
  // loudness and side: ear turns a place in the world into one as the camera sees it
  place(h,first){const c=this.s.c, o=h.o; let v=o.v??1, p=0, muf=o.muf||0; if(o.at&&this.ear){const q=this.ear(o.at()), d=Math.hypot(q.x,q.y,q.z); v*=1/(1+Math.pow(d/(o.near||3.2),1.7)); p=d>.05?Math.max(-1,Math.min(1,q.x/d))*.75*Math.min(1,d/1.5):0; muf=Math.max(muf,Math.min(.55,d/34)); if(!(v+p+muf<9)) v=p=muf=0;} const t=c.currentTime, k=first?.004:.06; h.v.gain.setTargetAtTime(v,t,k); h.f.frequency.setTargetAtTime(12000*Math.pow(.052,muf),t,k); if(h.w) h.w.pan.setTargetAtTime(p,t,k);}
  update(t,ear){this.ear=ear; for(const [k,h] of this.H){if(this.time(h,t)>h.d+.12){this.H.delete(k); continue;} if(h.s&&h.o.at) this.place(h);} }
  // the mouth at this moment: open, round, wide, pressed. Cries, breath and laughter have no letters: the mouth follows their swell
  lips(who,t,out){const h=this.H.get(who); out[0]=out[1]=out[2]=out[3]=0; if(!h) return false; const T=this.time(h,t)-(h.a0!=null?Math.min(.3,this.s.c.outputLatency||0):0); if(T<0||T>=h.d) return false; // what the ear hears now left the machine a moment ago
    if(!h.l.z){const u=T/h.d, e=Math.sin(Math.PI*Math.pow(u,.62)), k=h.id[1]; if(k==='l'){out[0]=(.30+.30*Math.abs(Math.sin(T*11)))*Math.min(1,(h.d-T)*3); out[2]=.55*Math.min(1,(h.d-T)*3);} else{const q=k==='b'?.24:k==='w'||k==='r'?.32:k==='g'&&who==='b'?.16:.66; out[0]=q*e; if(q>.5) out[2]=.35*e;} return true;}
    const z=h.l.z, q=T*h.r*this.J.fps, n=z.length/4, i=Math.min(n-1,Math.floor(q)), f=Math.min(1,q-i), j=Math.min(n-1,i+1), x=c=>{const v=c.charCodeAt(0); return (v>57?v-87:v-48)/15;}; for(let k=0;k<4;k++) out[k]=x(z[i*4+k])*(1-f)+x(z[j*4+k])*f; return true;}
}
