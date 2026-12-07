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
    fish.push({x,y,ink,spots,side,phase,target,mode:'enter',born:elapsed,trail:[],trailAt:0,
      angle:Math.atan2(target.y-y,target.x-x),turnRate:0,
      size:(width<620?.33:.47)+rand()*.13,speed:30+rand()*13,
      cruise:31+rand()*14,retargetAt:Infinity,departAt:elapsed+19+rand()*24,
      rhythm:.28+rand()*.31,steerSign:rand()<.5?-1:1});
  }
  function chooseTurn(f) {
    let best=-Infinity, choice;
    const maxStep=Math.min(265,Math.max(132,Math.min(width,height)*.57));
    for(let i=0;i<16;i++){
      // Sample genuinely different headings, with occasional wide turns.
      const a=f.angle+(rand()*2-1)*(i<10?1.43:2.63);
      const reach=maxStep*(.56+rand()*.44);
      const x=clamp(f.x+Math.cos(a)*reach,27,width-27);
      const y=clamp(f.y+Math.sin(a)*reach,27,height-27);
      const distance=Math.hypot(x-f.x,y-f.y);
      if(distance<54)continue;
      let novelty=100;
      for(const p of f.trail)novelty=Math.min(novelty,Math.hypot(p.x-x,p.y-y));
      const gap=Math.min(95,nearest(x,y).gap);
      const mid=Math.min(55,nearest((f.x+x)*.5,(f.y+y)*.5).gap);
      const mouse=pointer?Math.max(0,160-Math.hypot(x-pointer.x,y-pointer.y)):0;
      const turn=wrapAngle(Math.atan2(y-f.y,x-f.x)-f.angle);
      const score=.63*novelty+.45*gap+.22*mid-mouse*.9-12*Math.abs(turn)
        +f.steerSign*turn*7+rand()*34;
      if(score>best){best=score;choice={x,y};}
    }
    f.target=choice??{x:width*.5,y:height*.5};
    f.retargetAt=elapsed+2.6+rand()*4.2;
    f.steerSign=rand()<.5?-1:1;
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
    const distance=Math.hypot(f.target.x-f.x,f.target.y-f.y);
    if(f.mode==='enter'&&entered(f)&&distance<37){
      f.mode='wander';chooseTurn(f);
    } else if(f.mode==='wander'){
      if(elapsed>=f.departAt)chooseExit(f);
      else if(distance<34||elapsed>=f.retargetAt)chooseTurn(f);
    }
    if(f.mode==='wander'&&elapsed>=f.trailAt){
      f.trail.push({x:f.x,y:f.y});if(f.trail.length>9)f.trail.shift();
      f.trailAt=elapsed+1.22;
    }
    const tx=f.target.x-f.x,ty=f.target.y-f.y, norm=Math.hypot(tx,ty)||1;
    let ax=tx/norm,ay=ty/norm,caution=0;
    if(f.mode==='wander'){
      // Boundaries push gently rather than bouncing fish off an invisible wall.
      const edge=48;
      ax+=(Math.max(0,edge-f.x)-Math.max(0,edge-width+f.x))*.025;
      ay+=(Math.max(0,edge-f.y)-Math.max(0,edge-height+f.y))*.025;
    }
    if(pointer) {
      const dx=f.x-pointer.x,dy=f.y-pointer.y,d=Math.hypot(dx,dy);
      if(d<139){
        caution=1-d/139;
        const away=d?Math.atan2(dy,dx):f.angle+f.steerSign*Math.PI*.5;
        ax+=Math.cos(away)*caution*3.1;ay+=Math.sin(away)*caution*3.1;
      }
    }
    for(const other of fish){
      if(other===f)continue;
      const dx=f.x-other.x,dy=f.y-other.y,d=Math.hypot(dx,dy);
      if(d>0&&d<53){ax+=dx/d*(1-d/53)*1.1;ay+=dy/d*(1-d/53)*1.1;}
    }
    const turn=wrapAngle(Math.atan2(ay,ax)-f.angle);
    const targetTurn=clamp(turn*1.85,-1.85,1.85);
    f.turnRate+=(targetTurn-f.turnRate)*(1-Math.exp(-dt*4.8));
    f.angle=wrapAngle(f.angle+f.turnRate*dt);
    const glide=.99+.22*Math.sin(elapsed*f.rhythm+f.phase);
    const desiredSpeed=f.cruise*glide*(1-.27*Math.min(1,Math.abs(turn))-.20*caution);
    f.speed+=(desiredSpeed-f.speed)*(1-Math.exp(-dt*1.5));
    f.x+=Math.cos(f.angle)*f.speed*dt;
    f.y+=Math.sin(f.angle)*f.speed*dt;
    if(f.mode==='enter'&&elapsed-f.born>10){f.mode='wander';chooseTurn(f);}
    if(f.mode==='exit')return f.x>=-margin&&f.x<=width+margin&&f.y>=-margin&&f.y<=height+margin;
    return elapsed-f.born<64; // Defensive upper bound; normal exits swim out of frame.
  }
  function drawFish(f, fade) {
    // Articulated tail, clipped markings, and fins adapted from the pond study.
    const radius = 51*f.size;
    const textFade = smooth((nearest(f.x,f.y).gap-radius)/51);
    const mouseFade = pointer ? smooth((Math.hypot(pointer.x-f.x,pointer.y-f.y)-radius-24)/59) : 1;
    const alpha = .55*fade*textFade*mouseFade;
    if (alpha<.008) return;
    const wag = Math.sin(elapsed*5+f.phase), tail = wag*8;
    ctx.save();
    ctx.globalAlpha=alpha;
    ctx.translate(f.x,f.y);ctx.rotate(f.angle);ctx.scale(f.size,f.size);
    ctx.fillStyle=f.ink+'a8';
    ctx.beginPath();ctx.moveTo(-17,0);
    ctx.bezierCurveTo(-28,tail-2,-34,tail-13,-48,tail-13);
    ctx.quadraticCurveTo(-44,tail-1,-37,tail+2);
    ctx.quadraticCurveTo(-44,tail+9,-45,tail+13);
    ctx.bezierCurveTo(-33,tail+10,-23,tail+4,-17,0);
    ctx.moveTo(8,-5);ctx.quadraticCurveTo(-1,-18,-11,-15+wag*2);ctx.lineTo(-7,-3);
    ctx.moveTo(8,5);ctx.quadraticCurveTo(-1,18,-11,15+wag*2);ctx.lineTo(-7,3);ctx.fill();
    ctx.beginPath();ctx.moveTo(25,0);
    ctx.bezierCurveTo(21,-10,6,-11,-5,-7);
    ctx.bezierCurveTo(-15,-4,-23,tail-1,-31,tail);
    ctx.bezierCurveTo(-23,tail+4,-15,6,-5,8);
    ctx.bezierCurveTo(7,11,21,10,25,0);
    const glaze=ctx.createLinearGradient(0,-10,0,11);
    glaze.addColorStop(0,f.spots);glaze.addColorStop(.45,f.ink);glaze.addColorStop(1,f.spots);
    ctx.fillStyle=glaze;ctx.fill();ctx.clip();
    for(let x=-24;x<23;x+=2.6)for(let y=-7;y<=7;y+=2.4) {
      const n = Math.sin(x*1.37+y*3.23+f.phase)+Math.cos(x*.42-y*.73);
      if(n<.1)continue;
      ctx.fillStyle=n>1.1?f.spots:'#e0d8bf88';
      ctx.fillRect(x,y,n>1.1?1.8:1,1.7);
    }
    ctx.fillStyle='#212526';ctx.fillRect(18,-3,1.9,1.9);ctx.fillRect(18,3,1.9,1.9);
    ctx.restore();
  }
  function leaveWake(f) {
    const last=f.wakeAnchor, lim=10+f.size*4;
    if(last&&Math.hypot(last.x-f.x,last.y-f.y)<lim)return;
    f.wakeAnchor={x:f.x,y:f.y};
    const stern=f.size*20;
    const x=f.x-Math.cos(f.angle)*stern,y=f.y-Math.sin(f.angle)*stern;
    if(x < -25 || x > width+25 || y < -25 || y > height+25 ||
       nearest(x,y).gap<10 || (pointer && Math.hypot(pointer.x-x,pointer.y-y)<62))return;
    wakes.push({x,y,angle:f.angle,size:f.size,born:elapsed,sway:Math.sin(elapsed*4+f.phase)});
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
      const alpha=.34*fade*clear*avoid*smooth(age/.23)*(1-p)**1.45;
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
