{
const $=i=>document.getElementById(i),$$=q=>[...document.querySelectorAll(q)];
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};

// ---- motion switch, shared with the train version ----
let pref;try{pref=localStorage.motion}catch{}
const move=pref?pref=='on':!matchMedia('(prefers-reduced-motion:reduce)').matches;
$('calm').textContent=move?'Turn motion off':'Turn motion on';
$('calm').onclick=()=>{try{localStorage.motion=move?'off':'on';location.reload()}catch{}};
if(!move)$('hint').remove();else if(matchMedia('(hover:none)').matches)$('hint').textContent='Tap anywhere to scatter the dots';

// ---- menu steps aside while reading down the page ----
let was=0;addEventListener('scroll',()=>{const y=scrollY;if(Math.abs(y-was)>4){document.querySelector('nav').classList.toggle('up',y>was&&y>200);was=y}},{passive:true});

// ---- shapes: each makes N points as x, y, z, highlight ----
const N=innerWidth<700?20000:52000,TAU=Math.PI*2;
let seed=7;
const R=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const Q=(a,b)=>a+(b-a)*R(),pick=n=>Math.floor(R()*n);
const make=f=>{const o=new Float32Array(N*4);seed=7;for(let i=0;i<N;i++){const p=f(i/N);o.set([p[0],p[1],p[2],p[3]||0],i*4)}return o};
const byWeight=w=>{let v=R()*w.reduce((a,b)=>a+b),i=0;while(i<w.length-1&&v>w[i])v-=w[i++];return i};
const ball=(c,r)=>{const z=Q(-1,1),t=R()*TAU,k=Math.sqrt(1-z*z);return[c[0]+r*k*Math.cos(t),c[1]+r*z,c[2]+r*k*Math.sin(t)]};
const seg=(a,b,r)=>{const t=R();return a.map((v,i)=>mix(v,b[i],t)+Q(-r,r))};
// surface of a box, with extra dots along the edges so it reads as solid
const box=(c,w,h,d)=>{const f=byWeight([h*d,w*d,w*h]),s=R()<.5?-.5:.5,edge=v=>R()<.3?(v<0?-.5:.5):v,x=edge(Q(-.5,.5)),y=Q(-.5,.5),p=[[s,x,y],[x,s,y],[x,y,s]][f];return[c[0]+p[0]*w,c[1]+p[1]*h,c[2]+p[2]*d]};

const shapes={
noise:()=>make(()=>[Q(-2.4,2.4),Q(-1.3,1.3),Q(-.9,.6)]),
doc(){
 const rows=[];seed=3;
 for(let i=0;i<17;i++){if(i%5==4)continue;const y=.7-i*.088;
  if(i%5==3){rows.push([-.52,-.3,y,1],[-.24,.3,y,0]);continue}
  for(let x=-.52;x<.44&&!(i%5==2&&x>.05);){const w=Q(.07,.24);rows.push([x,Math.min(x+w,.54),y,0]);x+=w+.035}}
 const w=rows.map(r=>r[1]-r[0]);
 return make(u=>{
  if(u<.17){const t=Q(-1,1),k=[[t*.66,.88],[t*.66,-.88],[.66,t*.88],[-.66,t*.88]][pick(4)];return[k[0]+Q(-.006,.006),k[1]+Q(-.006,.006),.2]}
  if(u<.34){const n=1+pick(2),t=Q(-1,1),k=[[t*.66,.88],[.66,t*.88],[t*.66,Q(-.88,.88)]][pick(3)];return[k[0]+n*.13,k[1]+n*.07,.2-n*.26]}
  const r=rows[byWeight(w)];return[Q(r[0],r[1]),r[2]+Q(-.019,.019),.2,r[3]]})},
agent(){
 const tools=[...Array(11)].map((_,i)=>{const y=1-2*(i+.5)/11,k=Math.sqrt(1-y*y),t=i*2.39996;return[k*Math.cos(t),y,k*Math.sin(t)]});
 return make(u=>{if(u<.27)return ball([0,0,0],.36);const i=pick(11),c=tools[i],h=i==3?1:0;
  return u<.44?[...seg(c.map(v=>v*.36),c.map(v=>v*.86),.006),h]:[...box(c,.25,.25,.25),h]})},
evals(){
 const bars=[];for(let i=0;i<11;i++){const x=(i-5)*.19;bars.push([x,1.05*Math.exp(-(((i-4)/2)**2)),-.24,0],[x,1.45*Math.exp(-(((i-7)/1.55)**2)),.16,1])}
 const w=bars.map(b=>.03+b[1]);
 return make(u=>{if(u<.08)return[Q(-1.15,1.15),-.72,Q(-.5,.42)];const b=bars[byWeight(w)],h=.02+b[1];return[...box([b[0],-.7+h/2,b[2]],.145,h,.2),b[3]]})},
graph(){
 seed=11;const n=[...Array(52)].map(()=>ball([0,0,0],Q(.35,1.02))),near=n.map((p,i)=>n.map((q,j)=>[Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]),j]).sort((a,b)=>a[0]-b[0]).slice(1,5).map(x=>x[1]));
 const path=[0];while(path.length<8){const nx=near[path[path.length-1]].find(j=>!path.includes(j));if(nx==null)break;path.push(nx)}
 return make(u=>{
  if(u<.5){const i=pick(n.length),h=path.includes(i);return[...ball(n[i],h?.075:.028+(i%5)*.01),h?1:0]}
  if(u<.6){const i=pick(path.length-1);return[...seg(n[path[i]],n[path[i+1]],.009),1]}
  const i=pick(n.length);return seg(n[i],n[near[i][pick(3)]],.004)})},
tangle:()=>make(()=>{const t=R()*TAU,q=ball([0,0,0],.035);return[.92*Math.sin(3*t+.4)*Math.cos(t*2)+.12*Math.sin(11*t)+q[0],.86*Math.cos(5*t)*Math.cos(t+.7)+q[1],.7*Math.sin(7*t)+q[2]]}),
neat:()=>make(()=>{const i=pick(7),j=pick(3),t=R()*TAU;return[Q(-1,1),(i-3)*.23+.045*Math.sin(t),(j-1)*.36+.045*Math.cos(t),i==3&&j==2?1:0]}),
lattice:()=>make(u=>{const g=[pick(5)-2,pick(5)-2,pick(5)-2],c=g.map(v=>v*.42);if(u<.6)return[...ball(c,.055),(g[0]+g[1]+g[2]+6)%6==0?1:0];c[pick(3)]=Q(-.84,.84);return c.map(v=>v+Q(-.003,.003))}),
sea:()=>make(()=>[Q(-3.4,3.4),0,Q(-2.6,1.5),R()<.012?1:0]),
name(){ // sampled from real text, so it always matches the typeface
 const as=innerWidth/innerHeight,L=['Samarth','Mathur'],fs=330,c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});
 c.width=1700;c.height=700;x.font=`800 ${fs}px Archivo,Arial,sans-serif`;
 const w=Math.max(...L.map(t=>x.measureText(t).width)),h=fs*.86+(L.length-1)*fs*.88;L.forEach((t,i)=>x.fillText(t,10,fs*.86+i*fs*.88));
 const d=x.getImageData(0,0,c.width,c.height).data,on=[];for(let i=0;i<c.width*c.height;i++)if(d[i*4+3]>128)on.push(i);
 const side=as*(1-2*Math.max(.05,20/innerWidth)),k=Math.min(2*side/w,1.22/h);
 return make(u=>{if(u>.994)return[Q(-as,as),Q(-.3,1),Q(-.6,.3)];const i=on[Math.floor(Math.min(.9999,u/.994+R()*4e-5)*on.length)];return[(i%c.width+R()-10)*k-side,(h/2-Math.floor(i/c.width)-R())*k,Q(-.02,.02)]})}
};
const steps=[.5,.8,1.1,1.4]; // career staircase, one step lit per job
for(let n=0;n<4;n++)shapes['s'+n]=()=>make(()=>{const i=byWeight(steps.map(h=>h+.3)),h=steps[i];return[...box([(i-1.5)*.48,-.75+h/2,0],.44,h,.5),i==n?1:0]});

// ---- shaders ----
const VS=`#version 300 es
precision highp float;
in vec4 a,b;in vec2 s;
uniform vec4 oa,ob,ra,rb,P;uniform vec3 C;uniform vec2 M;uniform float scan;
out float hot,al;
// oa,ob: x, y, scale, scan on/off.  ra,rb: yaw, pitch, waves, flatness.  P: aspect, dot size, morph, time
vec3 pose(vec3 p,vec4 o,vec4 r){
 p.y+=r.z*(sin(p.x*2.6+P.w*.7)*.09+sin(p.z*3.4-P.w*.55+p.x)*.08);
 float c=cos(r.x),n=sin(r.x);p.xz=mat2(c,n,-n,c)*p.xz;c=cos(r.y);n=sin(r.y);p.yz=mat2(c,n,-n,c)*p.yz;
 return p*o.z+vec3(o.xy,0);}
float lit(float y){return 1.-smoothstep(0.,.03,abs(y-scan));}
void main(){
 vec3 A=pose(a.xyz,oa,ra),B=pose(b.xyz,ob,rb);
 float k=smoothstep(s.x*.5,s.x*.5+.5,P.z);
 vec3 p=mix(A,B,k)+sin(k*3.14159)*min(length(B-A),1.)*.32*vec3(sin(A.y*3.+s.y*6.3),cos(A.x*3.+s.x*6.3),sin(s.y*20.));
 hot=clamp(mix(a.w+oa.w*lit(a.y),b.w+ob.w*lit(b.y),k),0.,1.);
 float z=3.2/(3.2-p.z);vec2 q=p.xy*z,e=q-M;float l=length(e);
 q+=e/max(l,.001)*.13*exp(-l*l*38.)*(.4+s.y);
 e=q-C.xy;l=length(e);float r=(l-C.z*1.5)*3.2;q+=e/max(l,.001)*exp(-r*r-C.z*1.1)*(.25+s.y*.55);
 float fl=mix(ra.w,rb.w,k);al=mix(.2+.8*smoothstep(-.75,.55,p.z),.96,fl);
 gl_Position=vec4(q.x/P.x,q.y,0,1);gl_PointSize=P.y*z*(.7+s.y*.65)*(1.+hot*.25+fl*fl*.55);}`;
const FS=`#version 300 es
precision highp float;
in float hot,al;uniform float E;uniform vec3 I0,I1,H0,H1;out vec4 o;
void main(){float f=al*smoothstep(.5,.34,length(gl_PointCoord-.5));bool u=gl_FragCoord.y>E;o=vec4(mix(u?I0:I1,u?H0:H1,hot),f);}`;

const cv=$('gl'),gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
let U;
if(gl){
 const pr=gl.createProgram();
 for(const[t,src]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,src);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))console.log(gl.getShaderInfoLog(h));gl.attachShader(pr,h)}
 ['a','b','s'].forEach((n,i)=>gl.bindAttribLocation(pr,i,n));gl.linkProgram(pr);
 if(gl.getProgramParameter(pr,gl.LINK_STATUS)){gl.useProgram(pr);U={};for(const n of['oa','ob','ra','rb','P','C','M','scan','E','I0','I1','H0','H1'])U[n]=gl.getUniformLocation(pr,n)}
}
if(!U)cv.remove();else{
document.documentElement.classList.add('gl');
const store={},upload=d=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return b},points=k=>store[k]||(store[k]=upload(shapes[k]()));
seed=99;upload(Float32Array.from({length:N*2},R));gl.vertexAttribPointer(2,2,gl.FLOAT,false,0,0);
for(let i=0;i<3;i++)gl.enableVertexAttribArray(i);
gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);

// ground, dots, highlight for each section colour
const css=getComputedStyle(document.documentElement),col=n=>{const h=css.getPropertyValue(n).trim();return[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255)};
const paper=col('--paper'),ink=col('--ink'),blue=col('--blue'),sun=col('--sun'),white=[1,1,1];
const ground=e=>e.classList.contains('blue')?[blue,white,sun]:e.classList.contains('dark')?[ink,white,sun]:[paper,ink,blue];

const texts=$$('.ch .in,.career article');
let keys=[],secs=[],W,H,D,q=1,as,phone;
const size=()=>{
 if(innerWidth!=W&&store.name){gl.deleteBuffer(store.name);delete store.name}
 W=innerWidth;H=cv.clientHeight;D=Math.min(devicePixelRatio||1,2)*q;as=W/H;phone=W<=820;
 cv.width=Math.round(W*D);cv.height=Math.round(H*D);gl.viewport(0,0,cv.width,cv.height);
 const top=e=>e.getBoundingClientRect().top+scrollY,v=innerHeight;
 keys=[{y:v*.5,k:'name'}];
 for(const e of $$('[data-k]')){const l=e.dataset.k.split(','),t=top(e),h=e.offsetHeight;
  if(l.length>1)keys.push({y:t+h*.3,k:l[0]},{y:t+h*.72,k:l[1]});else keys.push({y:e.id=='contact'?t+h-v*.5:t+h*.5,k:l[0]})}
 secs=$$('header,section').map(e=>({t:top(e),b:top(e)+e.offsetHeight,c:ground(e)}))};

const place=k=>{ // where a shape sits on screen
 if(k=='name')return[0,phone?.2:.2,1,0];if(k=='noise')return[0,0,1,0];if(k=='sea')return[0,-.62,1,0];
 const s=phone?Math.min(W>600?.54:.4,as*.72):Math.min(.68,as*.36);
 return[phone?0:as*.47,phone?.47:-.02,s*(k=='lattice'?.88:k=='evals'?.92:1),k=='doc'?1:0]};
let mx=9,my=9,gx=0,gy=0,tx=0,ty=0,cx=9,cy=9,ct=-99,last=0,clock=0,slow=0;
const turn=k=>{ // how it is angled, with a slow sway
 const g=gx*.35,v=gy*.18,w=Math.sin(clock*.35);
 if(k=='name')return[g*.12,v*.12,0,1];if(k=='noise')return[0,0,0,0];if(k=='sea')return[0,-.2,1,.25];
 if(k=='doc')return[-.42+w*.14+g,.1+v,0,.35];if(k=='evals')return[-.5+w*.16+g,-.3+v,0,.2];
 if(k=='neat')return[-.5+w*.1+g,-.25+v,0,.2];if(k[0]=='s')return[-.55+w*.12+g,-.28+v,0,.2];
 return[clock*.16+.5+g,-.22+v,0,0]};

const draw=()=>{
 const y=scrollY+innerHeight*.5;let i=0;while(i<keys.length-1&&keys[i+1].y<=y)i++;
 const nx=keys[i+1]||keys[i];let a=keys[i].k,b=nx.k,m=nx==keys[i]?0:cl((y-keys[i].y)/(nx.y-keys[i].y));
 if(a!='tangle')m=cl((m-.24)/.52);if(!move)m=Math.round(m);
 const pct=(a=='tangle'?Math.max(1,Math.round(m*100)):b=='tangle'?1:100)+'%';if($('pct').textContent!=pct)$('pct').textContent=pct;
 const intro=move?ss(.15,2.3,clock):1;if(intro<1&&a=='name'&&m==0){a='noise';b='name';m=intro}
 [a,b].forEach((k,n)=>{gl.bindBuffer(gl.ARRAY_BUFFER,points(k));gl.vertexAttribPointer(n,4,gl.FLOAT,false,0,0)});
 gl.uniform4fv(U.oa,place(a));gl.uniform4fv(U.ob,place(b));gl.uniform4fv(U.ra,turn(a));gl.uniform4fv(U.rb,turn(b));
 gl.uniform4f(U.P,as,D*(phone?1.75:cl(W/640,1.9,2.9)),m,clock);gl.uniform3f(U.C,cx,cy,Math.min(9,clock-ct));gl.uniform2f(U.M,mx,my);gl.uniform1f(U.scan,move?.95*Math.cos(clock*.6):9);
 // on phones the text sits below the shape, so fade it before it slides over the dots
 for(const e of texts)e.style.opacity=phone?ss(.2,.38,e.firstElementChild.getBoundingClientRect().top/H).toFixed(2):'';
 // paint the section colours, and swap the dot colour exactly at the edge between them
 const vis=secs.filter(s=>s.b>scrollY&&s.t<scrollY+H),u=vis[0]||secs[0],l=vis[1]||u,e=l==u?-1:Math.round((H-(l.t-scrollY))*D);
 gl.clearColor(...u.c[0],1);gl.clear(gl.COLOR_BUFFER_BIT);
 if(e>0){gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,cv.width,e);gl.clearColor(...l.c[0],1);gl.clear(gl.COLOR_BUFFER_BIT);gl.disable(gl.SCISSOR_TEST)}
 gl.uniform1f(U.E,e);gl.uniform3fv(U.I0,u.c[1]);gl.uniform3fv(U.H0,u.c[2]);gl.uniform3fv(U.I1,l.c[1]);gl.uniform3fv(U.H1,l.c[2]);
 gl.drawArrays(gl.POINTS,0,N)};

const frame=t=>{requestAnimationFrame(frame);const dt=cl((t-last)/1000,0,.05);last=t;clock+=dt;gx=mix(gx,tx,.06);gy=mix(gy,ty,.06);draw();
 slow=mix(slow,dt,.06);if(slow>.024&&q>.6&&clock>3){q*=.85;slow=.012;size()}};
const pos=e=>[(e.clientX/W*2-1)*as,1-e.clientY/H*2];
if(move){
 addEventListener('pointermove',e=>{if(e.pointerType=='touch')return;[mx,my]=pos(e);tx=mx/as;ty=-my});
 document.documentElement.addEventListener('pointerleave',()=>{mx=my=9;tx=ty=0});
 addEventListener('click',e=>{if(e.target.closest('a,button'))return;[cx,cy]=pos(e);ct=clock});
}
const start=()=>{
 const fit=()=>{size();draw()};fit();
 if(move)requestAnimationFrame(t=>{last=t;frame(t)});else addEventListener('scroll',()=>requestAnimationFrame(draw),{passive:true});
 addEventListener('resize',fit);new ResizeObserver(fit).observe(document.querySelector('main'));
 const todo=Object.keys(shapes),warm=()=>{const k=todo.shift();if(k){points(k);setTimeout(warm,30)}};setTimeout(warm,50)};
Promise.race([document.fonts.load('800 100px Archivo'),new Promise(r=>setTimeout(r,2500))]).then(start,start);
}
}
