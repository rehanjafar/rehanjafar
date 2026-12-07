(() => {
  'use strict';
  const view = new URLSearchParams(location.search).get('view');
  if (view === 'gallery') {
    document.documentElement.classList.remove('personal');
    document.querySelector('.gallery-link').textContent = 'Personal home';
    document.querySelector('.gallery-link').href = './';
  } else if (view === 'list') {
    document.body.classList.add('list-mode');
    return;
  } else {
    return;
  }
  const space = document.querySelector('.space'), orbit = document.querySelector('.orbit');
  const title = document.getElementById('focus-project'), category = document.getElementById('focus-category');
  const counter = document.getElementById('focus-count'), range = document.getElementById('rotate');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const projects = [...document.querySelectorAll('[data-orbit]')].map(link => ({
    name: link.querySelector('h3').textContent, img:link.querySelector('img').getAttribute('src'),
    href:link.getAttribute('href'), category:link.dataset.category
  }));
  if (!projects.length) return;
  const n=projects.length, tau=Math.PI*2;
  const mod = x => ((x%n)+n)%n;
  let at=0, target=0, sx=0, sy=0, frame=0, g=null, suppressUntil=0, width=1, height=1;
  const cards = projects.map((p,i) => {
    const btn=document.createElement('button'), img=document.createElement('img'), name=document.createElement('span');
    img.src=p.img;img.alt='';img.draggable=false;name.textContent=p.name;
    btn.type='button';btn.className='orbit-card';btn.append(img,name);
    btn.addEventListener('click',() => {
      if(performance.now()<suppressUntil)return;
      const current=mod(Math.round(target));
      if(current===i){location.href=p.href;return;}
      const delta=mod(i-current+n/2)-n/2;
      choose(Math.round(target)+delta);
    });
    orbit.append(btn);return btn;
  });
  space.hidden=false;
  function metadata(){
    const i=mod(Math.round(target)), p=projects[i];
    title.textContent=p.name;title.href=p.href;category.textContent=p.category;
    const msg=String(i+1).padStart(2,'0')+' / '+String(n).padStart(2,'0');
    if(counter.textContent!==msg)counter.textContent=msg;
    range.value=String(i);range.setAttribute('aria-valuetext',p.name);
    cards.forEach((c,k)=>c.setAttribute('aria-pressed',String(i===k)));
  }
  function render(){
    const mobile=width<530, rx=width*(mobile?.32:.31), ry=Math.min(height*.28,112);
    for(let i=0;i<n;i++){
      const a=(i-at)*tau/n;
      const d=Math.cos(a), side=Math.sin(a);
      const x=rx*side+sx*(.35+.65*(d+1)/2), y=-ry*(1-d)*.66+sy*.6+side*(mobile?9:20)+ry*.23;
      const scale=.64+.36*(d+1)/2, roll=side*(mobile?13:16)+(i%2===0?-1:1)*(1-d)*2;
      const c=cards[i];
      c.style.transform='translate(-50%,-50%) translate('+x.toFixed(2)+'px,'+y.toFixed(2)+'px) scale('+scale.toFixed(3)+') rotate('+roll.toFixed(2)+'deg) skewY('+(-side*4).toFixed(2)+'deg)';
      c.style.zIndex=String(Math.round((d+1)*100)+1);
    }
  }
  function tick(){
    frame=0;const diff=target-at;
    if(motion.matches||Math.abs(diff)<.002)at=target;else at+=diff*.17;
    render();
    if(at!==target)frame=requestAnimationFrame(tick);
  }
  function choose(to){target=to;metadata();if(!frame)frame=requestAnimationFrame(tick);}
  function resize(){width=orbit.clientWidth;height=orbit.clientHeight;render();}
  new ResizeObserver(resize).observe(orbit);resize();metadata();
  document.getElementById('previous').addEventListener('click',()=>choose(Math.round(target)-1));
  document.getElementById('next').addEventListener('click',()=>choose(Math.round(target)+1));
  range.addEventListener('input',()=>{const current=mod(Math.round(target));choose(Math.round(target)+mod(Number(range.value)-current+n/2)-n/2);});
  orbit.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();choose(Math.round(target)+(e.key==='ArrowRight'?1:-1));});
  orbit.addEventListener('pointerdown',e=>{if(e.button!==0)return;g={id:e.pointerId,x:e.clientX,target:at,moved:false};});
  orbit.addEventListener('pointermove',e=>{
    if(!g||e.pointerId!==g.id){
      if(e.pointerType==='mouse'&&!motion.matches){const b=orbit.getBoundingClientRect();sx=(e.clientX-b.left-width/2)*.025;sy=(e.clientY-b.top-height/2)*.03;render();}
      return;
    }
    const dx=e.clientX-g.x;
    if(!g.moved&&Math.abs(dx)<7)return;
    if(!g.moved){g.moved=true;orbit.setPointerCapture(e.pointerId);orbit.classList.add('is-moving');}
    target=g.target-dx/Math.max(65,width*.22);
    if(!frame)frame=requestAnimationFrame(tick);
  });
  const stop=e=>{
    if(!g||e.pointerId!==g.id)return;
    if(g.moved){suppressUntil=performance.now()+300;choose(Math.round(target));}
    g=null;orbit.classList.remove('is-moving');
  };
  orbit.addEventListener('pointerup',stop);orbit.addEventListener('pointercancel',stop);orbit.addEventListener('lostpointercapture',stop);
  orbit.addEventListener('pointerleave',()=>{sx=sy=0;if(g&&!g.moved)g=null;render();});
})();
