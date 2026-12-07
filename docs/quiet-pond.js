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
  let dirty = true, ready = false, paused = false, timer;

  function syncSize() {
    const w = document.documentElement.clientWidth, h = window.innerHeight;
    const d = Math.min(1.5, window.devicePixelRatio || 1);
    if (width === w && height === h && scale === d) return;
    const sx = width ? w / width : 1, sy = height ? h / height : 1;
    for (const f of fish) { f.x *= sx; f.y *= sy; }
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
  function resetFish() {
    const count = width < 620 ? 3 : 5;
    fish = palette.slice(0,count).map(([ink, spots],i) => {
      const y = height*(i+1)/(count+1);
      const x = (i%2 ? .86 : .13)*width;
      return {x,y,ink,spots,angle:rand()*tau, phase:rand()*tau,
        size:(width<620?.33:.47)+rand()*.13,speed:25+rand()*14, turn:.33+rand()*.43};
    });
  }
  function swim(f, dt) {
    const near = nearest(f.x,f.y);
    let ax = near.dx * Math.max(0,1-near.gap/77)*2.6;
    let ay = near.dy * Math.max(0,1-near.gap/77)*2.6;
    if (pointer) {
      const dx=f.x-pointer.x, dy=f.y-pointer.y, d=Math.hypot(dx,dy);
      if (d < 140) {
        const force=(1-d/140)*4;
        ax += force*(d ? dx/d : Math.cos(f.phase));
        ay += force*(d ? dy/d : Math.sin(f.phase));
      }
    }
    for (const other of fish) {
      if (other===f) continue;
      const dx=f.x-other.x, dy=f.y-other.y, d=Math.hypot(dx,dy);
      if (d>0 && d<49) { ax += dx/d*(1-d/49); ay += dy/d*(1-d/49); }
    }
    const edge = 28;
    ax += (Math.max(0,edge-f.x)-Math.max(0,edge-width+f.x))/edge*2;
    ay += (Math.max(0,edge-f.y)-Math.max(0,edge-height+f.y))/edge*2;
    const drift = f.angle + Math.sin(elapsed*f.turn+f.phase)*.47;
    const desired = Math.atan2(Math.sin(drift)+ay,Math.cos(drift)+ax);
    const delta = Math.atan2(Math.sin(desired-f.angle),Math.cos(desired-f.angle));
    f.angle += clamp(delta,-2*dt,2*dt);
    f.x = clamp(f.x + Math.cos(f.angle)*f.speed*dt,-8,width+8);
    f.y = clamp(f.y + Math.sin(f.angle)*f.speed*dt,-8,height+8);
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
    for (const f of fish) {swim(f,dt);drawFish(f,fade);}
    // Hard erase behind protected content even if a fish crosses during scroll.
    ctx.globalCompositeOperation='destination-out';
    for(const b of guards) ctx.fillRect(b.l,b.t,b.r-b.l,b.b-b.t);
    ctx.globalCompositeOperation='source-over';
    frame=requestAnimationFrame(draw);
  }
  function run() {
    if (frame || !ready || paused || reduce.matches || document.hidden) return;
    canvas.hidden=false;
    if (!fish.length) {syncSize();resetFish();}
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
  if (alreadyLoaded) timer=setTimeout(start,20000);
  else window.addEventListener('load',()=>{timer=setTimeout(start,20000);},{once:true});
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
