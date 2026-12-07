(() => {
  'use strict';
  const scene = document.querySelector('.koi-entrance');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (!scene?.showModal || reduce.matches || location.hash) return;
  const canvas = scene.querySelector('canvas'), skip = scene.querySelector('button');
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof Path2D !== 'function') return;
  const root = document.documentElement;
  const assemble = 580, minimum = 700, maximum = 1400;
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
  const field=document.createElement('canvas'), bg=field.getContext('2d');
  if(!bg)return;
  let w,h,dpr,frame=0,deadline,settle,fadeTimer,t0,last=-Infinity,active=true,ready=document.readyState!=='loading';
  function size(){
    const box=canvas.getBoundingClientRect();
    w=Math.max(1,box.width);h=Math.max(1,box.height);dpr=Math.min(devicePixelRatio||1,1.75);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    field.width=Math.ceil(w);field.height=Math.ceil(h);
    const grey=bg.createRadialGradient(w*.48,h*.45,0,w*.48,h*.45,Math.hypot(w,h)*.65);
    grey.addColorStop(0,'#4c4d4e');grey.addColorStop(.46,'#3c3d3e');grey.addColorStop(1,'#252627');
    bg.fillStyle=grey;bg.fillRect(0,0,w,h);
    // Paint the grey character texture only on resize, not on every frame.
    const step=w<500?15:19;
    bg.font='9px ui-monospace,monospace';bg.textAlign='center';bg.textBaseline='middle';bg.fillStyle='#d7d6d0';
    for(let y=step*.5;y<h;y+=step)for(let x=step*.5;x<w;x+=step){
      const v=noise(x,y,4);if(v<.47)continue;
      bg.globalAlpha=.017+v*.058+.021*Math.sin(y*.033+x*.013);
      bg.fillText(' .:;~=+'[Math.floor(v*7)],x,y);
    }
    bg.globalAlpha=1;
  }
  function draw(now){
    frame=0;if(!active||scene.classList.contains('is-opening'))return;
    if(now-last<29){frame=requestAnimationFrame(draw);return;}
    last=now;
    const ms=now-t0,p=clamp(ms/assemble),ratio=Math.min(1.46,w/562,h/340);
    const cx=w*.50,cy=h*.52,cs=Math.cos(-.25),sn=Math.sin(-.25);
    ctx.globalAlpha=1;ctx.drawImage(field,0,0,w,h);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font=Math.max(5,7.7*ratio).toFixed(2)+'px ui-monospace,SFMono-Regular,Consolas,monospace';
    for(const dot of particles){
      const f=ease(clamp((p-dot.lag)/(1-dot.lag)));
      const tx=cx+(dot.x*cs-dot.y*sn)*ratio,ty=cy+(dot.x*sn+dot.y*cs)*ratio;
      const x0=w*(.03+.94*dot.a),y0=h*(.09+.82*dot.b);
      const turn=(1-f)*f*(dot.c-.5)*Math.min(w,h)*.36;
      ctx.globalAlpha=Math.min(1,.24+dot.c*.23+f*.65);
      ctx.fillStyle=f>.54?dot.ink:'#dfdfd8';
      ctx.fillText(f>.61?dot.glyph:dot.cloud,mix(x0,tx,f)+turn,mix(y0,ty,f)-turn*.46);
    }
    ctx.globalAlpha=1;
    if(p<1)frame=requestAnimationFrame(draw);
  }
  function finish(){
    if(!active)return;
    active=false;cancelAnimationFrame(frame);clearTimeout(deadline);clearTimeout(settle);clearTimeout(fadeTimer);
    window.removeEventListener('resize',resize);reduce.removeEventListener?.('change',finish);
    document.removeEventListener('DOMContentLoaded',onReady);
    if(scene.open)scene.close();
    root.classList.remove('koi-playing');
    scene.dataset.loaderMs=String(Math.round(performance.now()-t0));
    performance.mark('koi-loader-finished');
  }
  function reveal(){
    if(!active||scene.classList.contains('is-opening'))return;
    scene.classList.add('is-opening');
    fadeTimer=setTimeout(finish,150);
  }
  function onReady(){
    ready=true;
    const wait=Math.max(0,minimum-(performance.now()-t0));
    clearTimeout(settle);settle=setTimeout(reveal,wait);
  }
  function resize(){size();cancelAnimationFrame(frame);last=-Infinity;draw(performance.now());}
  try{scene.showModal();size();}catch{if(scene.open)scene.close();return;}
  root.classList.add('koi-playing');
  skip.addEventListener('click',finish);
  scene.addEventListener('cancel',e=>{e.preventDefault();finish();});
  window.addEventListener('resize',resize);
  reduce.addEventListener?.('change',finish);
  t0=performance.now();performance.mark('koi-loader-start');
  deadline=setTimeout(reveal,maximum);
  if(ready)onReady();else document.addEventListener('DOMContentLoaded',onReady,{once:true});
  draw(t0);
})();
