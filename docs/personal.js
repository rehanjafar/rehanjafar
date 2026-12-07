(() => {
  'use strict';
  const svg=document.getElementById('activity-grid'), snapshot=window.REEF_SNAPSHOT;
  if(svg&&snapshot?.asOf){
    const end=new Date(snapshot.asOf+'T00:00:00Z'), day=86400000;
    const start=end.getTime()-((end.getUTCDay()+6)%7+51*7)*day;
    const shades=['#343b37','#536054','#758777','#a5ad80','#d6cf9c'];
    const frag=document.createDocumentFragment();
    for(let i=0;i<364;i++){
      const date=new Date(start+i*day);
      const key=date.toISOString().slice(0,10);
      if(date>end)continue;
      const sum=Object.values(snapshot.days[key]||{}).reduce((a,b)=>a+b,0);
      const r=document.createElementNS('http://www.w3.org/2000/svg','rect');
      r.setAttribute('x',Math.floor(i/7)*6.1);r.setAttribute('y',(i%7)*6.1);r.setAttribute('width','4.7');r.setAttribute('height','4.7');r.setAttribute('rx','.45');
      r.setAttribute('fill',shades[sum===0?0:sum<2?1:sum<5?2:sum<12?3:4]);frag.append(r);
    }
    svg.append(frag);svg.removeAttribute('hidden');
    svg.setAttribute('aria-label','One year of recorded public commit activity through '+snapshot.asOf);
    document.getElementById('activity-period').textContent='through '+new Intl.DateTimeFormat('en',{month:'short',day:'numeric',timeZone:'UTC'}).format(end);
  }
  // Let the homepage paint before making the separate, perpetual koi.
  function startStudy() {
  const canvas=document.getElementById('koi-study'), toggle=document.getElementById('art-motion');
  const ctx=canvas?.getContext('2d');if(!ctx)return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)'), pts=[], tau=Math.PI*2;
  const hash=(a,b)=>{const k=Math.sin(a*23.71+b*15.43)*26781.75;return k-Math.floor(k)};
  const curve=t=>28*Math.sin(t*3.5-.55)-12;
  for(let j=0;j<=91;j++){
    const t=j/91,y=-110+198*t,r=Math.max(2,8+26*Math.sin(Math.PI*t)**.72-12*t);
    for(let i=0;i<100;i++){
      const a=i*tau/100, n=hash(i,j), ca=Math.cos(a), sa=Math.sin(a);
      const pattern=Math.sin(a*2.1+t*12)+Math.cos(a*3.3-t*17)+.53*Math.sin(a*5+31*t);
      const white=pattern<.24||t<.042;
      pts.push({x:curve(t)+r*ca,y,z:sa*r*.64,t,shade:.5+.5*sa,n,color:white?[246,230,190]:pattern>1.7?[180,78,44]:[244,140,63]});
    }
  }
  // The fins and forked tail are separate thin surfaces, not painted stripes.
  for(const sign of [-1,1])for(let i=0;i<32;i++)for(let j=0;j<17;j++){
    const u=i/31,v=j/16,bend=Math.sin(u*Math.PI)*v;
    pts.push({x:curve(.32)+sign*(20+49*bend),y:-52+u*51+v*16,z:3+Math.sin(u*2.5)*17*v,t:.45,shade:.55,n:hash(i,j),color:[191,134,88]});
    pts.push({x:curve(1)+sign*(4+u*39*(.27+v*.73)),y:84+u*(40+25*v),z:sign*6*v+5*Math.sin(i*.17),t:1+u*.2,shade:.52,n:hash(i,j+45),color:[205,153,98]});
  }
  for(const side of [-1,1])for(let i=0;i<40;i++){
    const a=i*tau/40,n=hash(i,9),r=Math.sqrt(n)*4.2;
    pts.push({x:curve(.12)+side*18+Math.cos(a)*r,y:-91+Math.sin(a)*r,z:9+Math.cos(a)*2,t:.12,shade:.5,n,color:i%8===0?[245,235,210]:[31,28,23]});
  }
  const visiblePoints=pts.filter(p=>p.n>.34);
  let playing=!reduce.matches,inView=true,frame=0,last=0,phase=.28,drift=.28,yaw=0,pitch=0,targetYaw=0,targetPitch=0;
  let aimUntil=-Infinity,drag=null;
  const aimHold=850;
  function paint(now){
    frame=0;const dt=last?Math.min(38,now-last):0;
    const holding=now<aimUntil;
    if(playing&&inView&&!document.hidden){
      phase+=dt*.00068;
      if(!holding)drift+=dt*.00068;
    }
    last=now;
    const follow=1-Math.exp(-dt/(holding?33:460));
    yaw+=((holding?targetYaw:0)-yaw)*follow;
    pitch+=((holding?targetPitch:0)-pitch)*follow;
    const a=Math.sin(drift)*.63+yaw, c=Math.cos(a),s=Math.sin(a);
    const pc=Math.cos(pitch),ps=Math.sin(pitch);
    ctx.clearRect(0,0,288,318);
    const rings=ctx.createRadialGradient(145,216,8,145,216,96);
    rings.addColorStop(0,'#a7aa8f22');rings.addColorStop(1,'#a7aa8f00');
    ctx.fillStyle=rings;ctx.fillRect(38,112,214,194);
    const cloud=visiblePoints.map(p=>{
      const flex=Math.sin(phase*3+p.t*5)*11*Math.max(0,p.t-.16), x=p.x+flex;
      const depth=p.z*c-x*s;
      return {p,x:x*c+p.z*s,y:p.y*pc-depth*ps,z:depth*pc+p.y*ps};
    }).sort((a,b)=>a.z-b.z);
    for(const q of cloud){
      const p=q.p, f=.58+p.shade*.28+Math.min(.17,Math.max(-.14,q.z*.004))+.13*p.n;
      ctx.fillStyle='rgb('+p.color.map(v=>Math.min(255,Math.round(v*f))).join(',')+')';
      const x=Math.round((145+q.x+q.y*.23)/2)*2,y=Math.round((147+q.y-q.x*.14+q.z*.08)/2)*2;
      ctx.fillRect(x,y,p.n>.6?2:1,2);
    }
    if(playing&&inView&&!document.hidden)frame=requestAnimationFrame(step);
  }
  function step(now){if(now-last<31){frame=requestAnimationFrame(step);return;}paint(now);}
  function refresh(){if(frame)cancelAnimationFrame(frame);last=0;paint(performance.now());}
  canvas.hidden=false;document.getElementById('koi-fallback').hidden=true;toggle.hidden=false;
  const canAim=()=>playing&&!reduce.matches;
  const releaseAim=()=>{if(aimUntil===Infinity)aimUntil=performance.now()+aimHold;};
  function endDrag(e){
    if(!drag||(e&&e.pointerId!==drag.id))return;
    const {id}=drag;
    drag=null;
    canvas.classList.remove('is-dragging');
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    releaseAim();
  }
  function syncControls(){
    toggle.textContent=playing?'Pause':'Play';
    canvas.classList.toggle('can-grab',canAim());
  }
  const updateMotion=()=>{
    endDrag();aimUntil=-Infinity;targetYaw=0;targetPitch=0;yaw=0;pitch=0;
    syncControls();refresh();
  };
  toggle.addEventListener('click',()=>{playing=!playing;updateMotion();});
  function hover(e){
    if(!canAim()||drag||!e.isPrimary||e.pointerType!=='mouse'||e.buttons)return;
    const b=canvas.getBoundingClientRect();
    if(!b.width||!b.height)return;
    const axis=(value,start,length)=>Math.max(-1,Math.min(1,2*(value-start)/length-1));
    aimUntil=Infinity;
    targetYaw=axis(e.clientX,b.left,b.width)*1.05;
    targetPitch=axis(e.clientY,b.top,b.height)*.57;
  }
  function startDrag(e){
    if(!canAim()||drag||!e.isPrimary||e.button!==0)return;
    const {width,height}=canvas.getBoundingClientRect();
    if(!width||!height)return;
    try{canvas.setPointerCapture(e.pointerId);}catch{return;}
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,width,height,startYaw:yaw,startPitch:pitch};
    targetYaw=yaw;targetPitch=pitch;aimUntil=Infinity;
    canvas.classList.add('is-dragging');
  }
  function move(e){
    if(!drag){hover(e);return;}
    if(e.pointerId!==drag.id)return;
    // Capture keeps these relative deltas flowing outside the canvas bounds.
    targetYaw=drag.startYaw+2.6*(e.clientX-drag.x)/drag.width;
    targetPitch=Math.max(-1.05,Math.min(1.05,drag.startPitch+1.5*(e.clientY-drag.y)/drag.height));
  }
  const leave=()=>{if(!drag)releaseAim();};
  const interrupt=()=>{endDrag();releaseAim();};
  canvas.addEventListener('pointerenter',hover);
  canvas.addEventListener('pointerdown',startDrag);
  canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerleave',leave);
  canvas.addEventListener('pointerup',endDrag);
  canvas.addEventListener('pointercancel',endDrag);
  canvas.addEventListener('lostpointercapture',endDrag);
  window.addEventListener('blur',interrupt);
  reduce.addEventListener?.('change',()=>{playing=!reduce.matches;updateMotion();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt();refresh();});
  if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{inView=e.isIntersecting;refresh();}).observe(canvas);
  syncControls();refresh();
  }
  const entrance=document.querySelector('.koi-entrance');
  function afterPaint(){
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(entrance?.open)entrance.addEventListener('close',afterPaint,{once:true});
      else startStudy();
    }));
  }
  afterPaint();
})();
