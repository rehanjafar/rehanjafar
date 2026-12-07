const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../docs/quiet-pond.js'),'utf8')
  .replace('    for(const f of fish)leaveWake(f);','    sample(fish);\n    for(const f of fish)leaveWake(f);');

function scene({reduced=false,text=true}={}){
  const listeners={}, timers=new Map(), raf=new Map(), erasures=[], positions=[],fleet=[];
  let clock=0,id=0,rings=0,wavelets=0,seed=41;
  const noop=()=>{};
  const ctx={
    save:noop,restore:noop,setTransform:noop,beginPath:noop,moveTo:noop,lineTo:noop,
    bezierCurveTo:noop,quadraticCurveTo:noop,fill:noop,clip:noop,rotate:noop,scale:noop,
    translate:(x,y)=>positions.push([x,y]), clearRect:noop, ellipse:(...a)=>{if(a[6]-a[5]>6)rings++;else wavelets++;},stroke:noop,
    createLinearGradient:()=>({addColorStop:noop}),
    fillRect(...args){if(this.globalCompositeOperation==='destination-out')erasures.push(args);}
  };
  const box={left:400,right:520,top:280,bottom:310,width:120,height:30};
  const node={nodeValue:'Protected text',parentElement:{closest:()=>null}};
  const canvas={getContext:()=>ctx,hidden:true};
  const button={hidden:true,addEventListener:(_k,fn)=>listeners.toggle=fn};
  const motion={matches:reduced,addEventListener:(_k,fn)=>listeners.motion=fn};
  const win={innerHeight:700,addEventListener:(k,f)=>listeners[k]=f};
  const doc={readyState:'loading',documentElement:{clientWidth:1000},hidden:false,
    querySelector:s=>s==='#quiet-pond'?canvas:button,querySelectorAll:s=>text&&s==='header, main, footer'?[{}]:[],
    createRange:()=>({selectNodeContents:noop,getClientRects:()=>[box]}),
    createTreeWalker:()=>{let done=false;return {nextNode:()=>done?null:(done=true,node)};},
    addEventListener:(k,f)=>listeners[k]=f};
  const math=Object.create(Math);
  math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  vm.runInNewContext(source,{document:doc,window:win,Math:math,matchMedia:()=>motion,
    sample:f=>fleet.push(Array.from(f,v=>({...v}))),NodeFilter:{SHOW_TEXT:4},setTimeout:(fn,ms)=>{timers.set(++id,{fn,due:clock+ms});return id;},
    clearTimeout:k=>timers.delete(k),requestAnimationFrame:fn=>{raf.set(++id,fn);return id;},
    cancelAnimationFrame:k=>raf.delete(k)});
  function advance(ms){
    clock+=ms;
    for(const [k,t] of timers)if(t.due<=clock){timers.delete(k);t.fn();}
  }
  function frames(n){while(n--){advance(34);const current=[...raf.values()];raf.clear();for(const fn of current)fn(clock);}}
  return {canvas,button,motion,listeners,doc,raf,erasures,positions,fleet,advance,frames,get rings(){return rings;},get wavelets(){return wavelets;}};
}
test('starts only 8 seconds after load and pauses without leaving a canvas on screen',()=>{
  const s=scene();
  s.advance(100000);assert.equal(s.canvas.hidden,true);
  s.listeners.load();s.advance(7999);assert.equal(s.canvas.hidden,true);
  s.advance(1);assert.equal(s.canvas.hidden,false);assert.equal(s.button.hidden,false);
  s.frames(45);
  assert(s.positions.length>0);assert(s.rings>0);
  assert(s.erasures.some(a=>a.join(',')==='392,272,136,46'));
  s.listeners.toggle();assert.equal(s.canvas.hidden,true);assert.equal(s.raf.size,0);
  s.listeners.toggle();assert.equal(s.canvas.hidden,false);assert.equal(s.raf.size,1);
  s.doc.hidden=true;s.listeners.visibilitychange();assert.equal(s.raf.size,0);
});
test('system reduced motion stops the animation or keeps it from starting',()=>{
  const s=scene({reduced:true});
  s.listeners.load();s.advance(8000);
  assert.equal(s.canvas.hidden,true);assert.equal(s.button.hidden,true);
  s.motion.matches=false;s.listeners.motion();assert.equal(s.canvas.hidden,false);
  s.motion.matches=true;s.listeners.motion();assert.equal(s.canvas.hidden,true);assert.equal(s.raf.size,0);
});
test('enters offscreen, alternates thrust and glide, and exits offscreen',()=>{
  const s=scene({text:false});
  s.listeners.load();s.advance(8000);s.frames(1);
  const f=s.fleet[0][0];
  assert(f.x<0||f.x>1000||f.y<0||f.y>700);
  s.frames(2100);
  const trace=s.fleet.map(agents=>agents.find(a=>a.phase===f.phase)).filter(Boolean);
  const open=trace.filter(a=>a.mode==='wander');
  assert(open.length>60);
  const speeds=open.map(a=>a.speed);
  assert(Math.max(...speeds)-Math.min(...speeds)>10);
  assert(open.some(a=>a.effort>.55)&&open.some(a=>a.effort<.12));
  assert(open.some(a=>a.turnRate>.18)&&open.some(a=>a.turnRate<-.18));
  for(let i=1;i<trace.length;i++){
    const d=trace[i].angle-trace[i-1].angle;
    assert(Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))<.13);
  }
  const angleBins=new Set(open.map(a=>Math.round(a.angle*2)));
  assert(angleBins.size>=4);
  const end=trace.at(-1);
  assert(end.mode==='exit');
  assert(end.x<0||end.x>1000||end.y<0||end.y>700);
  assert(s.fleet.some(agents=>agents.length>1));
  assert(s.wavelets>0);
});
test('nearby pointer produces an actual change of swimming direction',()=>{
  const a=scene({text:false}), b=scene({text:false});
  for(const s of [a,b]){s.listeners.load();s.advance(8000);s.frames(80);}
  const p=b.fleet.at(-1)[0];
  b.listeners.pointermove({pointerType:'mouse',clientX:p.x+18,clientY:p.y+18});
  a.frames(55);b.frames(55);
  const q=b.fleet.at(-1)[0],r=a.fleet.at(-1)[0];
  assert(Math.hypot(q.x-r.x,q.y-r.y)>6);
  assert(Math.abs(Math.sin(q.angle-r.angle))>.15);
});
