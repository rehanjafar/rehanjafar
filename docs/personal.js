(() => {
  'use strict';
  const svg=document.getElementById('activity-grid'), snapshot=window.REEF_SNAPSHOT;
  if(svg&&snapshot?.asOf){
    const end=new Date(snapshot.asOf+'T00:00:00Z'), day=86400000;
    const start=end.getTime()-((end.getUTCDay()+6)%7+51*7)*day;
    const shades=['#343b37','#536054','#758777','#a5ad80','#d6cf9c'];
    const frag=document.createDocumentFragment();
    for(let i=0;i<364;i++){
      const date=new Date(start+i*day);
      const key=date.toISOString().slice(0,10);
      if(date>end)continue;
      const sum=Object.values(snapshot.days[key]||{}).reduce((a,b)=>a+b,0);
      const r=document.createElementNS('http://www.w3.org/2000/svg','rect');
      r.setAttribute('x',Math.floor(i/7)*6.1);r.setAttribute('y',(i%7)*6.1);r.setAttribute('width','4.7');r.setAttribute('height','4.7');r.setAttribute('rx','.45');
      r.setAttribute('fill',shades[sum===0?0:sum<2?1:sum<5?2:sum<12?3:4]);frag.append(r);
    }
    svg.append(frag);svg.removeAttribute('hidden');
    svg.setAttribute('aria-label','One year of recorded public commit activity through '+snapshot.asOf);
    document.getElementById('activity-period').textContent='through '+new Intl.DateTimeFormat('en',{month:'short',day:'numeric',timeZone:'UTC'}).format(end);
  }
})();
