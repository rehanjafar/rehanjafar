'use strict';
const sections=[...document.querySelectorAll('[role=tabpanel]')];
const tabs=[...document.querySelectorAll('[role=tab]')];
const pond=document.getElementById('pond');
const filmControl=document.getElementById('film-control');
const filmStatus=document.getElementById('film-status');
let active=null;
function show(id, options={}){
 let tab=tabs.find(t=>t.getAttribute('aria-controls')===id);
 if(!tab){id='after-the-rain';tab=document.getElementById('tab-'+id)}
 for(const t of tabs){
  const visible=t===tab;
  t.setAttribute('aria-selected',String(visible));t.tabIndex=visible?0:-1;
 }
 if(active==='after-the-rain'&&active!==id)pond.pause();
 sections.forEach(s=>s.hidden=s.id!==id);
 const changed=active!==id;active=id;
 if(options.history&&location.hash!=='#'+id){
  try{history.pushState(null,'','#'+id)}catch{location.hash=id}
 }
 if(options.focus)tab.focus({preventScroll:true});
 if(changed&&options.scroll&&matchMedia('(max-width:680px)').matches){
  const selected=document.getElementById(id);
  if(selected.getBoundingClientRect().top>innerHeight*.61)selected.scrollIntoView({block:'nearest',behavior:'instant'});
 }
}
tabs.forEach((tab,index)=>{
 tab.addEventListener('click',()=>show(tab.getAttribute('aria-controls'),{history:true,scroll:true}));
 tab.addEventListener('keydown',e=>{
  const n=tabs.length;
  const target={ArrowUp:(index+n-1)%n,ArrowDown:(index+1)%n,ArrowLeft:(index+n-1)%n,ArrowRight:(index+1)%n,Home:0,End:n-1}[e.key];
  if(target===undefined)return;
  e.preventDefault();show(tabs[target].getAttribute('aria-controls'),{history:true,focus:true});
 });
});
addEventListener('hashchange',()=>show(location.hash.slice(1)));
show(location.hash.slice(1));
function playbackLabel(){filmControl.textContent=pond.paused?'Play motion':'Pause motion'}
pond.addEventListener('play',playbackLabel);pond.addEventListener('pause',playbackLabel);
pond.addEventListener('error',()=>filmStatus.textContent='Motion could not be loaded. The still image is available.');
filmControl.addEventListener('click',async()=>{
 if(pond.paused){
  try{await pond.play();filmStatus.textContent='Pond animation playing.';}
  catch{filmStatus.textContent='Motion could not be played. The still image is available.';}
 }else{pond.pause();filmStatus.textContent='Pond animation paused.';}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pond.pause()});
const patch={
 queue:{title:'Pin work to a commit',text:'The job keeps the task and the repository revision together.',code:'Task  Add a regression test\nBase  committed source only\nMode  local model'},
 run:{title:'Work on a temporary copy',text:'The local worker proposes changes on a disposable Git snapshot. Your working tree stays untouched.',code:'Input   repository snapshot\nWorker  Ollama on this machine\nOutput  proposed source edits'},
 review:{title:'Review before you apply',text:'Read the patch and the configured check results before accepting the changes.',code:'Patch  review the diff\nCheck  compare against the base\nApply  choose what to keep'}
};
const roles={
 member:{title:'Member',text:'Participate without managing access.',items:['View members','Manage projects and shared files','Leave the workspace']},
 admin:{title:'Admin',text:'Manage day-to-day access and settings, in addition to member permissions.',items:['Rename the workspace','Invite or remove ordinary members','View recent workspace activity']},
 owner:{title:'Owner',text:'Manage ownership and administrative access, in addition to admin permissions.',items:['Appoint or remove admins','Transfer ownership','Archive the workspace']}
};
const model={
 field:{title:'Calculate the field',text:'The system solves for electric potential with a driven wire, a grounded wire, and the current deposit geometry.',note:'Conceptual walkthrough, not an experimental result.'},
 growth:{title:'Grow and solve again',text:'The model moves effective carriers and attaches deposits. The updated conducting geometry feeds back into the next field solve.',note:'Seeded model behavior; parameters are assumptions.'},
 limits:{title:'Separate verification from validation',text:'Numerical checks test the implementation. The exploratory model is not independently calibrated or validated for physical experiments.',note:'No manufacturing optimum or material performance claim.'}
};
function append(parent,tag,text,cls){
 const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;parent.append(e);return e;
}
function bindChoices(groupId,readoutId,dataset){
 const buttons=[...document.querySelectorAll('#'+groupId+' button')];
 const pane=document.getElementById(readoutId);
 const render=(value)=>{
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.step===value)));
  const step=dataset[value];pane.replaceChildren();
  append(pane,'h3',step.title);append(pane,'p',step.text);
  if(step.code)append(pane,'pre',step.code);
  if(step.items){const list=document.createElement('ul');pane.append(list);step.items.forEach(item=>append(list,'li',item));}
  if(step.note)append(pane,'p',step.note,'subtle');
 };
 buttons.forEach(b=>b.addEventListener('click',()=>render(b.dataset.step)));
}
bindChoices('patch-choices','patch-readout',patch);
bindChoices('role-choices','role-readout',roles);
bindChoices('model-choices','model-readout',model);

const toggle={
 habits:{title:'See the week at a glance',text:'Check off habits on a weekly grid and see per-habit streaks. Past days can be edited.',note:'Browser-local storage; no account or server.'},
 focus:{title:'Plan an Honest Hour',text:'Set an intention and a finish line for the next hour. Afterwards, write a short note about what happened.'},
 journal:{title:'Keep a photo journal',text:'Browse the calendar, choose a date, and save one or more photos with a note.'}
};
bindChoices('toggle-choices','toggle-readout',toggle);
