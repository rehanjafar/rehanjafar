const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../docs/quiet-pond.js'),'utf8');

function scene({reduced=false,text=true}={}){
  const listeners={}, timers=new Map(), raf=new Map(), erasures=[], positions=[];
  let clock=0,id=0,rings=0,seed=41;
  const noop=()=>{};
  const ctx={
    save:noop,restore:noop,setTransform:noop,beginPath:noop,moveTo:noop,lineTo:noop,
    bezierCurveTo:noop,quadraticCurveTo:noop,fill:noop,clip:noop,rotate:noop,scale:noop,
    translate:(x,y)=>positions.push([x,y]), clearRect:noop, ellipse:()=>{rings++;},stroke:noop,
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
    NodeFilter:{SHOW_TEXT:4},setTimeout:(fn,ms)=>{timers.set(++id,{fn,due:clock+ms});return id;},
    clearTimeout:k=>timers.delete(k),requestAnimationFrame:fn=>{raf.set(++id,fn);return id;},
    cancelAnimationFrame:k=>raf.delete(k)});
  function advance(ms){
    clock+=ms;
    for(const [k,t] of timers)if(t.due<=clock){timers.delete(k);t.fn();}
  }
  function frames(n){while(n--){advance(34);const current=[...raf.values()];raf.clear();for(const fn of current)fn(clock);}}
  return {canvas,button,motion,listeners,doc,raf,erasures,positions,advance,frames,get rings(){return rings;}};
}
test('starts only 20 seconds after load and pauses without leaving a canvas on screen',()=>{
  const s=scene();
  s.advance(100000);assert.equal(s.canvas.hidden,true);
  s.listeners.load();s.advance(19999);assert.equal(s.canvas.hidden,true);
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
  s.listeners.load();s.advance(20000);
  assert.equal(s.canvas.hidden,true);assert.equal(s.button.hidden,true);
  s.motion.matches=false;s.listeners.motion();assert.equal(s.canvas.hidden,false);
  s.motion.matches=true;s.listeners.motion();assert.equal(s.canvas.hidden,true);assert.equal(s.raf.size,0);
});
test('a nearby pointer changes fish trajectories and hides the closest koi',()=>{
  const a=scene({text:false}), b=scene({text:false});
  for(const s of [a,b]){s.listeners.load();s.advance(20000);s.frames(40);s.positions.length=0;}
  b.listeners.pointermove({pointerType:'mouse',clientX:130,clientY:117});
  a.frames(24);b.frames(24);
  assert.notDeepEqual(a.positions,b.positions);
  assert(b.positions.length<a.positions.length);
});
