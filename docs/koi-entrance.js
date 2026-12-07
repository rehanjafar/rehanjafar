(() => {
  'use strict';
  const scene = document.querySelector('.koi-entrance');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (!scene?.showModal || reduce.matches || location.hash || new URLSearchParams(location.search).get('view') === 'list') return;
  try { if (sessionStorage.getItem('koi-entrance-seen')) return; } catch {}
  const canvas = scene.querySelector('canvas'), skip = scene.querySelector('button');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const water = document.createElement('canvas'), pool = water.getContext('2d');
  if (!pool) return;
  const tau = Math.PI * 2, swim = 2675, reveal = 910;
  const clamp = x => Math.max(0, Math.min(1, x));
  const mix = (a,b,t) => a+(b-a)*t;
  const hash = (a,b) => { const n=Math.sin(a*73.7+b*11.13)*48213.51; return n-Math.floor(n); };
  const root = document.documentElement;
  let w,h,dpr,frame,timer,active=true;
  const t0 = performance.now();
  const at = t => {
    const p=clamp(t);
    return [( .20+.63*p)*w, (.58-.17*Math.sin(p*Math.PI*.86)+.035*p)*h];
  };
  function size(){
    const b=canvas.getBoundingClientRect();
    w=Math.max(1,b.width);h=Math.max(1,b.height);dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    water.width=Math.ceil(w);water.height=Math.ceil(h);
    const g=pool.createRadialGradient(w*.49,h*.42,0,w*.49,h*.42,Math.hypot(w,h)*.67);
    g.addColorStop(0,'#1b3640');g.addColorStop(.45,'#102630');g.addColorStop(1,'#080f17');pool.fillStyle=g;pool.fillRect(0,0,w,h);
    for(let y=2;y<h;y+=4)for(let x=2;x<w;x+=4){
      const a=hash(x,y), q=Math.sin(x/w*17+y/h*25)+Math.cos(x/w*8-y/h*24);
      if(a>.45){pool.fillStyle='rgba(145,190,193,'+(.026+a*.11+Math.max(0,q)*.026).toFixed(3)+')';pool.fillRect(x+a,y,a>.83?2:1,1);}
    }
  }
  const dot=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();};
  function koi(x,y,heading,time){
    const scale=Math.min(1.9,Math.max(.86,Math.min(w,h)/440));
    const flex=Math.sin(time*.006)*8, sway=Math.sin(time*.008-.24);
    ctx.save();ctx.translate(x,y);ctx.rotate(heading);ctx.scale(scale,scale);
    ctx.beginPath();ctx.ellipse(-3,5,43,10,0,0,tau);ctx.fillStyle='#07101465';ctx.fill();
    const fin=ctx.createLinearGradient(-73,0,18,0);
    fin.addColorStop(0,'#be633337');fin.addColorStop(.55,'#f3aa747a');fin.addColorStop(1,'#fff0cbcb');
    ctx.fillStyle=fin;
    ctx.beginPath();ctx.moveTo(-30,flex*.55);ctx.bezierCurveTo(-45,flex-4,-56,flex-17,-73,flex-15);
    ctx.bezierCurveTo(-65,flex-7,-59,flex-2,-57,flex+.5);ctx.bezierCurveTo(-64,flex+5,-66,flex+13,-70,flex+18);
    ctx.bezierCurveTo(-53,flex+15,-46,flex+5,-30,flex*.55);ctx.fill();
    for(const sign of [-1,1]){
      ctx.beginPath();ctx.moveTo(16,sign*6);ctx.quadraticCurveTo(5,sign*(24+sway*4),-13,sign*(20+sway*4));
      ctx.quadraticCurveTo(-10,sign*12,-3,sign*7);ctx.fill();
    }
    ctx.beginPath();ctx.moveTo(35,0);ctx.bezierCurveTo(33,-10,18,-13,5,-11);
    ctx.bezierCurveTo(-11,-12,-25,flex*.7-6,-46,flex);ctx.bezierCurveTo(-26,flex*.7+6,-11,12,5,11);
    ctx.bezierCurveTo(18,13,33,10,35,0);ctx.closePath();
    const body=ctx.createLinearGradient(0,-12,0,12);
    body.addColorStop(0,'#cfc2a3');body.addColorStop(.33,'#fff4d9');body.addColorStop(.56,'#e8d8bc');body.addColorStop(1,'#89775e');
    ctx.fillStyle=body;ctx.fill();ctx.save();ctx.clip();
    for(const [a,b,rx,ry,rot] of [[21,-4,11,6,.48],[0,2,13,7,-.25],[-21,flex*.42-1,10,6,.4],[-39,flex*.86,5,4,0]]){
      const patch=ctx.createLinearGradient(a,b-ry,a,b+ry);patch.addColorStop(0,'#f7aa62');patch.addColorStop(.62,'#d05c31');patch.addColorStop(1,'#913e2d');
      ctx.fillStyle=patch;ctx.beginPath();ctx.ellipse(a,b,rx,ry,rot,0,tau);ctx.fill();
    }
    for(let a=-44;a<30;a+=2.2)for(let b=-10;b<11;b+=2.1){
      const q=hash(a,b);if(q>.39)dot(a+(b%2)*.5,b,.22+q*.45,q>.72?'#fff8e697':'#3d29273b');
    }
    ctx.restore();
    dot(27,-4.6,1.45,'#302421');dot(27,4.6,1.45,'#302421');dot(27.4,-4.9,.38,'#fff1c1');dot(27.4,4.3,.38,'#fff1c1');ctx.restore();
  }
  function paint(now) {
    if(!active)return;
    const time=now-t0, p=clamp(time/swim), q=clamp((time-swim)/reveal);
    const [x,y]=at(p),[a,b]=at(p>.988?p-.012:p+.012);
    const heading=p>.988?Math.atan2(y-b,x-a):Math.atan2(b-y,a-x);
    ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,w,h);ctx.drawImage(water,0,0,w,h);
    for(let i=0;i<7;i++){
      const age=(time/780+i/7)%1, cx=w*(.48+.025*Math.sin(i*17)), cy=h*(.41+.035*Math.cos(i*11));
      ctx.strokeStyle='rgba(160,209,205,'+(Math.sin(Math.PI*age)*.085).toFixed(3)+')';
      ctx.lineWidth=.85;ctx.beginPath();ctx.ellipse(cx,cy,11+age*Math.min(w,h)*.43,4+age*Math.min(w,h)*.12,-.13,0,tau);ctx.stroke();
    }
    for(let i=1;i<=5;i++){
      const k=clamp(p-i*.034), [wx,wy]=at(k);
      ctx.strokeStyle='rgba(165,207,206,'+((1-i/6)*.24*clamp(p*8)).toFixed(3)+')';
      ctx.beginPath();ctx.ellipse(wx-22-i*4,wy,10+i*4,4+i*1.7,heading,1.05,5.15);ctx.stroke();
    }
    koi(x,y,heading,time);
    if(q>0){
      scene.classList.add('is-opening');
      // Let the head of the fish open the scene like a ripple in water.
      const ox=x+23*Math.cos(heading), oy=y+23*Math.sin(heading), r=mix(2,Math.hypot(w,h)*1.38,q*q*(3-2*q));
      const mask=ctx.createRadialGradient(ox,oy,r*.72,ox,oy,r);
      mask.addColorStop(0,'#000');mask.addColorStop(1,'#0000');
      ctx.globalCompositeOperation='destination-out';ctx.fillStyle=mask;ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='source-over';
    }
    if(q>=1) finish(); else frame=requestAnimationFrame(paint);
  }
  function finish(){
    if(!active)return;
    active=false;cancelAnimationFrame(frame);clearTimeout(timer);
    window.removeEventListener('resize',size);reduce.removeEventListener?.('change',finish);
    scene.close();root.classList.remove('koi-playing');
  }
  try { scene.showModal(); size(); } catch { if(scene.open)scene.close();return; }
  root.classList.add('koi-playing');
  try { sessionStorage.setItem('koi-entrance-seen','1'); } catch {}
  skip.addEventListener('click',finish);
  scene.addEventListener('cancel',e=>{e.preventDefault();finish();});
  window.addEventListener('resize',size);
  reduce.addEventListener?.('change',finish);
  timer=setTimeout(finish,swim+reveal+450);
  paint(t0);
})();
