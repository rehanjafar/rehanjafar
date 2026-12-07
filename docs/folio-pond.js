(() => {
  'use strict';
  const elm = document.querySelector('[data-pond]');
  if (!elm) return;
  const canvas = elm.querySelector('canvas'), ctx = canvas.getContext('2d');
  const play = elm.querySelector('[data-motion]'), drop = elm.querySelector('[data-drop]');
  if (!ctx) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2;
  const studio = elm.classList.contains('pond');
  let lastPaint = -100;
  let width = 600, height = 290, motion = !reduce.matches, inView = true, raf = 0, time = 1.4, prev = 0;
  let ripples = [];
  const fish = [
    {u:.28,v:.42,dx:.12,dy:.21,phase:1.6,s:.88,ink:'#2041be',spots:'#92a7f4',seed:7},
    {u:.67,v:.68,dx:.15,dy:.12,phase:3.2,s:1.1,ink:'#2d52d4',spots:'#b8c8ff',seed:3},
    {u:.72,v:.24,dx:.12,dy:.11,phase:5.3,s:.65,ink:'#a45235',spots:'#f3aa84',seed:11},
    {u:.37,v:.76,dx:.15,dy:.11,phase:6.2,s:.57,ink:'#5770c9',spots:'#d2ddff',seed:2}
  ];
  const nightFish = [
    {u:.29,v:.44,dx:.15,dy:.22,phase:1.6,s:1.23,ink:'#c97852',spots:'#ffd6a6',seed:7},
    {u:.73,v:.67,dx:.15,dy:.11,phase:3.2,s:1.32,ink:'#b6b9a5',spots:'#fff3d3',seed:3},
    {u:.72,v:.24,dx:.12,dy:.11,phase:5.3,s:.84,ink:'#ab5145',spots:'#f1a77b',seed:11},
    {u:.36,v:.79,dx:.17,dy:.09,phase:6.2,s:.72,ink:'#586e79',spots:'#c9e1da',seed:2},
    {u:.51,v:.57,dx:.17,dy:.14,phase:.9,s:.95,ink:'#9c8553',spots:'#e7c792',seed:13},
    {u:.40,v:.20,dx:.17,dy:.09,phase:2.1,s:.67,ink:'#54747f',spots:'#accfc8',seed:5}
  ];
  const noise = (a,b) => {const v = Math.sin(a*13.753+b*87.145)*43758.5453;return v-Math.floor(v);};
  const circle = (x,y,r,ink) => {ctx.fillStyle=ink;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();};
  function pathFish(f,t){
    const z=t*.25+f.phase;
    return [width*(f.u+f.dx*Math.sin(z)+.025*Math.sin(z*1.89)),height*(f.v+f.dy*Math.sin(z*.79+f.seed)+.018*Math.sin(z*2.1))];
  }
  function drawFish(f,t){
    const [x,y]=pathFish(f,t), [a,b]=pathFish(f,t+.02);
    const s = f.s*Math.min(1.22,width/500);
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(b-y,a-x));ctx.scale(s,s);
    const wig=Math.sin(t*4+f.seed), tail=wig*8;
    const fins=ctx.createLinearGradient(-50,tail-10,12,0);
    if(studio){fins.addColorStop(0,f.spots+'24');fins.addColorStop(.65,f.ink+'54');fins.addColorStop(1,f.ink+'70');}
    ctx.fillStyle=studio?fins:f.ink+'39';
    ctx.beginPath();ctx.moveTo(-15,0);ctx.bezierCurveTo(-27,tail-4,-36,tail-12,-49,tail-14);ctx.bezierCurveTo(-46,tail-3,-40,tail+3,-36,tail+4);ctx.bezierCurveTo(-42,tail+8,-44,tail+13,-43,tail+16);ctx.bezierCurveTo(-34,tail+12,-24,tail+6,-15,0);ctx.fill();
    ctx.beginPath();ctx.moveTo(8,-5);ctx.quadraticCurveTo(0,-20,-10,-17+wig*3);ctx.quadraticCurveTo(-6,-7,-10,-3);ctx.moveTo(8,5);ctx.quadraticCurveTo(0,20,-10,17+wig*3);ctx.quadraticCurveTo(-6,7,-10,3);ctx.fill();
    ctx.beginPath();ctx.moveTo(25,0);ctx.bezierCurveTo(22,-9,12,-12,0,-8);ctx.bezierCurveTo(-13,-6,-24,tail-3,-31,tail);ctx.bezierCurveTo(-21,tail+3,-13,6,0,8);ctx.bezierCurveTo(12,12,22,9,25,0);
    const body=ctx.createLinearGradient(0,-12,0,12);body.addColorStop(0,f.spots);body.addColorStop(.32,f.ink);body.addColorStop(.7,f.ink);body.addColorStop(1,f.spots);ctx.fillStyle=body;ctx.fill();
    ctx.save();ctx.clip();
    for(let i=-31;i<26;i+=2){
      for(let j=-11;j<12;j+=2){
        const n=noise(i+f.seed,j);
        const patch=Math.sin(i*.22+j*.26+f.seed)+Math.cos(i*.32-j*.45);
        if(n>.32) circle(i+n,j+n*.45,.42+n*.36,patch>.45?'#f9faffce':n>.67?f.spots+'de':f.ink+'a4');
      }
    }
    ctx.restore();
    circle(19,-3.3,1.35,'#162150');circle(19,3.3,1.35,'#162150');
    ctx.restore();
  }
  function drawNight(){
    const w=width,h=height,mx=.64*w,my=.35*h;
    const bg=ctx.createRadialGradient(mx,my,3,mx,my,w*.82);
    bg.addColorStop(0,'#253c46');bg.addColorStop(.25,'#142b36');bg.addColorStop(.58,'#0d202b');bg.addColorStop(1,'#070f18');
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    const stride=w<420?4.6:4.9;
    ctx.font='7px ui-monospace, monospace';
    for(let y=4;y<h;y+=stride) for(let x=4;x<w;x+=stride){
      const n=noise(x,y), nx=x/w,ny=y/h;
      const wave=Math.sin(nx*22+ny*17-time*.59)+Math.cos(ny*26-nx*14-time*.48);
      const r=Math.hypot((x-mx)/(w*.19),(y-my)/(h*.24)), q=Math.max(0,1-r);
      const halo=Math.exp(-r*2.1);
      const a=.018+.087*n+.13*Math.max(0,(wave-.12)/1.9)+halo*.54+q*.27*(wave>0?1:.1);
      if(n>.27||q>.24){
        ctx.fillStyle=q>.15?'rgba(211,235,228,'+a.toFixed(2)+')':'rgba(123,180,187,'+a.toFixed(2)+')';
        if(n>.88||q>.52)ctx.fillText(q>.4?'·=+×'[Math.floor(n*4)]:'·:',x,y);
        else ctx.fillRect(x,y,n>.71?2.2:1,1);
      }
    }
    ctx.lineWidth=.8;ctx.setLineDash([1,4]);
    for(let j=0;j<8;j++){
      let z=(j/8+time*.07)%1;
      ctx.strokeStyle='rgba(186,222,213,'+(.27*(1-z)).toFixed(2)+')';
      ctx.beginPath();ctx.ellipse(mx,my,w*(.03+.30*z),h*(.018+.17*z),-.12,0,tau);ctx.stroke();
    }
    ctx.setLineDash([]);
    for(const [ux,uy,rr,a] of [[.12,.22,26,.4],[.16,.16,15,1],[.87,.86,24,3.5],[.92,.78,15,4],[.07,.73,18,1.7],[.87,.15,13,.2]]){
      let r=rr*Math.min(1.2,w/570), x=ux*w,y=uy*h;
      ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(1,.72);
      ctx.fillStyle='#244038';ctx.strokeStyle='#456456';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,.42,tau-.18);ctx.closePath();ctx.fill();ctx.stroke();ctx.clip();
      for(let px=-r;px<=r;px+=2.4)for(let py=-r;py<=r;py+=2.4){const n=noise(px,py);if(n>.45){ctx.fillStyle=n>.81?'#64827780':'#a2b49127';ctx.fillRect(px,py,1,1);}}
      ctx.restore();
    }
    for(const f of nightFish)drawFish(f,time);
  }
  function draw(){
    if(studio)drawNight();
    else {
    const bg=ctx.createRadialGradient(width*.52,height*.45,10,width*.48,height*.51,width*.66);
    bg.addColorStop(0,'#f7f9ff');bg.addColorStop(1,'#dce6ff');
    ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
    const size=width<430?4:4.7;
    for(let y=5;y<height;y+=size) for(let x=5;x<width;x+=size){
      const nx=x/width, ny=y/height;
      const wave = Math.sin(nx*18+ny*12+time*.69)+Math.cos(ny*19-nx*8-time*.49);
      const d=noise(x,y);
      const alpha=.065+.23*Math.max(0,(wave+.62*d-.65)/1.95);
      if(alpha>.07)circle(x+d*.9,y+d*.6,.39+d*.71,'rgba(53,88,212,'+alpha.toFixed(2)+')');
    }
    for(let i=0;i<8;i++){
      const v=i/8, x=width*(.19+.67*v), y=height*(.35+Math.sin(v*5+time*.44)*.19), r=24+i*4;
      ctx.strokeStyle='rgba(115,143,234,.16)';ctx.lineWidth=1;ctx.setLineDash([1,4]);
      ctx.beginPath();ctx.ellipse(x,y,r,r*.40,.3,.1,4.6);ctx.stroke();
    }
    ctx.setLineDash([]);
    for(const f of fish)drawFish(f,time);
    }
    for(const p of ripples){
      const age=time-p.t;
      for(let j=0;j<3;j++){
        let q=age-j*.13;if(q<0||q>1.25)continue;
        const r=q*(width*.16)+8;
        ctx.strokeStyle=(studio?'rgba(192,231,224,':'rgba(40,76,225,')+(Math.max(0,1-q/1.25)*.55).toFixed(2)+')';
        ctx.lineWidth=1.15;ctx.beginPath();ctx.ellipse(p.x*width,p.y*height,r,r*.62,0,0,tau);ctx.stroke();
      }
    }
  }
  function step(now){
    raf=0;if(!motion||!inView||document.hidden)return;
    if(prev)time+=Math.min(.06,(now-prev)/1000);
    prev=now;
    ripples=ripples.filter(p=>time-p.t<1.6);
    if(!studio||now-lastPaint>31){draw();lastPaint=now;}raf=requestAnimationFrame(step);
  }
  function wake(){
    prev=0;draw();
    if(motion&&inView&&!document.hidden&&!raf)raf=requestAnimationFrame(step);
    else if((!motion||!inView||document.hidden)&&raf){cancelAnimationFrame(raf);raf=0;}
  }
  function update(){
    play.textContent=motion?'Pause':'Play';
    play.setAttribute('aria-label',motion?'Pause pond motion':'Play pond motion');
    wake();
  }
  function add(x,y){
    ripples.push({x,y,t:time-(motion?0:.52)});
    ripples=ripples.slice(-8);draw();
  }
  const observer=new ResizeObserver(() => {
    const b=canvas.getBoundingClientRect(), ratio=Math.min(devicePixelRatio||1,2);
    width=Math.max(1,b.width);height=Math.max(1,b.height);
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);draw();
  });
  observer.observe(canvas);
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;wake();}).observe(elm);
  play.addEventListener('click',()=>{motion=!motion;update();});
  drop.addEventListener('click',()=>{const n=ripples.length;add(.45+.1*Math.sin(n*1.9),.45+.14*Math.cos(n*1.3));});
  canvas.addEventListener('click',e=>{const b=canvas.getBoundingClientRect();add((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height);});
  document.addEventListener('visibilitychange',wake);
  reduce.addEventListener?.('change',e=>{motion=!e.matches;update();});
  canvas.hidden=false;play.hidden=false;drop.hidden=false;update();
})();
