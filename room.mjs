import {forecast,render} from './scene.mjs';
const el = id => document.getElementById(id);
const tabs = [...document.querySelectorAll('[data-tab]')];
function openTab(id) {
  for(const s of document.querySelectorAll('main>section:not(#room)')) s.hidden=s.id!==id;
  for(const btn of tabs) {
    btn.classList.toggle('active',btn.dataset.tab===id);
    btn.setAttribute('aria-pressed',String(btn.dataset.tab===id));
  }
}
tabs.forEach(btn=>btn.onclick=()=>openTab(btn.dataset.tab));
openTab('Projects');
let hits=0;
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
  hits++;
  el('score').textContent=hits===5?'You caught Byte! Tap again to replay.':hits+' / 5 caught';
  const x=el('yard').clientWidth-96;
  Object.assign(el('catch').style,{left:(hits%2?0.65:0.05)*x+'px',top:(hits*57%132)+'px'});
};
let template, weather, url, key, effects=true;
function paint(){
  const now=new Date();
  el('clock').textContent=now.toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})+' IST';
  if(!template) return;
  const next=[now.toISOString().slice(0,14)+Math.floor(now.getUTCMinutes()/30),weather?.kind,el('season').value,effects].join();
  if(next===key) return;
  key=next;
  const result=render(template,now,weather,el('season').value);
  el('season').options[0].textContent='Auto · '+render(template,now,weather).season;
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
el('motion').onclick=()=>{effects=!effects;el('motion').textContent=effects?'Motion on':'Motion off';paint()};
fetch('assets/room.svg').then(r=>r.ok?r.text():null).then(s=>{template=s;paint()}).catch(()=>{});
paint();update();setInterval(update,900000);setInterval(paint,60000);
