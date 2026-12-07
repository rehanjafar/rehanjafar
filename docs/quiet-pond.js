(() => {
  'use strict';
  const canvas = document.querySelector('#quiet-pond');
  const control = document.querySelector('#quiet-pond-motion');
  const ctx = canvas?.getContext('2d');
  if (!ctx || !control) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2, rand = Math.random;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const smooth = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  const palette = [
    ['#b47352', '#e1bc9d'], ['#80928c', '#ced5bd'],
    ['#9f604c', '#efc3a2'], ['#a38c56', '#d8c291'],
    ['#718a88', '#b8cec5']
  ];
  const textRoot = 'header, main, footer';
  const protectedArt = '.home-header, .activity-link, .koi-study, .skip';
  let width = 0, height = 0, scale = 1, fish = [], drops = [], guards = [];
  let pointer = null, frame = 0, last = 0, elapsed = 0, dropAt = 0;
  let spawnAt=0,fishSerial=0,wakes=[];
  let dirty = true, ready = false, paused = false, timer;

  function syncSize() {
    const w = document.documentElement.clientWidth, h = window.innerHeight;
    const d = Math.min(1.5, window.devicePixelRatio || 1);
    if (width === w && height === h && scale === d) return;
    const sx = width ? w / width : 1, sy = height ? h / height : 1;
    for (const f of fish) {
      f.x*=sx;f.y*=sy;f.target.x*=sx;f.target.y*=sy;f.wakeAnchor=null;
      f.trail=f.trail.map(p=>({x:p.x*sx,y:p.y*sy}));
    }
    wakes=[];
    width = w; height = h; scale = d;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    dirty = true;
  }
  function collectGuards() {
    const boxes = [];
    function guard(r, pad) {
      if (r.width && r.height && r.bottom > -120 && r.top < height + 120) {
        boxes.push({l:r.left-pad, r:r.right+pad, t:r.top-pad, b:r.bottom+pad});
      }
    }
    document.querySelectorAll(protectedArt).forEach(el => guard(el.getBoundingClientRect(), 8));
    const range = document.createRange();
    for (const root of document.querySelectorAll(textRoot)) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node; (node = walker.nextNode());) {
        if (!node.nodeValue.trim() || node.parentElement.closest(protectedArt)) continue;
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) guard(r, 8);
      }
    }
    guards = boxes;
    dirty = false;
  }
  function nearest(x, y) {
    let out = {gap:Infinity, dx:0, dy:0};
    for (const b of guards) {
      const dx = x - clamp(x,b.l,b.r), dy = y - clamp(y,b.t,b.b);
      const gap = Math.hypot(dx,dy);
      if (gap >= out.gap) continue;
      if (gap) out = {gap, dx:dx/gap, dy:dy/gap};
      else {
        const edges = [[x-b.l,-1,0],[b.r-x,1,0],[y-b.t,0,-1],[b.b-y,0,1]];
        const edge = edges.reduce((a,c) => c[0]<a[0] ? c : a);
        return {gap:0, dx:edge[1], dy:edge[2]};
      }
    }
    return out;
  }
  const margin=32;
  const slotCount=()=>width<620 ? 3 : 5;
  const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const mix=(a,b,t)=>a+(b-a)*t;
  const signal=(i,seed)=>{const n=Math.sin(i*127.1+seed*311.7)*43758.5453;return (n-Math.floor(n))*2-1;};
  function eddy(t,seed){const i=Math.floor(t),u=t-i;return mix(signal(i,seed),signal(i+1,seed),smooth(u));}
  const entered=f=>f.x>=0&&f.x<=width&&f.y>=0&&f.y<=height;

  function spawn() {
    const side=Math.floor(rand()*4), horizontal=side<2, sign=side%2===0?1:-1;
    const span=horizontal?width:height,cross=horizontal?height:width;
    let lane=.5,best=-Infinity;
    const depth=Math.min(115,span*.22);
    for(let i=0;i<11;i++){
      const candidate=.12+rand()*.76, crossPx=candidate*cross;
      const inside=sign>0?depth:span-depth;
      const gap=horizontal?nearest(inside,crossPx).gap:nearest(crossPx,inside).gap;
      const score=Math.min(gap,86)+rand()*30;
      if(score>best){best=score;lane=candidate;}
    }
    const [ink,spots]=palette[(fishSerial++)%palette.length];
    const outer=sign>0?-margin:span+margin, inner=sign>0?depth:span-depth;
    const lean=(rand()-.5)*Math.min(77,cross*.25);
    const aim=clamp(lane*cross+lean,23,cross-23);
    const x=horizontal?outer:lane*cross,y=horizontal?lane*cross:outer;
    const target={x:horizontal?inner:aim,y:horizontal?aim:inner};
    const phase=rand()*tau;
    const angle=Math.atan2(target.y-y,target.x-x);
    fish.push({x,y,ink,spots,side,phase,target,mode:'enter',born:elapsed,trail:[],trailAt:0,
      angle,turnRate:0,turnMemory:0,effort:.38+rand()*.45,stroke:phase,
      vx:Math.cos(angle)*28,vy:Math.sin(angle)*28,size:(width<620?.33:.47)+rand()*.13,
      speed:28,cruise:31+rand()*15,kickAt:elapsed+1.1+rand(),departAt:elapsed+24+rand()*29,
      seed:1+rand()*99,steerSign:rand()<.5?-1:1});
  }
  function chooseExit(f) {
    const options=[{x:-margin-12,y:f.y},{x:width+margin+12,y:f.y},
      {x:f.x,y:-margin-12},{x:f.x,y:height+margin+12}];
    let best=Infinity;
    for(const [side,p] of options.entries()){
      const dx=p.x-f.x,dy=p.y-f.y;
      const turn=Math.abs(wrapAngle(Math.atan2(dy,dx)-f.angle));
      const penalty=Math.hypot(dx,dy)+turn*58+(side===f.side?140:0)+rand()*24;
      if(penalty<best){best=penalty;f.target=p;}
    }
    f.mode='exit';
  }
  function swim(f,dt) {
    const tx=f.target.x-f.x,ty=f.target.y-f.y;
    if(f.mode==='enter'&&((entered(f)&&Math.hypot(tx,ty)<40)||elapsed-f.born>9)){
      f.mode='wander';f.kickAt=elapsed+.4+rand()*.8;
    } else if(f.mode==='wander'&&elapsed>=f.departAt)chooseExit(f);

    const hx=Math.cos(f.angle),hy=Math.sin(f.angle);
    let fx=0,fy=0,alarm=0,boundary=0;
    if(f.mode==='wander'){
      if(elapsed>=f.trailAt){
        f.trail.push({x:f.x,y:f.y,time:elapsed});if(f.trail.length>17)f.trail.shift();
        f.trailAt=elapsed+.62;
      }
      // Water motion varies across the scene and between fish, not along a timed path.
      fx=.20*eddy(f.y*.011+elapsed*.13,f.seed+11);
      fy=.20*eddy(f.x*.010-elapsed*.11,f.seed+29);
      const reefReach=74;
      const ex=(Math.max(0,reefReach-f.x)-Math.max(0,reefReach-width+f.x))/reefReach;
      const ey=(Math.max(0,reefReach-f.y)-Math.max(0,reefReach-height+f.y))/reefReach;
      fx+=ex*1.5;fy+=ey*1.5;
      const severity=clamp(Math.hypot(ex,ey),0,1);
      if(severity>.25){
        const inward=wrapAngle(Math.atan2(ey,ex)-f.angle);
        boundary=(Math.abs(inward)>3.02?f.steerSign*3.02:inward)*severity**2*1.5;
      }
      const open=nearest(f.x+hx*38,f.y+hy*38);
      const repel=.48*smooth((62-open.gap)/62);
      fx+=open.dx*repel;fy+=open.dy*repel;
      for(const p of f.trail){
        if(elapsed-p.time<2.35)continue;
        const dx=f.x-p.x,dy=f.y-p.y,d=Math.hypot(dx,dy);
        if(d<65&&d>1){
          const strength=(1-d/65)*.32;
          fx+=dx/d*strength;fy+=dy/d*strength;
        }
      }
    } else {
      const norm=Math.hypot(tx,ty)||1;
      fx=tx/norm;fy=ty/norm;
    }

    if(pointer){
      const dx=f.x-pointer.x,dy=f.y-pointer.y,d=Math.hypot(dx,dy);
      alarm=smooth((149-d)/149);
      if(alarm){
        const n=d>1?d:1;
        const shy=f.steerSign*alarm*.44;
        fx+=dx/n*alarm*2.65-dy/n*shy;fy+=dy/n*alarm*2.65+dx/n*shy;
      }
    }
    for(const other of fish){
      if(other===f)continue;
      const dx=f.x-other.x,dy=f.y-other.y,d=Math.hypot(dx,dy);
      if(d>0&&d<57){fx+=dx/d*(1-d/57);fy+=dy/d*(1-d/57);}
    }
    if(elapsed>=f.kickAt){
      f.effort=Math.min(1.1,f.effort+.42+rand()*.59);
      f.kickAt=elapsed+.85+rand()*2.15;
      if(rand()<.25)f.kickAt+=.65+rand()*1.2;
    }
    if(alarm>.34)f.effort=Math.max(f.effort,.57+alarm*.42);
    f.effort*=Math.exp(-dt*1.72);

    const steering=f.mode==='wander' ? 1.23*(hx*fy-hy*fx) :
      wrapAngle(Math.atan2(fy,fx)-f.angle)*1.64;
    const ripple=f.mode==='wander'?eddy(elapsed*.55,f.seed)*.91+eddy(elapsed*1.0,f.seed+53)*.44:0;
    f.turnMemory+=(f.turnRate-f.turnMemory)*(1-Math.exp(-dt*.24));
    const desiredTurn=clamp(steering+boundary+ripple-f.turnMemory*.45,-1.95,1.95);
    f.turnRate+=(desiredTurn-f.turnRate)*(1-Math.exp(-dt*(2.7+f.effort*2.7)));
    f.angle=wrapAngle(f.angle+f.turnRate*dt);
    const coursePenalty=1-.26*Math.min(1,Math.abs(f.turnRate));
    const thrust=(f.cruise*.64+f.effort*34+(f.mode==='wander'?0:8))*coursePenalty;
    f.speed+=(thrust-f.speed)*(1-Math.exp(-dt*1.65));
    f.stroke=wrapAngle(f.stroke+dt*(3.1+f.speed*.071+f.effort*2.5));

    // Inertia lets the body drift through a bend instead of pivoting rigidly.
    const drag=1-Math.exp(-dt*(3.7+f.effort*2.4));
    f.vx+=(Math.cos(f.angle)*f.speed+fx*2.5-f.vx)*drag;
    f.vy+=(Math.sin(f.angle)*f.speed+fy*2.5-f.vy)*drag;
    f.x+=f.vx*dt;f.y+=f.vy*dt;
    if(f.mode==='exit')return f.x>=-margin&&f.x<=width+margin&&f.y>=-margin&&f.y<=height+margin;
    return elapsed-f.born<86&&f.x>=-margin*2&&f.x<=width+margin*2&&f.y>=-margin*2&&f.y<=height+margin*2;
  }
  function spine(f,x){
    const t=clamp((25-x)/74,0,1);
    const flex=(5.9+f.effort*6.1)*Math.sin(f.stroke-t*4.15)*t*t;
    return flex-7.8*clamp(f.turnRate,-1.4,1.4)*t*t;
  }
  function drawFish(f, fade) {
    const radius = 58*f.size;
    const textFade = smooth((nearest(f.x,f.y).gap-radius)/51);
    const mouseFade = pointer ? smooth((Math.hypot(pointer.x-f.x,pointer.y-f.y)-radius-24)/59) : 1;
    const alpha = .55*fade*textFade*mouseFade;
    if (alpha<.008) return;
    ctx.save();
    ctx.globalAlpha=alpha;
    ctx.translate(f.x,f.y);ctx.rotate(f.angle);ctx.scale(f.size,f.size);
    const y=(x,a)=>a+spine(f,x);
    const move=(x,a)=>ctx.moveTo(x,y(x,a));
    const line=(x,a)=>ctx.lineTo(x,y(x,a));
    const curve=(x1,y1,x2,y2,x3,y3)=>ctx.bezierCurveTo(x1,y(x1,y1),x2,y(x2,y2),x3,y(x3,y3));
    const q=(x1,y1,x2,y2)=>ctx.quadraticCurveTo(x1,y(x1,y1),x2,y(x2,y2));
    const flare=Math.sin(f.stroke-1.3)*2.7+Math.abs(f.turnRate)*1.8;
    ctx.fillStyle=f.ink+'a8';
    ctx.beginPath();move(-17,0);
    curve(-28,-3,-34,-13,-48,-13);q(-44,-1,-37,2);
    q(-44,9,-45,13);curve(-33,10,-23,4,-17,0);
    move(8,-5);q(-1,-17-flare,-11,-14-flare);line(-7,-3);
    move(8,5);q(-1,17-flare,-11,14-flare);line(-7,3);ctx.fill();
    ctx.beginPath();move(25,0);
    curve(21,-10,6,-11,-5,-7);curve(-15,-4,-23,-2,-31,0);
    curve(-23,3,-15,6,-5,8);curve(7,11,21,10,25,0);
    const glaze=ctx.createLinearGradient(0,-10,0,11);
    glaze.addColorStop(0,f.spots);glaze.addColorStop(.45,f.ink);glaze.addColorStop(1,f.spots);
    ctx.fillStyle=glaze;ctx.fill();ctx.clip();
    for(let x=-24;x<23;x+=2.6)for(let v=-7;v<=7;v+=2.4){
      const n=Math.sin(x*1.37+v*3.23+f.phase)+Math.cos(x*.42-v*.73);
      if(n<.1)continue;
      ctx.fillStyle=n>1.1?f.spots:'#e0d8bf88';
      ctx.fillRect(x,y(x,v),n>1.1?1.8:1,1.7);
    }
    ctx.fillStyle='#212526';ctx.fillRect(18,y(18,-3),1.9,1.9);ctx.fillRect(18,y(18,3),1.9,1.9);
    ctx.restore();
  }
  function leaveWake(f) {
    const last=f.wakeAnchor,lim=9+f.size*5+(1-f.effort)*4;
    if(last&&Math.hypot(last.x-f.x,last.y-f.y)<lim)return;
    f.wakeAnchor={x:f.x,y:f.y};
    const spineX=-32,stern=spineX*f.size,sway=spine(f,spineX)*f.size;
    const c=Math.cos(f.angle),s=Math.sin(f.angle);
    const x=f.x+c*stern-s*sway,y=f.y+s*stern+c*sway;
    if(x < -25 || x > width+25 || y < -25 || y > height+25 ||
       nearest(x,y).gap<10 || (pointer && Math.hypot(pointer.x-x,pointer.y-y)<62))return;
    const angle=Math.atan2(f.vy,f.vx)+clamp((spine(f,-27)-spine(f,-39))*.035,-.19,.19);
    wakes.push({x,y,angle,size:f.size,born:elapsed,sway:Math.sin(f.stroke),force:.62+f.effort*.57});
    if(wakes.length>46)wakes.shift();
  }
  function drawWakes(fade) {
    wakes=wakes.filter(w=>elapsed-w.born<2.1);
    for(const w of wakes) {
      const age=elapsed-w.born,p=age/2.1;
      const rx=(3+age*9)*w.size,ry=(7+age*19)*w.size;
      const x=w.x-Math.cos(w.angle)*age*2,y=w.y-Math.sin(w.angle)*age*2;
      const clear=smooth((nearest(x,y).gap-Math.max(rx,ry))/29);
      const avoid=pointer?smooth((Math.hypot(pointer.x-x,pointer.y-y)-25)/69):1;
      const alpha=.37*w.force*fade*clear*avoid*smooth(age/.23)*(1-p)**1.45;
      if(alpha<.006)continue;
      ctx.save();ctx.translate(x,y);ctx.rotate(w.angle+w.sway*.065);
      ctx.lineWidth=.85;
      for(const side of [-1,1]){
        ctx.globalAlpha=alpha*(side===1?.82:1);
        ctx.strokeStyle=side===1?'#b6d0c5':'#91b1ae';
        ctx.beginPath();
        // Two short arcs open out from the tail, rather than a stamped ring.
        if(side<0)ctx.ellipse(0,0,rx,ry,0,Math.PI+.26,Math.PI+1.1+p*.33);
        else ctx.ellipse(0,0,rx,ry,0,Math.PI-1.1-p*.33,Math.PI-.26);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  function rain(fade) {
    if (elapsed >= dropAt) {
      dropAt = elapsed + .56 + rand()*.83;
      for (let i=0;i<10;i++) {
        const x=rand()*width, y=rand()*height, gap=nearest(x,y).gap;
        if (gap>24) { drops.push({x,y,born:elapsed,max:Math.min(gap-5,39+rand()*29)}); break; }
      }
    }
    drops=drops.filter(d=>elapsed-d.born<2.4);
    for (const d of drops) for(let k=0;k<2;k++) {
      const p=(elapsed-d.born-k*.24)/2.1;
      if (p<0 || p>1) continue;
      const r=3+d.max*p, clear=smooth((nearest(d.x,d.y).gap-r)/22);
      ctx.globalAlpha=.22*fade*clear*(1-p)**1.5;
      ctx.strokeStyle='#a5c2b4';ctx.lineWidth=.85;ctx.beginPath();
      ctx.ellipse(d.x,d.y,r,r*.72,0,0,tau);ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  function draw(now) {
    frame=0;
    if (!ready || paused || reduce.matches || document.hidden) return;
    if (last && now-last<29) { frame=requestAnimationFrame(draw); return; }
    const dt=last?Math.min(.05,(now-last)*.001):0;
    last=now;elapsed+=dt;
    syncSize();
    if(dirty) collectGuards();
    ctx.clearRect(0,0,width,height);
    const fade=smooth(elapsed/1.35);
    rain(fade);
    if(elapsed>=spawnAt && fish.length<slotCount()){
      spawn();
      spawnAt=elapsed+1.4+rand()*1.7;
    }
    fish=fish.filter(f=>swim(f,dt));
    for(const f of fish)leaveWake(f);
    drawWakes(fade);
    for(const f of fish)drawFish(f,fade);
    // Hard erase behind protected content even if a fish crosses during scroll.
    ctx.globalCompositeOperation='destination-out';
    for(const b of guards) ctx.fillRect(b.l,b.t,b.r-b.l,b.b-b.t);
    ctx.globalCompositeOperation='source-over';
    frame=requestAnimationFrame(draw);
  }
  function run() {
    if (frame || !ready || paused || reduce.matches || document.hidden) return;
    canvas.hidden=false;
    syncSize();
    last=0;dirty=true;frame=requestAnimationFrame(draw);
  }
  function stop(hide=true) {
    if (frame) cancelAnimationFrame(frame);
    frame=0;last=0;
    if(hide) canvas.hidden=true;
  }
  function start() {
    ready=true;
    control.hidden=reduce.matches;
    run();
  }

  const alreadyLoaded = document.readyState==='complete';
  if (alreadyLoaded) timer=setTimeout(start,8000);
  else window.addEventListener('load',()=>{timer=setTimeout(start,8000);},{once:true});
  control.addEventListener('click',()=>{
    paused=!paused;
    control.textContent=paused?'Play ambient pond':'Pause ambient pond';
    if(paused)stop();else run();
  });
  reduce.addEventListener?.('change',()=>{
    control.hidden=!ready||reduce.matches;
    if(reduce.matches)stop();else run();
  });
  const invalidate=()=>{dirty=true;};
  window.addEventListener('resize',invalidate,{passive:true});
  window.addEventListener('scroll',invalidate,{passive:true});
  window.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')pointer={x:e.clientX,y:e.clientY};},{passive:true});
  window.addEventListener('pointerout',e=>{if(!e.relatedTarget)pointer=null;},{passive:true});
  window.addEventListener('blur',()=>{pointer=null;});
  window.addEventListener('pagehide',e=>{if(!e.persisted)clearTimeout(timer);stop();});
  window.addEventListener('pageshow',run);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else run();});
  if('ResizeObserver' in window) {
    const observer=new ResizeObserver(invalidate);
    for(const el of document.querySelectorAll('header, main, footer, .personal-home, .project-index'))observer.observe(el);
  }
  document.fonts?.ready.then(invalidate);
})();
