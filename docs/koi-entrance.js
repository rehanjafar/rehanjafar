(() => {
  'use strict';
  const scene = document.querySelector('.koi-entrance');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (!scene?.showModal || reduce.matches || location.hash) return;
  try { if (sessionStorage.getItem('ascii-koi-seen')) return; } catch {}
  const canvas = scene.querySelector('canvas'), skip = scene.querySelector('button');
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof Path2D !== 'function') return;
  const root = document.documentElement, tau = Math.PI * 2;
  const assemble = 1920, release = 2850, dissolve = 800;
  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = x => x*x*(3-2*x);
  const mix = (a,b,x) => a+(b-a)*x;
  const noise = (x,y,s=0) => {const v=Math.sin(x*19.19+y*91.71+s*53.83)*43758.54;return v-Math.floor(v);};

  // Rasterize original vector guides into character positions, never bitmap pixels.
  const body = new Path2D('M 223 -3 C 221 -39 184 -59 125 -59 C 40 -66 -26 -44 -86 -13 C -123 8 -152 20 -174 19 C -157 35 -120 31 -79 22 C -27 21 31 60 116 58 C 179 60 221 38 223 -3 Z');
  const tail = new Path2D('M -141 18 C -184 15 -204 -47 -259 -51 C -252 -24 -221 2 -220 17 C -230 27 -248 47 -254 69 C -212 62 -188 52 -146 30 Z');
  const fins = new Path2D('M 135 -41 C 111 -65 89 -91 38 -96 C 56 -70 68 -48 83 -42 Z M 139 44 C 119 64 92 88 37 96 C 56 75 66 59 76 47 Z M -62 17 C -93 38 -119 49 -147 43 C -125 28 -106 20 -94 15 Z M -12 -34 C -17 -55 -52 -59 -75 -57 C -71 -34 -48 -26 -28 -27 Z');
  const patches = new Path2D('M 214 -34 C 200 -50 159 -59 151 -38 C 151 -23 185 -13 194 4 C 207 5 223 -11 214 -34 Z M 108 -64 C 70 -68 37 -53 33 -32 C 29 -8 62 -6 70 20 C 80 40 126 30 133 5 C 138 -16 111 -24 108 -64 Z M -4 14 C -32 -5 -51 12 -65 31 C -28 43 -7 52 14 49 C 27 30 15 24 -4 14 Z M -100 -6 C -128 3 -147 16 -163 24 C -151 35 -127 29 -102 29 C -88 17 -90 8 -100 -6 Z');
  const isIn = (path,x,y) => ctx.isPointInPath(path,x,y);
  const particles=[];
  const chars='.:;+=*oxXO#%@';
  const warm=['#8d352b','#b75037','#cd603c','#ee8151','#ffac6c'];
  const ivory=['#92928c','#b7b5a7','#d8d4c4','#efead8','#fff5df'];
  const fin=['#77736e','#979187','#b7ac98','#cfc1aa','#e0d2b9'];
  for(let y=-98;y<=98;y+=6.25) for(let x=-262;x<=226;x+=5.3){
    const ii=particles.length,a=noise(x,y), b=noise(x,y,1), c=noise(x,y,2);
    const solid=isIn(body,x,y), fine=!solid&&(isIn(tail,x,y)||isIn(fins,x,y));
    if((!solid&&!fine)||(fine&&a<.32))continue;
    const eye=solid&&((x-189)**2+(y-19)**2<56||(x-188)**2+(y+20)**2<49);
    const patch=solid&&isIn(patches,x,y);
    const lane=Math.sin((x+y*.65)*.38)*Math.cos(y*.36);
    const phase=clamp(.38+(solid?.23:.03)-Math.abs(y)*.002+(b-.5)*.55+lane*.14);
    particles.push({x,y,a,b,c,glyph:eye?'@':chars[Math.min(chars.length-1,Math.floor(phase*chars.length))],
      ink:eye?'#2a2726':(solid?(patch?warm:ivory):fin)[Math.min(4,Math.floor((phase+.14)*5))],
      cloud:'.,:;+=*x'[ii%8],
      // Start wide. Slightly later arrivals at the tail make the outline readable as it fills in.
      lag:(x< -130?.12:0)+b*.26});
  }
  let w,h,dpr,vignette,frame=0,deadline,t0,active=true;
  function size(){
    const box=canvas.getBoundingClientRect();
    w=Math.max(1,box.width); h=Math.max(1,box.height);dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    vignette=ctx.createRadialGradient(w*.48,h*.45,0,w*.48,h*.45,Math.hypot(w,h)*.65);
    vignette.addColorStop(0,'#666767');vignette.addColorStop(.43,'#545556');vignette.addColorStop(1,'#343536');
  }
  function draw(now){
    if(!active)return;
    const ms=now-t0, p=clamp(ms/assemble), q=clamp((ms-release)/dissolve), swim=clamp((ms-assemble*.77)/1600);
    const ratio=Math.min(1.46,w/562,h/340);
    const centerX=w*(.487+swim*.074),centerY=h*(.515-swim*.048);
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=1;ctx.clearRect(0,0,w,h);ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
    ctx.textAlign='center';ctx.textBaseline='middle';
    // Grey water is a separate low-contrast character field.
    const step=w<500?15:19;
    ctx.font='9px ui-monospace,monospace';ctx.fillStyle='#d7d6d0';
    for(let y=step*.5;y<h;y+=step) for(let x=step*.5;x<w;x+=step){
      const v=noise(x,y,4);if(v<.47)continue;
      ctx.globalAlpha=.019+v*.05+.027*Math.sin(y*.033+x*.013-ms*.001);
      ctx.fillText(' .:;~=+'[Math.floor(v*7)],x,y);
    }
    ctx.globalAlpha=1;
    const angle=-.25+Math.sin(swim*Math.PI)*.024, cs=Math.cos(angle), sn=Math.sin(angle);
    ctx.font=Math.max(5,7.5*ratio).toFixed(2)+'px ui-monospace,SFMono-Regular,Consolas,monospace';
    for(const dot of particles){
      const f=ease(clamp((p-dot.lag)/(1-dot.lag)));
      const wave=Math.sin(ms*.006-dot.x*.019)*7*clamp((70-dot.x)/300)*swim;
      const by=dot.y+wave;
      const tx=centerX+(dot.x*cs-by*sn)*ratio,ty=centerY+(dot.x*sn+by*cs)*ratio;
      const x0=w*(.03+.94*dot.a),y0=h*(.09+.82*dot.b);
      const turn=(1-f)*f*(dot.c-.5)*Math.min(w,h)*.36;
      const x=mix(x0,tx,f)+turn, y=mix(y0,ty,f)-turn*.46;
      ctx.globalAlpha=Math.min(1,.22+dot.c*.19+f*.66);
      ctx.fillStyle=f>.54?dot.ink:'#dfdfd8';ctx.fillText(f>.61?dot.glyph:dot.cloud,x,y);
    }
    ctx.globalAlpha=1;
    if(q>0){
      scene.classList.add('is-opening');
      const x=centerX+208*ratio,y=centerY-49*ratio,r=mix(1,Math.hypot(w,h)*1.3,ease(q));
      const mask=ctx.createRadialGradient(x,y,r*.73,x,y,r);
      mask.addColorStop(0,'#000');mask.addColorStop(1,'#0000');
      ctx.globalCompositeOperation='destination-out';ctx.fillStyle=mask;ctx.fillRect(0,0,w,h);
      ctx.globalCompositeOperation='source-over';
    }
    if(q>=1) finish(); else frame=requestAnimationFrame(draw);
  }
  function finish(){
    if(!active)return;
    active=false;cancelAnimationFrame(frame);clearTimeout(deadline);
    window.removeEventListener('resize',size);reduce.removeEventListener?.('change',finish);
    if(scene.open)scene.close();
    root.classList.remove('koi-playing');
  }
  try{scene.showModal();size();}catch{if(scene.open)scene.close();return;}
  root.classList.add('koi-playing');
  try{sessionStorage.setItem('ascii-koi-seen','1');}catch{}
  skip.addEventListener('click',finish);
  scene.addEventListener('cancel',e=>{e.preventDefault();finish();});
  window.addEventListener('resize',size);
  reduce.addEventListener?.('change',finish);
  t0=performance.now(); deadline=setTimeout(finish,release+dissolve+450);
  draw(t0);
})();
