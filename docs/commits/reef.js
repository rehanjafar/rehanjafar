'use strict';
const account='rehanjafar', DAY=86400000, canvas=document.querySelector('#reef'), ctx=canvas.getContext('2d');
const el=id=>document.getElementById(id), iso=t=>new Date(t).toISOString().slice(0,10);
const fmt=new Intl.DateTimeFormat('en',{weekday:'long',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const systemTheme=matchMedia('(prefers-color-scheme: dark)');
const themes=new Set(['system','light','dark']);
let palette=[];
const initial={yaw:-.40,pitch:.67};
let {yaw,pitch}=initial,range=90,snap=window.REEF_SNAPSHOT, days=[],selected=0,hover=null,faces=[],frame=0,gesture=null,dimensions={w:0,h:0};
function shading(hex,m){
  return '#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*m).toString(16).padStart(2,'0')).join('');
}
function cellColor(n){return palette[n>7?4:n>4?3:n>2?2:n?1:0]}
function setRange(n,keep=false){
 const key=keep?days[selected]?.date:null, end=Date.parse(snap.asOf+'T00:00:00Z');
 days=Array.from({length:n},(_,i)=>{const date=iso(end-(n-i-1)*DAY), repos=snap.days[date]||{}; return {date,repos,n:Object.values(repos).reduce((a,b)=>a+b,0)}});
 range=n; const latest=days.findLastIndex(d=>d.n>0), sought=days.findIndex(d=>d.date===key);
 selected=sought>=0?sought:latest<0?n-1:latest;hover=null;
 el('short').setAttribute('aria-pressed',n===90);el('long').setAttribute('aria-pressed',n===365);
 el('total').textContent=days.reduce((a,d)=>a+d.n,0).toLocaleString('en');
 show();queue();
}
function show(){
 const d=days[selected];
 el('day').textContent=fmt.format(new Date(d.date+'T00:00:00Z')); el('summary').textContent=d.n===1?'1 public commit':d.n+' public commits';
 el('prev').disabled=selected===0;el('next').disabled=selected===days.length-1;
 const list=el('repos');list.replaceChildren();
 for(const [repo,n] of Object.entries(d.repos).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))){
   const li=document.createElement('li'),link=document.createElement('a');
   link.href='https://github.com/'+repo.split('/').map(encodeURIComponent).join('/');link.textContent=repo;li.append(link,' · '+n);list.append(li);
 }
}
function choose(i){if(i>=0&&i<days.length&&i!==selected){selected=i;show();queue()}}
function queue(){if(!frame)frame=requestAnimationFrame(draw)}
function draw(){
 frame=0; const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||!days.length)return;
 const dpr=Math.min(devicePixelRatio||1,2); if(dimensions.w!==w||dimensions.h!==h||canvas.width!==Math.round(w*dpr)){dimensions={w,h};canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const css=getComputedStyle(document.documentElement);const color=k=>css.getPropertyValue(k).trim();
 palette=Array.from({length:5},(_,i)=>color('--c'+i));
 const grid=color('--grid'),highlight=color('--highlight');
 ctx.fillStyle=color('--plot');ctx.fillRect(0,0,w,h);
 const row=7, offset=new Date(days[0].date+'T00:00:00Z').getUTCDay(), cols=Math.ceil((days.length+offset)/row), halfX=cols*.5;
 const co=Math.cos(yaw),si=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 function raw(x,y,z){const u=x*co-y*si,v=x*si+y*co;return [u,v*sp-z*cp,v*cp+z*sp]}
 const heightFor=n=>n?Math.min(5.8,.16+Math.log2(n+1)*.94):.075;
 const boxes=days.map((d,i)=>{
  const k=i+offset,x=Math.floor(k/7)-halfX,y=k%7-3.5,z=heightFor(d.n);
  const pts=[[x,y,0],[x+.78,y,0],[x+.78,y+.78,0],[x,y+.78,0],[x,y,z],[x+.78,y,z],[x+.78,y+.78,z],[x,y+.78,z]].map(v=>raw(...v));
  return {pts,d,i,dep:pts.slice(0,4).reduce((a,p)=>a+p[2],0)/4};
 });
 const geometry=[...boxes.flatMap(b=>b.pts),...[[ -halfX-.5,-4.05],[halfX+.4,4.05],[-halfX-.5,4.05],[halfX+.4,-4.05]].map(([x,y])=>raw(x,y,0))];
 const lo=[Math.min(...geometry.map(p=>p[0])),Math.min(...geometry.map(p=>p[1]))],hi=[Math.max(...geometry.map(p=>p[0])),Math.max(...geometry.map(p=>p[1]))];
 const scale=Math.min((w-(w<600?24:73))/(hi[0]-lo[0]),(h-68)/(hi[1]-lo[1]),w<600?36:47);
 const screen=p=>[w/2+(p[0]-(hi[0]+lo[0])/2)*scale,h/2+(p[1]-(hi[1]+lo[1])/2)*scale];
 const pr=(x,y,z=0)=>screen(raw(x,y,z));
 function poly(p,fill,stroke){ctx.beginPath();ctx.moveTo(...p[0]);for(const m of p.slice(1))ctx.lineTo(...m);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}}
 const base=[[-halfX-.45,-3.95],[halfX+.22,-3.95],[halfX+.22,3.78],[-halfX-.45,3.78]].map(([x,y])=>pr(x,y,-.08));
 poly(base,color('--plate'),grid);
 ctx.lineWidth=.65;ctx.strokeStyle=grid;ctx.beginPath();
 for(let i=1;i<cols;i++){const x=i-halfX-.11;ctx.moveTo(...pr(x,-3.75,-.06));ctx.lineTo(...pr(x,3.60,-.06))}
 ctx.stroke();
 const side1=si>=0?[1,2,6,5]:[0,3,7,4],side2=co>=0?[2,3,7,6]:[0,1,5,4];
 faces=[];
 for(const b of boxes.sort((a,b)=>a.dep-b.dep)){
   const p=b.pts.map(screen),color=cellColor(b.d.n),active=b.i===selected,hot=b.i===hover;
   for(const [side,m] of [[side1,.59],[side2,.76],[ [4,5,6,7],1]]){
     const f=side.map(i=>p[i]);poly(f,m===1?color:shading(color,m),m===1&&(active||hot)?highlight:null);faces.push({f,i:b.i});
   }
 }
 const pos=boxes.find(b=>b.i===(hover??selected));if(pos){
   const p=screen(pos.pts[4].map((v,i)=>(v+pos.pts[6][i])*.5)); const x=Math.min(w-34,Math.max(34,p[0])),y=Math.max(19,p[1]-15);
   ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(x,y);ctx.strokeStyle=highlight;ctx.lineWidth=1;ctx.stroke();
   ctx.fillStyle=highlight;ctx.beginPath();ctx.arc(...p,2.25,0,Math.PI*2);ctx.fill();
   ctx.font='600 11px ui-monospace, monospace';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillText(String(pos.d.n),x,y);
 }
}
function pick(e){
 const b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
 return faces.findLast(({f})=>f.reduce((k,a,i)=>{const q=f[(i+1)%f.length];return ((a[1]>y)!==(q[1]>y)&&x<(q[0]-a[0])*(y-a[1])/(q[1]-a[1])+a[0])?!k:k},false))?.i??null;
}
canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{
 if(gesture?.id===e.pointerId){const x=e.clientX-gesture.x,y=e.clientY-gesture.y;
  if(Math.hypot(x,y)>5){gesture.moved=true; hover=null;yaw=gesture.yaw+x*.009;pitch=Math.max(.28,Math.min(1.36,gesture.pitch+y*.007));queue();}}
 else if(e.pointerType==='mouse'){const i=pick(e);if(i!==hover){hover=i;queue()}}
});
canvas.addEventListener('pointerup',e=>{if(gesture?.id!==e.pointerId)return;if(!gesture.moved){const i=pick(e);if(i!=null)choose(i)}gesture=null;hover=null;queue()});
canvas.addEventListener('pointercancel',()=>{gesture=null;hover=null;queue()});
canvas.addEventListener('pointerleave',()=>{if(!gesture){hover=null;queue()}});
canvas.addEventListener('keydown',e=>{const shifts={ArrowLeft:-7,ArrowRight:7,ArrowUp:-1,ArrowDown:1};if(e.key in shifts){e.preventDefault();choose(Math.max(0,Math.min(days.length-1,selected+shifts[e.key])))}});
for(const [key,amount] of [['left',-.27],['right',.27]])el(key).onclick=()=>{yaw+=amount;hover=null;queue()};
el('reset').onclick=()=>{({yaw,pitch}=initial);hover=null;queue()};
el('prev').onclick=()=>choose(selected-1);el('next').onclick=()=>choose(selected+1);
el('short').onclick=()=>setRange(90,true);el('long').onclick=()=>setRange(365,true);
function setTheme(value,store=false){
 const mode=themes.has(value)?value:'system';const root=document.documentElement;
 if(mode==='system')delete root.dataset.theme;else root.dataset.theme=mode;
 el('theme').value=mode;
 if(store){try{localStorage.setItem('commit-reef-theme',mode)}catch{}}
 queue();
}
let savedTheme;try{savedTheme=localStorage.getItem('commit-reef-theme')}catch{}
setTheme(savedTheme);
el('theme').addEventListener('change',e=>setTheme(e.currentTarget.value,true));
systemTheme.addEventListener('change',queue);
new ResizeObserver(queue).observe(canvas);
function showStatus(msg){el('status').textContent=msg}
async function refresh(){
 const now=new Date(),asOf=iso(now.getTime()),since=iso(Date.parse(asOf+'T00:00:00Z')-364*DAY),cacheKey='commit-reef-v1';
 try{
  let cached; try{cached=JSON.parse(sessionStorage.getItem(cacheKey))}catch{}
  if(cached?.data?.asOf===asOf&&Date.now()-cached.ts<600000){snap=cached.data;setRange(range,true);showStatus('Public GitHub index · '+asOf);return}
  const all=new Map();let expected=null,complete=false;const timer=new AbortController();const token=setTimeout(()=>timer.abort(),8500);
  async function page(num){const url=new URL('https://api.github.com/search/commits');url.search=new URLSearchParams({q:'author:'+account+' is:public author-date:'+since+'..'+asOf,sort:'author-date',order:'desc',per_page:'100',page:String(num)});const r=await fetch(url,{headers:{Accept:'application/vnd.github+json'},signal:timer.signal});if(!r.ok)throw Error('GitHub '+r.status);const j=await r.json();if(j.incomplete_results||!Array.isArray(j.items))throw Error('Incomplete');return j}
  try{
    const first=await page(1);expected=first.total_count;if(expected>1000)throw Error('Search result cap');
    const results=[first];for(let i=2;i<=Math.ceil(expected/100);i++)results.push(await page(i));
    for(const r of results)for(const c of r.items){
      const t=Date.parse(c.commit?.author?.date),repo=c.repository?.full_name;
      if(!Number.isFinite(t)||c.repository?.private!==false||!repo||!c.sha)continue;
      all.set(c.sha,[iso(t),repo]);
    }
    complete=true;
  } finally {clearTimeout(token)}
  if(!complete)throw Error('Incomplete');
  const counts={}; for(const [date,repo] of all.values()){
    if(date<since||date>asOf)continue;
    const dest=counts[date]??={};dest[repo]=(dest[repo]??0)+1;
  }
  if(!all.size&&expected)throw Error('No usable data');
  snap={asOf,days:counts}; try{sessionStorage.setItem(cacheKey,JSON.stringify({ts:Date.now(),data:snap}))}catch{}
  setRange(range,true);showStatus('Public GitHub index · '+asOf);
 }catch{showStatus('Saved snapshot · '+snap.asOf+' · live API unavailable')}
}
setRange(90);showStatus('Saved snapshot · '+snap.asOf+' · checking for updates');refresh();
