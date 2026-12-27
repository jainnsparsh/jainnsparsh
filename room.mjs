import {forecast,render} from './scene.mjs';
const el = id => document.getElementById(id);
const tabs = [...document.querySelectorAll('[data-tab]')];
function openTab(id) {
  history.replaceState(null,'','#'+id);
  for(const s of document.querySelectorAll('main>section:not(#room)')) s.hidden=s.id!==id;
  for(const btn of tabs) {
    btn.classList.toggle('active',btn.dataset.tab===id);
    btn.setAttribute('aria-pressed',String(btn.dataset.tab===id));
  }
}
tabs.forEach(btn=>btn.onclick=()=>openTab(btn.dataset.tab));
const initial = tabs.find(b=>b.dataset.tab===location.hash.slice(1));
openTab(initial?.dataset.tab || 'Projects');

let hits=0, start;
function play(){
  openTab('Game');
  hits=0;
  el('score').textContent='Tap the cat five times.';
  Object.assign(el('catch').style,{left:'10%',top:'20%'});
  el('catch').focus();
}
el('cat').onclick=el('play').onclick=play;
el('catch').onclick=()=>{
  if(hits===5) return play();
  if(!hits) start=performance.now();
  hits++;
  el('score').textContent=hits===5?'You caught Byte! Tap again to replay.':hits+' / 5 caught';
  if(hits===5){
    const time=(performance.now()-start)/1000;
    let best=time;
    try{
      best=Math.min(time,Number(localStorage.getItem('byteBest'))||Infinity);
      localStorage.setItem('byteBest',best);
    }catch{}
    el('score').textContent='Caught in '+time.toFixed(2)+'s · Best '+best.toFixed(2)+'s · Tap Byte to replay.';
  }
  const x=el('yard').clientWidth-96;
  Object.assign(el('catch').style,{left:(hits%2?0.65:0.05)*x+'px',top:(hits*57%132)+'px'});
};
let template, weather, url, key, effects=!matchMedia('(prefers-reduced-motion: reduce)').matches;
function paint(){
  const now=new Date();
  el('clock').textContent=now.toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})+' IST';
  if(!template) return;
  const next=[now.toISOString().slice(0,14)+Math.floor(now.getUTCMinutes()/30),weather?.kind,weather?.temp,el('sky').value,el('season').value,effects].join();
  if(next===key) return;
  key=next;
  const sky=el('sky').value;
  const preview=new Date(now.getTime()+19800000);
  if(sky) preview.setUTCHours({Dawn:7,Day:13,Sunset:18,Night:22}[sky]);
  const live=render(template,now,weather);
  el('hello').textContent=({dawn:'Good morning',day:'Hello',sunset:'Good evening',night:'Hello, night owl'})[live.scene]+'! I’m Sparsh.';
  const result=render(template,new Date(preview.getTime()-19800000),weather,el('season').value);
  el('season').options[0].textContent='Auto · '+live.season;
  const svg=effects?result.svg:result.svg.replace(/<style>[\s\S]*?<\/style>/,'');
  const old=url;
  url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
  el('scene').src=url;
  if(old) URL.revokeObjectURL(old);
}
async function update(){
  weather=await forecast().catch(()=>null);
  el('weather').textContent=weather?'Delhi · '+weather.temp+'°C · '+weather.kind:'Delhi · Offline';
  paint();
}
el('season').onchange=paint;
el('sky').onchange=paint;
function motion(){
  el('motion').textContent=effects?'Motion on':'Motion off';
  el('motion').setAttribute('aria-pressed',effects);
  document.body.classList.toggle('still',!effects);
  paint();
}
el('motion').onclick=()=>{effects=!effects;motion()};
motion();
fetch('assets/room.svg').then(r=>r.ok?r.text():null).then(s=>{template=s;paint()}).catch(()=>{});
paint();update();setInterval(update,900000);setInterval(paint,60000);

el('patrol').onclick=play;
el('copy').onclick=async()=>{
  const email=document.querySelector('#Contact a').textContent;
  try{
    await navigator.clipboard.writeText(email);
    el('copy').textContent='Copied!';
  }catch{
    const range=document.createRange();
    range.selectNodeContents(document.querySelector('#Contact a'));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    el('copy').textContent='Copy the selected address';
  }
};
const transcript=[
  [8,'Welcome to the project meeting.'],
  [43,'The transcript is ready for review.'],
  [78,'Search results now include timestamps.'],
  [102,'Let’s schedule the next meeting.'],
  [151,'We’ll review the search results on Friday.']
];
function search(){
  const q=el('query').value.trim().toLowerCase();
  const results=transcript.filter(([,line])=>line.toLowerCase().includes(q));
  el('matches').replaceChildren();
  el('timeline').value=0;
  el('cue').textContent=results.length?'Choose a timestamp.':'No matches. Try “search”.';
  for(const [t,line] of results){
    const btn=document.createElement('button');
    const stamp=new Date(t*1000).toISOString().slice(14,19);
    btn.textContent=stamp+' · '+line;
    btn.onclick=()=>{
      el('timeline').value=t;
      el('cue').textContent=stamp+' / 03:00 · '+line;
    };
    el('matches').append(btn);
  }
}
el('query').oninput=search;
search();
function audit(){
  const expected=['','Microphone','Camera'][el('app').selectedIndex];
  const flags=[...document.querySelectorAll('fieldset :checked')].map(i=>i.value).filter(v=>v!==expected);
  el('audit').textContent=flags.length?'Review access to '+flags.join(', ')+'.':'No unexpected permissions selected.';
  el('audit').classList.toggle('warn',!!flags.length);
}
document.querySelectorAll('fieldset input,#app').forEach(i=>i.onchange=audit);
audit();

// Keep the scheduled GitHub artwork as the single source of activity data.
fetch('assets/activity.svg',{cache:'no-cache'}).then(async r=>{
  if(!r.ok) return;
  const svg=await r.text();
  const summary=new DOMParser().parseFromString(svg,'image/svg+xml').querySelector('desc');
  if(summary) el('summary').textContent=summary.textContent;
}).catch(()=>{});

const stillImages=new Map();
async function syncImages(){
  for(const img of document.querySelectorAll('img:not(#scene)')){
    const source=img.closest('picture')?.querySelector('source');
    const file=source && matchMedia(source.media).matches?source.dataset.file:img.dataset.file;
    if(effects){
      img.src=img.dataset.file;
      if(source) source.srcset=source.dataset.file;
      continue;
    }
    if(!stillImages.has(file)){
      stillImages.set(file,fetch(file).then(async r=>{
        if(!r.ok) return file;
        const svg=(await r.text()).replace(/<style>[\s\S]*?<\/style>/g,'<style>.bite,.snake{opacity:0}</style>');
        return URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
      }).catch(()=>file));
    }
    const still=await stillImages.get(file);
    if(effects) return;
    if(source) source.removeAttribute('srcset');
    img.src=still;
  }
}
for(const item of document.querySelectorAll('img:not(#scene),source'))
  item.dataset.file=item.getAttribute('src')||item.getAttribute('srcset');
el('motion').addEventListener('click',syncImages);
matchMedia('(max-width:640px)').addEventListener('change',syncImages);
if(!effects) syncImages();
